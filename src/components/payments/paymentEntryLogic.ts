import { sanitizeReturnPath } from '../../shared/accountSession';

export type PaymentServiceKind = 'all_taxes' | 'travel_tax' | 'gift_tax';

export type PaymentEntryMode = 'access' | 'draft_entry' | 'flow';

export interface PaymentEntryRouteState {
  walkInConfirmed?: boolean;
  fromOtherTax?: boolean;
}

const SERVICE_PATHS: Record<PaymentServiceKind, string> = {
  all_taxes: '/all-taxes',
  travel_tax: '/travel-tax',
  gift_tax: '/gift-tax',
};

export function resolveInitialPaymentEntryMode(params: {
  service: PaymentServiceKind;
  isAuthenticated: boolean;
  isPreview?: boolean;
  hasValidSeed?: boolean;
  hasSeedError?: boolean;
  hasRecovery?: boolean;
  fromRoundtripSnapshot?: boolean;
  walkInConfirmed?: boolean;
}): PaymentEntryMode {
  if (params.isPreview) return 'flow';
  if (params.hasRecovery || params.hasValidSeed || params.hasSeedError || params.fromRoundtripSnapshot) {
    return 'flow';
  }
  if (!params.isAuthenticated) {
    return params.walkInConfirmed ? 'flow' : 'access';
  }
  return params.service === 'all_taxes' ? 'draft_entry' : 'flow';
}

export function buildPaymentLoginReturnPath(params: {
  service: PaymentServiceKind;
  search?: string;
}): string {
  const basePath = SERVICE_PATHS[params.service];
  const rawTarget = params.search ? `${basePath}${params.search}` : basePath;
  const safeTarget = sanitizeReturnPath(rawTarget);
  return `/login?returnTo=${encodeURIComponent(safeTarget)}`;
}

export function canReturnToPaymentEntry(params: {
  service: PaymentServiceKind;
  isAuthenticated: boolean;
  isPreview?: boolean;
  isStage1: boolean;
  hasSeedLock?: boolean;
}): boolean {
  if (params.isPreview || !params.isStage1 || params.hasSeedLock) return false;
  if (!params.isAuthenticated) return true;
  return params.service === 'all_taxes';
}

export function getPaymentAccessCopy(service: PaymentServiceKind, isBn: boolean) {
  const loginDescriptions: Record<PaymentServiceKind, string> = {
    all_taxes: isBn
      ? 'সংরক্ষিত উপকারভোগী, খসড়া ও স্বয়ংক্রিয় রসিদ ইতিহাসের জন্য আপনার অ্যাকাউন্টে লগইন করুন।'
      : 'Login with your account for saved beneficiaries, drafts, and automatic history linking.',
    travel_tax: isBn
      ? 'ভ্রমণ কর খসড়া সংরক্ষণ ও অ্যাকাউন্টে চালান যুক্ত করতে আপনার অ্যাকাউন্টে লগইন করুন।'
      : 'Login with your account to save Travel Tax drafts and link challans to your history.',
    gift_tax: isBn
      ? 'আপনার যাচাইকৃত টিআইএন দাতা হিসেবে স্বয়ংক্রিয়ভাবে ব্যবহার ও অ্যাকাউন্টে রেকর্ড সংরক্ষণ করতে লগইন করুন।'
      : 'Login with your account to prefill your verified TIN as Donor and link receipts to your history.',
  };

  const modalSubtitles: Record<PaymentServiceKind, string> = {
    all_taxes: isBn
      ? 'লগইন বা ওয়াক-ইন করদাতা হিসেবে এগোনোর পদ্ধতি বেছে নিন'
      : 'Choose Login or Walk-In access to continue',
    travel_tax: isBn
      ? 'ভ্রমণ কর পরিশোধের জন্য লগইন বা ওয়াক-ইন পদ্ধতি বেছে নিন'
      : 'Choose Login or Walk-In access for Travel Tax',
    gift_tax: isBn
      ? 'দানকর পরিশোধের জন্য লগইন বা ওয়াক-ইন পদ্ধতি বেছে নিন'
      : 'Choose Login or Walk-In access for Gift Tax',
  };

  return {
    stepIndicator: isBn ? 'পেমেন্ট পদ্ধতি নির্বাচন' : 'Payment Access',
    heading: isBn ? 'আপনি কীভাবে পেমেন্ট করতে চান?' : 'How would you like to pay?',
    modalSubtitle: modalSubtitles[service],
    groupAriaLabel: isBn ? 'পেমেন্ট প্রবেশের বিকল্প' : 'Payment access options',
    loginTitle: isBn ? 'লগইন করে পরিশোধ করুন' : 'Login to Pay',
    loginDescription: loginDescriptions[service],
    walkInTitle: isBn ? 'ওয়াক-ইন করদাতা হিসেবে চালিয়ে যান' : 'Continue as Walk-In Taxpayer',
    walkInDescription: isBn
      ? 'লগইন ছাড়াই কর পরিশোধ করুন। পরে লগইন করে যোগ্য রসিদ অ্যাকাউন্টে দাবি করতে পারবেন।'
      : 'Pay without logging in. Eligible receipts can be claimed later after login.',
    backToAccessLabel: isBn ? 'পেমেন্ট পদ্ধতি নির্বাচন করতে ফিরুন' : 'Back to payment access',
    backToOtherTaxLabel: isBn ? 'অন্যান্য কর নির্বাচনে ফিরুন' : 'Back to Other Tax',
  };
}
