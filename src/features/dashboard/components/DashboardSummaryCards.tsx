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
  draftsCount: number;
  beneficiariesCount: number;
  correctionsCount?: number;
  stacked?: boolean;
  loadState?: DashboardDataLoadState;
}

export const DashboardSummaryCards: React.FC<DashboardSummaryCardsProps> = ({
  hasScopedOverview,
  totalPaid,
  completedChallansCount,
  draftsCount,
  beneficiariesCount,
  correctionsCount,
  stacked = false,
  loadState = 'ready',
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const isReady = loadState === 'ready';

  const cardClass =
    'taxpay-card-flat taxpay-summary-metric w-full flex-col items-start gap-1.5 transition-colors';

  return (
    <div className={stacked ? 'grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3.5 h-full' : 'grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6'}>
      <AppCardButton
        surface="card"
        data-testid="metric-completed-payments"
        onClick={() => navigate('/history')}
        className={cardClass}
        sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', justifyContent: 'space-between' }}
      >
        {isReady && completedChallansCount === 0 && (
          <small className="taxpay-summary-metric__badge bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            {isBn ? 'কার্যক্রম নেই' : 'No activity'}
          </small>
        )}
        <span className="inline-flex items-center gap-1.5 text-sm text-citizen-muted font-medium min-[800px]:pr-28">
          <FileCheck2 size={16} aria-hidden="true" />
          {hasScopedOverview ? (isBn ? 'সম্পন্ন পেমেন্ট' : 'Completed Payments') : t('totalPaidSummary')}
        </span>
        <div className="text-2xl sm:text-3xl font-extrabold text-citizen-primary taxpay-type-financial">
          {!isReady ? '—' : hasScopedOverview ? completedChallansCount : `৳ ${totalPaid.toLocaleString()}`}
        </div>
        <p className="text-sm text-citizen-muted">
          {!isReady
            ? (isBn ? 'পেমেন্টের সংখ্যা উপলব্ধ নয়' : 'Payment count unavailable')
            : isBn
              ? `মোট ${completedChallansCount}টি সম্পন্ন নমুনা চালান`
              : hasScopedOverview
                ? `Across ${completedChallansCount} recorded challans`
                : `Across ${completedChallansCount} sample challans`}
        </p>
      </AppCardButton>

      <AppCardButton
        surface="card"
        data-testid="metric-saved-drafts"
        onClick={() => navigate('/drafts')}
        className={cardClass}
        sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', justifyContent: 'space-between' }}
      >
        {isReady && draftsCount === 0 && (
          <small className="taxpay-summary-metric__badge bg-citizen-surface-subtle text-citizen-muted border border-citizen-border">
            {isBn ? 'খসড়া নেই' : 'No drafts'}
          </small>
        )}
        <span className="inline-flex items-center gap-1.5 text-sm text-citizen-muted font-medium min-[800px]:pr-28">
          <FilePenLine size={16} aria-hidden="true" />
          {t('activeDraftsCount')}
        </span>
        <div className="text-2xl sm:text-3xl font-extrabold text-citizen-text taxpay-type-financial">
          {isReady ? draftsCount : '—'}
        </div>
        <p className="text-sm text-citizen-muted">
          {!isReady
            ? (isBn ? 'খসড়ার সংখ্যা উপলব্ধ নয়' : 'Draft count unavailable')
            : draftsCount === 0
              ? isBn ? 'কোনো খসড়া নেই' : 'No drafts'
              : isBn ? 'সম্পন্ন করার জন্য অপেক্ষমাণ খসড়া' : 'Pending payment drafts ready to complete'}
        </p>
      </AppCardButton>

      {hasScopedOverview ? (
        <AppCardButton
          surface="card"
          data-testid="metric-correction-requests"
          onClick={() => navigate('/corrections')}
          className={cardClass}
          sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', justifyContent: 'space-between' }}
        >
          <small className="taxpay-summary-metric__badge bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300">
            {isBn ? 'আবেদন দেখুন' : 'View requests'}
          </small>
          <span className="inline-flex items-center gap-1.5 text-sm text-citizen-muted font-medium min-[800px]:pr-32">
            <ReceiptText size={16} aria-hidden="true" />
            {isBn ? 'সংশোধনের আবেদন' : 'Correction Requests'}
          </span>
          <div className="text-2xl sm:text-3xl font-extrabold text-citizen-text taxpay-type-financial">
            {isReady ? correctionsCount : '—'}
          </div>
          <p className="text-sm text-citizen-muted">
            {!isReady
              ? (isBn ? 'আবেদনের সংখ্যা উপলব্ধ নয়' : 'Request count unavailable')
              : isBn ? `${beneficiariesCount}টি সংরক্ষিত প্রাপক রেকর্ড` : `View requests (${beneficiariesCount} beneficiaries saved)`}
          </p>
        </AppCardButton>
      ) : (
        <AppCardButton
          surface="card"
          onClick={() => navigate('/beneficiaries')}
          className={cardClass}
          sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', justifyContent: 'space-between' }}
        >
          <span className="text-sm text-citizen-muted font-medium">
            {t('beneficiariesCount')}
          </span>
          <div className="text-2xl sm:text-3xl font-extrabold text-citizen-text taxpay-type-financial">
            {isReady ? beneficiariesCount : '—'}
          </div>
          <p className="text-sm text-citizen-muted">
            {isBn ? 'সংরক্ষিত পরিবার ও ক্লায়েন্ট প্রাপক' : 'Illustrative family and client records'}
          </p>
        </AppCardButton>
      )}
    </div>
  );
};
