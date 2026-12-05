import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { AllTaxStep } from '../allTaxFlowUtils';

interface AllTaxModalFooterProps {
  step: AllTaxStep;
  isAuthenticated: boolean;
  isSubmitting?: boolean;
  submitError?: string;
  onSaveDraft: () => void;
  onProceedToHeads: () => void;
  onProceedToPreview: () => void;
  onBackToHeads: () => void;
  onProceedToChannel: () => void;
  onBackToPreview: () => void;
  onConfirmPayment: () => void;
}

export const AllTaxModalFooter: React.FC<AllTaxModalFooterProps> = ({
  step,
  isAuthenticated,
  isSubmitting = false,
  submitError,
  onSaveDraft,
  onProceedToHeads,
  onProceedToPreview,
  onBackToHeads,
  onProceedToChannel,
  onBackToPreview,
  onConfirmPayment,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  if (step === 'taxpayer') {
    return (
      <AppButton
        data-testid="alltax-continue-heads-btn"
        actionType="primary"
        geometry="action"
        endIcon={<ArrowRight size={16} />}
        onClick={onProceedToHeads}
      >
        {isBn ? 'কর খাত নির্বাচনে এগিয়ে যান' : 'Continue to Payment Head'}
      </AppButton>
    );
  }

  if (step === 'heads') {
    return (
      <>
        {isAuthenticated && (
          <AppButton
            actionType="secondary"
            geometry="action"
            previewRestricted
            startIcon={<Bookmark size={16} />}
            onClick={onSaveDraft}
          >
            {t('saveDraftBtn')}
          </AppButton>
        )}
        <AppButton
          data-testid="alltax-continue-preview-btn"
          actionType="primary"
          geometry="action"
          previewRestricted
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedToPreview}
          sx={isAuthenticated ? { flex: '1 1 0' } : undefined}
        >
          {isBn ? 'চূড়ান্ত প্রিভিউয়ে এগিয়ে যান' : 'Continue to Final Preview'}
        </AppButton>
      </>
    );
  }

  if (step === 'preview') {
    return (
      <>
        <AppButton actionType="secondary" geometry="action" startIcon={<ArrowLeft size={15} />} onClick={onBackToHeads}>
          {t('back')}
        </AppButton>
        {isAuthenticated && (
          <AppButton actionType="secondary" geometry="action" previewRestricted startIcon={<Bookmark size={16} />} onClick={onSaveDraft}>
            {t('saveDraftBtn')}
          </AppButton>
        )}
        <AppButton
          data-testid="alltax-preview-continue-btn"
          actionType="primary"
          geometry="action"
          previewRestricted
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedToChannel}
          sx={{ flex: '1 1 0' }}
        >
          {isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Continue'}
        </AppButton>
      </>
    );
  }

  if (step === 'channel') {
    return (
      <>
        <AppButton actionType="secondary" geometry="action" startIcon={<ArrowLeft size={15} />} onClick={onBackToPreview} disabled={isSubmitting}>
          {t('back')}
        </AppButton>
        <AppButton
          actionType="primary"
          geometry="action"
          previewRestricted
          disabled={isSubmitting}
          endIcon={<CheckCircle size={16} />}
          onClick={onConfirmPayment}
          data-testid="confirm-channel-payment-btn"
          sx={{ flex: '1 1 0' }}
        >
          {isSubmitting ? (isBn ? 'জমা হচ্ছে...' : 'Submitting...') : submitError ? (isBn ? 'আবার চেষ্টা করুন' : 'Retry Payment') : t('confirmPayment')}
        </AppButton>
      </>
    );
  }

  return null;
};
