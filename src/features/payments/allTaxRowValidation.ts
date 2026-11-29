import {
  CURRENT_ASSESSMENT_YEAR,
  normalizeChallanRemarks,
  validateAndBuildTaxItem,
  validateCombinedLineAddition,
  type AllTaxDraftItem,
} from './allTaxLogic';
import type { AllTaxHeadRow, HeadRowError } from './allTaxRowLogic';

export function validateHeadRowsForProceed(
  rows: readonly AllTaxHeadRow[],
  isBn: boolean
): {
  valid: boolean;
  items: AllTaxDraftItem[];
  rowErrors: Record<string, HeadRowError>;
  bannerError: string;
} {
  if (rows.length === 0) {
    return {
      valid: false,
      items: [],
      rowErrors: {},
      bannerError: isBn ? 'অনুগ্রহ করে অন্তত একটি কর খাত নির্বাচন করুন।' : 'Select at least one tax head checkbox before continuing.',
    };
  }
  const rowErrors: Record<string, HeadRowError> = {};
  const builtItems: AllTaxDraftItem[] = [];
  let bannerError = '';

  for (const row of rows) {
    const res = validateAndBuildTaxItem({
      selectedHeadId: row.headId,
      amountInput: row.amountInput,
      assessmentYear: row.assessmentYear,
      remarks: row.remarks,
      taxpayerTin: row.taxpayerTin,
      taxpayerName: row.taxpayerName,
      ayConfirmed: row.ayConfirmed && !row.requiresAyConfirmation,
    });
    if (!res.ok) {
      if (res.reason === 'unconfirmed_ay') {
        rowErrors[row.rowId] = {
          ayError: isBn
            ? `কর বর্ষ ${row.assessmentYear} নিশ্চিত করুন।`
            : `Confirm non-current Assessment Year ${row.assessmentYear}.`,
        };
        if (!bannerError && row.requiresAyConfirmation) {
          bannerError = isBn
            ? `বর্তমান কর বর্ষ (${CURRENT_ASSESSMENT_YEAR}) ব্যতীত ক্লোন করা খাতসমূহ চালিয়ে যেতে "কর বর্ষ নিশ্চিত করুন" নির্বাচন করুন।`
            : `Please explicitly confirm cloned non-current Assessment Year line(s) (configured current AY is ${CURRENT_ASSESSMENT_YEAR}) before continuing.`;
        }
      } else if (res.reason === 'min' || res.reason === 'invalid') {
        rowErrors[row.rowId] = {
          amountError:
            res.reason === 'min'
              ? isBn
                ? 'ন্যূনতম ১০০ টাকা (সর্বোচ্চ ২ দশমিক) লিখুন।'
                : 'Enter a valid amount of at least ৳100 (max 2 decimal places).'
              : isBn
                ? 'সঠিক ধনাত্মক পরিমাণ লিখুন (সর্বোচ্চ ২ দশমিক)।'
                : 'Please enter a valid positive amount (max 2 decimal places).',
        };
      }
      continue;
    }

    const rule = validateCombinedLineAddition(builtItems, res.item, row.taxpayerTin);
    if (!rule.ok) {
      bannerError =
        rule.reason === 'duplicate_line'
          ? isBn
            ? 'একই করদাতা, কর খাত ও কর বর্ষ একাধিকবার যুক্ত করা যাবে না।'
            : 'Duplicate taxpayer, tax head, and Assessment Year detected.'
          : rule.reason === 'return_single_ay_per_taxpayer'
            ? isBn
              ? 'একই করদাতার রিটার্নসহ করের জন্য কেবল ১টি কর বর্ষ অনুমোদিত।'
              : 'Tax with Return permits only one Assessment Year per taxpayer.'
            : isBn
              ? 'একই করদাতার জন্য রিটার্নসহ কর ও অন্যান্য খাত একসাথে যোগ করা যাবে না।'
              : 'Cannot mix Tax with Return and non-Return heads for the same taxpayer.';
      rowErrors[row.rowId] = { amountError: bannerError };
      continue;
    }
    builtItems.push({ ...res.item, remarks: normalizeChallanRemarks(row.remarks) });
  }

  const valid = Object.keys(rowErrors).length === 0 && builtItems.length === rows.length && !bannerError;
  if (!valid && !bannerError) {
    bannerError = isBn
      ? 'অগ্রসর হওয়ার আগে নির্বাচিত সকল খাতের পরিমাণ ও কর বর্ষ যাচাই করুন।'
      : 'Complete valid amounts (min ৳100) and confirm Assessment Years for all checked heads.';
  }
  return { valid, items: builtItems, rowErrors, bannerError };
}
