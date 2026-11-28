export type PaymentChannelMode = 'NOW' | 'OTC';

export type ActivePaymentChannel =
  | 'bKash'
  | 'Nagad'
  | 'Rocket'
  | 'Visa/Mastercard'
  | 'CityBank'
  | 'SonaliBank';

export type FutureGatewayCode =
  | 'BKASH'
  | 'NAGAD'
  | 'ROCKET'
  | 'INTERNET_BANKING'
  | 'SONALI_E_SHEBA'
  | 'BEFTN_RTGS'
  | 'VISA'
  | 'MASTERCARD'
  | 'BANK_BRANCH';

export interface PaymentChannelModeOption {
  value: PaymentChannelMode;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
}

export interface ActivePaymentChannelOption {
  value: ActivePaymentChannel;
  title: string;
  titleBn: string;
  description: string;
  descriptionBn: string;
  group: 'mfs' | 'bank' | 'card';
  mode: PaymentChannelMode;
  futureGatewayCodes: readonly FutureGatewayCode[];
}

export const PAYMENT_CHANNEL_MODE_OPTIONS: readonly PaymentChannelModeOption[] = [
  {
    value: 'NOW',
    titleEn: 'Pay Now (Online / Instant)',
    titleBn: 'এখনই পরিশোধ (অনলাইন / তাৎক্ষণিক)',
    descriptionEn: 'MFS wallets, debit/credit cards, or online banking',
    descriptionBn: 'মোবাইল ফিন্যান্সিয়াল সার্ভিস, কার্ড বা অনলাইন ব্যাংকিং',
  },
  {
    value: 'OTC',
    titleEn: 'Over the Counter (OTC / Bank)',
    titleBn: 'কাউন্টারে পরিশোধ (OTC / ব্যাংক)',
    descriptionEn: 'Authorized bank branch counter or Sonali e-Sheba deposit slip',
    descriptionBn: 'অনুমোদিত ব্যাংক শাখা কাউন্টার বা সোনালী ই-সেবা ডিপোজিট',
  },
] as const;

export const ACTIVE_PAYMENT_CHANNEL_OPTIONS: readonly ActivePaymentChannelOption[] = [
  {
    value: 'bKash',
    title: 'bKash',
    titleBn: 'বিকাশ (bKash)',
    description: 'Mobile financial service',
    descriptionBn: 'মোবাইল ফিন্যান্সিয়াল সার্ভিস',
    group: 'mfs',
    mode: 'NOW',
    futureGatewayCodes: ['BKASH'],
  },
  {
    value: 'Nagad',
    title: 'Nagad',
    titleBn: 'নগদ (Nagad)',
    description: 'Mobile financial service',
    descriptionBn: 'মোবাইল ফিন্যান্সিয়াল সার্ভিস',
    group: 'mfs',
    mode: 'NOW',
    futureGatewayCodes: ['NAGAD'],
  },
  {
    value: 'Rocket',
    title: 'Rocket',
    titleBn: 'রকেট (Rocket)',
    description: 'Mobile banking wallet',
    descriptionBn: 'মোবাইল ব্যাংকিং ওয়ালেট',
    group: 'mfs',
    mode: 'NOW',
    futureGatewayCodes: ['ROCKET'],
  },
  {
    value: 'Visa/Mastercard',
    title: 'Visa/Mastercard',
    titleBn: 'ভিসা / মাস্টারকার্ড',
    description: 'Debit or credit card',
    descriptionBn: 'ডেবিট বা ক্রেডিট কার্ড',
    group: 'card',
    mode: 'NOW',
    futureGatewayCodes: ['VISA', 'MASTERCARD'],
  },
  {
    value: 'CityBank',
    title: 'CityBank',
    titleBn: 'সিটি ব্যাংক (CityBank)',
    description: 'Online internet banking & transfer',
    descriptionBn: 'অনলাইন ইন্টারনেট ব্যাংকিং ও ট্রান্সফার',
    group: 'bank',
    mode: 'NOW',
    futureGatewayCodes: ['INTERNET_BANKING', 'BEFTN_RTGS'],
  },
  {
    value: 'SonaliBank',
    title: 'Sonali Bank / Branch Counter',
    titleBn: 'সোনালী ব্যাংক / ব্রাঞ্চ কাউন্টার (OTC)',
    description: 'Over-the-counter branch deposit & Sonali e-Sheba',
    descriptionBn: 'কাউন্টার ব্যাংক জমা ও সোনালী ই-সেবা',
    group: 'bank',
    mode: 'OTC',
    futureGatewayCodes: ['BANK_BRANCH', 'SONALI_E_SHEBA'],
  },
] as const;

export function getMethodsForChannelMode(mode: PaymentChannelMode | ''): readonly ActivePaymentChannelOption[] {
  if (!mode) return [];
  return ACTIVE_PAYMENT_CHANNEL_OPTIONS.filter((opt) => opt.mode === mode);
}

export function isChannelMethodCompatible(
  mode: PaymentChannelMode | '',
  method: ActivePaymentChannel | ''
): boolean {
  if (!mode || !method) return false;
  return ACTIVE_PAYMENT_CHANNEL_OPTIONS.some((opt) => opt.mode === mode && opt.value === method);
}
