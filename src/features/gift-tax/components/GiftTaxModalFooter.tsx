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
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedStage1}
          previewRestricted
          sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 260px', maxWidth: { sm: 380 }, bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}
        >
          {isBn ? 'দান ও করের তথ্যে এগিয়ে যান' : 'Continue to Gift & Tax Information'}
        </AppButton>
      </div>
    );
  }

  if (stage === 2) {
    return (
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={onBackStage} sx={{ minHeight: 45, borderRadius: '9px' }}>
          {t('back')}
        </AppButton>
        <AppButton
          data-testid="gift-stage2-next-btn"
          actionType="primary"
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedStage2}
          previewRestricted
          sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 260px', maxWidth: { sm: 360 }, bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}
        >
          {isBn ? 'চূড়ান্ত পর্যালোচনায় এগিয়ে যান' : 'Continue to Final Preview'}
        </AppButton>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-3">
      <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={onBackStage} sx={{ minHeight: 45, borderRadius: '9px' }}>
        {t('back')}
      </AppButton>
      <AppButton
        actionType="primary"
        intent={isZeroTax ? 'confirm' : undefined}
        previewRestricted
        endIcon={isZeroTax ? <CheckCircle size={16} /> : <ArrowRight size={16} />}
        onClick={onProceedFromPreview}
        data-testid="gift-proceed-channel-btn"
        sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 260px', maxWidth: { sm: 360 }, ...(isZeroTax ? {} : { bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }) }}
      >
        {isZeroTax
          ? (isBn ? 'শূন্য-কর পর্যালোচনা দেখুন' : 'Review Simulated No-Tax Summary')
          : (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel')}
      </AppButton>
    </div>
  );
};
