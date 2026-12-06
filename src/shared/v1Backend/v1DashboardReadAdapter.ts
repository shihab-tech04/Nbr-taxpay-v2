import type { Beneficiary, PaymentDraft, PaymentTransaction } from '../../types/tax';
import type { ReceivedPaymentEntry } from '../receivedPaymentsLogic';
import { isV1BackendConfigured, type V1BackendConfig } from './v1BackendConfig';
import { loadV1ConnectedCollections, projectV1Beneficiaries, projectV1Drafts, type V1CollectionStatus } from './v1DashboardCollections';
import { isRecordObject, projectV1RowsToDashboardModels, SIM_USER_RE, validateV1SimulationTransaction, type V1SimulationAllocationRaw, type V1SimulationTransactionRaw } from './v1DashboardProjection';

export { projectV1Beneficiaries, projectV1Drafts, projectV1RowsToDashboardModels, validateV1SimulationTransaction };
export type { V1CollectionStatus, V1SimulationAllocationRaw, V1SimulationTransactionRaw };

export type V1ResourceStatus = 'ready' | 'error';

export type V1DashboardReadResult =
  | { status: 'disabled' }
  | { status: 'unauthorized'; reason: string }
  | { status: 'unlinked'; authUid: string; displayName: string }
  | { status: 'error'; reason: string }
  | {
      status: 'ready';
      authUid: string;
      profileId: string;
      profileTin: string | null;
      displayName: string;
      transactions: PaymentTransaction[];
      receivedEntries: ReceivedPaymentEntry[];
      beneficiaries: Beneficiary[];
      drafts: PaymentDraft[];
      payerStatus: V1ResourceStatus;
      receivedStatus: V1ResourceStatus;
      beneficiariesStatus: V1CollectionStatus;
      draftsStatus: V1CollectionStatus;
      correctionsStatus: V1CollectionStatus;
      partialError: string | null;
    };

type FetchLike = (input: string, init?: RequestInit) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

async function fetchAuthUser(
  config: V1BackendConfig,
  accessToken: string,
  fetchImpl: FetchLike
): Promise<{ ok: true; id: string; displayName: string; tin: string | null } | { ok: false; status: number; message: string }> {
  const res = await fetchImpl(`${config.url}/auth/v1/user`, {
    method: 'GET',
    cache: 'no-store',
    headers: { apikey: config.publishableKey, Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return { ok: false, status: res.status, message: `Auth check failed (${res.status})` };
  const payload = (await res.json()) as {
    id?: unknown;
    app_metadata?: { taxpayer_tin?: unknown };
    user_metadata?: { taxpay_display_name?: unknown };
  };
  if (typeof payload?.id !== 'string' || !payload.id.trim()) {
    return { ok: false, status: 401, message: 'Invalid authenticated user payload' };
  }
  const metaName = typeof payload.user_metadata?.taxpay_display_name === 'string'
    ? payload.user_metadata.taxpay_display_name.trim()
    : '';
  // Security boundary (Package A / M09): NEVER read client-mutable user_metadata.taxpayer_tin.
  // Accept only server-controlled app_metadata.taxpayer_tin; otherwise fail closed (null).
  const rawServerTin = payload.app_metadata?.taxpayer_tin;
  const trustedServerTin = typeof rawServerTin === 'string' && /^\d{12,13}$/.test(rawServerTin.trim())
    ? rawServerTin.trim()
    : null;
  return { ok: true, id: payload.id.trim(), displayName: metaName, tin: trustedServerTin };
}

async function callSignedReadRpc(
  config: V1BackendConfig,
  accessToken: string,
  fnName: string,
  body: Record<string, unknown>,
  fetchImpl: FetchLike
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; code?: string; message: string }> {
  const res = await fetchImpl(`${config.url}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      apikey: config.publishableKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const errObj = isRecordObject(payload) ? payload : {};
    return {
      ok: false,
      status: res.status,
      code: typeof errObj.code === 'string' ? errObj.code : undefined,
      message: typeof errObj.message === 'string' ? errObj.message : `RPC ${fnName} failed (${res.status})`,
    };
  }
  return { ok: true, data: payload };
}

export async function loadV1ConnectedDashboardSnapshot(options: {
  config: V1BackendConfig;
  accessToken: string | null;
  fetchImpl?: FetchLike;
}): Promise<V1DashboardReadResult> {
  const { config, accessToken, fetchImpl = fetch as unknown as FetchLike } = options;
  if (!isV1BackendConfigured(config) || !accessToken) return { status: 'disabled' };

  try {
    const before = await fetchAuthUser(config, accessToken, fetchImpl);
    if (!before.ok) {
      return before.status === 401 || before.status === 403
        ? { status: 'unauthorized', reason: before.message }
        : { status: 'error', reason: before.message };
    }

    const bound = await callSignedReadRpc(config, accessToken, 'sim_my_taxpayer_profile', {}, fetchImpl);
    if (!bound.ok) {
      if (bound.code === 'P0001' && bound.message.includes('No approved synthetic profile binding')) {
        return { status: 'unlinked', authUid: before.id, displayName: before.displayName };
      }
      if (bound.status === 401 || bound.status === 403) {
        return { status: 'unauthorized', reason: bound.message };
      }
      return { status: 'error', reason: bound.message };
    }

    if (bound.data === null) {
      return { status: 'unlinked', authUid: before.id, displayName: before.displayName };
    }
    if (typeof bound.data !== 'string' || !SIM_USER_RE.test(bound.data)) {
      return { status: 'error', reason: 'The approved account profile is unavailable' };
    }
    const profileId = bound.data;

    const [payerRes, beneficiaryRes, collections] = await Promise.all([
      callSignedReadRpc(config, accessToken, 'sim_my_payment_history', { p_view: 'payer' }, fetchImpl),
      callSignedReadRpc(config, accessToken, 'sim_my_payment_history', { p_view: 'beneficiary' }, fetchImpl),
      loadV1ConnectedCollections({ config, accessToken, authUid: before.id, profileId, fetchImpl }),
    ]);

    for (const r of [payerRes, beneficiaryRes]) {
      if (!r.ok && (r.status === 401 || r.status === 403)) {
        return { status: 'unauthorized', reason: r.message };
      }
    }
    if (!payerRes.ok && !beneficiaryRes.ok) {
      return { status: 'error', reason: payerRes.message };
    }

    const after = await fetchAuthUser(config, accessToken, fetchImpl);
    if (!after.ok || after.id !== before.id || after.tin !== before.tin) {
      return { status: 'unauthorized', reason: 'Account session changed during dashboard read' };
    }

    const payerList = payerRes.ok ? (payerRes.data === null ? [] : payerRes.data) : [];
    const beneficiaryList = beneficiaryRes.ok ? (beneficiaryRes.data === null ? [] : beneficiaryRes.data) : [];
    if ((payerRes.ok && !Array.isArray(payerList)) || (beneficiaryRes.ok && !Array.isArray(beneficiaryList))) {
      return { status: 'error', reason: 'Invalid protected payment-history response' };
    }

    const projected = projectV1RowsToDashboardModels(
      profileId,
      Array.isArray(payerList) ? payerList : [],
      Array.isArray(beneficiaryList) ? beneficiaryList : [],
      { profileTin: before.tin, displayName: before.displayName }
    );
    const partialError = !payerRes.ok ? payerRes.message : !beneficiaryRes.ok ? beneficiaryRes.message : null;
    return {
      status: 'ready', authUid: before.id, profileId, profileTin: before.tin, displayName: before.displayName,
      transactions: payerRes.ok ? projected.transactions : [],
      receivedEntries: beneficiaryRes.ok ? projected.receivedEntries : [],
      beneficiaries: collections.beneficiaries, drafts: collections.drafts,
      payerStatus: payerRes.ok ? 'ready' : 'error', receivedStatus: beneficiaryRes.ok ? 'ready' : 'error',
      beneficiariesStatus: collections.beneficiariesStatus, draftsStatus: collections.draftsStatus,
      correctionsStatus: collections.correctionsStatus, partialError,
    };
  } catch (err) {
    return { status: 'error', reason: err instanceof Error ? err.message : 'Dashboard read failed' };
  }
}
