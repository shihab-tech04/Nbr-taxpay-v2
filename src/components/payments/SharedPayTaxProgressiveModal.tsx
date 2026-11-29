import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppDialog } from '../../design-system/modals';
import { useOptionalPreferences } from '../../shared/PreferencesContext';
import type { UserGuideId } from '../../shared/publicContent';
import { ContextualGuideLink } from '../ContextualGuideLink';
import {
  SharedPayTaxSummaryBody,
  type ProgressiveAccentTone,
  type ProgressiveSummaryLine,
} from './SharedPayTaxSummaryBody';

export type { ProgressiveSummaryLine };

export type ProgressiveModalVariant = 'legacy' | 'chooser' | 'embedded' | 'result';

export interface SharedPayTaxProgressiveModalProps {
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  backLabel?: string;
  closeLabel?: string;
  disablePortal?: boolean;
  isDirty?: boolean;
  confirmCloseMessage?: string;
  onSaveDraft?: () => void;
  dirtyCancelLabel?: string;
  icon?: React.ReactNode;
  title: string;
  subtitle: string;
  stepIndicator: string;
  summaryTitle: string;
  summaryMetaBadges?: readonly string[];
  summaryLines: readonly ProgressiveSummaryLine[];
  summaryEmptyText: string;
  summaryTotalLabel: string;
  summaryTotalAmount: number;
  summaryTotalValidated?: boolean;
  summaryPendingTotalText?: string;
  summaryFooterNote?: string;
  summaryCustomContent?: React.ReactNode;
  helpGuideId?: UserGuideId;
  modalVariant?: ProgressiveModalVariant;
  accentTone?: ProgressiveAccentTone;
  progressCurrent?: number;
  progressTotal?: number;
  showSummaryRail?: boolean;
  hideLineItemsWhenCustom?: boolean;
  children: React.ReactNode;
}

export const SharedPayTaxProgressiveModal: React.FC<SharedPayTaxProgressiveModalProps> = ({
  open, onClose, onBack, backLabel, closeLabel, disablePortal = true, isDirty = false, confirmCloseMessage,
  onSaveDraft, dirtyCancelLabel, icon, title, subtitle, stepIndicator, summaryTitle, summaryMetaBadges = [],
  summaryLines, summaryEmptyText, summaryTotalLabel, summaryTotalAmount, summaryTotalValidated = true,
  summaryPendingTotalText, summaryFooterNote, summaryCustomContent, helpGuideId,
  modalVariant = 'legacy', accentTone = 'teal', progressCurrent, progressTotal,
  showSummaryRail = true, hideLineItemsWhenCustom = false, children,
}) => {
  const { t, i18n } = useTranslation();
  const prefs = useOptionalPreferences();
  const isBn = i18n.language === 'bn';
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const handleToggleLanguage = () => {
    const next = isBn ? 'en' : 'bn';
    if (prefs) prefs.setLanguage(next);
    else void i18n.changeLanguage(next);
  };

  const isLegacy = modalVariant === 'legacy';
  const isEmbedded = modalVariant === 'embedded';
  const totalDisplay = summaryTotalValidated
    ? `৳ ${summaryTotalAmount.toLocaleString()}`
    : (summaryPendingTotalText ?? t('pendingValidationLabel'));

  const geometryClass =
    modalVariant === 'chooser'
      ? '!max-w-[720px] w-full max-h-[min(90dvh,780px)]'
      : modalVariant === 'result'
        ? '!max-w-[760px] w-full max-h-[min(90dvh,860px)]'
        : isEmbedded
          ? '!max-w-[1160px] w-full max-h-[min(90dvh,860px)]'
          : '!max-w-[1040px] w-full max-sm:!m-2 max-sm:!w-[calc(100%-16px)]';

  const progressBar =
    isEmbedded && progressCurrent && progressTotal && progressTotal > 0
      ? {
          percent: (progressCurrent / progressTotal) * 100,
          barColorClass: accentTone === 'gift' ? 'bg-[#8251b4]' : 'bg-[#2d5eac]',
          label: stepIndicator,
        }
      : undefined;

  const badgeClass =
    accentTone === 'gift'
      ? 'bg-[#f6f0fc] dark:bg-purple-950/60 text-[#6c3e9e] dark:text-purple-200'
      : accentTone === 'pay'
        ? 'bg-[#eef4fc] dark:bg-blue-950/60 text-[#2358a5] dark:text-blue-200'
        : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300';

  const summaryBody = (
    <SharedPayTaxSummaryBody
      accentTone={accentTone}
      v1Layout={!isLegacy}
      summaryMetaBadges={summaryMetaBadges}
      summaryLines={summaryLines}
      summaryEmptyText={summaryEmptyText}
      summaryTotalLabel={summaryTotalLabel}
      summaryTotalAmount={summaryTotalAmount}
      summaryTotalValidated={summaryTotalValidated}
      summaryPendingTotalText={summaryPendingTotalText}
      summaryFooterNote={summaryFooterNote}
      summaryCustomContent={summaryCustomContent}
      hideLineItemsWhenCustom={hideLineItemsWhenCustom}
    />
  );

  return (
    <AppDialog
      open={open} onClose={onClose} onBack={onBack} disablePortal={disablePortal} maxWidth={isLegacy ? 'lg' : false}
      fullWidth focusStepKey={stepIndicator} responsiveBottomSheet={!isLegacy} fullHeightMobile={isEmbedded && showSummaryRail}
      headerVariant={isLegacy ? 'default' : 'v1'} progressBar={progressBar}
      contentClassName={isEmbedded ? 'p-0' : isLegacy ? 'p-6' : 'p-5 sm:p-6'}
      backLabel={backLabel ?? (isBn ? 'পেছনে যান' : 'Back')} closeLabel={closeLabel ?? (isBn ? 'বন্ধ করুন' : 'Close')}
      isDirty={isDirty} confirmCloseMessage={confirmCloseMessage} onSaveDraft={onSaveDraft} dirtyCancelLabel={dirtyCancelLabel}
      id="shared-pay-tax-modal" className={geometryClass}
      headerActions={
        <div className="inline-flex items-center gap-1.5">
          {helpGuideId && <ContextualGuideLink guide={helpGuideId} />}
          <AppButton
            type="button" actionType="secondary" geometry="compact" size="medium" title="Switch Language (EN/BN)"
            aria-label={isBn ? 'Switch Language (EN/BN) — English' : 'Switch Language (EN/BN) — Bangla'}
            data-testid="progressive-lang-switch" onClick={handleToggleLanguage}
            sx={{ minHeight: 36, minWidth: 0, px: 1.25, py: 0.25, borderRadius: '8px', fontSize: '0.875rem' }}
          >
            {isBn ? 'EN' : 'বাংলা'}
          </AppButton>
        </div>
      }
      title={<h1 className="inline-flex items-center gap-2 text-base sm:text-lg font-bold text-[#17243c] dark:text-white m-0">{icon}<span>{title}</span></h1>}
      subtitle={
        <span className="inline-flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className={`px-2 py-0.5 rounded font-semibold font-mono text-sm ${badgeClass}`}>{stepIndicator}</span>
          <span>{subtitle}</span>
        </span>
      }
    >
      {isLegacy ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start">
            <div className="min-w-0">{children}</div>
            <aside data-testid="progressive-modal-summary-rail" className="hidden lg:block sticky top-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2">{summaryTitle}</h2>
              {summaryBody}
            </aside>
          </div>
          <div data-testid="progressive-modal-mobile-footer" className="lg:hidden sticky -bottom-6 -mx-6 mt-6 px-4 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 z-10 space-y-3 shadow-[0_-6px_18px_rgba(15,23,42,0.08)]">
            {mobileExpanded && <div data-testid="progressive-mobile-summary-expanded" className="pb-2 border-b border-slate-200 dark:border-slate-800">{summaryBody}</div>}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm text-slate-500 dark:text-slate-400 truncate">{summaryTotalLabel}</div>
                <div data-testid="progressive-mobile-summary-total" className={`font-bold font-mono ${summaryTotalValidated ? 'text-base text-teal-700 dark:text-teal-300' : 'text-sm text-slate-500 dark:text-slate-400'}`}>{totalDisplay}</div>
              </div>
              <AppButton type="button" actionType="secondary" surface="soft" size="medium" data-testid="mobile-summary-toggle" endIcon={mobileExpanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />} onClick={() => setMobileExpanded((prev) => !prev)} sx={{ minHeight: 36, px: 1.5, py: 0.5 }}>
                {isBn ? (mobileExpanded ? 'সারাংশ লুকান' : 'সারাংশ') : (mobileExpanded ? 'Hide Summary' : 'Summary')}
              </AppButton>
            </div>
          </div>
        </>
      ) : isEmbedded && showSummaryRail ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(270px,0.95fr)] items-stretch min-h-full">
          <div className="min-w-0 p-4 sm:p-6 bg-white dark:bg-slate-900">{children}</div>
          <aside data-testid="progressive-modal-summary-rail" className="min-w-0 bg-[#f7faff] dark:bg-slate-900/90 border-t lg:border-t-0 lg:border-l border-[#e2e6eb] dark:border-slate-800 flex flex-col">
            <h2 className="min-h-[52px] px-4 py-3.5 m-0 flex items-center text-base font-bold text-[#22354d] dark:text-slate-100 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#dfe7f1] dark:border-slate-800">
              {summaryTitle}
            </h2>
            {summaryBody}
          </aside>
        </div>
      ) : isEmbedded ? (
        <div className="p-4 sm:p-6 bg-white dark:bg-slate-900">{children}</div>
      ) : (
        <div className="min-w-0">{children}</div>
      )}
    </AppDialog>
  );
};
