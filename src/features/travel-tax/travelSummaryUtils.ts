import { getDhakaTodayYmd, isValidYmd } from '../../design-system/dates/dateUtils';
import { sanitizePassport } from '../../design-system/forms';
import { amountInTakaWords } from '../../components/payments/amountInWords';
import {
  calcAgeOnDate,
  calculatePassengerTaxForAge,
  isPortValidForMode,
  maxPassportLength,
  validateBdPassportFormat,
  validateForeignPassportFormat,
} from './travelTaxLogic';
import type { TravelLang } from './travelTaxMessages';
import type { ConfirmedPassenger, TravelDetailsInput } from './travelTaxTypes';

export type TravelRateBandKey = 'full' | 'half' | 'exempt' | 'pending';

export interface TravelBreakdownDisplayItem {
  id: string;
  passengerName: string;
  passportMasked: string;
  ageOnTravelDate: number | null;
  band: TravelRateBandKey;
  amount: number | null;
}

export interface TravelSummaryBreakdownData {
  allCalculated: boolean;
  isProvisional: boolean;
  hasAnyCalculation: boolean;
  readyForReview: boolean;
  totalAmount: number;
  disclosureTotalText: string;
  totalInWords: string;
  bandCounts: { full: number; half: number; exempt: number; pending: number };
  items: TravelBreakdownDisplayItem[];
}

export function buildTravelSummaryBreakdown(
  passengers: readonly ConfirmedPassenger[],
  details: TravelDetailsInput,
  lang: TravelLang,
  completedTotal?: number,
  todayYmd: string = getDhakaTodayYmd()
): TravelSummaryBreakdownData {
  const isBn = lang === 'bn';
  const todayDhaka = isValidYmd(todayYmd) ? todayYmd : getDhakaTodayYmd();
  const hasValidDate = isValidYmd(details.travelDate);
  const allDetailsReady =
    isPortValidForMode(details.departurePort, details.travelMode) &&
    Boolean(details.destination.trim()) &&
    hasValidDate &&
    details.travelDate >= todayDhaka;

  const bandCounts = { full: 0, half: 0, exempt: 0, pending: 0 };
  let validSum = 0;
  let validCount = 0;

  const items: TravelBreakdownDisplayItem[] = passengers.map((p) => {
    const cleanNum = sanitizePassport(p.passportNumber, maxPassportLength(p.passportType));
    const validFmt =
      !p.needsRevalidation &&
      (p.passportType === 'BD' ? validateBdPassportFormat(cleanNum) : validateForeignPassportFormat(cleanNum));
    const age = hasValidDate && validFmt ? calcAgeOnDate(p.dob, details.travelDate) : null;

    if (age === null) {
      bandCounts.pending += 1;
      return { id: p.id, passengerName: p.passengerName, passportMasked: p.passportMasked, ageOnTravelDate: null, band: 'pending', amount: null };
    }

    const amount = calculatePassengerTaxForAge(age);
    const band: TravelRateBandKey = age <= 5 ? 'exempt' : age <= 12 ? 'half' : 'full';
    bandCounts[band] += 1;
    validSum += amount;
    validCount += 1;
    return { id: p.id, passengerName: p.passengerName, passportMasked: p.passportMasked, ageOnTravelDate: age, band, amount };
  });

  const allCalculated = passengers.length > 0 && validCount === passengers.length && allDetailsReady;
  const isProvisional = !allCalculated && hasValidDate && validCount > 0;
  const hasAnyCalculation = allCalculated || isProvisional;
  const effectiveTotal = completedTotal ?? (hasAnyCalculation ? validSum : 0);

  const disclosureTotalText = allCalculated
    ? `৳ ${effectiveTotal.toLocaleString()}`
    : isProvisional
      ? (isBn ? `৳ ${effectiveTotal.toLocaleString()} (সাময়িক)` : `৳ ${effectiveTotal.toLocaleString()} (Provisional)`)
      : '—';

  const totalInWords = allCalculated
    ? effectiveTotal > 0
      ? (amountInTakaWords(effectiveTotal, lang) ?? '—')
      : (isBn ? 'শূন্য টাকা (করমুক্ত)' : 'Zero Taka only (Exempt)')
    : '—';

  return {
    allCalculated,
    isProvisional,
    hasAnyCalculation,
    readyForReview: allCalculated,
    totalAmount: effectiveTotal,
    disclosureTotalText,
    totalInWords,
    bandCounts,
    items,
  };
}
