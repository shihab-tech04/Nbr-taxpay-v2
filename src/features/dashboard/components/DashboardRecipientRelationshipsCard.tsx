import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import {
  bentoChartPercentage, BENTO_SERVICE_LABELS,
  type BentoAnalyticsProjection, type BentoRelationshipTag, type BentoServiceKey,
} from '../dashboardBentoProjection';
import { DashboardRelationshipAdvancedPanel } from './DashboardRelationshipAdvancedPanel';

interface DashboardRecipientRelationshipsCardProps {
  projection: BentoAnalyticsProjection;
  selectedYear: string;
  activeService: BentoServiceKey | 'all';
  activeTag: BentoRelationshipTag | null;
  onSelectTag: (tag: BentoRelationshipTag | null) => void;
  onResetFilters: () => void;
  onOpenBeneficiary: (tin: string, savedId: string | null) => void;
}

export const DashboardRecipientRelationshipsCard: React.FC<DashboardRecipientRelationshipsCardProps> = ({
  projection, selectedYear, activeService, activeTag, onSelectTag, onResetFilters, onOpenBeneficiary,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();

  const hasData = projection.totalMinor > 0;
  const recordedMinor = Math.max(0, projection.totalMinor - projection.unclassified.recipientMissingMinor);
  const coveragePct = bentoChartPercentage(recordedMinor, projection.totalMinor);
  const money = (minor: number) => `৳ ${formatTakaAmount(minor / 100)}`;

  return (
    <article data-testid="dashboard-beneficiary-breakdown" aria-labelledby="taxpay-unified-rel-title" className="taxpay-card-flat min-w-0 p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="taxpay-unified-rel-title" className="taxpay-type-h3 text-citizen-text">
            {isBn ? 'পেমেন্ট সম্পর্ক' : 'Payment relationships'}
          </h3>
          {activeService !== 'all' && (
            <span className="text-sm font-semibold text-taxpay-primary dark:text-blue-300">
              {isBn ? BENTO_SERVICE_LABELS[activeService].bn : BENTO_SERVICE_LABELS[activeService].en}
            </span>
          )}
        </div>

        {hasData ? (
          <>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="text-citizen-muted">
                  {isBn ? 'প্রাপকের তথ্য নথিভুক্ত আছে' : 'With a recorded recipient'}
                </span>
                <strong data-testid="dashboard-recipient-coverage" className="font-bold text-citizen-text taxpay-type-financial">
                  {coveragePct % 1 ? coveragePct.toFixed(1) : coveragePct.toFixed(0)}%
                </strong>
              </div>
              <div className="h-2.5 w-full rounded-full bg-citizen-surface-subtle border border-citizen-border overflow-hidden" aria-hidden="true">
                <div className="h-full rounded-full bg-taxpay-primary transition-all" style={{ width: `${Math.min(100, coveragePct)}%` }} />
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm">
              <div className="taxpay-surface-subtle p-3 space-y-0.5">
                <dt className="text-citizen-muted">{isBn ? 'অন্য করদাতা' : 'Other taxpayers'}</dt>
                <dd className="font-bold text-citizen-text taxpay-type-financial">{money(projection.forOthersMinor)}</dd>
              </div>
              <div className="taxpay-surface-subtle p-3 space-y-0.5">
                <dt className="text-citizen-muted">{isBn ? 'নথিভুক্ত নয়' : 'Not recorded'}</dt>
                <dd className="font-bold text-citizen-text taxpay-type-financial">{money(projection.unknownRecipientMinor)}</dd>
              </div>
              <div className="taxpay-surface-subtle p-3 space-y-0.5">
                <dt className="text-citizen-muted">{isBn ? 'নিজের জন্য' : 'For myself'}</dt>
                <dd className="font-bold text-citizen-text taxpay-type-financial">{money(projection.selfMinor)}</dd>
              </div>
            </dl>

            {projection.unclassified.recipientKnownMinor > 0 && (
              <p role="status" className="text-sm text-citizen-muted bg-citizen-surface-subtle border border-citizen-border rounded-xl px-3.5 py-2.5">
                {isBn
                  ? `${projection.unclassified.untaggedRecipientCount} জন প্রাপকের (${money(projection.unclassified.recipientKnownMinor)}) সম্পর্ক ট্যাগ এখনো যুক্ত হয়নি।`
                  : `${projection.unclassified.untaggedRecipientCount} recipient${projection.unclassified.untaggedRecipientCount === 1 ? '' : 's'} (${money(projection.unclassified.recipientKnownMinor)}) have no saved relationship tag yet.`}
              </p>
            )}

            <DashboardRelationshipAdvancedPanel
              projection={projection}
              selectedYear={selectedYear}
              activeService={activeService}
              activeTag={activeTag}
              onSelectTag={onSelectTag}
              onResetFilters={onResetFilters}
              onOpenBeneficiary={onOpenBeneficiary}
            />
          </>
        ) : (
          <p role="status" className="text-sm text-citizen-muted py-4">
            {isBn ? 'এই ফিল্টারে কোনো পেমেন্ট সম্পর্ক পাওয়া যায়নি।' : 'No payment relationships match this filter.'}
          </p>
        )}
      </div>

      <div>
        <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={15} />} onClick={() => navigate('/beneficiaries')}>
          {isBn ? 'উপকারভোগী পরিচালনা' : 'Manage beneficiaries'}
        </AppButton>
      </div>
    </article>
  );
};
