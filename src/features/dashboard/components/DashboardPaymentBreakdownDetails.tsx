import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';
import { ArrowRight } from 'lucide-react';
import { AppButton, AppCardButton } from '../../../design-system/buttons';
import { getThemeColors } from '../../../design-system/theme';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import {
  bentoChartPercentage,
  type BentoAnalyticsProjection,
  type BentoServiceKey,
} from '../dashboardBentoProjection';

interface DashboardPaymentBreakdownDetailsProps {
  allProjection: BentoAnalyticsProjection;
  selectedYear: string;
  activeService: BentoServiceKey | 'all';
  onToggleService: (key: BentoServiceKey) => void;
  onClearService: () => void;
}

export const DashboardPaymentBreakdownDetails: React.FC<DashboardPaymentBreakdownDetailsProps> = ({
  allProjection,
  selectedYear,
  activeService,
  onToggleService,
  onClearService,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const theme = useTheme();
  const roleColors = getThemeColors(theme.palette.mode).chart.roles;

  const hasData = allProjection.totalMinor > 0;
  const money = (minor: number) => `৳ ${formatTakaAmount(minor / 100)}`;
  const rolePercent = (minor: number) => bentoChartPercentage(minor, allProjection.totalMinor);
  const selfPct = rolePercent(allProjection.selfMinor);
  const othersPct = rolePercent(allProjection.forOthersMinor);
  const unknownPct = rolePercent(allProjection.unknownRecipientMinor);
  const scopedHistoryUrl = `/history?ay=${encodeURIComponent(selectedYear)}&status=Completed`;

  return (
    <details data-testid="dashboard-payment-extra" className="taxpay-card-flat min-w-0 overflow-hidden">
      <summary className="cursor-pointer select-none px-5 py-4 text-base font-normal text-citizen-text">
        {isBn ? 'পেমেন্টের ধরন ও পরিশোধকারীর বিস্তারিত' : 'Payment breakdown by service and payer'}
      </summary>

      <div className="px-5 pb-5 pt-2 border-t border-citizen-border grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section data-testid="dashboard-service-breakdown" aria-labelledby="dashboard-service-breakdown-title" className="taxpay-surface-subtle p-4 sm:p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 id="dashboard-service-breakdown-title" className="taxpay-type-h4 text-citizen-text">
                {isBn ? 'পেমেন্টের ধরন অনুযায়ী' : 'By payment service'}
              </h3>
              <p className="text-sm font-normal text-citizen-muted">
                {isBn ? 'উপকারভোগীর ব্যয় ফিল্টার করতে ধরন বাছুন' : 'Select a service to filter beneficiary spending'}
              </p>
            </div>
            <span className="text-base font-normal text-citizen-text taxpay-type-financial">
              {hasData ? money(allProjection.totalMinor) : '—'}
            </span>
          </div>

          {hasData ? (
            <div className="space-y-2.5" role="group" aria-label={isBn ? 'পেমেন্টের ধরন নির্বাচন' : 'Select payment service'}>
              {allProjection.byService.filter((item) => item.amountMinor > 0).map((item) => {
                const label = isBn ? item.labelBn : item.labelEn;
                const pressed = activeService === item.key;
                return (
                  <AppCardButton
                    key={item.key}
                    surface="card"
                    data-service={item.key}
                    aria-pressed={pressed}
                    onClick={() => onToggleService(item.key)}
                    aria-label={`${label}: ${money(item.amountMinor)}, ${item.paymentCount} ${isBn ? 'টি পেমেন্ট' : 'payments'}`}
                    className={`w-full rounded-xl border transition-colors ${pressed ? 'border-citizen-primary bg-citizen-surface-selected' : 'border-citizen-border bg-citizen-surface hover:bg-citizen-surface-hover'}`}
                    sx={{ flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', gap: 0.75, p: 1.25 }}
                  >
                    <span className="flex items-baseline justify-between gap-2 text-sm w-full">
                      <span className="font-normal text-citizen-text">{label}</span>
                      <span className="font-normal text-citizen-text taxpay-type-financial">{money(item.amountMinor)}</span>
                    </span>
                    <span className="block h-2 w-full rounded-full bg-citizen-surface-subtle overflow-hidden" aria-hidden="true">
                      <span className="block h-full rounded-full bg-taxpay-primary" style={{ width: `${Math.max(4, item.sharePercent)}%` }} />
                    </span>
                  </AppCardButton>
                );
              })}

              {activeService !== 'all' && (
                <AppButton actionType="secondary" surface="outlined" size="small" data-testid="dashboard-clear-service-filter" onClick={onClearService}>
                  {isBn ? 'সব পেমেন্টের ধরন দেখুন' : 'Show all payment services'}
                </AppButton>
              )}
            </div>
          ) : (
            <p role="status" className="text-sm font-normal text-citizen-muted">
              {isBn ? 'এই করবর্ষে অ্যাকাউন্টের পৃথক পেমেন্ট বরাদ্দ নেই।' : 'No itemized account payments for this year.'}
            </p>
          )}

          {allProjection.omittedRecords > 0 && (
            <p role="status" className="text-sm font-normal text-citizen-muted">
              {isBn
                ? 'কিছু পুরনো রেকর্ডে পৃথক বরাদ্দ নেই; এগুলো এই মোট হিসাব থেকে বাদ রাখা হয়েছে।'
                : 'Some historical records lack itemized allocations and are excluded from these totals.'}
            </p>
          )}
        </section>

        <section data-testid="dashboard-role-breakdown" aria-labelledby="dashboard-role-breakdown-title" className="taxpay-surface-subtle p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0">
          <div className="space-y-4">
            <div>
              <h3 id="dashboard-role-breakdown-title" className="taxpay-type-h4 text-citizen-text">
                {isBn ? 'পেমেন্ট সম্পর্ক' : 'Payment relationships'}
              </h3>
              <p className="text-sm font-normal text-citizen-muted">
                {isBn ? 'আমার শুরু করা পেমেন্ট কার নামে হয়েছে?' : 'Who received the payments I initiated?'}
              </p>
            </div>

            {hasData ? (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <svg
                  viewBox="0 0 160 160"
                  role="img"
                  className="w-[140px] h-[140px] shrink-0 text-citizen-text"
                  aria-label={`${isBn ? 'নিজের কর' : 'My tax'}: ${money(allProjection.selfMinor)}, ${isBn ? 'অন্যদের জন্য পরিশোধ' : 'Paid for others'}: ${money(allProjection.forOthersMinor)}, ${isBn ? 'প্রাপক নথিভুক্ত নয়' : 'Recipient not recorded'}: ${money(allProjection.unknownRecipientMinor)}`}
                >
                  <circle cx="80" cy="80" r="55" fill="none" stroke={roleColors.track} strokeWidth="19" />
                  <circle cx="80" cy="80" r="55" fill="none" stroke={roleColors.self} strokeWidth="19" pathLength={100} strokeDasharray={`${selfPct} 100`} transform="rotate(-90 80 80)" />
                  <circle cx="80" cy="80" r="55" fill="none" stroke={roleColors.others} strokeWidth="19" pathLength={100} strokeDasharray={`${othersPct} 100`} strokeDashoffset={-selfPct} transform="rotate(-90 80 80)" />
                  <circle cx="80" cy="80" r="55" fill="none" stroke={roleColors.unknown} strokeWidth="19" pathLength={100} strokeDasharray={`${unknownPct} 100`} strokeDashoffset={-(selfPct + othersPct)} transform="rotate(-90 80 80)" />
                  <text x="80" y="76" fontSize="14" textAnchor="middle" fill="currentColor" fontWeight="400">{isBn ? 'আমার পেমেন্ট' : 'Paid by me'}</text>
                  <text x="80" y="96" fontSize="14" textAnchor="middle" fill="currentColor" fontWeight="400">{allProjection.paymentCount}</text>
                </svg>

                <dl className="flex-1 w-full space-y-2 text-sm">
                  {([
                    { key: 'self', en: 'For myself', bn: 'নিজের জন্য', minor: allProjection.selfMinor, color: roleColors.self },
                    { key: 'others', en: 'For other taxpayers', bn: 'অন্য করদাতাদের জন্য', minor: allProjection.forOthersMinor, color: roleColors.others },
                    { key: 'unknown', en: 'Recipient not recorded', bn: 'প্রাপক নথিভুক্ত নয়', minor: allProjection.unknownRecipientMinor, color: roleColors.unknown },
                  ] as const).map((row) => (
                    <div key={row.key} className="flex items-baseline justify-between gap-2">
                      <dt className="inline-flex items-center gap-2 font-normal text-citizen-muted">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: row.color }} aria-hidden="true" />
                        <span>{isBn ? row.bn : row.en}</span>
                      </dt>
                      <dd className="font-normal text-citizen-text taxpay-type-financial">{money(row.minor)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : (
              <p role="status" className="text-sm text-citizen-muted">
                {isBn ? 'এই করবর্ষে দেখানোর মতো পরিশোধকারীর বরাদ্দ নেই।' : 'No payer allocations to chart for this year.'}
              </p>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-citizen-border">
            <p className="text-sm text-citizen-muted">
              {isBn
                ? 'অন্যদের কাছ থেকে প্রাপ্ত পেমেন্ট আমার ব্যয় থেকে পৃথক। প্রাপ্ত পেমেন্ট কার্যক্রমে দেখুন।'
                : 'Payments received from other people are separate from my spending. View Activity for received payments.'}
            </p>
            <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={15} />} onClick={() => navigate(scopedHistoryUrl)}>
              {isBn ? 'পেমেন্ট ইতিহাস দেখুন' : 'View payment history'}
            </AppButton>
          </div>
        </section>
      </div>
    </details>
  );
};
