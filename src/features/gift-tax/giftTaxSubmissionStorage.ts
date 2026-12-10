import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { findTransactionByIdempotencyKey } from '../../shared/domainIdempotency';
import { clearGuestGiftRecovery, writeGuestGiftRecovery } from '../../shared/guestSessionRecovery';
import { readDurableScopedDomainData } from '../../shared/scopedDomainStorage';
import type { PaymentTransaction } from '../../types/tax';
import { giftTaxAssessmentYear } from './giftTaxDate';
import type { GiftActualPayerInput } from './giftTaxPayerValidation';
import type { GiftDeclaredRole } from './giftTaxRelationshipEligibility';
import {
  areGiftSubmissionSnapshotsEqual,
  CURRENT_GIFT_SUBMISSION_SCHEMA_VERSION,
  isValidGiftSubmissionRecordShape,
  type GiftSubmissionAttemptRecord,
  type GiftSubmissionStatus,
} from './giftTaxRecordShape';
import type { GiftFlowStep, GiftPartyRecord, GiftRelationship, GiftStage } from './giftTaxTypes';

export type { GiftSubmissionAttemptRecord, GiftSubmissionStatus };
const GIFT_SUBMISSION_PREFIX = 'sohojkor_gift_submission_v1_';

function getSessionStorage(): Storage | null {
  try { return typeof window !== 'undefined' ? window.sessionStorage : null; } catch { return null; }
}
function getStorageKey(activeScope: string): string { return `${GIFT_SUBMISSION_PREFIX}${activeScope}`; }
export function createGiftIdempotencyKey(): string { return `gift-sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

export function clearGiftSubmissionRecord(activeScope: string): void {
  const storage = activeScope ? getSessionStorage() : null;
  if (!storage) return;
  try { storage.removeItem(getStorageKey(activeScope)); } catch { /* ignore restricted storage removal errors */ }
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
    const parsed: unknown = JSON.parse(raw);
    if (!isValidGiftSubmissionRecordShape(parsed, activeScope)) {
      storage.removeItem(key);
      return null;
    }
    if (activeScope === 'walkin' && (!parsed.walkInSessionId || parsed.walkInSessionId !== getActiveWalkInSessionId())) {
      storage.removeItem(key);
      return null;
    }
    return parsed;
  } catch { storage.removeItem(key); return null; }
}

export function writeGiftSubmissionRecord(
  activeScope: string,
  record: Omit<GiftSubmissionAttemptRecord, 'ownerScope' | 'walkInSessionId' | 'updatedAt'>,
  walkInSessionIdOverride?: string
): void {
  if (!activeScope) throw new Error('Active taxpayer scope is required to persist Gift Tax submission.');
  const storage = getSessionStorage();
  if (!storage) throw new Error('Session storage is unavailable for Gift Tax submission durability.');
  const existing = readGiftSubmissionRecord(activeScope);
  if (existing && existing.status !== 'acknowledged' && existing.idempotencyKey !== record.idempotencyKey) {
    throw new Error('Cannot overwrite an unresolved Gift Tax submission with a new idempotency key.');
  }
  const walkInSid = activeScope === 'walkin' ? (existing?.walkInSessionId || walkInSessionIdOverride?.trim() || getActiveWalkInSessionId()) : undefined;
  const immutableFields = existing && existing.status !== 'acknowledged'
    ? {
        schemaVersion: existing.schemaVersion, donor: existing.donor, donee: existing.donee,
        relationship: existing.relationship, relationshipTag: existing.relationshipTag,
        declaredRole: existing.declaredRole, claimExemption: existing.claimExemption,
        fullSiblingConfirmed: existing.fullSiblingConfirmed, exemptionConfirmationKey: existing.exemptionConfirmationKey,
        giftAmountInput: existing.giftAmountInput, giftDate: existing.giftDate, description: existing.description, remarks: existing.remarks,
        payer: existing.payer, assessmentYear: existing.assessmentYear, channelMode: existing.channelMode, paymentChannel: existing.paymentChannel,
      }
    : {};
  const full: GiftSubmissionAttemptRecord = {
    ...record,
    schemaVersion: record.schemaVersion ?? CURRENT_GIFT_SUBMISSION_SCHEMA_VERSION,
    declaredRole: record.declaredRole ?? 'donor',
    claimExemption: Boolean(record.claimExemption),
    fullSiblingConfirmed: Boolean(record.fullSiblingConfirmed),
    exemptionConfirmationKey: record.exemptionConfirmationKey ?? '',
    ...immutableFields,
    ownerScope: activeScope, ...(walkInSid ? { walkInSessionId: walkInSid } : {}), updatedAt: new Date().toISOString(),
  };
  const key = getStorageKey(activeScope);
  storage.setItem(key, JSON.stringify(full));
  const verified = readGiftSubmissionRecord(activeScope);
  if (!verified || !areGiftSubmissionSnapshotsEqual(verified, full)) {
    throw new Error('Gift Tax submission storage readback verification failed.');
  }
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
  const formAy = form.assessmentYear?.trim() || giftTaxAssessmentYear(form.giftDate) || '';
  const recAy = rec.assessmentYear?.trim() || giftTaxAssessmentYear(rec.giftDate) || '';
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
  activeScope: string; isAuthenticated: boolean; stage: GiftStage; step: GiftFlowStep;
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
