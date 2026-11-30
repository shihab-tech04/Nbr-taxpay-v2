import { validateBangladeshPhone, validateCurrencyAmount } from '../../design-system/forms';
import type { PaymentLineItem, TaxHeadCategory, TaxHeadItem } from '../../types/tax';
import { findEligibleAllTaxHead } from '../../shared/allTaxCatalogue';
import {
  CURRENT_ASSESSMENT_YEAR,
  validateAndBuildTaxItem,
  validateCombinedLineAddition,
  type AllTaxDraftItem,
} from './allTaxLogic';
import { sumAmountsInMinorUnits } from './amountInWords';

export interface SelectedTaxpayerEntry {
  tin: string;
  name: string;
  source: 'self' | 'beneficiary' | 'one_time';
  beneficiaryId?: string;
}

export interface AllTaxHeadRow {
  rowId: string;
  taxpayerTin: string;
  taxpayerName: string;
  headId: string;
  headCode: string;
  headNameEn: string;
  headNameBn: string;
  category: TaxHeadCategory;
  assessmentYear: string;
  ayConfirmed: boolean;
  requiresAyConfirmation?: boolean;
  amountInput: string;
  remarks: string;
  preserveAmount?: boolean;
}

export interface HeadRowError {
  amountError?: string;
  ayError?: string;
}

export interface PayerContactErrors {
  phone?: string;
  email?: string;
  payerName?: string;
  nbrNoticeRef?: string;
  guestPayerTin?: string;
}

export interface TaxpayerGroupedSummary {
  tin: string;
  name: string;
  source: SelectedTaxpayerEntry['source'];
  items: AllTaxDraftItem[];
  subtotal: number;
}

let rowCounter = 0;

export function createHeadRow(params: {
  taxpayerTin: string;
  taxpayerName: string;
  head: TaxHeadItem;
  assessmentYear?: string;
  amountInput?: string;
  remarks?: string;
  ayConfirmed?: boolean;
  requiresAyConfirmation?: boolean;
  preserveAmount?: boolean;
}): AllTaxHeadRow {
  rowCounter += 1;
  const ay = params.assessmentYear ?? CURRENT_ASSESSMENT_YEAR;
  return {
    rowId: `row-${params.taxpayerTin}-${params.head.id}-${rowCounter}`,
    taxpayerTin: params.taxpayerTin,
    taxpayerName: params.taxpayerName,
    headId: params.head.id,
    headCode: params.head.code,
    headNameEn: params.head.nameEn,
    headNameBn: params.head.nameBn,
    category: params.head.category,
    assessmentYear: ay,
    ayConfirmed: params.ayConfirmed ?? ay === CURRENT_ASSESSMENT_YEAR,
    requiresAyConfirmation: params.requiresAyConfirmation,
    amountInput: params.amountInput ?? '',
    remarks: params.remarks ?? '',
    preserveAmount: params.preserveAmount,
  };
}

export function draftItemsToHeadRows(
  items: readonly AllTaxDraftItem[],
  taxpayers: readonly SelectedTaxpayerEntry[],
  options?: { preserveAmounts?: boolean }
): AllTaxHeadRow[] {
  const nameMap = new Map(taxpayers.map((tp) => [tp.tin, tp.name]));
  const rows: AllTaxHeadRow[] = [];
  for (const item of items) {
    const head = findEligibleAllTaxHead(item.headId);
    const tpTin = (item.taxpayerTin ?? taxpayers[0]?.tin ?? '').trim();
    if (!head || !tpTin) continue;
    rows.push(
      createHeadRow({
        taxpayerTin: tpTin,
        taxpayerName: item.taxpayerName?.trim() || nameMap.get(tpTin) || tpTin,
        head,
        assessmentYear: item.assessmentYear,
        amountInput: String(item.amount),
        remarks: item.remarks ?? '',
        ayConfirmed: !item.requiresAyConfirmation,
        requiresAyConfirmation: item.requiresAyConfirmation,
        preserveAmount: options?.preserveAmounts || undefined,
      })
    );
  }
  return rows;
}

export function parseRowValidatedAmount(row: Pick<AllTaxHeadRow, 'amountInput'>): number | null {
  const check = validateCurrencyAmount(row.amountInput, { minAmount: 100, decimalScale: 2, required: true });
  return check.valid && check.numericValue !== null ? check.numericValue : null;
}

export function extractValidItemsFromRows(rows: readonly AllTaxHeadRow[]): AllTaxDraftItem[] {
  const items: AllTaxDraftItem[] = [];
  for (const row of rows) {
    const built = validateAndBuildTaxItem({
      selectedHeadId: row.headId,
      amountInput: row.amountInput,
      assessmentYear: row.assessmentYear,
      remarks: row.remarks,
      taxpayerTin: row.taxpayerTin,
      taxpayerName: row.taxpayerName,
      ayConfirmed: row.ayConfirmed && !row.requiresAyConfirmation,
    });
    if (!built.ok) continue;
    const item: AllTaxDraftItem = {
      ...built.item,
      ...(row.requiresAyConfirmation ? { requiresAyConfirmation: true } : {}),
    };
    if (validateCombinedLineAddition(items, item, row.taxpayerTin).ok) items.push(item);
  }
  return items;
}

export function groupItemsByTaxpayer(
  items: readonly PaymentLineItem[],
  taxpayers: readonly SelectedTaxpayerEntry[]
): TaxpayerGroupedSummary[] {
  const map = new Map<string, TaxpayerGroupedSummary>();
  for (const tp of taxpayers) {
    map.set(tp.tin, { tin: tp.tin, name: tp.name, source: tp.source, items: [], subtotal: 0 });
  }
  for (const item of items) {
    const tin = (item.taxpayerTin ?? taxpayers[0]?.tin ?? 'WALKIN').trim();
    const existing = map.get(tin) ?? {
      tin,
      name: item.taxpayerName?.trim() || tin,
      source: 'one_time' as const,
      items: [],
      subtotal: 0,
    };
    existing.items.push(item);
    existing.subtotal = sumAmountsInMinorUnits([existing.subtotal, item.amount]);
    map.set(tin, existing);
  }
  return [...map.values()].filter((g) => g.items.length > 0);
}

export function validatePayerContactFields(params: {
  phone: string;
  email: string;
  isBn: boolean;
}): PayerContactErrors {
  const errors: PayerContactErrors = {};
  const cleanPhone = params.phone.trim();
  const cleanEmail = params.email.trim();
  if (cleanPhone && !validateBangladeshPhone(cleanPhone)) {
    errors.phone = params.isBn
      ? 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX বা +88017XXXXXXXX)।'
      : 'Enter a valid Bangladesh mobile number (e.g., 017XXXXXXXX or +88017XXXXXXXX).';
  }
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    errors.email = params.isBn ? 'সঠিক ইমেইল ঠিকানা লিখুন।' : 'Enter a valid email address.';
  }
  return errors;
}
