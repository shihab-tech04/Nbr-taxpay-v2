import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Eye } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSelectField } from '../../design-system/forms';
import { AppTable, useTableState, type AppColumn } from '../../design-system/tables';
import { formatPaymentDateTime } from '../../components/payments/unifiedPaymentTableLogic';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import type { PaymentTransaction, UnifiedActivityItem, UnifiedActivityKind } from '../../types/tax';

interface UnifiedActivitySectionProps {
  items: readonly UnifiedActivityItem[];
  kindFilter: string;
  onChangeKindFilter: (next: string) => void;
  onViewReceipt: (tx: PaymentTransaction, recipientMode?: boolean) => void;
  unreadReceivedRefs?: ReadonlySet<string>;
  toolbarSlot?: React.ReactNode;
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

export const ActivityKindFilterField: React.FC<{
  value: string;
  onChange: (next: string) => void;
  isBn: boolean;
}> = ({ value, onChange, isBn }) => (
  <div className="w-full sm:w-44 xl:w-52">
    <AppSelectField
      label={isBn ? 'কার্যক্রমের ধরন' : 'Activity Type'}
      value={value}
      data-testid="unified-activity-type-filter"
      onChange={(e) => onChange(String(e.target.value))}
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
);

export const UnifiedActivitySection: React.FC<UnifiedActivitySectionProps> = ({
  items, kindFilter, onChangeKindFilter, onViewReceipt, unreadReceivedRefs, toolbarSlot,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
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
      cell: (i) => <span className="inline-block px-2 py-0.5 rounded bg-citizen-surface-subtle text-sm font-normal text-citizen-text leading-snug">{getKindLabel(i.kind, isBn)}</span>,
    },
    {
      key: 'originalRef', header: isBn ? 'রেফারেন্স' : 'Reference', sortable: true, accessor: (i) => i.originalRef,
      cell: (i) => (
        <div>
          <div className="font-mono font-normal text-citizen-text break-all flex items-center gap-1.5">
            {isUnreadItem(i) && <span className="inline-block w-2 h-2 rounded-full bg-citizen-primary shrink-0" aria-hidden="true" />}
            <span>{i.originalRef}</span>
          </div>
          {i.secondaryRef && <div className="text-sm font-mono text-citizen-muted break-all">{i.secondaryRef}</div>}
        </div>
      ),
    },
    {
      key: 'payerName', header: isBn ? 'যার মাধ্যমে পরিশোধ করা হয়েছে' : 'Facilitated by',
      cell: (i) => (
        <div className="text-base font-normal break-words">
          <div><span className="text-citizen-text font-normal">{i.payerName}</span> <span className="text-sm font-mono text-citizen-muted break-all">({maskCellTin(i.payerTin)})</span></div>
          <div className="text-sm text-citizen-muted">→ {i.recipientName} <span className="font-mono break-all">({maskCellTin(i.recipientTin)})</span></div>
        </div>
      ),
    },
    {
      key: 'head', header: isBn ? 'করের ধরন ও বর্ষ' : 'Tax Type & AY',
      cell: (i) => <div className="text-base font-normal"><div className="text-citizen-text">{isBn ? i.headSummaryBn : i.headSummaryEn}</div>{i.assessmentYear !== '—' && <div className="text-sm font-mono text-citizen-muted">AY {i.assessmentYear}</div>}</div>,
    },
    {
      key: 'allocatedAmount', header: isBn ? 'আপনার বরাদ্দ' : 'Your Allocation', align: 'right', sortable: true, accessor: (i) => i.allocatedAmount ?? -1,
      cell: (i) => i.allocatedAmount !== null ? <span className="font-mono font-normal tabular-nums text-citizen-text">৳ {i.allocatedAmount.toLocaleString()}</span> : <span className="text-sm text-citizen-muted">—</span>,
    },
    {
      key: 'createdAt', header: isBn ? 'তারিখ ও সময়' : 'Date & Time', sortable: true, accessor: (i) => i.createdAt,
      cell: (i) => <div className="text-sm"><time dateTime={i.createdAt} className="font-mono whitespace-normal text-citizen-muted">{formatPaymentDateTime(i.createdAt, isBn)}</time><div><span className="text-sm font-normal text-citizen-primary">{i.status}</span></div></div>,
    },
    { key: 'actions', header: t('actions'), align: 'right', cell: renderActions },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } = useTableState([...items], {
    columns, initialSort: { columnKey: 'createdAt', direction: 'desc' }, initialRowsPerPage: 10,
  });

  return (
    <div data-testid="unified-activity-section">
      <AppTable
        columns={columns}
        data={pagedData}
        keyExtractor={(i) => i.id}
        sortState={sortState}
        onSort={handleSort}
        pagination={pagination}
        onPageChange={handlePageChange}
        onRowsPerPageChange={handleRowsPerPageChange}
        totalRows={totalRows}
        hideMobileCards
        title={t('unifiedActivityTab')}
        subtitle={
          isBn
            ? 'কালানুক্রমিক নিজস্ব পেমেন্ট, অন্যের পক্ষে পেমেন্ট, প্রাপ্ত অংশ, সংশোধন, প্রতিবেদন ও অ্যাকাউন্ট ঘটনা।'
            : 'Chronological self-paid, other-paid, received allocations, corrections, unsolicited reports, and verified account events.'
        }
        toolbarActions={<ActivityKindFilterField value={kindFilter} onChange={onChangeKindFilter} isBn={isBn} />}
        toolbarSlot={toolbarSlot}
        tableTestId="unified-activity-table"
        paginationTestId="unified-activity-table-pagination"
        emptyMessage={isBn ? 'কোনো সমন্বিত কার্যক্রম পাওয়া যায়নি।' : 'No matching activity records found.'}
        getRowClassName={(i) => (isUnreadItem(i) ? 'bg-citizen-surface-selected' : '')}
        getRowProps={(i) => ({ 'data-unread': isUnreadItem(i) ? 'true' : 'false' })}
      />
    </div>
  );
};
