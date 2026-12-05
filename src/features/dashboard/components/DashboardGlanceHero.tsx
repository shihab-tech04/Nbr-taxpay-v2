import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CircleHelp, WalletCards } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import { formatPaymentDateTime } from '../../../components/payments/unifiedPaymentHelpers';
import type { DashboardServiceBreakdownItem } from '../dashboardOverviewLogic';

interface DashboardGlanceHeroProps {
  selectedYear: string;
  totalPaid: number;
  completedChallansCount: number;
  selfPaid?: number;
  paidForOthers?: number;
  receivedTotal?: number;
  serviceBreakdown: readonly DashboardServiceBreakdownItem[];
  largestServiceShare: number;
  latestPayment: { amount: number; createdAt: string } | null;
  loadState: 'ready' | 'loading' | 'error';
  onRetry?: () => void;
}

export const DashboardGlanceHero: React.FC<DashboardGlanceHeroProps> = ({
  selectedYear,
  totalPaid,
  completedChallansCount,
  selfPaid,
  paidForOthers,
  receivedTotal,
  serviceBreakdown,
  largestServiceShare,
  latestPayment,
  loadState,
  onRetry,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();

  const formattedShare = `${largestServiceShare % 1 ? largestServiceShare.toFixed(1) : largestServiceShare.toFixed(0)}%`;
  const hasReceivedOnly = completedChallansCount === 0 && (receivedTotal ?? 0) > 0;
  const statusLine = loadState === 'error'
    ? (isBn ? 'পেমেন্ট রেকর্ড লোড হয়নি। আবার চেষ্টা করুন অথবা পেমেন্ট ইতিহাস দেখুন।' : 'Payment records could not be loaded. Please retry or check payment history.')
    : loadState === 'loading'
      ? (isBn ? 'আপনার পেমেন্ট কার্যক্রম লোড হচ্ছে…' : 'Loading your recorded payment activity…')
      : latestPayment
        ? (isBn
          ? `সর্বশেষ পেমেন্ট: ৳ ${formatTakaAmount(latestPayment.amount)} · ${formatPaymentDateTime(latestPayment.createdAt, true)}`
          : `Latest payment activity: ৳ ${formatTakaAmount(latestPayment.amount)} · ${formatPaymentDateTime(latestPayment.createdAt, false)}`)
        : hasReceivedOnly
          ? (isBn ? 'এই করবর্ষে কোনো সরাসরি পেমেন্ট নেই; পৃথক প্রাপ্ত বরাদ্দ নিচে দেখানো হয়েছে।' : 'No direct payments recorded for this assessment year; received allocations are shown separately.')
          : (isBn ? 'এই করবর্ষে কোনো পেমেন্ট রেকর্ড নেই।' : 'No payments have been recorded for this assessment year.');

  return (
    <div data-testid="dashboard-payments-glance" className="taxpay-overview-feature h-full min-h-[296px] p-5 sm:p-7 flex flex-col justify-between gap-5 min-w-0">
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-sm font-semibold tracking-wide text-blue-100">
          <WalletCards size={17} aria-hidden="true" />
          <span>{isBn ? `মোট নথিভুক্ত · ${selectedYear}` : `TOTAL RECORDED · ${selectedYear}`}</span>
        </p>
        <h2 className="taxpay-type-h2 font-semibold text-white">{isBn ? 'এক নজরে আপনার পেমেন্ট' : 'Payments at a glance'}</h2>
        <p className="text-sm text-blue-100/95">
          {isBn ? 'অ্যাপের পেমেন্ট কার্যক্রম — নিশ্চিত কর ক্রেডিট নয়' : 'Application payment activity — application activity, not confirmed tax credits'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-5 items-center min-w-0">
        <div className="space-y-2.5 min-w-0">
          <div data-testid="dashboard-overview-total" className="text-3xl sm:text-4xl font-extrabold text-white taxpay-type-financial break-words">
            {loadState === 'ready' ? `৳ ${formatTakaAmount(totalPaid)}` : '—'}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p role={loadState === 'error' ? 'alert' : 'status'} className="text-sm text-blue-50 leading-snug">{statusLine}</p>
            {loadState === 'error' && onRetry && (
              <AppButton actionType="secondary" surface="outlined" size="small" data-testid="dashboard-metrics-retry" onClick={onRetry} sx={{ bgcolor: 'common.white', color: 'var(--color-taxpay-dark)', borderColor: 'common.white', '&:hover': { bgcolor: 'var(--color-taxpay-tint)', borderColor: 'common.white' } }}>
                {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
              </AppButton>
            )}
          </div>
          {selfPaid !== undefined && paidForOthers !== undefined && (
            <div className="pt-0.5 text-sm text-blue-100 space-y-1 taxpay-type-financial">
              <div>
                {isBn ? 'নিজের জন্য' : 'Self'}: ৳ {formatTakaAmount(selfPaid)} · {isBn ? 'অন্যের জন্য' : 'Others'}: ৳ {formatTakaAmount(paidForOthers)}
              </div>
              {receivedTotal !== undefined && receivedTotal > 0 && (
                <div className="text-white font-semibold">
                  {isBn ? 'পৃথক প্রাপ্ত বরাদ্দ' : 'Received separately'}: ৳ {formatTakaAmount(receivedTotal)}
                </div>
              )}
            </div>
          )}
        </div>

        <div
          data-testid="dashboard-service-breakdown"
          aria-label={isBn ? 'নথিভুক্ত সেবার বিভাজন' : 'Recorded service distribution'}
          className="min-w-0 rounded-xl bg-white/10 border border-white/20 p-3.5 sm:p-4"
        >
          {loadState === 'ready' && serviceBreakdown.length > 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-4 min-w-0">
              <div className="taxpay-unified-donut" role="img" aria-label={`${isBn ? 'সর্বোচ্চ অংশ' : 'Largest share'} ${formattedShare}`}>
                <strong>{formattedShare}</strong>
                <span>{isBn ? 'সর্বোচ্চ অংশ' : 'Largest share'}</span>
              </div>
              <div className="flex-1 w-full min-w-0 space-y-2">
                <div className="text-sm font-semibold text-white">
                  {isBn ? 'নথিভুক্ত সেবার বিভাজন' : 'Recorded service distribution'}
                </div>
                <ul className="space-y-2 text-sm">
                  {serviceBreakdown.map((svc) => (
                    <li key={svc.key} className="space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-blue-50">
                        <span className="font-medium break-words">{isBn ? svc.labelBn : svc.labelEn}</span>
                        <span className="shrink-0 font-semibold text-white taxpay-type-financial">
                          ৳ {formatTakaAmount(svc.amount)} ({svc.sharePercent % 1 ? svc.sharePercent.toFixed(1) : svc.sharePercent.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden" aria-hidden="true">
                        <div className="h-full rounded-full bg-blue-200" style={{ width: `${Math.max(4, svc.sharePercent)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div role="status" className="py-4 flex items-center justify-center gap-2.5 text-blue-50 text-sm font-medium">
              <CircleHelp size={22} className="shrink-0" aria-hidden="true" />
              <span>
                {loadState === 'loading'
                  ? (isBn ? 'পেমেন্ট কার্যক্রম লোড হচ্ছে…' : 'Loading payment activity…')
                  : loadState === 'error'
                    ? (isBn ? 'পেমেন্টের বিভাজন পাওয়া যায়নি' : 'Payment distribution unavailable')
                    : (isBn ? 'এখনও কোনো পেমেন্ট কার্যক্রম নেই' : 'No payment activity yet')}
              </span>
            </div>
          )}
        </div>
      </div>

      <div>
        {completedChallansCount > 0 || loadState !== 'ready' ? (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            endIcon={<ArrowRight size={15} />}
            onClick={() => navigate('/history')}
            sx={{ bgcolor: 'common.white', color: 'var(--color-taxpay-primary)', borderColor: 'common.white', fontWeight: 600, '&:hover': { bgcolor: 'var(--color-taxpay-tint)', borderColor: 'common.white' } }}
          >
            {isBn ? 'পেমেন্ট ইতিহাস দেখুন' : 'View payment history'}
          </AppButton>
        ) : (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            endIcon={<ArrowRight size={15} />}
            onClick={() => navigate('/all-taxes')}
            sx={{ bgcolor: 'common.white', color: 'var(--color-taxpay-primary)', borderColor: 'common.white', fontWeight: 600, '&:hover': { bgcolor: 'var(--color-taxpay-tint)', borderColor: 'common.white' } }}
          >
            {isBn ? 'প্রথম পেমেন্ট করুন' : 'Make your first payment'}
          </AppButton>
        )}
      </div>
    </div>
  );
};
