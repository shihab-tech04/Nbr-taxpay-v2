import { formatBeneficiaryDisplayTag } from '../../shared/beneficiaryUtils';
import type { Beneficiary, PaymentLineItem, PaymentTransaction } from '../../types/tax';

export {
  APPROVED_RELATIONSHIPS,
  RELATIONSHIP_I18N,
  formatBeneficiaryDisplayName,
  formatBeneficiaryDisplayTag,
  validateBeneficiaryInput,
  type BeneficiaryFormErrors,
  type BeneficiaryInputPayload,
} from '../../shared/beneficiaryUtils';

export interface TimelineHeadOption {
  code: string;
  labelEn: string;
  labelBn: string;
}

export interface BeneficiaryTimelineEntry {
  transaction: PaymentTransaction;
  allocatedAmount: number;
  isCombinedBatch: boolean;
  headSummaryEn: string;
  headSummaryBn: string;
  headCodes: string[];
  heads: TimelineHeadOption[];
  assessmentYears: string[];
  tagLabel: string;
}

export function getBeneficiaryTimelineEntries(
  transactions: readonly PaymentTransaction[],
  ownerScope: string,
  beneficiary: string | (Pick<Beneficiary, 'tin'> & Partial<Pick<Beneficiary, 'relationship' | 'relationshipNote'>>),
  t: (key: string) => string = (k) => k
): BeneficiaryTimelineEntry[] {
  const cleanTin = (typeof beneficiary === 'string' ? beneficiary : beneficiary.tin).trim();
  const profileTag =
    typeof beneficiary === 'string'
      ? t('others')
      : formatBeneficiaryDisplayTag(
          { relationship: beneficiary.relationship ?? 'Others', relationshipNote: beneficiary.relationshipNote },
          t
        );
  const entries: BeneficiaryTimelineEntry[] = [];

  for (const tx of transactions) {
    if (tx.ownerScope && tx.ownerScope !== ownerScope) continue;
    const matchingItems: PaymentLineItem[] = tx.items.filter(
      (item) => item.taxpayerTin?.trim() === cleanTin
    );
    const isGiftDonee = tx.category === 'gift_tax' && tx.giftDetails?.doneeTin?.trim() === cleanTin;
    const isDirectBeneficiary = tx.beneficiaryTin?.trim() === cleanTin;
    if (matchingItems.length === 0 && !isGiftDonee && !isDirectBeneficiary) continue;

    const relevantItems = matchingItems.length > 0 ? matchingItems : tx.items;
    const allocatedAmount =
      matchingItems.length > 0
        ? matchingItems.reduce((sum, item) => sum + item.amount, 0)
        : tx.totalAmount;
    const isCombinedBatch =
      matchingItems.length > 0 && tx.items.length > matchingItems.length;

    const headMap = new Map<string, TimelineHeadOption>();
    for (const item of relevantItems) {
      if (!headMap.has(item.headCode)) {
        headMap.set(item.headCode, {
          code: item.headCode,
          labelEn: `[${item.headCode}] ${item.headNameEn}`,
          labelBn: `[${item.headCode}] ${item.headNameBn}`,
        });
      }
    }

    const heads = [...headMap.values()];
    const headSummaryEn = relevantItems.map((i) => `[${i.headCode}] ${i.headNameEn}`).join(', ');
    const headSummaryBn = relevantItems.map((i) => `[${i.headCode}] ${i.headNameBn}`).join(', ');
    const assessmentYears = [...new Set(relevantItems.map((i) => i.assessmentYear).filter(Boolean))];
    const tagLabel =
      (tx.category === 'gift_tax' && tx.giftDetails?.relationshipTag?.trim()) || profileTag;

    entries.push({
      transaction: tx,
      allocatedAmount,
      isCombinedBatch,
      headSummaryEn,
      headSummaryBn,
      headCodes: heads.map((h) => h.code),
      heads,
      assessmentYears,
      tagLabel,
    });
  }

  return entries.sort((a, b) => Date.parse(b.transaction.createdAt) - Date.parse(a.transaction.createdAt));
}
