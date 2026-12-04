import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../../design-system/buttons';
import { AppToast } from '../../../design-system/feedback';
import { UnifiedPaymentTable } from '../../../components/payments/UnifiedPaymentTable';
import { buildMyPaymentRows } from '../../../components/payments/unifiedPaymentTableLogic';
import type { ReceivedPaymentEntry } from '../../../shared/receivedPaymentsLogic';
import type { Beneficiary, CorrectionRequest, PaymentTransaction } from '../../../types/tax';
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

interface RecentPaymentsTableProps {
  transactions: readonly PaymentTransaction[];
  receivedEntries?: readonly ReceivedPaymentEntry[];
  corrections?: readonly CorrectionRequest[];
  beneficiaries?: readonly Beneficiary[];
  userTin?: string;
  userName?: string;
  isAuthenticated?: boolean;
  onSelectTx: (tx: PaymentTransaction, recipientMode?: boolean, notificationId?: string) => void;
}

export const RecentPaymentsTable: React.FC<RecentPaymentsTableProps> = ({
  transactions,
  receivedEntries = [],
  corrections = [],
  beneficiaries = [],
  userTin = '',
  userName = '',
  isAuthenticated = true,
  onSelectTx,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [activeTab, setActiveTab] = useState<'mine' | 'received'>('mine');
  const [filters, setFilters] = useState<HistoryFilterState>(INITIAL_HISTORY_FILTERS);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const filterOptions = useMemo(
    () => buildHistoryFilterOptions(transactions, receivedEntries, isBn, beneficiaries, t),
    [beneficiaries, isBn, receivedEntries, t, transactions]
  );
  const filteredMine = useMemo(
    () => filterHistoryTransactions(transactions, filters, isBn, beneficiaries),
    [beneficiaries, filters, isBn, transactions]
  );
  const filteredReceived = useMemo(
    () => filterReceivedEntries(receivedEntries, filters, isBn, beneficiaries),
    [beneficiaries, filters, isBn, receivedEntries]
  );
  const myRows = useMemo(
    () => buildMyPaymentRows(filteredMine, { userTin, corrections, isBn }),
    [corrections, filteredMine, isBn, userTin]
  );

  const handleExportCsv = () => {
    const csv = activeTab === 'received' ? buildReceivedHistoryCsv(filteredReceived, isBn) : buildHistoryCsv(filteredMine, isBn);
    const count = activeTab === 'received' ? filteredReceived.length : filteredMine.length;
    const filename = activeTab === 'received' ? 'sohojkor-dashboard-received.csv' : 'sohojkor-dashboard-payments.csv';
    downloadCsvFile(filename, csv);
    setToastMsg(isBn ? `${count}টি রেকর্ডের ফিল্টার্ড CSV ডাউনলোড হয়েছে` : `Exported ${count} filtered record(s) to CSV`);
  };

  return (
    <div data-testid="dashboard-unified-payments" className="space-y-4">
      <div data-testid="dashboard-payment-tabs" className="inline-flex flex-wrap gap-2">
        {([
          ['mine', 'dashboard-tab-mine', isBn ? `আমার পেমেন্ট (${transactions.length})` : `My Payments (${transactions.length})`],
          ['received', 'dashboard-tab-received', isBn ? `প্রাপ্ত পেমেন্ট (${receivedEntries.length})` : `Received Payments (${receivedEntries.length})`],
        ] as const).map(([key, testId, label]) =>
          activeTab === key ? (
            <AppButton key={key} actionType="primary" size="small" data-testid={testId} onClick={() => setActiveTab(key)}>
              {label}
            </AppButton>
          ) : (
            <AppButton key={key} actionType="secondary" surface="outlined" size="small" data-testid={testId} onClick={() => setActiveTab(key)}>
              {label}
            </AppButton>
          )
        )}
      </div>

      <PaymentFiltersBar
        filters={filters}
        taxHeadOptions={filterOptions.taxHeads}
        ayOptions={filterOptions.assessmentYears}
        beneficiaryOptions={filterOptions.beneficiaries}
        relationshipTagOptions={filterOptions.relationshipTags}
        filteredCount={activeTab === 'received' ? filteredReceived.length : filteredMine.length}
        isReceivedTab={activeTab === 'received'}
        showInlineSearch
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onReset={() => setFilters(INITIAL_HISTORY_FILTERS)}
        onExportCsv={handleExportCsv}
      />

      {activeTab === 'mine' ? (
        <UnifiedPaymentTable
          rows={myRows}
          onOpenDetails={(row) => onSelectTx(row.sourceTransaction, false)}
          initialRowsPerPage={5}
          tableTestId="dashboard-unified-table"
          emptyMessage={isBn ? 'কোনো পেমেন্ট কার্যক্রম পাওয়া যায়নি।' : 'No payment activities found.'}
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
        />
      )}

      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </div>
  );
};
