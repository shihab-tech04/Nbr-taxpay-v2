import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';

interface GiftTaxModalFooterProps {
  step: 'stages' | 'channel' | 'success';
  stage: 1 | 2 | 3;
  isAuthenticated: boolean;
  isZeroTax: boolean;
  onSaveDraft: () => void;
  onBackStage: () => void;
  onProceedStage1: () => void;
  onProceedStage2: () => void;
  onProceedFromPreview: () => void;
}

export const GiftTaxModalFooter: React.FC<GiftTaxModalFooterProps> = ({
  step,
  stage,
  isAuthenticated,
  isZeroTax,
  onSaveDraft,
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
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        {isAuthenticated ? (
          <AppButton actionType="secondary" startIcon={<Bookmark size={16} />} onClick={onSaveDraft} previewRestricted sx={{ minHeight: 45, borderRadius: '9px' }}>
            {t('saveDraftBtn')}
          </AppButton>
        ) : <span />}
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
        <div className="flex flex-wrap items-center gap-2">
          <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={onBackStage} sx={{ minHeight: 45, borderRadius: '9px' }}>{t('back')}</AppButton>
          {isAuthenticated && (
            <AppButton actionType="secondary" startIcon={<Bookmark size={16} />} onClick={onSaveDraft} previewRestricted sx={{ minHeight: 45, borderRadius: '9px' }}>
              {t('saveDraftBtn')}
            </AppButton>
          )}
        </div>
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
      <div className="flex flex-wrap items-center gap-2">
        <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={onBackStage} sx={{ minHeight: 45, borderRadius: '9px' }}>{t('back')}</AppButton>
        {isAuthenticated && (
          <AppButton actionType="secondary" startIcon={<Bookmark size={16} />} onClick={onSaveDraft} previewRestricted sx={{ minHeight: 45, borderRadius: '9px' }}>
            {t('saveDraftBtn')}
          </AppButton>
        )}
      </div>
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
          ? (isBn ? 'শূন্য-কর ঘোষণা সম্পন্ন করুন' : 'Complete Zero-Tax Declaration')
          : (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel')}
      </AppButton>
    </div>
  );
};
