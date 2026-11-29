import { validateBangladeshPhone } from '../../design-system/forms';
import type { PaymentLineItem } from '../../types/tax';

const NBR_NOTICE_REGEX = /^[A-Za-z0-9][A-Za-z0-9._/-]{3,79}$/;

export interface Stage3PreviewErrors {
  payerName?: string;
  phone?: string;
  email?: string;
  nbrNoticeRef?: string;
  guestPayerTin?: string;
}

export function requiresNbrNoticeReference(items: readonly Pick<PaymentLineItem, 'category'>[]): boolean {
  return items.some((item) => item.category === 'assessed_demand');
}

export function isWithholdingOnlyBatch(items: readonly Pick<PaymentLineItem, 'category'>[]): boolean {
  return items.length > 0 && items.every((item) => item.category === 'source_tax');
}

export function shouldShowPreviewNoticeField(items: readonly Pick<PaymentLineItem, 'category'>[]): boolean {
  return !isWithholdingOnlyBatch(items);
}

export function shouldShowPreviewEmailField(params: {
  isAuthenticated: boolean;
  isFacilitation: boolean;
  items: readonly Pick<PaymentLineItem, 'category'>[];
}): boolean {
  if (!params.isAuthenticated || params.isFacilitation) return true;
  return !isWithholdingOnlyBatch(params.items);
}

export function validateStage3PayerDetails(params: {
  isAuthenticated: boolean;
  hasConfirmedAccountMobile: boolean;
  payerName: string;
  payerPhone: string;
  payerEmail: string;
  nbrNoticeRef: string;
  guestPayerTin: string;
  hasConfirmedGuestPayer: boolean;
  isFacilitation: boolean;
  items: readonly Pick<PaymentLineItem, 'category'>[];
  isBn: boolean;
}): Stage3PreviewErrors {
  const {
    isAuthenticated, hasConfirmedAccountMobile, payerName, payerPhone, payerEmail,
    nbrNoticeRef, guestPayerTin, hasConfirmedGuestPayer, isFacilitation, items, isBn,
  } = params;
  const errors: Stage3PreviewErrors = {};
  const cleanPhone = payerPhone.trim();
  const showEmail = shouldShowPreviewEmailField({ isAuthenticated, isFacilitation, items });
  const showNotice = shouldShowPreviewNoticeField(items);
  const cleanEmail = showEmail ? payerEmail.trim() : '';
  const cleanNotice = showNotice ? nbrNoticeRef.trim() : '';
  const cleanGuestTin = guestPayerTin.trim();
  const requireNotice = showNotice && requiresNbrNoticeReference(items);

  if (!hasConfirmedAccountMobile) {
    if (!cleanPhone) {
      errors.phone = isBn
        ? 'রসিদের জন্য ১১ সংখ্যার মোবাইল নম্বর দিন।'
        : 'Enter a valid Bangladesh mobile number for the receipt (e.g., 017XXXXXXXX).';
    } else if (!validateBangladeshPhone(cleanPhone)) {
      errors.phone = isBn
        ? 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX বা +88017XXXXXXXX)।'
        : 'Enter a valid Bangladesh mobile number (e.g., 017XXXXXXXX or +88017XXXXXXXX).';
    }
  }

  if (!isAuthenticated && isFacilitation && !hasConfirmedGuestPayer && payerName.trim().length < 2) {
    errors.payerName = isBn
      ? 'প্রদানকারীর নাম (কমপক্ষে ২ অক্ষর) লিখুন।'
      : 'Enter the payer name (at least 2 characters).';
  }

  if (showEmail && cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    errors.email = isBn
      ? 'সঠিক ইমেইল ঠিকানা দিন অথবা খালি রাখুন।'
      : 'Enter a valid email address or leave it blank.';
  }

  if (requireNotice && !cleanNotice) {
    errors.nbrNoticeRef = isBn
      ? 'দাবি অনুযায়ী করের জন্য NBR নোটিশ বা পেমেন্ট রেফারেন্স আবশ্যক।'
      : 'NBR notice or payment reference is required for assessed demand payments.';
  } else if (showNotice && cleanNotice && !NBR_NOTICE_REGEX.test(cleanNotice)) {
    errors.nbrNoticeRef = isBn
      ? 'বৈধ রেফারেন্স লিখুন (৪–৮০ অক্ষর, যেমন PN-2026-000392)।'
      : 'Enter a valid reference (4–80 chars, e.g., PN-2026-000392).';
  }

  if (!isAuthenticated && cleanGuestTin && !hasConfirmedGuestPayer) {
    errors.guestPayerTin = isBn
      ? 'প্রদানকারীর টিআইএন খুঁজে "প্রদানকারী নিশ্চিত করুন" চাপুন অথবা খালি রাখুন।'
      : 'Search and confirm the guest payer TIN, or clear it.';
  }

  return errors;
}
