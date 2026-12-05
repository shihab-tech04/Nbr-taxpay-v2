import {
  MAX_HISTORICAL_REMARKS_CHARS,
  MAX_PAYMENT_REMARKS_BYTES,
  MAX_PAYMENT_REMARKS_CHARS,
  getUnicodeCharCount,
  getUtf8ByteLength,
} from '../design-system/forms';
import type { Language } from '../types/tax';

export const MAX_CHALLAN_REMARKS_CHARACTERS = MAX_HISTORICAL_REMARKS_CHARS;
export const MAX_PAYMENT_REMARKS_CHARACTERS = MAX_PAYMENT_REMARKS_CHARS;
export const MAX_PAYMENT_REMARKS_UTF8_BYTES = MAX_PAYMENT_REMARKS_BYTES;

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;
const formatBnDigits = (value: number): string =>
  String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);

export const limitChallanRemarks = (value: string | null | undefined): string => {
  if (!value) return '';
  return Array.from(value).slice(0, MAX_CHALLAN_REMARKS_CHARACTERS).join('');
};

export const paymentRemarksLength = (value: string | null | undefined): number => {
  if (!value) return 0;
  return getUnicodeCharCount(value);
};

export const paymentRemarksUtf8Bytes = (value: string | null | undefined): number => {
  if (!value) return 0;
  return getUtf8ByteLength(value);
};

export const isPaymentRemarksValid = (value: string | null | undefined): boolean =>
  paymentRemarksLength(value) <= MAX_PAYMENT_REMARKS_CHARACTERS &&
  paymentRemarksUtf8Bytes(value) <= MAX_PAYMENT_REMARKS_UTF8_BYTES;

export const paymentRemarksLimitMessage = (language: Language): string =>
  language === 'bn'
    ? 'মন্তব্য বা রেফারেন্স ৪৫০ অক্ষরের মধ্যে রাখুন।'
    : 'Maximum 450 characters allowed. Shorten the remarks to 450 characters or fewer.';

export const paymentRemarksLabel = (language: Language): string =>
  language === 'bn'
    ? 'পেমেন্টের মন্তব্য / ইনভয়েস রেফারেন্স'
    : 'Payment remarks / Invoice reference';

export const paymentRemarksOptionalLabel = (language: Language): string =>
  language === 'bn' ? '(ঐচ্ছিক)' : '(Optional)';

export const paymentRemarksCounter = (
  value: string | null | undefined,
  language: Language
): string => {
  const count = paymentRemarksLength(value);
  return language === 'bn'
    ? `${formatBnDigits(count)}/${formatBnDigits(MAX_PAYMENT_REMARKS_CHARACTERS)}`
    : `${count}/${MAX_PAYMENT_REMARKS_CHARACTERS}`;
};

export const clampPaymentRemarksToLimit = (value: string | null | undefined): string => {
  if (!value) return '';
  let result = '';
  let chars = 0;
  for (const codepoint of Array.from(value)) {
    if (chars + 1 > MAX_PAYMENT_REMARKS_CHARACTERS) break;
    const candidate = `${result}${codepoint}`;
    if (paymentRemarksUtf8Bytes(candidate) > MAX_PAYMENT_REMARKS_UTF8_BYTES) break;
    result = candidate;
    chars += 1;
  }
  return result;
};

export interface PaymentRemarksInputResult {
  value: string;
  prevented: boolean;
  caretCodepointIndex?: number;
}

export const applyPaymentRemarksInput = (
  previousValue: string | null | undefined,
  nextValue: string | null | undefined
): PaymentRemarksInputResult => {
  const prev = previousValue ?? '';
  const next = nextValue ?? '';
  const prevLength = paymentRemarksLength(prev);
  const nextLength = paymentRemarksLength(next);

  // Historical over-limit values remain preserved without silent auto-truncation.
  // The citizen can shorten the text, while further additions are prevented.
  if (!isPaymentRemarksValid(prev)) {
    if (nextLength < prevLength) {
      return { value: next, prevented: false };
    }
    if (next === prev) {
      return { value: prev, prevented: false };
    }
    return { value: prev, prevented: true };
  }

  if (isPaymentRemarksValid(next)) {
    return { value: next, prevented: false };
  }

  const prevChars = Array.from(prev);
  const nextChars = Array.from(next);
  let prefixLen = 0;
  while (
    prefixLen < prevChars.length &&
    prefixLen < nextChars.length &&
    prevChars[prefixLen] === nextChars[prefixLen]
  ) {
    prefixLen += 1;
  }
  let suffixLen = 0;
  while (
    suffixLen < prevChars.length - prefixLen &&
    suffixLen < nextChars.length - prefixLen &&
    prevChars[prevChars.length - 1 - suffixLen] === nextChars[nextChars.length - 1 - suffixLen]
  ) {
    suffixLen += 1;
  }
  const insertedChars = nextChars.slice(prefixLen, nextChars.length - suffixLen);
  const prefix = prevChars.slice(0, prefixLen).join('');
  const suffix = suffixLen > 0 ? prevChars.slice(prevChars.length - suffixLen).join('') : '';
  const remainingChars = Math.max(0, MAX_PAYMENT_REMARKS_CHARACTERS - prefixLen - suffixLen);
  let acceptedInsert = '';
  let acceptedChars = 0;
  for (const codepoint of insertedChars) {
    if (acceptedChars + 1 > remainingChars) break;
    const candidate = `${prefix}${acceptedInsert}${codepoint}${suffix}`;
    if (!isPaymentRemarksValid(candidate)) break;
    acceptedInsert = `${acceptedInsert}${codepoint}`;
    acceptedChars += 1;
  }
  return {
    value: `${prefix}${acceptedInsert}${suffix}`,
    prevented: true,
    caretCodepointIndex: prefixLen + acceptedChars,
  };
};

export const paymentRemarksValidationMessage = (
  value: string | null | undefined,
  language: Language,
  options?: { prevented?: boolean; externalError?: string | null }
): string | null => {
  const externalError = options?.externalError?.trim();
  if (externalError) return externalError;
  if (!isPaymentRemarksValid(value) || options?.prevented) {
    return paymentRemarksLimitMessage(language);
  }
  return null;
};
