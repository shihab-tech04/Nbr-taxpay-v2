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
      className="taxpay-card-flat h-full min-h-[340px] min-w-0 p-5 sm:p-6 flex flex-col space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="taxpayer-recent-activity-title" className="taxpay-type-h3 text-citizen-text">
          {isBn ? 'আমার কর যাত্রা' : 'My Tax Journey'}
        </h2>
        <AppButton
          actionType="secondary"
          surface="ghost"
          size="small"
          endIcon={<ArrowRight size={15} />}
          onClick={() => navigate('/history')}
        >
          {isBn ? 'সব কার্যক্রম দেখুন' : 'View all activity'}
        </AppButton>
      </div>

      {items.length > 0 ? (
        <ol className="taxpay-unified-timeline" data-testid="dashboard-journey-list">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-sm font-semibold text-citizen-text break-words">
                  {isBn ? item.titleBn : item.titleEn}
                </div>
                <p className="text-sm text-citizen-muted">
                  {formatPaymentDateTime(item.createdAt, isBn)} · {isBn ? item.subtitleBn : item.subtitleEn}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <strong className="text-sm sm:text-base font-bold text-citizen-text taxpay-type-financial">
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
        <div role="status" className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 space-y-2.5">
          <span className="w-11 h-11 rounded-xl bg-citizen-primary-light text-taxpay-primary inline-flex items-center justify-center" aria-hidden="true">
            <FileCheck2 size={22} />
          </span>
          <p className="text-sm font-semibold text-citizen-text">
            {isBn ? 'আপনার কর যাত্রা ফাঁকা' : 'Your tax journey is empty'}
          </p>
          <p className="text-sm text-citizen-muted max-w-[310px]">
            {isBn
              ? 'সম্পন্ন পেমেন্টগুলো এখানে তারিখ অনুযায়ী দেখা যাবে।'
              : 'Completed payments for this assessment year will appear here in chronological order.'}
          </p>
        </div>
      )}
    </section>
  );
};
