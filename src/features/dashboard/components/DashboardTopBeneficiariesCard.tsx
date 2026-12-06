import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import { AppButton, AppCardButton } from '../../../design-system/buttons';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';
import type { BentoBeneficiaryTotal } from '../dashboardBentoProjection';

interface DashboardTopBeneficiariesCardProps {
  beneficiaries: readonly BentoBeneficiaryTotal[];
  loadState: DashboardDataLoadState;
  onRetry?: () => void;
  onOpenBeneficiary: (tin: string, savedId: string | null) => void;
}

export const DashboardTopBeneficiariesCard: React.FC<DashboardTopBeneficiariesCardProps> = ({
  beneficiaries,
  loadState,
  onRetry,
  onOpenBeneficiary,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const isReady = loadState === 'ready';

  return (
    <article data-testid="dashboard-ranked-beneficiaries" aria-labelledby="taxpay-unified-top-title" className="taxpay-card-flat min-w-0 p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="space-y-4 flex-1 flex flex-col">
        <h3 id="taxpay-unified-top-title" className="taxpay-type-h3 text-citizen-text">
          {isBn ? 'শীর্ষ উপকারভোগী' : 'Top beneficiaries'}
        </h3>

        {!isReady ? (
          <div role={loadState === 'error' || loadState === 'unauthorized' ? 'alert' : 'status'} data-testid="dashboard-top-beneficiaries-state" className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 space-y-2.5">
            <p className="text-sm font-normal text-citizen-text">
              {loadState === 'loading' ? (isBn ? 'প্রাপকের তথ্য লোড হচ্ছে…' : 'Loading recipient activity…')
                : loadState === 'error' ? (isBn ? 'প্রাপকের তথ্য লোড করা যায়নি' : 'Could not load recipient activity')
                : loadState === 'unlinked' ? (isBn ? 'টিআইএন প্রোফাইল যুক্ত নেই' : 'No taxpayer profile linked')
                : (isBn ? 'পুনরায় লগইন প্রয়োজন' : 'Login required')}
            </p>
            {loadState === 'error' && onRetry && (
              <AppButton actionType="secondary" surface="outlined" size="small" onClick={onRetry}>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</AppButton>
            )}
            {loadState === 'unauthorized' && (
              <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => navigate('/login?returnTo=/dashboard')}>{isBn ? 'লগইন' : 'Login'}</AppButton>
            )}
          </div>
        ) : beneficiaries.length > 0 ? (
          <ol className="divide-y divide-citizen-border flex-1" data-testid="dashboard-top-beneficiaries">
            {beneficiaries.map((ben, index) => (
              <li key={ben.tin} className="py-2 first:pt-0 last:pb-0">
                <AppCardButton
                  surface="card"
                  data-testid={`top-beneficiary-rank-${index + 1}`}
                  onClick={() => onOpenBeneficiary(ben.tin, ben.savedBeneficiaryId)}
                  className="w-full rounded-lg border border-transparent hover:bg-citizen-surface-hover transition-colors"
                  sx={{ flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', gap: 0.75, p: 1, boxShadow: 'none', bgcolor: 'transparent' }}
                >
                  <div className="flex items-baseline justify-between gap-3 text-sm w-full">
                    <span className="font-normal text-citizen-text truncate">
                      {index + 1}. {ben.displayName} <span className="text-citizen-muted taxpay-type-financial">({ben.maskedTin})</span>
                    </span>
                    <span className="shrink-0 font-normal text-citizen-text taxpay-type-financial">৳ {formatTakaAmount(ben.amount)}</span>
                  </div>
                  <p className="text-sm font-normal text-citizen-muted">
                    {ben.relationshipLabel} · {ben.paymentCount} {isBn ? 'পেমেন্ট' : ben.paymentCount === 1 ? 'payment' : 'payments'}
                  </p>
                  <div className="h-2 w-full rounded-full bg-citizen-surface-subtle border border-citizen-border overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-taxpay-secondary transition-all" style={{ width: `${ben.relativePercent}%` }} />
                  </div>
                </AppCardButton>
              </li>
            ))}
          </ol>
        ) : (
          <div role="status" className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 space-y-2">
            <span className="w-11 h-11 rounded-xl bg-citizen-primary-light text-taxpay-primary inline-flex items-center justify-center" aria-hidden="true">
              <Users size={22} />
            </span>
            <p className="text-sm font-normal text-citizen-text">{isBn ? 'দেখানোর মতো উপকারভোগী নেই' : 'No beneficiaries to show'}</p>
            <p className="text-sm font-normal text-citizen-muted max-w-[300px]">
              {isBn ? 'যাদের জন্য সবচেয়ে বেশি পরিশোধ করেছেন তাঁরা এখানে দেখানো হবে।' : 'Your highest-paid beneficiaries for this assessment year will appear here.'}
            </p>
          </div>
        )}
      </div>

      <div>
        <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={15} />} onClick={() => navigate('/beneficiaries')}>
          {isBn ? 'সব উপকারভোগী দেখুন' : 'View all beneficiaries'}
        </AppButton>
      </div>
    </article>
  );
};
