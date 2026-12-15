import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, UsersRound } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';
import type { DashboardTopBeneficiary } from '../dashboardOverviewLogic';
import type { DashboardRelationshipSpendingItem } from '../dashboardRelationshipLogic';
import type { BentoAnalyticsProjection, BentoRelationshipTag, BentoServiceKey } from '../dashboardBentoProjection';
import { DEFAULT_DASHBOARD_AY } from '../dashboardMetricsLogic';
import { DashboardRecipientRelationshipsCard } from './DashboardRecipientRelationshipsCard';
import { DashboardTopBeneficiariesCard } from './DashboardTopBeneficiariesCard';
import { DashboardPaymentBreakdownDetails } from './DashboardPaymentBreakdownDetails';

interface DashboardRecipientsSectionProps {
  totalPaid: number;
  selfPaid: number;
  paidForOthers: number;
  topBeneficiaries: readonly DashboardTopBeneficiary[];
  relationshipBreakdown?: readonly DashboardRelationshipSpendingItem[];
  selectedYear?: string;
  allProjection?: BentoAnalyticsProjection;
  filteredProjection?: BentoAnalyticsProjection;
  activeService?: BentoServiceKey | 'all';
  onSelectService?: (service: BentoServiceKey | 'all') => void;
  loadState?: DashboardDataLoadState;
  onRetry?: () => void;
}

export const DashboardRecipientsSection: React.FC<DashboardRecipientsSectionProps> = ({
  totalPaid, selfPaid, paidForOthers, topBeneficiaries, selectedYear = DEFAULT_DASHBOARD_AY,
  allProjection, filteredProjection, activeService = 'all', onSelectService, loadState = 'ready', onRetry,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const [activeTag, setActiveTag] = useState<BentoRelationshipTag | null>(null);
  const isReady = loadState === 'ready';

  const fallbackProjection = useMemo<BentoAnalyticsProjection>(() => ({
    totalMinor: Math.round(totalPaid * 100),
    totalAmount: totalPaid,
    paymentCount: topBeneficiaries.reduce((max, b) => Math.max(max, b.paymentCount), totalPaid > 0 ? 1 : 0),
    selfMinor: Math.round(selfPaid * 100),
    forOthersMinor: Math.round(paidForOthers * 100),
    unknownRecipientMinor: Math.max(0, Math.round((totalPaid - selfPaid - paidForOthers) * 100)),
    byService: [],
    byTag: [],
    byBeneficiary: topBeneficiaries.map((b) => ({
      tin: b.tin, maskedTin: b.maskedTin, displayName: b.displayName, savedBeneficiaryId: null,
      tag: 'unassigned', relationshipLabel: b.relationshipLabel,
      amountMinor: Math.round(b.totalAmount * 100), amount: b.totalAmount,
      paymentCount: b.paymentCount, relativePercent: b.relativePercent,
    })),
    unclassified: { recipientKnownMinor: 0, recipientMissingMinor: 0, untaggedRecipientCount: 0, missingRecipientPaymentCount: 0 },
    omittedRecords: 0,
  }), [paidForOthers, selfPaid, topBeneficiaries, totalPaid]);

  const effectiveAll = allProjection ?? fallbackProjection;
  const effectiveFiltered = filteredProjection ?? effectiveAll;
  const displayedBeneficiaries = useMemo(() => {
    const list = activeTag ? effectiveFiltered.byBeneficiary.filter((b) => b.tag === activeTag) : effectiveFiltered.byBeneficiary;
    return list.slice(0, 5);
  }, [activeTag, effectiveFiltered.byBeneficiary]);

  const handleOpenBeneficiary = (tin: string, savedId: string | null) => {
    navigate(savedId ? `/beneficiaries?openTin=${encodeURIComponent(tin)}` : `/history?ay=${encodeURIComponent(selectedYear)}&recipientTin=${encodeURIComponent(tin)}`);
  };

  const isEmptyReady = isReady && effectiveAll.totalMinor === 0 && activeService === 'all';

  return (
    <section data-testid="dashboard-payment-analytics" aria-labelledby="dashboard-payment-analytics-title" className="space-y-3.5">
      <div data-testid="dashboard-payment-recipients" className="space-y-3.5">
        <h2 id="dashboard-payment-analytics-title" className="taxpay-type-h2 text-citizen-text">
          {isBn ? 'পেমেন্টের প্রাপক' : 'Payment recipients'}
        </h2>

        {isEmptyReady ? (
          <div role="status" className="taxpay-card-flat p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-citizen-primary-light text-taxpay-primary inline-flex items-center justify-center shrink-0" aria-hidden="true">
                <UsersRound size={22} />
              </span>
              <div className="space-y-1 min-w-0">
                <h3 className="text-base font-semibold text-citizen-text">{isBn ? 'এখনও কোনো পেমেন্ট সম্পর্ক নেই' : 'No payment relationships yet'}</h3>
                <p className="text-sm text-citizen-muted">
                  {isBn ? 'অন্য করদাতার জন্য পেমেন্ট করলে সম্পর্ক ও শীর্ষ উপকারভোগীরা এখানে দেখা যাবে।' : 'Relationships and top beneficiaries will appear after you record a payment for another taxpayer.'}
                </p>
              </div>
            </div>
            <div className="shrink-0">
              <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={15} />} onClick={() => navigate('/beneficiaries')}>
                {isBn ? 'উপকারভোগী পরিচালনা' : 'Manage beneficiaries'}
              </AppButton>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {!isReady ? (
                <article className="taxpay-card-flat min-w-0 min-h-[260px] p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <h3 className="taxpay-type-h3 text-citizen-text">{isBn ? 'পেমেন্ট সম্পর্ক' : 'Payment relationships'}</h3>
                  <div role={loadState === 'error' || loadState === 'unauthorized' ? 'alert' : 'status'} data-testid="dashboard-relationships-state" className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 space-y-2.5">
                    <p className="text-sm font-normal text-citizen-text">
                      {loadState === 'loading' ? (isBn ? 'প্রাপকের তথ্য লোড হচ্ছে…' : 'Loading recipient activity…')
                        : loadState === 'error' ? (isBn ? 'প্রাপকের তথ্য লোড করা যায়নি' : 'Could not load recipient activity')
                        : loadState === 'unlinked' ? (isBn ? 'টিআইএন প্রোফাইল যুক্ত নেই' : 'No taxpayer profile linked')
                        : (isBn ? 'পুনরায় লগইন প্রয়োজন' : 'Login required')}
                    </p>
                    {loadState === 'error' && onRetry && <AppButton actionType="secondary" surface="outlined" size="small" onClick={onRetry}>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</AppButton>}
                    {loadState === 'unauthorized' && <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => navigate('/login?returnTo=/dashboard')}>{isBn ? 'লগইন' : 'Login'}</AppButton>}
                  </div>
                </article>
              ) : (
                <DashboardRecipientRelationshipsCard
                  projection={effectiveFiltered}
                  selectedYear={selectedYear}
                  activeService={activeService}
                  activeTag={activeTag}
                  onSelectTag={setActiveTag}
                  onResetFilters={() => { setActiveTag(null); onSelectService?.('all'); }}
                  onOpenBeneficiary={handleOpenBeneficiary}
                />
              )}

              <DashboardTopBeneficiariesCard
                beneficiaries={displayedBeneficiaries}
                loadState={loadState}
                onRetry={onRetry}
                onOpenBeneficiary={handleOpenBeneficiary}
              />
            </div>

            {isReady && (
              <DashboardPaymentBreakdownDetails
                allProjection={effectiveAll}
                selectedYear={selectedYear}
                activeService={activeService}
                onToggleService={(key) => { setActiveTag(null); onSelectService?.(activeService === key ? 'all' : key); }}
                onClearService={() => { setActiveTag(null); onSelectService?.('all'); }}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
};
