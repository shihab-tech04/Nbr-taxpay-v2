import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileCheck2, RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import { formatPaymentDateTime } from '../../../components/payments/unifiedPaymentHelpers';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';
import type { PaymentTransaction } from '../../../types/tax';
import { canReuseDashboardTransaction } from '../dashboardBentoProjection';
import type { DashboardJourneyItem } from '../dashboardOverviewLogic';

interface DashboardTaxJourneySectionProps {
  items: readonly DashboardJourneyItem[];
  loadState?: DashboardDataLoadState;
  onRetry?: () => void;
  onSelectTransaction: (tx: PaymentTransaction) => void;
  onPayAgain?: (tx: PaymentTransaction) => void;
}

export const DashboardTaxJourneySection: React.FC<DashboardTaxJourneySectionProps> = ({
  items,
  loadState = 'ready',
  onRetry,
  onSelectTransaction,
  onPayAgain,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const isReady = loadState === 'ready';

  return (
    <section
      data-testid="dashboard-tax-journey"
      aria-labelledby="taxpayer-recent-activity-title"
      className="taxpay-card-flat h-full min-h-[320px] min-w-0 p-5 sm:p-6 flex flex-col space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="taxpayer-recent-activity-title" className="text-[20px] font-semibold leading-snug text-citizen-text">
          {isBn ? 'আমার কর যাত্রা' : 'My Tax Journey'}
        </h2>
        <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={15} />} onClick={() => navigate('/history')}>
          {isBn ? 'সব কার্যক্রম দেখুন' : 'View all activity'}
        </AppButton>
      </div>

      {!isReady ? (
        <div role={loadState === 'error' || loadState === 'unauthorized' ? 'alert' : 'status'} data-testid="dashboard-journey-state" className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 space-y-2.5">
          <p className="text-sm font-semibold text-citizen-text">
            {loadState === 'loading' ? (isBn ? 'আপনার কর যাত্রা লোড হচ্ছে…' : 'Loading your tax journey…')
              : loadState === 'error' ? (isBn ? 'কর যাত্রার রেকর্ড লোড করা যায়নি' : 'Could not load tax journey records')
              : loadState === 'unlinked' ? (isBn ? 'অ্যাকাউন্টে টিআইএন প্রোফাইল যুক্ত নেই' : 'No taxpayer profile linked to this account')
              : (isBn ? 'সেশনের মেয়াদ শেষ হয়েছে' : 'Session expired — login required')}
          </p>
          {loadState === 'error' && onRetry && (
            <AppButton actionType="secondary" surface="outlined" size="small" onClick={onRetry}>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</AppButton>
          )}
          {loadState === 'unauthorized' && (
            <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => navigate('/login?returnTo=/dashboard')}>{isBn ? 'লগইন' : 'Login'}</AppButton>
          )}
        </div>
      ) : items.length > 0 ? (
        <ol className="taxpay-unified-timeline" data-testid="dashboard-journey-list">
          {items.map((item) => {
            const reusable = Boolean(onPayAgain && canReuseDashboardTransaction(item.transaction));
            return (
              <li key={item.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0 sm:flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-citizen-text break-words">{isBn ? item.titleBn : item.titleEn}</span>
                    <span className="inline-flex px-2.5 py-0.5 rounded-full border border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200 text-sm font-semibold">
                      {isBn ? 'নথিভুক্ত' : 'Recorded'}
                    </span>
                  </div>
                  <p className="text-sm text-citizen-muted break-words">
                    {formatPaymentDateTime(item.createdAt, isBn)} · {isBn ? item.subtitleBn : item.subtitleEn}
                  </p>
                </div>
                <div className="min-w-0 max-w-full flex flex-wrap items-center justify-between sm:justify-end gap-2">
                  <strong className="text-sm sm:text-base font-bold text-citizen-text taxpay-type-financial">
                    ৳ {formatTakaAmount(item.amount)}
                  </strong>
                  <AppButton actionType="secondary" surface="ghost" size="small" data-testid={`journey-details-${item.transaction.transactionRef}`} onClick={() => onSelectTransaction(item.transaction)}>
                    {isBn ? 'বিস্তারিত' : 'Details'}
                  </AppButton>
                  {reusable && onPayAgain && (
                    <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<RotateCcw size={13} />} data-testid={`journey-pay-again-${item.transaction.transactionRef}`} onClick={() => onPayAgain(item.transaction)}>
                      {isBn ? 'আবার পরিশোধ' : 'Pay Again'}
                    </AppButton>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div role="status" className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 space-y-2.5">
          <span className="w-11 h-11 rounded-xl bg-citizen-primary-light text-taxpay-primary inline-flex items-center justify-center" aria-hidden="true">
            <FileCheck2 size={22} />
          </span>
          <p className="text-sm font-semibold text-citizen-text">{isBn ? 'আপনার কর যাত্রা ফাঁকা' : 'Your tax journey is empty'}</p>
          <p className="text-sm text-citizen-muted max-w-[310px]">
            {isBn ? 'সম্পন্ন পেমেন্টগুলো এখানে তারিখ অনুযায়ী দেখা যাবে।' : 'Completed payments for this assessment year will appear here in chronological order.'}
          </p>
        </div>
      )}
    </section>
  );
};
