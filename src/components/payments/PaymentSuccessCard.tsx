import React from 'react';
import { useTranslation } from 'react-i18next';
import { Award, CheckCircle, Clock } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';

interface PaymentSuccessCardProps {
  title: string;
  subtitle: string;
  tone?: 'success' | 'pending';
  receiptButtonLabel?: string;
  details?: React.ReactNode;
  onViewReceipt: () => void;
  onViewCertificate?: () => void;
  onReturnDashboard: () => void;
}

export const PaymentSuccessCard: React.FC<PaymentSuccessCardProps> = ({
  title,
  subtitle,
  tone = 'success',
  receiptButtonLabel,
  details,
  onViewReceipt,
  onViewCertificate,
  onReturnDashboard,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const isPending = tone === 'pending';

  return (
    <div
      data-testid={isPending ? 'otc-pending-result' : undefined}
      className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-6"
    >
      <div
        className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
          isPending
            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
        }`}
      >
        {isPending ? <Clock size={36} /> : <CheckCircle size={36} />}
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
          {receiptButtonLabel ?? (isBn ? 'নমুনা রসিদ দেখুন' : 'View Sample Receipt')}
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
