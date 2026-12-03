import type { PaymentTransaction } from '../types/tax';
import { readAppStorage, removeAppStorageStrict, writeAppStorageStrict } from './storageAdapter';
import {
  DEMO_REPOSITORY_KEY,
  equalDemoActor,
  isExplicitDisconnectedDemoMode,
  loadDemoRepositoryStore,
  type DemoActor,
} from './disconnectedDemoValidation';
import {
  mapPaymentTransactionToDemoIntent,
  resolveDisconnectedSyncActor,
  syncTransactionToDisconnectedDemoRepoStrict,
  type DisconnectedSyncHooks,
} from './disconnectedDemoSync';
import { isRestrictedOperationAllowed } from './previewPolicy';
import { readDurableScopedDomainData, readScopedDomainData, readScopedDomainStorageRaw, restoreScopedDomainStorageRaw, writeScopedDomainDataStrict, type ScopedDomainData } from './scopedDomainStorage';

const SYNC_RECOVERY_JOURNAL_KEY = 'sohojkor.sync-recovery.v1';

interface PendingAbortEntry {
  scope: string;
  actor: DemoActor;
  idempotencyKey: string;
  reference: string;
  recordedAt: string;
}

export interface PersistTransactionHooks extends DisconnectedSyncHooks {
  onAfterScopedWrite?: (tx: PaymentTransaction) => void;
  onBeforeRollback?: () => void;
}

function isValidPendingAbortEntry(item: unknown): item is PendingAbortEntry {
  if (!item || typeof item !== 'object') return false;
  const e = item as Partial<PendingAbortEntry>;
  return (
    typeof e.scope === 'string' && e.scope.length > 0 &&
    Boolean(e.actor) && (e.actor?.kind === 'account' || e.actor?.kind === 'guest') && typeof e.actor.id === 'string' && e.actor.id.length > 0 &&
    typeof e.idempotencyKey === 'string' && e.idempotencyKey.length > 0 &&
    typeof e.reference === 'string' && e.reference.length > 0 &&
    typeof e.recordedAt === 'string'
  );
}

export function readRecoveryJournalState(): { exists: boolean; corrupt: boolean; entries: PendingAbortEntry[] } {
  const raw = readAppStorage(SYNC_RECOVERY_JOURNAL_KEY);
  if (raw === null) return { exists: false, corrupt: false, entries: [] };
  if (!raw.trim()) return { exists: true, corrupt: true, entries: [] };
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { exists: true, corrupt: true, entries: [] };
    const entries = parsed.filter(isValidPendingAbortEntry);
    return { exists: true, corrupt: entries.length !== parsed.length, entries };
  } catch {
    return { exists: true, corrupt: true, entries: [] };
  }
}

function writeRecoveryEntries(entries: PendingAbortEntry[]): void {
  if (entries.length === 0) {
    removeAppStorageStrict(SYNC_RECOVERY_JOURNAL_KEY);
  } else {
    writeAppStorageStrict(SYNC_RECOVERY_JOURNAL_KEY, JSON.stringify(entries));
  }
}

export function captureRepoPreExistingKeys(
  tx: PaymentTransaction,
  activeScope: string,
  isAuthenticated: boolean
): { actor: DemoActor; idempotencyKey: string; reference: string; existedBefore: boolean } | null {
  if (!isExplicitDisconnectedDemoMode() || !isRestrictedOperationAllowed('payment_submit')) return null;
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('Disconnected demo storage is unavailable.');
  }
  const actor = resolveDisconnectedSyncActor(tx, activeScope, isAuthenticated);
  const intent = mapPaymentTransactionToDemoIntent(tx);
  if (!intent) return null;
  const store = loadDemoRepositoryStore(window.localStorage);
  const existedBefore = store.transactions.some(
    (item) => equalDemoActor(item.payer, actor) && item.idempotencyKey === intent.idempotencyKey
  );
  return { actor, idempotencyKey: intent.idempotencyKey, reference: intent.reference, existedBefore };
}

function surgicalRevertRepoEntry(actor: DemoActor, idempotencyKey: string, reference: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const raw = window.localStorage.getItem(DEMO_REPOSITORY_KEY);
  if (raw === null) return;
  const store = loadDemoRepositoryStore(window.localStorage);
  const idx = store.transactions.findIndex(
    (t) => equalDemoActor(t.payer, actor) && t.idempotencyKey === idempotencyKey && t.reference === reference
  );
  if (idx < 0) return;
  const removedId = store.transactions[idx].id;
  const nextTransactions = store.transactions.filter((t) => t.id !== removedId);
  const nextNotices = store.notices.filter((n) => !n.eventId.startsWith(`${removedId}:`));
  const nextCases = store.cases.filter((c) => c.transactionId !== removedId);
  writeAppStorageStrict(DEMO_REPOSITORY_KEY, JSON.stringify({ ...store, transactions: nextTransactions, notices: nextNotices, cases: nextCases }));
}

export function rollbackPartialCrossStoreWrite(params: {
  activeScope: string;
  tx: PaymentTransaction;
  previousScopedRaw: string | null;
  writtenScopedData: ScopedDomainData;
  preExistingRepo: { actor: DemoActor; idempotencyKey: string; reference: string; existedBefore: boolean } | null;
  hooks?: PersistTransactionHooks;
}): Error[] {
  const rollbackErrors: Error[] = [];
  try {
    params.hooks?.onBeforeRollback?.();
    if (params.preExistingRepo && !params.preExistingRepo.existedBefore) {
      try {
        surgicalRevertRepoEntry(params.preExistingRepo.actor, params.preExistingRepo.idempotencyKey, params.preExistingRepo.reference);
      } catch (repoErr) {
        const msg = repoErr instanceof Error ? repoErr.message : String(repoErr);
        rollbackErrors.push(new Error(`Demo repository rollback failed: ${msg}`));
        try {
          const journal = readRecoveryJournalState();
          if (journal.corrupt) {
            rollbackErrors.push(new Error('Recovery journal was corrupted before recording failed rollback entry.'));
          }
          const entries = [...journal.entries];
          if (!entries.some((e) => e.scope === params.activeScope && e.idempotencyKey === params.preExistingRepo!.idempotencyKey)) {
            entries.push({ scope: params.activeScope, actor: params.preExistingRepo.actor, idempotencyKey: params.preExistingRepo.idempotencyKey, reference: params.preExistingRepo.reference, recordedAt: new Date().toISOString() });
            writeRecoveryEntries(entries);
          }
        } catch (journalErr) {
          const jMsg = journalErr instanceof Error ? journalErr.message : String(journalErr);
          rollbackErrors.push(new Error(`Recovery journal write failed: ${jMsg}`));
        }
      }
    }
    const latestScopedRaw = readScopedDomainStorageRaw(params.activeScope);
    if (latestScopedRaw === JSON.stringify(params.writtenScopedData) || latestScopedRaw === null) {
      restoreScopedDomainStorageRaw(params.activeScope, params.previousScopedRaw);
    } else {
      const current = readDurableScopedDomainData(params.activeScope);
      if (!current.corrupt && current.exists) {
        const fullData = readScopedDomainData(params.activeScope, { includeAllSessions: true });
        writeScopedDomainDataStrict(params.activeScope, {
          ...fullData,
          transactions: fullData.transactions.filter((t) => t.transactionRef !== params.tx.transactionRef),
          notifications: fullData.notifications.filter((n) => n.targetRef !== params.tx.transactionRef),
        });
      } else {
        restoreScopedDomainStorageRaw(params.activeScope, params.previousScopedRaw);
      }
    }
  } catch (scopedErr) {
    const msg = scopedErr instanceof Error ? scopedErr.message : String(scopedErr);
    rollbackErrors.push(new Error(`Scoped storage rollback failed: ${msg}`));
  }
  return rollbackErrors;
}

export function reconcileScopedWithDisconnectedRepo(activeScope: string, isAuthenticated: boolean): void {
  if (!isExplicitDisconnectedDemoMode() || !isRestrictedOperationAllowed('payment_submit')) return;
  if (typeof window === 'undefined' || !window.localStorage) return;
  const durable = readDurableScopedDomainData(activeScope);
  if (durable.corrupt) return;
  const journal = readRecoveryJournalState();
  if (journal.entries.length > 0) {
    const fullTransactions = readScopedDomainData(activeScope, { includeAllSessions: true }).transactions;
    const remaining: PendingAbortEntry[] = [];
    for (const entry of journal.entries) {
      if (entry.scope !== activeScope) { remaining.push(entry); continue; }
      const stillScoped = fullTransactions.some(
        (t) => (t.idempotencyKey && t.idempotencyKey === entry.idempotencyKey) || t.transactionRef === entry.reference
      );
      if (!stillScoped) {
        try { surgicalRevertRepoEntry(entry.actor, entry.idempotencyKey, entry.reference); } catch { remaining.push(entry); }
      }
    }
    try { writeRecoveryEntries(remaining); } catch { /* ignore read-only cleanup failure after valid revert */ }
  }
  if (!durable.exists) return;
  for (const tx of durable.data.transactions) {
    if (tx.ownerScope !== activeScope || (tx.status !== 'Completed' && tx.status !== 'Failed')) continue;
    syncTransactionToDisconnectedDemoRepoStrict(tx, activeScope, isAuthenticated);
  }
}
