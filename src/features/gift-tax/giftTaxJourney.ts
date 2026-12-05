/** Navigation helper matching V1 giftTaxJourney contract.
 * Never alters payer authorization, eligibility, or settlement state.
 */
export type GiftTaxJourneyStage = 'parties' | 'gift' | 'payer' | 'preview';

export interface GiftTaxJourney {
  stages: readonly GiftTaxJourneyStage[];
  nextAfterGift: 'payer' | 'preview';
  previewAction: 'generate-certificate' | 'make-payment';
  showPaymentRemarks: boolean;
}

export function deriveGiftTaxJourney(
  payableMinor: number | null,
  _hasAuthorizedMandatoryPayerDetails = false
): GiftTaxJourney | null {
  if (payableMinor === null || !Number.isSafeInteger(payableMinor) || payableMinor < 0) return null;
  const positive = payableMinor > 0;
  const needsPayer = positive;
  return {
    stages: needsPayer ? ['parties', 'gift', 'payer', 'preview'] : ['parties', 'gift', 'preview'],
    nextAfterGift: needsPayer ? 'payer' : 'preview',
    previewAction: positive ? 'make-payment' : 'generate-certificate',
    showPaymentRemarks: positive,
  };
}

/** When the donor changes to the linked account, a relationship declared for
 * the old donor cannot be reused. A distinct donee may be re-confirmed.
 */
export function linkedDonorRelationshipReset<T extends { tin: string }>(
  role: 'donor' | 'facilitator',
  linkedTin: string,
  previousDonorTin: string | undefined,
  donee: T | null
): { candidate: T | null } | null {
  if (role !== 'donor' || previousDonorTin === linkedTin || !donee) return null;
  return { candidate: donee.tin === linkedTin ? null : donee };
}

export function resolveGiftStageKey(
  stage: 1 | 2 | 3 | 4,
  isZeroTax: boolean
): GiftTaxJourneyStage {
  if (stage === 1) return 'parties';
  if (stage === 2) return 'gift';
  if (stage === 3) return isZeroTax ? 'preview' : 'payer';
  return 'preview';
}

export function giftStageNumberForKey(
  key: GiftTaxJourneyStage,
  isZeroTax: boolean
): 1 | 2 | 3 | 4 {
  if (key === 'parties') return 1;
  if (key === 'gift') return 2;
  if (key === 'payer') return 3;
  return isZeroTax ? 3 : 4;
}

export function resolvePreviousGiftStage(
  currentStage: 1 | 2 | 3 | 4,
  isZeroTax: boolean
): 1 | 2 | 3 | 4 {
  const ordered: readonly GiftTaxJourneyStage[] = isZeroTax
    ? ['parties', 'gift', 'preview']
    : ['parties', 'gift', 'payer', 'preview'];
  const currentKey = resolveGiftStageKey(currentStage, isZeroTax);
  const idx = ordered.indexOf(currentKey);
  const prevKey = idx > 0 ? ordered[idx - 1] : 'parties';
  return giftStageNumberForKey(prevKey, isZeroTax);
}

