import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PaymentTransaction } from '../../types/tax';
import type { ReceivedPaymentEntry } from '../receivedPaymentsLogic';
import { isV1BackendConfigured, readV1StoredAccessToken, resolveV1BackendConfig } from './v1BackendConfig';
import { loadV1ConnectedDashboardSnapshot, type V1DashboardReadResult } from './v1DashboardReadAdapter';

export type DashboardDataLoadState = 'ready' | 'loading' | 'error' | 'unlinked' | 'unauthorized';

interface UseV1DashboardReadResult {
  isConnectedMode: boolean;
  connectedState: DashboardDataLoadState;
  connectedProfileId: string | null;
  connectedTransactions: readonly PaymentTransaction[];
  connectedReceivedEntries: readonly ReceivedPaymentEntry[];
  errorReason: string | null;
  retryConnectedRead: () => void;
}

const DISABLED_RESULT: V1DashboardReadResult = { status: 'disabled' };

export function useV1DashboardRead(enabled: boolean): UseV1DashboardReadResult {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<V1DashboardReadResult>(DISABLED_RESULT);
  const [isLoading, setIsLoading] = useState(false);

  const config = useMemo(() => resolveV1BackendConfig(), []);
  const accessToken = enabled ? readV1StoredAccessToken(config) : null;
  const isConnectedMode = enabled && isV1BackendConfigured(config) && Boolean(accessToken);

  useEffect(() => {
    if (!isConnectedMode) {
      setResult((prev) => (prev.status === 'disabled' ? prev : DISABLED_RESULT));
      setIsLoading((prev) => (prev ? false : prev));
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    void loadV1ConnectedDashboardSnapshot({ config, accessToken }).then((next) => {
      if (!cancelled) {
        setResult(next);
        setIsLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [accessToken, config, isConnectedMode, revision]);

  const retryConnectedRead = useCallback(() => {
    setRevision((prev) => prev + 1);
  }, []);

  if (!isConnectedMode) {
    return {
      isConnectedMode: false,
      connectedState: 'ready',
      connectedProfileId: null,
      connectedTransactions: [],
      connectedReceivedEntries: [],
      errorReason: null,
      retryConnectedRead,
    };
  }

  if (isLoading) {
    return {
      isConnectedMode: true,
      connectedState: 'loading',
      connectedProfileId: null,
      connectedTransactions: [],
      connectedReceivedEntries: [],
      errorReason: null,
      retryConnectedRead,
    };
  }

  if (result.status === 'ready') {
    return {
      isConnectedMode: true,
      connectedState: 'ready',
      connectedProfileId: result.profileId,
      connectedTransactions: result.transactions,
      connectedReceivedEntries: result.receivedEntries,
      errorReason: null,
      retryConnectedRead,
    };
  }

  return {
    isConnectedMode: true,
    connectedState:
      result.status === 'unlinked'
        ? 'unlinked'
        : result.status === 'unauthorized'
          ? 'unauthorized'
          : 'error',
    connectedProfileId: null,
    connectedTransactions: [],
    connectedReceivedEntries: [],
    errorReason: 'reason' in result ? result.reason : null,
    retryConnectedRead,
  };
}
