import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { findTransactionByIdempotencyKey } from '../../shared/domainIdempotency';
import { clearGuestGiftRecovery, writeGuestGiftRecovery } from '../../shared/guestSessionRecovery';
import { readScopedDomainData } from '../../shared/scopedDomainStorage';
import type { PaymentTransaction } from '../../types/tax';
import type { GiftActualPayerInput } from './giftTaxPayerValidation';
import type { GiftFlowStep, GiftPartyRecord, GiftRelationship } from './giftTaxTypes';

const GIFT_SUBMISSION_PREFIX = 'sohojkor_gift_submission_v1_';

export type GiftSubmissionStatus = 'in_flight' | 'retryable' | 'acknowledged';

export interface GiftSubmissionAttemptRecord {
  ownerScope: string;
  walkInSessionId?: string;
  idempotencyKey: string;
  status: GiftSubmissionStatus;
  txRef?: string;
  stage: 1 | 2 | 3;
  step: GiftFlowStep;
  donor: GiftPartyRecord | null;
  donee: GiftPartyRecord | null;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  giftAmountInput: string;
  giftDate: string;
  description: string;
  remarks: string;
  payer: GiftActualPayerInput;
  assessmentYear: string;
  channelMode: PaymentChannelMode | '';
  paymentChannel: ActivePaymentChannel | '';
  updatedAt: string;
}

function getSessionStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function getStorageKey(activeScope: string): string {
  return `${GIFT_SUBMISSION_PREFIX}${activeScope}`;
}

export function createGiftIdempotencyKey(): string {
  return `gift-sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function clearGiftSubmissionRecord(activeScope: string): void {
  if (!activeScope) return;
  const storage = getSessionStorage();
  if (storage) storage.removeItem(getStorageKey(activeScope));
}

export function clearAcknowledgedGiftSubmission(activeScope: string): void {
  const existing = readGiftSubmissionRecord(activeScope);
  if (existing?.status === 'acknowledged') {
    clearGiftSubmissionRecord(activeScope);
  }
}

export function hasUnresolvedGiftSubmission(activeScope: string): boolean {
  const rec = readGiftSubmissionRecord(activeScope);
  return Boolean(rec && (rec.status === 'in_flight' || rec.status === 'retryable'));
}

export function readGiftSubmissionRecord(activeScope: string): GiftSubmissionAttemptRecord | null {
  if (!activeScope) return null;
  const storage = getSessionStorage();
  if (!storage) return null;
  const key = getStorageKey(activeScope);
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GiftSubmissionAttemptRecord;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.ownerScope !== activeScope ||
      typeof parsed.idempotencyKey !== 'string' ||
      parsed.idempotencyKey.trim().length < 8 ||
      (parsed.status !== 'in_flight' && parsed.status !== 'retryable' && parsed.status !== 'acknowledged')
    ) {
      storage.removeItem(key);
      return null;
    }
    if (activeScope === 'walkin' && (!parsed.walkInSessionId || parsed.walkInSessionId !== getActiveWalkInSessionId())) {
      storage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    storage.removeItem(key);
    return null;
  }
}

export function writeGiftSubmissionRecord(
  activeScope: string,
  record: Omit<GiftSubmissionAttemptRecord, 'ownerScope' | 'walkInSessionId' | 'updatedAt'>,
  walkInSessionIdOverride?: string
): void {
  if (!activeScope) return;
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    const walkInSid = activeScope === 'walkin' ? (walkInSessionIdOverride?.trim() || getActiveWalkInSessionId()) : undefined;
    const full: GiftSubmissionAttemptRecord = {
      ...record,
      ownerScope: activeScope,
      ...(walkInSid ? { walkInSessionId: walkInSid } : {}),
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(getStorageKey(activeScope), JSON.stringify(full));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function updateUnresolvedGiftSubmissionSnapshot(
  activeScope: string,
  patch: Partial<Omit<GiftSubmissionAttemptRecord, 'ownerScope' | 'walkInSessionId' | 'idempotencyKey' | 'status' | 'updatedAt'>>
): boolean {
  const existing = readGiftSubmissionRecord(activeScope);
  if (!existing || existing.status === 'acknowledged') return false;
  writeGiftSubmissionRecord(
    activeScope,
    { ...existing, ...patch, idempotencyKey: existing.idempotencyKey, status: existing.status },
    existing.walkInSessionId
  );
  return true;
}

export function findPersistedGiftTransaction(
  transactions: readonly PaymentTransaction[],
  idempotencyKey: string,
  activeScope: string,
  walkInSessionId?: string
): PaymentTransaction | null {
  const match =
    findTransactionByIdempotencyKey(transactions, idempotencyKey, activeScope, walkInSessionId) ??
    findTransactionByIdempotencyKey(readScopedDomainData(activeScope).transactions, idempotencyKey, activeScope, walkInSessionId);
  return match && match.category === 'gift_tax' ? match : null;
}

export function verifyRecordedGiftTransaction(
  tx: PaymentTransaction,
  activeScope: string,
  walkInSessionId?: string
): void {
  if (tx.category !== 'gift_tax' || tx.ownerScope !== activeScope || (activeScope === 'walkin' && tx.walkInSessionId !== walkInSessionId)) {
    throw new Error('Payment confirmation metadata mismatch.');
  }
  if (
    typeof window !== 'undefined' &&
    window.localStorage &&
    !readScopedDomainData(activeScope).transactions.some((t) => t.transactionRef === tx.transactionRef && t.ownerScope === activeScope)
  ) {
    throw new Error('Could not verify saved payment record.');
  }
}

export function syncGiftFlowRecoverySnapshot(p: {
  activeScope: string; isAuthenticated: boolean; isUnresolved: boolean; isSubmitting: boolean; reconcileWithLedger: () => boolean;
  stage: 1 | 2 | 3; step: GiftFlowStep; donor: GiftPartyRecord | null; donee: GiftPartyRecord | null;
  donorTinInput: string; doneeTinInput: string; relationship: GiftRelationship | ''; relationshipTag: string;
  giftAmountInput: string; giftDate: string; description: string; remarks: string; payer: GiftActualPayerInput;
  channelMode: PaymentChannelMode | ''; paymentChannel: ActivePaymentChannel | ''; assessmentYear: string; submissionKey: string;
}): void {
  if (p.isUnresolved && p.step !== 'success' && !p.isSubmitting) {
    if (p.reconcileWithLedger()) return;
    updateUnresolvedGiftSubmissionSnapshot(p.activeScope, { stage: p.stage, step: p.step === 'SIMULATED_NO_TAX' ? 'stages' : p.step, donor: p.donor, donee: p.donee, relationship: p.relationship, relationshipTag: p.relationshipTag, giftAmountInput: p.giftAmountInput, giftDate: p.giftDate, description: p.description, remarks: p.remarks, payer: p.payer, channelMode: p.channelMode, paymentChannel: p.paymentChannel });
  }
  if (p.isAuthenticated || p.activeScope !== 'walkin') return;
  const hasProgress = Boolean(p.donor || p.donee || p.donorTinInput || p.doneeTinInput || p.relationship || p.giftAmountInput || p.description || p.giftDate || p.remarks || p.payer.payerName || p.payer.payerMobile || p.payer.payerEmail || p.payer.payerReference || p.payer.payerTin);
  if (p.step === 'success' || !hasProgress) { clearGuestGiftRecovery(); return; }
  writeGuestGiftRecovery(p.activeScope, { stage: p.stage, step: p.step, donor: p.donor, donee: p.donee, donorTinInput: p.donorTinInput, doneeTinInput: p.doneeTinInput, relationship: p.relationship, relationshipTag: p.relationshipTag, giftAmountInput: p.giftAmountInput, giftDate: p.giftDate, description: p.description, remarks: p.remarks, ...p.payer, assessmentYear: p.assessmentYear, ayConfirmed: true, channelMode: p.channelMode, paymentChannel: p.paymentChannel, submissionKey: p.submissionKey });
}
