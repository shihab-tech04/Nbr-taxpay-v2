import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Beneficiary, PaymentDraft, PaymentTransaction } from '../../types/tax';
import type { ReceivedPaymentEntry } from '../receivedPaymentsLogic';
import { isV1BackendConfigured, readV1StoredAccessToken, resolveV1BackendConfig } from './v1BackendConfig';
import {
  loadV1ConnectedDashboardSnapshot,
  type V1CollectionStatus,
  type V1DashboardReadResult,
} from './v1DashboardReadAdapter';

export type DashboardDataLoadState = 'ready' | 'loading' | 'error' | 'unlinked' | 'unauthorized';

export interface UseV1DashboardReadResult {
  isConnectedMode: boolean;
  connectedState: DashboardDataLoadState;
  receivedLoadState: DashboardDataLoadState;
  connectedProfileId: string | null;
  connectedProfileTin: string | null;
  connectedTransactions: readonly PaymentTransaction[];
  connectedReceivedEntries: readonly ReceivedPaymentEntry[];
  connectedBeneficiaries: readonly Beneficiary[];
  connectedDrafts: readonly PaymentDraft[];
  beneficiariesStatus: V1CollectionStatus;
  draftsStatus: V1CollectionStatus;
  correctionsStatus: V1CollectionStatus;
  errorReason: string | null;
  retryConnectedRead: () => void;
}

export const DASHBOARD_REFRESH_EVENT = 'sohojkor:dashboard-refresh';

export function notifyDashboardRefresh(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DASHBOARD_REFRESH_EVENT));
}

interface ScopedSnapshot {
  sessionKey: string;
  result: V1DashboardReadResult;
}

export function useV1DashboardRead(enabled: boolean, sessionScopeKey = ''): UseV1DashboardReadResult {
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<ScopedSnapshot | null>(null);
  const requestSeqRef = useRef(0);

  const config = useMemo(() => resolveV1BackendConfig(), []);
  const accessToken = enabled ? readV1StoredAccessToken(config) : null;
  const isConnectedMode = enabled && isV1BackendConfigured(config) && Boolean(accessToken);
  const currentSessionKey = isConnectedMode ? `${sessionScopeKey}:${accessToken}` : '';

  useEffect(() => {
    if (!isConnectedMode || !currentSessionKey) return undefined;
    const seq = requestSeqRef.current + 1;
    requestSeqRef.current = seq;
    let cancelled = false;

    void loadV1ConnectedDashboardSnapshot({ config, accessToken }).then((next) => {
      if (!cancelled && requestSeqRef.current === seq) {
        setSnapshot({ sessionKey: currentSessionKey, result: next });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [accessToken, config, currentSessionKey, isConnectedMode, revision]);

  useEffect(() => {
    if (!isConnectedMode || typeof window === 'undefined') return undefined;
    const triggerRefresh = () => setRevision((prev) => prev + 1);
    window.addEventListener(DASHBOARD_REFRESH_EVENT, triggerRefresh);
    window.addEventListener('storage', triggerRefresh);
    return () => {
      window.removeEventListener(DASHBOARD_REFRESH_EVENT, triggerRefresh);
      window.removeEventListener('storage', triggerRefresh);
    };
  }, [isConnectedMode]);

  const retryConnectedRead = useCallback(() => {
    setSnapshot(null);
    setRevision((prev) => prev + 1);
  }, []);

  if (!isConnectedMode) {
    return {
      isConnectedMode: false,
      connectedState: 'ready',
      receivedLoadState: 'ready',
      connectedProfileId: null,
      connectedProfileTin: null,
      connectedTransactions: [],
      connectedReceivedEntries: [],
      connectedBeneficiaries: [],
      connectedDrafts: [],
      beneficiariesStatus: 'ready',
      draftsStatus: 'ready',
      correctionsStatus: 'ready',
      errorReason: null,
      retryConnectedRead,
    };
  }

  const activeResult = snapshot && snapshot.sessionKey === currentSessionKey ? snapshot.result : null;
  if (!activeResult) {
    return {
      isConnectedMode: true,
      connectedState: 'loading',
      receivedLoadState: 'loading',
      connectedProfileId: null,
      connectedProfileTin: null,
      connectedTransactions: [],
      connectedReceivedEntries: [],
      connectedBeneficiaries: [],
      connectedDrafts: [],
      beneficiariesStatus: 'unavailable',
      draftsStatus: 'unavailable',
      correctionsStatus: 'unavailable',
      errorReason: null,
      retryConnectedRead,
    };
  }

  if (activeResult.status === 'ready') {
    return {
      isConnectedMode: true,
      connectedState: activeResult.payerStatus === 'ready' ? 'ready' : 'error',
      receivedLoadState: activeResult.receivedStatus === 'ready' ? 'ready' : 'error',
      connectedProfileId: activeResult.profileId,
      connectedProfileTin: activeResult.profileTin,
      connectedTransactions: activeResult.transactions,
      connectedReceivedEntries: activeResult.receivedEntries,
      connectedBeneficiaries: activeResult.beneficiaries,
      connectedDrafts: activeResult.drafts,
      beneficiariesStatus: activeResult.beneficiariesStatus,
      draftsStatus: activeResult.draftsStatus,
      correctionsStatus: activeResult.correctionsStatus,
      errorReason: activeResult.partialError,
      retryConnectedRead,
    };
  }

  const mappedState: DashboardDataLoadState =
    activeResult.status === 'unlinked'
      ? 'unlinked'
      : activeResult.status === 'unauthorized'
        ? 'unauthorized'
        : 'error';

  return {
    isConnectedMode: true,
    connectedState: mappedState,
    receivedLoadState: mappedState,
    connectedProfileId: null,
    connectedProfileTin: null,
    connectedTransactions: [],
    connectedReceivedEntries: [],
    connectedBeneficiaries: [],
    connectedDrafts: [],
    beneficiariesStatus: 'unavailable',
    draftsStatus: 'unavailable',
    correctionsStatus: 'unavailable',
    errorReason: 'reason' in activeResult ? activeResult.reason : null,
    retryConnectedRead,
  };
}
