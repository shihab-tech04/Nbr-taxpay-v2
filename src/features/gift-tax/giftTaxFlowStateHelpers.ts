import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { getDhakaTodayYmd } from '../../design-system/forms';
import type { Language } from '../../types/tax';
import { validateGiftPartiesStep, validateGiftValuationStep } from './giftTaxLogic';
import { validateGiftPayerDetails, type GiftActualPayerInput } from './giftTaxPayerValidation';
import type { EvaluatedGiftExemptionState, GiftDeclaredRole } from './giftTaxRelationshipEligibility';
import type { GiftSubmissionAttemptRecord } from './giftTaxSubmissionStorage';
import type { GiftFlowStep, GiftFormErrors, GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from './giftTaxTypes';

export function getGiftExemptionClaimError(
  claimExemption: boolean,
  exemptionState: EvaluatedGiftExemptionState,
  fullSiblingConfirmed: boolean,
  isBn: boolean
): string | undefined {
  if (!claimExemption || exemptionState.exemptionApplied) return undefined;
  if (!exemptionState.eligible) {
    return isBn
      ? 'নির্বাচিত সম্পর্কটি দানকর অব্যাহতির যোগ্য নয়। এগিয়ে যেতে অব্যাহতি দাবি বাতিল করুন।'
      : 'Selected relationship is not eligible for Gift Tax exemption. Cancel Claim Exemption to continue.';
  }
  if (exemptionState.requiresFullSiblingDeclaration && !fullSiblingConfirmed) {
    return isBn
      ? 'ভাই/বোন সম্পর্কের ক্ষেত্রে সহোদর ঘোষণা এবং অব্যাহতি নিশ্চিতকরণ সম্পন্ন করুন অথবা অব্যাহতি দাবি বাতিল করুন।'
      : 'Confirm the full-sibling declaration and matching exemption claim, or cancel Claim Exemption to continue.';
  }
  return isBn
    ? 'অব্যাহতি দাবিটি মিলিয়ে নিশ্চিত করুন অথবা এগিয়ে যেতে অব্যাহতি দাবি বাতিল করুন।'
    : 'Complete matching exemption confirmation or cancel Claim Exemption to continue.';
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
    stage: 3,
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

export function getGiftStepLabel(step: GiftFlowStep, stage: 1 | 2 | 3, isBn: boolean): string {
  const bnStageDigits = ['০', '১', '২', '৩'][stage] ?? String(stage);
  if (step === 'SIMULATED_NO_TAX') {
    return isBn ? 'শূন্য-কর পর্যালোচনা' : 'Simulated No-Tax Review';
  }
  if (step === 'channel') {
    return isBn ? 'পেমেন্ট মাধ্যম' : 'Payment Channel';
  }
  if (step === 'success') {
    return isBn ? 'সম্পন্ন' : 'Complete';
  }
  return isBn ? `ধাপ ${bnStageDigits} / ৩` : `Stage ${stage} of 3`;
}

export function getDhakaTodayForGift(_lang: Language): string {
  return getDhakaTodayYmd();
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
}): { stage: 1 | 2 | 3; errors: GiftFormErrors } | null {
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

