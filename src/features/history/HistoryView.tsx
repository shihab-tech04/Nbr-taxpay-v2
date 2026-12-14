import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { readScopedDomainData } from '../../shared/scopedDomainStorage';
import { buildUnifiedActivityEntries, filterUnifiedActivityEntries } from '../../shared/unifiedActivityLogic';
import { useV1DashboardRead } from '../../shared/v1Backend/useV1DashboardRead';
import { listEligibleWalkInTransactions } from '../../shared/walkInClaim';
import { ConnectedSourceStateView } from '../../components/ConnectedSourceStateView';
import { ReceiptModal } from '../../components/ReceiptModal';
import { UnifiedPaymentTable } from '../../components/payments/UnifiedPaymentTable';
import { buildMyPaymentRows } from '../../components/payments/unifiedPaymentTableLogic';
import { PaymentTransaction } from '../../types/tax';
import { AppToast } from '../../design-system/feedback';
import { AppPageContainer } from '../../design-system/layout';
import { HistoryBanners } from './HistoryBanners';
import { HistoryFiltersBar } from './HistoryFiltersBar';
import { HistoryHeaderBar } from './HistoryHeaderBar';
import { HistoryLedgerSection } from './HistoryLedgerSection';
import { TaxpayerActivityTabsBar, type HistoryTabKey } from '../../components/history/TaxpayerActivityTabsBar';
import { LedgerSourceToggle } from './LedgerSourceToggle';
import { ReceivedPaymentsSection } from './ReceivedPaymentsSection';
import { ActivityKindFilterField, UnifiedActivitySection } from './UnifiedActivitySection';
import {
  buildHistoryCsv, buildHistoryFilterOptions, buildReceivedHistoryCsv, buildUnifiedActivityCsv,
  downloadCsvFile, filterHistoryTransactions, filterReceivedEntries, INITIAL_HISTORY_FILTERS, type HistoryFilterState,
} from './historyExport';
import { projectCitizenLedgerEvents } from './historyLedgerProjection';
import { buildUser1SimulationLedgerEvents } from './user1SimulationLedger';
import { useHistoryLedgerLifecycle } from './useHistoryLedgerLifecycle';
import { applyDashboardDrilldownQueryFilter, buildInitialHistoryFiltersFromSearch } from './historyQueryParams';

export const HistoryView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, activeScope, transactions, receivedPayments: receivedEntries, corrections, unsolicitedReports, unverifiedInquiries, accountEvents, beneficiaries, isAuthenticated, claimWalkInTransactionDetailed, notifications, markNotificationRead, toggleNotificationRead, notificationsError, retryLoadNotifications } = useApp();

  const v1Read = useV1DashboardRead(isAuthenticated && !PUBLIC_PREVIEW, activeScope);
  const isConnected = v1Read.isConnectedMode;
  const effectiveScope = isConnected && v1Read.connectedProfileId ? `v1_${v1Read.connectedProfileId}` : activeScope;
  const effectiveUserTin = isConnected ? (v1Read.connectedProfileTin ?? '') : user.tin;
  const effectiveSelfAlias = isConnected ? v1Read.connectedProfileId : null;
  const effectiveTransactions = isConnected ? v1Read.connectedTransactions : transactions;
  const effectiveReceived = isConnected ? v1Read.connectedReceivedEntries : receivedEntries;
  const effectiveBeneficiaries = isConnected ? v1Read.connectedBeneficiaries : beneficiaries;
  const [effectiveCorrections, effectiveReports, effectiveInquiries, effectiveEvents, effectiveNotifications] = useMemo(
    () => (isConnected ? [[], [], [], [], []] as const : [corrections, unsolicitedReports, unverifiedInquiries, accountEvents, notifications] as const),
    [accountEvents, corrections, isConnected, notifications, unsolicitedReports, unverifiedInquiries]
  );

  const tabParam = searchParams.get('tab') || searchParams.get('activityView');
  const isLedgerParam = tabParam === 'ledger' || tabParam === 'financial-ledger';
  const reportParam = searchParams.get('report') === '1';
  const [historyTabState, setHistoryTabState] = useState<{ path: string; tab: HistoryTabKey }>(() => ({ path: location.pathname, tab: tabParam === 'received' ? 'received' : tabParam === 'activity' ? 'activity' : isLedgerParam || location.pathname === '/ledger' ? 'ledger' : 'mine' }));
  const [activityKindFilter, setActivityKindFilter] = useState('all');
  const [filters, setFilters] = useState<HistoryFilterState>(() => buildInitialHistoryFiltersFromSearch(searchParams));
  const [receiptState, setReceiptState] = useState<{ tx: PaymentTransaction; recipientMode?: boolean; notificationId?: string; scope: string } | null>(null);
  const [dismissedRefParam, setDismissedRefParam] = useState('');
  const [dismissedClaimRefs, setDismissedClaimRefs] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [ledgerSourceMode, setLedgerSourceMode] = useState<'recorded' | 'simulation'>('recorded');

  const claimRef = searchParams.get('claimRef');
  const linkedRef = searchParams.get('ref')?.trim() || '';
  const pendingWalkInTx = useMemo(() => (!isConnected && isAuthenticated && claimRef ? readScopedDomainData('walkin').transactions.find((tx) => tx.transactionRef === claimRef) ?? null : null), [claimRef, isAuthenticated, isConnected]);
  const eligibleWalkInTxs = useMemo(() => (!isConnected && isAuthenticated && user.tin ? listEligibleWalkInTransactions(user.tin, user.phone, undefined, effectiveTransactions).filter((tx) => !dismissedClaimRefs.includes(tx.transactionRef)) : []), [dismissedClaimRefs, effectiveTransactions, isAuthenticated, isConnected, user.phone, user.tin]);
  const isStandaloneLedger = location.pathname === '/ledger';
  const isStandaloneJourney = location.pathname === '/journey';
  const historyTab = historyTabState.path === location.pathname ? historyTabState.tab : (isStandaloneLedger ? 'ledger' : isStandaloneJourney ? 'activity' : 'mine');
  const effectiveTab: HistoryTabKey = isStandaloneLedger ? 'ledger' : isStandaloneJourney ? 'activity' : tabParam === 'received' ? 'received' : (tabParam === 'activity' || tabParam === 'journey') ? 'activity' : isLedgerParam ? 'ledger' : historyTab;
  const linkedRefMatch = useMemo(() => {
    if (!linkedRef) return null;
    const recvTx = effectiveReceived.find((e) => e.originalTransactionRef === linkedRef)?.redactedTransaction ?? null;
    if (effectiveTab === 'received') return recvTx ? { tx: recvTx, recipientMode: true } : null;
    const ownTx = effectiveTransactions.find((tx) => tx.transactionRef === linkedRef) ?? null;
    if (ownTx) return { tx: ownTx, recipientMode: false };
    if (effectiveTab === 'activity' && recvTx) return { tx: recvTx, recipientMode: true };
    return null;
  }, [effectiveReceived, effectiveTab, effectiveTransactions, linkedRef]);
  const linkedRefTx = linkedRefMatch?.tx ?? null;
  const linkedRefRecipientMode = Boolean(linkedRefMatch?.recipientMode);

  const activeFilters = useMemo<HistoryFilterState>(() => ({ ...filters, search: filters.search.trim() || linkedRef }), [filters, linkedRef]);
  const filterOptions = useMemo(() => buildHistoryFilterOptions(effectiveTransactions, effectiveReceived, isBn, effectiveBeneficiaries, t), [effectiveBeneficiaries, effectiveReceived, effectiveTransactions, isBn, t]);
  const filtered = useMemo(() => applyDashboardDrilldownQueryFilter(filterHistoryTransactions(effectiveTransactions, activeFilters, isBn, effectiveBeneficiaries), searchParams, effectiveBeneficiaries, effectiveUserTin, effectiveSelfAlias), [activeFilters, effectiveBeneficiaries, effectiveSelfAlias, effectiveTransactions, effectiveUserTin, isBn, searchParams]);
  const filteredReceived = useMemo(() => filterReceivedEntries(effectiveReceived, activeFilters, isBn, effectiveBeneficiaries), [activeFilters, effectiveBeneficiaries, effectiveReceived, isBn]);
  const myPaymentRows = useMemo(() => buildMyPaymentRows(filtered, { userTin: effectiveUserTin, selfAlias: effectiveSelfAlias, corrections: effectiveCorrections, isBn }), [effectiveCorrections, effectiveSelfAlias, effectiveUserTin, filtered, isBn]);
  const unifiedItems = useMemo(() => buildUnifiedActivityEntries({ isAuthenticated, activeScope: effectiveScope, userTin: effectiveUserTin, userName: user.name, transactions: effectiveTransactions, receivedEntries: effectiveReceived, corrections: effectiveCorrections, unsolicitedReports: effectiveReports, unverifiedInquiries: effectiveInquiries, accountEvents: effectiveEvents, isBn }), [effectiveCorrections, effectiveEvents, effectiveInquiries, effectiveReceived, effectiveReports, effectiveScope, effectiveTransactions, effectiveUserTin, isAuthenticated, isBn, user.name]);
  const filteredActivity = useMemo(() => filterUnifiedActivityEntries(unifiedItems, { search: activeFilters.search, dateRange: filters.dateRange, kindFilter: activityKindFilter, status: filters.status, assessmentYear: filters.assessmentYear, taxHead: filters.taxHead, beneficiaryTin: filters.beneficiaryTin, relationshipTag: filters.relationshipTag, beneficiaries: effectiveBeneficiaries, isBn }), [activeFilters.search, activityKindFilter, effectiveBeneficiaries, filters.assessmentYear, filters.beneficiaryTin, filters.dateRange, filters.relationshipTag, filters.status, filters.taxHead, isBn, unifiedItems]);
  const unreadReceivedRefs = useMemo(() => new Set(effectiveNotifications.filter((n) => n.kind === 'recipient' && !n.readAt && n.targetRef).map((n) => n.targetRef!)), [effectiveNotifications]);
  const ledgerEvents = useMemo(() => projectCitizenLedgerEvents({ isAuthenticated, activeScope: effectiveScope, userTin: effectiveUserTin, userName: user.name, transactions: effectiveTransactions, receivedEntries: effectiveReceived, corrections: effectiveCorrections, unsolicitedReports: effectiveReports, accountEvents: effectiveEvents, isBn }), [effectiveCorrections, effectiveEvents, effectiveReceived, effectiveReports, effectiveScope, effectiveTransactions, effectiveUserTin, isAuthenticated, isBn, user.name]);
  const canUseSimulation = !isConnected && isAuthenticated && activeScope === 'acct_882349102384';
  const simulationMode = canUseSimulation && ledgerSourceMode === 'simulation';
  const simulationEvents = useMemo(() => (simulationMode ? buildUser1SimulationLedgerEvents(isBn ? 'bn' : 'en') : []), [isBn, simulationMode]);
  const activeLedgerEvents = simulationMode ? simulationEvents : ledgerEvents;
  const ledgerLifecycle = useHistoryLedgerLifecycle({ activeScope: effectiveScope, isAuthenticated, simulationMode, notificationsError: isConnected ? v1Read.connectedState === 'error' : notificationsError, retryLoadNotifications: isConnected ? v1Read.retryConnectedRead : retryLoadNotifications, isBn });
  const claimTargetTx = (tx: PaymentTransaction, clearSearch: boolean) => {
    if (!user.tin) return;
    const result = claimWalkInTransactionDetailed(tx, user.tin);
    if (result.ok) {
      setClaimError(null);
      if (clearSearch) setSearchParams({});
      setToastMsg(isBn ? `${result.transaction.transactionRef} অ্যাকাউন্টে যুক্ত হয়েছে` : `Claimed ${result.transaction.transactionRef} into your account`);
    } else {
      setClaimError(result.reason === 'ownership_mismatch' ? (isBn ? 'এই ওয়াক-ইন লেনদেনটি আপনার যাচাইকৃত টিআইএন বা মোবাইলের সাথে মেলে না।' : 'Claim rejected: walk-in payer ownership does not match your verified account.') : result.reason === 'duplicate_claim' ? (isBn ? 'এই লেনদেনটি ইতিমধ্যে দাবি করা হয়েছে।' : 'Claim rejected: this walk-in transaction was already claimed.') : (isBn ? 'ভুল, মেয়াদোত্তীর্ণ বা অযাচাইকৃত ওয়াক-ইন রেফারেন্স।' : 'Claim rejected: invalid, stale, or unverified walk-in reference.'));
    }
  };

  const handlePayAgain = (tx: PaymentTransaction) => {
    if (tx.status !== 'Completed') return;
    setReceiptState(null);
    navigate(tx.category === 'gift_tax' ? '/gift-tax' : tx.category === 'travel_tax' ? '/travel-tax' : '/all-taxes', { state: { reuseTxRef: tx.transactionRef } });
  };

  const handleExportCsv = () => {
    const csv = effectiveTab === 'received' ? buildReceivedHistoryCsv(filteredReceived, isBn) : effectiveTab === 'activity' ? buildUnifiedActivityCsv(filteredActivity, isBn) : buildHistoryCsv(filtered, isBn);
    const count = effectiveTab === 'received' ? filteredReceived.length : effectiveTab === 'activity' ? filteredActivity.length : filtered.length;
    const filename = effectiveTab === 'received' ? 'sohojkor-received-history.csv' : effectiveTab === 'activity' ? 'sohojkor-unified-activity.csv' : 'sohojkor-payment-history.csv';
    downloadCsvFile(filename, csv);
    setToastMsg(isBn ? `${count}টি রেকর্ডের সম্পূর্ণ ফিল্টার্ড CSV ডাউনলোড হয়েছে` : `Exported ${count} filtered record(s) to CSV`);
  };

  const scopedReceiptState = receiptState?.scope === effectiveScope ? receiptState : null;
  const activeReceiptTx = scopedReceiptState?.tx || (!reportParam && linkedRefTx && linkedRef !== dismissedRefParam ? linkedRefTx : null);
  const activeRecipientMode = scopedReceiptState ? Boolean(scopedReceiptState.recipientMode) : Boolean(activeReceiptTx && linkedRefRecipientMode);
  const activeRecipientNotif = activeRecipientMode && activeReceiptTx
    ? effectiveNotifications.find((n) => n.id === scopedReceiptState?.notificationId || (n.kind === 'recipient' && n.targetRef === activeReceiptTx.transactionRef))
    : undefined;
  const switchTab = (next: HistoryTabKey) => {
    if (next === 'corrections') { navigate('/corrections'); return; }
    if (next === 'certificates') { navigate('/certificates'); return; }
    if (next === 'ledger') { navigate('/ledger'); return; }
    if (next === 'activity') { navigate('/journey'); return; }
    setHistoryTabState({ path: '/history', tab: next });
    if (next === 'received') {
      setFilters((p) => (p.status === 'all' && p.beneficiaryTin !== '__self__' ? p : { ...p, status: 'all', beneficiaryTin: p.beneficiaryTin === '__self__' ? 'all' : p.beneficiaryTin }));
      navigate('/history?tab=received');
      return;
    }
    navigate('/history');
  };
  const tabCount = effectiveTab === 'received' ? filteredReceived.length : effectiveTab === 'activity' ? filteredActivity.length : filtered.length;
  const embeddedFiltersBar = effectiveTab !== 'ledger' ? (
    <HistoryFiltersBar
      embedded
      showInlineSearch
      title={effectiveTab === 'received' ? (isBn ? 'প্রাপ্ত পেমেন্ট' : 'Received payments') : effectiveTab === 'activity' ? (isBn ? 'কর যাত্রা' : 'Tax journey') : (isBn ? 'লেনদেনসমূহ' : 'Transactions')}
      subtitle={effectiveTab === 'activity' ? (isBn ? 'কালানুক্রমিক নিজস্ব পেমেন্ট, প্রাপ্ত অংশ, সংশোধন ও অ্যাকাউন্ট ঘটনা।' : 'Recorded payment journey across assessment years and lifecycle events.') : undefined}
      extraFilters={effectiveTab === 'activity' ? <ActivityKindFilterField value={activityKindFilter} onChange={setActivityKindFilter} isBn={isBn} /> : undefined}
      hasExtraFiltersActive={effectiveTab === 'activity' && activityKindFilter !== 'all'}
      filters={filters}
      taxHeadOptions={filterOptions.taxHeads}
      ayOptions={filterOptions.assessmentYears}
      beneficiaryOptions={filterOptions.beneficiaries}
      relationshipTagOptions={filterOptions.relationshipTags}
      filteredCount={tabCount}
      isReceivedTab={effectiveTab === 'received'}
      onChange={(patch) => setFilters((p) => ({ ...p, ...patch }))}
      onReset={() => { setFilters(INITIAL_HISTORY_FILTERS); setActivityKindFilter('all'); setSearchParams({}); }}
      onExportCsv={handleExportCsv}
    />
  ) : null;

  return (
    <AppPageContainer testId={isStandaloneLedger ? 'standalone-ledger-view' : isStandaloneJourney ? 'tax-journey-view' : 'history-activity-view'}>
      <HistoryHeaderBar isStandaloneLedger={isStandaloneLedger} isBn={isBn} canExportLedger={activeLedgerEvents.length > 0} onExportLedger={() => { if (!activeLedgerEvents.length) return; downloadCsvFile('sohojkor-tax-ledger.csv', buildHistoryCsv(filtered, isBn)); setToastMsg(isBn ? 'লেজারের তথ্য CSV হিসেবে ডাউনলোড হয়েছে' : 'Exported ledger data to CSV'); }} />
      {!isStandaloneLedger && (
        <>
          <HistoryBanners linkedRef={linkedRef} linkedRefTx={linkedRefTx} onSelectTx={(tx) => { if (linkedRefRecipientMode) { const n = effectiveNotifications.find((item) => item.kind === 'recipient' && item.targetRef === tx.transactionRef); if (n && !n.readAt) markNotificationRead(n.id); } setReceiptState({ tx, recipientMode: linkedRefRecipientMode, scope: effectiveScope }); }} onClearParams={() => { setDismissedRefParam(linkedRef); setSearchParams({}); }} claimRef={claimRef} isAuthenticated={isAuthenticated} pendingWalkInTx={pendingWalkInTx} eligibleWalkInTxs={eligibleWalkInTxs} claimError={claimError} onClearClaimError={() => { setClaimError(null); setSearchParams({}); }} onExplicitClaim={() => pendingWalkInTx && claimTargetTx(pendingWalkInTx, true)} onClaimEligibleTx={(tx) => claimTargetTx(tx, false)} onDismissEligibleTx={(ref) => setDismissedClaimRefs((prev) => [...prev, ref])} />
          <TaxpayerActivityTabsBar effectiveTab={effectiveTab} isBn={isBn} onSwitchTab={switchTab} />
        </>
      )}
      {isConnected && (effectiveTab === 'received' ? v1Read.receivedLoadState : v1Read.connectedState) !== 'ready' ? (
        <ConnectedSourceStateView state={(effectiveTab === 'received' ? v1Read.receivedLoadState : v1Read.connectedState) as 'loading' | 'error' | 'unauthorized' | 'unlinked'} resource={effectiveTab === 'mine' ? 'payments' : effectiveTab} errorReason={v1Read.errorReason} onRetry={v1Read.retryConnectedRead} onLogin={() => navigate(`/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`)} />
      ) : effectiveTab === 'mine' ? (
        <UnifiedPaymentTable rows={myPaymentRows} toolbarSlot={embeddedFiltersBar} onOpenDetails={(row) => setReceiptState({ tx: row.sourceTransaction, recipientMode: false, scope: effectiveScope })} />
      ) : effectiveTab === 'received' ? (
        <ReceivedPaymentsSection isAuthenticated={isAuthenticated} userTin={effectiveUserTin} userName={user.name} searchQuery={activeFilters.search} dateRange={filters.dateRange} filteredEntries={filteredReceived} toolbarSlot={embeddedFiltersBar} onViewReceipt={(tx, notificationId) => setReceiptState({ tx, recipientMode: true, notificationId, scope: effectiveScope })} autoReportRef={reportParam ? linkedRef : undefined} />
      ) : effectiveTab === 'ledger' ? (
        <HistoryLedgerSection key={`${effectiveScope}-${ledgerSourceMode}-${ledgerLifecycle.retryRevision}`} events={activeLedgerEvents} transactions={simulationMode ? [] : effectiveTransactions} language={isBn ? 'bn' : 'en'} financialPresentation simulationPresentation={simulationMode} showRecordedScenarioBalance={simulationMode} showExternalSources={!simulationMode} simulationToggle={canUseSimulation ? <LedgerSourceToggle mode={ledgerSourceMode} onChange={setLedgerSourceMode} language={isBn ? 'bn' : 'en'} /> : undefined} loadState={ledgerLifecycle.loadState} errorMessage={ledgerLifecycle.errorMessage} externalState={ledgerLifecycle.externalState} onRetry={ledgerLifecycle.handleRetry} onExportToast={setToastMsg} />
      ) : (
        <div className="space-y-4">
          {isConnected && <div role="status" data-testid="connected-activity-partial-note" className="rounded-xl border border-citizen-border bg-citizen-surface-subtle px-4 py-3 text-sm text-citizen-muted">{isBn ? 'সংযুক্ত মোডে শুধু পেমেন্ট ও প্রাপ্ত পেমেন্ট প্রদর্শিত হচ্ছে। সংশোধন, বিজ্ঞপ্তি, অযাচিত প্রতিবেদন ও অ্যাকাউন্ট ঘটনা সংযুক্ত অ্যাকাউন্টের জন্য সাময়িকভাবে উপলব্ধ নয়।' : 'Connected mode shows verified payment and received records only. Corrections, notifications, unsolicited reports, and account events are temporarily unavailable for connected accounts.'}</div>}
          <UnifiedActivitySection items={filteredActivity} kindFilter={activityKindFilter} onChangeKindFilter={setActivityKindFilter} toolbarSlot={embeddedFiltersBar} unreadReceivedRefs={unreadReceivedRefs} onViewReceipt={(tx, recipientMode) => { if (recipientMode) { const n = effectiveNotifications.find((item) => item.kind === 'recipient' && item.targetRef === tx.transactionRef); if (n && !n.readAt) markNotificationRead(n.id); } setReceiptState({ tx, recipientMode, scope: effectiveScope }); }} />
        </div>
      )}
      <ReceiptModal open={Boolean(activeReceiptTx)} onClose={() => { setReceiptState(null); if (linkedRef) setDismissedRefParam(linkedRef); }} transaction={activeReceiptTx} recipientViewMode={activeRecipientMode} isAuthenticated={isAuthenticated} activeRecipientTin={effectiveUserTin} onPayAgain={handlePayAgain} isRecordRead={activeRecipientNotif ? Boolean(activeRecipientNotif.readAt) : undefined} onToggleRead={activeRecipientNotif ? () => toggleNotificationRead(activeRecipientNotif.id) : undefined} />
      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </AppPageContainer>
  );
};
