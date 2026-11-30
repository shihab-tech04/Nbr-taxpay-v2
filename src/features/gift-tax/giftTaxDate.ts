import { isValidYmd } from '../../design-system/forms';
import type { Language } from '../../types/tax';

/**
 * Derives illustrative Bangladesh Assessment Year (AY) from a Gift Date (YYYY-MM-DD).
 * Fiscal year boundary is 30 June / 1 July:
 * - 2026-06-30 -> FY 2025-26 -> AY 2026-27
 * - 2026-07-01 -> FY 2026-27 -> AY 2027-28
 */
export function giftTaxAssessmentYear(giftDate?: string): string | null {
  const clean = giftDate?.trim() ?? '';
  if (!isValidYmd(clean)) return null;
  const [yearPart, monthPart] = clean.split('-');
  const year = Number(yearPart);
  const month = Number(monthPart);
  if (!Number.isInteger(year) || !Number.isInteger(month)) return null;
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
): string | null {
  const cleanExplicit = explicitAy?.trim();
  if (cleanExplicit) return cleanExplicit;
  return giftTaxAssessmentYear(giftDate);
}

export function getGiftSampleAyLabel(giftDate: string | undefined, lang: Language, explicitAy?: string): string {
  const ay = resolveGiftAssessmentYear(explicitAy, giftDate);
  const isBn = lang === 'bn';
  if (!ay) {
    return isBn ? 'উপলব্ধ নয় (দানের তারিখ দিন)' : 'Unavailable (select gift date)';
  }
  return isBn ? `${ay} (তারিখ থেকে প্রাক্কলিত)` : `${ay} (Derived from gift date)`;
}
