import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../design-system/dates';
import type { Beneficiary, PaymentTransaction, UnifiedActivityItem } from '../types/tax';
import { resolveBeneficiaryTagKey } from './beneficiaryUtils';

export function normalizeTinToken(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed === '—' || /^walk-?in$/i.test(trimmed)) return '';
  return trimmed.replace(/^SAVED_TIN:/i, '').trim();
}

export function extractTinTokens(raw?: string | null): string[] {
  if (!raw) return [];
  return raw.split(',').map((part) => normalizeTinToken(part)).filter(Boolean);
}

function extractYearTokens(raw?: string | null): string[] {
  if (!raw) return [];
  return raw.split(',').map((part) => part.trim()).filter((part) => Boolean(part) && part !== '—');
}

function extractBracketHeadCodes(summary: string): string[] {
  const codes: string[] = [];
  const re = /\[([^\]]+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(summary)) !== null) {
    const code = match[1].trim();
    if (code) codes.push(code);
  }
  return codes;
}

function collectActivityTinSet(item: UnifiedActivityItem): Set<string> {
  const tins = new Set<string>();
  const addAll = (raw?: string | null) => {
    for (const tok of extractTinTokens(raw)) tins.add(tok);
  };
  addAll(item.payerTin);
  addAll(item.recipientTin);
  const tx = item.sourceTransaction;
  if (tx) {
    addAll(tx.taxpayerTin);
    addAll(tx.beneficiaryTin);
    addAll(tx.giftDetails?.doneeTin);
    addAll(tx.giftDetails?.throughTin);
    for (const line of tx.items) addAll(line.taxpayerTin);
  }
  return tins;
}

export function isOtherPaidTransaction(tx: PaymentTransaction, userTin: string): boolean {
  if (tx.category === 'gift_tax') return true;
  const itemTins = tx.items.map((it) => normalizeTinToken(it.taxpayerTin)).filter(Boolean);
  const ownerTin = normalizeTinToken(userTin) || normalizeTinToken(tx.taxpayerTin);
  if (itemTins.length > 0) {
    return itemTins.some((tin) => tin !== ownerTin);
  }
  const benTin = normalizeTinToken(tx.beneficiaryTin);
  return Boolean(benTin && benTin !== ownerTin);
}

export function summarizeRecipients(tx: PaymentTransaction, isBn: boolean): { name: string; tin: string } {
  if (tx.giftDetails?.doneeName) {
    const doneeTin = normalizeTinToken(tx.giftDetails.doneeTin) || normalizeTinToken(tx.beneficiaryTin) || '—';
    return { name: tx.giftDetails.doneeName, tin: doneeTin };
  }
  const distinct = new Map<string, string>();
  for (const item of tx.items) {
    const tin = normalizeTinToken(item.taxpayerTin) || normalizeTinToken(tx.beneficiaryTin) || normalizeTinToken(tx.taxpayerTin);
    const rawName = item.taxpayerName?.trim() || tx.beneficiaryName?.trim() || tx.taxpayerName.trim();
    const name = /^SAVED_TIN:/i.test(rawName) ? (isBn ? 'সংরক্ষিত করদাতা' : 'Saved Taxpayer') : rawName;
    if (tin) distinct.set(tin, name || tin);
  }
  if (distinct.size === 0) return { name: tx.taxpayerName || (isBn ? 'নিজস্ব' : 'Self'), tin: normalizeTinToken(tx.taxpayerTin) || '—' };
  const entries = Array.from(distinct.entries());
  if (entries.length === 1) return { name: entries[0][1], tin: entries[0][0] };
  return { name: isBn ? `${entries.length} জন করদাতা` : `${entries.length} recipients`, tin: entries.map(([t]) => t).join(', ') };
}

function matchesActivityRelationshipTag(
  item: UnifiedActivityItem,
  tagKey: string,
  beneficiaries: readonly Beneficiary[]
): boolean {
  const tinSet = collectActivityTinSet(item);
  for (const b of beneficiaries) {
    const benTin = normalizeTinToken(b.tin);
    if (benTin && tinSet.has(benTin) && resolveBeneficiaryTagKey(b) === tagKey) return true;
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
  const targetYear = params.assessmentYear.trim();
  const targetHead = params.taxHead?.trim();
  return items.filter((item) => {
    if (params.kindFilter !== 'all' && item.kind !== params.kindFilter) return false;
    if (!isDateWithinInclusiveRange(item.createdAt, params.dateRange)) return false;
    if (params.status !== 'all' && item.status !== params.status) return false;
    if (targetYear !== 'all' && !extractYearTokens(item.assessmentYear).includes(targetYear)) return false;
    if (targetHead && targetHead !== 'all') {
      const hasHead = item.sourceTransaction
        ? item.sourceTransaction.items.some((i) => i.headCode.trim() === targetHead)
        : extractBracketHeadCodes(item.headSummaryEn).includes(targetHead) ||
          extractBracketHeadCodes(item.headSummaryBn).includes(targetHead);
      if (!hasHead) return false;
    }
    if (params.beneficiaryTin && params.beneficiaryTin !== 'all') {
      if (params.beneficiaryTin === '__self__') {
        if (item.kind !== 'self_paid' && item.kind !== 'account_event' && item.kind !== 'correction' && item.kind !== 'inquiry') return false;
      } else {
        const needle = normalizeTinToken(params.beneficiaryTin);
        if (!needle || !collectActivityTinSet(item).has(needle)) return false;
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
