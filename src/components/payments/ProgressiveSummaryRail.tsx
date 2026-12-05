import React, { useCallback, useSyncExternalStore } from 'react';
import { ProgressiveMobileDisclosure } from './ProgressiveMobileDisclosure';
import { SharedPayTaxSummaryBody, type ProgressiveAccentTone, type ProgressiveSummaryLine } from './SharedPayTaxSummaryBody';

function useLgViewportMatch(): boolean | null {
  const subscribe = useCallback((onChange: () => void) => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
    const mql = window.matchMedia('(min-width: 1024px)');
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  const getSnapshot = () => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
    return window.matchMedia('(min-width: 1024px)').matches;
  };
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

interface ProgressiveSummaryRailProps {
  showRail: boolean;
  isEmbedded: boolean;
  railHiddenOnMobile: boolean;
  showDisclosure: boolean;
  splitGridClass: string;
  summaryTitle: string;
  accentTone: ProgressiveAccentTone;
  summaryMetaBadges: readonly string[];
  summaryLines: readonly ProgressiveSummaryLine[];
  summaryEmptyText: string;
  summaryTotalLabel: string;
  summaryTotalAmount: number;
  summaryTotalValidated: boolean;
  showSummaryTotal: boolean;
  summaryPendingTotalText?: string;
  summaryFooterNote?: string;
  summaryCustomContent?: React.ReactNode;
  hideLineItemsWhenCustom: boolean;
  disclosureKey?: string;
  disclosureTitle: string;
  disclosureTotalText: string;
  disclosureContent?: React.ReactNode;
  children: React.ReactNode;
}

export const ProgressiveSummaryRail: React.FC<ProgressiveSummaryRailProps> = ({
  showRail, isEmbedded, railHiddenOnMobile, showDisclosure, splitGridClass, summaryTitle,
  accentTone, summaryMetaBadges, summaryLines, summaryEmptyText, summaryTotalLabel,
  summaryTotalAmount, summaryTotalValidated, showSummaryTotal, summaryPendingTotalText,
  summaryFooterNote, summaryCustomContent, hideLineItemsWhenCustom,
  disclosureKey, disclosureTitle, disclosureTotalText, disclosureContent, children,
}) => {
  const isLgViewport = useLgViewportMatch();
  const mountRail = showRail && (!railHiddenOnMobile || isLgViewport !== false);
  const mountDisclosure = showDisclosure && isLgViewport !== true;

  const summaryBody = (
    <SharedPayTaxSummaryBody
      accentTone={accentTone}
      summaryMetaBadges={summaryMetaBadges}
      summaryLines={summaryLines}
      summaryEmptyText={summaryEmptyText}
      summaryTotalLabel={summaryTotalLabel}
      summaryTotalAmount={summaryTotalAmount}
      summaryTotalValidated={summaryTotalValidated}
      showSummaryTotal={showSummaryTotal}
      summaryPendingTotalText={summaryPendingTotalText}
      summaryFooterNote={summaryFooterNote}
      summaryCustomContent={summaryCustomContent}
      hideLineItemsWhenCustom={hideLineItemsWhenCustom}
    />
  );

  if (showRail) {
    return (
      <>
        <div className={`grid grid-cols-1 ${mountRail ? splitGridClass : ''} items-stretch min-h-full`}>
          <div className="min-w-0 p-4 sm:p-6 bg-citizen-surface dark:bg-slate-900">{children}</div>
          {mountRail && (
            <aside
              data-testid="progressive-modal-summary-rail"
              className={`min-w-0 bg-citizen-surface-subtle dark:bg-slate-900/90 border-t lg:border-t-0 lg:border-l border-citizen-border ${railHiddenOnMobile ? 'hidden lg:flex' : 'flex'} flex-col`}
            >
              <h2 className="min-h-[52px] px-4 py-3.5 m-0 flex items-center text-base font-bold text-citizen-text bg-citizen-surface-subtle dark:bg-slate-800/70 border-b border-citizen-border">
                {summaryTitle}
              </h2>
              {summaryBody}
            </aside>
          )}
        </div>
        {mountDisclosure && (
          <ProgressiveMobileDisclosure
            disclosureKey={disclosureKey}
            title={disclosureTitle}
            totalText={disclosureTotalText}
            totalValidated={summaryTotalValidated}
          >
            {disclosureContent ?? summaryBody}
          </ProgressiveMobileDisclosure>
        )}
      </>
    );
  }

  if (isEmbedded) {
    return (
      <>
        <div className="p-4 sm:p-6 bg-citizen-surface dark:bg-slate-900">{children}</div>
        {mountDisclosure && (
          <ProgressiveMobileDisclosure
            disclosureKey={disclosureKey}
            title={disclosureTitle}
            totalText={disclosureTotalText}
            totalValidated={summaryTotalValidated}
          >
            {disclosureContent ?? summaryBody}
          </ProgressiveMobileDisclosure>
        )}
      </>
    );
  }

  return <div className="min-w-0">{children}</div>;
};
