import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppToast } from '../../../design-system/feedback';
import { UnifiedPaymentTable } from '../../../components/payments/UnifiedPaymentTable';
import { buildMyPaymentRows } from '../../../components/payments/unifiedPaymentTableLogic';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import type { ReceivedPaymentEntry } from '../../../shared/receivedPaymentsLogic';
import type { AppNotification, Beneficiary, CorrectionRequest, PaymentTransaction } from '../../../types/tax';
import { PaymentFiltersBar } from '../../../components/payments/PaymentFiltersBar';
import { ReceivedPaymentsRegister } from '../../../components/payments/ReceivedPaymentsRegister';
import {
  buildHistoryCsv,
  buildHistoryFilterOptions,
  buildReceivedHistoryCsv,
  downloadCsvFile,
  filterHistoryTransactions,
  filterReceivedEntries,
  INITIAL_HISTORY_FILTERS,
  type HistoryFilterState,
} from '../../../components/payments/paymentFilterLogic';
import { filterTransactionsByOptionalAy, summarizeReceivedForAy } from '../receivedRegisterSummary';

interface RecentPaymentsTableProps {
  transactions: readonly PaymentTransaction[];
  receivedEntries?: readonly ReceivedPaymentEntry[];
  corrections?: readonly CorrectionRequest[];
  beneficiaries?: readonly Beneficiary[];
  notifications?: readonly AppNotification[];
  selectedYear?: string;
  userTin?: string;
  selfAlias?: string | null;
  userName?: string;
  isAuthenticated?: boolean;
  onSelectTx: (tx: PaymentTransaction, recipientMode?: boolean, notificationId?: string) => void;
  onNavigateActivity?: () => void;
  onNavigateHistory?: () => void;
}

export const RecentPaymentsTable: React.FC<RecentPaymentsTableProps> = ({
  transactions, receivedEntries = [], corrections = [], beneficiaries = [], notifications = [],
  selectedYear, userTin = '', selfAlias = null, userName = '', isAuthenticated = true, onSelectTx, onNavigateActivity, onNavigateHistory,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [activeTab, setActiveTab] = useState<'mine' | 'received'>('mine');
  const [filters, setFilters] = useState<HistoryFilterState>(INITIAL_HISTORY_FILTERS);
  const [ayScopeOverride, setAyScopeOverride] = useState<{ ay?: string; mode: 'selected' | 'all' } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const aySummary = useMemo(() => summarizeReceivedForAy(receivedEntries, notifications, selectedYear), [notifications, receivedEntries, selectedYear]);
  const mineScopeMode = ayScopeOverride && ayScopeOverride.ay === selectedYear ? ayScopeOverride.mode : 'selected';
  const receivedScopeMode = ayScopeOverride && ayScopeOverride.ay === selectedYear ? ayScopeOverride.mode : aySummary.shouldAutoExpandAllYears ? 'all' : 'selected';

  const ayScopedTransactions = useMemo(() => (selectedYear && mineScopeMode === 'selected' ? filterTransactionsByOptionalAy(transactions, selectedYear) : [...transactions]), [mineScopeMode, selectedYear, transactions]);
  const ayScopedReceived = useMemo(() => (selectedYear && receivedScopeMode === 'selected' ? aySummary.selectedAyEntries : [...receivedEntries]), [aySummary.selectedAyEntries, receivedEntries, receivedScopeMode, selectedYear]);
  const filterOptions = useMemo(() => buildHistoryFilterOptions(ayScopedTransactions, ayScopedReceived, isBn, beneficiaries, t), [ayScopedReceived, ayScopedTransactions, beneficiaries, isBn, t]);
  const filteredMine = useMemo(() => filterHistoryTransactions(ayScopedTransactions, filters, isBn, beneficiaries), [ayScopedTransactions, beneficiaries, filters, isBn]);
  const filteredReceived = useMemo(() => filterReceivedEntries(ayScopedReceived, filters, isBn, beneficiaries), [ayScopedReceived, beneficiaries, filters, isBn]);
  const myRows = useMemo(() => buildMyPaymentRows(filteredMine, { userTin, selfAlias, corrections, isBn }), [corrections, filteredMine, isBn, selfAlias, userTin]);

  const handleExportCsv = () => {
    const csv = activeTab === 'received' ? buildReceivedHistoryCsv(filteredReceived, isBn) : buildHistoryCsv(filteredMine, isBn);
    const count = activeTab === 'received' ? filteredReceived.length : filteredMine.length;
    downloadCsvFile(activeTab === 'received' ? 'sohojkor-dashboard-received.csv' : 'sohojkor-dashboard-payments.csv', csv);
    setToastMsg(isBn ? `${count}টি রেকর্ডের ফিল্টার্ড CSV ডাউনলোড হয়েছে` : `Exported ${count} filtered record(s) to CSV`);
  };

  const tabsRow = (
    <div className="flex flex-wrap items-center gap-2">
      <div data-testid="dashboard-payment-tabs" className="inline-flex flex-wrap gap-2">
        {([
          ['mine', 'dashboard-tab-mine', isBn ? `আমার পেমেন্ট (${ayScopedTransactions.length})` : `My Payments (${ayScopedTransactions.length})`],
          ['received', 'dashboard-tab-received', isBn ? `প্রাপ্ত পেমেন্ট (${receivedEntries.length})` : `Received Payments (${receivedEntries.length})`],
        ] as const).map(([key, testId, label]) => (
          activeTab === key
            ? <AppButton key={key} actionType="primary" size="small" data-testid={testId} onClick={() => setActiveTab(key)}>{label}</AppButton>
            : <AppButton key={key} actionType="secondary" surface="outlined" size="small" data-testid={testId} onClick={() => { setActiveTab(key); if (key === 'received') setFilters((p) => (p.status === 'all' && p.beneficiaryTin !== '__self__' ? p : { ...p, status: 'all', beneficiaryTin: p.beneficiaryTin === '__self__' ? 'all' : p.beneficiaryTin })); }}>{label}</AppButton>
        ))}
      </div>
      {selectedYear && (
        <AppButton actionType="secondary" surface="ghost" size="small" data-testid="dashboard-ay-scope-toggle" onClick={() => setAyScopeOverride({ ay: selectedYear, mode: (activeTab === 'received' ? receivedScopeMode : mineScopeMode) === 'selected' ? 'all' : 'selected' })}>
          {(activeTab === 'received' ? receivedScopeMode : mineScopeMode) === 'selected'
            ? (isBn ? `সব করবর্ষ দেখুন (${selectedYear} ফিল্টার্ড)` : `Show all years (${selectedYear} only)`)
            : (isBn ? `শুধু ${selectedYear} দেখুন` : `Filter to AY ${selectedYear}`)}
        </AppButton>
      )}
    </div>
  );

  const topBarActions = (onNavigateActivity || onNavigateHistory) ? (
    <>
      {onNavigateActivity && (
        <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={onNavigateActivity}>
          {t('unifiedActivityTab')}
        </AppButton>
      )}
      {onNavigateHistory && (
        <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={onNavigateHistory}>
          {isBn ? 'সম্পূর্ণ ইতিহাস দেখুন' : 'View All History'}
        </AppButton>
      )}
    </>
  ) : undefined;

  const toolbarSlot = (
    <PaymentFiltersBar
      embedded
      showInlineSearch
      title={t('recentActivity')}
      subtitle={selectedYear
        ? (isBn ? `করবর্ষ ${selectedYear} এবং প্রাপ্ত পেমেন্ট নিবন্ধনের রেকর্ড।` : `Payer records for AY ${selectedYear} and dedicated received-payment notice register.`)
        : undefined}
      topBarActions={topBarActions}
      tabsRow={tabsRow}
      filters={filters}
      taxHeadOptions={filterOptions.taxHeads}
      ayOptions={filterOptions.assessmentYears}
      beneficiaryOptions={filterOptions.beneficiaries}
      relationshipTagOptions={filterOptions.relationshipTags}
      filteredCount={activeTab === 'received' ? filteredReceived.length : filteredMine.length}
      isReceivedTab={activeTab === 'received'}
      onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
      onReset={() => setFilters(INITIAL_HISTORY_FILTERS)}
      onExportCsv={handleExportCsv}
    />
  );

  return (
    <div data-testid="dashboard-unified-payments" className="space-y-4">
      {activeTab === 'received' && selectedYear && (
        <div data-testid="dashboard-received-ay-summary" className="rounded-xl border border-citizen-border bg-citizen-surface-subtle p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="space-y-0.5">
            <div className="font-normal text-citizen-text">
              {isBn ? `প্রাপ্ত পেমেন্ট নিবন্ধন · করবর্ষ ${selectedYear}` : `Received Payment Notice Register · AY ${selectedYear}`}
            </div>
            <div className="text-citizen-muted taxpay-type-financial">
              {isBn
                ? `করবর্ষ ${selectedYear}: ৳ ${formatTakaAmount(aySummary.selectedAyCompletedMinor / 100)} (${aySummary.selectedAyCount}টি) · সব করবর্ষ: ৳ ${formatTakaAmount(aySummary.allCompletedMinor / 100)} (${aySummary.allCount}টি${aySummary.allUnreadCount > 0 ? ` · ${aySummary.allUnreadCount}টি অপঠিত` : ''})`
                : `AY ${selectedYear}: ৳ ${formatTakaAmount(aySummary.selectedAyCompletedMinor / 100)} (${aySummary.selectedAyCount}) · All recorded years: ৳ ${formatTakaAmount(aySummary.allCompletedMinor / 100)} (${aySummary.allCount}${aySummary.allUnreadCount > 0 ? ` · ${aySummary.allUnreadCount} unread` : ''})`}
            </div>
          </div>
          {aySummary.shouldAutoExpandAllYears && receivedScopeMode === 'all' && (
            <span className="text-sm text-citizen-primary font-normal">
              {isBn ? `করবর্ষ ${selectedYear}-এ কোনো প্রাপ্ত পেমেন্ট না থাকায় সব বছরের রেকর্ড দেখানো হচ্ছে` : `No received notices in AY ${selectedYear}; showing all recorded years`}
            </span>
          )}
        </div>
      )}

      {activeTab === 'mine' ? (
        <UnifiedPaymentTable
          rows={myRows}
          onOpenDetails={(row) => onSelectTx(row.sourceTransaction, false)}
          initialRowsPerPage={5}
          tableTestId="dashboard-unified-table"
          toolbarSlot={toolbarSlot}
          emptyMessage={isBn ? 'এই করবর্ষে কোনো পেমেন্ট কার্যক্রম পাওয়া যায়নি।' : 'No payment activities found for this scope.'}
        />
      ) : (
        <ReceivedPaymentsRegister
          isAuthenticated={isAuthenticated}
          userTin={userTin}
          userName={userName}
          searchQuery={filters.search}
          dateRange={filters.dateRange}
          filteredEntries={filteredReceived}
          onViewReceipt={(tx, notificationId) => onSelectTx(tx, true, notificationId)}
          initialRowsPerPage={5}
          toolbarSlot={toolbarSlot}
        />
      )}

      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </div>
  );
};
