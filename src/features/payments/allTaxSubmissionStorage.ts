import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { findTransactionByIdempotencyKey } from '../../shared/domainIdempotency';
import { clearGuestAllTaxRecovery, patchGuestAllTaxRecoverySubmission, type GuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import { readDurableScopedDomainData } from '../../shared/scopedDomainStorage';
import type { PaymentDraft, PaymentTransaction } from '../../types/tax';

const ALLTAX_SUBMISSION_PREFIX = 'sohojkor_alltax_submission_v1_';
export interface AllTaxStaleSubmissionCleanupIntent {
  activeScope: string; activeDraftId?: string; idempotencyKey?: string; updatedAt?: string;
  walkInSessionId?: string; clearGuestSubmissionFields?: boolean; guestSubmissionKey?: string; guestCompletedTransactionRef?: string;
}
export interface AllTaxSubmissionAttemptRecord {
  idempotencyKey: string; ownerScope: string; walkInSessionId?: string; activeDraftId?: string;
  payloadSignature: string; status: 'in_flight' | 'cleanup_pending'; txRef?: string; updatedAt: string;
}
function getSessionStorage(): Storage | null {
  try { return typeof window !== 'undefined' ? window.sessionStorage : null; } catch { return null; }
}
function getStorageKey(activeScope: string): string { return `${ALLTAX_SUBMISSION_PREFIX}${activeScope}`; }
function getDraftStorageKey(activeScope: string, draftId: string): string { return `${ALLTAX_SUBMISSION_PREFIX}${activeScope}__draft__${draftId}`; }
export function createAllTaxIdempotencyKey(activeDraftId?: string): string {
  const suffix = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return activeDraftId ? `alltax-draft:${activeDraftId}:${suffix}` : `alltax-${suffix}`;
}
export function getDraftIdFromAllTaxIdempotencyKey(idempotencyKey?: string): string | undefined {
  if (typeof idempotencyKey !== 'string' || !idempotencyKey.startsWith('alltax-draft:')) return undefined;
  const rest = idempotencyKey.slice('alltax-draft:'.length);
  const sep = rest.lastIndexOf(':');
  return sep > 0 && rest.slice(sep + 1).trim().length > 0 ? rest.slice(0, sep) : undefined;
}
export function isNoDraftAllTaxIdempotencyKey(idempotencyKey?: string): boolean {
  return typeof idempotencyKey === 'string' && idempotencyKey.startsWith('alltax-') && !idempotencyKey.startsWith('alltax-draft:') && idempotencyKey.slice('alltax-'.length).trim().length > 0;
}
export function doesIdempotencyKeyMatchDraft(idempotencyKey: string | undefined, activeDraftId?: string): boolean {
  return Boolean(idempotencyKey && (activeDraftId ? getDraftIdFromAllTaxIdempotencyKey(idempotencyKey) === activeDraftId : isNoDraftAllTaxIdempotencyKey(idempotencyKey)));
}

function parseRecordAtKey(storage: Storage, key: string, activeScope: string, readOnly = false): AllTaxSubmissionAttemptRecord | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AllTaxSubmissionAttemptRecord>;
    const validShape = Boolean(parsed && typeof parsed === 'object' && typeof parsed.idempotencyKey === 'string' && parsed.idempotencyKey.trim() && parsed.ownerScope === activeScope && typeof parsed.payloadSignature === 'string' && parsed.payloadSignature.trim() && (parsed.status === 'in_flight' || parsed.status === 'cleanup_pending') && doesIdempotencyKeyMatchDraft(parsed.idempotencyKey, parsed.activeDraftId));
    if (!validShape) { if (!readOnly) { try { storage.removeItem(key); } catch { /* ignore */ } } return null; }
    if (activeScope === 'walkin' && (!parsed.walkInSessionId || parsed.walkInSessionId !== getActiveWalkInSessionId())) return null;
    return parsed as AllTaxSubmissionAttemptRecord;
  } catch { if (!readOnly) { try { storage.removeItem(key); } catch { /* ignore */ } } return null; }
}

export function readAllTaxSubmissionRecord(activeScope: string, options?: { activeDraftId?: string; requireNoDraft?: boolean; readOnly?: boolean }): AllTaxSubmissionAttemptRecord | null {
  const storage = activeScope ? getSessionStorage() : null;
  if (!storage) return null;
  const ro = Boolean(options?.readOnly);
  if (options?.activeDraftId) {
    const draftRec = parseRecordAtKey(storage, getDraftStorageKey(activeScope, options.activeDraftId), activeScope, ro);
    if (draftRec && draftRec.activeDraftId === options.activeDraftId) return draftRec;
    const primary = parseRecordAtKey(storage, getStorageKey(activeScope), activeScope, ro);
    return primary && primary.activeDraftId === options.activeDraftId ? primary : null;
  }
  const primary = parseRecordAtKey(storage, getStorageKey(activeScope), activeScope, ro);
  if (options?.requireNoDraft) return primary && !primary.activeDraftId ? primary : null;
  if (primary) return primary;
  const draftPrefix = `${ALLTAX_SUBMISSION_PREFIX}${activeScope}__draft__`;
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      const rec = k && k.startsWith(draftPrefix) ? parseRecordAtKey(storage, k, activeScope, ro) : null;
      if (rec) return rec;
    }
  } catch { /* ignore */ }
  return null;
}

export function writeAllTaxSubmissionRecord(activeScope: string, record: Omit<AllTaxSubmissionAttemptRecord, 'ownerScope' | 'updatedAt'>): void {
  if (!activeScope || !doesIdempotencyKeyMatchDraft(record.idempotencyKey, record.activeDraftId)) return;
  const storage = getSessionStorage();
  if (!storage) return;
  const full: AllTaxSubmissionAttemptRecord = { ...record, ownerScope: activeScope, ...(activeScope === 'walkin' ? { walkInSessionId: record.walkInSessionId ?? getActiveWalkInSessionId() } : {}), updatedAt: new Date().toISOString() };
  const primaryKey = getStorageKey(activeScope);
  const currentPrimary = parseRecordAtKey(storage, primaryKey, activeScope);
  if (full.activeDraftId) {
    try { storage.setItem(getDraftStorageKey(activeScope, full.activeDraftId), JSON.stringify(full)); } catch { /* ignore */ }
  } else if (currentPrimary?.activeDraftId && currentPrimary.status === 'cleanup_pending') {
    try { storage.setItem(getDraftStorageKey(activeScope, currentPrimary.activeDraftId), JSON.stringify(currentPrimary)); } catch { /* ignore */ }
  }
  const protectOtherPending = Boolean(currentPrimary && currentPrimary.status === 'cleanup_pending' && currentPrimary.idempotencyKey !== full.idempotencyKey && currentPrimary.activeDraftId !== full.activeDraftId && full.status !== 'cleanup_pending');
  if (!protectOtherPending) { try { storage.setItem(primaryKey, JSON.stringify(full)); } catch { /* ignore */ } }
  if (activeScope === 'walkin' && !full.activeDraftId) {
    patchGuestAllTaxRecoverySubmission(activeScope, { submissionKey: full.idempotencyKey, completedTransactionRef: full.txRef, cleanupPending: full.status === 'cleanup_pending' });
  }
}

export function clearAllTaxSubmissionRecord(activeScope: string, options?: { activeDraftId?: string; idempotencyKey?: string; preserveCleanupPending?: boolean }): void {
  const storage = activeScope ? getSessionStorage() : null;
  if (!storage) return;
  const targetDraftId = options?.activeDraftId ?? getDraftIdFromAllTaxIdempotencyKey(options?.idempotencyKey);
  const targetKey = options?.idempotencyKey;
  const canClear = (rec: AllTaxSubmissionAttemptRecord | null) => {
    if (!rec) return true;
    if (options?.preserveCleanupPending && rec.status === 'cleanup_pending') return false;
    if (targetKey && rec.idempotencyKey !== targetKey) return false;
    if (targetDraftId !== undefined && rec.activeDraftId !== targetDraftId) return false;
    return !(options && !targetDraftId && !targetKey && rec.activeDraftId);
  };
  if (targetDraftId) {
    const dKey = getDraftStorageKey(activeScope, targetDraftId);
    if (canClear(parseRecordAtKey(storage, dKey, activeScope))) { try { storage.removeItem(dKey); } catch { /* ignore */ } }
  }
  const pKey = getStorageKey(activeScope);
  const pRec = parseRecordAtKey(storage, pKey, activeScope);
  if (canClear(pRec)) {
    try { storage.removeItem(pKey); } catch { /* ignore */ }
    if (!options && pRec?.activeDraftId) { try { storage.removeItem(getDraftStorageKey(activeScope, pRec.activeDraftId)); } catch { /* ignore */ } }
  }
}

export function findCommittedAllTaxTransaction(params: {
  activeScope: string; walkInSessionId?: string; idempotencyKey?: string; activeDraftId?: string;
  expectedTxRef?: string; drafts?: readonly PaymentDraft[]; transactions: readonly PaymentTransaction[];
}): PaymentTransaction | null {
  const { activeScope, idempotencyKey, activeDraftId, expectedTxRef, drafts, transactions } = params;
  const walkInSid = activeScope === 'walkin' ? (params.walkInSessionId ?? getActiveWalkInSessionId()) : undefined;
  if (!activeScope || (activeScope === 'walkin' && !walkInSid)) return null;
  const durable = readDurableScopedDomainData(activeScope);
  const pool: PaymentTransaction[] = [...transactions, ...(durable.exists && !durable.corrupt ? durable.data.transactions : [])];
  const isAllTaxInScope = (tx: PaymentTransaction) => {
    if (tx.category === 'travel_tax' || tx.category === 'gift_tax') return false;
    const txScope = tx.ownerScope ?? (tx.originMode === 'walk_in' ? 'walkin' : undefined);
    if (txScope !== activeScope || (activeScope === 'walkin' && tx.walkInSessionId !== walkInSid)) return false;
    return (!expectedTxRef || tx.transactionRef === expectedTxRef) && doesIdempotencyKeyMatchDraft(tx.idempotencyKey, activeDraftId);
  };
  if (idempotencyKey && doesIdempotencyKeyMatchDraft(idempotencyKey, activeDraftId)) {
    const byKey = findTransactionByIdempotencyKey(pool, idempotencyKey, activeScope, walkInSid);
    if (byKey && isAllTaxInScope(byKey)) return byKey;
  }
  const draftStillUndeleted = Boolean(activeDraftId && (drafts ? drafts.some((d) => d.id === activeDraftId && d.category !== 'travel_tax' && d.category !== 'gift_tax') : readAllTaxSubmissionRecord(activeScope, { activeDraftId, readOnly: true })?.activeDraftId === activeDraftId));
  return activeDraftId && draftStillUndeleted ? (pool.find((tx) => isAllTaxInScope(tx)) ?? null) : null;
}

export function resolveInitialAllTaxPendingCommit(params: {
  activeScope: string; isAuthenticated: boolean; resolvedDraft: PaymentDraft | null; explicitDraftRequest?: boolean; hasExplicitNewSeed?: boolean;
  guestRecovered: GuestAllTaxRecovery | null; drafts: readonly PaymentDraft[]; transactions: readonly PaymentTransaction[]; isBn: boolean;
}) {
  const { activeScope, isAuthenticated, resolvedDraft, explicitDraftRequest, hasExplicitNewSeed, guestRecovered, drafts, transactions, isBn } = params;
  const empty = { completedTx: null as PaymentTransaction | null, submissionKey: undefined as string | undefined, cleanupDraftId: undefined as string | undefined, pendingCleanup: false, channelMode: undefined as PaymentChannelMode | undefined, paymentChannel: undefined as ActivePaymentChannel | undefined, submitError: '', staleCleanup: null as AllTaxStaleSubmissionCleanupIntent | null };
  if (hasExplicitNewSeed && !resolvedDraft) return empty;
  if (!isAuthenticated) {
    if (activeScope !== 'walkin') return empty;
    const subRec = readAllTaxSubmissionRecord(activeScope, { requireNoDraft: true, readOnly: true });
    const candidateKey = guestRecovered?.submissionKey || subRec?.idempotencyKey;
    const expectedTxRef = guestRecovered?.completedTransactionRef || subRec?.txRef;
    const committedTx = candidateKey && isNoDraftAllTaxIdempotencyKey(candidateKey) ? findCommittedAllTaxTransaction({ activeScope, walkInSessionId: guestRecovered?.walkInSessionId ?? subRec?.walkInSessionId, idempotencyKey: candidateKey, expectedTxRef, drafts, transactions }) : null;
    if (!committedTx) {
      const hasGuestSub = Boolean(guestRecovered?.submissionKey || guestRecovered?.cleanupPending || guestRecovered?.completedTransactionRef);
      return { ...empty, staleCleanup: subRec || hasGuestSub ? { activeScope, idempotencyKey: subRec?.idempotencyKey, updatedAt: subRec?.updatedAt, walkInSessionId: guestRecovered?.walkInSessionId ?? subRec?.walkInSessionId, clearGuestSubmissionFields: hasGuestSub, guestSubmissionKey: guestRecovered?.submissionKey, guestCompletedTransactionRef: guestRecovered?.completedTransactionRef } : null };
    }
    return guestRecovered || subRec ? { completedTx: committedTx, submissionKey: committedTx.idempotencyKey ?? candidateKey, cleanupDraftId: undefined, pendingCleanup: true, channelMode: (committedTx.paymentChannelMode ?? 'NOW') as PaymentChannelMode, paymentChannel: (committedTx.paymentChannel ?? 'bKash') as ActivePaymentChannel, submitError: buildAllTaxPostCommitErrorMessage(committedTx.transactionRef, isBn), staleCleanup: null } : empty;
  }
  const targetDraftId = resolvedDraft?.id;
  if (!targetDraftId) {
    if (!explicitDraftRequest) {
      const anyRec = readAllTaxSubmissionRecord(activeScope, { readOnly: true });
      if (anyRec?.activeDraftId && !drafts.some((d) => d.id === anyRec.activeDraftId && d.category !== 'travel_tax' && d.category !== 'gift_tax')) return { ...empty, staleCleanup: { activeScope, activeDraftId: anyRec.activeDraftId, idempotencyKey: anyRec.idempotencyKey, updatedAt: anyRec.updatedAt } };
    }
    return empty;
  }
  const subRec = readAllTaxSubmissionRecord(activeScope, { activeDraftId: targetDraftId, readOnly: true });
  const candidateKey = subRec && doesIdempotencyKeyMatchDraft(subRec.idempotencyKey, targetDraftId) ? subRec.idempotencyKey : undefined;
  const committedTx = findCommittedAllTaxTransaction({ activeScope, idempotencyKey: candidateKey, activeDraftId: targetDraftId, expectedTxRef: subRec?.txRef, drafts, transactions });
  const draftExists = drafts.some((d) => d.id === targetDraftId && d.category !== 'travel_tax' && d.category !== 'gift_tax');
  if (!committedTx || !draftExists || getDraftIdFromAllTaxIdempotencyKey(committedTx.idempotencyKey) !== targetDraftId) {
    return { ...empty, staleCleanup: subRec && !committedTx ? { activeScope, activeDraftId: targetDraftId, idempotencyKey: subRec.idempotencyKey, updatedAt: subRec.updatedAt } : null };
  }
  return { completedTx: committedTx, submissionKey: committedTx.idempotencyKey ?? candidateKey, cleanupDraftId: targetDraftId, pendingCleanup: true, channelMode: (committedTx.paymentChannelMode ?? 'NOW') as PaymentChannelMode, paymentChannel: (committedTx.paymentChannel ?? 'bKash') as ActivePaymentChannel, submitError: buildAllTaxPostCommitErrorMessage(committedTx.transactionRef, isBn), staleCleanup: null };
}

export function tryCompleteAllTaxPostCommitCleanup(params: {
  activeScope: string; walkInSessionId?: string; tx?: PaymentTransaction; activeDraftId?: string; deleteDraft?: (id: string) => void;
}): { ok: true } | { ok: false; error: unknown } {
  try {
    const { activeScope, tx, activeDraftId, deleteDraft } = params;
    const walkInSid = activeScope === 'walkin' ? (params.walkInSessionId ?? getActiveWalkInSessionId()) : undefined;
    if (tx) {
      const txScope = tx.ownerScope ?? (tx.originMode === 'walk_in' ? 'walkin' : undefined);
      if (tx.category === 'travel_tax' || tx.category === 'gift_tax' || txScope !== activeScope || (activeScope === 'walkin' && tx.walkInSessionId !== walkInSid)) return { ok: false, error: new Error('Transaction scope or session mismatch during All Tax cleanup.') };
    }
    const txDraftId = tx?.idempotencyKey ? getDraftIdFromAllTaxIdempotencyKey(tx.idempotencyKey) : activeDraftId;
    if (tx?.idempotencyKey && activeDraftId && txDraftId !== activeDraftId) return { ok: false, error: new Error('Draft identity mismatch during All Tax cleanup.') };
    if (activeScope !== 'walkin' && txDraftId && deleteDraft) deleteDraft(txDraftId);
    if (activeScope === 'walkin') clearGuestAllTaxRecovery(walkInSid);
    clearAllTaxSubmissionRecord(activeScope, { activeDraftId: txDraftId, idempotencyKey: tx?.idempotencyKey });
    return { ok: true };
  } catch (error) { return { ok: false, error }; }
}

export function buildAllTaxPostCommitErrorMessage(txRef: string, isBn: boolean): string {
  return isBn ? `পেমেন্ট ${txRef} সংরক্ষিত হয়েছে, কিন্তু সেশন বা খসড়া পরিষ্কার করা যায়নি। দ্বিগুণ পেমেন্ট ছাড়া সম্পন্ন করতে আবার নিশ্চিত করুন।` : `Payment ${txRef} was recorded, but post-payment cleanup failed. Retry Confirm to finish without a duplicate payment.`;
}
