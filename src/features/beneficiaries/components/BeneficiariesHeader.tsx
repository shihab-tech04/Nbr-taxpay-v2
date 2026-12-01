import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Plus, Users } from 'lucide-react';
import { ContextualGuideLink } from '../../../components/ContextualGuideLink';
import { AppButton } from '../../../design-system/buttons';

interface BeneficiariesHeaderProps {
  canReturnToPayment: boolean;
  onReturnToPayment: () => void;
  onOpenCreate: () => void;
}

export const BeneficiariesHeader: React.FC<BeneficiariesHeaderProps> = ({
  canReturnToPayment,
  onReturnToPayment,
  onOpenCreate,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="text-[#2c5ead] dark:text-blue-400" size={28} /> {t('beneficiaries')}
        </h1>
        <p className="text-sm text-slate-500">
          {isBn
            ? 'সহায়তাপ্রাপ্ত কর প্রদানের জন্য তালিকা ও প্রাপক পরিচালনা করুন।'
            : 'Organize beneficiary lists and manage TIN mappings for facilitated tax payments.'}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {canReturnToPayment && (
          <AppButton
            data-testid="beneficiaries-return-to-payment-btn"
            actionType="secondary"
            surface="outlined"
            size="small"
            startIcon={<ArrowLeft size={16} />}
            onClick={onReturnToPayment}
            sx={{ borderRadius: '12px', px: 2, py: 1.25 }}
          >
            {isBn ? 'পেমেন্টে ফিরে যান' : 'Return to Payment'}
          </AppButton>
        )}
        <ContextualGuideLink guide="beneficiaries" />
        <AppButton
          actionType="primary"
          size="small"
          previewRestricted
          startIcon={<Plus size={16} />}
          onClick={onOpenCreate}
          sx={{ borderRadius: '12px', px: 2, py: 1.25 }}
        >
          {t('addBeneficiary')}
        </AppButton>
      </div>
    </div>
  );
};
