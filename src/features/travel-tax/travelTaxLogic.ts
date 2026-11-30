import { getDhakaTodayYmd, isValidYmd, validateYmdDate } from '../../design-system/dates/dateUtils';
import { sanitizePassport, validatePassport } from '../../design-system/forms';
import { getTravelTaxMsg, type TravelLang } from './travelTaxMessages';
import { getPortsForMode, isPortValidForMode, resolvePortForModeSwitch } from './travelTaxPorts';
import {
  BD_SAMPLE_PASSPORTS, FOREIGN_NATIONALITIES, type ConfirmedPassenger, type DraftPassengerInput,
  type SamplePassportEntry, type TravelDetailsErrors, type TravelDetailsInput, type TravelPassengerErrors,
} from './travelTaxTypes';

const ILLUSTRATIVE_ADULT_RATE = 1000;
const MAX_TRAVEL_PASSENGER_AGE = 129;
export { getPortsForMode, isPortValidForMode, resolvePortForModeSwitch };
export function maxPassportLength(type: 'BD' | 'Foreign'): number {
  return type === 'Foreign' ? 20 : 12;
}

export function isMaskedPassportValue(rawPassport: string): boolean {
  return /[•*]/.test(rawPassport);
}

export function validateBdPassportFormat(rawPassport: string): boolean {
  if (isMaskedPassportValue(rawPassport)) return false;
  const clean = sanitizePassport(rawPassport, 12);
  return /^[A-Z]{1,2}\d{7}$/.test(clean) || /^TEST\d{6}$/.test(clean);
}

export function validateForeignPassportFormat(rawPassport: string): boolean {
  if (isMaskedPassportValue(rawPassport)) return false;
  const clean = rawPassport.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return validatePassport(clean, 20) && /\d/.test(clean);
}

export function lookupBdPassport(rawPassport: string): SamplePassportEntry | null {
  if (isMaskedPassportValue(rawPassport)) return null;
  const clean = sanitizePassport(rawPassport, 12);
  if (!clean) return null;
  return BD_SAMPLE_PASSPORTS.find((entry) => entry.passportNumber === clean) ?? null;
}

export function getBdPassportSuggestions(query: string): readonly SamplePassportEntry[] {
  const clean = sanitizePassport(query, 12);
  if (!clean) return BD_SAMPLE_PASSPORTS;
  return BD_SAMPLE_PASSPORTS.filter(
    (entry) => entry.passportNumber.includes(clean) || entry.passengerName.toUpperCase().includes(clean)
  );
}

export function maskPassport(rawPassport: string): string {
  const clean = sanitizePassport(rawPassport, 20);
  if (!clean || clean.length <= 4) return '••••';
  return `••••${clean.slice(-4)}`;
}

export function calcAgeOnDate(dobYmd: string, travelYmd: string): number | null {
  if (!isValidYmd(dobYmd) || !isValidYmd(travelYmd) || dobYmd > travelYmd) return null;
  const [by, bm, bd] = dobYmd.split('-').map(Number);
  const [ty, tm, td] = travelYmd.split('-').map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age >= 0 && age <= MAX_TRAVEL_PASSENGER_AGE ? age : null;
}

export function calculatePassengerTaxForAge(age: number): number {
  if (age <= 5) return 0;
  if (age <= 12) return Math.round(ILLUSTRATIVE_ADULT_RATE * 0.5);
  return ILLUSTRATIVE_ADULT_RATE;
}

export function calculateTravelBreakdown(
  passengers: readonly ConfirmedPassenger[],
  travelDate: string
): { items: Array<ConfirmedPassenger & { ageOnTravelDate: number; amount: number }>; totalAmount: number; valid: boolean } {
  if (passengers.length === 0 || !isValidYmd(travelDate)) {
    return { items: [], totalAmount: 0, valid: false };
  }
  const items: Array<ConfirmedPassenger & { ageOnTravelDate: number; amount: number }> = [];
  for (const p of passengers) {
    const cleanNum = sanitizePassport(p.passportNumber, maxPassportLength(p.passportType));
    const age = calcAgeOnDate(p.dob, travelDate);
    const validFmt = p.passportType === 'BD' ? validateBdPassportFormat(cleanNum) : validateForeignPassportFormat(cleanNum);
    if (age === null || p.needsRevalidation || !validFmt) {
      return { items: [], totalAmount: 0, valid: false };
    }
    items.push({ ...p, ageOnTravelDate: age, amount: calculatePassengerTaxForAge(age) });
  }
  return { items, totalAmount: items.reduce((sum, item) => sum + item.amount, 0), valid: true };
}

export function validatePassengerDraft(
  draft: DraftPassengerInput,
  confirmedPassengers: readonly ConfirmedPassenger[],
  editingId: string | null,
  todayYmd: string = getDhakaTodayYmd(),
  lang: TravelLang = 'en'
): TravelPassengerErrors {
  const msg = getTravelTaxMsg(lang);
  const errors: TravelPassengerErrors = {};
  if (draft.medicalAssessment) { errors.medical = msg.medicalBlock; return errors; }
  if (isMaskedPassportValue(draft.passportNumber)) { errors.passport = msg.maskedPassportRejected; return errors; }

  const maxLen = maxPassportLength(draft.passportType);
  const rawAlnum = draft.passportNumber.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cleanPassport = sanitizePassport(draft.passportNumber, maxLen);
  const validFormat = draft.passportType === 'BD'
    ? validateBdPassportFormat(rawAlnum)
    : validateForeignPassportFormat(rawAlnum);
  if (!validFormat) {
    errors.passport = draft.passportType === 'BD' ? msg.invalidBdPassport : msg.invalidForeignPassport;
  } else if (confirmedPassengers.some((p) => p.id !== editingId && sanitizePassport(p.passportNumber, maxPassportLength(p.passportType)) === cleanPassport)) {
    errors.passport = msg.duplicatePassport;
  }

  if (draft.passportType === 'BD') {
    const sample = lookupBdPassport(cleanPassport);
    if (validFormat && (!draft.bdChecked || !sample)) {
      errors.lookupUnavailable = Boolean(cleanPassport) && !sample;
      if (!errors.passport) errors.passport = sample ? msg.checkPassportRequired : msg.lookupUnavailable;
    } else if (sample && calcAgeOnDate(sample.dob, todayYmd) === null) {
      errors.dob = msg.dobAgeLimit;
    }
  } else {
    if (!draft.passengerName.trim()) errors.passengerName = msg.foreignNameRequired;
    const dobCheck = validateYmdDate(draft.dob, { required: true, maxDate: todayYmd });
    if (!dobCheck.valid) errors.dob = dobCheck.reason === 'required' ? msg.dobRequired : msg.dobInvalid;
    else if (calcAgeOnDate(draft.dob, todayYmd) === null) errors.dob = msg.dobAgeLimit;
    const cleanNat = draft.nationality.trim();
    if (!cleanNat || !FOREIGN_NATIONALITIES.includes(cleanNat)) errors.nationality = msg.nationalityRequired;
  }
  return errors;
}

export function validateTravelDetails(
  details: TravelDetailsInput,
  passengers: readonly ConfirmedPassenger[],
  todayYmd: string = getDhakaTodayYmd(),
  lang: TravelLang = 'en'
): TravelDetailsErrors {
  const msg = getTravelTaxMsg(lang);
  const errors: TravelDetailsErrors = {};
  if (!isPortValidForMode(details.departurePort, details.travelMode)) {
    errors.departurePort = details.travelMode === 'Land' ? msg.landPortRequired : msg.waterPortRequired;
  }
  if (!details.destination.trim()) errors.destination = msg.destinationRequired;
  const dateCheck = validateYmdDate(details.travelDate, { required: true, minDate: todayYmd });
  if (!dateCheck.valid) {
    errors.travelDate = dateCheck.reason === 'required' ? msg.travelDateRequired : msg.travelDatePast;
  } else if (passengers.some((p) => !isValidYmd(p.dob) || p.dob > details.travelDate)) {
    errors.travelDate = msg.travelDateBeforeDob;
  } else if (passengers.some((p) => calcAgeOnDate(p.dob, details.travelDate) === null)) {
    errors.travelDate = msg.travelDateAgeLimit;
  }
  return errors;
}
