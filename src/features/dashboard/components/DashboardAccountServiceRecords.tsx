import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Layers, RotateCcw } from 'lucide-react';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import { formatPaymentDateTime } from '../../../components/payments/unifiedPaymentHelpers';
import { AppButton } from '../../../design-system/buttons';
import { AppStateView } from '../../../design-system/feedback';
import { AppSelectField, AppTextField } from '../../../design-system/forms';
import { AppTable, type AppColumn, type TablePaginationState } from '../../../design-system/tables';
import type { ReceivedPaymentEntry } from '../../../shared/receivedPaymentsLogic';
import type { AppNotification, PaymentTransaction } from '../../../types/tax';
import {
  buildAccountServiceNextActions,
  buildAccountServiceRecordRows,
  filterAndSortServiceRecords,
  summarizeAccountServiceRecords,
  type ServiceRecordRow,
} from '../accountServiceRecordsLogic';
import type { DashboardDataLoadState } from '../../../shared/v1Backend/useV1DashboardRead';
import { AccountServiceRecordsOverview } from './AccountServiceRecordsOverview';

interface DashboardAccountServiceRecordsProps {
  transactions: readonly PaymentTransaction[];
  receivedEntries: readonly ReceivedPaymentEntry[];
  activeScope: string;
  notifications?: readonly AppNotification[];
  loadState?: DashboardDataLoadState;
  onRetry?: () => void;
  onOpenRecord: (tx: PaymentTransaction, recipientMode: boolean, notificationId?: string) => void;
  onBrowseServices?: () => void;
}

const STATUS_STYLE: Record<ServiceRecordRow['status'], string> = {
  Completed: 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200',
  Pending: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200',
  Failed: 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200',
};

export const DashboardAccountServiceRecords: React.FC<DashboardAccountServiceRecordsProps> = ({
  transactions, receivedEntries, activeScope, notifications = [], loadState = 'ready', onRetry, onOpenRecord, onBrowseServices,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ServiceRecordRow['status']>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [pagination, setPagination] = useState<TablePaginationState>({ page: 0, rowsPerPage: 5 });

  const allRows = useMemo(() => buildAccountServiceRecordRows(transactions, receivedEntries, activeScope, notifications), [activeScope, notifications, receivedEntries, transactions]);
  const summary = useMemo(() => summarizeAccountServiceRecords(allRows), [allRows]);
  const nextActions = useMemo(() => buildAccountServiceNextActions(allRows), [allRows]);
  const filtered = useMemo(() => filterAndSortServiceRecords(allRows, search, statusFilter, sortOrder), [allRows, search, sortOrder, statusFilter]);
  const pagedRows = useMemo(() => {
    const safePage = filtered.length > 0 && pagination.page * pagination.rowsPerPage >= filtered.length
      ? Math.max(0, Math.ceil(filtered.length / pagination.rowsPerPage) - 1) : pagination.page;
    return filtered.slice(safePage * pagination.rowsPerPage, (safePage + 1) * pagination.rowsPerPage);
  }, [filtered, pagination.page, pagination.rowsPerPage]);
  const hasFilters = Boolean(search.trim()) || statusFilter !== 'all' || sortOrder !== 'newest';

  const columns: AppColumn<ServiceRecordRow>[] = [
    {
      key: 'service',
      header: isBn ? 'সেবা ও রেফারেন্স' : 'Service & Reference',
      className: 'min-w-[200px]',
      cell: (row) => (
        <div className="min-w-0">
          <div className={`text-citizen-text dark:text-white break-words ${row.isUnread ? 'font-bold' : 'font-semibold'}`}>{isBn ? row.serviceBn : row.serviceEn}</div>
          <div className="text-sm text-citizen-muted dark:text-slate-300 break-words">{isBn ? row.headDetailBn : row.headDetailEn}</div>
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
          <div className="font-medium text-citizen-text dark:text-slate-200">{row.role === 'payer' ? (isBn ? 'পরিশোধকারী' : 'Payer') : (isBn ? 'প্রাপক (প্রাপ্ত)' : 'Recipient (Received)')}</div>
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
      cell: (row) => <strong className="font-mono whitespace-nowrap taxpay-type-financial">৳ {formatTakaAmount(row.amount)}</strong>,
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
    <section data-testid="dashboard-account-service-records" aria-labelledby="dashboard-service-records-title" className="taxpay-card-flat min-w-0 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="dashboard-service-records-title" className="taxpay-type-h3 text-citizen-text flex items-center gap-2">
            <Layers size={18} className="text-taxpay-primary" aria-hidden="true" />
            {isBn ? 'অ্যাকাউন্ট সেবার রেকর্ড' : 'Account service records'}
          </h2>
          <p className="text-sm text-citizen-muted">
            {isBn ? 'নথিভুক্ত সেবার রেকর্ড — সরকারি কর ক্রেডিট বা নিষ্পত্তির প্রমাণ নয়।' : 'Recorded account service activity — not government tax credits or confirmed Treasury settlement.'}
          </p>
        </div>
        {hasFilters && (
          <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<RotateCcw size={14} />} onClick={() => { setSearch(''); setStatusFilter('all'); setSortOrder('newest'); setPagination((p) => ({ ...p, page: 0 })); }}>
            {isBn ? 'ফিল্টার মুছুন' : 'Clear filters'}
          </AppButton>
        )}
      </div>

      {loadState === 'loading' ? (
        <p role="status" className="text-sm text-citizen-muted dark:text-slate-400 py-4">{isBn ? 'অ্যাকাউন্টের সেবার রেকর্ড লোড হচ্ছে…' : 'Loading account service records…'}</p>
      ) : loadState === 'error' ? (
        <div role="alert" data-testid="dashboard-service-records-error" className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-rose-900 dark:text-rose-200">{isBn ? 'অ্যাকাউন্টের সেবার রেকর্ড লোড করা যায়নি।' : 'Could not load account service records.'}</p>
          {onRetry && <AppButton actionType="secondary" surface="outlined" size="small" data-testid="dashboard-service-records-retry" onClick={onRetry}>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</AppButton>}
        </div>
      ) : loadState === 'unlinked' || loadState === 'unauthorized' ? (
        <div role={loadState === 'unauthorized' ? 'alert' : 'status'} data-testid={`dashboard-service-records-${loadState}`} className="rounded-xl border border-citizen-border bg-citizen-surface-subtle p-4 text-sm text-citizen-text">
          {loadState === 'unlinked'
            ? (isBn ? 'এই অ্যাকাউন্টের সঙ্গে কোনো অনুমোদিত টিআইএন প্রোফাইল যুক্ত না থাকায় সেবার রেকর্ড দেখানো যাচ্ছে না।' : 'Service records are unavailable until an approved taxpayer profile is linked to this account.')
            : (isBn ? 'সেশনের মেয়াদ শেষ বা পরিবর্তিত হয়েছে। সেবার রেকর্ড দেখতে আবার লগইন করুন।' : 'Your session expired or changed. Please login again to view account service records.')}
        </div>
      ) : (
        <>
          <AccountServiceRecordsOverview summary={summary} nextActions={nextActions} isBn={isBn} onOpenRecord={onOpenRecord} onBrowseServices={onBrowseServices} />
          {allRows.length === 0 ? (
            <AppStateView variant="empty" className="my-0 max-w-none" title={isBn ? 'এই অ্যাকাউন্টে কোনো সংরক্ষিত সেবার কার্যক্রম নেই।' : 'No stored service activity is available for this account.'} description={isBn ? 'কর পরিশোধ করলে প্রতিটি সেবার শ্রেণিবদ্ধ রেকর্ড এখানে দেখা যাবে।' : 'Completed or pending service records will appear here once recorded for this account.'} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <AppTextField label={isBn ? 'সেবার রেকর্ড খুঁজুন' : 'Search service records'} placeholder={isBn ? 'সেবা, রেফারেন্স বা করবর্ষ খুঁজুন' : 'Search service, reference or year'} value={search} onChange={(e) => { setSearch(e.target.value); setPagination((p) => ({ ...p, page: 0 })); }} />
                <AppSelectField label={isBn ? 'রেকর্ডের অবস্থা' : 'Record status'} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as 'all' | ServiceRecordRow['status']); setPagination((p) => ({ ...p, page: 0 })); }} options={[{ value: 'all', label: isBn ? 'সব অবস্থা' : 'All statuses' }, { value: 'Completed', label: isBn ? 'নথিভুক্ত' : 'Recorded' }, { value: 'Pending', label: isBn ? 'অপেক্ষমাণ' : 'Pending' }, { value: 'Failed', label: isBn ? 'ব্যর্থ' : 'Failed' }]} />
                <AppSelectField label={isBn ? 'সাজানোর ক্রম' : 'Sort records'} value={sortOrder} onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')} options={[{ value: 'newest', label: isBn ? 'নতুন আগে' : 'Newest first' }, { value: 'oldest', label: isBn ? 'পুরোনো আগে' : 'Oldest first' }]} />
              </div>
              <AppTable columns={columns} data={pagedRows} keyExtractor={(row) => row.id} totalRows={filtered.length} pagination={pagination} onPageChange={(page) => setPagination((p) => ({ ...p, page }))} onRowsPerPageChange={(rowsPerPage) => setPagination({ page: 0, rowsPerPage })} tableTestId="dashboard-service-records-table" paginationTestId="dashboard-service-records-pagination" emptyMessage={isBn ? 'অনুসন্ধান ও ফিল্টারে কোনো সেবার রেকর্ড পাওয়া যায়নি।' : 'No service records match your search and filters.'} />
            </>
          )}
        </>
      )}
    </section>
  );
};
