import React, { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../design-system/buttons';
import { AppDialog } from '../../design-system/modals';
import { registerPaymentModalActivity } from '../../shared/paymentModalActivity';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { useOptionalPreferences } from '../../shared/PreferencesContext';
import type { UserGuideId } from '../../shared/publicContent';
import { ContextualGuideLink } from '../ContextualGuideLink';
import { ProgressiveSummaryRail } from './ProgressiveSummaryRail';
import type { ProgressiveAccentTone, ProgressiveSummaryLine } from './SharedPayTaxSummaryBody';
import { formatTakaAmount } from './transactionDisplayUtils';

export type { ProgressiveSummaryLine };

export type ProgressiveModalVariant = 'chooser' | 'embedded' | 'result';
export type DesktopRailMode = 'identity' | 'calculation' | 'none';
export type MobileSummaryMode = 'disclosure' | 'none';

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
  helpGuideId?: UserGuideId;
  modalVariant?: ProgressiveModalVariant;
  accentTone?: ProgressiveAccentTone;
  progressCurrent?: number;
  progressTotal?: number;
  showSummaryRail?: boolean;
  desktopRailMode?: DesktopRailMode;
  mobileSummaryMode?: MobileSummaryMode;
  disclosureKey?: string;
  disclosureTitle?: string;
  disclosureTotalText?: string;
  disclosureContent?: React.ReactNode;
  splitGridClass?: string;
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
  summaryPendingTotalText, summaryFooterNote, summaryCustomContent, helpGuideId,
  modalVariant = 'embedded', accentTone = 'pay', progressCurrent, progressTotal,
  showSummaryRail = true, desktopRailMode, mobileSummaryMode, disclosureKey, disclosureTitle, disclosureTotalText,
  disclosureContent, splitGridClass = 'lg:grid-cols-[minmax(0,1.5fr)_minmax(270px,0.95fr)]',
  hideLineItemsWhenCustom = false, footerActions, fullHeightMobile = false, previewLockBody = PUBLIC_PREVIEW, children,
}) => {
  const { i18n } = useTranslation();
  const prefs = useOptionalPreferences();
  const isBn = i18n.language === 'bn';
  useLayoutEffect(() => (open ? registerPaymentModalActivity() : undefined), [open]);
  const handleToggleLanguage = () => {
    const next = isBn ? 'en' : 'bn';
    if (prefs) prefs.setLanguage(next);
    else void i18n.changeLanguage(next);
  };

  const isEmbedded = modalVariant === 'embedded';
  const resolvedDesktopRail: DesktopRailMode =
    modalVariant === 'chooser' ? 'none' : (desktopRailMode ?? (showSummaryRail ? 'calculation' : 'none'));
  const resolvedMobileSummary: MobileSummaryMode =
    modalVariant === 'chooser'
      ? 'none'
      : (mobileSummaryMode ?? (resolvedDesktopRail === 'calculation' ? 'disclosure' : 'none'));

  const showRail = resolvedDesktopRail !== 'none';
  const showDisclosure = resolvedMobileSummary === 'disclosure';
  const railHiddenOnMobile = resolvedDesktopRail === 'calculation' && showDisclosure;
  const resolvedDisclosureTitle = disclosureTitle ?? (isBn ? 'পেমেন্টের হিসাব' : 'Payment calculation');
  const resolvedDisclosureTotal =
    disclosureTotalText ?? (summaryTotalValidated ? `৳ ${formatTakaAmount(summaryTotalAmount)}` : '—');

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
            type="button" actionType="secondary" geometry="compact" size="medium"
            title={isBn ? 'ভাষা পরিবর্তন করুন (EN/BN)' : 'Switch Language (EN/BN)'}
            aria-label={isBn ? 'ভাষা পরিবর্তন করুন — English' : 'Switch Language (EN/BN) — Bangla'}
            data-testid="progressive-lang-switch" onClick={handleToggleLanguage}
            sx={{ minHeight: 44, minWidth: 44, px: 2, py: 1, borderRadius: '8px', fontSize: '0.875rem' }}
          >
            {isBn ? 'EN' : 'বাংলা'}
          </AppButton>
        </div>
      }
      title={<h1 className="flex items-start gap-2 min-w-0 max-w-full text-base sm:text-lg font-semibold text-citizen-text m-0">{icon && <span className="shrink-0 mt-0.5 inline-flex">{icon}</span>}<span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{title}</span></h1>}
      subtitle={stepIndicator ? `${stepIndicator} · ${subtitle}` : subtitle}
    >
      <ProgressiveSummaryRail
        showRail={showRail}
        isEmbedded={isEmbedded}
        railHiddenOnMobile={railHiddenOnMobile}
        showDisclosure={showDisclosure}
        splitGridClass={splitGridClass}
        summaryTitle={summaryTitle}
        accentTone={accentTone}
        summaryMetaBadges={summaryMetaBadges}
        summaryLines={summaryLines}
        summaryEmptyText={summaryEmptyText}
        summaryTotalLabel={summaryTotalLabel}
        summaryTotalAmount={summaryTotalAmount}
        summaryTotalValidated={summaryTotalValidated}
        showSummaryTotal={showSummaryTotal && resolvedDesktopRail !== 'identity'}
        summaryPendingTotalText={summaryPendingTotalText}
        summaryFooterNote={summaryFooterNote}
        summaryCustomContent={summaryCustomContent}
        hideLineItemsWhenCustom={hideLineItemsWhenCustom}
        disclosureKey={disclosureKey}
        disclosureTitle={resolvedDisclosureTitle}
        disclosureTotalText={resolvedDisclosureTotal}
        disclosureContent={disclosureContent}
      >
        {children}
      </ProgressiveSummaryRail>
    </AppDialog>
  );
};
