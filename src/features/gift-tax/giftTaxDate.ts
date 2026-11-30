import { getDhakaTodayYmd, isValidYmd } from '../../design-system/forms';
import type { Language } from '../../types/tax';

/**
 * Derives illustrative Bangladesh Assessment Year (AY) from a Gift Date (YYYY-MM-DD).
 * Fiscal year boundary is 30 June / 1 July:
 * - 2026-06-30 -> FY 2025-26 -> AY 2026-27
 * - 2026-07-01 -> FY 2026-27 -> AY 2027-28
 */
export function giftTaxAssessmentYear(giftDate?: string): string {
  const clean = giftDate?.trim() ?? '';
  const targetYmd = isValidYmd(clean) ? clean : getDhakaTodayYmd();
  const [yearPart, monthPart] = targetYmd.split('-');
  const year = Number(yearPart);
  const month = Number(monthPart);
  if (!Number.isInteger(year) || !Number.isInteger(month)) {
    return '2026-27';
  }
  const startYear = month >= 7 ? year + 1 : year;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

/**
 * Preserves an explicitly stored historical/immutable AY when supplied,
 * otherwise projects the sample AY directly from `giftDate`.
 */
export function resolveGiftAssessmentYear(
  explicitAy: string | undefined,
  giftDate?: string
): string {
  const cleanExplicit = explicitAy?.trim();
  if (cleanExplicit) return cleanExplicit;
  return giftTaxAssessmentYear(giftDate);
}

export function getGiftSampleAyLabel(giftDate: string | undefined, lang: Language): string {
  const ay = giftTaxAssessmentYear(giftDate);
  const isBn = lang === 'bn';
  if (!giftDate || !isValidYmd(giftDate.trim())) {
    return isBn ? `${ay} (বর্তমান অনুমান)` : `${ay} (Default projection)`;
  }
  return isBn ? `${ay} (তারিখ থেকে প্রাক্কলিত)` : `${ay} (Derived from gift date)`;
}
