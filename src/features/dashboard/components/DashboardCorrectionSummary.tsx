import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, FileEdit, FileText, Link2, ShieldAlert } from 'lucide-react';
import type { AccountMockEvent, CorrectionRequest, PaymentDraft, PaymentTransaction, UnsolicitedPaymentReport } from '../../../types/tax';
import { AppButton } from '../../../design-system/buttons';

interface DashboardCorrectionSummaryProps {
  corrections: CorrectionRequest[];
  unsolicitedReports?: readonly UnsolicitedPaymentReport[];
  accountEvents?: readonly AccountMockEvent[];
  drafts?: readonly PaymentDraft[];
  eligibleWalkInTxs?: readonly PaymentTransaction[];
}

interface FollowUpRow {
  id: string;
  testId: string;
  badgeEn: string;
  badgeBn: string;
  title: string;
  subtitle: string;
  onContinue: () => void;
}

export const DashboardCorrectionSummary: React.FC<DashboardCorrectionSummaryProps> = ({
  corrections,
  unsolicitedReports = [],
  accountEvents = [],
  drafts = [],
  eligibleWalkInTxs = [],
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();

  const activeCount = corrections.filter((c) => c.status === 'Submitted' || c.status === 'Under Review').length;
  const latest = corrections[0];

  const followUps: FollowUpRow[] = [
    ...eligibleWalkInTxs.map((tx) => ({
      id: `guest-${tx.transactionRef}`,
      testId: `followup-continue-guest-${tx.transactionRef}`,
      badgeEn: 'Guest Payment Claim',
      badgeBn: 'অতিথি পেমেন্ট দাবি',
      title: `${tx.transactionRef} · ৳ ${tx.totalAmount.toLocaleString()}`,
      subtitle: isBn ? 'পূর্ববর্তী ওয়াক-ইন পেমেন্ট আপনার অ্যাকাউন্টে যুক্ত করতে নিশ্চিত করুন।' : 'Confirm claiming this eligible walk-in payment into your account.',
      onContinue: () => navigate(`/history?claimRef=${encodeURIComponent(tx.transactionRef)}`),
    })),
    ...corrections.map((c) => ({
      id: `corr-${c.id}`,
      testId: `followup-continue-corr-${c.id}`,
      badgeEn: `Correction · ${c.status}`,
      badgeBn: `সংশোধন · ${c.status}`,
      title: `${c.ticketNumber || c.challanNumber} (${c.challanNumber})`,
      subtitle: c.reason,
      onContinue: () => navigate(`/corrections?ticketId=${encodeURIComponent(c.id)}`),
    })),
    ...unsolicitedReports.map((r) => ({
      id: `rep-${r.id}`,
      testId: `followup-continue-report-${r.id}`,
      badgeEn: `Report · ${r.status}`,
      badgeBn: `প্রতিবেদন · ${r.status}`,
      title: `${r.ticketNumber} · ${r.originalTransactionRef}`,
      subtitle: `${r.payerName} · ৳ ${r.allocatedAmount.toLocaleString()}`,
      onContinue: () => navigate(`/history?tab=received&ref=${encodeURIComponent(r.originalTransactionRef)}`),
    })),
    ...accountEvents.map((evt) => ({
      id: `evt-${evt.id}`,
      testId: `followup-continue-event-${evt.id}`,
      badgeEn: `Verified Event · ${evt.status}`,
      badgeBn: `যাচাইকৃত ঘটনা · ${evt.status}`,
      title: isBn ? evt.titleBn : evt.titleEn,
      subtitle: isBn ? evt.summaryBn : evt.summaryEn,
      onContinue: () => navigate(evt.targetRoute),
    })),
    ...drafts
      .filter((d) => d.category !== 'gift_tax')
      .map((d) => ({
        id: `draft-${d.id}`,
        testId: `followup-continue-draft-${d.id}`,
        badgeEn: 'Saved Draft',
        badgeBn: 'সংরক্ষিত খসড়া',
        title: d.title,
        subtitle: `${d.category.replace(/_/g, ' ')} · ${d.updatedAt}`,
        onContinue: () => {
          const route = d.category === 'travel_tax' ? '/travel-tax' : '/all-taxes';
          navigate(route, { state: { draftId: d.id } });
        },
      })),
  ];

  return (
    <div data-testid="dashboard-correction-summary" className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileEdit className="text-[#2c5ead] dark:text-blue-400" size={18} />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{t('followUpsTitle')}</h3>
          </div>
          <p className="text-sm text-slate-500">
            {isBn
              ? `${t('correctionRequestsSummary')}: মোট ${corrections.length}টি আবেদন (${activeCount}টি পর্যালোচনাধীন)।`
              : `${t('correctionRequestsSummary')}: ${corrections.length} total request(s) · ${activeCount} pending administrative review.`}
            {latest ? ` ${isBn ? 'সর্বশেষ:' : 'Latest:'} ${latest.ticketNumber || latest.challanNumber} (${latest.status})` : ''}
          </p>
        </div>
        <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/corrections')}>
          {t('viewCorrectionRequests')}
        </AppButton>
      </div>

      {followUps.length > 0 && (
        <div data-testid="dashboard-follow-ups" className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          {followUps.map((row) => (
            <div key={row.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-sm">
              <div className="space-y-0.5 min-w-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#eaf2ff] dark:bg-blue-950/50 text-[#1c3d70] dark:text-blue-200 border border-[#cfe0f8] dark:border-blue-800 text-sm font-semibold">
                  {row.id.startsWith('guest-') ? <Link2 size={12} /> : row.id.startsWith('rep-') ? <ShieldAlert size={12} /> : row.id.startsWith('evt-') ? <Bell size={12} /> : <FileText size={12} />}
                  {isBn ? row.badgeBn : row.badgeEn}
                </span>
                <div className="font-bold text-slate-900 dark:text-white truncate">{row.title}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400 truncate">{row.subtitle}</div>
              </div>
              <AppButton actionType="primary" size="small" data-testid={row.testId} endIcon={<ArrowRight size={13} />} onClick={row.onContinue} sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                {t('continueAction')}
              </AppButton>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
