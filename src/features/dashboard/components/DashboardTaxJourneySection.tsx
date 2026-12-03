import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileCheck2 } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { formatPaymentDateTime } from '../../../components/payments/unifiedPaymentHelpers';
import type { PaymentTransaction } from '../../../types/tax';
import type { DashboardJourneyItem } from '../dashboardOverviewLogic';

interface DashboardTaxJourneySectionProps {
  items: readonly DashboardJourneyItem[];
  onSelectTransaction: (tx: PaymentTransaction) => void;
}

export const DashboardTaxJourneySection: React.FC<DashboardTaxJourneySectionProps> = ({
  items,
  onSelectTransaction,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();

  return (
    <section
      data-testid="dashboard-tax-journey"
      aria-labelledby="taxpayer-recent-activity-title"
      className="min-w-0 rounded-2xl border border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="taxpayer-recent-activity-title" className="taxpay-type-h2 font-semibold text-citizen-text dark:text-white">
          {isBn ? 'আমার কর যাত্রা' : 'My Tax Journey'}
        </h2>
        <AppButton
          actionType="secondary"
          surface="outlined"
          size="small"
          endIcon={<ArrowRight size={15} />}
          onClick={() => navigate('/history')}
        >
          {isBn ? 'সব কার্যক্রম দেখুন' : 'View all activity'}
        </AppButton>
      </div>

      {items.length > 0 ? (
        <ol className="divide-y divide-citizen-border dark:divide-slate-800" data-testid="dashboard-journey-list">
          {items.map((item) => (
            <li key={item.id} className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="font-semibold text-citizen-text dark:text-white break-words">
                  {isBn ? item.titleBn : item.titleEn}
                </div>
                <p className="text-sm text-citizen-muted dark:text-slate-400">
                  {formatPaymentDateTime(item.createdAt, isBn)} · {isBn ? item.subtitleBn : item.subtitleEn}
                </p>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                <strong className="text-base font-bold text-citizen-text dark:text-white taxpay-type-financial">
                  ৳ {item.amount.toLocaleString()}
                </strong>
                <AppButton
                  actionType="secondary"
                  surface="ghost"
                  size="small"
                  data-testid={`journey-details-${item.transaction.transactionRef}`}
                  onClick={() => onSelectTransaction(item.transaction)}
                >
                  {isBn ? 'বিস্তারিত' : 'Details'}
                </AppButton>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div role="status" className="rounded-xl border border-dashed border-citizen-border dark:border-slate-700 bg-citizen-surface-subtle dark:bg-slate-800/40 p-6 text-center space-y-2">
          <FileCheck2 size={24} className="mx-auto text-citizen-muted" aria-hidden="true" />
          <p className="text-sm font-semibold text-citizen-text dark:text-white">
            {isBn ? 'আপনার কর যাত্রা ফাঁকা' : 'Your tax journey is empty'}
          </p>
          <p className="text-sm text-citizen-muted dark:text-slate-400">
            {isBn
              ? 'সম্পন্ন পেমেন্টগুলো এখানে তারিখ অনুযায়ী দেখা যাবে।'
              : 'Completed payments for this assessment year will appear here in chronological order.'}
          </p>
        </div>
      )}
    </section>
  );
};
