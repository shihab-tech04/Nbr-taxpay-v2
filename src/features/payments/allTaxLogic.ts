import {
  MAX_HISTORICAL_REMARKS_CHARS,
  MAX_PAYMENT_REMARKS_BYTES,
  MAX_PAYMENT_REMARKS_CHARS,
  getUnicodeCharCount,
  getUtf8ByteLength,
  validateCurrencyAmount,
  validatePaymentRemarks,
} from '../../design-system/forms';
import type { PaymentLineItem, PaymentTransaction, TaxHeadCategory, TaxHeadItem } from '../../types/tax';
import { ALL_TAX_CATEGORY_SET, findEligibleAllTaxHead } from '../../shared/allTaxCatalogue';

export {
  MAX_HISTORICAL_REMARKS_CHARS,
  MAX_PAYMENT_REMARKS_BYTES,
  MAX_PAYMENT_REMARKS_CHARS,
  getUnicodeCharCount,
  getUtf8ByteLength,
  validatePaymentRemarks,
};

export const CURRENT_ASSESSMENT_YEAR = '2026-2027';
export const ASSESSMENT_YEAR_OPTIONS = ['2026-2027', '2025-2026', '2024-2025'] as const;
export const ALLOWED_ASSESSMENT_YEARS = new Set<string>(ASSESSMENT_YEAR_OPTIONS);
export const MAX_COMBINED_ALLOCATIONS = 256;

export function fitsCombinedAllocationCapacity(count: number): boolean {
  return Number.isSafeInteger(count) && count >= 0 && count <= MAX_COMBINED_ALLOCATIONS;
}

export type AllTaxDraftItem = PaymentLineItem & { requiresAyConfirmation?: boolean };

const DEFAULT_RETURN_HEAD = findEligibleAllTaxHead('125')!;

export const INITIAL_ALL_TAX_ITEMS: PaymentLineItem[] = [
  {
    headId: DEFAULT_RETURN_HEAD.id,
    headCode: DEFAULT_RETURN_HEAD.code,
    headNameEn: DEFAULT_RETURN_HEAD.nameEn,
    headNameBn: DEFAULT_RETURN_HEAD.nameBn,
    assessmentYear: CURRENT_ASSESSMENT_YEAR,
    amount: 15000,
    category: DEFAULT_RETURN_HEAD.category,
    remarks: '',
  },
];

export function deriveAutomaticPaymentScope(params: {
  isAuthenticated: boolean;
  userTin: string;
  selectedTaxpayers: readonly { tin: string }[];
}): 'own' | 'facilitation' {
  const { isAuthenticated, userTin, selectedTaxpayers } = params;
  if (selectedTaxpayers.length > 1) return 'facilitation';
  if (isAuthenticated && userTin.trim() && selectedTaxpayers.some((tp) => tp.tin.trim() !== userTin.trim())) {
    return 'facilitation';
  }
  return 'own';
}

export function deriveParentCategory(items: readonly PaymentLineItem[]): TaxHeadCategory {
  const categories = new Set<TaxHeadCategory>();
  for (const item of items) {
    const resolved = item.category ?? findEligibleAllTaxHead(item.headId)?.category;
    if (resolved && ALL_TAX_CATEGORY_SET.has(resolved)) categories.add(resolved);
  }
  if (categories.size === 1) return [...categories][0];
  return 'other_tax';
}

export type FrequentTaxHeadItem = TaxHeadItem & { lastUsedAt?: string };

export function resolveFrequentTooltipHeadId<T extends string | number>(
  focused: T | null,
  hovered: T | null,
  source: 'hover' | 'focus',
  dismissed: T | null = null
): T | null {
  const candidate = source === 'hover' ? hovered ?? focused : focused ?? hovered;
  if (candidate !== null && dismissed !== null && candidate === dismissed) return null;
  return candidate;
}

export function rankFrequentTaxHeads(
  transactions: readonly PaymentTransaction[],
  isAuthenticated: boolean,
  limit = 5,
  ownerScope?: string
): FrequentTaxHeadItem[] {
  if (!isAuthenticated || ownerScope === 'walkin' || !Number.isInteger(limit) || limit < 1) return [];
  const counts = new Map<string, { head: TaxHeadItem; count: number; last: number }>();
  let completedAllTaxCount = 0;
  for (const tx of transactions) {
    if (tx.status !== 'Completed') continue;
    if (tx.ownerScope === 'walkin' || (tx.originMode === 'walk_in' && !tx.claimedByTin)) continue;
    if (ownerScope && tx.ownerScope && tx.ownerScope !== ownerScope) continue;
    const timestamp = Date.parse(tx.createdAt);
    if (!Number.isFinite(timestamp)) continue;
    const txHeads = new Map<string, TaxHeadItem>();
    for (const item of tx.items) {
      const head = findEligibleAllTaxHead(item.headId);
      if (head) txHeads.set(head.id, head);
    }
    if (txHeads.size === 0) continue;
    completedAllTaxCount += 1;
    for (const [headId, head] of txHeads) {
      const prev = counts.get(headId);
      counts.set(headId, { head, count: (prev?.count ?? 0) + 1, last: Math.max(prev?.last ?? 0, timestamp) });
    }
  }
  if (completedAllTaxCount < 2) return [];
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || b.last - a.last || Number(a.head.id) - Number(b.head.id) || a.head.code.localeCompare(b.head.code))
    .slice(0, Math.min(5, limit))
    .map((entry) => ({
      ...entry.head,
      lastUsedAt: Number.isFinite(entry.last) && entry.last > 0 ? new Date(entry.last).toISOString() : undefined,
    }));
}

export type CombinedRuleErrorReason = 'duplicate_line' | 'return_single_ay_per_taxpayer' | 'return_cannot_mix_same_taxpayer';

export function validateCombinedLineAddition(
  existingItems: readonly PaymentLineItem[],
  candidate: PaymentLineItem,
  defaultTaxpayerKey = 'SELF'
): { ok: true } | { ok: false; reason: CombinedRuleErrorReason } {
  const candidateTin = (candidate.taxpayerTin ?? defaultTaxpayerKey).trim() || defaultTaxpayerKey;
  const candidateHeadId = findEligibleAllTaxHead(candidate.headId)?.id ?? candidate.headId;
  const candidateCat = candidate.category ?? findEligibleAllTaxHead(candidate.headId)?.category ?? 'other_tax';
  for (const item of existingItems) {
    const itemTin = (item.taxpayerTin ?? defaultTaxpayerKey).trim() || defaultTaxpayerKey;
    const itemHeadId = findEligibleAllTaxHead(item.headId)?.id ?? item.headId;
    const itemCat = item.category ?? findEligibleAllTaxHead(item.headId)?.category ?? 'other_tax';
    if (itemTin === candidateTin && itemHeadId === candidateHeadId && item.assessmentYear === candidate.assessmentYear) {
      return { ok: false, reason: 'duplicate_line' };
    }
    if (itemTin !== candidateTin) continue;
    if (itemCat === 'tax_with_return' && candidateCat === 'tax_with_return' && item.assessmentYear !== candidate.assessmentYear) {
      return { ok: false, reason: 'return_single_ay_per_taxpayer' };
    }
    if ((itemCat === 'tax_with_return' && candidateCat !== 'tax_with_return') || (itemCat !== 'tax_with_return' && candidateCat === 'tax_with_return')) {
      return { ok: false, reason: 'return_cannot_mix_same_taxpayer' };
    }
  }
  return { ok: true };
}

export type AddItemResult =
  | { ok: true; item: PaymentLineItem }
  | { ok: false; reason: 'min' | 'invalid' | 'missing_head' | 'missing_taxpayer' | 'invalid_ay' | 'unconfirmed_ay' };

export function validateAndBuildTaxItem(input: {
  selectedHeadId: string; amountInput: string; assessmentYear: string; remarks: string; taxpayerTin?: string; taxpayerName?: string; ayConfirmed?: boolean;
}): AddItemResult {
  const cleanTin = (input.taxpayerTin ?? '').trim();
  if (!/^\d{12,13}$/.test(cleanTin)) return { ok: false, reason: 'missing_taxpayer' };
  if (!ALLOWED_ASSESSMENT_YEARS.has(input.assessmentYear)) return { ok: false, reason: 'invalid_ay' };
  if (input.assessmentYear !== CURRENT_ASSESSMENT_YEAR && input.ayConfirmed === false) {
    return { ok: false, reason: 'unconfirmed_ay' };
  }
  const head = findEligibleAllTaxHead(input.selectedHeadId);
  const amountCheck = validateCurrencyAmount(input.amountInput, { minAmount: 100, decimalScale: 2, required: true });
  if (!amountCheck.valid || amountCheck.numericValue === null) {
    return { ok: false, reason: amountCheck.reason === 'min' || amountCheck.reason === 'required' ? 'min' : 'invalid' };
  }
  if (!head) return { ok: false, reason: 'missing_head' };
  return {
    ok: true,
    item: {
      headId: head.id, headCode: head.code, headNameEn: head.nameEn, headNameBn: head.nameBn,
      assessmentYear: input.assessmentYear, amount: amountCheck.numericValue,
      taxpayerTin: cleanTin, taxpayerName: input.taxpayerName?.trim() || undefined,
      category: head.category, remarks: input.remarks,
    },
  };
}
