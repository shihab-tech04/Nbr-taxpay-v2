import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CircleHelp, WalletCards } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppSelectField } from '../../../design-system/forms';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import { formatPaymentDateTime } from '../../../components/payments/unifiedPaymentHelpers';
import { DEFAULT_DASHBOARD_AY } from '../dashboardMetricsLogic';
import type { DashboardServiceBreakdownItem } from '../dashboardOverviewLogic';
import { DashboardSummaryCards } from './DashboardSummaryCards';

interface DashboardMetricsProps {
  totalPaid: number;
  completedChallansCount: number;
  draftsCount: number;
  beneficiariesCount: number;
  correctionsCount?: number;
  selectedYear?: string;
  availableYears?: readonly string[];
  onYearChange?: (year: string) => void;
  selfPaid?: number;
  paidForOthers?: number;
  receivedTotal?: number;
  serviceBreakdown?: readonly DashboardServiceBreakdownItem[];
  largestServiceShare?: number;
  latestPayment?: { amount: number; createdAt: string } | null;
  loadState?: 'ready' | 'loading' | 'error';
  onRetry?: () => void;
}

export const DashboardMetrics: React.FC<DashboardMetricsProps> = ({
  totalPaid, completedChallansCount, draftsCount, beneficiariesCount, correctionsCount,
  selectedYear = DEFAULT_DASHBOARD_AY, availableYears = [DEFAULT_DASHBOARD_AY], onYearChange,
  selfPaid, paidForOthers, receivedTotal, serviceBreakdown = [], largestServiceShare = 0,
  latestPayment = null, loadState = 'ready', onRetry,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const hasScopedOverview = correctionsCount !== undefined;
  const formattedShare = `${largestServiceShare % 1 ? largestServiceShare.toFixed(1) : largestServiceShare.toFixed(0)}%`;
  const hasReceivedOnly = completedChallansCount === 0 && (receivedTotal ?? 0) > 0;
  const statusLine = loadState === 'error'
    ? (isBn ? 'পেমেন্ট রেকর্ড লোড হয়নি। আবার চেষ্টা করুন অথবা পেমেন্ট ইতিহাস দেখুন।' : 'Payment records could not be loaded. Please retry or check payment history.')
    : loadState === 'loading'
      ? (isBn ? 'আপনার পেমেন্ট কার্যক্রম লোড হচ্ছে…' : 'Loading your recorded payment activity…')
      : latestPayment
        ? (isBn ? `সর্বশেষ পেমেন্ট: ৳ ${formatTakaAmount(latestPayment.amount)} · ${formatPaymentDateTime(latestPayment.createdAt, true)}` : `Latest payment activity: ৳ ${formatTakaAmount(latestPayment.amount)} · ${formatPaymentDateTime(latestPayment.createdAt, false)}`)
        : hasReceivedOnly
          ? (isBn ? 'এই করবর্ষে কোনো সরাসরি পেমেন্ট নেই; পৃথক প্রাপ্ত বরাদ্দ নিচে দেখানো হয়েছে।' : 'No direct payments recorded for this assessment year; received allocations are shown separately.')
          : (isBn ? 'এই করবর্ষে কোনো পেমেন্ট রেকর্ড নেই।' : 'No payments have been recorded for this assessment year.');

  return (
    <section aria-label={isBn ? 'আপনার করের সারসংক্ষেপ' : 'Your tax overview'} className="space-y-5">
      {hasScopedOverview && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="taxpay-type-h1 font-bold text-citizen-text dark:text-white">{isBn ? 'আপনার করের সারসংক্ষেপ' : 'Your tax overview'}</h1>
            <p className="text-sm text-citizen-muted dark:text-slate-400">
              {isBn ? 'আপনার করবর্ষের পেমেন্ট, প্রাপক ও পরবর্তী করণীয়।' : 'Payments, recipients and follow-ups for your assessment year.'}
            </p>
          </div>
          {onYearChange && (
            <div className="w-full sm:w-48">
              <AppSelectField
                label={isBn ? 'করবর্ষ' : 'Assessment year'}
                value={selectedYear}
                onChange={(e) => onYearChange(e.target.value)}
                options={availableYears.map((y) => ({ value: y, label: y }))}
                slotProps={{ htmlInput: { 'data-testid': 'dashboard-ay-select' } }}
              />
            </div>
          )}
        </div>
      )}

      {hasScopedOverview && (
        <div data-testid="dashboard-payments-glance" className="rounded-2xl border border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-3 min-w-0">
              <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-taxpay-primary dark:text-blue-400">
                <WalletCards size={17} aria-hidden="true" />
                {isBn ? `মোট নথিভুক্ত · ${selectedYear}` : `TOTAL RECORDED · ${selectedYear}`}
              </p>
              <h2 className="taxpay-type-h2 font-semibold text-citizen-text dark:text-white">{isBn ? 'এক নজরে আপনার পেমেন্ট' : 'Payments at a glance'}</h2>
              <p className="text-sm text-citizen-muted dark:text-slate-400">
                {isBn ? 'অ্যাপের পেমেন্ট কার্যক্রম — নিশ্চিত কর ক্রেডিট নয়' : 'Application payment activity — application activity, not confirmed tax credits'}
              </p>
              <div data-testid="dashboard-overview-total" className="text-3xl sm:text-4xl font-extrabold text-taxpay-primary dark:text-blue-400 taxpay-type-financial">
                {loadState === 'ready' ? `৳ ${formatTakaAmount(totalPaid)}` : '—'}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <p role={loadState === 'error' ? 'alert' : 'status'} className="text-sm text-citizen-muted dark:text-slate-400">{statusLine}</p>
                {loadState === 'error' && onRetry && (
                  <AppButton actionType="secondary" surface="outlined" size="small" data-testid="dashboard-metrics-retry" onClick={onRetry}>
                    {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
                  </AppButton>
                )}
              </div>
              {selfPaid !== undefined && paidForOthers !== undefined && (
                <div className="pt-1 text-sm text-citizen-text dark:text-slate-300 space-y-1 taxpay-type-financial">
                  <div>
                    {isBn ? 'নিজের জন্য' : 'Self'}: ৳ {formatTakaAmount(selfPaid)} · {isBn ? 'অন্যের জন্য' : 'Others'}: ৳ {formatTakaAmount(paidForOthers)}
                  </div>
                  {receivedTotal !== undefined && receivedTotal > 0 && (
                    <div className="text-taxpay-primary dark:text-blue-400 font-medium">
                      {isBn ? 'পৃথক প্রাপ্ত বরাদ্দ' : 'Received separately'}: ৳ {formatTakaAmount(receivedTotal)}
                    </div>
                  )}
                </div>
              )}
              <div className="pt-1">
                {completedChallansCount > 0 ? (
                  <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={15} />} onClick={() => navigate('/history')}>
                    {isBn ? 'পেমেন্ট ইতিহাস দেখুন' : 'View payment history'}
                  </AppButton>
                ) : (
                  <AppButton actionType="primary" size="small" endIcon={<ArrowRight size={15} />} onClick={() => navigate('/all-taxes')}>
                    {isBn ? 'প্রথম পেমেন্ট করুন' : 'Make your first payment'}
                  </AppButton>
                )}
              </div>
            </div>

            <div
              data-testid="dashboard-service-breakdown"
              aria-label={isBn ? 'নথিভুক্ত সেবার বিভাজন' : 'Recorded service distribution'}
              className="lg:col-span-5 rounded-xl border border-citizen-border dark:border-slate-800 bg-citizen-surface-subtle dark:bg-slate-800/50 p-4 space-y-3 min-w-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-citizen-text dark:text-white">
                  {isBn ? 'নথিভুক্ত সেবার বিভাজন' : 'Recorded service distribution'}
                </span>
                {serviceBreakdown.length > 0 && (
                  <span className="text-sm font-bold text-taxpay-primary dark:text-blue-400 taxpay-type-financial">
                    {isBn ? `সর্বোচ্চ ${formattedShare}` : `Largest ${formattedShare}`}
                  </span>
                )}
              </div>
              {serviceBreakdown.length > 0 ? (
                <ul className="space-y-2.5">
                  {serviceBreakdown.map((svc) => (
                    <li key={svc.key} className="space-y-1 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-citizen-text dark:text-slate-200 truncate">
                          {isBn ? svc.labelBn : svc.labelEn}
                        </span>
                        <span className="shrink-0 font-semibold text-citizen-text dark:text-white taxpay-type-financial">
                          ৳ {formatTakaAmount(svc.amount)} ({svc.sharePercent % 1 ? svc.sharePercent.toFixed(1) : svc.sharePercent.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-700 overflow-hidden" aria-hidden="true">
                        <div className="h-full rounded-full bg-taxpay-primary" style={{ width: `${Math.max(4, svc.sharePercent)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div role="status" className="py-5 text-center space-y-1.5 text-citizen-muted dark:text-slate-400">
                  <CircleHelp size={22} className="mx-auto" aria-hidden="true" />
                  <p className="text-sm font-medium">
                    {isBn ? 'এখনও কোনো পেমেন্ট কার্যক্রম নেই' : 'No payment activity yet'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <DashboardSummaryCards
        hasScopedOverview={hasScopedOverview}
        totalPaid={totalPaid}
        completedChallansCount={completedChallansCount}
        draftsCount={draftsCount}
        beneficiariesCount={beneficiariesCount}
        correctionsCount={correctionsCount}
      />
    </section>
  );
};
