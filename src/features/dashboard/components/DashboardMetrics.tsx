import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AppCardButton } from '../../../design-system/buttons';
import { AppSelectField } from '../../../design-system/forms';
import { DEFAULT_DASHBOARD_AY } from '../dashboardMetricsLogic';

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
}

export const DashboardMetrics: React.FC<DashboardMetricsProps> = ({
  totalPaid,
  completedChallansCount,
  draftsCount,
  beneficiariesCount,
  correctionsCount,
  selectedYear = DEFAULT_DASHBOARD_AY,
  availableYears = [DEFAULT_DASHBOARD_AY],
  onYearChange,
  selfPaid,
  paidForOthers,
  receivedTotal,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const hasScopedOverview = correctionsCount !== undefined;

  return (
    <section aria-label={isBn ? 'এক নজরে আপনার পেমেন্ট' : 'Payments at a glance'} className="space-y-4">
      {hasScopedOverview && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="taxpay-type-h2 font-bold text-slate-900 dark:text-white">
              {isBn ? 'এক নজরে আপনার পেমেন্ট' : 'Payments at a glance'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isBn
                ? `নথিভুক্ত মোট · করবর্ষ ${selectedYear} — আবেদনের কার্যক্রম, নিশ্চিত কর ক্রেডিট নয়`
                : `Total Recorded · AY ${selectedYear} — application activity, not confirmed tax credits`}
            </p>
          </div>
          {onYearChange && (
            <div className="w-44">
              <AppSelectField
                label={isBn ? 'করবর্ষ' : 'Assessment Year'}
                value={selectedYear}
                onChange={(e) => onYearChange(e.target.value)}
                options={availableYears.map((y) => ({ value: y, label: y }))}
                slotProps={{ htmlInput: { 'data-testid': 'dashboard-ay-select' } }}
              />
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <AppCardButton
          data-testid="metric-completed-payments"
          onClick={() => navigate('/history')}
          className="flex-col items-start bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-2 hover:border-[#2c5ead] transition-colors"
          sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
        >
          <span className="text-sm text-slate-500 font-medium uppercase tracking-wider">
            {hasScopedOverview ? (isBn ? `মোট নথিভুক্ত (${selectedYear})` : `Total Recorded (${selectedYear})`) : t('totalPaidSummary')}
          </span>
          <div className="text-3xl font-extrabold text-[#2c5ead] dark:text-blue-400 font-mono">
            ৳ {totalPaid.toLocaleString()}
          </div>
          <p className="text-sm text-slate-500">
            {isBn ? `মোট ${completedChallansCount}টি সম্পন্ন নমুনা চালান` : `Across ${completedChallansCount} sample challans`}
          </p>
          {hasScopedOverview && selfPaid !== undefined && paidForOthers !== undefined && (
            <div className="pt-1 text-sm text-slate-600 dark:text-slate-300 space-y-0.5 font-mono">
              <div>{isBn ? 'নিজের জন্য' : 'Self'}: ৳ {selfPaid.toLocaleString()} · {isBn ? 'অন্যের জন্য' : 'Others'}: ৳ {paidForOthers.toLocaleString()}</div>
              {receivedTotal !== undefined && receivedTotal > 0 && (
                <div className="text-[#2c5ead] dark:text-blue-400">
                  {isBn ? 'পৃথক প্রাপ্ত বরাদ্দ' : 'Received separately'}: ৳ {receivedTotal.toLocaleString()}
                </div>
              )}
            </div>
          )}
        </AppCardButton>

        <AppCardButton
          data-testid="metric-saved-drafts"
          onClick={() => navigate('/drafts')}
          className="flex-col items-start bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-2 hover:border-[#2c5ead] transition-colors"
          sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
        >
          <span className="text-sm text-slate-500 font-medium uppercase tracking-wider">{t('activeDraftsCount')}</span>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
            {draftsCount}
          </div>
          <p className="text-sm text-slate-500">
            {isBn ? 'সম্পন্ন করার জন্য অপেক্ষমাণ খসড়া' : 'Pending payment drafts ready to complete'}
          </p>
        </AppCardButton>

        {hasScopedOverview ? (
          <AppCardButton
            data-testid="metric-correction-requests"
            onClick={() => navigate('/corrections')}
            className="flex-col items-start bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-2 hover:border-[#2c5ead] transition-colors"
            sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
          >
            <span className="text-sm text-slate-500 font-medium uppercase tracking-wider">
              {isBn ? 'সংশোধন অনুরোধ' : 'Correction Requests'}
            </span>
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
              {correctionsCount}
            </div>
            <p className="text-sm text-slate-500">
              {isBn ? `${beneficiariesCount}টি সংরক্ষিত প্রাপক রেকর্ড` : `Review submitted requests (${beneficiariesCount} beneficiaries saved)`}
            </p>
          </AppCardButton>
        ) : (
          <AppCardButton
            onClick={() => navigate('/beneficiaries')}
            className="flex-col items-start bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-2 hover:border-[#2c5ead] transition-colors"
            sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
          >
            <span className="text-sm text-slate-500 font-medium uppercase tracking-wider">{t('beneficiariesCount')}</span>
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
              {beneficiariesCount}
            </div>
            <p className="text-sm text-slate-500">
              {isBn ? 'সংরক্ষিত পরিবার ও ক্লায়েন্ট প্রাপক' : 'Illustrative family and client records'}
            </p>
          </AppCardButton>
        )}
      </div>
    </section>
  );
};
