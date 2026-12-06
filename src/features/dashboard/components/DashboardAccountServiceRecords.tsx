import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Layers, RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppStateView } from '../../../design-system/feedback';
import { AppSearchField, AppSelectField } from '../../../design-system/forms';
import { AppTable, type TablePaginationState } from '../../../design-system/tables';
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
import { buildAccountServiceColumns } from './accountServiceColumns';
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
  const columns = useMemo(() => buildAccountServiceColumns(isBn, onOpenRecord), [isBn, onOpenRecord]);

  const titleNode = (
    <span id="dashboard-service-records-title" className="inline-flex items-center gap-2">
      <Layers size={18} className="text-taxpay-primary" aria-hidden="true" />
      {isBn ? 'অ্যাকাউন্ট সেবার রেকর্ড' : 'Account service records'}
    </span>
  );
  const subtitleNode = isBn
    ? 'নথিভুক্ত সেবার রেকর্ড — সরকারি কর ক্রেডিট বা নিষ্পত্তির প্রমাণ নয়।'
    : 'Recorded account service activity — not government tax credits or confirmed Treasury settlement.';

  return (
    <section data-testid="dashboard-account-service-records" aria-labelledby="dashboard-service-records-title" className="min-w-0 space-y-4">
      {loadState === 'loading' ? (
        <div className="taxpay-card-flat p-5 sm:p-6 space-y-2">
          <h2 className="taxpay-type-h3 text-citizen-text m-0">{titleNode}</h2>
          <p role="status" className="text-sm text-citizen-muted py-2">{isBn ? 'অ্যাকাউন্টের সেবার রেকর্ড লোড হচ্ছে…' : 'Loading account service records…'}</p>
        </div>
      ) : loadState === 'error' ? (
        <div role="alert" data-testid="dashboard-service-records-error" className="rounded-xl border border-citizen-border bg-citizen-status-error-bg p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-normal text-citizen-status-error">{isBn ? 'অ্যাকাউন্টের সেবার রেকর্ড লোড করা যায়নি।' : 'Could not load account service records.'}</p>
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
          <div className="taxpay-card-flat min-w-0 p-5 sm:p-6">
            <AccountServiceRecordsOverview summary={summary} nextActions={nextActions} isBn={isBn} onOpenRecord={onOpenRecord} onBrowseServices={onBrowseServices} />
          </div>
          {allRows.length === 0 ? (
            <AppStateView variant="empty" className="my-0 max-w-none" title={isBn ? 'এই অ্যাকাউন্টে কোনো সংরক্ষিত সেবার কার্যক্রম নেই।' : 'No stored service activity is available for this account.'} description={isBn ? 'কর পরিশোধ করলে প্রতিটি সেবার শ্রেণিবদ্ধ রেকর্ড এখানে দেখা যাবে।' : 'Completed or pending service records will appear here once recorded for this account.'} />
          ) : (
            <AppTable
              columns={columns}
              data={pagedRows}
              keyExtractor={(row) => row.id}
              totalRows={filtered.length}
              pagination={pagination}
              onPageChange={(page) => setPagination((p) => ({ ...p, page }))}
              onRowsPerPageChange={(rowsPerPage) => setPagination({ page: 0, rowsPerPage })}
              title={titleNode}
              subtitle={subtitleNode}
              toolbarActions={
                <>
                  <div className="w-full sm:w-52">
                    <AppSearchField label={isBn ? 'সেবার রেকর্ড খুঁজুন' : 'Search service records'} value={search} onChange={(e) => { setSearch(e.target.value); setPagination((p) => ({ ...p, page: 0 })); }} onClear={() => { setSearch(''); setPagination((p) => ({ ...p, page: 0 })); }} clearAriaLabel={isBn ? 'অনুসন্ধান মুছুন' : 'Clear search'} />
                  </div>
                  <div className="w-full sm:w-40">
                    <AppSelectField label={isBn ? 'রেকর্ডের অবস্থা' : 'Record status'} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as 'all' | ServiceRecordRow['status']); setPagination((p) => ({ ...p, page: 0 })); }} options={[{ value: 'all', label: isBn ? 'সব অবস্থা' : 'All statuses' }, { value: 'Completed', label: isBn ? 'নথিভুক্ত' : 'Recorded' }, { value: 'Pending', label: isBn ? 'অপেক্ষমাণ' : 'Pending' }, { value: 'Failed', label: isBn ? 'ব্যর্থ' : 'Failed' }]} />
                  </div>
                  <div className="w-full sm:w-40">
                    <AppSelectField label={isBn ? 'সাজানোর ক্রম' : 'Sort records'} value={sortOrder} onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')} options={[{ value: 'newest', label: isBn ? 'নতুন আগে' : 'Newest first' }, { value: 'oldest', label: isBn ? 'পুরোনো আগে' : 'Oldest first' }]} />
                  </div>
                  {hasFilters && (
                    <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<RotateCcw size={14} />} onClick={() => { setSearch(''); setStatusFilter('all'); setSortOrder('newest'); setPagination((p) => ({ ...p, page: 0 })); }}>
                      {isBn ? 'ফিল্টার মুছুন' : 'Clear filters'}
                    </AppButton>
                  )}
                </>
              }
              tableTestId="dashboard-service-records-table"
              paginationTestId="dashboard-service-records-pagination"
              emptyMessage={isBn ? 'অনুসন্ধান ও ফিল্টারে কোনো সেবার রেকর্ড পাওয়া যায়নি।' : 'No service records match your search and filters.'}
            />
          )}
        </>
      )}
    </section>
  );
};
