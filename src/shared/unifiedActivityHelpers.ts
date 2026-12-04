import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../design-system/dates';
import type { Beneficiary, PaymentTransaction, UnifiedActivityItem } from '../types/tax';
import { resolveBeneficiaryTagKey } from './beneficiaryUtils';

export function isOtherPaidTransaction(tx: PaymentTransaction, userTin: string): boolean {
  if (tx.category === 'gift_tax') return true;
  const itemTins = tx.items.map((it) => it.taxpayerTin?.trim()).filter((tin): tin is string => Boolean(tin));
  const ownerTin = userTin.trim() || tx.taxpayerTin.trim();
  if (itemTins.length > 0) {
    return itemTins.some((tin) => tin !== ownerTin);
  }
  return Boolean(tx.beneficiaryTin && tx.beneficiaryTin.trim() !== ownerTin);
}

export function summarizeRecipients(tx: PaymentTransaction, isBn: boolean): { name: string; tin: string } {
  if (tx.giftDetails?.doneeName) {
    return { name: tx.giftDetails.doneeName, tin: tx.giftDetails.doneeTin || tx.beneficiaryTin || '—' };
  }
  const distinct = new Map<string, string>();
  for (const item of tx.items) {
    const tin = item.taxpayerTin?.trim() || tx.beneficiaryTin?.trim() || tx.taxpayerTin.trim();
    const name = item.taxpayerName?.trim() || tx.beneficiaryName?.trim() || tx.taxpayerName.trim();
    if (tin) distinct.set(tin, name || tin);
  }
  if (distinct.size === 0) return { name: tx.taxpayerName || (isBn ? 'নিজস্ব' : 'Self'), tin: tx.taxpayerTin || '—' };
  const entries = Array.from(distinct.entries());
  if (entries.length === 1) return { name: entries[0][1], tin: entries[0][0] };
  return { name: isBn ? `${entries.length} জন করদাতা` : `${entries.length} recipients`, tin: entries.map(([t]) => t).join(', ') };
}

function matchesActivityRelationshipTag(
  item: UnifiedActivityItem,
  tagKey: string,
  beneficiaries: readonly Beneficiary[]
): boolean {
  const tins = [
    item.payerTin,
    item.recipientTin,
    ...(item.sourceTransaction?.items.map((i) => i.taxpayerTin ?? '') ?? []),
  ]
    .flatMap((raw) => raw.split(',').map((part) => part.trim()))
    .filter(Boolean);
  for (const b of beneficiaries) {
    if (tins.includes(b.tin.trim()) && resolveBeneficiaryTagKey(b) === tagKey) return true;
  }
  const gd = item.sourceTransaction?.giftDetails;
  if (gd?.relationship) {
    return resolveBeneficiaryTagKey({ relationship: gd.relationship as Beneficiary['relationship'], relationshipNote: gd.relationshipTag }) === tagKey;
  }
  if (gd?.relationshipTag?.trim()) {
    return resolveBeneficiaryTagKey({ relationship: 'Others', relationshipNote: gd.relationshipTag.trim() }) === tagKey;
  }
  return false;
}

export function filterUnifiedActivityEntries(
  items: readonly UnifiedActivityItem[],
  params: {
    search: string;
    dateRange: DateRangeFilterValue;
    kindFilter: string;
    status: string;
    assessmentYear: string;
    taxHead?: string;
    beneficiaryTin?: string;
    relationshipTag?: string;
    beneficiaries?: readonly Beneficiary[];
    isBn: boolean;
  }
): UnifiedActivityItem[] {
  const q = params.search.trim().toLowerCase();
  return items.filter((item) => {
    if (params.kindFilter !== 'all' && item.kind !== params.kindFilter) return false;
    if (!isDateWithinInclusiveRange(item.createdAt, params.dateRange)) return false;
    if (params.status !== 'all' && item.status !== params.status) return false;
    if (params.assessmentYear !== 'all' && !item.assessmentYear.includes(params.assessmentYear)) return false;
    if (params.taxHead && params.taxHead !== 'all') {
      const hasHead = item.sourceTransaction
        ? item.sourceTransaction.items.some((i) => i.headCode === params.taxHead)
        : item.headSummaryEn.includes(`[${params.taxHead}]`) || item.headSummaryBn.includes(`[${params.taxHead}]`);
      if (!hasHead) return false;
    }
    if (params.beneficiaryTin && params.beneficiaryTin !== 'all') {
      if (params.beneficiaryTin === '__self__') {
        if (item.kind !== 'self_paid' && item.kind !== 'account_event') return false;
      } else {
        const needle = params.beneficiaryTin.trim();
        const matchesTin =
          item.payerTin.includes(needle) ||
          item.recipientTin.includes(needle) ||
          Boolean(
            item.sourceTransaction &&
              (item.sourceTransaction.beneficiaryTin === needle ||
                item.sourceTransaction.taxpayerTin === needle ||
                item.sourceTransaction.items.some((i) => i.taxpayerTin?.trim() === needle))
          );
        if (!matchesTin) return false;
      }
    }
    if (params.relationshipTag && params.relationshipTag !== 'all') {
      if (!matchesActivityRelationshipTag(item, params.relationshipTag, params.beneficiaries ?? [])) return false;
    }
    if (!q) return true;
    return [
      item.originalRef, item.secondaryRef ?? '', item.payerName, item.payerTin,
      item.recipientName, item.recipientTin, params.isBn ? item.headSummaryBn : item.headSummaryEn,
      item.assessmentYear, item.status,
    ].some((s) => s.toLowerCase().includes(q));
  });
}
