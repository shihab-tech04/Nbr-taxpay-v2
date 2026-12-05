import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, LogIn } from 'lucide-react';
import { useApp } from '../../shared/AppContext';
import { listEligibleWalkInTransactions } from '../../shared/walkInClaim';
import { ReceiptModal } from '../../components/ReceiptModal';
import { PaymentTransaction } from '../../types/tax';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { useV1DashboardRead } from '../../shared/v1Backend/useV1DashboardRead';
import { DashboardMetrics } from './components/DashboardMetrics';
import { DashboardCorrectionSummary, type FollowUpTab } from './components/DashboardCorrectionSummary';
import { DashboardRecipientsSection } from './components/DashboardRecipientsSection';
import { DashboardTaxJourneySection } from './components/DashboardTaxJourneySection';
import { RecentPaymentsTable } from './components/RecentPaymentsTable';
import { collectDashboardAssessmentYears, computeDashboardMetricsForYear, resolveDefaultDashboardAssessmentYear } from './dashboardMetricsLogic';
import { computeDashboardOverviewProjections, formatTaxpayerGreeting, isReturningAccountLifecycle } from './dashboardOverviewLogic';
import { buildDashboardAccountMetadata } from './dashboardRelationshipLogic';
import { canReuseDashboardTransaction, projectDashboardBentoAnalytics, type BentoServiceKey } from './dashboardBentoProjection';

export const DashboardView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const {
    user, activeScope, isAuthenticated, transactions, receivedPayments, beneficiaries, drafts,
    corrections, unsolicitedReports, accountEvents, notifications, notificationsError, retryLoadNotifications, markNotificationRead, toggleNotificationRead,
  } = useApp();
  const [selectedReceipt, setSelectedReceipt] = useState<{ tx: PaymentTransaction; recipientMode?: boolean; notificationId?: string; scope: string } | null>(null);
  const [selectedAyState, setSelectedAyState] = useState<{ scope: string; year: string } | null>(null);
  const [serviceFilterState, setServiceFilterState] = useState<{ key: string; service: BentoServiceKey | 'all' } | null>(null);
  const [followUpTab, setFollowUpTab] = useState<FollowUpTab>('requests');
  const [focusFollowUpReq, setFocusFollowUpReq] = useState<{ tab: FollowUpTab; nonce: number } | null>(null);

  const v1Read = useV1DashboardRead(isAuthenticated && !PUBLIC_PREVIEW, activeScope);
  const isConnected = v1Read.isConnectedMode;
  const effectiveScope = isConnected && v1Read.connectedProfileId ? `v1_${v1Read.connectedProfileId}` : activeScope;
  const effectiveUserTin = isConnected ? (v1Read.connectedProfileTin ?? '') : user.tin;
  const effectiveSelfAlias = isConnected ? v1Read.connectedProfileId : null;
  const effectiveTransactions = isConnected ? v1Read.connectedTransactions : transactions;
  const effectiveReceivedEntries = useMemo(() => (isAuthenticated && !PUBLIC_PREVIEW ? (isConnected ? v1Read.connectedReceivedEntries : receivedPayments) : []), [isAuthenticated, isConnected, receivedPayments, v1Read.connectedReceivedEntries]);
  const effectiveBeneficiaries = useMemo(() => (isConnected ? v1Read.connectedBeneficiaries : beneficiaries), [beneficiaries, isConnected, v1Read.connectedBeneficiaries]);
  const effectiveDrafts = useMemo(() => (isConnected ? v1Read.connectedDrafts : drafts), [drafts, isConnected, v1Read.connectedDrafts]);
  const effectiveCorrections = useMemo(() => (isConnected ? [] : corrections), [corrections, isConnected]);
  const effectiveReports = useMemo(() => (isConnected ? [] : unsolicitedReports), [isConnected, unsolicitedReports]);
  const effectiveEvents = useMemo(() => (isConnected ? [] : accountEvents), [accountEvents, isConnected]);
  const effectiveNotifications = useMemo(() => (isConnected ? [] : notifications), [isConnected, notifications]);
  const draftsAvailable = !isConnected || v1Read.draftsStatus === 'ready';
  const requestsAvailable = !isConnected || v1Read.correctionsStatus === 'ready';
  const beneficiariesAvailable = !isConnected || v1Read.beneficiariesStatus === 'ready';
  const loadState = isConnected ? v1Read.connectedState : notificationsError ? 'error' : 'ready';
  const receivedLoadState = isConnected ? v1Read.receivedLoadState : notificationsError ? 'error' : 'ready';
  const handleRetry = isConnected ? v1Read.retryConnectedRead : retryLoadNotifications;

  const eligibleWalkInTxs = useMemo(() => (!isConnected && isAuthenticated && user.tin ? listEligibleWalkInTransactions(user.tin, user.phone, undefined, effectiveTransactions) : []), [effectiveTransactions, isAuthenticated, isConnected, user.phone, user.tin]);
  const availableYears = useMemo(() => collectDashboardAssessmentYears(effectiveTransactions, effectiveReceivedEntries, effectiveScope), [effectiveReceivedEntries, effectiveScope, effectiveTransactions]);
  const defaultAy = useMemo(() => resolveDefaultDashboardAssessmentYear(effectiveTransactions, availableYears, effectiveScope, effectiveReceivedEntries), [availableYears, effectiveReceivedEntries, effectiveScope, effectiveTransactions]);
  const activeAy = selectedAyState?.scope === effectiveScope && availableYears.includes(selectedAyState.year) ? selectedAyState.year : defaultAy;
  const filterScopeKey = `${effectiveScope}:${activeAy}`;
  const activeService: BentoServiceKey | 'all' = serviceFilterState?.key === filterScopeKey ? serviceFilterState.service : 'all';

  const yearMetrics = useMemo(() => computeDashboardMetricsForYear({ activeScope: effectiveScope, userTin: effectiveUserTin, transactions: effectiveTransactions, receivedEntries: effectiveReceivedEntries, selectedYear: activeAy }), [activeAy, effectiveReceivedEntries, effectiveScope, effectiveTransactions, effectiveUserTin]);
  const overviewProjections = useMemo(() => computeDashboardOverviewProjections({ activeScope: effectiveScope, userTin: effectiveUserTin, transactions: effectiveTransactions, beneficiaries: effectiveBeneficiaries, selectedYear: activeAy, language: isBn ? 'bn' : 'en', t }), [activeAy, effectiveBeneficiaries, effectiveScope, effectiveTransactions, effectiveUserTin, isBn, t]);
  const allBento = useMemo(() => projectDashboardBentoAnalytics({ activeScope: effectiveScope, userTin: effectiveUserTin, selfAlias: effectiveSelfAlias, transactions: effectiveTransactions, beneficiaries: effectiveBeneficiaries, selectedYear: activeAy, serviceFilter: 'all', language: isBn ? 'bn' : 'en', t }), [activeAy, effectiveBeneficiaries, effectiveScope, effectiveSelfAlias, effectiveTransactions, effectiveUserTin, isBn, t]);
  const filteredBento = useMemo(() => (activeService === 'all' ? allBento : projectDashboardBentoAnalytics({ activeScope: effectiveScope, userTin: effectiveUserTin, selfAlias: effectiveSelfAlias, transactions: effectiveTransactions, beneficiaries: effectiveBeneficiaries, selectedYear: activeAy, serviceFilter: activeService, language: isBn ? 'bn' : 'en', t })), [activeAy, activeService, allBento, effectiveBeneficiaries, effectiveScope, effectiveSelfAlias, effectiveTransactions, effectiveUserTin, isBn, t]);

  useEffect(() => {
    if (!focusFollowUpReq || typeof document === 'undefined') return undefined;
    const targetId = focusFollowUpReq.tab === 'drafts' ? 'taxpayer-dashboard-draft-section' : 'dashboard-correction-requests';
    const raf = window.requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); el.focus({ preventScroll: true }); }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [focusFollowUpReq]);

  const handleFocusFollowUp = (tab: FollowUpTab) => {
    setFollowUpTab(tab);
    setFocusFollowUpReq((prev) => ({ tab, nonce: (prev?.nonce ?? 0) + 1 }));
  };
  const handleOpenRecord = (tx: PaymentTransaction, recipientMode = false, notificationId?: string) => {
    if (recipientMode && notificationId) markNotificationRead(notificationId);
    setSelectedReceipt({ tx, recipientMode, notificationId, scope: activeScope });
  };
  const handlePayAgain = (tx: PaymentTransaction) => {
    if (!canReuseDashboardTransaction(tx)) return;
    setSelectedReceipt(null);
    navigate(tx.category === 'gift_tax' ? '/gift-tax' : tx.category === 'travel_tax' ? '/travel-tax' : '/all-taxes', { state: { reuseTxRef: tx.transactionRef, returnPath: '/dashboard' } });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-citizen-bg text-citizen-text py-14 px-6">
        <div className="max-w-2xl mx-auto">
          <AppStateView
            variant="empty"
            title={isBn ? 'অ্যাকাউন্ট ড্যাশবোর্ড দেখতে লগইন করুন' : 'Login to view your account dashboard'}
            description={isBn ? 'লগইন ছাড়া কোনো নমুনা করদাতার তথ্য বা লেনদেন দেখানো হয় না। আপনি ওয়াক-ইন হিসেবে কর প্রদান করতে পারেন।' : 'Sample taxpayer records, beneficiaries, and drafts stay isolated behind login. You can still make a walk-in tax payment.'}
            action={(
              <div className="flex flex-wrap justify-center gap-3">
                {!PUBLIC_PREVIEW && <AppButton actionType="primary" startIcon={<LogIn size={16} />} onClick={() => navigate('/login?returnTo=/dashboard')}>{t('signIn')}</AppButton>}
                <AppButton actionType="secondary" surface="outlined" onClick={() => navigate('/all-taxes', { state: { walkInConfirmed: true } })}>{isBn ? 'ওয়াক-ইন পেমেন্ট করুন' : 'Continue as Walk-In Taxpayer'}</AppButton>
              </div>
            )}
          />
        </div>
      </div>
    );
  }

  const greeting = formatTaxpayerGreeting(isBn ? 'bn' : 'en', new Date().getHours(), user.name, isReturningAccountLifecycle(user));
  const metadata = buildDashboardAccountMetadata(user, isBn, isConnected);
  const nonGiftDraftsCount = effectiveDrafts.filter((d) => d.category !== 'gift_tax').length;
  const isVerifiedEmpty = loadState === 'ready' && yearMetrics.completedChallansCount === 0 && allBento.totalMinor === 0;
  const scopedSelectedReceipt = selectedReceipt?.scope === activeScope ? selectedReceipt : null;
  const activeRecipientNotif = scopedSelectedReceipt?.recipientMode
    ? effectiveNotifications.find((n) => n.id === scopedSelectedReceipt.notificationId || (n.kind === 'recipient' && n.targetRef === scopedSelectedReceipt.tx.transactionRef))
    : undefined;
  const tableState = loadState !== 'ready' ? loadState : receivedLoadState;

  return (
    <div key={effectiveScope} className="min-h-screen bg-citizen-bg text-citizen-text py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="taxpay-workspace-inner space-y-5 pb-10">
        <section data-testid="dashboard-greeting" aria-label={isBn ? 'স্বাগতম' : 'Welcome'} className="px-0.5">
          <div className="space-y-1 min-w-0">
            <p className="text-sm text-citizen-muted">{greeting.salutation}</p>
            <p className="text-lg font-semibold text-citizen-text break-words">{greeting.welcome}</p>
            <p className="text-sm text-citizen-muted break-words">
              {metadata.maskedTin && <>TIN: <strong className="font-mono text-taxpay-primary">{metadata.maskedTin}</strong> · </>}
              {metadata.extraParts.join(' · ')}
            </p>
          </div>
        </section>

        <div data-testid="taxpayer-overview-bento" data-dashboard-empty={isVerifiedEmpty ? 'true' : 'false'} className="taxpay-bento-grid">
          <div className="taxpay-bento-row-summary">
            <DashboardMetrics
              totalPaid={yearMetrics.totalPaid} completedChallansCount={yearMetrics.completedChallansCount}
              draftsCount={draftsAvailable ? nonGiftDraftsCount : null} beneficiariesCount={beneficiariesAvailable ? effectiveBeneficiaries.length : null} correctionsCount={requestsAvailable ? effectiveCorrections.length : null}
              selectedYear={yearMetrics.selectedYear} availableYears={availableYears}
              onYearChange={(year) => setSelectedAyState({ scope: effectiveScope, year })}
              selfPaid={yearMetrics.selfPaid} paidForOthers={yearMetrics.paidForOthers} receivedTotal={yearMetrics.receivedTotal}
              serviceBreakdown={overviewProjections.serviceBreakdown} largestServiceShare={overviewProjections.largestServiceShare}
              latestPayment={overviewProjections.latestPayment} loadState={loadState} isConnectedMode={isConnected}
              onRetry={handleRetry} onFocusFollowUp={handleFocusFollowUp}
            />
          </div>
          <div className="taxpay-bento-row-recipients">
            <DashboardRecipientsSection
              totalPaid={yearMetrics.totalPaid} selfPaid={yearMetrics.selfPaid} paidForOthers={yearMetrics.paidForOthers}
              topBeneficiaries={overviewProjections.topBeneficiaries} selectedYear={activeAy}
              allProjection={allBento} filteredProjection={filteredBento} activeService={activeService}
              onSelectService={(service) => setServiceFilterState({ key: filterScopeKey, service })}
              loadState={loadState} onRetry={handleRetry}
            />
          </div>
          <div className="taxpay-bento-row-lower taxpay-bento-lower">
            <div className="taxpay-bento-lower__journey min-w-0">
              <DashboardTaxJourneySection items={overviewProjections.journeyItems} loadState={loadState} onRetry={handleRetry} onSelectTransaction={(tx) => handleOpenRecord(tx, false)} onPayAgain={handlePayAgain} />
            </div>
            <div className="taxpay-bento-lower__followups min-w-0">
              <DashboardCorrectionSummary corrections={effectiveCorrections} unsolicitedReports={effectiveReports} accountEvents={effectiveEvents} drafts={effectiveDrafts} eligibleWalkInTxs={eligibleWalkInTxs} activeTab={followUpTab} onTabChange={setFollowUpTab} loadState={loadState} draftsAvailable={draftsAvailable} requestsAvailable={requestsAvailable} onRetry={handleRetry} />
            </div>
          </div>
        </div>

        <section className="taxpay-card-flat min-w-0 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="taxpay-type-h3 text-citizen-text">{t('recentActivity')}</h2>
              <p className="text-sm text-citizen-muted">{isBn ? `করবর্ষ ${activeAy} এবং প্রাপ্ত পেমেন্ট নিবন্ধনের রেকর্ড।` : `Payer records for AY ${activeAy} and dedicated received-payment notice register.`}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/history?tab=activity')}>{t('unifiedActivityTab')}</AppButton>
              <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/history')}>{isBn ? 'সম্পূর্ণ ইতিহাস দেখুন' : 'View All History'}</AppButton>
            </div>
          </div>
          {tableState === 'ready' ? (
            <RecentPaymentsTable transactions={effectiveTransactions} receivedEntries={effectiveReceivedEntries} corrections={effectiveCorrections} beneficiaries={effectiveBeneficiaries} notifications={effectiveNotifications} selectedYear={activeAy} userTin={effectiveUserTin} userName={user.name} isAuthenticated={isAuthenticated} onSelectTx={handleOpenRecord} />
          ) : (
            <div role={tableState === 'error' || tableState === 'unauthorized' ? 'alert' : 'status'} data-testid="dashboard-recent-table-state" className="taxpay-surface-subtle p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-citizen-text font-medium">
                {tableState === 'loading' ? (isBn ? 'সাম্প্রতিক কার্যক্রম লোড হচ্ছে…' : 'Loading recent activity…') : tableState === 'error' ? (isBn ? 'সাম্প্রতিক কার্যক্রম লোড করা যায়নি।' : 'Could not load recent activity.') : tableState === 'unlinked' ? (isBn ? 'টিআইএন প্রোফাইল যুক্ত না থাকায় রেকর্ড অনুপলব্ধ।' : 'Recent records unavailable until taxpayer profile is linked.') : (isBn ? 'পুনরায় লগইন প্রয়োজন।' : 'Session expired — login required.')}
              </span>
              {tableState === 'error' && <AppButton actionType="secondary" surface="outlined" size="small" onClick={handleRetry}>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</AppButton>}
            </div>
          )}
        </section>
      </div>
      <ReceiptModal open={Boolean(scopedSelectedReceipt)} onClose={() => setSelectedReceipt(null)} transaction={scopedSelectedReceipt?.tx ?? null} recipientViewMode={Boolean(scopedSelectedReceipt?.recipientMode)} isAuthenticated={isAuthenticated} activeRecipientTin={effectiveUserTin} onPayAgain={handlePayAgain} isRecordRead={activeRecipientNotif ? Boolean(activeRecipientNotif.readAt) : undefined} onToggleRead={activeRecipientNotif ? () => toggleNotificationRead(activeRecipientNotif.id) : undefined} />
    </div>
  );
};
