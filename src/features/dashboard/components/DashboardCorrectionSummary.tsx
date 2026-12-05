import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, FileEdit, FileText, Link2, ShieldAlert } from 'lucide-react';
import type { AccountMockEvent, CorrectionRequest, PaymentDraft, PaymentTransaction, UnsolicitedPaymentReport } from '../../../types/tax';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';
import { AppButton } from '../../../design-system/buttons';

export type FollowUpTab = 'drafts' | 'requests';

interface DashboardCorrectionSummaryProps {
  corrections: CorrectionRequest[];
  unsolicitedReports?: readonly UnsolicitedPaymentReport[];
  accountEvents?: readonly AccountMockEvent[];
  drafts?: readonly PaymentDraft[];
  eligibleWalkInTxs?: readonly PaymentTransaction[];
  activeTab?: FollowUpTab;
  onTabChange?: (tab: FollowUpTab) => void;
  loadState?: DashboardDataLoadState;
  draftsAvailable?: boolean;
  requestsAvailable?: boolean;
  onRetry?: () => void;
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
  corrections, unsolicitedReports = [], accountEvents = [], drafts = [], eligibleWalkInTxs = [],
  activeTab, onTabChange, loadState = 'ready', draftsAvailable = true, requestsAvailable = true, onRetry,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const [internalTab, setInternalTab] = useState<FollowUpTab>('requests');
  const currentTab: FollowUpTab = activeTab ?? internalTab;
  const setTab = (next: FollowUpTab) => { setInternalTab(next); onTabChange?.(next); };
  const isReady = loadState === 'ready';
  const isDraftsReady = isReady && draftsAvailable;
  const isRequestsReady = isReady && requestsAvailable;
  const activeTabAvailable = currentTab === 'drafts' ? draftsAvailable : requestsAvailable;

  const activeCount = corrections.filter((c) => c.status === 'Submitted' || c.status === 'Under Review').length;
  const nonGiftDrafts = useMemo(() => drafts.filter((d) => d.category !== 'gift_tax'), [drafts]);

  const requestRows: FollowUpRow[] = useMemo(() => [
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
  ], [accountEvents, corrections, eligibleWalkInTxs, isBn, navigate, unsolicitedReports]);

  const draftRows: FollowUpRow[] = useMemo(
    () => nonGiftDrafts.map((d) => ({
      id: `draft-${d.id}`,
      testId: `followup-continue-draft-${d.id}`,
      badgeEn: 'Saved Draft',
      badgeBn: 'সংরক্ষিত খসড়া',
      title: d.title,
      subtitle: `${d.category.replace(/_/g, ' ')} · ${d.updatedAt}`,
      onContinue: () => navigate(d.category === 'travel_tax' ? '/travel-tax' : '/all-taxes', { state: { draftId: d.id } }),
    })),
    [navigate, nonGiftDrafts]
  );

  const visibleRows = currentTab === 'drafts' ? draftRows : requestRows;
  const panelId = currentTab === 'drafts' ? 'taxpayer-dashboard-draft-section' : 'dashboard-correction-requests';
  const tabSx = { minHeight: 44, minWidth: 0, px: 1.25, fontSize: 14, borderRadius: '9px', justifyContent: 'center' };

  return (
    <section data-testid="dashboard-correction-summary" aria-label={t('followUpsTitle')} className="taxpay-card-flat h-full min-h-[320px] min-w-0 p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileEdit className="text-taxpay-primary shrink-0" size={18} aria-hidden="true" />
              <h2 className="text-[20px] font-semibold leading-snug text-citizen-text">{t('followUpsTitle')}</h2>
            </div>
            <span className="text-sm font-medium text-citizen-muted">
              {isRequestsReady ? (isBn ? `${activeCount}টি পর্যালোচনাধীন` : `${activeCount} pending review`) : '—'}
            </span>
          </div>

          <div className="taxpay-bento-tasks__tabs" role="group" aria-label={isBn ? 'পরবর্তী করণীয় ট্যাব' : 'Follow-up tabs'}>
            <AppButton actionType="secondary" surface="ghost" size="small" data-testid="followups-tab-drafts" aria-pressed={currentTab === 'drafts'} onClick={() => setTab('drafts')} sx={tabSx}>
              {isBn ? `খসড়া (${isDraftsReady ? draftRows.length : '—'})` : `Drafts (${isDraftsReady ? draftRows.length : '—'})`}
            </AppButton>
            <AppButton actionType="secondary" surface="ghost" size="small" data-testid="followups-tab-requests" aria-pressed={currentTab === 'requests'} onClick={() => setTab('requests')} sx={tabSx}>
              {isBn ? `আবেদন (${isRequestsReady ? requestRows.length : '—'})` : `Requests (${isRequestsReady ? requestRows.length : '—'})`}
            </AppButton>
          </div>
        </div>

        <div id={panelId} tabIndex={-1} className="focus:outline-none focus-visible:ring-2 focus-visible:ring-taxpay-primary rounded-xl">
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
          ) : !activeTabAvailable ? (
            <div role="status" data-testid="dashboard-followups-unavailable" className="taxpay-surface-subtle px-4 py-8 text-center text-sm text-citizen-muted space-y-2.5">
              <p className="font-medium text-citizen-text">
                {currentTab === 'drafts'
                  ? (isBn ? 'সংযুক্ত সেশনে সংরক্ষিত খসড়ার তথ্য উপলব্ধ নয়।' : 'Saved draft records unavailable in this connected session.')
                  : (isBn ? 'সংযুক্ত সেশনে সংশোধন আবেদনের ইতিহাস উপলব্ধ নয়।' : 'Correction request history unavailable in this connected session.')}
              </p>
            </div>
          ) : visibleRows.length > 0 ? (
            <div data-testid="dashboard-follow-ups" className="space-y-2.5">
              {visibleRows.map((row) => (
                <div key={row.id} className="taxpay-surface-subtle p-3.5 flex items-center justify-between gap-3 text-sm">
                  <div className="space-y-0.5 min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 dark:bg-blue-950/75 dark:text-blue-200 border border-blue-200 dark:border-blue-800 text-sm font-semibold">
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
                {currentTab === 'drafts'
                  ? (isBn ? 'কোনো সংরক্ষিত খসড়া অপেক্ষমাণ নেই।' : 'No saved payment drafts waiting to resume.')
                  : (isBn ? 'কোনো সংশোধন আবেদন বা অনুসরণ অপেক্ষমাণ নেই।' : 'No correction requests or pending follow-ups.')}
              </p>
              {currentTab === 'drafts' && (
                <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/all-taxes')}>
                  {isBn ? 'পেমেন্ট শুরু করুন' : 'Start a payment'}
                </AppButton>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-citizen-border">
        <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/drafts')}>
          {isBn ? 'খসড়া দেখুন' : 'View drafts'}
        </AppButton>
        <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/corrections')}>
          {isBn ? 'সংশোধন আবেদন দেখুন' : 'View Correction Requests'}
        </AppButton>
      </div>
    </section>
  );
};
