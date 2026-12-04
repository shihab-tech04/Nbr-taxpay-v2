import React from 'react';
import type { Language } from '../../types/tax';
import { amountInTakaWords } from './amountInWords';

export interface PaymentReviewDetailsProps {
  language: Language;
  title?: string;
  editLabel?: string;
  onEdit?: () => void;
  actions?: React.ReactNode;
  testId?: string;
  children: React.ReactNode;
}

export const PaymentReviewDetails: React.FC<PaymentReviewDetailsProps> = ({
  language,
  title,
  actions,
  testId = 'payment-review-details',
  children,
}) => (
  <section
    data-testid={testId}
    aria-label={title ?? (language === 'bn' ? 'পেমেন্টের বিবরণ' : 'Payment details')}
    className="rounded-xl border border-[#dbe3ef] bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900"
  >
    <div className="min-h-[48px] px-4 py-2.5 bg-[#fafbfc] border-b border-[#e2e7ec] flex flex-wrap items-center justify-between gap-2 dark:bg-slate-800/70 dark:border-slate-800">
      <h3 className="text-base font-bold text-[#17243c] m-0 dark:text-white">
        {title ?? (language === 'bn' ? 'পেমেন্টের বিবরণ' : 'Payment details')}
      </h3>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
    <div className="divide-y divide-[#e4eaf3] dark:divide-slate-800">{children}</div>
  </section>
);

export interface PaymentReviewTotalProps {
  language: Language;
  amount: number | null;
  label?: string;
  formattedValue?: string;
  helperText?: string;
  testId?: string;
  amountTestId?: string;
  inWordsTestId?: string;
}

export const PaymentReviewTotal: React.FC<PaymentReviewTotalProps> = ({
  language,
  amount,
  label,
  formattedValue,
  helperText,
  testId = 'payment-review-total',
  amountTestId,
  inWordsTestId,
}) => {
  const inWords = amountInTakaWords(amount, language);
  const displayAmount =
    formattedValue ??
    (amount === null
      ? '৳ —'
      : `৳ ${amount.toLocaleString(language === 'bn' ? 'bn-BD' : 'en-BD')}`);

  return (
    <div
      data-testid={testId}
      className="px-4 sm:px-5 py-3.5 border-t border-[#e2e7ec] bg-white space-y-1 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <strong className="text-sm font-bold text-[#23374d] dark:text-slate-200">
          {label ?? (language === 'bn' ? 'মোট পেমেন্ট' : 'Payment total')}
        </strong>
        <output
          data-testid={amountTestId}
          aria-live="polite"
          className="text-[23px] font-bold font-mono text-[#1b3550] dark:text-white"
        >
          {displayAmount}
        </output>
      </div>
      {inWords ? (
        <p data-testid={inWordsTestId} className="text-sm text-[#5f6f82] m-0 dark:text-slate-300">
          {inWords}
        </p>
      ) : null}
      {helperText ? (
        <p className="text-sm text-[#506176] m-0 dark:text-slate-400">{helperText}</p>
      ) : null}
    </div>
  );
};
