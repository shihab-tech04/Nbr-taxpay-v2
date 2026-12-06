import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';
import { ArrowRight, CircleHelp, LogIn, WalletCards } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { getThemeColors } from '../../../design-system/theme';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import { formatPaymentDateTime } from '../../../components/payments/unifiedPaymentHelpers';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';
import { BENTO_SERVICE_LABELS } from '../dashboardBentoTypes';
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
  isConnectedMode?: boolean;
  onRetry?: () => void;
}

export const DashboardGlanceHero: React.FC<DashboardGlanceHeroProps> = ({
  selectedYear, totalPaid, completedChallansCount, selfPaid, paidForOthers, receivedTotal,
  serviceBreakdown, largestServiceShare, latestPayment, loadState, isConnectedMode = false, onRetry,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const theme = useTheme();
  const chartServices = getThemeColors(theme.palette.mode).chart.services;

  const isReady = loadState === 'ready';
  const positiveServices = serviceBreakdown.filter((item) => item.amount > 0);
  const showChart = isReady && totalPaid > 0 && positiveServices.length > 0;
  const showZeroTaxServices = isReady && !showChart && completedChallansCount > 0 && serviceBreakdown.length > 0;
  const formattedShare = `${largestServiceShare % 1 ? largestServiceShare.toFixed(1) : largestServiceShare.toFixed(0)}%`;
  const hasReceivedOnly = isReady && completedChallansCount === 0 && (receivedTotal ?? 0) > 0;

  const legendItems = positiveServices.slice(0, 3).map((item) => ({
    key: item.key, label: isBn ? item.labelBn : item.labelEn,
    amount: item.amount, sharePercent: item.sharePercent,
    color: chartServices[item.key] || BENTO_SERVICE_LABELS.other.color,
  }));
  if (positiveServices.length > 3) {
    const restAmount = positiveServices.slice(3).reduce((sum, s) => sum + s.amount, 0);
    const restShare = Math.max(0, Math.round((100 - legendItems.reduce((sum, s) => sum + s.sharePercent, 0)) * 10) / 10);
    legendItems.push({ key: 'other', label: isBn ? 'অন্যান্য' : 'Other', amount: restAmount, sharePercent: restShare, color: chartServices.other });
  }
  let ringOffset = 0;
  const ringSegments = legendItems.map((seg) => {
    const length = Math.max(0, Math.min(100, seg.sharePercent));
    const offset = -ringOffset;
    ringOffset += length;
    return { ...seg, length, offset };
  });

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
              ? (isBn ? `সর্বশেষ পেমেন্ট: ৳ ${formatTakaAmount(latestPayment.amount)} · ${formatPaymentDateTime(latestPayment.createdAt, true)}` : `Latest payment: ৳ ${formatTakaAmount(latestPayment.amount)} · ${formatPaymentDateTime(latestPayment.createdAt, false)}`)
              : hasReceivedOnly
                ? (isBn ? 'এই করবর্ষে কোনো সরাসরি পেমেন্ট নেই; প্রাপ্ত বরাদ্দ পৃথকভাবে দেখানো হয়েছে।' : 'No direct payments recorded for this assessment year; received allocations are shown separately.')
                : (isBn ? 'এই করবর্ষে কোনো পেমেন্ট রেকর্ড নেই।' : 'No payments have been recorded for this assessment year.');

  const sourceDisclosure = isConnectedMode
    ? (isBn ? 'এই অ্যাকাউন্টে যুক্ত পেমেন্ট — অ্যাপ্লিকেশন কার্যক্রম, নিশ্চিত কর ক্রেডিট নয়' : 'Payments linked to this account — application activity, not confirmed tax credits')
    : (isBn ? 'নমুনা সেশন কার্যক্রম — অ্যাপ্লিকেশন কার্যক্রম, নিশ্চিত কর ক্রেডিট নয়' : 'Sample session activity — application activity, not confirmed tax credits');

  const whiteActionSx = {
    bgcolor: 'common.white', color: 'var(--color-taxpay-primary)', borderColor: 'common.white', fontWeight: 400,
    '&:hover': { bgcolor: 'var(--color-taxpay-tint)', borderColor: 'common.white' },
  };
  const scopedHistoryUrl = `/history?ay=${encodeURIComponent(selectedYear)}&status=Completed`;

  return (
    <div data-testid="dashboard-payments-glance" className="taxpay-overview-feature h-full lg:min-h-[318px] px-5 py-5 sm:px-[23px] sm:py-5 flex flex-col justify-between gap-4 min-w-0">
      <div className="space-y-1">
        <p className="inline-flex items-center gap-2 text-sm font-normal tracking-wide text-white/90">
          <WalletCards size={16} aria-hidden="true" />
          <span>{isBn ? `পেমেন্ট কার্যক্রম · ${selectedYear}` : `PAYMENT ACTIVITY · ${selectedYear}`}</span>
        </p>
        <h2 className="taxpay-type-h2 font-semibold text-white">{isBn ? 'এক নজরে আপনার পেমেন্ট' : 'Payments at a glance'}</h2>
        <p data-testid="dashboard-source-indicator" className="text-sm font-normal text-white/90">{sourceDisclosure}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] gap-4 items-center min-w-0">
        <div className="space-y-2 min-w-0">
          <div data-testid="dashboard-overview-total" className="taxpay-overview-amount text-white taxpay-type-financial break-words">
            {isReady ? `৳ ${formatTakaAmount(totalPaid)}` : '—'}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p role={loadState === 'error' || loadState === 'unauthorized' ? 'alert' : 'status'} className="text-sm font-normal text-white/95 leading-snug">{statusLine}</p>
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
          {isReady && ((totalPaid > 0 && selfPaid !== undefined && paidForOthers !== undefined) || (receivedTotal !== undefined && receivedTotal > 0)) && (
            <div data-testid="dashboard-overview-splits" className="pt-0.5 text-sm font-normal text-white/90 space-y-0.5 taxpay-type-financial">
              {totalPaid > 0 && selfPaid !== undefined && paidForOthers !== undefined && (
                <div>{isBn ? 'নিজের জন্য' : 'Self'}: ৳ {formatTakaAmount(selfPaid)} · {isBn ? 'অন্যের জন্য' : 'Others'}: ৳ {formatTakaAmount(paidForOthers)}</div>
              )}
              {receivedTotal !== undefined && receivedTotal > 0 && (
                <div className="text-white font-normal">{isBn ? 'পৃথক প্রাপ্ত বরাদ্দ' : 'Received separately'}: ৳ {formatTakaAmount(receivedTotal)}</div>
              )}
            </div>
          )}
        </div>

        {showChart ? (
          <div data-testid="dashboard-hero-service-ring" aria-label={isBn ? 'নথিভুক্ত সেবার বিভাজন' : 'Recorded service distribution'} className="min-w-0 rounded-xl bg-white/10 border border-white/20 p-3.5 flex flex-col sm:flex-row items-center gap-3.5">
            <div className="relative w-[116px] h-[116px] shrink-0">
              <svg viewBox="0 0 120 120" className="w-[116px] h-[116px]" role="img" aria-label={`${isBn ? 'সর্বোচ্চ অংশ' : 'Largest share'} ${formattedShare}`}>
                <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="14" />
                {ringSegments.map((seg) => (
                  <circle key={seg.key} cx="60" cy="60" r="46" fill="none" stroke={seg.color} strokeWidth="14" pathLength={100} strokeDasharray={`${seg.length} 100`} strokeDashoffset={seg.offset} transform="rotate(-90 60 60)" />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2 pointer-events-none">
                <span className="text-base font-normal text-white leading-tight taxpay-type-financial">{formattedShare}</span>
                <span className="text-sm font-normal text-white/90 leading-tight">{isBn ? 'সর্বোচ্চ' : 'Largest'}</span>
              </div>
            </div>
            <ul className="flex-1 w-full min-w-0 space-y-1.5 text-sm">
              {legendItems.map((item) => (
                <li key={item.key} className="flex items-baseline justify-between gap-2 text-white/95">
                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate font-normal">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="shrink-0 text-white font-normal taxpay-type-financial">
                    {item.sharePercent % 1 ? item.sharePercent.toFixed(1) : item.sharePercent.toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : showZeroTaxServices ? (
          <div data-testid="dashboard-hero-service-ring" className="min-w-0 rounded-xl bg-white/10 border border-white/20 p-3.5 space-y-1.5 text-sm text-white/95">
            {serviceBreakdown.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2">
                <span className="font-normal text-white">{isBn ? item.labelBn : item.labelEn}</span>
                <span className="taxpay-type-financial font-normal">{item.count} {isBn ? 'চালান' : item.count === 1 ? 'challan' : 'challans'} · ৳ 0</span>
              </div>
            ))}
          </div>
        ) : (
          <div role="status" className="min-w-0 rounded-xl bg-white/10 border border-white/15 px-3.5 py-4 flex items-center gap-2.5 text-white/95 text-sm font-normal">
            <CircleHelp size={20} className="shrink-0" aria-hidden="true" />
            <span>
              {loadState === 'loading' ? (isBn ? 'পেমেন্ট কার্যক্রম লোড হচ্ছে…' : 'Loading payment activity…')
                : loadState === 'error' ? (isBn ? 'পেমেন্টের বিভাজন পাওয়া যায়নি' : 'Payment distribution unavailable')
                : loadState === 'unlinked' ? (isBn ? 'প্রোফাইল যুক্ত না থাকায় বিভাজন নেই' : 'Distribution unavailable until profile is linked')
                : loadState === 'unauthorized' ? (isBn ? 'পুনরায় লগইন প্রয়োজন' : 'Login required to view distribution')
                : (isBn ? 'এই করবর্ষে দেখানোর মতো পেমেন্ট বিভাজন নেই' : 'No payment distribution for this year yet')}
            </span>
          </div>
        )}
      </div>

      <div>
        {completedChallansCount > 0 || !isReady ? (
          <AppButton actionType="secondary" surface="outlined" size="small" data-testid="dashboard-hero-history-cta" endIcon={<ArrowRight size={15} />} onClick={() => navigate(loadState === 'unauthorized' ? '/login?returnTo=/dashboard' : scopedHistoryUrl)} sx={whiteActionSx}>
            {loadState === 'unauthorized' ? (isBn ? 'পুনরায় লগইন করুন' : 'Login again') : (isBn ? 'পেমেন্ট ইতিহাস দেখুন' : 'View payment history')}
          </AppButton>
        ) : (
          <AppButton actionType="secondary" surface="outlined" size="small" data-testid="dashboard-hero-first-payment-cta" endIcon={<ArrowRight size={15} />} onClick={() => navigate('/all-taxes')} sx={whiteActionSx}>
            {isBn ? 'প্রথম পেমেন্ট করুন' : 'Make your first payment'}
          </AppButton>
        )}
      </div>
    </div>
  );
};
