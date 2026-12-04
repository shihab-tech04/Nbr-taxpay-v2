import React from 'react';
import { useMediaQuery } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Eye } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSelectField } from '../../design-system/forms';
import { AppTable, AppTablePagination, useTableState, type AppColumn } from '../../design-system/tables';
import { formatPaymentDateTime } from '../../components/payments/unifiedPaymentTableLogic';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import type { PaymentTransaction, UnifiedActivityItem, UnifiedActivityKind } from '../../types/tax';

interface UnifiedActivitySectionProps {
  items: readonly UnifiedActivityItem[];
  kindFilter: string;
  onChangeKindFilter: (next: string) => void;
  onViewReceipt: (tx: PaymentTransaction, recipientMode?: boolean) => void;
  unreadReceivedRefs?: ReadonlySet<string>;
}

function getKindLabel(kind: UnifiedActivityKind, isBn: boolean): string {
  switch (kind) {
    case 'self_paid': return isBn ? 'নিজস্ব পেমেন্ট' : 'Self-Paid';
    case 'other_paid': return isBn ? 'অন্যের পক্ষে পেমেন্ট' : 'Paid for Others';
    case 'received': return isBn ? 'প্রাপ্ত পেমেন্ট' : 'Received Payment';
    case 'correction': return isBn ? 'সংশোধন আবেদন' : 'Correction Request';
    case 'unsolicited': return isBn ? 'অযাচিত প্রতিবেদন' : 'Unsolicited Report';
    case 'account_event': return isBn ? 'অ্যাকাউন্ট ঘটনা' : 'Verified Event';
    default: return isBn ? 'অনুসন্ধান' : 'Inquiry';
  }
}

export const UnifiedActivitySection: React.FC<UnifiedActivitySectionProps> = ({
  items, kindFilter, onChangeKindFilter, onViewReceipt, unreadReceivedRefs,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const isMobileViewport = useMediaQuery('(max-width:767.95px)', { noSsr: true });
  const showMobilePagination = isMobileViewport || typeof window === 'undefined';
  const isUnreadItem = (item: UnifiedActivityItem) => item.kind === 'received' && Boolean(unreadReceivedRefs?.has(item.originalRef));

  const renderActions = (item: UnifiedActivityItem) => (
    <div className="inline-flex flex-wrap justify-end gap-1.5">
      {item.sourceTransaction ? (
        <AppButton actionType="secondary" size="small" startIcon={<Eye size={14} />} onClick={() => onViewReceipt(item.sourceTransaction!, item.recipientMode)}>
          {isBn ? 'বিস্তারিত' : 'Details'}
        </AppButton>
      ) : (
        item.targetRoute && (
          <AppButton actionType="primary" size="small" endIcon={<ArrowRight size={13} />} onClick={() => navigate(item.targetRoute!)}>
            {t('continueAction')}
          </AppButton>
        )
      )}
    </div>
  );

  const maskCellTin = (raw: string) => raw.split(',').map((part) => maskTinForDisplay(part)).filter(Boolean).join(', ');

  const columns: AppColumn<UnifiedActivityItem>[] = [
    {
      key: 'kind', header: isBn ? 'কার্যক্রমের ধরন' : 'Role / Event', sortable: true, accessor: (i) => i.kind,
      cell: (i) => <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-sm font-semibold whitespace-nowrap">{getKindLabel(i.kind, isBn)}</span>,
    },
    {
      key: 'originalRef', header: isBn ? 'রেফারেন্স' : 'Reference', sortable: true, accessor: (i) => i.originalRef,
      cell: (i) => <div><div className="font-mono font-bold text-slate-900 dark:text-white">{i.originalRef}</div>{i.secondaryRef && <div className="text-sm font-mono text-slate-500">{i.secondaryRef}</div>}</div>,
    },
    {
      key: 'payerName', header: isBn ? 'যার মাধ্যমে পরিশোধ করা হয়েছে' : 'Facilitated by',
      cell: (i) => (
        <div className="text-sm">
          <div><strong>{i.payerName}</strong> <span className="font-mono text-slate-500">({maskCellTin(i.payerTin)})</span></div>
          <div className="text-sm text-slate-600 dark:text-slate-300">→ {i.recipientName} <span className="font-mono">({maskCellTin(i.recipientTin)})</span></div>
        </div>
      ),
    },
    {
      key: 'head', header: isBn ? 'করের ধরন ও বর্ষ' : 'Tax Type & AY',
      cell: (i) => <div className="text-sm"><div>{isBn ? i.headSummaryBn : i.headSummaryEn}</div>{i.assessmentYear !== '—' && <div className="text-sm font-mono text-slate-500">AY {i.assessmentYear}</div>}</div>,
    },
    {
      key: 'allocatedAmount', header: isBn ? 'আপনার বরাদ্দ' : 'Your Allocation', align: 'right', sortable: true, accessor: (i) => i.allocatedAmount ?? -1,
      cell: (i) => i.allocatedAmount !== null ? <span className="font-mono font-bold text-[#2c5ead] dark:text-blue-400">৳ {i.allocatedAmount.toLocaleString()}</span> : <span className="text-sm text-slate-400">—</span>,
    },
    {
      key: 'createdAt', header: isBn ? 'তারিখ ও সময়' : 'Date & Time', sortable: true, accessor: (i) => i.createdAt,
      cell: (i) => <div className="text-sm"><time dateTime={i.createdAt} className="font-mono whitespace-nowrap">{formatPaymentDateTime(i.createdAt, isBn)}</time><div><span className="text-sm font-medium text-[#2c5ead] dark:text-blue-400">{i.status}</span></div></div>,
    },
    { key: 'actions', header: t('actions'), align: 'right', cell: renderActions },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } = useTableState([...items], {
    columns, initialSort: { columnKey: 'createdAt', direction: 'desc' }, initialRowsPerPage: 10,
  });

  return (
    <div data-testid="unified-activity-section" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="text-sm text-slate-600 dark:text-slate-300">
          {isBn
            ? 'কালানুক্রমিক নিজস্ব পেমেন্ট, অন্যের পক্ষে পেমেন্ট, প্রাপ্ত অংশ, সংশোধন, প্রতিবেদন ও অ্যাকাউন্ট ঘটনা।'
            : 'Chronological self-paid, other-paid, received allocations, corrections, unsolicited reports, and verified account events.'}
        </div>
        <div className="w-full sm:w-64">
          <AppSelectField
            label={isBn ? 'কার্যক্রমের ধরন' : 'Activity Type'}
            value={kindFilter}
            data-testid="unified-activity-type-filter"
            onChange={(e) => onChangeKindFilter(String(e.target.value))}
            options={[
              { value: 'all', label: isBn ? 'সকল কার্যক্রম' : 'All Activity' },
              { value: 'self_paid', label: isBn ? 'নিজস্ব পেমেন্ট' : 'Self-Paid' },
              { value: 'other_paid', label: isBn ? 'অন্যের পক্ষে পেমেন্ট' : 'Paid for Others' },
              { value: 'received', label: isBn ? 'প্রাপ্ত পেমেন্ট' : 'Received Payments' },
              { value: 'correction', label: isBn ? 'সংশোধন আবেদন' : 'Correction Requests' },
              { value: 'unsolicited', label: isBn ? 'অযাচিত প্রতিবেদন' : 'Unsolicited Reports' },
              { value: 'account_event', label: isBn ? 'অ্যাকাউন্ট ঘটনা' : 'Verified Account Events' },
            ]}
          />
        </div>
      </div>

      <div className="hidden md:block">
        <AppTable columns={columns} data={pagedData} keyExtractor={(i) => i.id} sortState={sortState} onSort={handleSort} pagination={isMobileViewport ? undefined : pagination} onPageChange={handlePageChange} onRowsPerPageChange={handleRowsPerPageChange} totalRows={totalRows} emptyMessage={isBn ? 'কোনো সমন্বিত কার্যক্রম পাওয়া যায়নি।' : 'No matching activity records found.'} getRowClassName={(i) => (isUnreadItem(i) ? 'bg-[#eef4fc]/70 dark:bg-blue-950/30 font-semibold' : '')} getRowProps={(i) => ({ 'data-unread': isUnreadItem(i) ? 'true' : 'false' })} />
      </div>

      <div className="md:hidden space-y-3" data-testid="unified-activity-mobile">
        {pagedData.length === 0 ? (
          <div className="p-6 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
            {isBn ? 'কোনো সমন্বিত কার্যক্রম পাওয়া যায়নি।' : 'No matching activity records found.'}
          </div>
        ) : (
          <>
            {pagedData.map((item) => (
              <div key={item.id} data-unread={isUnreadItem(item) ? 'true' : 'false'} className={`p-4 rounded-2xl border space-y-2 text-sm ${isUnreadItem(item) ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800 font-semibold' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div><span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-sm font-semibold">{getKindLabel(item.kind, isBn)}</span><div className="font-mono font-bold mt-1">{item.originalRef}</div></div>
                  {item.allocatedAmount !== null && <strong className="font-mono text-[#2c5ead] dark:text-blue-400">৳ {item.allocatedAmount.toLocaleString()}</strong>}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-300">{item.payerName} ({maskCellTin(item.payerTin)}) → {item.recipientName} ({maskCellTin(item.recipientTin)})</div>
                <div className="text-sm">{isBn ? item.headSummaryBn : item.headSummaryEn} · <time dateTime={item.createdAt} className="font-mono">{formatPaymentDateTime(item.createdAt, isBn)}</time> · {item.status}</div>
                {renderActions(item)}
              </div>
            ))}
            {showMobilePagination && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <AppTablePagination page={pagination.page + 1} pageSize={pagination.rowsPerPage} totalItems={totalRows} onPageChange={(nextPage) => handlePageChange(nextPage - 1)} onPageSizeChange={handleRowsPerPageChange} pageSizes={[5, 10, 25, 50]} alwaysShow language={isBn ? 'bn' : 'en'} dataTestId="unified-activity-mobile-pagination" />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
