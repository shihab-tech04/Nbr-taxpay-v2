import React from 'react';
import { useTranslation } from 'react-i18next';
import { Award, CheckCircle } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';

interface PaymentSuccessCardProps {
  title: string;
  subtitle: string;
  details?: React.ReactNode;
  onViewReceipt: () => void;
  onViewCertificate?: () => void;
  onReturnDashboard: () => void;
}

export const PaymentSuccessCard: React.FC<PaymentSuccessCardProps> = ({
  title,
  subtitle,
  details,
  onViewReceipt,
  onViewCertificate,
  onReturnDashboard,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-6">
      <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
        <CheckCircle size={36} />
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      {details}

      <div className="flex flex-wrap justify-center gap-3 pt-4">
        <AppButton
          actionType="primary"
          onClick={onViewReceipt}
          sx={{ borderRadius: '12px', px: 3, py: 1.5, fontSize: '0.75rem' }}
        >
          {isBn ? 'নমুনা রসিদ দেখুন' : 'View Sample Receipt'}
        </AppButton>
        {onViewCertificate && (
          <AppButton
            actionType="secondary"
            surface="soft"
            startIcon={<Award size={15} />}
            onClick={onViewCertificate}
            sx={{ borderRadius: '12px', px: 3, py: 1.5, fontSize: '0.75rem' }}
          >
            {isBn ? 'পেমেন্ট সনদ দেখুন' : 'View Payment Certificate'}
          </AppButton>
        )}
        <AppButton
          actionType="secondary"
          onClick={onReturnDashboard}
          sx={{ borderRadius: '12px', px: 3, py: 1.5, fontSize: '0.75rem' }}
        >
          {isBn ? 'ড্যাশবোর্ডে ফিরুন' : 'Return to Dashboard'}
        </AppButton>
      </div>
    </div>
  );
};
