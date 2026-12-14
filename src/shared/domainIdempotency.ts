import type { PaymentTransaction } from '../types/tax';
import { getActiveWalkInSessionId } from './accountSession';
import { buildPaymentNotification, prependScopedNotification } from './domainNotifications';
import { syncTransactionToDisconnectedDemoRepoStrict } from './disconnectedDemoSync';
import {
  captureRepoPreExistingKeys,
  rollbackPartialCrossStoreWrite,
  type PersistTransactionHooks,
} from './disconnectedSyncRecovery';
import { isExplicitDisconnectedDemoMode, loadDemoRepositoryStore } from './disconnectedDemoValidation';
import { createExperimentalTransaction } from './mockLedgerAdapter';
import { isRestrictedOperationAllowed } from './previewPolicy';
import type { ScopedDomainData } from './scopedDomainSeeds';
import {
  readDurableScopedDomainData,
  readScopedDomainStorageRaw,
  writeScopedDomainDataStrict,
} from './scopedDomainStorage';

export type NewTransactionInput = Omit<
  PaymentTransaction,
  'id' | 'createdAt' | 'transactionRef' | 'challanNumber' | 'bankRef'
>;

export function getIdempotencyCacheKey(
  idempotencyKey: string | undefined,
  activeScope: string,
  walkInSessionId?: string
): string | null {
  const cleanKey = idempotencyKey?.trim();
  if (!cleanKey) return null;
  const sid = activeScope === 'walkin' ? (walkInSessionId?.trim() || getActiveWalkInSessionId()) : '';
  return `${activeScope}:${sid}:${cleanKey}`;
}

export function findTransactionByIdempotencyKey(
  transactions: readonly PaymentTransaction[],
  idempotencyKey: string | undefined,
  activeScope: string,
  walkInSessionId?: string
): PaymentTransaction | null {
  const cleanKey = idempotencyKey?.trim();
  if (!cleanKey || !activeScope) return null;
  const expectedSession =
    activeScope === 'walkin'
      ? (walkInSessionId !== undefined ? walkInSessionId.trim() : getActiveWalkInSessionId())
      : undefined;
  if (activeScope === 'walkin' && !expectedSession) return null;
  return (
    transactions.find(
      (t) =>
        t.idempotencyKey === cleanKey &&
        t.ownerScope === activeScope &&
        (activeScope !== 'walkin' || t.walkInSessionId === expectedSession)
    ) ?? null
  );
}

export function recordTransactionIdempotently(
  curr: ScopedDomainData,
  newTx: PaymentTransaction,
  activeScope: string,
  isAuthenticated: boolean
): { next: ScopedDomainData; tx: PaymentTransaction; duplicated: boolean } {
  const existing = findTransactionByIdempotencyKey(
    curr.transactions,
    newTx.idempotencyKey,
    activeScope,
    newTx.walkInSessionId
  );
  if (existing) {
    return { next: curr, tx: existing, duplicated: true };
  }
  return {
    tx: newTx,
    duplicated: false,
    next: {
      ...curr,
      transactions: [newTx, ...curr.transactions],
      notifications:
        isAuthenticated && activeScope !== 'walkin'
          ? prependScopedNotification(curr.notifications, buildPaymentNotification(activeScope, newTx))
          : curr.notifications,
    },
  };
}

export function prepareIdempotentTransaction(params: {
  txData: NewTransactionInput; activeScope: string; isAuthenticated: boolean;
  persistedTransactions: readonly PaymentTransaction[]; inFlightMap: Map<string, PaymentTransaction>;
}): { tx: PaymentTransaction; alreadyPersisted: boolean; source: 'persisted' | 'in_flight' | 'new' } {
  const { txData, activeScope, isAuthenticated, persistedTransactions, inFlightMap } = params;
  const cleanKey = txData.idempotencyKey?.trim() || undefined;
  if (cleanKey) {
    if (txData.ownerScope !== activeScope) throw new Error('Transaction owner scope does not match active account scope.');
    if (activeScope === 'walkin') {
      const activeSid = getActiveWalkInSessionId();
      if (!activeSid || txData.walkInSessionId !== activeSid) throw new Error('Walk-in keyed transaction must match active walk-in session identity.');
    }
  }
  const ownerScope = txData.ownerScope ?? activeScope;
  const walkInSessionId = ownerScope === 'walkin' ? (txData.walkInSessionId ?? getActiveWalkInSessionId()) : txData.walkInSessionId;
  const cacheKey = getIdempotencyCacheKey(cleanKey, ownerScope, walkInSessionId);
  const persistedMatch = findTransactionByIdempotencyKey(persistedTransactions, cleanKey, ownerScope, walkInSessionId);
  if (persistedMatch) {
    if (cacheKey) inFlightMap.delete(cacheKey);
    return { tx: persistedMatch, alreadyPersisted: true, source: 'persisted' };
  }
  const inFlightMatch = cacheKey ? inFlightMap.get(cacheKey) ?? null : null;
  if (inFlightMatch) return { tx: inFlightMatch, alreadyPersisted: false, source: 'in_flight' };
  const reservedReferences = new Set<string>();
  for (const tx of persistedTransactions) if (tx.transactionRef) reservedReferences.add(tx.transactionRef);
  for (const tx of inFlightMap.values()) if (tx.transactionRef) reservedReferences.add(tx.transactionRef);
  if (isExplicitDisconnectedDemoMode() && isRestrictedOperationAllowed('payment_submit') && typeof window !== 'undefined' && window.localStorage) {
    try {
      for (const tx of loadDemoRepositoryStore(window.localStorage).transactions) {
        if (tx.reference) reservedReferences.add(tx.reference);
      }
    } catch { /* ignore unreadable demo repo */ }
  }
  const created = createExperimentalTransaction(
    {
      ...txData, ...(cleanKey ? { idempotencyKey: cleanKey } : {}), ownerScope, walkInSessionId,
      originMode: txData.originMode ?? (isAuthenticated ? 'signed_in' : 'walk_in'),
    },
    reservedReferences
  );
  if (cacheKey) inFlightMap.set(cacheKey, created);
  return { tx: created, alreadyPersisted: false, source: 'new' };
}

export function persistIdempotentTransaction(params: {
  txData: NewTransactionInput; activeScope: string; isAuthenticated: boolean;
  currentData: ScopedDomainData; inFlightMap: Map<string, PaymentTransaction>; hooks?: PersistTransactionHooks;
}): { tx: PaymentTransaction; nextData: ScopedDomainData | null } {
  const { txData, activeScope, isAuthenticated, currentData, inFlightMap, hooks } = params;
  const durableBefore = readDurableScopedDomainData(activeScope);
  if (durableBefore.corrupt) throw new Error('Scoped storage is corrupted; cannot safely record payment.');
  const persistedTransactions = durableBefore.exists ? durableBefore.data.transactions : [];
  const prepared = prepareIdempotentTransaction({ txData, activeScope, isAuthenticated, persistedTransactions, inFlightMap });
  if (prepared.alreadyPersisted) {
    syncTransactionToDisconnectedDemoRepoStrict(prepared.tx, activeScope, isAuthenticated, undefined, hooks);
    const inCurrent = currentData.transactions.some((t) => t.transactionRef === prepared.tx.transactionRef);
    return { tx: prepared.tx, nextData: inCurrent ? null : durableBefore.data };
  }
  const cacheKey = getIdempotencyCacheKey(prepared.tx.idempotencyKey, activeScope, prepared.tx.walkInSessionId);
  const previousScopedRaw = readScopedDomainStorageRaw(activeScope);
  const baseForWrite = durableBefore.exists
    ? { ...currentData, transactions: durableBefore.data.transactions, notifications: durableBefore.data.notifications }
    : currentData;
  const recorded = recordTransactionIdempotently(baseForWrite, prepared.tx, activeScope, isAuthenticated);
  const preExistingRepo = captureRepoPreExistingKeys(recorded.tx, activeScope, isAuthenticated);
  try {
    writeScopedDomainDataStrict(activeScope, recorded.next);
    const readBack = readDurableScopedDomainData(activeScope);
    if (!readBack.exists || readBack.corrupt) throw new Error('Could not verify saved scoped payment storage.');
    const confirmed = readBack.data.transactions.find((t) =>
      t.transactionRef === recorded.tx.transactionRef && t.ownerScope === activeScope && t.category === recorded.tx.category &&
      t.totalAmount === recorded.tx.totalAmount && (!recorded.tx.idempotencyKey || t.idempotencyKey === recorded.tx.idempotencyKey) &&
      (activeScope !== 'walkin' || t.walkInSessionId === recorded.tx.walkInSessionId));
    if (!confirmed) throw new Error('Could not confirm payment recording in browser storage.');
    hooks?.onAfterScopedWrite?.(confirmed);
    syncTransactionToDisconnectedDemoRepoStrict(confirmed, activeScope, isAuthenticated, undefined, hooks);
    if (cacheKey) inFlightMap.delete(cacheKey);
    return { tx: confirmed, nextData: recorded.next };
  } catch (err) {
    const rollbackErrors = rollbackPartialCrossStoreWrite({
      activeScope, tx: recorded.tx, previousScopedRaw, writtenScopedData: recorded.next, preExistingRepo, hooks,
    });
    if (cacheKey) inFlightMap.delete(cacheKey);
    if (rollbackErrors.length > 0) {
      const primaryMsg = err instanceof Error ? err.message : String(err);
      throw new Error(`${primaryMsg} [Rollback failed: ${rollbackErrors.map((e) => e.message).join('; ')}]`, { cause: err });
    }
    throw err;
  }
}
