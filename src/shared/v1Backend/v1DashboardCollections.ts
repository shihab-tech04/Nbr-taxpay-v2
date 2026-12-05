import type { Beneficiary, BeneficiaryRelationship, PaymentDraft, TaxHeadCategory } from '../../types/tax';
import type { V1BackendConfig } from './v1BackendConfig';
import { isRecordObject } from './v1DashboardProjection';

export type V1CollectionStatus = 'ready' | 'unavailable';

export interface V1DashboardCollectionsResult {
  beneficiaries: Beneficiary[];
  drafts: PaymentDraft[];
  beneficiariesStatus: V1CollectionStatus;
  draftsStatus: V1CollectionStatus;
  correctionsStatus: V1CollectionStatus;
}

type FetchLike = (input: string, init?: RequestInit) => Promise<{
  ok: boolean;
  status: number;
  headers?: { get?: (name: string) => string | null };
  json: () => Promise<unknown>;
}>;

const VALID_DRAFT_SERVICES = new Set([
  'TAX_WITH_RETURN', 'ADVANCE_TAX', 'ASSESSED_DEMAND', 'PENALTY',
  'SOURCE_TAX_DEPOSIT', 'APPELLATE_TRIBUNAL', 'OTHER_TAX_PAYMENT', 'TRAVEL_TAX',
]);

function mapV1DraftCategory(service: string): TaxHeadCategory {
  const upper = service.toUpperCase();
  if (upper === 'TRAVEL_TAX') return 'travel_tax';
  if (upper === 'SOURCE_TAX_DEPOSIT') return 'source_tax';
  if (upper === 'ADVANCE_TAX') return 'advance_tax';
  if (upper === 'ASSESSED_DEMAND') return 'assessed_demand';
  if (upper === 'PENALTY') return 'penalty';
  if (upper === 'APPELLATE_TRIBUNAL') return 'appellate_tribunal';
  if (upper === 'TAX_WITH_RETURN') return 'tax_with_return';
  return 'other_tax';
}

function mapV1Relationship(rel: unknown, tag: unknown): BeneficiaryRelationship {
  const raw = String(rel || tag || '').trim().toLowerCase();
  if (raw === 'spouse') return 'Spouse';
  if (raw === 'father' || raw === 'parents' || raw === 'parent') return 'Father';
  if (raw === 'mother') return 'Mother';
  if (raw === 'son' || raw === 'child' || raw === 'children') return 'Son';
  if (raw === 'daughter') return 'Daughter';
  if (raw === 'sibling' || raw === 'siblings') return 'Siblings';
  if (raw === 'friends' || raw === 'friend') return 'Friends';
  if (raw === 'clients' || raw === 'client') return 'Clients';
  return 'Others';
}

export function projectV1Beneficiaries(rowsRaw: readonly unknown[], authUid: string): Beneficiary[] {
  const result: Beneficiary[] = [];
  for (const raw of rowsRaw) {
    if (
      !isRecordObject(raw) ||
      typeof raw.id !== 'string' || !raw.id.trim() ||
      typeof raw.owner_uid !== 'string' || raw.owner_uid !== authUid ||
      typeof raw.tin !== 'string' || !/^\d{12,13}$/.test(raw.tin.trim()) ||
      typeof raw.display_name !== 'string' || !raw.display_name.trim()
    ) {
      throw new Error('Invalid V1 beneficiary record');
    }
    result.push({
      id: raw.id.trim(),
      listId: typeof raw.list_id === 'string' && raw.list_id.trim() ? raw.list_id.trim() : 'default',
      tin: raw.tin.trim(),
      name: raw.display_name.trim(),
      relationship: mapV1Relationship(raw.relationship, raw.tag),
      relationshipNote: typeof raw.other_label === 'string' ? raw.other_label : undefined,
      createdAt: typeof raw.created_at === 'string' ? raw.created_at : '',
    });
  }
  return result;
}

export function projectV1Drafts(rowsRaw: readonly unknown[]): PaymentDraft[] {
  const result: PaymentDraft[] = [];
  for (const raw of rowsRaw) {
    if (
      !isRecordObject(raw) ||
      typeof raw.id !== 'string' || !raw.id.trim() ||
      typeof raw.service !== 'string' || !VALID_DRAFT_SERVICES.has(raw.service) ||
      !isRecordObject(raw.form_payload) ||
      typeof raw.revision !== 'number' || !Number.isSafeInteger(raw.revision) || raw.revision < 1 ||
      typeof raw.updated_at !== 'string' || !raw.updated_at.trim()
    ) {
      throw new Error('Invalid V1 payment form draft');
    }
    const category = mapV1DraftCategory(raw.service);
    result.push({
      id: raw.id.trim(),
      revision: raw.revision,
      title: raw.service.replace(/_/g, ' '),
      category,
      updatedAt: raw.updated_at.slice(0, 10),
      items: [],
    });
  }
  return result;
}

export async function loadV1ConnectedCollections(options: {
  config: V1BackendConfig;
  accessToken: string;
  authUid: string;
  profileId?: string;
  fetchImpl: FetchLike;
}): Promise<V1DashboardCollectionsResult> {
  const { config, accessToken, authUid, fetchImpl } = options;
  const headers = {
    apikey: config.publishableKey,
    Authorization: `Bearer ${accessToken}`,
    Prefer: 'count=exact',
  };

  const [benRes, draftRes] = await Promise.all([
    fetchImpl(
      `${config.url}/rest/v1/taxpay_beneficiaries?select=id,owner_uid,list_id,tin,display_name,tag,relationship,other_label,created_at,updated_at&owner_uid=eq.${encodeURIComponent(authUid)}&order=created_at.desc,id.desc`,
      { method: 'GET', cache: 'no-store', headers }
    ).catch(() => null),
    fetchImpl(
      `${config.url}/rest/v1/taxpay_account_payment_form_drafts?select=id,service,form_payload,revision,created_at,updated_at&owner_uid=eq.${encodeURIComponent(authUid)}&order=updated_at.desc,id.asc`,
      { method: 'GET', cache: 'no-store', headers }
    ).catch(() => null),
  ]);

  let beneficiaries: Beneficiary[] = [];
  let beneficiariesStatus: V1CollectionStatus = 'unavailable';
  if (benRes && benRes.ok) {
    const payload = await benRes.json().catch(() => null);
    const hasHeader = Boolean(benRes.headers?.get?.('content-range'));
    if (Array.isArray(payload) && (hasHeader || payload.length > 0)) {
      try {
        beneficiaries = projectV1Beneficiaries(payload, authUid);
        beneficiariesStatus = 'ready';
      } catch {
        beneficiaries = [];
        beneficiariesStatus = 'unavailable';
      }
    }
  }

  let drafts: PaymentDraft[] = [];
  let draftsStatus: V1CollectionStatus = 'unavailable';
  if (draftRes && draftRes.ok) {
    const payload = await draftRes.json().catch(() => null);
    const hasHeader = Boolean(draftRes.headers?.get?.('content-range'));
    if (Array.isArray(payload) && (hasHeader || payload.length > 0)) {
      try {
        drafts = projectV1Drafts(payload);
        draftsStatus = 'ready';
      } catch {
        drafts = [];
        draftsStatus = 'unavailable';
      }
    }
  }

  return {
    beneficiaries,
    drafts,
    beneficiariesStatus,
    draftsStatus,
    correctionsStatus: 'unavailable',
  };
}
