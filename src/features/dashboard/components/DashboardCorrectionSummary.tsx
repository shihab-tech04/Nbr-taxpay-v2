import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, FileEdit, FileText, Link2, ShieldAlert } from 'lucide-react';
import type { AccountMockEvent, CorrectionRequest, PaymentDraft, PaymentTransaction, UnsolicitedPaymentReport } from '../../../types/tax';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';
import { AppButton } from '../../../design-system/buttons';

interface DashboardCorrectionSummaryProps {
  corrections: CorrectionRequest[];
  unsolicitedReports?: readonly UnsolicitedPaymentReport[];
  accountEvents?: readonly AccountMockEvent[];
  drafts?: readonly PaymentDraft[];
  eligibleWalkInTxs?: readonly PaymentTransaction[];
  loadState?: DashboardDataLoadState;
  onRetry?: () => void;
}

type FollowUpFilter = 'all' | 'requests' | 'drafts';

interface FollowUpRow {
  id: string;
  group: 'requests' | 'drafts';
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
  loadState = 'ready',
  onRetry,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const [filterTab, setFilterTab] = useState<FollowUpFilter>('all');
  const isReady = loadState === 'ready';

  const activeCount = corrections.filter((c) => c.status === 'Submitted' || c.status === 'Under Review').length;
  const nonGiftDrafts = useMemo(() => drafts.filter((d) => d.category !== 'gift_tax'), [drafts]);

  const followUps: FollowUpRow[] = useMemo(() => [
    ...eligibleWalkInTxs.map((tx) => ({
      id: `guest-${tx.transactionRef}`,
      group: 'requests' as const,
      testId: `followup-continue-guest-${tx.transactionRef}`,
      badgeEn: 'Guest Payment Claim',
      badgeBn: 'অতিথি পেমেন্ট দাবি',
      title: `${tx.transactionRef} · ৳ ${tx.totalAmount.toLocaleString()}`,
      subtitle: isBn ? 'পূর্ববর্তী ওয়াক-ইন পেমেন্ট আপনার অ্যাকাউন্টে যুক্ত করতে নিশ্চিত করুন।' : 'Confirm claiming this eligible walk-in payment into your account.',
      onContinue: () => navigate(`/history?claimRef=${encodeURIComponent(tx.transactionRef)}`),
    })),
    ...corrections.map((c) => ({
      id: `corr-${c.id}`,
      group: 'requests' as const,
      testId: `followup-continue-corr-${c.id}`,
      badgeEn: `Correction · ${c.status}`,
      badgeBn: `সংশোধন · ${c.status}`,
      title: `${c.ticketNumber || c.challanNumber} (${c.challanNumber})`,
      subtitle: c.reason,
      onContinue: () => navigate(`/corrections?ticketId=${encodeURIComponent(c.id)}`),
    })),
    ...unsolicitedReports.map((r) => ({
      id: `rep-${r.id}`,
      group: 'requests' as const,
      testId: `followup-continue-report-${r.id}`,
      badgeEn: `Report · ${r.status}`,
      badgeBn: `প্রতিবেদন · ${r.status}`,
      title: `${r.ticketNumber} · ${r.originalTransactionRef}`,
      subtitle: `${r.payerName} · ৳ ${r.allocatedAmount.toLocaleString()}`,
      onContinue: () => navigate(`/history?tab=received&ref=${encodeURIComponent(r.originalTransactionRef)}`),
    })),
    ...accountEvents.map((evt) => ({
      id: `evt-${evt.id}`,
      group: 'requests' as const,
      testId: `followup-continue-event-${evt.id}`,
      badgeEn: `Verified Event · ${evt.status}`,
      badgeBn: `যাচাইকৃত ঘটনা · ${evt.status}`,
      title: isBn ? evt.titleBn : evt.titleEn,
      subtitle: isBn ? evt.summaryBn : evt.summaryEn,
      onContinue: () => navigate(evt.targetRoute),
    })),
    ...nonGiftDrafts.map((d) => ({
      id: `draft-${d.id}`,
      group: 'drafts' as const,
      testId: `followup-continue-draft-${d.id}`,
      badgeEn: 'Saved Draft',
      badgeBn: 'সংরক্ষিত খসড়া',
      title: d.title,
      subtitle: `${d.category.replace(/_/g, ' ')} · ${d.updatedAt}`,
      onContinue: () => navigate(d.category === 'travel_tax' ? '/travel-tax' : '/all-taxes', { state: { draftId: d.id } }),
    })),
  ], [accountEvents, corrections, eligibleWalkInTxs, isBn, navigate, nonGiftDrafts, unsolicitedReports]);

  const requestCount = followUps.filter((row) => row.group === 'requests').length;
  const visibleRows = filterTab === 'all' ? followUps : followUps.filter((row) => row.group === filterTab);
  const tabSx = { minHeight: 34, minWidth: 0, px: 1, fontSize: 14, borderRadius: '8px', justifyContent: 'center' };

  return (
    <section data-testid="dashboard-correction-summary" aria-label={t('followUpsTitle')} className="taxpay-card-flat h-full min-h-[340px] min-w-0 p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileEdit className="text-taxpay-primary shrink-0" size={18} aria-hidden="true" />
              <h2 className="taxpay-type-h3 text-citizen-text">{t('followUpsTitle')}</h2>
            </div>
            <span className="text-sm font-medium text-citizen-muted">
              {isReady ? (isBn ? `${activeCount}টি পর্যালোচনাধীন` : `${activeCount} pending review`) : '—'}
            </span>
          </div>

          <div className="taxpay-bento-tasks__tabs" role="group" aria-label={isBn ? 'পরবর্তী করণীয় ফিল্টার' : 'Follow-up filter'}>
            <AppButton actionType="secondary" surface="ghost" size="small" aria-pressed={filterTab === 'all'} onClick={() => setFilterTab('all')} sx={tabSx}>
              {isBn ? `সব (${isReady ? followUps.length : '—'})` : `All (${isReady ? followUps.length : '—'})`}
            </AppButton>
            <AppButton actionType="secondary" surface="ghost" size="small" aria-pressed={filterTab === 'requests'} onClick={() => setFilterTab('requests')} sx={tabSx}>
              {isBn ? `আবেদন (${isReady ? requestCount : '—'})` : `Requests (${isReady ? requestCount : '—'})`}
            </AppButton>
            <AppButton actionType="secondary" surface="ghost" size="small" aria-pressed={filterTab === 'drafts'} onClick={() => setFilterTab('drafts')} sx={tabSx}>
              {isBn ? `খসড়া (${isReady ? nonGiftDrafts.length : '—'})` : `Drafts (${isReady ? nonGiftDrafts.length : '—'})`}
            </AppButton>
          </div>
        </div>

        {!isReady ? (
          <div role={loadState === 'error' || loadState === 'unauthorized' ? 'alert' : 'status'} data-testid="dashboard-followups-state" className="taxpay-surface-subtle px-4 py-8 text-center text-sm space-y-2.5">
            <p className="font-medium text-citizen-text">
              {loadState === 'loading' ? (isBn ? 'পরবর্তী করণীয় লোড হচ্ছে…' : 'Loading pending follow-ups…')
                : loadState === 'error' ? (isBn ? 'পরবর্তী করণীয় লোড করা যায়নি।' : 'Could not load follow-up items.')
                : loadState === 'unlinked' ? (isBn ? 'টিআইএন প্রোফাইল যুক্ত নেই।' : 'No taxpayer profile linked.')
                : (isBn ? 'সেশনের মেয়াদ শেষ হয়েছে।' : 'Session expired — login required.')}
            </p>
            {loadState === 'error' && onRetry && <AppButton actionType="secondary" surface="outlined" size="small" onClick={onRetry}>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</AppButton>}
          </div>
        ) : visibleRows.length > 0 ? (
          <div data-testid="dashboard-follow-ups" className="space-y-2.5">
            {visibleRows.map((row) => (
              <div key={row.id} className="taxpay-surface-subtle p-3.5 flex items-center justify-between gap-3 text-sm">
                <div className="space-y-0.5 min-w-0">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-citizen-primary-light text-taxpay-dark border border-citizen-border text-sm font-semibold">
                    {row.id.startsWith('guest-') ? <Link2 size={12} aria-hidden="true" /> : row.id.startsWith('rep-') ? <ShieldAlert size={12} aria-hidden="true" /> : row.id.startsWith('evt-') ? <Bell size={12} aria-hidden="true" /> : <FileText size={12} aria-hidden="true" />}
                    {isBn ? row.badgeBn : row.badgeEn}
                  </span>
                  <div className="font-semibold text-citizen-text truncate">{row.title}</div>
                  <div className="text-sm text-citizen-muted truncate">{row.subtitle}</div>
                </div>
                <AppButton actionType="primary" size="small" data-testid={row.testId} endIcon={<ArrowRight size={13} />} onClick={row.onContinue} sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                  {t('continueAction')}
                </AppButton>
              </div>
            ))}
          </div>
        ) : (
          <div role="status" className="taxpay-surface-subtle px-4 py-8 text-center text-sm text-citizen-muted space-y-3">
            <p>
              {filterTab === 'all'
                ? (isBn ? 'কোনো খসড়া, দাবি বা সংশোধন অনুসরণ অপেক্ষমাণ নেই।' : 'No saved drafts, guest claims, or correction follow-ups pending.')
                : (isBn ? 'এই বিভাগে কোনো পরবর্তী করণীয় অপেক্ষমাণ নেই।' : 'No pending items in this filter.')}
            </p>
            {filterTab === 'drafts' && (
              <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/all-taxes')}>
                {isBn ? 'পেমেন্ট শুরু করুন' : 'Start a payment'}
              </AppButton>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-citizen-border">
        <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/drafts')}>
          {isBn ? 'খসড়া দেখুন' : 'View drafts'}
        </AppButton>
        <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/corrections')}>
          {t('viewCorrectionRequests')}
        </AppButton>
      </div>
    </section>
  );
};
