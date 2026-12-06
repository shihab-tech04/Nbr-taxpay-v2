import type { PaymentTransaction } from '../../types/tax';
import type { ActivePaymentChannel, PaymentChannelMode } from './paymentChannels';

export function formatTakaAmount(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded)
    ? rounded.toLocaleString()
    : rounded.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function resolveSubmittedTxStatus(
  totalAmount: number,
  channelMode?: PaymentChannelMode,
  channel?: ActivePaymentChannel | 'Zero-Tax'
): PaymentTransaction['status'] {
  if (totalAmount === 0 || channel === 'Zero-Tax') return 'Completed';
  if (channelMode === 'OTC' || channel === 'SonaliBank') return 'Pending';
  return 'Completed';
}

export function isZeroTaxRecord(params: {
  category?: PaymentTransaction['category'];
  totalAmount: number;
  paymentChannel: PaymentTransaction['paymentChannel'];
}): boolean {
  if (params.paymentChannel === 'Zero-Tax') return true;
  return params.category === 'travel_tax' && params.totalAmount === 0;
}

export function formatChallanDisplay(
  challanNumber: string,
  isZeroTax: boolean,
  isBn: boolean,
  status?: PaymentTransaction['status']
): string {
  if (!isZeroTax && status === 'Pending') {
    return isBn ? 'কাউন্টার নিশ্চিতকরণের অপেক্ষায় (OTC)' : 'Pending OTC Counter Deposit';
  }
  const clean = challanNumber.trim();
  if (clean && !isZeroTax) return clean;
  return isBn ? 'ইস্যু হয়নি (শূন্য-কর মূল্যায়ন)' : 'Not Issued (Zero-Tax Assessment)';
}

export function formatBankRefDisplay(
  bankRef: string,
  isZeroTax: boolean,
  isBn: boolean,
  status?: PaymentTransaction['status']
): string {
  if (!isZeroTax && status === 'Pending') {
    return isBn ? 'ব্যাংক জমা নিশ্চিতকরণের পর জারি হবে' : 'Pending Bank Confirmation';
  }
  const clean = bankRef.trim();
  if (clean && !isZeroTax) return clean;
  return isBn ? 'প্রযোজ্য নয় (আর্থিক নিষ্পত্তি নেই)' : 'Not Applicable (No Financial Settlement)';
}

export function getTxStatusDisplay(status: PaymentTransaction['status'], isBn: boolean): {
  label: string;
  isPending: boolean;
} {
  if (status === 'Pending') {
    return { label: isBn ? 'অপেক্ষমাণ (Pending OTC)' : 'Pending', isPending: true };
  }
  if (status === 'Failed') {
    return { label: isBn ? 'ব্যর্থ (Failed)' : 'Failed', isPending: false };
  }
  return { label: isBn ? 'সম্পন্ন (Completed)' : 'Completed', isPending: false };
}

export function formatChannelSummary(params: {
  paymentChannel: PaymentTransaction['paymentChannel'];
  paymentChannelMode?: 'NOW' | 'OTC';
  isZeroTax: boolean;
  isBn: boolean;
}): string {
  const { paymentChannel, paymentChannelMode, isZeroTax, isBn } = params;
  if (isZeroTax) {
    return isBn ? 'শূন্য-কর মূল্যায়ন (পেমেন্ট প্রযোজ্য নয়)' : 'Zero-Tax Assessment (No Payment)';
  }
  if (paymentChannel === 'Unavailable') {
    return isBn ? 'পেমেন্ট মাধ্যম উপলব্ধ নয়' : 'Payment channel unavailable';
  }
  const modePrefix = paymentChannelMode === 'OTC'
    ? (isBn ? 'কাউন্টারে (OTC) · ' : 'OTC · ')
    : paymentChannelMode === 'NOW'
      ? (isBn ? 'এখনই পরিশোধ (Pay Now) · ' : 'Pay Now · ')
      : '';
  const methodLabel = paymentChannel === 'SonaliBank'
    ? (isBn ? 'সোনালী ব্যাংক / ব্রাঞ্চ কাউন্টার' : 'Sonali Bank / Branch Counter')
    : paymentChannel;
  return `${modePrefix}${methodLabel}`;
}
