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
    showSummaryTotal && summaryTotalValidated && summaryTotalAmount > 0
      ? amountInTakaWords(summaryTotalAmount, isBn ? 'bn' : 'en')
      : null;

  const badgeTone =
    accentTone === 'gift'
      ? 'bg-citizen-gift-light border-citizen-gift-border text-citizen-gift-dark'
      : 'bg-citizen-primary-light border-citizen-border text-citizen-primary-dark dark:text-blue-200';

  const totalTone =
    accentTone === 'gift'
      ? 'text-citizen-gift-dark'
      : 'text-citizen-primary-dark dark:text-blue-300';

  return (
    <div className="p-4 space-y-3.5 text-sm">
      {showSummaryTotal && (
        <div className="space-y-1">
          <div className="text-sm text-citizen-muted">{summaryTotalLabel}</div>
          <div
            data-testid="progressive-summary-total"
            className={`font-mono font-bold ${summaryTotalValidated ? `text-[26px] leading-tight ${totalTone}` : 'text-sm text-citizen-muted'}`}
          >
            {totalDisplay}
          </div>
          {totalWords && <div className="text-sm text-citizen-muted leading-snug">{totalWords}</div>}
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
            <p className="text-sm text-citizen-muted m-0">{summaryEmptyText}</p>
          )
        ) : (
          <div className="space-y-2 divide-y divide-citizen-border pt-1">
            {summaryLines.map((line) => (
              <div key={line.id} className="pt-2 first:pt-0 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-citizen-text break-words">{line.label}</div>
                  {line.meta && <div className="text-sm text-citizen-muted font-mono break-words">{line.meta}</div>}
                </div>
                <strong className="font-mono text-citizen-text whitespace-nowrap">{line.amountText}</strong>
              </div>
            ))}
          </div>
        )
      )}

      {summaryFooterNote && (
        <p className="text-sm text-citizen-muted pt-2 border-t border-citizen-border m-0 leading-relaxed">
          {summaryFooterNote}
        </p>
      )}
    </div>
  );
};
