import { validateGiftDate, validateTin, type AppAutocompleteOption } from '../../design-system/forms';
import { DIRECTORY_SUGGESTED_TINS, lookupTaxpayerDirectoryRecord } from '../../shared/taxpayerDirectory';
import type { Beneficiary, Language } from '../../types/tax';
import type {
  GiftFormErrors, GiftPartyRecord, GiftRelationship, GiftTaxBracketLine, GiftTaxCalculation, RemovedPartyUndoState,
} from './giftTaxTypes';
import { APPROVED_GIFT_RELATIONSHIPS } from './giftTaxTypes';

export const GIFT_EXEMPT_ALLOWANCE = 20000;
export const GIFT_MAX_DESCRIPTION_CHARS = 500;
export const GIFT_MAX_REMARKS_UNITS = 4000;
export const GIFT_SUGGESTED_TINS: readonly string[] = DIRECTORY_SUGGESTED_TINS;

const BRACKET_SCHEDULE = [
  { id: 'b1', cap: 500000, ratePct: 5, labelEn: 'First ৳500,000 @ 5%', labelBn: 'প্রথম ৫,০০,০০০ টাকা @ ৫%' },
  { id: 'b2', cap: 1000000, ratePct: 10, labelEn: 'Next ৳1,000,000 @ 10%', labelBn: 'পরবর্তী ১০,০০,০০০ টাকা @ ১০%' },
  { id: 'b3', cap: 2000000, ratePct: 15, labelEn: 'Next ৳2,000,000 @ 15%', labelBn: 'পরবর্তী ২০,০০,০০০ টাকা @ ১৫%' },
  { id: 'b4', cap: Number.POSITIVE_INFINITY, ratePct: 20, labelEn: 'Remainder @ 20%', labelBn: 'অবশিষ্ট অংশ @ ২০%' },
] as const;

export function parseGiftAmountMinor(input: string): number | null {
  const cleaned = input.replace(/,/g, '').trim();
  if (!cleaned || !/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const [wholeStr, fracStr = ''] = cleaned.split('.');
  const minor = Number(wholeStr) * 100 + Number(fracStr.padEnd(2, '0'));
  if (!Number.isSafeInteger(minor) || minor <= 0) return null;
  return minor;
}

export function parseGiftAmount(input: string): number | null {
  const minor = parseGiftAmountMinor(input);
  return minor === null ? null : minor / 100;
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
    const len = relationshipTag.trim().length;
    return len >= 1 && len <= 80;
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
  const giftMinor = parseGiftAmountMinor(giftAmountInput) ?? 0;
  const giftAmount = giftMinor / 100;
  const exemptMinor = GIFT_EXEMPT_ALLOWANCE * 100;
  const allowanceMinor = giftMinor > 0 ? Math.min(giftMinor, exemptMinor) : 0;
  const exemptionApplied = Boolean(options?.exemptionApplied && giftMinor > 0);
  const actualExemptedMinor = exemptionApplied ? giftMinor : allowanceMinor;
  const taxableMinor = exemptionApplied ? 0 : Math.max(0, giftMinor - exemptMinor);
  let remainingMinor = taxableMinor;
  const brackets: GiftTaxBracketLine[] = [];
  let totalMinor = 0;

  for (const tier of BRACKET_SCHEDULE) {
    if (remainingMinor <= 0) break;
    const capMinor = Number.isFinite(tier.cap) ? tier.cap * 100 : Number.POSITIVE_INFINITY;
    const sliceMinor = Number.isFinite(capMinor) ? Math.min(remainingMinor, capMinor) : remainingMinor;
    const taxMinor = Math.round((sliceMinor * tier.ratePct) / 100);
    brackets.push({
      id: tier.id, labelEn: tier.labelEn, labelBn: tier.labelBn, rate: tier.ratePct / 100,
      taxableSlice: sliceMinor / 100, taxAmount: taxMinor / 100,
    });
    totalMinor += taxMinor;
    remainingMinor -= sliceMinor;
  }

  return {
    giftAmount,
    allowance: allowanceMinor / 100,
    allowanceLimit: GIFT_EXEMPT_ALLOWANCE,
    actualExemptedAmount: actualExemptedMinor / 100,
    exemptionApplied,
    taxableAmount: taxableMinor / 100,
    appliedRates: brackets.map((b) => Math.round(b.rate * 100)),
    calculatedTax: totalMinor / 100,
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
    const tagLen = input.relationshipTag.trim().length;
    if (tagLen < 1 || tagLen > 80) {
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
  if ((input.remarks ?? '').length > GIFT_MAX_REMARKS_UNITS) {
    errors.remarks = isBn ? 'মন্তব্য সর্বোচ্চ ৪,০০০ অক্ষরের মধ্যে হতে হবে।' : 'Remarks cannot exceed 4,000 characters.';
  }
  return errors;
}
