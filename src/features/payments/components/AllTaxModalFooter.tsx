import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Bookmark } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { AllTaxStep } from '../allTaxFlowUtils';

interface AllTaxModalFooterProps {
  step: AllTaxStep;
  isAuthenticated: boolean;
  onSaveDraft: () => void;
  onProceedToHeads: () => void;
  onProceedToPreview: () => void;
  onBackToHeads: () => void;
  onProceedToChannel: () => void;
}

export const AllTaxModalFooter: React.FC<AllTaxModalFooterProps> = ({
  step,
  isAuthenticated,
  onSaveDraft,
  onProceedToHeads,
  onProceedToPreview,
  onBackToHeads,
  onProceedToChannel,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  if (step === 'taxpayer') {
    return (
      <div className="w-full flex flex-wrap items-center justify-end gap-3">
        <AppButton
          data-testid="alltax-continue-heads-btn"
          actionType="primary"
          endIcon={<ArrowRight size={16} />}
          sx={{ minHeight: 45, px: 3, borderRadius: '9px', bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' }, width: { xs: '100%', sm: 'auto' }, minWidth: { sm: 240 } }}
          onClick={onProceedToHeads}
        >
          {isBn ? 'কর খাত নির্বাচনে এগিয়ে যান' : 'Continue to Payment Head'}
        </AppButton>
      </div>
    );
  }

  if (step === 'heads') {
    return (
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        {isAuthenticated ? (
          <AppButton
            actionType="secondary"
            previewRestricted
            startIcon={<Bookmark size={16} />}
            onClick={onSaveDraft}
            sx={{ minHeight: 45, borderRadius: '9px' }}
          >
            {t('saveDraftBtn')}
          </AppButton>
        ) : <span />}
        <AppButton
          data-testid="alltax-continue-preview-btn"
          actionType="primary"
          previewRestricted
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedToPreview}
          sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 260px', maxWidth: { sm: 360 }, bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}
        >
          {isBn ? 'চূড়ান্ত প্রিভিউয়ে এগিয়ে যান' : 'Continue to Final Preview'}
        </AppButton>
      </div>
    );
  }

  if (step === 'preview') {
    return (
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={onBackToHeads} sx={{ minHeight: 45, borderRadius: '9px', minWidth: 100 }}>
            {t('back')}
          </AppButton>
          {isAuthenticated && (
            <AppButton actionType="secondary" previewRestricted startIcon={<Bookmark size={16} />} onClick={onSaveDraft} sx={{ minHeight: 45, borderRadius: '9px' }}>
              {t('saveDraftBtn')}
            </AppButton>
          )}
        </div>
        <AppButton
          data-testid="alltax-preview-continue-btn"
          actionType="primary"
          previewRestricted
          endIcon={<ArrowRight size={16} />}
          onClick={onProceedToChannel}
          sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 260px', maxWidth: { sm: 340 }, bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}
        >
          {isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Continue'}
        </AppButton>
      </div>
    );
  }

  return null;
};
