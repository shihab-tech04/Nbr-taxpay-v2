import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CircleHelp, LogIn, WalletCards } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import { formatPaymentDateTime } from '../../../components/payments/unifiedPaymentHelpers';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';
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
  loadState: DashboardDataLoadState;
  onRetry?: () => void;
}

const SERVICE_SWATCH: Record<DashboardServiceBreakdownItem['key'], string> = {
  income_tax: '#7DD3FC',
  source_tax: '#F4C95D',
  travel_tax: '#86EFAC',
  gift_tax: '#D8B4FE',
};

function buildDonutGradient(items: readonly DashboardServiceBreakdownItem[]): string {
  if (items.length === 0) return 'conic-gradient(#65a0d9 0% 100%)';
  let cursor = 0;
  const stops = items.map((item) => {
    const start = cursor;
    cursor = Math.min(100, cursor + Math.max(2, item.sharePercent));
    return `${SERVICE_SWATCH[item.key]} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`;
  });
  if (cursor < 100) stops.push(`rgba(255,255,255,0.22) ${cursor.toFixed(2)}% 100%`);
  return `conic-gradient(${stops.join(', ')})`;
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

  const isReady = loadState === 'ready';
  const formattedShare = `${largestServiceShare % 1 ? largestServiceShare.toFixed(1) : largestServiceShare.toFixed(0)}%`;
  const hasReceivedOnly = isReady && completedChallansCount === 0 && (receivedTotal ?? 0) > 0;
  const statusLine =
    loadState === 'error'
      ? (isBn ? 'পেমেন্ট রেকর্ড লোড হয়নি। আবার চেষ্টা করুন অথবা পেমেন্ট ইতিহাস দেখুন।' : 'Payment records could not be loaded. Please retry or check payment history.')
      : loadState === 'loading'
        ? (isBn ? 'আপনার পেমেন্ট কার্যক্রম লোড হচ্ছে…' : 'Loading your recorded payment activity…')
        : loadState === 'unlinked'
          ? (isBn ? 'এই অ্যাকাউন্টের সঙ্গে কোনো অনুমোদিত টিআইএন প্রোফাইল যুক্ত নেই।' : 'No approved taxpayer profile is linked to this account yet.')
          : loadState === 'unauthorized'
            ? (isBn ? 'আপনার সেশনের মেয়াদ শেষ বা পরিবর্তিত হয়েছে। অনুগ্রহ করে আবার লগইন করুন।' : 'Your session expired or changed. Please login again to view account records.')
            : latestPayment
              ? (isBn ? `সর্বশেষ পেমেন্ট: ৳ ${formatTakaAmount(latestPayment.amount)} · ${formatPaymentDateTime(latestPayment.createdAt, true)}` : `Latest payment activity: ৳ ${formatTakaAmount(latestPayment.amount)} · ${formatPaymentDateTime(latestPayment.createdAt, false)}`)
              : hasReceivedOnly
                ? (isBn ? 'এই করবর্ষে কোনো সরাসরি পেমেন্ট নেই; পৃথক প্রাপ্ত বরাদ্দ নিচে দেখানো হয়েছে।' : 'No direct payments recorded for this assessment year; received allocations are shown separately.')
                : (isBn ? 'এই করবর্ষে কোনো পেমেন্ট রেকর্ড নেই।' : 'No payments have been recorded for this assessment year.');
  const whiteActionSx = { bgcolor: 'common.white', color: 'var(--color-taxpay-primary)', borderColor: 'common.white', fontWeight: 600, '&:hover': { bgcolor: 'var(--color-taxpay-tint)', borderColor: 'common.white' } };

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
            {isReady ? `৳ ${formatTakaAmount(totalPaid)}` : '—'}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p role={loadState === 'error' || loadState === 'unauthorized' ? 'alert' : 'status'} className="text-sm text-blue-50 leading-snug">{statusLine}</p>
            {loadState === 'error' && onRetry && (
              <AppButton actionType="secondary" surface="outlined" size="small" data-testid="dashboard-metrics-retry" onClick={onRetry} sx={whiteActionSx}>
                {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
              </AppButton>
            )}
            {loadState === 'unauthorized' && (
              <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<LogIn size={14} />} data-testid="dashboard-metrics-relogin" onClick={() => navigate('/login?returnTo=/dashboard')} sx={whiteActionSx}>
                {isBn ? 'লগইন' : 'Login'}
              </AppButton>
            )}
          </div>
          {isReady && selfPaid !== undefined && paidForOthers !== undefined && (
            <div data-testid="dashboard-overview-splits" className="pt-0.5 text-sm text-blue-100 space-y-1 taxpay-type-financial">
              <div>{isBn ? 'নিজের জন্য' : 'Self'}: ৳ {formatTakaAmount(selfPaid)} · {isBn ? 'অন্যের জন্য' : 'Others'}: ৳ {formatTakaAmount(paidForOthers)}</div>
              {receivedTotal !== undefined && receivedTotal > 0 && (
                <div className="text-white font-semibold">{isBn ? 'পৃথক প্রাপ্ত বরাদ্দ' : 'Received separately'}: ৳ {formatTakaAmount(receivedTotal)}</div>
              )}
            </div>
          )}
        </div>

        <div data-testid="dashboard-service-breakdown" aria-label={isBn ? 'নথিভুক্ত সেবার বিভাজন' : 'Recorded service distribution'} className="min-w-0 rounded-xl bg-white/10 border border-white/20 p-3.5 sm:p-4">
          {isReady && serviceBreakdown.length > 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-4 min-w-0">
              <div className="relative w-[132px] h-[132px] shrink-0 rounded-full p-[16px]" style={{ backgroundImage: buildDonutGradient(serviceBreakdown) }} role="img" aria-label={`${isBn ? 'সর্বোচ্চ অংশ' : 'Largest share'} ${formattedShare}`}>
                <div className="w-full h-full rounded-full bg-taxpay-primary dark:bg-[#1e3a6d] flex flex-col items-center justify-center text-center px-1">
                  <strong className="text-lg font-bold text-white leading-tight taxpay-type-financial">{formattedShare}</strong>
                  <span className="text-sm text-blue-100 leading-tight">{isBn ? 'শীর্ষ অংশ' : 'Top share'}</span>
                </div>
              </div>
              <div className="flex-1 w-full min-w-0 space-y-2">
                <div className="text-sm font-semibold text-white">{isBn ? 'নথিভুক্ত সেবার বিভাজন' : 'Recorded service distribution'}</div>
                <ul className="space-y-2 text-sm">
                  {serviceBreakdown.map((svc) => (
                    <li key={svc.key} className="space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-blue-50">
                        <span className="inline-flex items-center gap-1.5 font-medium break-words">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: SERVICE_SWATCH[svc.key] }} aria-hidden="true" />
                          {isBn ? svc.labelBn : svc.labelEn}
                        </span>
                        <span className="shrink-0 font-semibold text-white taxpay-type-financial">
                          ৳ {formatTakaAmount(svc.amount)} ({svc.sharePercent % 1 ? svc.sharePercent.toFixed(1) : svc.sharePercent.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden" aria-hidden="true">
                        <div className="h-full rounded-full" style={{ width: `${Math.max(4, svc.sharePercent)}%`, backgroundColor: SERVICE_SWATCH[svc.key] }} />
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
                {loadState === 'loading' ? (isBn ? 'পেমেন্ট কার্যক্রম লোড হচ্ছে…' : 'Loading payment activity…')
                  : loadState === 'error' ? (isBn ? 'পেমেন্টের বিভাজন পাওয়া যায়নি' : 'Payment distribution unavailable')
                  : loadState === 'unlinked' ? (isBn ? 'প্রোফাইল যুক্ত না থাকায় বিভাজন নেই' : 'Distribution unavailable until profile is linked')
                  : loadState === 'unauthorized' ? (isBn ? 'পুনরায় লগইন প্রয়োজন' : 'Login required to view distribution')
                  : (isBn ? 'এখনও কোনো পেমেন্ট কার্যক্রম নেই' : 'No payment activity yet')}
              </span>
            </div>
          )}
        </div>
      </div>

      <div>
        {completedChallansCount > 0 || !isReady ? (
          <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={15} />} onClick={() => navigate(loadState === 'unauthorized' ? '/login?returnTo=/dashboard' : '/history')} sx={whiteActionSx}>
            {loadState === 'unauthorized' ? (isBn ? 'পুনরায় লগইন করুন' : 'Login again') : (isBn ? 'পেমেন্ট ইতিহাস দেখুন' : 'View payment history')}
          </AppButton>
        ) : (
          <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={15} />} onClick={() => navigate('/all-taxes')} sx={whiteActionSx}>
            {isBn ? 'প্রথম পেমেন্ট করুন' : 'Make your first payment'}
          </AppButton>
        )}
      </div>
    </div>
  );
};
