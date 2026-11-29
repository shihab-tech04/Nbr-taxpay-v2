import { getMethodsForChannelMode, type ActivePaymentChannel, type PaymentChannelMode } from '../../components/payments/paymentChannels';
import { getDhakaTodayYmd, validateTin } from '../../design-system/forms';
import { findTransactionByIdempotencyKey } from '../../shared/domainIdempotency';
import { clearGuestGiftRecovery, type GuestGiftRecovery } from '../../shared/guestSessionRecovery';
import type { PaymentTransaction } from '../../types/tax';
import { calculateGiftTaxAmount, isGiftRelationshipValid, validateGiftPartiesStep, validateGiftValuationStep } from './giftTaxLogic';
import { validateGiftPayerDetails, type GiftActualPayerInput } from './giftTaxPayerValidation';
import { clearGiftSubmissionRecord, readGiftSubmissionRecord, writeGiftSubmissionRecord, type GiftSubmissionAttemptRecord } from './giftTaxSubmissionStorage';
import type { GiftPartyRecord, GiftRelationship } from './giftTaxTypes';

function isValidPartyRecord(party: GiftPartyRecord | null): party is GiftPartyRecord {
  return Boolean(party && typeof party.tin === 'string' && validateTin(party.tin).valid && typeof party.name === 'string' && party.name.trim().length > 0);
}

function isValidChannelSelection(mode: unknown, channel: unknown): boolean {
  if (mode !== '' && mode !== 'NOW' && mode !== 'OTC') return false;
  if (typeof channel !== 'string') return false;
  if (channel === '') return true;
  if (mode === '') return false;
  return getMethodsForChannelMode(mode).some((opt) => opt.value === channel);
}

function extractPayerInput(src: { payerName?: string; payerMobile?: string; payerEmail?: string; payerReference?: string; payerTin?: string }): GiftActualPayerInput {
  return {
    payerName: typeof src.payerName === 'string' ? src.payerName : '',
    payerMobile: typeof src.payerMobile === 'string' ? src.payerMobile : '',
    payerEmail: typeof src.payerEmail === 'string' ? src.payerEmail : '',
    payerReference: typeof src.payerReference === 'string' ? src.payerReference : '',
    payerTin: typeof src.payerTin === 'string' ? src.payerTin : '',
  };
}

export function validateGiftSubmissionFields(params: {
  donor: GiftPartyRecord | null; donee: GiftPartyRecord | null; relationship: GiftRelationship | ''; relationshipTag: string;
  giftAmountInput: string; giftDate: string; description: string; remarks: string; payer: GiftActualPayerInput;
  channelMode: unknown; paymentChannel: unknown; isAuthenticated: boolean; activeUserTin?: string; todayYmd?: string;
}): boolean {
  const { donor, donee, relationship, relationshipTag, giftAmountInput, giftDate, description, remarks, payer } = params;
  if (Object.keys(validateGiftPartiesStep({ donor, donee, relationship, relationshipTag }, 'en')).length > 0) return false;
  if (Object.keys(validateGiftValuationStep({ giftAmountInput, description, giftDate, remarks }, 'en', params.todayYmd ?? getDhakaTodayYmd())).length > 0) return false;
  const calc = calculateGiftTaxAmount(giftAmountInput);
  if (calc.giftAmount <= 0 || calc.calculatedTax <= 0) return false;
  if (Object.keys(validateGiftPayerDetails(payer, { isAuthenticated: params.isAuthenticated, activeUserTin: params.activeUserTin, lang: 'en' })).length > 0) return false;
  return isValidChannelSelection(params.channelMode, params.paymentChannel);
}

export function doesTxMatchGiftSubmissionRecord(
  tx: PaymentTransaction,
  rec: GiftSubmissionAttemptRecord,
  activeScope: string
): boolean {
  if (tx.category !== 'gift_tax' || tx.ownerScope !== activeScope) return false;
  if (activeScope === 'walkin' && (!rec.walkInSessionId || tx.walkInSessionId !== rec.walkInSessionId)) return false;
  if (tx.idempotencyKey !== rec.idempotencyKey || !tx.giftDetails) return false;
  const gd = tx.giftDetails;
  const calc = calculateGiftTaxAmount(rec.giftAmountInput);
  return Boolean(
    rec.donor && rec.donee &&
    gd.donorTin === rec.donor.tin &&
    gd.doneeTin === rec.donee.tin &&
    gd.giftDate === rec.giftDate &&
    gd.relationship === rec.relationship &&
    gd.giftValue === calc.giftAmount &&
    tx.totalAmount === calc.calculatedTax &&
    tx.paymentChannel === rec.paymentChannel &&
    (!tx.paymentChannelMode || !rec.channelMode || tx.paymentChannelMode === rec.channelMode) &&
    gd.actualPayerName === rec.payer.payerName.trim() &&
    gd.actualPayerMobile === rec.payer.payerMobile.trim()
  );
}

export function validateGuestGiftRecovery(raw: GuestGiftRecovery | null, todayYmd: string = getDhakaTodayYmd()): { valid: true } | { valid: false; reason: string } {
  if (!raw || typeof raw !== 'object') return { valid: false, reason: 'missing' };
  if (raw.stage !== 1 && raw.stage !== 2 && raw.stage !== 3) return { valid: false, reason: 'invalid_stage' };
  if (raw.step !== 'stages' && raw.step !== 'SIMULATED_NO_TAX' && raw.step !== 'channel') return { valid: false, reason: 'invalid_step' };
  if (typeof raw.giftAmountInput !== 'string' || typeof raw.giftDate !== 'string' || typeof raw.description !== 'string' || typeof raw.remarks !== 'string') {
    return { valid: false, reason: 'invalid_fields' };
  }
  if (raw.donor !== null && !isValidPartyRecord(raw.donor)) return { valid: false, reason: 'invalid_donor' };
  if (raw.donee !== null && !isValidPartyRecord(raw.donee)) return { valid: false, reason: 'invalid_donee' };
  if (raw.donor && raw.donee && raw.donor.tin === raw.donee.tin) return { valid: false, reason: 'duplicate_tin' };
  const rel = (raw.relationship || '') as GiftRelationship | '';
  const relTag = typeof raw.relationshipTag === 'string' ? raw.relationshipTag : '';
  if (raw.stage >= 2 || raw.step !== 'stages') {
    if (Object.keys(validateGiftPartiesStep({ donor: raw.donor, donee: raw.donee, relationship: rel, relationshipTag: relTag }, 'en')).length > 0) {
      return { valid: false, reason: 'incomplete_parties' };
    }
  } else if (rel && rel !== 'Others' && !isGiftRelationshipValid(rel, relTag)) {
    return { valid: false, reason: 'invalid_relationship' };
  }
  if (raw.step === 'SIMULATED_NO_TAX') {
    if (raw.stage !== 3 || raw.channelMode !== '' || raw.paymentChannel !== '') return { valid: false, reason: 'invalid_no_tax_step' };
    if (Object.keys(validateGiftValuationStep({ giftAmountInput: raw.giftAmountInput, description: raw.description, giftDate: raw.giftDate, remarks: raw.remarks }, 'en', todayYmd)).length > 0) {
      return { valid: false, reason: 'invalid_no_tax_valuation' };
    }
    const calc = calculateGiftTaxAmount(raw.giftAmountInput);
    if (calc.giftAmount <= 0 || calc.calculatedTax !== 0) return { valid: false, reason: 'nonzero_simulated_tax' };
  } else if (raw.step === 'channel') {
    const ok = validateGiftSubmissionFields({
      donor: raw.donor, donee: raw.donee, relationship: rel, relationshipTag: relTag,
      giftAmountInput: raw.giftAmountInput, giftDate: raw.giftDate, description: raw.description, remarks: raw.remarks,
      payer: extractPayerInput(raw), channelMode: raw.channelMode, paymentChannel: raw.paymentChannel, isAuthenticated: false, todayYmd,
    });
    if (!ok || raw.stage !== 3) return { valid: false, reason: 'invalid_channel_recovery' };
  } else if (raw.stage === 3) {
    if (Object.keys(validateGiftValuationStep({ giftAmountInput: raw.giftAmountInput, description: raw.description, giftDate: raw.giftDate, remarks: raw.remarks }, 'en', todayYmd)).length > 0) {
      return { valid: false, reason: 'invalid_preview_valuation' };
    }
  }
  return { valid: true };
}

function validateUnresolvedStageRecord(rec: GiftSubmissionAttemptRecord, todayYmd?: string): boolean {
  if (rec.step !== 'stages' || (rec.stage !== 1 && rec.stage !== 2 && rec.stage !== 3)) return false;
  if (rec.donor !== null && !isValidPartyRecord(rec.donor)) return false;
  if (rec.donee !== null && !isValidPartyRecord(rec.donee)) return false;
  if (rec.donor && rec.donee && rec.donor.tin === rec.donee.tin) return false;
  if (!isValidChannelSelection(rec.channelMode, rec.paymentChannel)) return false;
  if (rec.stage === 3) {
    return Object.keys(validateGiftValuationStep({ giftAmountInput: rec.giftAmountInput, description: rec.description, giftDate: rec.giftDate, remarks: rec.remarks }, 'en', todayYmd ?? getDhakaTodayYmd())).length === 0;
  }
  return true;
}

export type GiftSubmissionRecoveryResult =
  | { kind: 'none' }
  | { kind: 'rejected' }
  | { kind: 'completed'; tx: PaymentTransaction; record: GiftSubmissionAttemptRecord }
  | { kind: 'retry_channel'; record: GiftSubmissionAttemptRecord };

export function resolveGiftSubmissionRecovery(params: {
  activeScope: string; isAuthenticated: boolean; transactions: readonly PaymentTransaction[]; activeUserTin?: string; todayYmd?: string;
}): GiftSubmissionRecoveryResult {
  const rec = readGiftSubmissionRecord(params.activeScope);
  if (!rec) return { kind: 'none' };
  const keyMatch = findTransactionByIdempotencyKey(params.transactions, rec.idempotencyKey, params.activeScope, rec.walkInSessionId);
  if (keyMatch) {
    if (!doesTxMatchGiftSubmissionRecord(keyMatch, rec, params.activeScope)) {
      clearGiftSubmissionRecord(params.activeScope);
      clearGuestGiftRecovery();
      return { kind: 'rejected' };
    }
    const reconciledRecord: GiftSubmissionAttemptRecord = { ...rec, stage: 3, step: 'success', status: 'acknowledged', txRef: keyMatch.transactionRef };
    if (rec.status !== 'acknowledged' || rec.txRef !== keyMatch.transactionRef) {
      writeGiftSubmissionRecord(params.activeScope, reconciledRecord, rec.walkInSessionId);
    }
    return { kind: 'completed', tx: keyMatch, record: reconciledRecord };
  }
  if (rec.status === 'acknowledged') {
    const refMatch = rec.txRef
      ? params.transactions.find((t) => t.transactionRef === rec.txRef && doesTxMatchGiftSubmissionRecord(t, rec, params.activeScope)) ?? null
      : null;
    if (refMatch) return { kind: 'completed', tx: refMatch, record: rec };
    clearGiftSubmissionRecord(params.activeScope);
    clearGuestGiftRecovery();
    return { kind: 'rejected' };
  }
  const ok = rec.step === 'channel'
    ? validateGiftSubmissionFields({
        donor: rec.donor, donee: rec.donee, relationship: rec.relationship, relationshipTag: rec.relationshipTag,
        giftAmountInput: rec.giftAmountInput, giftDate: rec.giftDate, description: rec.description, remarks: rec.remarks,
        payer: rec.payer, channelMode: rec.channelMode as PaymentChannelMode | '', paymentChannel: rec.paymentChannel as ActivePaymentChannel | '',
        isAuthenticated: params.isAuthenticated, activeUserTin: params.activeUserTin, todayYmd: params.todayYmd,
      })
    : validateUnresolvedStageRecord(rec, params.todayYmd);
  if (!ok) {
    clearGiftSubmissionRecord(params.activeScope);
    clearGuestGiftRecovery();
    return { kind: 'rejected' };
  }
  return { kind: 'retry_channel', record: rec };
}
