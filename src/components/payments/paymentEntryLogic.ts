import { sanitizeReturnPath } from '../../shared/accountSession';
export { useLoginOtpFlow as usePaymentLoginFlow } from '../../features/account/useLoginOtpFlow';

export type PaymentServiceKind = 'all_taxes' | 'travel_tax' | 'gift_tax';
export type PaymentAccessKind = PaymentServiceKind | 'other_tax';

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

export function getPaymentAccessCopy(service: PaymentAccessKind, isBn: boolean) {
  const serviceContext: Record<PaymentAccessKind, string> = {
    all_taxes: isBn ? 'সকল কর প্রদান' : 'All Tax Payments',
    travel_tax: isBn ? 'ভ্রমণ কর' : 'Travel Tax',
    gift_tax: isBn ? 'দানকর' : 'Gift Tax',
    other_tax: isBn
      ? 'অন্যান্য কর পরিশোধ · লগইন বা ওয়াক-ইন পেমেন্ট'
      : 'Other tax payments · Login or Walk-in Payment',
  };

  return {
    stepIndicator: isBn ? 'অ্যাকাউন্ট বা ওয়াক-ইন প্রবেশ' : 'Account or Walk-in Access',
    modalTitle: isBn ? 'আপনার সহজকর অ্যাকাউন্টে লগইন করুন' : 'Login to your sohojkor account',
    modalSubtitle: serviceContext[service],
    introCopy: isBn
      ? 'খসড়া সংরক্ষণ, উপকারভোগী ও স্বয়ংক্রিয় রসিদ ইতিহাসের জন্য লগইন করুন, অথবা নিচে থেকে সরাসরি ওয়াক-ইন পেমেন্ট চালিয়ে যান।'
      : 'Login with your account for drafts, saved taxpayers, and receipt history, or proceed below with Walk-in Payment.',
    loginSubmitLabel: isBn ? 'লগইন' : 'Login',
    otpSubmitLabel: isBn ? 'কোড যাচাই করুন' : 'Verify code',
    verifyingLabel: isBn ? 'যাচাই হচ্ছে…' : 'Verifying…',
    orLabel: isBn ? 'অথবা' : 'OR',
    walkInLabel: isBn ? 'ওয়াক-ইন পেমেন্ট' : 'Walk-in Payment',
    backToCredentialsLabel: isBn ? 'লগইনে ফিরুন' : 'Back to Login',
    backToAccessLabel: isBn ? 'পেমেন্ট পদ্ধতি নির্বাচন করতে ফিরুন' : 'Back to payment access',
    backToOtherTaxLabel: isBn ? 'অন্যান্য কর নির্বাচনে ফিরুন' : 'Back to Other Tax',
  };
}
