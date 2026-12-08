import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { TravelStage } from '../travelTaxTypes';

interface TravelTaxModalFooterProps {
  step: 'stages' | 'channel' | 'success';
  stage: TravelStage;
  isAuthenticated: boolean;
  canProceedStage1: boolean;
  totalAmount: number;
  isSubmitting?: boolean;
  submitError?: string;
  onSaveDraft: () => void;
  onProceedStage1: () => void;
  onProceedStage2: () => void;
  onProceedStage3: () => void;
  onBackChannel: () => void;
  onConfirmChannel: () => void;
}

export const TravelTaxModalFooter: React.FC<TravelTaxModalFooterProps> = ({
  step,
  stage,
  isAuthenticated,
  canProceedStage1,
  totalAmount,
  isSubmitting = false,
  submitError,
  onSaveDraft,
  onProceedStage1,
  onProceedStage2,
  onProceedStage3,
  onBackChannel,
  onConfirmChannel,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  if (step === 'success') return null;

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
          {isSubmitting ? (isBn ? 'জমা হচ্ছে...' : 'Submitting...') : submitError ? (isBn ? 'আবার চেষ্টা করুন' : 'Retry payment') : t('confirmPayment')}
        </AppButton>
      </>
    );
  }

  return (
    <>
      {isAuthenticated && (
        <AppButton type="button" actionType="secondary" geometry="action" previewRestricted startIcon={<Bookmark size={16} />} onClick={onSaveDraft}>
          {t('saveDraft')}
        </AppButton>
      )}
      {stage === 1 && (
        <AppButton
          type="button"
          actionType="primary"
          geometry="action"
          previewRestricted
          disabled={!canProceedStage1}
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedStage1}
          sx={isAuthenticated ? { flex: '1 1 0' } : undefined}
        >
          {isBn ? 'ভ্রমণের তথ্যে যান' : 'Proceed to travel details'}
        </AppButton>
      )}
      {stage === 2 && (
        <AppButton
          type="button"
          actionType="primary"
          geometry="action"
          previewRestricted
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedStage2}
          sx={isAuthenticated ? { flex: '1 1 0' } : undefined}
        >
          {t('proceedToPreview')}
        </AppButton>
      )}
      {stage === 3 && (
        <AppButton
          type="button"
          actionType="primary"
          geometry="action"
          intent="confirm"
          previewRestricted
          endIcon={totalAmount > 0 ? <ArrowRight size={16} /> : <CheckCircle size={16} />}
          onClick={onProceedStage3}
          sx={isAuthenticated ? { flex: '1 1 0' } : undefined}
        >
          {totalAmount > 0
            ? (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to payment channel')
            : (isBn ? 'শূন্য-কর মূল্যায়ন সম্পন্ন করুন' : 'Complete zero-tax assessment')}
        </AppButton>
      )}
    </>
  );
};
