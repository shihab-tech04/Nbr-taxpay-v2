import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CheckCircle } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { GiftFlowStep } from '../giftTaxTypes';

interface GiftTaxModalFooterProps {
  step: GiftFlowStep;
  stage: 1 | 2 | 3;
  isZeroTax: boolean;
  onBackStage: () => void;
  onProceedStage1: () => void;
  onProceedStage2: () => void;
  onProceedFromPreview: () => void;
}

export const GiftTaxModalFooter: React.FC<GiftTaxModalFooterProps> = ({
  step,
  stage,
  isZeroTax,
  onBackStage,
  onProceedStage1,
  onProceedStage2,
  onProceedFromPreview,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  if (step !== 'stages') return null;

  if (stage === 1) {
    return (
      <div className="w-full flex flex-wrap items-center justify-end gap-3">
        <AppButton
          data-testid="gift-stage1-next-btn"
          actionType="primary"
          geometry="action"
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedStage1}
          previewRestricted
          sx={{ flex: '1 1 260px', maxWidth: { sm: 380 } }}
        >
          {isBn ? 'দান ও করের তথ্যে এগিয়ে যান' : 'Continue to Gift & Tax Information'}
        </AppButton>
      </div>
    );
  }

  if (stage === 2) {
    return (
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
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
          sx={{ flex: '1 1 260px', maxWidth: { sm: 360 } }}
        >
          {isBn ? 'চূড়ান্ত পর্যালোচনায় এগিয়ে যান' : 'Continue to Final Preview'}
        </AppButton>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-3">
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
        sx={{ flex: '1 1 260px', maxWidth: { sm: 360 } }}
      >
        {isZeroTax
          ? (isBn ? 'শূন্য-কর পর্যালোচনা দেখুন' : 'Review Simulated No-Tax Summary')
          : (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel')}
      </AppButton>
    </div>
  );
};
