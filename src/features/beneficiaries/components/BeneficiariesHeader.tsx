import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Plus, Users } from 'lucide-react';
import { ContextualGuideLink } from '../../../components/ContextualGuideLink';
import { AppButton } from '../../../design-system/buttons';
import { AppPageHeader } from '../../../design-system/layout';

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
    <AppPageHeader
      icon={<Users size={28} />}
      title={t('beneficiaries')}
      subtitle={
        isBn
          ? 'সংরক্ষিত করদাতাদের সাজান এবং প্রস্তুত হলে পেমেন্টে এগিয়ে যান।'
          : 'Organize saved taxpayers and continue to payment when you are ready.'
      }
      actions={
        <>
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
        </>
      }
    />
  );
};
