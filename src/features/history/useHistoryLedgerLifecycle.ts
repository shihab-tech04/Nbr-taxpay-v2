import { useCallback, useState } from 'react';
import { hasCorruptScopedDomainStorage } from '../../shared/scopedDomainStorage';
import type { LedgerExternalState, LedgerLoadState } from './HistoryLedgerStateNotices';

export interface HistoryLedgerLifecycleState {
  loadState: LedgerLoadState;
  externalState: LedgerExternalState | undefined;
  errorMessage: string | undefined;
  retryRevision: number;
  handleRetry: () => void;
}

export function resolveHistoryLedgerLifecycle(params: {
  activeScope: string;
  isAuthenticated: boolean;
  simulationMode: boolean;
  storageCorrupt: boolean;
  isBn: boolean;
}): Omit<HistoryLedgerLifecycleState, 'retryRevision' | 'handleRetry'> {
  const { activeScope, isAuthenticated, simulationMode, storageCorrupt, isBn } = params;
  const corrupt = !simulationMode && (storageCorrupt || hasCorruptScopedDomainStorage(activeScope));
  return {
    loadState: corrupt ? 'error' : 'ready',
    externalState: simulationMode ? 'ready' : isAuthenticated ? 'unavailable' : undefined,
    errorMessage: corrupt
      ? (isBn
          ? 'অ্যাকাউন্টের সংরক্ষিত লেজার ডেটা পড়া যায়নি। পুনরুদ্ধারের জন্য আবার চেষ্টা করুন।'
          : 'Unable to verify this account’s stored event history. Retry to restore clean records.')
      : undefined,
  };
}

export function useHistoryLedgerLifecycle(params: {
  activeScope: string;
  isAuthenticated: boolean;
  simulationMode: boolean;
  notificationsError: boolean;
  retryLoadNotifications: () => void;
  isBn: boolean;
}): HistoryLedgerLifecycleState {
  const { activeScope, isAuthenticated, simulationMode, notificationsError, retryLoadNotifications, isBn } = params;
  const [retryRevision, setRetryRevision] = useState(0);

  const handleRetry = useCallback(() => {
    retryLoadNotifications();
    setRetryRevision((prev) => prev + 1);
  }, [retryLoadNotifications]);

  const resolved = resolveHistoryLedgerLifecycle({
    activeScope,
    isAuthenticated,
    simulationMode,
    storageCorrupt: notificationsError,
    isBn,
  });

  return {
    ...resolved,
    retryRevision,
    handleRetry,
  };
}
