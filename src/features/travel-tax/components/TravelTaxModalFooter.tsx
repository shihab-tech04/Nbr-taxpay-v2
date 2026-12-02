import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { TravelStage } from '../travelTaxTypes';

interface TravelTaxModalFooterProps {
  step: 'stages' | 'channel' | 'success';
  stage: TravelStage;
  isAuthenticated: boolean;
  canProceedStage1: boolean;
  totalAmount: number;
  onSaveDraft: () => void;
  onProceedStage1: () => void;
  onProceedStage2: () => void;
  onProceedStage3: () => void;
}

export const TravelTaxModalFooter: React.FC<TravelTaxModalFooterProps> = ({
  step,
  stage,
  isAuthenticated,
  canProceedStage1,
  totalAmount,
  onSaveDraft,
  onProceedStage1,
  onProceedStage2,
  onProceedStage3,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  if (step !== 'stages') return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 w-full">
      {isAuthenticated ? (
        <AppButton type="button" actionType="secondary" previewRestricted onClick={onSaveDraft}>
          {t('saveDraft')}
        </AppButton>
      ) : (
        <span />
      )}
      {stage === 1 && (
        <AppButton
          type="button"
          actionType="primary"
          previewRestricted
          disabled={!canProceedStage1}
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedStage1}
        >
          {isBn ? 'ভ্রমণের তথ্যে যান' : 'Proceed to Travel Details'}
        </AppButton>
      )}
      {stage === 2 && (
        <AppButton
          type="button"
          actionType="primary"
          previewRestricted
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedStage2}
        >
          {t('proceedToPreview')}
        </AppButton>
      )}
      {stage === 3 && (
        <AppButton
          type="button"
          actionType="primary"
          intent="confirm"
          previewRestricted
          endIcon={totalAmount > 0 ? <ArrowRight size={16} /> : <CheckCircle size={16} />}
          onClick={onProceedStage3}
        >
          {totalAmount > 0
            ? (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel')
            : (isBn ? 'শূন্য-কর মূল্যায়ন সম্পন্ন করুন' : 'Complete Zero-Tax Assessment')}
        </AppButton>
      )}
    </div>
  );
};
