import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { FileCheck2, FilePenLine, ReceiptText } from 'lucide-react';
import { AppCardButton } from '../../../design-system/buttons';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';

interface DashboardSummaryCardsProps {
  hasScopedOverview: boolean;
  totalPaid: number;
  completedChallansCount: number;
  draftsCount: number | null;
  beneficiariesCount: number | null;
  correctionsCount?: number | null;
  selectedYear?: string;
  stacked?: boolean;
  loadState?: DashboardDataLoadState;
  onFocusFollowUp?: (tab: 'drafts' | 'requests') => void;
}

export const DashboardSummaryCards: React.FC<DashboardSummaryCardsProps> = ({
  hasScopedOverview,
  totalPaid,
  completedChallansCount,
  draftsCount,
  beneficiariesCount,
  correctionsCount,
  selectedYear,
  stacked = false,
  loadState = 'ready',
  onFocusFollowUp,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const isReady = loadState === 'ready';
  const draftsReady = isReady && draftsCount !== null;
  const correctionsReady = isReady && correctionsCount !== null && correctionsCount !== undefined;
  const beneficiariesReady = isReady && beneficiariesCount !== null;

  const cardClass = 'taxpay-card-flat taxpay-summary-metric w-full flex-col items-start gap-1 transition-colors';
  const completedUrl = selectedYear ? `/history?ay=${encodeURIComponent(selectedYear)}&status=Completed` : '/history';

  return (
    <div className={stacked ? 'taxpay-bento-metrics' : 'grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6'}>
      <AppCardButton
        surface="card"
        data-testid="metric-completed-payments"
        onClick={() => navigate(completedUrl)}
        className={cardClass}
        sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', justifyContent: 'space-between' }}
      >
        {isReady && completedChallansCount === 0 && (
          <small className="taxpay-summary-metric__badge bg-citizen-surface-subtle text-citizen-muted border border-citizen-border">
            {isBn ? 'কার্যক্রম নেই' : 'No activity'}
          </small>
        )}
        <span className="inline-flex items-center gap-1.5 text-sm text-citizen-muted font-normal min-[900px]:pr-24">
          <FileCheck2 size={16} aria-hidden="true" />
          {hasScopedOverview ? (isBn ? 'সম্পন্ন পেমেন্ট' : 'Completed Payments') : t('totalPaidSummary')}
        </span>
        <div className="text-[28px] leading-tight font-normal text-citizen-text taxpay-type-financial">
          {!isReady ? '—' : hasScopedOverview ? completedChallansCount : `৳ ${totalPaid.toLocaleString()}`}
        </div>
        <p className="text-sm text-citizen-muted font-normal">
          {!isReady
            ? (isBn ? 'পেমেন্টের সংখ্যা উপলব্ধ নয়' : 'Payment count unavailable')
            : isBn
              ? hasScopedOverview
                ? `${completedChallansCount}টি নথিভুক্ত চালান`
                : `মোট ${completedChallansCount}টি সম্পন্ন নমুনা চালান`
              : hasScopedOverview
                ? `${completedChallansCount} recorded ${completedChallansCount === 1 ? 'challan' : 'challans'}`
                : `Across ${completedChallansCount} sample challans`}
        </p>
      </AppCardButton>

      <AppCardButton
        surface="card"
        data-testid="metric-saved-drafts"
        onClick={() => (onFocusFollowUp ? onFocusFollowUp('drafts') : navigate('/drafts'))}
        className={cardClass}
        sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', justifyContent: 'space-between' }}
      >
        {draftsReady && draftsCount === 0 && (
          <small className="taxpay-summary-metric__badge bg-citizen-surface-subtle text-citizen-muted border border-citizen-border">
            {isBn ? 'কোনো খসড়া নেই' : 'No drafts'}
          </small>
        )}
        <span className="inline-flex items-center gap-1.5 text-sm text-citizen-muted font-normal min-[900px]:pr-24">
          <FilePenLine size={16} aria-hidden="true" />
          {t('activeDraftsCount')}
        </span>
        <div className="text-[28px] leading-tight font-normal text-citizen-text taxpay-type-financial">
          {draftsReady ? draftsCount : '—'}
        </div>
        <p className="text-sm text-citizen-muted font-normal">
          {!draftsReady
            ? (isBn ? 'খসড়ার সংখ্যা উপলব্ধ নয়' : 'Draft count unavailable')
            : draftsCount === 0
              ? (isBn ? 'কোনো খসড়া নেই' : 'No drafts')
              : (isBn ? 'সম্পন্ন করার জন্য অপেক্ষমাণ খসড়া' : 'Saved drafts ready to resume')}
        </p>
      </AppCardButton>

      {hasScopedOverview ? (
        <AppCardButton
          surface="card"
          data-testid="metric-correction-requests"
          onClick={() => (onFocusFollowUp ? onFocusFollowUp('requests') : navigate('/corrections'))}
          className={cardClass}
          sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', justifyContent: 'space-between' }}
        >
          <span className="inline-flex items-center gap-1.5 text-sm text-citizen-muted font-normal">
            <ReceiptText size={16} aria-hidden="true" />
            {isBn ? 'সংশোধনের আবেদন' : 'Correction Requests'}
          </span>
          <div className="text-[28px] leading-tight font-normal text-citizen-text taxpay-type-financial">
            {correctionsReady ? correctionsCount : '—'}
          </div>
          <p className="text-sm text-citizen-muted font-normal">
            {!correctionsReady
              ? (isBn ? 'আবেদনের সংখ্যা উপলব্ধ নয়' : 'Request count unavailable')
              : correctionsCount === 0
                ? (isBn ? 'কোনো সংশোধন আবেদন নেই' : 'No correction requests')
                : (isBn ? 'আবেদন ও অগ্রগতি দেখুন' : 'Review open and past requests')}
          </p>
        </AppCardButton>
      ) : (
        <AppCardButton
          surface="card"
          onClick={() => navigate('/beneficiaries')}
          className={cardClass}
          sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', justifyContent: 'space-between' }}
        >
          <span className="text-sm text-citizen-muted font-normal">{t('beneficiariesCount')}</span>
          <div className="text-[28px] leading-tight font-normal text-citizen-text taxpay-type-financial">
            {beneficiariesReady ? beneficiariesCount : '—'}
          </div>
          <p className="text-sm text-citizen-muted font-normal">
            {!beneficiariesReady
              ? (isBn ? 'প্রাপকের সংখ্যা উপলব্ধ নয়' : 'Beneficiary count unavailable')
              : (isBn ? 'সংরক্ষিত পরিবার ও ক্লায়েন্ট প্রাপক' : 'Illustrative family and client records')}
          </p>
        </AppCardButton>
      )}
    </div>
  );
};
