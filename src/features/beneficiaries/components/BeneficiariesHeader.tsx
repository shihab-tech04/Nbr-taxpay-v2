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
        <h1 className="taxpay-type-h1 font-bold flex items-center gap-2">
          <Users className="text-citizen-primary" size={28} /> {t('beneficiaries')}
        </h1>
        <p className="text-sm text-slate-500">
          {isBn
            ? 'সংরক্ষিত করদাতাদের সাজান এবং প্রস্তুত হলে পেমেন্টে এগিয়ে যান।'
            : 'Organize saved taxpayers and continue to payment when you are ready.'}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {canReturnToPayment && (
          <AppButton
            data-testid="beneficiaries-return-to-payment-btn"
            actionType="secondary"
            surface="outlined"
            geometry="toolbar"
            startIcon={<ArrowLeft size={16} />}
            onClick={onReturnToPayment}
          >
            {isBn ? 'পেমেন্টে ফিরে যান' : 'Return to Payment'}
          </AppButton>
        )}
        <ContextualGuideLink guide="beneficiaries" />
        <AppButton
          actionType="primary"
          geometry="toolbar"
          previewRestricted
          startIcon={<Plus size={16} />}
          onClick={onOpenCreate}
        >
          {t('addBeneficiary')}
        </AppButton>
      </div>
    </div>
  );
};
