import {
  MAX_PAYMENT_REMARKS_CHARS,
  getUnicodeCharCount,
  validateGiftDate,
  validatePaymentRemarks,
  validateTin,
  type AppAutocompleteOption,
} from '../../design-system/forms';
import { countTrimmedUnicodeChars, MAX_BENEFICIARY_LABEL_CHARS } from '../../shared/beneficiaryUtils';
import { DIRECTORY_SUGGESTED_TINS, lookupTaxpayerDirectoryRecord } from '../../shared/taxpayerDirectory';
import type { Beneficiary, Language } from '../../types/tax';
import type {
  GiftFormErrors, GiftPartyRecord, GiftRelationship, GiftTaxBracketLine, GiftTaxCalculation, RemovedPartyUndoState,
} from './giftTaxTypes';
import { APPROVED_GIFT_RELATIONSHIPS } from './giftTaxTypes';

export const GIFT_EXEMPT_ALLOWANCE = 20000;
const GIFT_MAX_DESCRIPTION_CHARS = 500;
export const GIFT_MAX_REMARKS_UNITS = MAX_PAYMENT_REMARKS_CHARS;
export { getUnicodeCharCount };
export const GIFT_SUGGESTED_TINS: readonly string[] = DIRECTORY_SUGGESTED_TINS;

const BRACKET_SCHEDULE = [
  { id: 'b1', cap: 500000, ratePct: 5, labelEn: 'First ৳500,000 @ 5%', labelBn: 'প্রথম ৫,০০,০০০ টাকা @ ৫%' },
  { id: 'b2', cap: 1000000, ratePct: 10, labelEn: 'Next ৳1,000,000 @ 10%', labelBn: 'পরবর্তী ১০,০০,০০০ টাকা @ ১০%' },
  { id: 'b3', cap: 2000000, ratePct: 15, labelEn: 'Next ৳2,000,000 @ 15%', labelBn: 'পরবর্তী ২০,০০,০০০ টাকা @ ১৫%' },
  { id: 'b4', cap: Number.POSITIVE_INFINITY, ratePct: 20, labelEn: 'Remainder @ 20%', labelBn: 'অবশিষ্ট অংশ @ ২০%' },
] as const;

const MAX_SAFE_MINOR_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

export function parseGiftAmountMinor(input: string): bigint | null {
  const cleaned = input.replace(/,/g, '').trim();
  if (!cleaned || !/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const [wholeStr, fracStr = ''] = cleaned.split('.');
  const minor = BigInt(wholeStr) * 100n + BigInt(fracStr.padEnd(2, '0'));
  if (minor <= 0n || minor > MAX_SAFE_MINOR_BIGINT) return null;
  return minor;
}

export function parseGiftAmount(input: string): number | null {
  const minor = parseGiftAmountMinor(input);
  return minor === null ? null : Number(minor) / 100;
}

export function formatGiftTaka(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded)
    ? rounded.toLocaleString()
    : rounded.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function lookupGiftTaxpayer(rawTin: string, beneficiaries: readonly Beneficiary[] = []): GiftPartyRecord | null {
  return lookupTaxpayerDirectoryRecord(rawTin, beneficiaries);
}

export function isGiftRelationshipValid(relationship: GiftRelationship | '', relationshipTag: string): boolean {
  if (!relationship || !APPROVED_GIFT_RELATIONSHIPS.includes(relationship)) return false;
  if (relationship === 'Others') {
    const len = countTrimmedUnicodeChars(relationshipTag);
    return len >= 1 && len <= MAX_BENEFICIARY_LABEL_CHARS;
  }
  return true;
}

export function canUndoGiftPartyRemoval(
  undoParty: RemovedPartyUndoState | null,
  donor: GiftPartyRecord | null,
  donee: GiftPartyRecord | null
): { ok: true } | { ok: false; reason: 'empty' | 'duplicate_tin' } {
  if (!undoParty) return { ok: false, reason: 'empty' };
  if (undoParty.role === 'donor' && donee && donee.tin === undoParty.party.tin) return { ok: false, reason: 'duplicate_tin' };
  if (undoParty.role === 'donee' && donor && donor.tin === undoParty.party.tin) return { ok: false, reason: 'duplicate_tin' };
  return { ok: true };
}

export function calculateGiftTaxAmount(
  giftAmountInput: string,
  options?: { exemptionApplied?: boolean }
): GiftTaxCalculation {
  const giftMinor = parseGiftAmountMinor(giftAmountInput) ?? 0n;
  const giftAmount = Number(giftMinor) / 100;
  const exemptMinor = BigInt(GIFT_EXEMPT_ALLOWANCE) * 100n;
  const allowanceMinor = giftMinor > 0n ? (giftMinor < exemptMinor ? giftMinor : exemptMinor) : 0n;
  const exemptionApplied = Boolean(options?.exemptionApplied && giftMinor > 0n);
  const actualExemptedMinor = exemptionApplied ? giftMinor : allowanceMinor;
  const taxableMinor = exemptionApplied ? 0n : giftMinor > exemptMinor ? giftMinor - exemptMinor : 0n;
  let remainingMinor = taxableMinor;
  const brackets: GiftTaxBracketLine[] = [];
  let totalMinor = 0n;

  for (const tier of BRACKET_SCHEDULE) {
    if (remainingMinor <= 0n) break;
    const capMinor = Number.isFinite(tier.cap) ? BigInt(tier.cap) * 100n : null;
    const sliceMinor = capMinor !== null && remainingMinor > capMinor ? capMinor : remainingMinor;
    const taxMinor = (sliceMinor * BigInt(tier.ratePct) + 50n) / 100n;
    brackets.push({
      id: tier.id, labelEn: tier.labelEn, labelBn: tier.labelBn, rate: tier.ratePct / 100,
      taxableSlice: Number(sliceMinor) / 100, taxAmount: Number(taxMinor) / 100,
    });
    totalMinor += taxMinor;
    remainingMinor -= sliceMinor;
  }

  return {
    giftAmount,
    allowance: Number(allowanceMinor) / 100,
    allowanceLimit: GIFT_EXEMPT_ALLOWANCE,
    actualExemptedAmount: Number(actualExemptedMinor) / 100,
    exemptionApplied,
    taxableAmount: Number(taxableMinor) / 100,
    appliedRates: brackets.map((b) => Math.round(b.rate * 100)),
    calculatedTax: Number(totalMinor) / 100,
    brackets,
  };
}

export function getRelationshipLabel(rel: GiftRelationship, lang: Language): string {
  const bnMap: Record<GiftRelationship, string> = {
    Clients: 'ক্লায়েন্ট', Father: 'পিতা', Mother: 'মাতা', Siblings: 'ভাই/বোন', Son: 'পুত্র',
    Daughter: 'কন্যা', Spouse: 'স্বামী/স্ত্রী', Friends: 'বন্ধু', Others: 'অন্যান্য',
  };
  return lang === 'bn' ? bnMap[rel] : rel;
}

export function getGroupedGiftRelationshipOptions(lang: Language): AppAutocompleteOption[] {
  const bn = lang === 'bn';
  const groupClients = bn ? 'ক্লায়েন্ট' : 'CLIENTS';
  const groupFamily = bn ? 'বন্ধু ও পরিবারের সদস্য' : 'FRIENDS & FAMILY MEMBERS';
  const groupOthers = bn ? 'অন্যান্য' : 'OTHERS';
  const family: GiftRelationship[] = ['Father', 'Mother', 'Siblings', 'Son', 'Daughter', 'Spouse', 'Friends'];
  return [
    { value: 'Clients', label: getRelationshipLabel('Clients', lang), group: groupClients },
    ...family.map((rel) => ({ value: rel, label: getRelationshipLabel(rel, lang), group: groupFamily })),
    { value: 'Others', label: bn ? 'অন্যান্য — লিখুন' : 'Others — specify', group: groupOthers },
  ];
}

export function validateGiftPartiesStep(
  input: { donor: GiftPartyRecord | null; donee: GiftPartyRecord | null; relationship: GiftRelationship | ''; relationshipTag: string },
  lang: Language = 'en'
): GiftFormErrors {
  const isBn = lang === 'bn';
  const errors: GiftFormErrors = {};
  if (!input.donor || !validateTin(input.donor.tin).valid || !input.donor.name.trim()) {
    errors.donor = isBn ? 'অনুগ্রহ করে বৈধ ১২ ডিজিটের দাতার (Donor) টিআইএন অনুসন্ধান করে যোগ করুন।' : 'Search and add a confirmed Donor with a valid 12-digit TIN.';
  }
  if (!input.donee || !validateTin(input.donee.tin).valid || !input.donee.name.trim()) {
    errors.donee = isBn ? 'অনুগ্রহ করে বৈধ ১২ ডিজিটের গ্রহীতার (Donee) টিআইএন অনুসন্ধান করে যোগ করুন।' : 'Search and add a confirmed Donee with a valid 12-digit TIN.';
  } else if (input.donor && input.donor.tin === input.donee.tin) {
    errors.donee = isBn ? 'দাতা এবং গ্রহীতার টিআইএন অবশ্যই ভিন্ন হতে হবে।' : 'Donor and Donee must have distinct 12-digit TINs.';
  }
  if (!input.relationship || !APPROVED_GIFT_RELATIONSHIPS.includes(input.relationship)) {
    errors.relationship = isBn ? 'গ্রহীতার সম্পর্ক নির্বাচন করুন।' : 'Select a valid Donee relationship.';
  } else if (input.relationship === 'Others') {
    const tagLen = countTrimmedUnicodeChars(input.relationshipTag);
    if (tagLen < 1 || tagLen > MAX_BENEFICIARY_LABEL_CHARS) {
      errors.relationshipTag = isBn ? 'অন্যান্য সম্পর্কের বিবরণ ১ থেকে ৮০ অক্ষরের মধ্যে হতে হবে।' : 'Custom relationship description is required for Others (1–80 characters).';
    }
  }
  return errors;
}

export function validateGiftValuationStep(
  input: { giftAmountInput: string; description?: string; giftDate: string; remarks?: string },
  lang: Language = 'en',
  todayYmd?: string
): GiftFormErrors {
  const isBn = lang === 'bn';
  const errors: GiftFormErrors = {};
  if (parseGiftAmount(input.giftAmountInput) === null) {
    const cleaned = input.giftAmountInput.replace(/,/g, '').trim();
    const tooManyDecimals = /^\d+\.\d{3,}$/.test(cleaned);
    errors.giftAmount = tooManyDecimals
      ? (isBn ? 'দানের মূল্যে সর্বোচ্চ দুই দশমিক স্থান ব্যবহার করা যাবে।' : 'Gift amount supports at most two decimal places.')
      : (isBn ? 'শূন্যের চেয়ে বড় বৈধ দানের মূল্য (সর্বোচ্চ ২ দশমিক) লিখুন।' : 'Enter a valid gift amount greater than ৳0 (up to 2 decimals).');
  }
  const dateCheck = validateGiftDate(input.giftDate, todayYmd);
  if (!dateCheck.valid) {
    errors.giftDate =
      dateCheck.reason === 'future'
        ? (isBn ? 'ভবিষ্যতের তারিখ গ্রহণযোগ্য নয়।' : 'Gift date cannot be in the future.')
        : dateCheck.reason === 'required'
          ? (isBn ? 'দানের তারিখ নির্বাচন করুন।' : 'Select the date of gift.')
          : (isBn ? 'বৈধ দানের তারিখ দিন।' : 'Enter a valid date (DD/MM/YYYY).');
  }
  if ((input.description ?? '').length > GIFT_MAX_DESCRIPTION_CHARS) {
    errors.description = isBn ? 'দানের বিবরণ সর্বোচ্চ ৫০০ অক্ষরের মধ্যে হতে হবে।' : 'Gift description cannot exceed 500 characters.';
  }
  if (!validatePaymentRemarks(input.remarks ?? '', isBn).valid) {
    errors.remarks = isBn ? 'মন্তব্য সর্বোচ্চ ৪৫০ অক্ষরের মধ্যে হতে হবে।' : 'Remarks cannot exceed 450 characters.';
  }
  return errors;
}
