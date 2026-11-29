import type { PaymentTransaction } from '../types/tax';
import { getActiveWalkInSessionId } from './accountSession';
import { buildPaymentNotification, prependScopedNotification } from './domainNotifications';
import { createExperimentalTransaction } from './mockLedgerAdapter';
import type { ScopedDomainData } from './scopedDomainSeeds';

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
  const sid = activeScope === 'walkin' ? (walkInSessionId || getActiveWalkInSessionId()) : '';
  return `${activeScope}:${sid}:${cleanKey}`;
}

export function findTransactionByIdempotencyKey(
  transactions: readonly PaymentTransaction[],
  idempotencyKey: string | undefined,
  activeScope: string,
  walkInSessionId?: string
): PaymentTransaction | null {
  const cleanKey = idempotencyKey?.trim();
  if (!cleanKey) return null;
  return (
    transactions.find(
      (t) =>
        t.idempotencyKey === cleanKey &&
        (!t.ownerScope || t.ownerScope === activeScope) &&
        (activeScope !== 'walkin' || !walkInSessionId || !t.walkInSessionId || t.walkInSessionId === walkInSessionId)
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
}): { tx: PaymentTransaction; alreadyPersisted: boolean } {
  const { txData, activeScope, isAuthenticated, currentTransactions, persistedTransactions, inFlightMap } = params;
  const ownerScope = txData.ownerScope ?? activeScope;
  const walkInSessionId =
    ownerScope === 'walkin' ? (txData.walkInSessionId ?? getActiveWalkInSessionId()) : txData.walkInSessionId;
  const cacheKey = getIdempotencyCacheKey(txData.idempotencyKey, ownerScope, walkInSessionId);
  const existing =
    findTransactionByIdempotencyKey(currentTransactions, txData.idempotencyKey, ownerScope, walkInSessionId) ??
    findTransactionByIdempotencyKey(persistedTransactions, txData.idempotencyKey, ownerScope, walkInSessionId) ??
    (cacheKey ? inFlightMap.get(cacheKey) ?? null : null);
  if (existing) {
    return { tx: existing, alreadyPersisted: true };
  }
  const created = createExperimentalTransaction({
    ...txData,
    ownerScope,
    walkInSessionId,
    originMode: txData.originMode ?? (isAuthenticated ? 'signed_in' : 'walk_in'),
  });
  if (cacheKey) inFlightMap.set(cacheKey, created);
  return { tx: created, alreadyPersisted: false };
}
