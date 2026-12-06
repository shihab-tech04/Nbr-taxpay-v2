import { isValidYmd } from '../design-system/dates/dateUtils';
import type { GiftDetails } from '../types/giftTax';
import type { PaymentLineItem, PaymentTransaction, TravelDetails } from '../types/tax';
import { resolveAccountStorageScope } from './accountSession';
import { enrichCertificateLineProvenance, formatCertificatePdfHeadBadge } from './certificateProvenance';

export interface PaymentCertificateRecord {
  certificateId: string;
  transactionRef: string;
  challanNumber: string;
  bankRef: string;
  createdAt: string;
  paymentChannelMode?: 'NOW' | 'OTC';
  paymentChannel: PaymentTransaction['paymentChannel'];
  category?: PaymentTransaction['category'];
  ownerScope: string;
  taxpayerTin: string;
  taxpayerName: string;
  beneficiaryTin?: string;
  beneficiaryName?: string;
  giftDate?: string;
  giftDetails?: GiftDetails;
  travelDetails?: TravelDetails;
  items: readonly PaymentLineItem[];
  assessmentYears: string;
  totalAmount: number;
  receiptMobile?: string;
  receiptEmail?: string;
  nbrNoticeReference?: string;
  remarks?: string;
  lifecycleMode: 'signed_in' | 'walk_in';
  lifecycleNoteEn: string;
  lifecycleNoteBn: string;
}

export function isCertificateEligibleTransaction(tx: PaymentTransaction | null | undefined): boolean {
  return Boolean(tx && tx.status === 'Completed' && tx.category !== 'gift_tax');
}

export function isTransactionReconciled(tx: PaymentTransaction): boolean {
  if (!tx.items.length || !Number.isFinite(tx.totalAmount)) return false;
  const allowZero = tx.category === 'travel_tax';
  if (allowZero ? tx.totalAmount < 0 : tx.totalAmount <= 0) return false;
  if (tx.items.some((i) => !Number.isFinite(i.amount) || i.amount < 0)) return false;
  const totalMinor = Math.round(tx.totalAmount * 100);
  const itemAmountsMinor = tx.items.map((item) => Math.round(item.amount * 100));
  if (!Number.isSafeInteger(totalMinor) || itemAmountsMinor.some((amount) => !Number.isSafeInteger(amount))) return false;
  const itemsTotalMinor = itemAmountsMinor.reduce((sum, amount) => sum + amount, 0);
  return Number.isSafeInteger(itemsTotalMinor) && itemsTotalMinor === totalMinor;
}

export function buildPaymentCertificateRecord(tx: PaymentTransaction, fallbackAuthenticated = false): PaymentCertificateRecord | null {
  if (!isCertificateEligibleTransaction(tx)) return null;
  const isZeroTax = tx.category === 'travel_tax' && tx.totalAmount === 0;
  if (!tx.transactionRef.trim() || (!isZeroTax && (!tx.challanNumber.trim() || !tx.bankRef.trim()))) return null;
  if (!isTransactionReconciled(tx)) return null;

  const years = Array.from(new Set(tx.items.map((item) => item.assessmentYear))).filter(Boolean);
  const mode: 'signed_in' | 'walk_in' = tx.originMode ?? (fallbackAuthenticated ? 'signed_in' : 'walk_in');
  const ownerScope = tx.ownerScope ?? resolveAccountStorageScope(mode === 'signed_in', tx.taxpayerTin);

  return {
    certificateId: `CERT-${tx.transactionRef}`,
    transactionRef: tx.transactionRef,
    challanNumber: isZeroTax ? '' : tx.challanNumber,
    bankRef: isZeroTax ? '' : tx.bankRef,
    createdAt: tx.createdAt,
    paymentChannelMode: isZeroTax ? undefined : tx.paymentChannelMode,
    paymentChannel: isZeroTax ? 'Zero-Tax' : tx.paymentChannel,
    category: tx.category,
    ownerScope,
    taxpayerTin: tx.taxpayerTin,
    taxpayerName: tx.taxpayerName,
    beneficiaryTin: tx.beneficiaryTin,
    beneficiaryName: tx.beneficiaryName,
    giftDate: tx.giftDate && isValidYmd(tx.giftDate) ? tx.giftDate : undefined,
    giftDetails: tx.giftDetails,
    travelDetails: tx.travelDetails,
    items: tx.items.map(enrichCertificateLineProvenance),
    assessmentYears: years.join(', ') || '—',
    totalAmount: tx.totalAmount,
    ...(tx.receiptMobile ? { receiptMobile: tx.receiptMobile } : {}),
    ...(tx.receiptEmail ? { receiptEmail: tx.receiptEmail } : {}),
    ...(tx.nbrNoticeReference ? { nbrNoticeReference: tx.nbrNoticeReference } : {}),
    ...(tx.remarks ? { remarks: tx.remarks } : {}),
    lifecycleMode: mode,
    lifecycleNoteEn:
      mode === 'signed_in'
        ? isZeroTax
          ? 'Signed-in browser preview: Zero-Tax assessment summary linked to current account session (no payment, official challan, or tax credit created).'
          : 'Signed-in browser preview: combined payment certificate linked to current account session ledger (official settlement requires live backend).'
        : isZeroTax
          ? 'Walk-in browser preview: Zero-Tax assessment summary created without financial settlement, official challan, or tax credit.'
          : 'Walk-in browser preview: combined payment certificate created without account login and available for immediate print/download only.',
    lifecycleNoteBn:
      mode === 'signed_in'
        ? isZeroTax
          ? 'লগইন ব্রাউজার প্রিভিউ: শূন্য-কর মূল্যায়ন বিবরণী (কোনো আর্থিক নিষ্পত্তি, সরকারি চালান বা কর ক্রেডিট তৈরি হয়নি)।'
          : 'লগইন ব্রাউজার প্রিভিউ: এই অ্যাকাউন্ট সেশনের সম্মিলিত পেমেন্ট সনদ (সরকারি নিষ্পত্তির জন্য লাইভ ব্যাকএন্ড প্রয়োজন)।'
        : isZeroTax
          ? 'ওয়াক-ইন ব্রাউজার প্রিভিউ: শূন্য-কর মূল্যায়ন বিবরণী — কোনো পেমেন্ট, চালান বা কর ক্রেডিট ইস্যু হয়নি।'
          : 'ওয়াক-ইন ব্রাউজার প্রিভিউ: অ্যাকাউন্ট লগইন ছাড়া তৈরি হয়েছে; তাৎক্ষণিক প্রিন্ট ও ডাউনলোডের জন্য উপলব্ধ।',
  };
}

export function buildCertificatePdfLines(cert: PaymentCertificateRecord): string[] {
  const isZero = cert.paymentChannel === 'Zero-Tax' || cert.totalAmount === 0;
  const challanShow = cert.challanNumber.trim() || 'Not Issued (Zero-Tax Assessment)';
  const bankShow = cert.bankRef.trim() || 'Not Applicable (No Settlement)';
  const modeTag = cert.paymentChannelMode ? `${cert.paymentChannelMode} · ` : '';
  const channelShow = isZero
    ? 'Zero-Tax Assessment (No Payment)'
    : cert.paymentChannel === 'Unavailable'
      ? 'Unavailable (not supplied by backend)'
      : `${modeTag}${cert.paymentChannel}`;
  const lines = [
    isZero
      ? 'SOHOJKOR CITIZEN PORTAL · সহজকর নাগরিক পোর্টাল — ZERO-TAX ASSESSMENT SUMMARY'
      : 'SOHOJKOR CITIZEN PORTAL · সহজকর নাগরিক পোর্টাল — SAMPLE PAYMENT CERTIFICATE',
    isZero
      ? 'Zero-Tax assessment only: No financial settlement, no official challan, and no Tax Credit issued.'
      : 'Illustrative UI preview only. Never official NBR settlement or Tax Credit verification.',
    `Certificate ID: ${cert.certificateId}`,
    `Transaction Ref: ${cert.transactionRef} | Challan: ${challanShow}`,
    `Bank Ref: ${bankShow} | Channel: ${channelShow}`,
    `Date: ${cert.createdAt} | Origin: ${cert.lifecycleMode === 'signed_in' ? 'Signed-In' : 'Walk-In'}`,
    `Payer: ${cert.taxpayerName || 'Walk-In Taxpayer'} (TIN: ${cert.taxpayerTin || 'Walk-In'})`,
  ];
  if (cert.beneficiaryTin) lines.push(`Recipient: ${cert.beneficiaryName ?? 'Recipient'} (TIN: ${cert.beneficiaryTin})`);
  if (cert.giftDate) lines.push(`Date of Gift: ${cert.giftDate}`);
  if (cert.travelDetails) {
    const td = cert.travelDetails;
    const routeMeta = [td.travelMode ?? 'Land', td.departurePort, td.destination, td.travelDate].filter(Boolean).join(' · ');
    lines.push(`Travel Route: ${routeMeta}${td.contactMobile ? ` | Receipt Contact Mobile: ${td.contactMobile}` : ''}`);
    if (td.passengers && td.passengers.length > 0) {
      td.passengers.forEach((p, idx) => {
        const nat = p.passportType === 'BD' ? 'Bangladeshi' : (p.nationality || 'Foreign');
        lines.push(
          `Passenger ${idx + 1}: ${p.passengerName} | Passport: ${p.passportMasked} | Nationality: ${nat} | Mode: ${td.travelMode ?? 'Land'} | Port: ${td.departurePort ?? '-'} | Destination: ${td.destination} | Travel Date: ${td.travelDate ?? '-'} | Age: ${p.ageOnTravelDate} | Amount: BDT ${p.amount.toLocaleString('en-US')}`
        );
      });
    } else {
      const passportShow = td.passportMasked ?? td.passportNumber ?? '—';
      lines.push(`Travel: ${td.passengerName ?? ''} | Passport: ${passportShow} | ${routeMeta}`);
    }
  }
  lines.push(`Assessment Year(s): ${cert.assessmentYears}`);
  cert.items.forEach((item, idx) => {
    const ownerTag = item.taxpayerTin ? ` [${item.taxpayerName ?? ''} ${item.taxpayerTin}]` : '';
    const noteTag = item.remarks ? ` — Note: ${item.remarks}` : '';
    lines.push(
      `Item ${idx + 1}:${ownerTag} [${formatCertificatePdfHeadBadge(item)}] ${item.headNameEn} / ${item.headNameBn} (${item.assessmentYear}) — ৳ ${item.amount.toLocaleString('en-US')}${noteTag}`
    );
  });
  if (cert.remarks) lines.push(`Payment Remarks / Invoice Reference: ${cert.remarks}`);
  lines.push(`Reconciled Sample Total: ৳ ${cert.totalAmount.toLocaleString('en-US')}`);
  return lines;
}

function escapePdfAscii(input: string): string {
  const asciiOnly = input.replace(/[^\x20-\x7E]/g, ' ');
  return asciiOnly.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

export function buildSamplePdfBytes(lines: readonly string[]): Uint8Array {
  const textCommands = [
    'BT',
    '/F1 10 Tf',
    '42 752 Td',
    '15 TL',
    ...lines.map((line, i) => `${i === 0 ? '' : 'T* '}(${escapePdfAscii(line)}) Tj`),
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${textCommands.length} >>\nstream\n${textCommands}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let body = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(body.length);
    body += obj;
  }
  const xrefStart = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    body += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return new TextEncoder().encode(body);
}
