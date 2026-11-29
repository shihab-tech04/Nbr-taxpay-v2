import type { PaymentTransaction } from '../types/tax';
import { getActiveWalkInSessionId } from './accountSession';
import { buildPaymentNotification, prependScopedNotification } from './domainNotifications';
import { createExperimentalTransaction } from './mockLedgerAdapter';
import type { ScopedDomainData } from './scopedDomainSeeds';
import { readScopedDomainData, writeScopedDomainDataStrict } from './scopedDomainStorage';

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
  txData: NewTransactionInput;
  activeScope: string;
  isAuthenticated: boolean;
  currentTransactions: readonly PaymentTransaction[];
  persistedTransactions: readonly PaymentTransaction[];
  inFlightMap: Map<string, PaymentTransaction>;
}): { tx: PaymentTransaction; alreadyPersisted: boolean; source: 'persisted' | 'in_flight' | 'new' } {
  const { txData, activeScope, isAuthenticated, currentTransactions, persistedTransactions, inFlightMap } = params;
  const cleanKey = txData.idempotencyKey?.trim() || undefined;
  if (cleanKey) {
    if (txData.ownerScope !== activeScope) {
      throw new Error('Transaction owner scope does not match active account scope.');
    }
    if (activeScope === 'walkin') {
      const activeSid = getActiveWalkInSessionId();
      if (!activeSid || txData.walkInSessionId !== activeSid) {
        throw new Error('Walk-in keyed transaction must match active walk-in session identity.');
      }
    }
  }
  const ownerScope = txData.ownerScope ?? activeScope;
  const walkInSessionId =
    ownerScope === 'walkin' ? (txData.walkInSessionId ?? getActiveWalkInSessionId()) : txData.walkInSessionId;
  const cacheKey = getIdempotencyCacheKey(cleanKey, ownerScope, walkInSessionId);
  const persistedMatch =
    findTransactionByIdempotencyKey(persistedTransactions, cleanKey, ownerScope, walkInSessionId) ??
    findTransactionByIdempotencyKey(currentTransactions, cleanKey, ownerScope, walkInSessionId);
  if (persistedMatch) {
    if (cacheKey) inFlightMap.delete(cacheKey);
    return { tx: persistedMatch, alreadyPersisted: true, source: 'persisted' };
  }
  const inFlightMatch = cacheKey ? inFlightMap.get(cacheKey) ?? null : null;
  if (inFlightMatch) {
    return { tx: inFlightMatch, alreadyPersisted: false, source: 'in_flight' };
  }
  const created = createExperimentalTransaction({
    ...txData,
    ...(cleanKey ? { idempotencyKey: cleanKey } : {}),
    ownerScope,
    walkInSessionId,
    originMode: txData.originMode ?? (isAuthenticated ? 'signed_in' : 'walk_in'),
  });
  if (cacheKey) inFlightMap.set(cacheKey, created);
  return { tx: created, alreadyPersisted: false, source: 'new' };
}

export function persistIdempotentTransaction(params: {
  txData: NewTransactionInput;
  activeScope: string;
  isAuthenticated: boolean;
  currentData: ScopedDomainData;
  inFlightMap: Map<string, PaymentTransaction>;
}): { tx: PaymentTransaction; nextData: ScopedDomainData | null } {
  const { txData, activeScope, isAuthenticated, currentData, inFlightMap } = params;
  const persistedData = readScopedDomainData(activeScope);
  const prepared = prepareIdempotentTransaction({
    txData, activeScope, isAuthenticated,
    currentTransactions: currentData.transactions,
    persistedTransactions: persistedData.transactions,
    inFlightMap,
  });
  if (prepared.alreadyPersisted) {
    const inCurrent = currentData.transactions.some((t) => t.transactionRef === prepared.tx.transactionRef);
    return { tx: prepared.tx, nextData: inCurrent ? null : persistedData };
  }
  const cacheKey = getIdempotencyCacheKey(prepared.tx.idempotencyKey, activeScope, prepared.tx.walkInSessionId);
  const recorded = recordTransactionIdempotently(currentData, prepared.tx, activeScope, isAuthenticated);
  try {
    writeScopedDomainDataStrict(activeScope, recorded.next);
    const confirmed = readScopedDomainData(activeScope).transactions.find(
      (t) =>
        t.transactionRef === recorded.tx.transactionRef &&
        t.ownerScope === activeScope &&
        (!recorded.tx.idempotencyKey || t.idempotencyKey === recorded.tx.idempotencyKey) &&
        (activeScope !== 'walkin' || t.walkInSessionId === recorded.tx.walkInSessionId)
    );
    if (!confirmed) {
      throw new Error('Could not confirm payment recording in browser storage.');
    }
    if (cacheKey) inFlightMap.delete(cacheKey);
    return { tx: confirmed, nextData: recorded.next };
  } catch (err) {
    if (cacheKey) inFlightMap.delete(cacheKey);
    throw err;
  }
}
