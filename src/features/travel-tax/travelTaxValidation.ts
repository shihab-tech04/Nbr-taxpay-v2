import { getDhakaTodayYmd } from '../../design-system/dates/dateUtils';
import { sanitizePassport } from '../../design-system/forms';
import { normalizeBdMobile } from '../../shared/accountSession';
import {
  calculateTravelBreakdown,
  maxPassportLength,
  validateBdPassportFormat,
  validateForeignPassportFormat,
  validateTravelDetails,
} from './travelTaxLogic';
import { getTravelTaxMsg, type TravelLang } from './travelTaxMessages';
import {
  FOREIGN_NATIONALITIES,
  type ConfirmedPassenger,
  type TravelDetailsInput,
} from './travelTaxTypes';

export function areAllPassengersConfirmed(
  passengers: readonly ConfirmedPassenger[],
  confirmations: Readonly<Record<string, boolean>>
): boolean {
  return passengers.length > 0 && passengers.every((p) => Boolean(confirmations[p.id]));
}

export function validateReceiptMobile(
  rawMobile: string,
  totalAmount: number,
  lang: TravelLang = 'en'
): { valid: boolean; normalized: string; error?: string } {
  const trimmed = rawMobile.trim();
  if (totalAmount === 0 && !trimmed) return { valid: true, normalized: '' };
  const normalized = normalizeBdMobile(trimmed);
  if (!normalized || !/^01\d{9}$/.test(normalized)) {
    return { valid: false, normalized: '', error: getTravelTaxMsg(lang).mobileInvalid };
  }
  return { valid: true, normalized };
}

const EMPTY_BREAKDOWN = { items: [], totalAmount: 0, valid: false };

export function validateTravelSubmission(params: {
  passengers: readonly ConfirmedPassenger[];
  details: TravelDetailsInput;
  receiptMobile: string;
  passengerConfirmations?: Readonly<Record<string, boolean>>;
  todayYmd?: string;
  lang?: TravelLang;
}): {
  ok: boolean;
  error?: string;
  normalizedMobile: string;
  breakdown: ReturnType<typeof calculateTravelBreakdown>;
} {
  const today = params.todayYmd ?? getDhakaTodayYmd();
  const lang = params.lang ?? 'en';
  const msg = getTravelTaxMsg(lang);
  if (params.passengers.length === 0) {
    return { ok: false, error: msg.noConfirmedPassengers, normalizedMobile: '', breakdown: EMPTY_BREAKDOWN };
  }
  if (params.passengerConfirmations && !areAllPassengersConfirmed(params.passengers, params.passengerConfirmations)) {
    return { ok: false, error: msg.individualConfirmRequired, normalizedMobile: '', breakdown: EMPTY_BREAKDOWN };
  }
  const seen = new Set<string>();
  for (const p of params.passengers) {
    const clean = sanitizePassport(p.passportNumber, maxPassportLength(p.passportType));
    const validFmt = p.passportType === 'BD'
      ? validateBdPassportFormat(clean)
      : validateForeignPassportFormat(clean);
    if (
      p.needsRevalidation ||
      !validFmt ||
      seen.has(clean) ||
      (p.passportType === 'Foreign' && (!p.nationality || !FOREIGN_NATIONALITIES.includes(p.nationality)))
    ) {
      return { ok: false, error: msg.revalidateBeforeContinue, normalizedMobile: '', breakdown: EMPTY_BREAKDOWN };
    }
    seen.add(clean);
  }
  const detailErrs = validateTravelDetails(params.details, params.passengers, today, lang);
  if (Object.keys(detailErrs).length > 0) {
    return { ok: false, error: Object.values(detailErrs)[0] ?? msg.preSubmitFailed, normalizedMobile: '', breakdown: EMPTY_BREAKDOWN };
  }
  const breakdown = calculateTravelBreakdown(params.passengers, params.details.travelDate);
  if (!breakdown.valid || breakdown.items.reduce((s, i) => s + i.amount, 0) !== breakdown.totalAmount) {
    return { ok: false, error: msg.preSubmitFailed, normalizedMobile: '', breakdown };
  }
  const mob = validateReceiptMobile(params.receiptMobile, breakdown.totalAmount, lang);
  if (!mob.valid) return { ok: false, error: mob.error, normalizedMobile: '', breakdown };
  return { ok: true, normalizedMobile: mob.normalized, breakdown };
}
