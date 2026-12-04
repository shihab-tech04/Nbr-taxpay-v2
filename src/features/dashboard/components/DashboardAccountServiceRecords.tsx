import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Layers, RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppSelectField, AppTextField } from '../../../design-system/forms';
import { AppTable, type AppColumn, type TablePaginationState } from '../../../design-system/tables';
import { formatPaymentDateTime } from '../../../components/payments/unifiedPaymentHelpers';
import type { ReceivedPaymentEntry } from '../../../shared/receivedPaymentsLogic';
import type { PaymentTransaction } from '../../../types/tax';
import { buildAccountServiceRecordRows, filterAndSortServiceRecords, type ServiceRecordRow } from '../accountServiceRecordsLogic';

interface DashboardAccountServiceRecordsProps {
  transactions: readonly PaymentTransaction[];
  receivedEntries: readonly ReceivedPaymentEntry[];
  activeScope: string;
  onOpenRecord: (tx: PaymentTransaction, recipientMode: boolean, notificationId?: string) => void;
}

const STATUS_STYLE: Record<ServiceRecordRow['status'], string> = {
  Completed: 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200',
  Pending: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200',
  Failed: 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200',
};

export const DashboardAccountServiceRecords: React.FC<DashboardAccountServiceRecordsProps> = ({
  transactions, receivedEntries, activeScope, onOpenRecord,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ServiceRecordRow['status']>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [pagination, setPagination] = useState<TablePaginationState>({ page: 0, rowsPerPage: 5 });

  const allRows = useMemo(
    () => buildAccountServiceRecordRows(transactions, receivedEntries, activeScope),
    [activeScope, receivedEntries, transactions]
  );
  const filtered = useMemo(
    () => filterAndSortServiceRecords(allRows, search, statusFilter, sortOrder),
    [allRows, search, sortOrder, statusFilter]
  );
  const pagedRows = useMemo(() => {
    const safePage = filtered.length > 0 && pagination.page * pagination.rowsPerPage >= filtered.length
      ? Math.max(0, Math.ceil(filtered.length / pagination.rowsPerPage) - 1)
      : pagination.page;
    return filtered.slice(safePage * pagination.rowsPerPage, (safePage + 1) * pagination.rowsPerPage);
  }, [filtered, pagination.page, pagination.rowsPerPage]);

  const distinctServices = useMemo(() => new Set(allRows.map((r) => r.serviceEn)).size, [allRows]);
  const attentionCount = useMemo(() => allRows.filter((r) => r.status !== 'Completed').length, [allRows]);
  const hasFilters = Boolean(search.trim()) || statusFilter !== 'all' || sortOrder !== 'newest';

  const columns: AppColumn<ServiceRecordRow>[] = [
    {
      key: 'service',
      header: isBn ? 'সেবা ও রেফারেন্স' : 'Service & Reference',
      className: 'min-w-[200px]',
      cell: (row) => (
        <div className="min-w-0">
          <div className="font-semibold text-citizen-text dark:text-white break-words">{isBn ? row.serviceBn : row.serviceEn}</div>
          <div className="text-sm font-mono text-citizen-muted dark:text-slate-400 break-all">{row.reference}</div>
        </div>
      ),
    },
    {
      key: 'date',
      header: isBn ? 'তারিখ ও করবর্ষ' : 'Date & AY',
      className: 'min-w-[150px]',
      cell: (row) => (
        <div className="text-sm">
          <div className="text-citizen-text dark:text-slate-200">{formatPaymentDateTime(row.recordedAt, isBn)}</div>
          <div className="text-citizen-muted dark:text-slate-400 font-mono">{row.assessmentYear}</div>
        </div>
      ),
    },
    {
      key: 'party',
      header: isBn ? 'ভূমিকা ও পক্ষ' : 'Role & Party',
      className: 'min-w-[190px]',
      cell: (row) => (
        <div className="text-sm">
          <div className="font-medium text-citizen-text dark:text-slate-200">
            {row.role === 'payer' ? (isBn ? 'পরিশোধকারী' : 'Payer') : (isBn ? 'প্রাপক (প্রাপ্ত)' : 'Recipient (Received)')}
          </div>
          <div className="text-citizen-muted dark:text-slate-400 break-words">{row.counterpartyLabel}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: isBn ? 'অবস্থা' : 'Status',
      className: 'min-w-[120px]',
      cell: (row) => (
        <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-sm font-semibold ${STATUS_STYLE[row.status]}`}>
          {row.status === 'Completed' ? (isBn ? 'নথিভুক্ত' : 'Recorded') : row.status === 'Pending' ? (isBn ? 'অপেক্ষমাণ' : 'Pending') : (isBn ? 'ব্যর্থ' : 'Failed')}
        </span>
      ),
    },
    {
      key: 'amount',
      header: isBn ? 'পরিমাণ' : 'Amount',
      align: 'right',
      className: 'min-w-[115px]',
      cell: (row) => <strong className="font-mono whitespace-nowrap taxpay-type-financial">৳ {row.amount.toLocaleString()}</strong>,
    },
    {
      key: 'action',
      header: isBn ? 'কার্যক্রম' : 'Action',
      align: 'right',
      className: 'min-w-[110px]',
      cell: (row) => (
        <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Eye size={14} />} onClick={() => onOpenRecord(row.sourceTx, row.role === 'recipient', row.notificationId)}>
          {isBn ? 'বিস্তারিত' : 'Details'}
        </AppButton>
      ),
    },
  ];

  return (
    <section data-testid="dashboard-account-service-records" aria-labelledby="dashboard-service-records-title" className="bg-citizen-surface dark:bg-slate-900 rounded-2xl shadow-sm border border-citizen-border dark:border-slate-800 min-w-0 p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="dashboard-service-records-title" className="taxpay-type-h3 font-semibold text-citizen-text dark:text-white flex items-center gap-2">
            <Layers size={18} className="text-taxpay-primary dark:text-blue-400" aria-hidden="true" />
            {isBn ? 'অ্যাকাউন্ট সেবার রেকর্ড' : 'Account service records'}
          </h2>
          <p className="text-sm text-citizen-muted dark:text-slate-400">
            {isBn
              ? `${allRows.length}টি নথিভুক্ত রেকর্ড · ${distinctServices}টি স্বতন্ত্র কর সেবা${attentionCount > 0 ? ` · ${attentionCount}টি পর্যালোচনাযোগ্য` : ''}`
              : `${allRows.length} scoped record(s) · ${distinctServices} distinct service(s)${attentionCount > 0 ? ` · ${attentionCount} needing attention` : ''}`}
          </p>
        </div>
        {hasFilters && (
          <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<RotateCcw size={14} />} onClick={() => { setSearch(''); setStatusFilter('all'); setSortOrder('newest'); setPagination((p) => ({ ...p, page: 0 })); }}>
            {isBn ? 'ফিল্টার মুছুন' : 'Clear filters'}
          </AppButton>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <AppTextField
          label={isBn ? 'সেবার রেকর্ড খুঁজুন' : 'Search service records'}
          placeholder={isBn ? 'সেবা, রেফারেন্স বা করবর্ষ খুঁজুন' : 'Search service, reference or year'}
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPagination((p) => ({ ...p, page: 0 })); }}
        />
        <AppSelectField
          label={isBn ? 'রেকর্ডের অবস্থা' : 'Record status'}
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as 'all' | ServiceRecordRow['status']); setPagination((p) => ({ ...p, page: 0 })); }}
          options={[
            { value: 'all', label: isBn ? 'সব অবস্থা' : 'All statuses' },
            { value: 'Completed', label: isBn ? 'নথিভুক্ত' : 'Recorded' },
            { value: 'Pending', label: isBn ? 'অপেক্ষমাণ' : 'Pending' },
            { value: 'Failed', label: isBn ? 'ব্যর্থ' : 'Failed' },
          ]}
        />
        <AppSelectField
          label={isBn ? 'সাজানোর ক্রম' : 'Sort records'}
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
          options={[
            { value: 'newest', label: isBn ? 'নতুন আগে' : 'Newest first' },
            { value: 'oldest', label: isBn ? 'পুরোনো আগে' : 'Oldest first' },
          ]}
        />
      </div>

      <AppTable
        columns={columns}
        data={pagedRows}
        keyExtractor={(row) => row.id}
        totalRows={filtered.length}
        pagination={pagination}
        onPageChange={(page) => setPagination((p) => ({ ...p, page }))}
        onRowsPerPageChange={(rowsPerPage) => setPagination({ page: 0, rowsPerPage })}
        tableTestId="dashboard-service-records-table"
        paginationTestId="dashboard-service-records-pagination"
        emptyMessage={isBn ? 'এই অ্যাকাউন্টের জন্য কোনো সেবার রেকর্ড পাওয়া যায়নি।' : 'No account service records found for this filter.'}
      />
    </section>
  );
};
