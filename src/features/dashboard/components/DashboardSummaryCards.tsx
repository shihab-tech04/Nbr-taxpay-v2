import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { FileCheck2, FilePenLine, ReceiptText } from 'lucide-react';
import { AppCardButton } from '../../../design-system/buttons';

interface DashboardSummaryCardsProps {
  hasScopedOverview: boolean;
  totalPaid: number;
  completedChallansCount: number;
  draftsCount: number;
  beneficiariesCount: number;
  correctionsCount?: number;
}

export const DashboardSummaryCards: React.FC<DashboardSummaryCardsProps> = ({
  hasScopedOverview,
  totalPaid,
  completedChallansCount,
  draftsCount,
  beneficiariesCount,
  correctionsCount,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
      <AppCardButton
        data-testid="metric-completed-payments"
        onClick={() => navigate('/history')}
        className="flex-col items-start bg-citizen-surface dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-citizen-border dark:border-slate-800 space-y-1.5 hover:border-taxpay-primary transition-colors"
        sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
      >
        <span className="inline-flex items-center gap-1.5 text-sm text-citizen-muted dark:text-slate-400 font-medium">
          <FileCheck2 size={16} aria-hidden="true" />
          {hasScopedOverview ? (isBn ? 'সম্পন্ন পেমেন্ট' : 'Completed Payments') : t('totalPaidSummary')}
        </span>
        <div className="text-2xl sm:text-3xl font-extrabold text-taxpay-primary dark:text-blue-400 taxpay-type-financial">
          {hasScopedOverview ? completedChallansCount : `৳ ${totalPaid.toLocaleString()}`}
        </div>
        <p className="text-sm text-citizen-muted dark:text-slate-400">
          {isBn ? `মোট ${completedChallansCount}টি সম্পন্ন নমুনা চালান` : `Across ${completedChallansCount} sample challans`}
        </p>
      </AppCardButton>

      <AppCardButton
        data-testid="metric-saved-drafts"
        onClick={() => navigate('/drafts')}
        className="flex-col items-start bg-citizen-surface dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-citizen-border dark:border-slate-800 space-y-1.5 hover:border-taxpay-primary transition-colors"
        sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
      >
        <span className="inline-flex items-center gap-1.5 text-sm text-citizen-muted dark:text-slate-400 font-medium">
          <FilePenLine size={16} aria-hidden="true" />
          {t('activeDraftsCount')}
        </span>
        <div className="text-2xl sm:text-3xl font-extrabold text-citizen-text dark:text-white taxpay-type-financial">
          {draftsCount}
        </div>
        <p className="text-sm text-citizen-muted dark:text-slate-400">
          {draftsCount === 0
            ? isBn ? 'কোনো খসড়া নেই' : 'No drafts'
            : isBn ? 'সম্পন্ন করার জন্য অপেক্ষমাণ খসড়া' : 'Pending payment drafts ready to complete'}
        </p>
      </AppCardButton>

      {hasScopedOverview ? (
        <AppCardButton
          data-testid="metric-correction-requests"
          onClick={() => navigate('/corrections')}
          className="flex-col items-start bg-citizen-surface dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-citizen-border dark:border-slate-800 space-y-1.5 hover:border-taxpay-primary transition-colors"
          sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
        >
          <span className="inline-flex items-center gap-1.5 text-sm text-citizen-muted dark:text-slate-400 font-medium">
            <ReceiptText size={16} aria-hidden="true" />
            {isBn ? 'সংশোধনের আবেদন' : 'Correction Requests'}
          </span>
          <div className="text-2xl sm:text-3xl font-extrabold text-citizen-text dark:text-white taxpay-type-financial">
            {correctionsCount}
          </div>
          <p className="text-sm text-citizen-muted dark:text-slate-400">
            {isBn ? `${beneficiariesCount}টি সংরক্ষিত প্রাপক রেকর্ড` : `View requests (${beneficiariesCount} beneficiaries saved)`}
          </p>
        </AppCardButton>
      ) : (
        <AppCardButton
          onClick={() => navigate('/beneficiaries')}
          className="flex-col items-start bg-citizen-surface dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-citizen-border dark:border-slate-800 space-y-1.5 hover:border-taxpay-primary transition-colors"
          sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
        >
          <span className="text-sm text-citizen-muted dark:text-slate-400 font-medium uppercase tracking-wider">
            {t('beneficiariesCount')}
          </span>
          <div className="text-2xl sm:text-3xl font-extrabold text-citizen-text dark:text-white taxpay-type-financial">
            {beneficiariesCount}
          </div>
          <p className="text-sm text-citizen-muted dark:text-slate-400">
            {isBn ? 'সংরক্ষিত পরিবার ও ক্লায়েন্ট প্রাপক' : 'Illustrative family and client records'}
          </p>
        </AppCardButton>
      )}
    </div>
  );
};
