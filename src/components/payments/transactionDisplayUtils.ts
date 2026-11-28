import type { PaymentTransaction } from '../../types/tax';

export function isZeroTaxRecord(params: {
  category?: PaymentTransaction['category'];
  totalAmount: number;
  paymentChannel: PaymentTransaction['paymentChannel'];
}): boolean {
  if (params.paymentChannel === 'Zero-Tax') return true;
  return (
    (params.category === 'travel_tax' || params.category === 'gift_tax') &&
    params.totalAmount === 0
  );
}

export function formatChallanDisplay(challanNumber: string, isZeroTax: boolean, isBn: boolean): string {
  const clean = challanNumber.trim();
  if (clean && !isZeroTax) return clean;
  return isBn ? 'ইস্যু হয়নি (শূন্য-কর মূল্যায়ন)' : 'Not Issued (Zero-Tax Assessment)';
}

export function formatBankRefDisplay(bankRef: string, isZeroTax: boolean, isBn: boolean): string {
  const clean = bankRef.trim();
  if (clean && !isZeroTax) return clean;
  return isBn ? 'প্রযোজ্য নয় (আর্থিক নিষ্পত্তি নেই)' : 'Not Applicable (No Financial Settlement)';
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
