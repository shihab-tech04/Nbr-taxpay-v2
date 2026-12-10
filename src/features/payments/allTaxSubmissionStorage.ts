import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { findTransactionByIdempotencyKey } from '../../shared/domainIdempotency';
import { clearGuestAllTaxRecovery, patchGuestAllTaxRecoverySubmission, type GuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import { readDurableScopedDomainData } from '../../shared/scopedDomainStorage';
import type { PaymentDraft, PaymentTransaction } from '../../types/tax';

const ALLTAX_SUBMISSION_PREFIX = 'sohojkor_alltax_submission_v1_';

export interface AllTaxSubmissionAttemptRecord {
  idempotencyKey: string;
  ownerScope: string;
  walkInSessionId?: string;
  activeDraftId?: string;
  payloadSignature: string;
  status: 'in_flight' | 'cleanup_pending';
  txRef?: string;
  updatedAt: string;
}

function getSessionStorage(): Storage | null {
  try { return typeof window !== 'undefined' ? window.sessionStorage : null; } catch { return null; }
}

function getStorageKey(activeScope: string): string {
  return `${ALLTAX_SUBMISSION_PREFIX}${activeScope}`;
}

export function createAllTaxIdempotencyKey(activeDraftId?: string): string {
  const suffix = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return activeDraftId ? `alltax-draft:${activeDraftId}:${suffix}` : `alltax-${suffix}`;
}

export function readAllTaxSubmissionRecord(activeScope: string): AllTaxSubmissionAttemptRecord | null {
  if (!activeScope) return null;
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(getStorageKey(activeScope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AllTaxSubmissionAttemptRecord>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.idempotencyKey !== 'string') return null;
    if (parsed.ownerScope !== activeScope) return null;
    if (activeScope === 'walkin' && parsed.walkInSessionId !== getActiveWalkInSessionId()) return null;
    if (parsed.status !== 'in_flight' && parsed.status !== 'cleanup_pending') return null;
    return parsed as AllTaxSubmissionAttemptRecord;
  } catch {
    return null;
  }
}

export function writeAllTaxSubmissionRecord(
  activeScope: string,
  record: Omit<AllTaxSubmissionAttemptRecord, 'ownerScope' | 'updatedAt'>
): void {
  if (!activeScope) return;
  const storage = getSessionStorage();
  if (!storage) return;
  const full: AllTaxSubmissionAttemptRecord = {
    ...record,
    ownerScope: activeScope,
    ...(activeScope === 'walkin' ? { walkInSessionId: record.walkInSessionId ?? getActiveWalkInSessionId() } : {}),
    updatedAt: new Date().toISOString(),
  };
  try { storage.setItem(getStorageKey(activeScope), JSON.stringify(full)); } catch { /* Best-effort session marker */ }
  if (activeScope === 'walkin') {
    patchGuestAllTaxRecoverySubmission(activeScope, {
      submissionKey: full.idempotencyKey,
      completedTransactionRef: full.txRef,
      cleanupPending: full.status === 'cleanup_pending',
    });
  }
}

export function clearAllTaxSubmissionRecord(activeScope: string): void {
  if (!activeScope) return;
  const storage = getSessionStorage();
  if (!storage) return;
  try { storage.removeItem(getStorageKey(activeScope)); } catch { /* Ignore restricted removal */ }
}

export function findCommittedAllTaxTransaction(params: {
  activeScope: string;
  walkInSessionId?: string;
  idempotencyKey?: string;
  activeDraftId?: string;
  drafts?: readonly PaymentDraft[];
  transactions: readonly PaymentTransaction[];
}): PaymentTransaction | null {
  const { activeScope, idempotencyKey, activeDraftId, drafts, transactions } = params;
  const walkInSid = activeScope === 'walkin' ? (params.walkInSessionId ?? getActiveWalkInSessionId()) : undefined;
  const durable = readDurableScopedDomainData(activeScope);
  const pool: PaymentTransaction[] = [...transactions, ...(durable.exists && !durable.corrupt ? durable.data.transactions : [])];
  const isAllTaxInScope = (tx: PaymentTransaction) => {
    if (tx.category === 'travel_tax' || tx.category === 'gift_tax') return false;
    const txScope = tx.ownerScope ?? (tx.originMode === 'walk_in' ? 'walkin' : undefined);
    if (txScope !== activeScope) return false;
    if (activeScope === 'walkin' && walkInSid && tx.walkInSessionId !== walkInSid) return false;
    return true;
  };
  if (idempotencyKey) {
    const byKey = findTransactionByIdempotencyKey(pool, idempotencyKey, activeScope, walkInSid);
    if (byKey && isAllTaxInScope(byKey)) return byKey;
  }
  const draftStillUndeleted = Boolean(
    activeDraftId && (
      drafts
        ? drafts.some((d) => d.id === activeDraftId && d.category !== 'travel_tax' && d.category !== 'gift_tax')
        : readAllTaxSubmissionRecord(activeScope)?.activeDraftId === activeDraftId
    )
  );
  if (activeDraftId && draftStillUndeleted) {
    const prefix = `alltax-draft:${activeDraftId}:`;
    const byDraftPrefix = pool.find((tx) => isAllTaxInScope(tx) && typeof tx.idempotencyKey === 'string' && tx.idempotencyKey.startsWith(prefix));
    if (byDraftPrefix) return byDraftPrefix;
  }
  return null;
}

export function resolveInitialAllTaxPendingCommit(params: {
  activeScope: string;
  isAuthenticated: boolean;
  resolvedDraft: PaymentDraft | null;
  guestRecovered: GuestAllTaxRecovery | null;
  drafts: readonly PaymentDraft[];
  transactions: readonly PaymentTransaction[];
  isBn: boolean;
}): {
  completedTx: PaymentTransaction | null;
  submissionKey?: string;
  pendingCleanup: boolean;
  channelMode?: PaymentChannelMode;
  paymentChannel?: ActivePaymentChannel;
  submitError: string;
} {
  const { activeScope, isAuthenticated, resolvedDraft, guestRecovered, drafts, transactions, isBn } = params;
  const subRec = readAllTaxSubmissionRecord(activeScope);
  const candidateKey = guestRecovered?.submissionKey || subRec?.idempotencyKey;
  const candidateDraftId = resolvedDraft?.id || (isAuthenticated ? subRec?.activeDraftId : undefined);
  const committedTx = findCommittedAllTaxTransaction({
    activeScope, walkInSessionId: guestRecovered?.walkInSessionId ?? subRec?.walkInSessionId,
    idempotencyKey: candidateKey, activeDraftId: candidateDraftId, drafts, transactions,
  });
  const hasUncleanedArtifact = isAuthenticated
    ? Boolean(committedTx && candidateDraftId && drafts.some((d) => d.id === candidateDraftId))
    : Boolean(committedTx && (guestRecovered || subRec));
  if (!committedTx || !hasUncleanedArtifact) return { completedTx: null, pendingCleanup: false, submitError: '' };
  return {
    completedTx: committedTx,
    submissionKey: committedTx.idempotencyKey ?? candidateKey,
    pendingCleanup: true,
    channelMode: (committedTx.paymentChannelMode ?? 'NOW') as PaymentChannelMode,
    paymentChannel: (committedTx.paymentChannel ?? 'bKash') as ActivePaymentChannel,
    submitError: buildAllTaxPostCommitErrorMessage(committedTx.transactionRef, isBn),
  };
}

export function tryCompleteAllTaxPostCommitCleanup(params: {
  activeScope: string;
  activeDraftId?: string;
  deleteDraft?: (id: string) => void;
}): { ok: true } | { ok: false; error: unknown } {
  try {
    if (params.activeDraftId && params.deleteDraft) params.deleteDraft(params.activeDraftId);
    clearGuestAllTaxRecovery();
    clearAllTaxSubmissionRecord(params.activeScope);
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}

export function buildAllTaxPostCommitErrorMessage(txRef: string, isBn: boolean): string {
  return isBn
    ? `পেমেন্ট ${txRef} সংরক্ষিত হয়েছে, কিন্তু সেশন বা খসড়া পরিষ্কার করা যায়নি। দ্বিগুণ পেমেন্ট ছাড়া সম্পন্ন করতে আবার নিশ্চিত করুন।`
    : `Payment ${txRef} was recorded, but post-payment cleanup failed. Retry Confirm to finish without a duplicate payment.`;
}
