import type { GiftFormErrors } from './giftTaxTypes';

export const GIFT_MAX_PAYER_EMAIL = 254;
export const GIFT_MAX_PAYER_REF = 160;
export const GIFT_PAYER_MOBILE_REGEX = /^01[3-9]\d{8}$/;
export const GIFT_PAYER_TIN_REGEX = /^\d{12,13}$/;
export const GIFT_PAYER_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface GiftActualPayerInput {
  payerName: string;
  payerMobile: string;
  payerEmail: string;
  payerReference: string;
  payerTin: string;
}

export function normalizeBdMobileInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('8801') && digits.length === 13) return `0${digits.slice(3)}`;
  if (digits.startsWith('01') && digits.length === 11) return digits;
  return raw.trim();
}

export function createInitialGiftPayer(params: {
  isAuthenticated: boolean;
  user: { name?: string; phone?: string; email?: string; tin?: string };
}): GiftActualPayerInput {
  if (!params.isAuthenticated) {
    return { payerName: '', payerMobile: '', payerEmail: '', payerReference: '', payerTin: '' };
  }
  const normalizedPhone = normalizeBdMobileInput(params.user.phone || '');
  return {
    payerName: (params.user.name || '').trim(),
    payerMobile: GIFT_PAYER_MOBILE_REGEX.test(normalizedPhone) ? normalizedPhone : '',
    payerEmail: (params.user.email || '').trim(),
    payerReference: '',
    payerTin: (params.user.tin || '').trim(),
  };
}

export function validateGiftPayerDetails(
  input: GiftActualPayerInput,
  params: { isAuthenticated: boolean; activeUserTin: string; lang: 'en' | 'bn' }
): Pick<GiftFormErrors, 'payerName' | 'payerMobile' | 'payerEmail' | 'payerReference' | 'payerTin'> {
  const isBn = params.lang === 'bn';
  const errors: Pick<GiftFormErrors, 'payerName' | 'payerMobile' | 'payerEmail' | 'payerReference' | 'payerTin'> = {};
  const cleanName = input.payerName.trim();
  const cleanMobile = input.payerMobile.trim();
  const cleanEmail = input.payerEmail.trim();
  const cleanTin = input.payerTin.trim();
  const activeTin = params.activeUserTin.trim();

  if (cleanName.length < 2) {
    errors.payerName = isBn
      ? 'প্রকৃত পরিশোধকারীর পূর্ণ আইনি নাম (কমপক্ষে ২ অক্ষর) লিখুন।'
      : 'Enter the actual payer legal name (minimum 2 characters).';
  }
  if (!GIFT_PAYER_MOBILE_REGEX.test(cleanMobile)) {
    errors.payerMobile = isBn
      ? '১১ সংখ্যার বাংলাদেশি রসিদ মোবাইল নম্বর লিখুন (01[3-9] এবং ৮টি অঙ্ক)।'
      : 'Enter a valid 11-digit receipt mobile number (01[3-9] followed by 8 digits).';
  }
  if (cleanEmail && (cleanEmail.length > GIFT_MAX_PAYER_EMAIL || !GIFT_PAYER_EMAIL_REGEX.test(cleanEmail))) {
    errors.payerEmail = isBn
      ? 'সঠিক ইমেইল ঠিকানা দিন (সর্বোচ্চ ২৫৪ অক্ষর) অথবা খালি রাখুন।'
      : 'Enter a valid email address (max 254 characters) or leave blank.';
  }
  if (input.payerReference.length > GIFT_MAX_PAYER_REF) {
    errors.payerReference = isBn
      ? 'রেফারেন্স সর্বোচ্চ ১৬০ অক্ষরের হতে পারবে।'
      : 'Reference must be 160 characters or fewer.';
  }
  if (cleanTin) {
    if (!GIFT_PAYER_TIN_REGEX.test(cleanTin)) {
      errors.payerTin = isBn
        ? 'প্রদানকারীর টিআইএন ১২ বা ১৩ অঙ্কের সংখ্যা হতে হবে অথবা খালি রাখুন।'
        : 'Optional payer TIN must be 12 or 13 digits, or leave blank.';
    } else if (params.isAuthenticated && activeTin && cleanTin !== activeTin) {
      errors.payerTin = isBn
        ? 'সাইন-ইন অবস্থায় কেবল আপনার নিজের যাচাইকৃত টিআইএন অথবা খালি রাখা অনুমোদিত।'
        : 'Signed-in payers may only enter their own verified TIN or leave payer TIN blank.';
    }
  }
  return errors;
}

export function getGiftLookupError(role: 'donor' | 'donee', isBn: boolean): string {
  if (role === 'donor') {
    return isBn
      ? 'এই ১২ ডিজিটের টিআইএন-এর জন্য কোনো দাতার তথ্য পাওয়া যায়নি।'
      : 'No taxpayer record found for this 12-digit TIN.';
  }
  return isBn
    ? 'এই ১২ ডিজিটের টিআইএন-এর জন্য কোনো গ্রহীতার তথ্য পাওয়া যায়নি।'
    : 'No taxpayer record found for this 12-digit TIN.';
}

export function getGiftStage1EditErrors(editingParty: { donor: boolean; donee: boolean }, isBn: boolean): GiftFormErrors {
  return {
    ...(editingParty.donor ? { donor: isBn ? 'নতুন দাতা যোগ করুন অথবা সম্পাদনা বাতিল করুন।' : 'Confirm a replacement Donor or cancel editing before continuing.' } : {}),
    ...(editingParty.donee ? { donee: isBn ? 'নতুন গ্রহীতা যোগ করুন অথবা সম্পাদনা বাতিল করুন।' : 'Confirm a replacement Donee or cancel editing before continuing.' } : {}),
  };
}

