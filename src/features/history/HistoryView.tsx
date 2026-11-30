import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Award, Eye, FileEdit, FileText, RotateCcw, UserPlus } from 'lucide-react';
import { useApp } from '../../shared/AppContext';
import { extractEligibleTxPayees } from '../../shared/beneficiaryUtils';
import { isCertificateEligibleTransaction } from '../../shared/certificateUtils';
import { isTransactionCorrectionEligible } from '../../shared/correctionLogic';
import { getReceivedPaymentsForTin } from '../../shared/receivedPaymentsLogic';
import { readScopedDomainData } from '../../shared/scopedDomainStorage';
import { buildUnifiedActivityEntries, filterUnifiedActivityEntries } from '../../shared/unifiedActivityLogic';
import { listEligibleWalkInTransactions } from '../../shared/walkInClaim';
import { ContextualGuideLink } from '../../components/ContextualGuideLink';
import { ReceiptModal } from '../../components/ReceiptModal';
import { formatChallanDisplay, formatChannelSummary, getTxStatusDisplay, isZeroTaxRecord } from '../../components/payments/transactionDisplayUtils';
import { SaveBeneficiaryFromTxModal } from '../../components/beneficiaries/SaveBeneficiaryFromTxModal';
import { PaymentCertificateDialog } from '../../components/certificates/PaymentCertificateDialog';
import { CorrectionRequestModal } from '../../components/corrections/CorrectionRequestModal';
import { PaymentTransaction } from '../../types/tax';
import { AppSearchField } from '../../design-system/forms';
import { AppButton } from '../../design-system/buttons';
import { AppToast } from '../../design-system/feedback';
import { useTableState, type AppColumn } from '../../design-system/tables';
import { HistoryActivityTable } from './HistoryActivityTable';
import { HistoryBanners } from './HistoryBanners';
import { HistoryFiltersBar } from './HistoryFiltersBar';
import { HistoryLedgerSection } from './HistoryLedgerSection';
import { LedgerSourceToggle } from './LedgerSourceToggle';
import { ReceivedPaymentsSection } from './ReceivedPaymentsSection';
import { UnifiedActivitySection } from './UnifiedActivitySection';
import { buildHistoryCsv, buildHistoryFilterOptions, buildReceivedHistoryCsv, buildUnifiedActivityCsv, downloadCsvFile, filterHistoryTransactions, filterReceivedEntries, INITIAL_HISTORY_FILTERS, type HistoryFilterState } from './historyExport';
import { projectCitizenLedgerEvents } from './historyLedgerProjection';
import { formatTxAySummary, formatTxBeneficiarySummary, formatTxHeadSummary } from './historyLogic';
import { buildUser1SimulationLedgerEvents } from './user1SimulationLedger';

export const HistoryView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, activeScope, transactions, corrections, unsolicitedReports, unverifiedInquiries, accountEvents, beneficiaries, beneficiaryLists, addBeneficiary, isAuthenticated, claimWalkInTransactionDetailed } = useApp();

  const tabParam = searchParams.get('tab');
  const reportParam = searchParams.get('report') === '1';
  const [historyTab, setHistoryTab] = useState<'mine' | 'received' | 'activity' | 'ledger'>(() => (tabParam === 'received' ? 'received' : tabParam === 'activity' ? 'activity' : tabParam === 'ledger' ? 'ledger' : 'mine'));
  const [activityKindFilter, setActivityKindFilter] = useState('all');
  const [filters, setFilters] = useState<HistoryFilterState>(INITIAL_HISTORY_FILTERS);
  const [receiptState, setReceiptState] = useState<{ tx: PaymentTransaction; recipientMode?: boolean } | null>(null);
  const [certTx, setCertTx] = useState<PaymentTransaction | null>(null);
  const [correctionTx, setCorrectionTx] = useState<PaymentTransaction | null>(null);
  const [savePayeeTx, setSavePayeeTx] = useState<PaymentTransaction | null>(null);
  const [dismissedRefParam, setDismissedRefParam] = useState('');
  const [dismissedClaimRefs, setDismissedClaimRefs] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [ledgerSourceMode, setLedgerSourceMode] = useState<'recorded' | 'simulation'>('recorded');

  const claimRef = searchParams.get('claimRef');
  const linkedRef = searchParams.get('ref')?.trim() || '';
  const receivedEntries = useMemo(() => (isAuthenticated && user.tin ? getReceivedPaymentsForTin(user.tin, user.name) : []), [isAuthenticated, user.name, user.tin]);
  const pendingWalkInTx = useMemo(() => (isAuthenticated && claimRef ? readScopedDomainData('walkin').transactions.find((tx) => tx.transactionRef === claimRef) ?? null : null), [claimRef, isAuthenticated]);
  const eligibleWalkInTxs = useMemo(
    () => (isAuthenticated && user.tin ? listEligibleWalkInTransactions(user.tin, user.phone, undefined, transactions).filter((tx) => !dismissedClaimRefs.includes(tx.transactionRef)) : []),
    [dismissedClaimRefs, isAuthenticated, transactions, user.phone, user.tin]
  );
  const linkedRefTx = useMemo(() => {
    if (!linkedRef) return null;
    if (tabParam === 'received' || historyTab === 'received') return receivedEntries.find((e) => e.originalTransactionRef === linkedRef)?.redactedTransaction ?? null;
    return transactions.find((tx) => tx.transactionRef === linkedRef) ?? null;
  }, [historyTab, linkedRef, receivedEntries, tabParam, transactions]);

  const effectiveTab: 'mine' | 'received' | 'activity' | 'ledger' = tabParam === 'received' ? 'received' : tabParam === 'activity' ? 'activity' : tabParam === 'ledger' ? 'ledger' : historyTab;
  const activeFilters = useMemo<HistoryFilterState>(() => ({ ...filters, search: filters.search.trim() || linkedRef }), [filters, linkedRef]);
  const filterOptions = useMemo(() => buildHistoryFilterOptions(transactions, receivedEntries, isBn, beneficiaries, t), [beneficiaries, isBn, receivedEntries, t, transactions]);
  const filtered = useMemo(() => filterHistoryTransactions(transactions, activeFilters, isBn, beneficiaries), [activeFilters, beneficiaries, isBn, transactions]);
  const filteredReceived = useMemo(() => filterReceivedEntries(receivedEntries, activeFilters, isBn, beneficiaries), [activeFilters, beneficiaries, isBn, receivedEntries]);
  const unifiedItems = useMemo(() => buildUnifiedActivityEntries({ isAuthenticated, activeScope, userTin: user.tin, userName: user.name, transactions, receivedEntries, corrections, unsolicitedReports, unverifiedInquiries, accountEvents, isBn }), [accountEvents, activeScope, corrections, isAuthenticated, isBn, receivedEntries, transactions, unsolicitedReports, unverifiedInquiries, user.name, user.tin]);
  const filteredActivity = useMemo(() => filterUnifiedActivityEntries(unifiedItems, { search: activeFilters.search, dateRange: filters.dateRange, kindFilter: activityKindFilter, status: filters.status, assessmentYear: filters.assessmentYear, isBn }), [activeFilters.search, activityKindFilter, filters.assessmentYear, filters.dateRange, filters.status, isBn, unifiedItems]);
  const ledgerEvents = useMemo(() => projectCitizenLedgerEvents({ isAuthenticated, activeScope, userTin: user.tin, userName: user.name, transactions, receivedEntries, corrections, unsolicitedReports, accountEvents, isBn }), [accountEvents, activeScope, corrections, isAuthenticated, isBn, receivedEntries, transactions, unsolicitedReports, user.name, user.tin]);
  const canUseSimulation = isAuthenticated && activeScope === 'acct_882349102384';
  const simulationMode = canUseSimulation && ledgerSourceMode === 'simulation';
  const simulationEvents = useMemo(() => (simulationMode ? buildUser1SimulationLedgerEvents(isBn ? 'bn' : 'en') : []), [isBn, simulationMode]);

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
    navigate(tx.category === 'gift_tax' ? '/gift-tax' : tx.category === 'travel_tax' ? '/travel-tax' : '/all-taxes', { state: { reuseTxRef: tx.transactionRef } });
  };

  const handleExportCsv = () => {
    const csv = effectiveTab === 'received' ? buildReceivedHistoryCsv(filteredReceived, isBn) : effectiveTab === 'activity' ? buildUnifiedActivityCsv(filteredActivity, isBn) : buildHistoryCsv(filtered, isBn);
    const count = effectiveTab === 'received' ? filteredReceived.length : effectiveTab === 'activity' ? filteredActivity.length : filtered.length;
    const filename = effectiveTab === 'received' ? 'sohojkor-received-history.csv' : effectiveTab === 'activity' ? 'sohojkor-unified-activity.csv' : 'sohojkor-payment-history.csv';
    downloadCsvFile(filename, csv);
    setToastMsg(isBn ? `${count}টি রেকর্ডের সম্পূর্ণ ফিল্টার্ড CSV ডাউনলোড হয়েছে` : `Exported ${count} filtered record(s) to CSV`);
  };

  const columns: AppColumn<PaymentTransaction>[] = [
    { key: 'transactionRef', header: isBn ? 'রেফারেন্স ও চালান' : 'Reference & Challan', sortable: true, accessor: (tx) => tx.transactionRef, cell: (tx) => { const zero = isZeroTaxRecord(tx); return <div><div className="font-bold font-mono text-slate-900 dark:text-white">{tx.transactionRef}</div><div className="text-sm text-slate-500 font-mono">{formatChallanDisplay(tx.challanNumber, zero, isBn, tx.status)} · {formatChannelSummary({ paymentChannel: tx.paymentChannel, paymentChannelMode: tx.paymentChannelMode, isZeroTax: zero, isBn })}</div></div>; } },
    { key: 'taxpayerName', header: isBn ? 'করদাতা' : 'Payer', sortable: true, accessor: (tx) => tx.taxpayerName, cell: (tx) => <div className="text-sm"><div className="font-medium">{tx.taxpayerName || (tx.originMode === 'signed_in' ? '—' : (isBn ? 'ওয়াক-ইন' : 'Walk-In'))}</div><div className="text-sm text-slate-500 font-mono">{tx.taxpayerTin || (tx.originMode === 'signed_in' ? '—' : 'Walk-In')}{tx.giftDetails ? (isBn ? ` · পক্ষে: ${tx.giftDetails.onBehalfOfName}` : ` · On Behalf Of: ${tx.giftDetails.onBehalfOfName}`) : ''}</div></div> },
    { key: 'beneficiaryName', header: isBn ? 'প্রাপক' : 'Beneficiary', cell: (tx) => <span className="text-sm text-slate-600 dark:text-slate-300">{formatTxBeneficiarySummary(tx, isBn)}</span> },
    { key: 'head', header: isBn ? 'কর খাত' : 'Tax Head', cell: (tx) => <span className="text-sm">{formatTxHeadSummary(tx, isBn)}</span> },
    { key: 'ay', header: isBn ? 'কর বর্ষ' : 'AY', cell: (tx) => <span className="font-mono text-sm">{formatTxAySummary(tx)}</span> },
    { key: 'totalAmount', header: t('amountBdt'), align: 'right', sortable: true, accessor: (tx) => tx.totalAmount, cell: (tx) => <span className="font-mono font-bold text-teal-700 dark:text-teal-400">৳ {tx.totalAmount.toLocaleString()}</span> },
    { key: 'createdAt', header: isBn ? 'তারিখ ও অবস্থা' : 'Date & Status', sortable: true, accessor: (tx) => tx.createdAt, cell: (tx) => { const st = getTxStatusDisplay(tx.status, isBn); return <div className="text-sm"><div className="font-mono">{new Date(tx.createdAt).toLocaleDateString()}</div><span className={`text-sm font-medium ${st.isPending ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-400'}`}>{st.label}</span></div>; } },
    {
      key: 'actions', header: t('actions'), align: 'right',
      cell: (tx) => (
        <div className="inline-flex flex-wrap items-center justify-end gap-1">
          <AppButton actionType="secondary" size="small" startIcon={<Eye size={14} />} onClick={() => setReceiptState({ tx })}>{isBn ? 'রসিদ' : 'Receipt'}</AppButton>
          {isCertificateEligibleTransaction(tx) && <AppButton actionType="secondary" surface="soft" size="small" startIcon={<Award size={14} />} onClick={() => setCertTx(tx)}>{isBn ? 'সনদ' : 'Certificate'}</AppButton>}
          {tx.status === 'Completed' && <AppButton actionType="secondary" surface="soft" size="small" startIcon={<RotateCcw size={14} />} onClick={() => handlePayAgain(tx)}>{t('payAgain')}</AppButton>}
          {tx.status === 'Completed' && isAuthenticated && (!tx.ownerScope || tx.ownerScope === activeScope) && extractEligibleTxPayees(tx, user.tin || tx.taxpayerTin, beneficiaries).length > 0 && <AppButton actionType="secondary" surface="outlined" size="small" previewRestricted startIcon={<UserPlus size={14} />} onClick={() => setSavePayeeTx(tx)}>{isBn ? 'প্রাপক সংরক্ষণ' : 'Save Payee'}</AppButton>}
          {isTransactionCorrectionEligible(tx, activeScope, isAuthenticated) && <AppButton actionType="secondary" surface="outlined" size="small" previewRestricted startIcon={<FileEdit size={14} />} onClick={() => setCorrectionTx(tx)}>{t('applyForCorrection')}</AppButton>}
        </div>
      ),
    },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } = useTableState(filtered, { columns, initialSort: { columnKey: 'createdAt', direction: 'desc' }, initialRowsPerPage: 10 });
  const activeReceiptTx = receiptState?.tx || (linkedRefTx && linkedRef !== dismissedRefParam ? linkedRefTx : null);
  const switchTab = (next: 'mine' | 'received' | 'activity' | 'ledger') => { setHistoryTab(next); if (tabParam) setSearchParams({}); };
  const tabCount = effectiveTab === 'received' ? filteredReceived.length : effectiveTab === 'activity' ? filteredActivity.length : filtered.length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-10 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><FileText className="text-teal-700" size={28} /> {t('history')}</h1>
            <p className="text-sm text-slate-500">{isBn ? 'ইউআই পর্যালোচনার জন্য নমুনা পেমেন্ট ও সমন্বিত কার্যকলাপ রেকর্ড।' : 'Sample payment, recipient, and unified chronological activity register.'}</p>
          </div>
          <div className="w-full md:w-80"><AppSearchField label={t('searchHistoryLabel')} value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} onClear={() => setFilters((p) => ({ ...p, search: '' }))} placeholder={t('searchHistoryPlaceholder')} helperText={t('searchHistoryHelper')} clearAriaLabel={t('clearSearch')} /></div>
        </div>
        <HistoryBanners linkedRef={linkedRef} linkedRefTx={linkedRefTx} onSelectTx={(tx) => setReceiptState({ tx, recipientMode: effectiveTab === 'received' })} onClearParams={() => { setDismissedRefParam(linkedRef); setSearchParams({}); }} claimRef={claimRef} isAuthenticated={isAuthenticated} pendingWalkInTx={pendingWalkInTx} eligibleWalkInTxs={eligibleWalkInTxs} claimError={claimError} onClearClaimError={() => { setClaimError(null); setSearchParams({}); }} onExplicitClaim={() => pendingWalkInTx && claimTargetTx(pendingWalkInTx, true)} onClaimEligibleTx={(tx) => claimTargetTx(tx, false)} onDismissEligibleTx={(ref) => setDismissedClaimRefs((prev) => [...prev, ref])} />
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
        {effectiveTab !== 'ledger' && <HistoryFiltersBar filters={filters} taxHeadOptions={filterOptions.taxHeads} ayOptions={filterOptions.assessmentYears} beneficiaryOptions={filterOptions.beneficiaries} relationshipTagOptions={filterOptions.relationshipTags} filteredCount={tabCount} isReceivedTab={effectiveTab === 'received'} onChange={(patch) => setFilters((p) => ({ ...p, ...patch }))} onReset={() => { setFilters(INITIAL_HISTORY_FILTERS); setActivityKindFilter('all'); }} onExportCsv={handleExportCsv} />}
        {effectiveTab === 'mine' ? (
          <HistoryActivityTable columns={columns} pagedData={pagedData} sortState={sortState} onSort={handleSort} pagination={pagination} onPageChange={handlePageChange} onRowsPerPageChange={handleRowsPerPageChange} totalRows={totalRows} activeScope={activeScope} isAuthenticated={isAuthenticated} payerTin={user.tin} beneficiaries={beneficiaries} onViewReceipt={(tx) => setReceiptState({ tx })} onViewCertificate={setCertTx} onPayAgain={handlePayAgain} onSavePayee={setSavePayeeTx} onApplyCorrection={setCorrectionTx} />
        ) : effectiveTab === 'received' ? (
          <ReceivedPaymentsSection isAuthenticated={isAuthenticated} userTin={user.tin} userName={user.name} searchQuery={activeFilters.search} dateRange={filters.dateRange} filteredEntries={filteredReceived} onViewReceipt={(tx) => setReceiptState({ tx, recipientMode: true })} onViewCertificate={setCertTx} autoReportRef={reportParam ? linkedRef : undefined} />
        ) : effectiveTab === 'ledger' ? (
          <HistoryLedgerSection
            key={`${activeScope}-${ledgerSourceMode}`}
            events={simulationMode ? simulationEvents : ledgerEvents}
            transactions={simulationMode ? [] : transactions}
            language={isBn ? 'bn' : 'en'}
            financialPresentation
            simulationPresentation={simulationMode}
            showRecordedScenarioBalance={simulationMode}
            showExternalSources={!simulationMode}
            simulationToggle={canUseSimulation ? <LedgerSourceToggle mode={ledgerSourceMode} onChange={setLedgerSourceMode} language={isBn ? 'bn' : 'en'} /> : undefined}
            onExportToast={setToastMsg}
          />
        ) : (
          <UnifiedActivitySection items={filteredActivity} kindFilter={activityKindFilter} onChangeKindFilter={setActivityKindFilter} onViewReceipt={(tx, recipientMode) => setReceiptState({ tx, recipientMode })} onViewCertificate={setCertTx} />
        )}
      </div>
      <ReceiptModal open={Boolean(activeReceiptTx)} onClose={() => { setReceiptState(null); if (linkedRef) setDismissedRefParam(linkedRef); }} transaction={activeReceiptTx} recipientViewMode={Boolean(receiptState?.recipientMode || effectiveTab === 'received')} isAuthenticated={isAuthenticated} />
      <PaymentCertificateDialog open={Boolean(certTx)} onClose={() => setCertTx(null)} transaction={certTx} isAuthenticated={isAuthenticated} />
      {isAuthenticated && <CorrectionRequestModal open={Boolean(correctionTx)} onClose={() => setCorrectionTx(null)} initialTransaction={correctionTx} />}
      <SaveBeneficiaryFromTxModal open={Boolean(savePayeeTx)} onClose={() => setSavePayeeTx(null)} transaction={savePayeeTx} payerTin={user.tin || savePayeeTx?.taxpayerTin || ''} beneficiaries={beneficiaries} lists={beneficiaryLists} onSaveBeneficiary={addBeneficiary} onSaved={(label) => setToastMsg(isBn ? `${label} বেনিফিশিয়ারি হিসেবে সংরক্ষিত হয়েছে` : `Saved ${label} to Beneficiaries`)} />
      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </div>
  );
};
