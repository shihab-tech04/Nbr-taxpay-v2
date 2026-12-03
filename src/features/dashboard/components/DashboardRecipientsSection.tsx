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
      className="space-y-4"
    >
      <h2 id="dashboard-payment-analytics-title" className="taxpay-type-h2 font-semibold text-citizen-text dark:text-white">
        {isBn ? 'পেমেন্টের প্রাপক' : 'Payment recipients'}
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article
          aria-labelledby="taxpay-unified-rel-title"
          className="min-w-0 rounded-2xl border border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <h3 id="taxpay-unified-rel-title" className="taxpay-type-h3 font-semibold text-citizen-text dark:text-white">
              {isBn ? 'পেমেন্ট সম্পর্ক' : 'Payment relationships'}
            </h3>
            {topBeneficiaries.length > 0 || paidForOthers > 0 ? (
              <>
                <p className="text-sm text-citizen-muted dark:text-slate-400">
                  {isBn ? 'অন্য করদাতাদের জন্য পরিশোধ' : 'Amounts paid for other taxpayers'}
                </p>
                <div className="text-2xl sm:text-3xl font-bold text-citizen-text dark:text-white taxpay-type-financial">
                  ৳ {paidForOthers.toLocaleString()}
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
                  <div className="h-full rounded-full bg-taxpay-primary transition-all" style={{ width: `${othersPercent}%` }} />
                </div>
                <p className="text-sm text-citizen-muted dark:text-slate-400 taxpay-type-financial">
                  {isBn ? 'নিজের জন্য' : 'For myself'}: ৳ {selfPaid.toLocaleString()} ({100 - othersPercent}%)
                </p>
              </>
            ) : (
              <div role="status" className="rounded-xl border border-dashed border-citizen-border dark:border-slate-700 bg-citizen-surface-subtle dark:bg-slate-800/40 p-5 text-center space-y-2">
                <Users size={24} className="mx-auto text-citizen-muted" aria-hidden="true" />
                <p className="text-sm font-semibold text-citizen-text dark:text-white">
                  {isBn ? 'এখনও কোনো পেমেন্ট সম্পর্ক নেই' : 'No payment relationships yet'}
                </p>
                <p className="text-sm text-citizen-muted dark:text-slate-400">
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
              surface="outlined"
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
          className="min-w-0 rounded-2xl border border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4"
        >
          <h3 id="taxpay-unified-top-title" className="taxpay-type-h3 font-semibold text-citizen-text dark:text-white">
            {isBn ? 'শীর্ষ উপকারভোগী' : 'Top beneficiaries'}
          </h3>
          {topBeneficiaries.length > 0 ? (
            <ol className="space-y-3.5" data-testid="dashboard-top-beneficiaries">
              {topBeneficiaries.map((ben, index) => (
                <li key={ben.tin} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold text-citizen-text dark:text-white truncate">
                      {index + 1}. {ben.displayName}{' '}
                      <span className="font-mono text-citizen-muted dark:text-slate-400">({ben.maskedTin})</span>
                    </span>
                    <strong className="shrink-0 font-bold text-citizen-text dark:text-white taxpay-type-financial">
                      ৳ {ben.totalAmount.toLocaleString()}
                    </strong>
                  </div>
                  <p className="text-sm text-citizen-muted dark:text-slate-400">
                    {ben.relationshipLabel} · {ben.paymentCount} {isBn ? 'পেমেন্ট' : ben.paymentCount === 1 ? 'payment' : 'payments'}
                  </p>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-taxpay-secondary transition-all" style={{ width: `${ben.relativePercent}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div role="status" className="rounded-xl border border-dashed border-citizen-border dark:border-slate-700 bg-citizen-surface-subtle dark:bg-slate-800/40 p-5 text-center space-y-2">
              <Users size={24} className="mx-auto text-citizen-muted" aria-hidden="true" />
              <p className="text-sm font-semibold text-citizen-text dark:text-white">
                {isBn ? 'দেখানোর মতো উপকারভোগী নেই' : 'No beneficiaries to show'}
              </p>
              <p className="text-sm text-citizen-muted dark:text-slate-400">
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
