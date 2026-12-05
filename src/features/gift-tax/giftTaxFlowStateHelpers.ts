import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { getDhakaTodayYmd } from '../../design-system/forms';
import type { Language } from '../../types/tax';
import { validateGiftPartiesStep, validateGiftValuationStep } from './giftTaxLogic';
import { validateGiftPayerDetails, type GiftActualPayerInput } from './giftTaxPayerValidation';
import type { EvaluatedGiftExemptionState, GiftDeclaredRole } from './giftTaxRelationshipEligibility';
import { CURRENT_GIFT_SUBMISSION_SCHEMA_VERSION } from './giftTaxRecordShape';
import type { GiftSubmissionAttemptRecord } from './giftTaxSubmissionStorage';
import type { GiftFlowStep, GiftFormErrors, GiftPartyRecord, GiftRelationship, GiftStage, GiftTaxCalculation } from './giftTaxTypes';

export function getGiftExemptionClaimError(
  _claimExemption: boolean,
  _exemptionState: EvaluatedGiftExemptionState,
  _fullSiblingConfirmed: boolean,
  _isBn: boolean
): string | undefined {
  return undefined;
}

export function buildGiftAttemptSnapshot(params: {
  donor: GiftPartyRecord;
  donee: GiftPartyRecord;
  relationship: GiftRelationship;
  relationshipTag: string;
  declaredRole: GiftDeclaredRole;
  claimExemption: boolean;
  fullSiblingConfirmed: boolean;
  exemptionConfirmationKey: string;
  giftAmountInput: string;
  giftDate: string;
  description: string;
  remarks: string;
  payer: GiftActualPayerInput;
  assessmentYear: string;
  channelMode: PaymentChannelMode;
  paymentChannel: ActivePaymentChannel;
  idempotencyKey: string;
}): Omit<GiftSubmissionAttemptRecord, 'ownerScope' | 'walkInSessionId' | 'updatedAt'> {
  return {
    schemaVersion: CURRENT_GIFT_SUBMISSION_SCHEMA_VERSION,
    stage: 4,
    step: 'channel',
    donor: params.donor,
    donee: params.donee,
    relationship: params.relationship,
    relationshipTag: params.relationshipTag,
    declaredRole: params.declaredRole,
    claimExemption: params.claimExemption,
    fullSiblingConfirmed: params.fullSiblingConfirmed,
    exemptionConfirmationKey: params.exemptionConfirmationKey,
    giftAmountInput: params.giftAmountInput,
    giftDate: params.giftDate,
    description: params.description,
    remarks: params.remarks,
    payer: params.payer,
    assessmentYear: params.assessmentYear,
    channelMode: params.channelMode,
    paymentChannel: params.paymentChannel,
    idempotencyKey: params.idempotencyKey,
    status: 'in_flight',
  };
}

export function getGiftStage2Readiness(params: {
  valuationErrors: GiftFormErrors;
  calculation: GiftTaxCalculation;
  claimExemption: boolean;
  exemptionState: EvaluatedGiftExemptionState;
  fullSiblingConfirmed: boolean;
  completedTx: unknown;
  isBn: boolean;
}): { exemptionError?: string; hasValidatedEstimate: boolean } {
  const exemptionError = getGiftExemptionClaimError(
    params.claimExemption,
    params.exemptionState,
    params.fullSiblingConfirmed,
    params.isBn
  );
  const hasValidatedEstimate = Boolean(
    params.completedTx ||
      (Object.keys(params.valuationErrors).length === 0 &&
        !exemptionError &&
        params.calculation.giftAmount > 0)
  );
  return { exemptionError, hasValidatedEstimate };
}

export function getGiftStepLabel(step: GiftFlowStep, stage: GiftStage, isBn: boolean, totalStages: 3 | 4 = 3): string {
  const bnDigits = ['০', '১', '২', '৩', '৪'];
  const bnStage = bnDigits[stage] ?? String(stage);
  const bnTotal = bnDigits[totalStages] ?? String(totalStages);
  if (step === 'SIMULATED_NO_TAX') {
    return isBn ? 'শূন্য-কর পর্যালোচনা' : 'Simulated No-Tax Review';
  }
  if (step === 'channel') {
    return isBn ? 'পেমেন্ট মাধ্যম' : 'Payment channel';
  }
  if (step === 'success') {
    return isBn ? 'সম্পন্ন' : 'Complete';
  }
  return isBn ? `ধাপ ${bnStage} / ${bnTotal}` : `Stage ${stage} of ${totalStages}`;
}

export function validateGiftSubmissionInputs(params: {
  donor: GiftPartyRecord | null;
  donee: GiftPartyRecord | null;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  giftAmountInput: string;
  giftDate: string;
  remarks: string;
  payer: GiftActualPayerInput;
  claimExemption: boolean;
  exemptionState: EvaluatedGiftExemptionState;
  fullSiblingConfirmed: boolean;
  isAuthenticated: boolean;
  activeUserTin: string;
  lang: Language;
}): { stage: GiftStage; errors: GiftFormErrors } | null {
  const isBn = params.lang === 'bn';
  const exErr = getGiftExemptionClaimError(params.claimExemption, params.exemptionState, params.fullSiblingConfirmed, isBn);
  if (exErr) return { stage: 2, errors: { exemption: exErr } };
  const pe = validateGiftPartiesStep({ donor: params.donor, donee: params.donee, relationship: params.relationship, relationshipTag: params.relationshipTag }, params.lang);
  if (Object.keys(pe).length > 0 || !params.donor || !params.donee || !params.relationship) return { stage: 1, errors: pe };
  const ve = validateGiftValuationStep({ giftAmountInput: params.giftAmountInput, giftDate: params.giftDate, remarks: params.remarks }, params.lang, getDhakaTodayYmd());
  if (Object.keys(ve).length > 0) return { stage: 2, errors: ve };
  const payerErrs = validateGiftPayerDetails(params.payer, { isAuthenticated: params.isAuthenticated, activeUserTin: params.activeUserTin, lang: params.lang });
  if (Object.keys(payerErrs).length > 0) return { stage: 3, errors: payerErrs };
  return null;
}

export function buildOwnGiftDonor(user: {
  tin?: string;
  name?: string;
  taxpayerType?: GiftPartyRecord['classification'];
  zone?: string;
  circle?: string;
}): GiftPartyRecord | null {
  const tin = (user.tin ?? '').trim();
  const name = (user.name ?? '').trim();
  if (!tin || !name) return null;
  return {
    tin,
    name,
    classification: user.taxpayerType ?? 'Individual',
    ...(user.zone?.trim() ? { zone: user.zone.trim() } : {}),
    ...(user.circle?.trim() ? { circle: user.circle.trim() } : {}),
  };
}

export function isOwnGiftDonorLocked(params: {
  isAuthenticated: boolean;
  declaredRole: GiftDeclaredRole;
  userTin?: string;
  donor?: GiftPartyRecord | null;
}): boolean {
  return Boolean(
    params.isAuthenticated &&
      params.declaredRole === 'donor' &&
      params.userTin &&
      params.donor?.tin === params.userTin
  );
}

export function validateGiftStage2Inputs(params: {
  giftAmountInput: string;
  giftDate: string;
  remarks: string;
  claimExemption: boolean;
  exemptionState: EvaluatedGiftExemptionState;
  fullSiblingConfirmed: boolean;
  lang: Language;
}): GiftFormErrors {
  const ve = validateGiftValuationStep(
    { giftAmountInput: params.giftAmountInput, giftDate: params.giftDate, remarks: params.remarks },
    params.lang,
    getDhakaTodayYmd()
  );
  const exErr = getGiftExemptionClaimError(params.claimExemption, params.exemptionState, params.fullSiblingConfirmed, params.lang === 'bn');
  return { ...ve, ...(exErr ? { exemption: exErr } : {}) };
}
