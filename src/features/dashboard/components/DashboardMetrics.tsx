import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppSelectField } from '../../../design-system/forms';
import { DEFAULT_DASHBOARD_AY } from '../dashboardMetricsLogic';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';
import type { DashboardServiceBreakdownItem } from '../dashboardOverviewLogic';
import { DashboardGlanceHero } from './DashboardGlanceHero';
import { DashboardSummaryCards } from './DashboardSummaryCards';

interface DashboardMetricsProps {
  totalPaid: number;
  completedChallansCount: number;
  draftsCount: number | null;
  beneficiariesCount: number | null;
  correctionsCount?: number | null;
  selectedYear?: string;
  availableYears?: readonly string[];
  onYearChange?: (year: string) => void;
  selfPaid?: number;
  paidForOthers?: number;
  receivedTotal?: number;
  serviceBreakdown?: readonly DashboardServiceBreakdownItem[];
  largestServiceShare?: number;
  latestPayment?: { amount: number; createdAt: string } | null;
  loadState?: DashboardDataLoadState;
  isConnectedMode?: boolean;
  onRetry?: () => void;
  onFocusFollowUp?: (tab: 'drafts' | 'requests') => void;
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
  serviceBreakdown = [],
  largestServiceShare = 0,
  latestPayment = null,
  loadState = 'ready',
  isConnectedMode = false,
  onRetry,
  onFocusFollowUp,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const hasScopedOverview = correctionsCount !== undefined;

  return (
    <section aria-label={isBn ? 'আপনার করের সারসংক্ষেপ' : 'Your tax overview'} className="space-y-4">
      {hasScopedOverview && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h1 className="taxpay-type-h1 text-citizen-text">
              {isBn ? 'আপনার করের সারসংক্ষেপ' : 'Your tax overview'}
            </h1>
            <p className="text-sm text-citizen-muted">
              {isBn ? 'আপনার করবর্ষের পেমেন্ট, প্রাপক ও পরবর্তী করণীয়।' : 'Payments, recipients and follow-ups for your assessment year.'}
            </p>
          </div>
          {onYearChange && (
            <div className="w-full sm:w-48 shrink-0">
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

      {hasScopedOverview ? (
        <div className="taxpay-bento-summary">
          <div className="min-w-0">
            <DashboardGlanceHero
              selectedYear={selectedYear}
              totalPaid={totalPaid}
              completedChallansCount={completedChallansCount}
              selfPaid={selfPaid}
              paidForOthers={paidForOthers}
              receivedTotal={receivedTotal}
              serviceBreakdown={serviceBreakdown}
              largestServiceShare={largestServiceShare}
              latestPayment={latestPayment}
              loadState={loadState}
              isConnectedMode={isConnectedMode}
              onRetry={onRetry}
            />
          </div>
          <div className="min-w-0">
            <DashboardSummaryCards
              hasScopedOverview
              stacked
              totalPaid={totalPaid}
              completedChallansCount={completedChallansCount}
              draftsCount={draftsCount}
              beneficiariesCount={beneficiariesCount}
              correctionsCount={correctionsCount}
              selectedYear={selectedYear}
              loadState={loadState}
              onFocusFollowUp={onFocusFollowUp}
            />
          </div>
        </div>
      ) : (
        <DashboardSummaryCards
          hasScopedOverview={false}
          totalPaid={totalPaid}
          completedChallansCount={completedChallansCount}
          draftsCount={draftsCount}
          beneficiariesCount={beneficiariesCount}
          correctionsCount={correctionsCount}
          selectedYear={selectedYear}
          loadState={loadState}
        />
      )}
    </section>
  );
};
