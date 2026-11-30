import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { findTransactionByIdempotencyKey } from '../../shared/domainIdempotency';
import { clearGuestGiftRecovery, writeGuestGiftRecovery } from '../../shared/guestSessionRecovery';
import { readDurableScopedDomainData } from '../../shared/scopedDomainStorage';
import type { PaymentTransaction } from '../../types/tax';
import { giftTaxAssessmentYear } from './giftTaxDate';
import type { GiftActualPayerInput } from './giftTaxPayerValidation';
import type { GiftDeclaredRole } from './giftTaxRelationshipEligibility';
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
  declaredRole?: GiftDeclaredRole;
  claimExemption?: boolean;
  fullSiblingConfirmed?: boolean;
  exemptionConfirmationKey?: string;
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
  try { return typeof window !== 'undefined' ? window.sessionStorage : null; } catch { return null; }
}
function getStorageKey(activeScope: string): string { return `${GIFT_SUBMISSION_PREFIX}${activeScope}`; }
export function createGiftIdempotencyKey(): string { return `gift-sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

export function clearGiftSubmissionRecord(activeScope: string): void {
  const storage = activeScope ? getSessionStorage() : null;
  if (storage) storage.removeItem(getStorageKey(activeScope));
}
export function clearAcknowledgedGiftSubmission(activeScope: string): void {
  if (readGiftSubmissionRecord(activeScope)?.status === 'acknowledged') clearGiftSubmissionRecord(activeScope);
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
    if (!parsed || typeof parsed !== 'object' || parsed.ownerScope !== activeScope || typeof parsed.idempotencyKey !== 'string' || parsed.idempotencyKey.trim().length < 8 || (parsed.status !== 'in_flight' && parsed.status !== 'retryable' && parsed.status !== 'acknowledged')) {
      storage.removeItem(key); return null;
    }
    if (activeScope === 'walkin' && (!parsed.walkInSessionId || parsed.walkInSessionId !== getActiveWalkInSessionId())) {
      storage.removeItem(key); return null;
    }
    return parsed;
  } catch { storage.removeItem(key); return null; }
}

export function writeGiftSubmissionRecord(
  activeScope: string,
  record: Omit<GiftSubmissionAttemptRecord, 'ownerScope' | 'walkInSessionId' | 'updatedAt'>,
  walkInSessionIdOverride?: string
): void {
  if (!activeScope) return;
  const storage = getSessionStorage();
  if (!storage) return;
  const existing = readGiftSubmissionRecord(activeScope);
  if (existing && existing.status !== 'acknowledged' && existing.idempotencyKey !== record.idempotencyKey) {
    throw new Error('Cannot overwrite an unresolved Gift Tax submission with a new idempotency key.');
  }
  const walkInSid = activeScope === 'walkin' ? (existing?.walkInSessionId || walkInSessionIdOverride?.trim() || getActiveWalkInSessionId()) : undefined;
  const immutableFields = existing && existing.status !== 'acknowledged'
    ? {
        donor: existing.donor, donee: existing.donee, relationship: existing.relationship, relationshipTag: existing.relationshipTag,
        declaredRole: existing.declaredRole, claimExemption: existing.claimExemption,
        fullSiblingConfirmed: existing.fullSiblingConfirmed, exemptionConfirmationKey: existing.exemptionConfirmationKey,
        giftAmountInput: existing.giftAmountInput, giftDate: existing.giftDate, description: existing.description, remarks: existing.remarks,
        payer: existing.payer, assessmentYear: existing.assessmentYear, channelMode: existing.channelMode, paymentChannel: existing.paymentChannel,
      }
    : {};
  const full: GiftSubmissionAttemptRecord = {
    ...record, ...immutableFields, ownerScope: activeScope,
    ...(walkInSid ? { walkInSessionId: walkInSid } : {}), updatedAt: new Date().toISOString(),
  };
  try { storage.setItem(getStorageKey(activeScope), JSON.stringify(full)); } catch { /* Ignore storage quota errors cleanly */ }
}

export function doesFormMatchGiftSubmissionRecord(
  form: {
    donor: GiftPartyRecord | null; donee: GiftPartyRecord | null; relationship: GiftRelationship | ''; relationshipTag: string;
    declaredRole?: GiftDeclaredRole; claimExemption?: boolean; fullSiblingConfirmed?: boolean; exemptionConfirmationKey?: string;
    giftAmountInput: string; giftDate: string; description: string; remarks: string; payer: GiftActualPayerInput;
    channelMode: PaymentChannelMode | ''; paymentChannel: ActivePaymentChannel | ''; assessmentYear: string;
  },
  rec: GiftSubmissionAttemptRecord
): boolean {
  const formAy = form.assessmentYear?.trim() || giftTaxAssessmentYear(form.giftDate);
  const recAy = rec.assessmentYear?.trim() || giftTaxAssessmentYear(rec.giftDate);
  return Boolean(
    form.donor && rec.donor && form.donee && rec.donee &&
    form.donor.tin === rec.donor.tin && form.donor.name === rec.donor.name &&
    form.donee.tin === rec.donee.tin && form.donee.name === rec.donee.name &&
    form.relationship === rec.relationship && form.relationshipTag.trim() === rec.relationshipTag.trim() &&
    (form.declaredRole ?? 'donor') === (rec.declaredRole ?? 'donor') &&
    Boolean(form.claimExemption) === Boolean(rec.claimExemption) &&
    Boolean(form.fullSiblingConfirmed) === Boolean(rec.fullSiblingConfirmed) &&
    (form.exemptionConfirmationKey ?? '') === (rec.exemptionConfirmationKey ?? '') &&
    form.giftAmountInput.trim() === rec.giftAmountInput.trim() && form.giftDate === rec.giftDate &&
    form.description === rec.description && form.remarks === rec.remarks &&
    form.payer.payerName.trim() === rec.payer.payerName.trim() &&
    form.payer.payerMobile.trim() === rec.payer.payerMobile.trim() &&
    form.payer.payerEmail.trim() === rec.payer.payerEmail.trim() &&
    form.payer.payerReference === rec.payer.payerReference &&
    form.payer.payerTin.trim() === rec.payer.payerTin.trim() &&
    form.channelMode === rec.channelMode && form.paymentChannel === rec.paymentChannel &&
    formAy === recAy
  );
}

export function findDurablePersistedGiftTransaction(
  idempotencyKey: string,
  activeScope: string,
  walkInSessionId?: string
): PaymentTransaction | null {
  const durable = readDurableScopedDomainData(activeScope);
  if (!durable.exists || durable.corrupt) return null;
  const match = findTransactionByIdempotencyKey(durable.data.transactions, idempotencyKey, activeScope, walkInSessionId);
  return match && match.category === 'gift_tax' ? match : null;
}

export function confirmNonRecordedAndClearRetryable(
  activeScope: string,
  expectedKey?: string
): { status: 'clear' } | { status: 'reconcile'; tx: PaymentTransaction; record: GiftSubmissionAttemptRecord } | { status: 'blocked'; reason: 'corrupt_storage' | 'unresolved_in_flight' } {
  const existing = readGiftSubmissionRecord(activeScope);
  const durable = readDurableScopedDomainData(activeScope);
  if (durable.corrupt) return { status: 'blocked', reason: 'corrupt_storage' };
  if (!existing || existing.status === 'acknowledged') return { status: 'clear' };
  if (durable.exists) {
    const match = findTransactionByIdempotencyKey(durable.data.transactions, existing.idempotencyKey, activeScope, existing.walkInSessionId);
    if (match) return { status: 'reconcile', tx: match, record: existing };
  }
  if (existing.status === 'in_flight' || (expectedKey && existing.idempotencyKey !== expectedKey)) {
    return { status: 'blocked', reason: 'unresolved_in_flight' };
  }
  clearGiftSubmissionRecord(activeScope);
  return { status: 'clear' };
}

export function verifyRecordedGiftTransaction(tx: PaymentTransaction, activeScope: string, walkInSessionId?: string): void {
  if (tx.category !== 'gift_tax' || tx.ownerScope !== activeScope || (activeScope === 'walkin' && tx.walkInSessionId !== walkInSessionId)) {
    throw new Error('Payment confirmation metadata mismatch.');
  }
  const durable = readDurableScopedDomainData(activeScope);
  if (!durable.exists || durable.corrupt || !durable.data.transactions.some((t) => t.transactionRef === tx.transactionRef && t.ownerScope === activeScope && t.category === 'gift_tax' && (!tx.idempotencyKey || t.idempotencyKey === tx.idempotencyKey))) {
    throw new Error('Could not verify saved payment record.');
  }
}

export function syncGuestGiftDraftSnapshot(p: {
  activeScope: string; isAuthenticated: boolean; stage: 1 | 2 | 3; step: GiftFlowStep;
  donor: GiftPartyRecord | null; donee: GiftPartyRecord | null; donorTinInput: string; doneeTinInput: string;
  relationship: GiftRelationship | ''; relationshipTag: string; declaredRole?: GiftDeclaredRole;
  claimExemption?: boolean; fullSiblingConfirmed?: boolean; exemptionConfirmationKey?: string;
  giftAmountInput: string; giftDate: string;
  description: string; remarks: string; payer: GiftActualPayerInput; channelMode: PaymentChannelMode | '';
  paymentChannel: ActivePaymentChannel | ''; assessmentYear: string;
}): void {
  if (p.isAuthenticated || p.activeScope !== 'walkin') return;
  const hasProgress = Boolean(p.donor || p.donee || p.donorTinInput || p.doneeTinInput || p.relationship || p.giftAmountInput || p.description || p.giftDate || p.remarks || p.claimExemption || p.payer.payerName || p.payer.payerMobile || p.payer.payerEmail || p.payer.payerReference || p.payer.payerTin);
  if (p.step === 'success' || !hasProgress) { clearGuestGiftRecovery(); return; }
  writeGuestGiftRecovery(p.activeScope, { stage: p.stage, step: p.step, donor: p.donor, donee: p.donee, donorTinInput: p.donorTinInput, doneeTinInput: p.doneeTinInput, relationship: p.relationship, relationshipTag: p.relationshipTag, declaredRole: p.declaredRole ?? 'donor', claimExemption: Boolean(p.claimExemption), fullSiblingConfirmed: Boolean(p.fullSiblingConfirmed), exemptionConfirmationKey: p.exemptionConfirmationKey ?? '', giftAmountInput: p.giftAmountInput, giftDate: p.giftDate, description: p.description, remarks: p.remarks, ...p.payer, assessmentYear: p.assessmentYear, ayConfirmed: true, channelMode: p.channelMode, paymentChannel: p.paymentChannel });
}
