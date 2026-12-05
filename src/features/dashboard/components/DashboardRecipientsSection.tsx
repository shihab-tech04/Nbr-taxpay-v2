import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { DashboardTopBeneficiary } from '../dashboardOverviewLogic';

interface DashboardRecipientsSectionProps {
  totalPaid: number;
  selfPaid: number;
  paidForOthers: number;
  topBeneficiaries: readonly DashboardTopBeneficiary[];
}

export const DashboardRecipientsSection: React.FC<DashboardRecipientsSectionProps> = ({
  totalPaid,
  selfPaid,
  paidForOthers,
  topBeneficiaries,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const othersPercent = totalPaid > 0 ? Math.min(100, Math.round((paidForOthers / totalPaid) * 100)) : 0;

  return (
    <section
      data-testid="dashboard-payment-recipients"
      aria-labelledby="dashboard-payment-analytics-title"
      className="space-y-3"
    >
      <h2 id="dashboard-payment-analytics-title" className="taxpay-type-h2 text-citizen-text">
        {isBn ? 'পেমেন্টের প্রাপক' : 'Payment recipients'}
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <article
          aria-labelledby="taxpay-unified-rel-title"
          className="taxpay-card-flat min-w-0 min-h-[290px] p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3 flex-1 flex flex-col">
            <h3 id="taxpay-unified-rel-title" className="taxpay-type-h3 text-citizen-text">
              {isBn ? 'পেমেন্ট সম্পর্ক' : 'Payment relationships'}
            </h3>
            {topBeneficiaries.length > 0 || paidForOthers > 0 ? (
              <>
                <p className="text-sm text-citizen-muted">
                  {isBn ? 'অন্য করদাতাদের জন্য পরিশোধ' : 'Amounts paid for other taxpayers'}
                </p>
                <div className="text-2xl sm:text-3xl font-bold text-citizen-text taxpay-type-financial">
                  ৳ {paidForOthers.toLocaleString()}
                </div>
                <div className="h-2 w-full rounded-full bg-citizen-surface-subtle border border-citizen-border overflow-hidden" aria-hidden="true">
                  <div className="h-full rounded-full bg-taxpay-primary transition-all" style={{ width: `${othersPercent}%` }} />
                </div>
                <p className="text-sm text-citizen-muted taxpay-type-financial">
                  {isBn ? 'নিজের জন্য' : 'For myself'}: ৳ {selfPaid.toLocaleString()} ({100 - othersPercent}%)
                </p>
              </>
            ) : (
              <div role="status" className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 space-y-2.5">
                <span className="w-11 h-11 rounded-xl bg-citizen-primary-light text-taxpay-primary inline-flex items-center justify-center" aria-hidden="true">
                  <Users size={22} />
                </span>
                <p className="text-sm font-semibold text-citizen-text">
                  {isBn ? 'এখনও কোনো পেমেন্ট সম্পর্ক নেই' : 'No payment relationships yet'}
                </p>
                <p className="text-sm text-citizen-muted max-w-[300px]">
                  {isBn
                    ? 'অন্য করদাতার জন্য পেমেন্ট করলে সম্পর্কগুলো এখানে দেখা যাবে।'
                    : 'Relationships will appear after you record a payment for another taxpayer.'}
                </p>
              </div>
            )}
          </div>
          <div>
            <AppButton
              actionType="secondary"
              surface="ghost"
              size="small"
              endIcon={<ArrowRight size={15} />}
              onClick={() => navigate('/beneficiaries')}
            >
              {isBn ? 'উপকারভোগী পরিচালনা' : 'Manage beneficiaries'}
            </AppButton>
          </div>
        </article>

        <article
          aria-labelledby="taxpay-unified-top-title"
          className="taxpay-card-flat min-w-0 min-h-[290px] p-5 sm:p-6 flex flex-col space-y-4"
        >
          <h3 id="taxpay-unified-top-title" className="taxpay-type-h3 text-citizen-text">
            {isBn ? 'শীর্ষ উপকারভোগী' : 'Top beneficiaries'}
          </h3>
          {topBeneficiaries.length > 0 ? (
            <ol className="divide-y divide-citizen-border flex-1" data-testid="dashboard-top-beneficiaries">
              {topBeneficiaries.map((ben, index) => (
                <li key={ben.tin} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold text-citizen-text truncate">
                      {index + 1}. {ben.displayName}{' '}
                      <span className="font-mono text-citizen-muted">({ben.maskedTin})</span>
                    </span>
                    <strong className="shrink-0 font-bold text-citizen-text taxpay-type-financial">
                      ৳ {ben.totalAmount.toLocaleString()}
                    </strong>
                  </div>
                  <p className="text-sm text-citizen-muted">
                    {ben.relationshipLabel} · {ben.paymentCount} {isBn ? 'পেমেন্ট' : ben.paymentCount === 1 ? 'payment' : 'payments'}
                  </p>
                  <div className="h-2 w-full rounded-full bg-citizen-surface-subtle border border-citizen-border overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-taxpay-secondary transition-all" style={{ width: `${ben.relativePercent}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div role="status" className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 space-y-2.5">
              <span className="w-11 h-11 rounded-xl bg-citizen-primary-light text-taxpay-primary inline-flex items-center justify-center" aria-hidden="true">
                <Users size={22} />
              </span>
              <p className="text-sm font-semibold text-citizen-text">
                {isBn ? 'দেখানোর মতো উপকারভোগী নেই' : 'No beneficiaries to show'}
              </p>
              <p className="text-sm text-citizen-muted max-w-[300px]">
                {isBn
                  ? 'যাদের জন্য সবচেয়ে বেশি পরিশোধ করেছেন তাঁরা এখানে দেখানো হবে।'
                  : 'Your highest-paid beneficiaries for this assessment year will appear here.'}
              </p>
            </div>
          )}
        </article>
      </div>
    </section>
  );
};
