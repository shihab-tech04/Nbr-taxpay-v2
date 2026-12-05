import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CheckCircle, FileText, RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftFlowStep, GiftStage } from '../giftTaxTypes';

interface GiftTaxModalFooterProps {
  step: GiftFlowStep;
  stage: GiftStage;
  isZeroTax: boolean;
  isAuthenticated?: boolean;
  declaredRole?: GiftDeclaredRole;
  isSubmitting?: boolean;
  submitError?: string;
  onBackStage: () => void;
  onProceedStage1: () => void;
  onProceedStage2: () => void;
  onProceedStage3: () => void;
  onProceedFromPreview: () => void;
  onBackChannel: () => void;
  onConfirmChannel: () => void;
  onViewSampleCertificate?: () => void;
  onBackFromNoTax?: () => void;
  onStartAnother?: () => void;
  onCloseModal?: () => void;
}

export const GiftTaxModalFooter: React.FC<GiftTaxModalFooterProps> = ({
  step,
  stage,
  isZeroTax,
  isAuthenticated = false,
  declaredRole = 'donor',
  isSubmitting = false,
  submitError,
  onBackStage,
  onProceedStage1,
  onProceedStage2,
  onProceedStage3,
  onProceedFromPreview,
  onBackChannel,
  onConfirmChannel,
  onViewSampleCertificate,
  onBackFromNoTax,
  onStartAnother,
  onCloseModal,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  if (step === 'success') return null;

  if (step === 'SIMULATED_NO_TAX') {
    return (
      <>
        <div className="flex flex-wrap items-center gap-2">
          {onViewSampleCertificate && (
            <AppButton actionType="secondary" surface="outlined" geometry="compact" startIcon={<FileText size={15} />} onClick={onViewSampleCertificate} data-testid="gift-tax-sample-certificate-action">
              {isBn ? 'নমুনা সনদ দেখুন' : 'View sample certificate'}
            </AppButton>
          )}
          {onBackFromNoTax && (
            <AppButton actionType="secondary" geometry="compact" startIcon={<ArrowLeft size={15} />} onClick={onBackFromNoTax} data-testid="gift-no-tax-back-btn">
              {isBn ? 'চূড়ান্ত পর্যালোচনায় ফিরুন' : 'Back to Final Preview'}
            </AppButton>
          )}
          {onStartAnother && (
            <AppButton actionType="secondary" surface="outlined" geometry="compact" startIcon={<RotateCcw size={15} />} onClick={onStartAnother} data-testid="gift-no-tax-reset-btn">
              {isBn ? 'নতুন হিসাব শুরু করুন' : 'Start Another Estimate'}
            </AppButton>
          )}
        </div>
        {onCloseModal && (
          <AppButton actionType="primary" geometry="action" onClick={onCloseModal} data-testid="gift-no-tax-close-btn">
            {isBn ? 'বন্ধ করুন' : 'Close'}
          </AppButton>
        )}
      </>
    );
  }

  if (step === 'channel') {
    return (
      <>
        <AppButton actionType="secondary" geometry="action" startIcon={<ArrowLeft size={15} />} onClick={onBackChannel} disabled={isSubmitting}>
          {t('back')}
        </AppButton>
        <AppButton
          actionType="primary"
          geometry="action"
          previewRestricted
          disabled={isSubmitting}
          endIcon={<CheckCircle size={16} />}
          onClick={onConfirmChannel}
          data-testid="confirm-channel-payment-btn"
          sx={{ flex: '1 1 0' }}
        >
          {isSubmitting ? (isBn ? 'জমা হচ্ছে...' : 'Submitting...') : submitError ? (isBn ? 'আবার চেষ্টা করুন' : 'Retry Payment') : t('confirmPayment')}
        </AppButton>
      </>
    );
  }

  if (stage === 1) {
    return (
      <AppButton
        data-testid="gift-stage1-next-btn"
        actionType="primary"
        geometry="action"
        endIcon={<ArrowRight size={16} />}
        onClick={onProceedStage1}
        previewRestricted
      >
        {isBn ? 'দান ও করের তথ্যে এগিয়ে যান' : 'Continue to Gift & Tax Information'}
      </AppButton>
    );
  }

  if (stage === 2) {
    const useFacilitatorCopy = declaredRole === 'facilitator' || isAuthenticated;
    const nextLabel = isZeroTax
      ? (isBn ? 'চূড়ান্ত পর্যালোচনায় এগিয়ে যান' : 'Continue to Final Preview')
      : useFacilitatorCopy
        ? (isBn ? 'সহায়তাকারী ও মন্তব্যের তথ্যে এগিয়ে যান' : 'Continue to Facilitator & Remarks')
        : (isBn ? 'প্রকৃত পেমেন্টকারী ও মন্তব্যে এগিয়ে যান' : 'Continue to Actual Payer & Remarks');

    return (
      <>
        <AppButton actionType="secondary" geometry="action" startIcon={<ArrowLeft size={15} />} onClick={onBackStage}>
          {t('back')}
        </AppButton>
        <AppButton
          data-testid="gift-stage2-next-btn"
          actionType="primary"
          geometry="action"
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedStage2}
          previewRestricted
          sx={{ flex: '1 1 0' }}
        >
          {nextLabel}
        </AppButton>
      </>
    );
  }

  if (stage === 3 && !isZeroTax) {
    return (
      <>
        <AppButton actionType="secondary" geometry="action" startIcon={<ArrowLeft size={15} />} onClick={onBackStage}>
          {t('back')}
        </AppButton>
        <AppButton
          data-testid="gift-stage3-next-btn"
          actionType="primary"
          geometry="action"
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedStage3}
          previewRestricted
          sx={{ flex: '1 1 0' }}
        >
          {isBn ? 'চূড়ান্ত পর্যালোচনায় এগিয়ে যান' : 'Continue to Final Preview'}
        </AppButton>
      </>
    );
  }

  return (
    <>
      <AppButton actionType="secondary" geometry="action" startIcon={<ArrowLeft size={15} />} onClick={onBackStage}>
        {t('back')}
      </AppButton>
      <AppButton
        actionType="primary"
        geometry="action"
        intent={isZeroTax ? 'confirm' : undefined}
        previewRestricted
        endIcon={isZeroTax ? <CheckCircle size={16} /> : <ArrowRight size={16} />}
        onClick={onProceedFromPreview}
        data-testid="gift-proceed-channel-btn"
        sx={{ flex: '1 1 0' }}
      >
        {isZeroTax
          ? (isBn ? 'শূন্য-কর পর্যালোচনা দেখুন' : 'Review Simulated No-Tax Summary')
          : (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel')}
      </AppButton>
    </>
  );
};
