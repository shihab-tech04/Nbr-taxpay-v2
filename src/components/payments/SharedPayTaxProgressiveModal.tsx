import React, { useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppDialog } from '../../design-system/modals';
import { registerPaymentModalActivity } from '../../shared/paymentModalActivity';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { useOptionalPreferences } from '../../shared/PreferencesContext';
import type { UserGuideId } from '../../shared/publicContent';
import { ContextualGuideLink } from '../ContextualGuideLink';
import {
  SharedPayTaxSummaryBody,
  type ProgressiveAccentTone,
  type ProgressiveSummaryLine,
} from './SharedPayTaxSummaryBody';
import { formatTakaAmount } from './transactionDisplayUtils';

export type { ProgressiveSummaryLine };

export type ProgressiveModalVariant = 'chooser' | 'embedded' | 'result';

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
  showSummaryTotal?: boolean;
  summaryPendingTotalText?: string;
  summaryFooterNote?: string;
  summaryCustomContent?: React.ReactNode;
  mobileSummaryExtra?: React.ReactNode;
  helpGuideId?: UserGuideId;
  modalVariant?: ProgressiveModalVariant;
  accentTone?: ProgressiveAccentTone;
  progressCurrent?: number;
  progressTotal?: number;
  showSummaryRail?: boolean;
  hideLineItemsWhenCustom?: boolean;
  footerActions?: React.ReactNode;
  fullHeightMobile?: boolean;
  previewLockBody?: boolean;
  children: React.ReactNode;
}

export const SharedPayTaxProgressiveModal: React.FC<SharedPayTaxProgressiveModalProps> = ({
  open, onClose, onBack, backLabel, closeLabel, disablePortal = true, isDirty = false, confirmCloseMessage,
  onSaveDraft, dirtyCancelLabel, icon, title, subtitle, stepIndicator, summaryTitle, summaryMetaBadges = [],
  summaryLines, summaryEmptyText, summaryTotalLabel, summaryTotalAmount, summaryTotalValidated = true, showSummaryTotal = true,
  summaryPendingTotalText, summaryFooterNote, summaryCustomContent, mobileSummaryExtra, helpGuideId,
  modalVariant = 'embedded', accentTone = 'pay', progressCurrent, progressTotal,
  showSummaryRail = true, hideLineItemsWhenCustom = false, footerActions, fullHeightMobile = false, previewLockBody = PUBLIC_PREVIEW, children,
}) => {
  const { t, i18n } = useTranslation();
  const prefs = useOptionalPreferences();
  const isBn = i18n.language === 'bn';
  const [mobileExpanded, setMobileExpanded] = useState(false);
  useLayoutEffect(() => (open ? registerPaymentModalActivity() : undefined), [open]);
  const handleToggleLanguage = () => {
    const next = isBn ? 'en' : 'bn';
    if (prefs) prefs.setLanguage(next);
    else void i18n.changeLanguage(next);
  };

  const isEmbedded = modalVariant === 'embedded';
  const showRail = modalVariant !== 'chooser' && showSummaryRail;
  const totalDisplay = summaryTotalValidated
    ? `৳ ${formatTakaAmount(summaryTotalAmount)}`
    : (summaryPendingTotalText ?? t('pendingValidationLabel'));

  const geometryClass =
    modalVariant === 'chooser'
      ? '!max-w-[720px] w-full max-h-[min(90dvh,780px)]'
      : modalVariant === 'result'
        ? '!max-w-[760px] w-full max-h-[calc(100dvh-32px)]'
        : '!max-w-[1160px] w-full max-h-[min(92dvh,950px)]';

  const progressBar =
    isEmbedded && progressCurrent && progressTotal && progressTotal > 0
      ? {
          current: progressCurrent,
          total: progressTotal,
          percent: (progressCurrent / progressTotal) * 100,
          barColorClass: accentTone === 'gift' ? 'bg-citizen-gift' : 'bg-taxpay-primary',
          label: stepIndicator,
        }
      : undefined;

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

  const mobileSummaryFooter = (
    <div data-testid="progressive-modal-mobile-footer" className="lg:hidden sticky bottom-0 px-4 py-3 bg-citizen-surface-subtle dark:bg-slate-900 border-t border-citizen-border z-10 space-y-3 shadow-[0_-6px_18px_rgba(15,23,42,0.08)]">
      {!mobileExpanded && mobileSummaryExtra && <div className="pb-2 border-b border-citizen-border">{mobileSummaryExtra}</div>}
      {mobileExpanded && <div data-testid="progressive-mobile-summary-expanded" className="pb-2 border-b border-citizen-border">{summaryBody}</div>}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm text-citizen-muted truncate">{summaryTotalLabel}</div>
          <div data-testid="progressive-mobile-summary-total" className={`font-bold font-mono ${summaryTotalValidated ? 'text-base text-citizen-primary-dark dark:text-blue-300' : 'text-sm text-citizen-muted'}`}>{totalDisplay}</div>
        </div>
        <AppButton type="button" actionType="secondary" surface="soft" size="medium" data-testid="mobile-summary-toggle" endIcon={mobileExpanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />} onClick={() => setMobileExpanded((prev) => !prev)} sx={{ minHeight: 44, px: 2, py: 1, borderRadius: '8px', fontSize: '0.875rem' }}>
          {isBn ? (mobileExpanded ? 'সারাংশ লুকান' : 'সারাংশ') : (mobileExpanded ? 'Hide Summary' : 'Summary')}
        </AppButton>
      </div>
    </div>
  );

  return (
    <AppDialog
      open={open} onClose={onClose} onBack={onBack} disablePortal={disablePortal} maxWidth={false}
      fullWidth focusStepKey={stepIndicator} responsiveBottomSheet fullHeightMobile={fullHeightMobile}
      headerVariant="v1" progressBar={progressBar} previewLockBody={previewLockBody}
      contentClassName={showRail || isEmbedded ? 'p-0' : 'p-5 sm:p-6'}
      actions={footerActions}
      backLabel={backLabel ?? (isBn ? 'পেছনে যান' : 'Back')} closeLabel={closeLabel ?? (isBn ? 'বন্ধ করুন' : 'Close')}
      isDirty={isDirty} confirmCloseMessage={confirmCloseMessage} onSaveDraft={onSaveDraft} dirtyCancelLabel={dirtyCancelLabel}
      id="shared-pay-tax-modal" className={geometryClass}
      headerActions={
        <div className="inline-flex items-center gap-2">
          {helpGuideId && <ContextualGuideLink guide={helpGuideId} />}
          <AppButton
            type="button" actionType="secondary" geometry="compact" size="medium" title="Switch Language (EN/BN)"
            aria-label={isBn ? 'Switch Language (EN/BN) — English' : 'Switch Language (EN/BN) — Bangla'}
            data-testid="progressive-lang-switch" onClick={handleToggleLanguage}
            sx={{ minHeight: 44, minWidth: 44, px: 2, py: 1, borderRadius: '8px', fontSize: '0.875rem' }}
          >
            {isBn ? 'EN' : 'বাংলা'}
          </AppButton>
        </div>
      }
      title={<h1 className="flex items-start gap-2 min-w-0 max-w-full text-base sm:text-lg font-bold text-citizen-text m-0">{icon && <span className="shrink-0 mt-0.5 inline-flex">{icon}</span>}<span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{title}</span></h1>}
      subtitle={stepIndicator ? `${stepIndicator} · ${subtitle}` : subtitle}
    >
      {showRail ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(270px,0.95fr)] items-stretch min-h-full">
            <div className="min-w-0 p-4 sm:p-6 bg-citizen-surface dark:bg-slate-900">{children}</div>
            <aside data-testid="progressive-modal-summary-rail" className="min-w-0 bg-citizen-surface-subtle dark:bg-slate-900/90 border-t lg:border-t-0 lg:border-l border-citizen-border flex flex-col">
              <h2 className="min-h-[52px] px-4 py-3.5 m-0 flex items-center text-base font-bold text-citizen-text bg-citizen-surface-subtle dark:bg-slate-800/70 border-b border-citizen-border">
                {summaryTitle}
              </h2>
              {summaryBody}
            </aside>
          </div>
          {mobileSummaryFooter}
        </>
      ) : isEmbedded ? (
        <div className="p-4 sm:p-6 bg-citizen-surface dark:bg-slate-900">{children}</div>
      ) : (
        <div className="min-w-0">{children}</div>
      )}
    </AppDialog>
  );
};
