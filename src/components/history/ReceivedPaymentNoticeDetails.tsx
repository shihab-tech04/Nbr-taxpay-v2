import React from 'react';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import { maskTinForDisplay } from '../../shared/tinDisplay';

interface ReceivedPaymentNoticeDetailsProps {
  entry: ReceivedPaymentEntry;
  isBn: boolean;
  variant?: 'notice' | 'report';
}

function formatDhakaTimestamp(value: string, isBn: boolean): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value || '—';
  return new Intl.DateTimeFormat(isBn ? 'bn-BD' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Dhaka',
  }).format(date);
}

function getNoticePaymentStatus(entry: ReceivedPaymentEntry, isBn: boolean): string {
  const status = entry.redactedTransaction.status;
  if (status === 'Completed') return isBn ? 'সম্পন্ন (নমুনা)' : 'Completed (recorded)';
  if (status === 'Pending') return isBn ? 'অপেক্ষমাণ' : 'Pending';
  return isBn ? 'নথিভুক্ত — নিষ্পত্তি নিশ্চিত নয়' : 'Recorded — settlement not confirmed';
}

export const ReceivedPaymentNoticeDetails: React.FC<ReceivedPaymentNoticeDetailsProps> = ({
  entry,
  isBn,
  variant = 'notice',
}) => {
  const dateTimeText = formatDhakaTimestamp(entry.createdAt, isBn);
  const taxType = isBn ? entry.headSummaryBn : entry.headSummaryEn;
  const assessmentYear = entry.assessmentYears.join(', ') || '—';
  const amountText = `৳ ${entry.allocatedAmount.toLocaleString()}`;
  const maskedTin = maskTinForDisplay(entry.payerTin);
  const facilitatedBy = entry.payerName ? `${entry.payerName} (${maskedTin})` : maskedTin;
  const statusText = getNoticePaymentStatus(entry, isBn);

  if (variant === 'report') {
    return (
      <div className="space-y-2" data-testid="received-payment-notice-details">
        <dl className="divide-y divide-slate-200 dark:divide-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
          <div className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-2">
            <dt className="text-slate-500">{isBn ? 'পেমেন্ট রেফারেন্স নম্বর' : 'Payment reference number'}</dt>
            <dd className="font-mono font-semibold text-slate-900 dark:text-white break-all">
              {entry.originalTransactionRef}
              {entry.challanNumber ? <span className="block text-sm font-normal text-slate-500">{entry.challanNumber}</span> : null}
            </dd>
          </div>
          <div className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-2">
            <dt className="text-slate-500">{isBn ? 'পেমেন্টের তারিখ ও সময়' : 'Payment date and time'}</dt>
            <dd><time dateTime={entry.createdAt}>{dateTimeText}</time></dd>
          </div>
          <div className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-2">
            <dt className="text-slate-500">{isBn ? 'করের ধরন' : 'Tax type'}</dt>
            <dd className="text-slate-800 dark:text-slate-200">{taxType}</dd>
          </div>
          <div className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-2">
            <dt className="text-slate-500">{isBn ? 'করবর্ষ' : 'Assessment Year'}</dt>
            <dd className="font-mono">{assessmentYear}</dd>
          </div>
          <div className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-2">
            <dt className="text-slate-500">{isBn ? 'পেমেন্টের পরিমাণ' : 'Payment amount'}</dt>
            <dd className="font-mono font-bold text-[#2c5ead] dark:text-blue-400">{amountText}</dd>
          </div>
          <div className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-2">
            <dt className="text-slate-500">{isBn ? 'যার মাধ্যমে পরিশোধ করা হয়েছে' : 'Facilitated by'}</dt>
            <dd className="font-medium text-slate-800 dark:text-slate-200">{facilitatedBy}</dd>
          </div>
        </dl>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          <strong>{isBn ? 'পেমেন্টের অবস্থা' : 'Payment status'}:</strong> {statusText}
        </p>
      </div>
    );
  }

  return (
    <dl
      data-testid="received-payment-notice-details"
      className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-2.5 sm:p-3 text-sm"
    >
      <div className="col-span-2"><dt className="text-slate-500">{isBn ? 'যার মাধ্যমে পরিশোধ করা হয়েছে' : 'Facilitated by'}</dt><dd className="font-medium text-slate-900 dark:text-white">{facilitatedBy}</dd></div>
      <div><dt className="text-slate-500">{isBn ? 'করের ধরন' : 'Tax type'}</dt><dd className="text-slate-800 dark:text-slate-200">{taxType}</dd></div>
      <div><dt className="text-slate-500">{isBn ? 'করবর্ষ' : 'Assessment Year'}</dt><dd className="font-mono">{assessmentYear}</dd></div>
      <div><dt className="text-slate-500">{isBn ? 'পেমেন্টের পরিমাণ' : 'Payment amount'}</dt><dd className="font-mono font-bold text-[#2c5ead] dark:text-blue-400"><span data-testid="received-notice-amount" className="text-lg sm:text-xl font-semibold tabular-nums">{amountText}</span></dd></div>
      <div><dt className="text-slate-500">{isBn ? 'তারিখ ও সময়' : 'Date and time'}</dt><dd><time dateTime={entry.createdAt}>{dateTimeText}</time></dd></div>
      <div className="col-span-2 sm:col-span-1"><dt className="text-slate-500">{isBn ? 'পেমেন্ট রেফারেন্স নম্বর' : 'Payment reference number'}</dt><dd className="font-mono break-all">{entry.originalTransactionRef}</dd></div>
      <div className="col-span-2 sm:col-span-1"><dt className="text-slate-500">{isBn ? 'পেমেন্টের অবস্থা' : 'Payment status'}</dt><dd><span data-testid="received-notice-status" className="mt-0.5 inline-flex max-w-full rounded-full border border-slate-300 dark:border-slate-600 px-2.5 py-0.5 text-sm font-medium text-slate-800 dark:text-slate-100">{statusText}</span></dd></div>
    </dl>
  );
};
