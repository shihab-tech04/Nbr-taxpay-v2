import React from 'react';
import { useTranslation } from 'react-i18next';
export type ProgressiveAccentTone = 'teal' | 'pay' | 'gift';

export interface ProgressiveSummaryLine {
  id: string;
  label: string;
  meta?: string;
  amountText: string;
}

import { amountInTakaWords } from './amountInWords';
import { formatTakaAmount } from './transactionDisplayUtils';

interface SharedPayTaxSummaryBodyProps {
  accentTone: ProgressiveAccentTone;
  v1Layout: boolean;
  summaryMetaBadges: readonly string[];
  summaryLines: readonly ProgressiveSummaryLine[];
  summaryEmptyText: string;
  summaryTotalLabel: string;
  summaryTotalAmount: number;
  summaryTotalValidated: boolean;
  showSummaryTotal?: boolean;
  summaryPendingTotalText?: string;
  summaryFooterNote?: string;
  summaryCustomContent?: React.ReactNode;
  hideLineItemsWhenCustom?: boolean;
}

export const SharedPayTaxSummaryBody: React.FC<SharedPayTaxSummaryBodyProps> = ({
  accentTone,
  v1Layout,
  summaryMetaBadges,
  summaryLines,
  summaryEmptyText,
  summaryTotalLabel,
  summaryTotalAmount,
  summaryTotalValidated,
  showSummaryTotal = true,
  summaryPendingTotalText,
  summaryFooterNote,
  summaryCustomContent,
  hideLineItemsWhenCustom = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const totalDisplay = summaryTotalValidated
    ? `৳ ${formatTakaAmount(summaryTotalAmount)}`
    : (summaryPendingTotalText ?? t('pendingValidationLabel'));
  const totalWords =
    v1Layout && showSummaryTotal && summaryTotalValidated && summaryTotalAmount > 0
      ? amountInTakaWords(summaryTotalAmount, isBn ? 'bn' : 'en')
      : null;

  const badgeTone =
    accentTone === 'gift'
      ? 'bg-[#f6f0fc] dark:bg-purple-950/50 border-[#dfd4ee] dark:border-purple-800 text-[#63438e] dark:text-purple-200'
      : accentTone === 'pay'
        ? 'bg-[#eef4fc] dark:bg-blue-950/50 border-[#cedded] dark:border-blue-800 text-[#2358a5] dark:text-blue-200'
        : 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200';

  const totalTone =
    accentTone === 'gift'
      ? 'text-[#6c3e9e] dark:text-purple-300'
      : accentTone === 'pay'
        ? 'text-[#2358a5] dark:text-blue-300'
        : 'text-teal-700 dark:text-teal-300';

  return (
    <div className={v1Layout ? 'p-4 space-y-3.5 text-sm' : 'space-y-3 text-sm'}>
      {v1Layout && showSummaryTotal && (
        <div className="space-y-1">
          <div className="text-sm text-[#586b84] dark:text-slate-400">{summaryTotalLabel}</div>
          <div
            data-testid="progressive-summary-total"
            className={`font-mono font-bold ${summaryTotalValidated ? `text-[26px] leading-tight ${totalTone}` : 'text-sm text-slate-500 dark:text-slate-400'}`}
          >
            {totalDisplay}
          </div>
          {totalWords && <div className="text-sm text-[#466487] dark:text-slate-300 leading-snug">{totalWords}</div>}
        </div>
      )}

      {summaryMetaBadges.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {summaryMetaBadges.map((badge) => (
            <span key={badge} className={`px-2.5 py-0.5 rounded-md border text-sm font-mono ${badgeTone}`}>
              {badge}
            </span>
          ))}
        </div>
      )}

      {summaryCustomContent}

      {!hideLineItemsWhenCustom && (
        summaryLines.length === 0 ? (
          !summaryCustomContent && (
            <p className="text-sm text-[#61728c] dark:text-slate-400 m-0">{summaryEmptyText}</p>
          )
        ) : (
          <div className="space-y-2 divide-y divide-slate-200/80 dark:divide-slate-700/80 pt-1">
            {summaryLines.map((line) => (
              <div key={line.id} className="pt-2 first:pt-0 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#17243c] dark:text-white break-words">{line.label}</div>
                  {line.meta && <div className="text-sm text-[#5c6d84] dark:text-slate-400 font-mono break-words">{line.meta}</div>}
                </div>
                <strong className="font-mono text-[#17243c] dark:text-white whitespace-nowrap">{line.amountText}</strong>
              </div>
            ))}
          </div>
        )
      )}

      {!v1Layout && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
          <span className="font-bold text-slate-700 dark:text-slate-200">{summaryTotalLabel}</span>
          <strong data-testid="progressive-summary-total" className={`font-mono ${summaryTotalValidated ? `text-base ${totalTone}` : 'text-sm text-slate-500 dark:text-slate-400'}`}>
            {totalDisplay}
          </strong>
        </div>
      )}

      {summaryFooterNote && (
        <p className="text-sm text-[#5c6d84] dark:text-slate-400 pt-2 border-t border-[#dfe7f1] dark:border-slate-800 m-0 leading-relaxed">
          {summaryFooterNote}
        </p>
      )}
    </div>
  );
};
