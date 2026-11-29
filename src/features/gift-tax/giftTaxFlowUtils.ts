import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { resolveSubmittedTxStatus } from '../../components/payments/transactionDisplayUtils';
import { isValidYmd } from '../../design-system/forms';
import { readGuestGiftRecovery } from '../../shared/guestSessionRecovery';
import type { PaymentDraft, PaymentTransaction } from '../../types/tax';
import type { GiftDetails, GiftPartyRecord, GiftRelationship } from './giftTaxTypes';

export const CURRENT_GIFT_ASSESSMENT_YEAR = '2026-2027';
export const GIFT_ASSESSMENT_YEAR_OPTIONS = ['2026-2027', '2025-2026', '2024-2025'] as const;

export function buildGiftTransactionPayload(params: {
  donor: GiftPartyRecord;
  donee: GiftPartyRecord;
  relationship: GiftRelationship;
  relationshipTag: string;
  giftValue: number;
  giftDate: string;
  description: string;
  remarks?: string;
  calculatedTax: number;
  assessmentYear?: string;
  channelMode?: PaymentChannelMode;
  channel: ActivePaymentChannel | 'Zero-Tax';
  isAuthenticated: boolean;
  activeScope: string;
}): Omit<PaymentTransaction, 'id' | 'createdAt' | 'transactionRef' | 'challanNumber' | 'bankRef'> {
  if (!isValidYmd(params.giftDate)) {
    throw new Error(`Invalid giftDate "${params.giftDate}"; expected YYYY-MM-DD.`);
  }
  const cleanDesc = params.description.trim();
  const cleanRemarks = params.remarks?.trim() || undefined;
  const cleanTag = params.relationship === 'Others'
    ? (params.relationshipTag.trim() || 'Others')
    : params.relationship;
  const ay = params.assessmentYear?.trim() || CURRENT_GIFT_ASSESSMENT_YEAR;
  const resolvedChannel: PaymentTransaction['paymentChannel'] =
    params.calculatedTax === 0 ? 'Zero-Tax' : params.channel;

  const giftDetails: GiftDetails = {
    donorTin: params.donor.tin,
    donorName: params.donor.name,
    doneeTin: params.donee.tin,
    doneeName: params.donee.name,
    relationship: params.relationship,
    relationshipTag: cleanTag,
    giftValue: params.giftValue,
    giftDate: params.giftDate,
    description: cleanDesc,
    remarks: cleanRemarks,
    estimatedTax: params.calculatedTax,
    creditAttributionRole: 'donor',
    throughName: params.donee.name,
    throughTin: params.donee.tin,
    onBehalfOfName: params.donor.name,
    onBehalfOfTin: params.donor.tin,
  };
  return {
    taxpayerTin: params.donor.tin,
    taxpayerName: params.donor.name,
    ownerScope: params.activeScope,
    originMode: params.isAuthenticated ? 'signed_in' : 'walk_in',
    beneficiaryTin: params.donee.tin,
    beneficiaryName: params.donee.name,
    category: 'gift_tax',
    giftDate: params.giftDate,
    giftDetails,
    items: [{
      headId: 'h6', headCode: '0130', headNameEn: 'Gift Tax (দানকর)', headNameBn: 'দানকর (Gift Tax)',
      assessmentYear: ay, amount: params.calculatedTax, taxpayerTin: params.donor.tin, taxpayerName: params.donor.name,
      category: 'gift_tax', remarks: cleanRemarks ? `${cleanDesc} · ${cleanRemarks}` : cleanDesc,
    }],
    totalAmount: params.calculatedTax,
    paymentChannelMode: params.calculatedTax === 0 ? undefined : params.channelMode,
    paymentChannel: resolvedChannel,
    status: resolveSubmittedTxStatus(params.calculatedTax, params.channelMode, params.channel),
  };
}

export function resolveGiftTaxRouteSeed(params: {
  routeState: { draftId?: string; reuseTxRef?: string; reuseTx?: unknown } | null;
  draftIdParam?: string | null;
  reuseRefParam?: string | null;
  drafts: readonly PaymentDraft[];
  transactions: readonly PaymentTransaction[];
  activeScope: string;
  isAuthenticated: boolean;
}) {
  const emptySeed = (rejected: boolean) => ({
    rejected, donor: null, donee: null, donorTinInput: '', doneeTinInput: '', relationship: '' as const, relationshipTag: '',
    giftAmountInput: '', giftDate: '', description: '', remarks: '', assessmentYear: CURRENT_GIFT_ASSESSMENT_YEAR, needsAyConfirmation: false,
    stage: 1 as const, step: 'stages' as const, channelMode: '' as const, paymentChannel: '' as const,
  });
  const { routeState, draftIdParam, reuseRefParam, drafts, transactions, activeScope, isAuthenticated } = params;
  if (routeState?.reuseTx !== undefined) return emptySeed(true);

  const draftId = (routeState?.draftId || draftIdParam || '').trim();
  if (draftId) {
    const foundDraft = isAuthenticated ? drafts.find((d) => d.id === draftId && d.category === 'gift_tax') ?? null : null;
    if (!foundDraft?.giftDraft) return emptySeed(true);
    const gd = foundDraft.giftDraft;
    const rel = (gd.relationship || gd.donee?.relationship || '') as GiftRelationship | '';
    const relTag = gd.relationshipTag ?? gd.donee?.relationshipTag ?? (rel && rel !== 'Others' ? rel : '');
    const draftAy = foundDraft.items[0]?.assessmentYear || CURRENT_GIFT_ASSESSMENT_YEAR;
    return {
      rejected: false, donor: gd.donor, donee: gd.donee, donorTinInput: gd.donor?.tin ?? '', doneeTinInput: gd.donee?.tin ?? '',
      relationship: rel, relationshipTag: relTag, giftAmountInput: gd.giftAmountInput, giftDate: gd.giftDate,
      description: gd.description, remarks: gd.remarks ?? '', assessmentYear: draftAy, needsAyConfirmation: false,
      stage: (gd.stage ?? 1) as 1 | 2 | 3, step: 'stages' as const, channelMode: '' as const, paymentChannel: '' as const,
    };
  }

  const ref = (routeState?.reuseTxRef || reuseRefParam || '').trim();
  if (!ref) {
    const guestRecovered = !isAuthenticated && activeScope === 'walkin' ? readGuestGiftRecovery(activeScope) : null;
    if (guestRecovered) {
      return {
        rejected: false, donor: guestRecovered.donor, donee: guestRecovered.donee,
        donorTinInput: guestRecovered.donorTinInput, doneeTinInput: guestRecovered.doneeTinInput,
        relationship: (guestRecovered.relationship || '') as GiftRelationship | '',
        relationshipTag: guestRecovered.relationshipTag, giftAmountInput: guestRecovered.giftAmountInput,
        giftDate: guestRecovered.giftDate, description: guestRecovered.description, remarks: guestRecovered.remarks,
        assessmentYear: guestRecovered.assessmentYear || CURRENT_GIFT_ASSESSMENT_YEAR,
        needsAyConfirmation: !guestRecovered.ayConfirmed && (guestRecovered.assessmentYear || CURRENT_GIFT_ASSESSMENT_YEAR) !== CURRENT_GIFT_ASSESSMENT_YEAR,
        stage: guestRecovered.stage, step: guestRecovered.step,
        channelMode: (guestRecovered.channelMode || '') as '' | PaymentChannelMode,
        paymentChannel: (guestRecovered.paymentChannel || '') as '' | ActivePaymentChannel,
      };
    }
    return emptySeed(false);
  }
  const tx = transactions.find((t) => (t.transactionRef === ref || t.id === ref) && t.category === 'gift_tax' && (!t.ownerScope || t.ownerScope === activeScope)) ?? null;
  if (!tx || tx.status !== 'Completed') return emptySeed(true);
  const gd = tx.giftDetails;
  const rel = (gd?.relationship ?? '') as GiftRelationship | '';
  const relTag = gd?.relationshipTag ?? (rel && rel !== 'Others' ? rel : '');
  const txAy = tx.items[0]?.assessmentYear || CURRENT_GIFT_ASSESSMENT_YEAR;
  return {
    rejected: false,
    donor: { tin: gd?.donorTin ?? tx.taxpayerTin, name: gd?.donorName ?? tx.taxpayerName },
    donee: tx.beneficiaryTin
      ? {
          tin: gd?.doneeTin ?? tx.beneficiaryTin,
          name: gd?.doneeName ?? (tx.beneficiaryName || 'Donee'),
          ...(rel ? { relationship: rel, relationshipTag: relTag } : {}),
        }
      : null,
    donorTinInput: gd?.donorTin ?? tx.taxpayerTin, doneeTinInput: gd?.doneeTin ?? tx.beneficiaryTin ?? '',
    relationship: rel,
    relationshipTag: relTag,
    giftAmountInput: gd ? String(gd.giftValue) : '',
    giftDate: gd?.giftDate ?? tx.giftDate ?? '',
    description: gd?.description ?? tx.items[0]?.remarks ?? '',
    remarks: gd?.remarks ?? '',
    assessmentYear: txAy,
    needsAyConfirmation: txAy !== CURRENT_GIFT_ASSESSMENT_YEAR,
    stage: 1 as const, step: 'stages' as const, channelMode: '' as const, paymentChannel: '' as const,
  };
}
