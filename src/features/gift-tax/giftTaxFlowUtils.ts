import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { resolveSubmittedTxStatus } from '../../components/payments/transactionDisplayUtils';
import { isValidYmd } from '../../design-system/forms';
import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { clearGuestGiftRecovery, readGuestGiftRecovery } from '../../shared/guestSessionRecovery';
import type { PaymentTransaction } from '../../types/tax';
import { giftTaxAssessmentYear, resolveGiftAssessmentYear } from './giftTaxDate';
import { calculateGiftTaxAmount, GIFT_EXEMPT_ALLOWANCE } from './giftTaxLogic';
import {
  GIFT_MAX_PAYER_EMAIL, GIFT_MAX_PAYER_REF, GIFT_PAYER_EMAIL_REGEX,
  GIFT_PAYER_MOBILE_REGEX, GIFT_PAYER_TIN_REGEX, type GiftActualPayerInput,
} from './giftTaxPayerValidation';
import { resolveGiftSubmissionRecovery, validateGuestGiftRecovery } from './giftTaxRecoveryValidation';
import { getGiftRelationshipExemptionEligibility, type GiftDeclaredRole } from './giftTaxRelationshipEligibility';
import { clearAcknowledgedGiftSubmission, createGiftIdempotencyKey } from './giftTaxSubmissionStorage';
import type { GiftDetails, GiftFlowStep, GiftPartyRecord, GiftRelationship, GiftStage } from './giftTaxTypes';

export function buildGiftTransactionPayload(params: {
  donor: GiftPartyRecord; donee: GiftPartyRecord; relationship: GiftRelationship; relationshipTag: string;
  giftValue: number; giftDate: string; description: string; remarks?: string; calculatedTax: number;
  declaredRole?: GiftDeclaredRole; exemptionClaimed?: boolean; exemptionEligible?: boolean; exemptionConfirmed?: boolean;
  fullSiblingConfirmed?: boolean; actualExemptedAmount?: number; taxableAmount?: number; appliedRates?: readonly number[];
  payer: GiftActualPayerInput; assessmentYear?: string; channelMode: PaymentChannelMode; channel: ActivePaymentChannel;
  isAuthenticated: boolean; activeScope: string; walkInSessionId?: string; idempotencyKey?: string;
}): Omit<PaymentTransaction, 'id' | 'createdAt' | 'transactionRef' | 'challanNumber' | 'bankRef'> {
  if (!isValidYmd(params.giftDate)) {
    throw new Error(`Invalid giftDate "${params.giftDate}"; expected YYYY-MM-DD.`);
  }
  if (!Number.isFinite(params.calculatedTax) || params.calculatedTax <= 0) {
    throw new Error('Zero-tax gift estimates do not create payment transactions.');
  }
  const cleanPayerName = params.payer.payerName.trim();
  const cleanPayerMobile = params.payer.payerMobile.trim();
  const cleanPayerEmail = params.payer.payerEmail.trim();
  const cleanPayerRef = params.payer.payerReference;
  const cleanPayerTin = params.payer.payerTin.trim();
  if (cleanPayerName.length < 2) throw new Error('Actual payer legal name must be at least 2 characters.');
  if (!GIFT_PAYER_MOBILE_REGEX.test(cleanPayerMobile)) throw new Error('Actual payer receipt mobile must match 01[3-9]XXXXXXXX.');
  if (cleanPayerEmail && (cleanPayerEmail.length > GIFT_MAX_PAYER_EMAIL || !GIFT_PAYER_EMAIL_REGEX.test(cleanPayerEmail))) {
    throw new Error('Actual payer email is invalid or exceeds 254 characters.');
  }
  if (cleanPayerRef.length > GIFT_MAX_PAYER_REF) throw new Error('Actual payer reference exceeds 160 characters.');
  if (cleanPayerTin && !GIFT_PAYER_TIN_REGEX.test(cleanPayerTin)) {
    throw new Error('Optional actual payer TIN must be 12 or 13 digits.');
  }

  const preservedRemarks = params.remarks !== undefined && params.remarks.length > 0 ? params.remarks : undefined;
  const cleanTag = params.relationship === 'Others' ? (params.relationshipTag.trim() || 'Others') : params.relationship;
  const ay = resolveGiftAssessmentYear(params.assessmentYear, params.giftDate);
  if (!ay) throw new Error('Unable to resolve Assessment Year from Gift Date.');
  const donorZone = params.donor.zone?.trim() || undefined;
  const donorCircle = params.donor.circle?.trim() || undefined;

  const derivedEligible = params.exemptionEligible ?? getGiftRelationshipExemptionEligibility(params.relationship).eligible;
  const derivedCalc = calculateGiftTaxAmount(String(params.giftValue), { exemptionApplied: Boolean(params.exemptionConfirmed) });

  const giftDetails: GiftDetails = {
    donorTin: params.donor.tin, donorName: params.donor.name,
    ...(donorZone ? { donorZone } : {}), ...(donorCircle ? { donorCircle } : {}),
    doneeTin: params.donee.tin, doneeName: params.donee.name,
    relationship: params.relationship, relationshipTag: cleanTag,
    declaredRole: params.declaredRole ?? 'donor',
    exemptionClaimed: Boolean(params.exemptionClaimed),
    exemptionEligible: derivedEligible,
    exemptionConfirmed: Boolean(params.exemptionConfirmed),
    fullSiblingConfirmed: Boolean(params.fullSiblingConfirmed),
    exemptAllowanceLimit: GIFT_EXEMPT_ALLOWANCE,
    actualExemptedAmount: params.actualExemptedAmount ?? derivedCalc.actualExemptedAmount,
    taxableAmount: params.taxableAmount ?? derivedCalc.taxableAmount,
    appliedRates: params.appliedRates ?? derivedCalc.appliedRates,
    giftValue: params.giftValue, giftDate: params.giftDate, description: params.description, remarks: preservedRemarks,
    estimatedTax: params.calculatedTax, creditAttributionRole: 'donor',
    throughName: params.donee.name, throughTin: params.donee.tin,
    onBehalfOfName: params.donor.name, onBehalfOfTin: params.donor.tin,
    actualPayerName: cleanPayerName, actualPayerMobile: cleanPayerMobile,
    ...(cleanPayerEmail ? { actualPayerEmail: cleanPayerEmail } : {}),
    ...(cleanPayerRef.length > 0 ? { actualPayerReference: cleanPayerRef } : {}),
    ...(cleanPayerTin ? { actualPayerTin: cleanPayerTin } : {}),
  };

  const cleanKey = params.idempotencyKey?.trim();
  const walkInSid = params.activeScope === 'walkin' ? (params.walkInSessionId?.trim() || getActiveWalkInSessionId()) : undefined;
  return {
    taxpayerTin: cleanPayerTin, taxpayerName: cleanPayerName, receiptMobile: cleanPayerMobile,
    ...(cleanPayerEmail ? { receiptEmail: cleanPayerEmail } : {}),
    ...(cleanPayerRef.length > 0 ? { nbrNoticeReference: cleanPayerRef } : {}),
    ownerScope: params.activeScope, originMode: params.isAuthenticated ? 'signed_in' : 'walk_in',
    ...(walkInSid ? { walkInSessionId: walkInSid } : {}),
    ...(cleanKey ? { idempotencyKey: cleanKey } : {}),
    beneficiaryTin: params.donee.tin, beneficiaryName: params.donee.name, category: 'gift_tax',
    giftDate: params.giftDate, giftDetails,
    items: [{
      headId: 'h6', headCode: '0130', headNameEn: 'Gift Tax (দানকর)', headNameBn: 'দানকর (Gift Tax)',
      assessmentYear: ay, amount: params.calculatedTax, category: 'gift_tax',
      ...(preservedRemarks !== undefined ? { remarks: preservedRemarks } : {}),
    }],
    totalAmount: params.calculatedTax, paymentChannelMode: params.channelMode, paymentChannel: params.channel,
    status: resolveSubmittedTxStatus(params.calculatedTax, params.channelMode, params.channel),
    ...(preservedRemarks !== undefined ? { remarks: preservedRemarks } : {}),
  };
}

export function resolveGiftTaxRouteSeed(params: {
  routeState: { draftId?: string; reuseTxRef?: string; reuseTx?: unknown } | null;
  draftIdParam?: string | null;
  reuseRefParam?: string | null;
  transactions: readonly PaymentTransaction[];
  activeScope: string;
  isAuthenticated: boolean;
  userTin?: string;
}) {
  const emptySeed = (rejected: boolean) => ({
    rejected, hasValidSeed: false, hasSeedError: rejected, hasRecovery: false, hasSeedLock: rejected,
    donor: null, donee: null, donorTinInput: '', doneeTinInput: '',
    relationship: '' as const, relationshipTag: '', declaredRole: 'donor' as GiftDeclaredRole,
    claimExemption: false, fullSiblingConfirmed: false, exemptionConfirmationKey: '',
    giftAmountInput: '', giftDate: '',
    description: '', remarks: '', payer: null as GiftActualPayerInput | null,
    assessmentYear: '', stage: 1 as GiftStage, step: 'stages' as GiftFlowStep,
    channelMode: '' as const, paymentChannel: '' as const, idempotencyKey: createGiftIdempotencyKey(),
    completedTx: null as PaymentTransaction | null, hasUnresolvedSubmission: false,
    unresolvedRecord: null as ReturnType<typeof resolveGiftSubmissionRecovery> extends { kind: 'retry_channel'; record: infer R } ? R | null : never,
    walkInSessionId: undefined as string | undefined,
  });
  const { routeState, draftIdParam, reuseRefParam, transactions, activeScope, isAuthenticated, userTin } = params;
  if (routeState?.reuseTx !== undefined) { clearAcknowledgedGiftSubmission(activeScope); return emptySeed(true); }
  const draftId = (routeState?.draftId || draftIdParam || '').trim();
  if (draftId) { clearAcknowledgedGiftSubmission(activeScope); return emptySeed(true); }

  const ref = (routeState?.reuseTxRef || reuseRefParam || '').trim();
  const subRecovery = resolveGiftSubmissionRecovery({ activeScope, isAuthenticated, activeUserTin: userTin });
  if (!ref || subRecovery.kind === 'retry_channel') {
    if (subRecovery.kind === 'rejected') return emptySeed(true);
    if (subRecovery.kind === 'completed' || subRecovery.kind === 'retry_channel') {
      const r = subRecovery.record;
      return {
        rejected: false, hasValidSeed: false, hasSeedError: false, hasRecovery: true, hasSeedLock: true,
        donor: r.donor, donee: r.donee, donorTinInput: '', doneeTinInput: '',
        relationship: r.relationship, relationshipTag: r.relationshipTag,
        declaredRole: r.declaredRole ?? 'donor', claimExemption: Boolean(r.claimExemption),
        fullSiblingConfirmed: Boolean(r.fullSiblingConfirmed), exemptionConfirmationKey: r.exemptionConfirmationKey ?? '',
        giftAmountInput: r.giftAmountInput, giftDate: r.giftDate, description: r.description, remarks: r.remarks, payer: r.payer,
        assessmentYear: resolveGiftAssessmentYear(r.assessmentYear, r.giftDate) ?? '',
        stage: (subRecovery.kind === 'completed' ? 4 : r.stage) as GiftStage, step: (subRecovery.kind === 'completed' ? 'success' : 'channel') as GiftFlowStep,
        channelMode: r.channelMode, paymentChannel: r.paymentChannel, idempotencyKey: r.idempotencyKey,
        completedTx: subRecovery.kind === 'completed' ? subRecovery.tx : null,
        hasUnresolvedSubmission: subRecovery.kind === 'retry_channel',
        unresolvedRecord: subRecovery.kind === 'retry_channel' ? r : null, walkInSessionId: r.walkInSessionId,
      };
    }
    const guestRecovered = !isAuthenticated && activeScope === 'walkin' ? readGuestGiftRecovery(activeScope) : null;
    if (guestRecovered) {
      if (!validateGuestGiftRecovery(guestRecovered).valid) { clearGuestGiftRecovery(); return emptySeed(true); }
      return {
        rejected: false, hasValidSeed: false, hasSeedError: false, hasRecovery: true, hasSeedLock: false,
        donor: guestRecovered.donor, donee: guestRecovered.donee,
        donorTinInput: guestRecovered.donorTinInput, doneeTinInput: guestRecovered.doneeTinInput,
        relationship: (guestRecovered.relationship || '') as GiftRelationship | '', relationshipTag: guestRecovered.relationshipTag,
        declaredRole: guestRecovered.declaredRole ?? 'donor', claimExemption: Boolean(guestRecovered.claimExemption),
        fullSiblingConfirmed: Boolean(guestRecovered.fullSiblingConfirmed), exemptionConfirmationKey: guestRecovered.exemptionConfirmationKey ?? '',
        giftAmountInput: guestRecovered.giftAmountInput, giftDate: guestRecovered.giftDate,
        description: guestRecovered.description, remarks: guestRecovered.remarks,
        payer: { payerName: guestRecovered.payerName ?? '', payerMobile: guestRecovered.payerMobile ?? '', payerEmail: guestRecovered.payerEmail ?? '', payerReference: guestRecovered.payerReference ?? '', payerTin: guestRecovered.payerTin ?? '' },
        assessmentYear: giftTaxAssessmentYear(guestRecovered.giftDate) ?? '',
        stage: guestRecovered.stage, step: guestRecovered.step as GiftFlowStep,
        channelMode: (guestRecovered.channelMode || '') as '' | PaymentChannelMode,
        paymentChannel: (guestRecovered.paymentChannel || '') as '' | ActivePaymentChannel,
        idempotencyKey: createGiftIdempotencyKey(), completedTx: null, hasUnresolvedSubmission: false, unresolvedRecord: null, walkInSessionId: guestRecovered.walkInSessionId,
      };
    }
    return emptySeed(false);
  }
  const tx = transactions.find((t) => (t.transactionRef === ref || t.id === ref) && t.category === 'gift_tax' && t.ownerScope === activeScope) ?? null;
  if (!tx || tx.status !== 'Completed') return emptySeed(true);
  clearAcknowledgedGiftSubmission(activeScope);
  const gd = tx.giftDetails;
  const rel = (gd?.relationship ?? '') as GiftRelationship | '';
  const relTag = gd?.relationshipTag ?? (rel && rel !== 'Others' ? rel : '');
  const donorTin = gd?.donorTin ?? tx.taxpayerTin;
  const seededDate = gd?.giftDate ?? tx.giftDate ?? '';
  return {
    rejected: false, hasValidSeed: true, hasSeedError: false, hasRecovery: false, hasSeedLock: true,
    donor: { tin: donorTin, name: gd?.donorName ?? tx.taxpayerName },
    donee: tx.beneficiaryTin ? { tin: gd?.doneeTin ?? tx.beneficiaryTin, name: gd?.doneeName ?? (tx.beneficiaryName || 'Donee'), ...(rel ? { relationship: rel, relationshipTag: relTag } : {}) } : null,
    donorTinInput: '', doneeTinInput: '', relationship: rel, relationshipTag: relTag,
    declaredRole: gd?.declaredRole ?? 'donor', claimExemption: false, fullSiblingConfirmed: false, exemptionConfirmationKey: '',
    giftAmountInput: gd ? String(gd.giftValue) : '', giftDate: seededDate,
    description: gd?.description ?? '', remarks: gd?.remarks ?? tx.remarks ?? '', payer: null,
    assessmentYear: giftTaxAssessmentYear(seededDate) ?? '',
    stage: 1 as GiftStage, step: 'stages' as GiftFlowStep, channelMode: '' as const, paymentChannel: '' as const,
    idempotencyKey: createGiftIdempotencyKey(), completedTx: null, hasUnresolvedSubmission: false, unresolvedRecord: null, walkInSessionId: undefined,
  };
}
