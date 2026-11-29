import type { TaxHeadItem } from '../../types/tax';
import { fitsCombinedAllocationCapacity, MAX_COMBINED_ALLOCATIONS } from './allTaxLogic';
import { createHeadRow, type AllTaxHeadRow, type SelectedTaxpayerEntry } from './allTaxRowLogic';

export const SUGGESTED_TAX_AMOUNTS = [500, 1000, 2500, 5000, 10000] as const;

export interface BatchSelectionResult {
  nextRows: AllTaxHeadRow[];
  addedCount: number;
  bannerMessage: string;
}

export function applyBatchHeadSelection(params: {
  headRows: readonly AllTaxHeadRow[];
  taxpayer: SelectedTaxpayerEntry | undefined;
  candidateHeads: readonly TaxHeadItem[];
  isBn: boolean;
}): BatchSelectionResult {
  const { headRows, taxpayer, candidateHeads, isBn } = params;
  if (!taxpayer) return { nextRows: [...headRows], addedCount: 0, bannerMessage: '' };

  const activeRows = headRows.filter((r) => r.taxpayerTin === taxpayer.tin);
  const existingHeadIds = new Set(activeRows.map((r) => r.headId));
  const hasReturn = activeRows.some((r) => r.category === 'tax_with_return');
  const hasNonReturn = activeRows.some((r) => r.category !== 'tax_with_return');
  const eligible = candidateHeads.filter((h) => !h.blocked);

  if (hasReturn) {
    return {
      nextRows: [...headRows],
      addedCount: 0,
      bannerMessage: isBn
        ? 'এই করদাতার জন্য রিটার্নসহ কর ইতিমধ্যে নির্বাচিত; এর সাথে অন্যান্য খাত বা দ্বিতীয় রিটার্ন যোগ করা যায় না।'
        : 'Tax with Return is already selected for this taxpayer and cannot be combined with other heads.',
    };
  }

  let skippedReturn = false;
  let pool = eligible;
  if (hasNonReturn) {
    const nonReturn = eligible.filter((h) => h.category !== 'tax_with_return');
    if (nonReturn.length < eligible.length) skippedReturn = true;
    pool = nonReturn;
  } else if (eligible.some((h) => h.category === 'tax_with_return') && eligible.some((h) => h.category !== 'tax_with_return')) {
    skippedReturn = true;
    pool = eligible.filter((h) => h.category !== 'tax_with_return');
  }

  const returnOnlyPool = !hasNonReturn && pool.length > 0 && pool.every((h) => h.category === 'tax_with_return');
  const toProcess = returnOnlyPool ? pool.slice(0, 1) : pool;
  const toAdd = toProcess.filter((h) => !existingHeadIds.has(h.id));

  if (toAdd.length === 0) {
    if (skippedReturn && eligible.length > 0 && pool.length === 0) {
      return {
        nextRows: [...headRows],
        addedCount: 0,
        bannerMessage: isBn
          ? 'একই করদাতার জন্য রিটার্নসহ কর ও অন্যান্য খাত একসাথে যোগ করা যাবে না।'
          : 'Cannot mix Tax with Return and non-Return heads for the same taxpayer.',
      };
    }
    return { nextRows: [...headRows], addedCount: 0, bannerMessage: '' };
  }

  const remainingCapacity = Math.max(0, MAX_COMBINED_ALLOCATIONS - headRows.length);
  if (remainingCapacity === 0 || !fitsCombinedAllocationCapacity(headRows.length + 1)) {
    return {
      nextRows: [...headRows],
      addedCount: 0,
      bannerMessage: isBn
        ? `এই পেমেন্টে সর্বোচ্চ ${MAX_COMBINED_ALLOCATIONS}টি বণ্টন পূর্ণ হয়েছে। নতুন খাত যোগ করতে কিছু নির্বাচন সরান।`
        : `Allocation limit of ${MAX_COMBINED_ALLOCATIONS} lines reached. Clear or remove existing selections first.`,
    };
  }

  const capped = toAdd.slice(0, remainingCapacity);
  const appended = capped.map((head) =>
    createHeadRow({ taxpayerTin: taxpayer.tin, taxpayerName: taxpayer.name, head })
  );

  let bannerMessage = '';
  if (capped.length < toAdd.length) {
    bannerMessage = isBn
      ? `সর্বোচ্চ ${MAX_COMBINED_ALLOCATIONS}টি সীমার কারণে ${capped.length}টি খাত যোগ করা হয়েছে (${toAdd.length - capped.length}টি বাকি)।`
      : `Added ${capped.length} head(s); stopped at the ${MAX_COMBINED_ALLOCATIONS} allocation limit.`;
  } else if (skippedReturn) {
    bannerMessage = isBn
      ? 'রিটার্নসহ কর [৭৪] বাদ দিয়ে অন্যান্য সকল যোগ্য খাত নির্বাচন করা হয়েছে (রিটার্ন খাত একা নির্বাচনযোগ্য)।'
      : 'Selected all eligible non-Return heads (Tax with Return [74] cannot mix on the same taxpayer).';
  }

  return { nextRows: [...headRows, ...appended], addedCount: appended.length, bannerMessage };
}

export function clearTaxpayerHeadSelections(
  headRows: readonly AllTaxHeadRow[],
  taxpayerTin: string
): { nextRows: AllTaxHeadRow[]; removedIds: Set<string> } {
  const removedIds = new Set<string>();
  const nextRows: AllTaxHeadRow[] = [];
  for (const row of headRows) {
    if (row.taxpayerTin === taxpayerTin) removedIds.add(row.rowId);
    else nextRows.push(row);
  }
  return { nextRows, removedIds };
}
