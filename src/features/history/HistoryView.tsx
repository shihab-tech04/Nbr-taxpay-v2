import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../shared/AppContext';
import { readScopedDomainData } from '../../shared/scopedDomainStorage';
import { buildUnifiedActivityEntries, filterUnifiedActivityEntries } from '../../shared/unifiedActivityLogic';
import { listEligibleWalkInTransactions } from '../../shared/walkInClaim';
import { ContextualGuideLink } from '../../components/ContextualGuideLink';
import { ReceiptModal } from '../../components/ReceiptModal';
import { UnifiedPaymentTable } from '../../components/payments/UnifiedPaymentTable';
import { buildMyPaymentRows } from '../../components/payments/unifiedPaymentTableLogic';
import { PaymentTransaction } from '../../types/tax';
import { AppButton } from '../../design-system/buttons';
import { AppToast } from '../../design-system/feedback';
import { HistoryBanners } from './HistoryBanners';
import { HistoryFiltersBar } from './HistoryFiltersBar';
import { HistoryHeaderBar } from './HistoryHeaderBar';
import { HistoryLedgerSection } from './HistoryLedgerSection';
import { LedgerSourceToggle } from './LedgerSourceToggle';
import { ReceivedPaymentsSection } from './ReceivedPaymentsSection';
import { UnifiedActivitySection } from './UnifiedActivitySection';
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
  const {
    user, activeScope, transactions, receivedPayments: receivedEntries, corrections, unsolicitedReports, unverifiedInquiries, accountEvents,
    beneficiaries, isAuthenticated, claimWalkInTransactionDetailed, notifications, markNotificationRead,
    toggleNotificationRead, notificationsError, retryLoadNotifications,
  } = useApp();

  const tabParam = searchParams.get('tab') || searchParams.get('activityView');
  const isLedgerParam = tabParam === 'ledger' || tabParam === 'financial-ledger';
  const reportParam = searchParams.get('report') === '1';
  const [historyTabState, setHistoryTabState] = useState<{ path: string; tab: 'mine' | 'received' | 'activity' | 'ledger' }>(() => ({ path: location.pathname, tab: tabParam === 'received' ? 'received' : tabParam === 'activity' ? 'activity' : isLedgerParam || location.pathname === '/ledger' ? 'ledger' : 'mine' }));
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
  const pendingWalkInTx = useMemo(() => (isAuthenticated && claimRef ? readScopedDomainData('walkin').transactions.find((tx) => tx.transactionRef === claimRef) ?? null : null), [claimRef, isAuthenticated]);
  const eligibleWalkInTxs = useMemo(() => (isAuthenticated && user.tin ? listEligibleWalkInTransactions(user.tin, user.phone, undefined, transactions).filter((tx) => !dismissedClaimRefs.includes(tx.transactionRef)) : []), [dismissedClaimRefs, isAuthenticated, transactions, user.phone, user.tin]);
  const isStandaloneLedger = location.pathname === '/ledger';
  const historyTab = historyTabState.path === location.pathname ? historyTabState.tab : (isStandaloneLedger ? 'ledger' : 'mine');
  const effectiveTab: 'mine' | 'received' | 'activity' | 'ledger' = isStandaloneLedger ? 'ledger' : tabParam === 'received' ? 'received' : tabParam === 'activity' ? 'activity' : isLedgerParam ? 'ledger' : historyTab;
  const linkedRefMatch = useMemo(() => {
    if (!linkedRef) return null;
    const recvTx = receivedEntries.find((e) => e.originalTransactionRef === linkedRef)?.redactedTransaction ?? null;
    if (effectiveTab === 'received') return recvTx ? { tx: recvTx, recipientMode: true } : null;
    const ownTx = transactions.find((tx) => tx.transactionRef === linkedRef) ?? null;
    if (ownTx) return { tx: ownTx, recipientMode: false };
    if (effectiveTab === 'activity' && recvTx) return { tx: recvTx, recipientMode: true };
    return null;
  }, [effectiveTab, linkedRef, receivedEntries, transactions]);
  const linkedRefTx = linkedRefMatch?.tx ?? null;
  const linkedRefRecipientMode = Boolean(linkedRefMatch?.recipientMode);

  const activeFilters = useMemo<HistoryFilterState>(() => ({ ...filters, search: filters.search.trim() || linkedRef }), [filters, linkedRef]);
  const filterOptions = useMemo(() => buildHistoryFilterOptions(transactions, receivedEntries, isBn, beneficiaries, t), [beneficiaries, isBn, receivedEntries, t, transactions]);
  const filtered = useMemo(() => applyDashboardDrilldownQueryFilter(filterHistoryTransactions(transactions, activeFilters, isBn, beneficiaries), searchParams, beneficiaries, user.tin), [activeFilters, beneficiaries, isBn, searchParams, transactions, user.tin]);
  const filteredReceived = useMemo(() => filterReceivedEntries(receivedEntries, activeFilters, isBn, beneficiaries), [activeFilters, beneficiaries, isBn, receivedEntries]);
  const myPaymentRows = useMemo(() => buildMyPaymentRows(filtered, { userTin: user.tin, corrections, isBn }), [corrections, filtered, isBn, user.tin]);
  const unifiedItems = useMemo(() => buildUnifiedActivityEntries({ isAuthenticated, activeScope, userTin: user.tin, userName: user.name, transactions, receivedEntries, corrections, unsolicitedReports, unverifiedInquiries, accountEvents, isBn }), [accountEvents, activeScope, corrections, isAuthenticated, isBn, receivedEntries, transactions, unsolicitedReports, unverifiedInquiries, user.name, user.tin]);
  const filteredActivity = useMemo(() => filterUnifiedActivityEntries(unifiedItems, { search: activeFilters.search, dateRange: filters.dateRange, kindFilter: activityKindFilter, status: filters.status, assessmentYear: filters.assessmentYear, taxHead: filters.taxHead, beneficiaryTin: filters.beneficiaryTin, relationshipTag: filters.relationshipTag, beneficiaries, isBn }), [activeFilters.search, activityKindFilter, beneficiaries, filters.assessmentYear, filters.beneficiaryTin, filters.dateRange, filters.relationshipTag, filters.status, filters.taxHead, isBn, unifiedItems]);
  const unreadReceivedRefs = useMemo(() => new Set(notifications.filter((n) => n.kind === 'recipient' && !n.readAt && n.targetRef).map((n) => n.targetRef!)), [notifications]);
  const ledgerEvents = useMemo(() => projectCitizenLedgerEvents({ isAuthenticated, activeScope, userTin: user.tin, userName: user.name, transactions, receivedEntries, corrections, unsolicitedReports, accountEvents, isBn }), [accountEvents, activeScope, corrections, isAuthenticated, isBn, receivedEntries, transactions, unsolicitedReports, user.name, user.tin]);
  const canUseSimulation = isAuthenticated && activeScope === 'acct_882349102384';
  const simulationMode = canUseSimulation && ledgerSourceMode === 'simulation';
  const simulationEvents = useMemo(() => (simulationMode ? buildUser1SimulationLedgerEvents(isBn ? 'bn' : 'en') : []), [isBn, simulationMode]);
  const ledgerLifecycle = useHistoryLedgerLifecycle({ activeScope, isAuthenticated, simulationMode, notificationsError, retryLoadNotifications, isBn });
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

  const scopedReceiptState = receiptState?.scope === activeScope ? receiptState : null;
  const activeReceiptTx = scopedReceiptState?.tx || (!reportParam && linkedRefTx && linkedRef !== dismissedRefParam ? linkedRefTx : null);
  const activeRecipientMode = scopedReceiptState ? Boolean(scopedReceiptState.recipientMode) : Boolean(activeReceiptTx && linkedRefRecipientMode);
  const activeRecipientNotif = activeRecipientMode && activeReceiptTx
    ? notifications.find((n) => n.id === scopedReceiptState?.notificationId || (n.kind === 'recipient' && n.targetRef === activeReceiptTx.transactionRef))
    : undefined;
  const switchTab = (next: 'mine' | 'received' | 'activity' | 'ledger') => {
    setHistoryTabState({ path: location.pathname, tab: next });
    if (next === 'ledger') setSearchParams({ tab: 'ledger' });
    else if (tabParam) setSearchParams({});
  };
  const tabCount = effectiveTab === 'received' ? filteredReceived.length : effectiveTab === 'activity' ? filteredActivity.length : filtered.length;

  return (
    <div data-testid={isStandaloneLedger ? 'standalone-ledger-view' : 'history-activity-view'} className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-10 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <HistoryHeaderBar
          isStandaloneLedger={isStandaloneLedger}
          isBn={isBn}
          search={filters.search}
          onSearchChange={(search) => setFilters((p) => ({ ...p, search }))}
          onViewActivity={() => navigate('/history')}
        />
        {!isStandaloneLedger && (
          <>
            <HistoryBanners linkedRef={linkedRef} linkedRefTx={linkedRefTx} onSelectTx={(tx) => { if (linkedRefRecipientMode) { const n = notifications.find((item) => item.kind === 'recipient' && item.targetRef === tx.transactionRef); if (n && !n.readAt) markNotificationRead(n.id); } setReceiptState({ tx, recipientMode: linkedRefRecipientMode, scope: activeScope }); }} onClearParams={() => { setDismissedRefParam(linkedRef); setSearchParams({}); }} claimRef={claimRef} isAuthenticated={isAuthenticated} pendingWalkInTx={pendingWalkInTx} eligibleWalkInTxs={eligibleWalkInTxs} claimError={claimError} onClearClaimError={() => { setClaimError(null); setSearchParams({}); }} onExplicitClaim={() => pendingWalkInTx && claimTargetTx(pendingWalkInTx, true)} onClaimEligibleTx={(tx) => claimTargetTx(tx, false)} onDismissEligibleTx={(ref) => setDismissedClaimRefs((prev) => [...prev, ref])} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div data-testid="history-view-tabs" className="inline-flex flex-wrap gap-2">
                {([
                  ['mine', 'history-tab-mine', isBn ? `আমার পেমেন্ট (${transactions.length})` : `My Payments (${transactions.length})`],
                  ['received', 'history-tab-received', isBn ? `প্রাপ্ত পেমেন্ট (${receivedEntries.length})` : `Received Payments (${receivedEntries.length})`],
                  ['activity', 'history-tab-activity', `${t('unifiedActivityTab')} (${unifiedItems.length})`],
                  ['ledger', 'history-tab-ledger', `${isBn ? 'কর লেজার' : 'Tax Ledger'} (${ledgerEvents.length})`],
                ] as const).map(([tabKey, testId, label]) =>
                  effectiveTab === tabKey ? (
                    <AppButton key={tabKey} actionType="primary" size="small" data-testid={testId} onClick={() => switchTab(tabKey)}>{label}</AppButton>
                  ) : (
                    <AppButton key={tabKey} actionType="secondary" surface="outlined" size="small" data-testid={testId} onClick={() => switchTab(tabKey)}>{label}</AppButton>
                  )
                )}
              </div>
              <ContextualGuideLink guide={effectiveTab === 'received' ? 'unsolicited-reports' : 'receipts'} />
            </div>
            {effectiveTab !== 'ledger' && <HistoryFiltersBar filters={filters} taxHeadOptions={filterOptions.taxHeads} ayOptions={filterOptions.assessmentYears} beneficiaryOptions={filterOptions.beneficiaries} relationshipTagOptions={filterOptions.relationshipTags} filteredCount={tabCount} isReceivedTab={effectiveTab === 'received'} onChange={(patch) => setFilters((p) => ({ ...p, ...patch }))} onReset={() => { setFilters(INITIAL_HISTORY_FILTERS); setActivityKindFilter('all'); setSearchParams({}); }} onExportCsv={handleExportCsv} />}
          </>
        )}
        {effectiveTab === 'mine' ? (
          <UnifiedPaymentTable rows={myPaymentRows} onOpenDetails={(row) => setReceiptState({ tx: row.sourceTransaction, recipientMode: false, scope: activeScope })} />
        ) : effectiveTab === 'received' ? (
          <ReceivedPaymentsSection isAuthenticated={isAuthenticated} userTin={user.tin} userName={user.name} searchQuery={activeFilters.search} dateRange={filters.dateRange} filteredEntries={filteredReceived} onViewReceipt={(tx, notificationId) => setReceiptState({ tx, recipientMode: true, notificationId, scope: activeScope })} autoReportRef={reportParam ? linkedRef : undefined} />
        ) : effectiveTab === 'ledger' ? (
          <HistoryLedgerSection
            key={`${activeScope}-${ledgerSourceMode}-${ledgerLifecycle.retryRevision}`}
            events={simulationMode ? simulationEvents : ledgerEvents}
            transactions={simulationMode ? [] : transactions}
            language={isBn ? 'bn' : 'en'}
            financialPresentation
            simulationPresentation={simulationMode}
            showRecordedScenarioBalance={simulationMode}
            showExternalSources={!simulationMode}
            simulationToggle={canUseSimulation ? <LedgerSourceToggle mode={ledgerSourceMode} onChange={setLedgerSourceMode} language={isBn ? 'bn' : 'en'} /> : undefined}
            loadState={ledgerLifecycle.loadState}
            errorMessage={ledgerLifecycle.errorMessage}
            externalState={ledgerLifecycle.externalState}
            onRetry={ledgerLifecycle.handleRetry}
            onExportToast={setToastMsg}
          />
        ) : (
          <UnifiedActivitySection items={filteredActivity} kindFilter={activityKindFilter} onChangeKindFilter={setActivityKindFilter} unreadReceivedRefs={unreadReceivedRefs} onViewReceipt={(tx, recipientMode) => { if (recipientMode) { const n = notifications.find((item) => item.kind === 'recipient' && item.targetRef === tx.transactionRef); if (n && !n.readAt) markNotificationRead(n.id); } setReceiptState({ tx, recipientMode, scope: activeScope }); }} />
        )}
      </div>
      <ReceiptModal
        open={Boolean(activeReceiptTx)}
        onClose={() => { setReceiptState(null); if (linkedRef) setDismissedRefParam(linkedRef); }}
        transaction={activeReceiptTx}
        recipientViewMode={activeRecipientMode}
        isAuthenticated={isAuthenticated}
        activeRecipientTin={user.tin}
        onPayAgain={handlePayAgain}
        isRecordRead={activeRecipientNotif ? Boolean(activeRecipientNotif.readAt) : undefined}
        onToggleRead={activeRecipientNotif ? () => toggleNotificationRead(activeRecipientNotif.id) : undefined}
      />
      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </div>
  );
};
