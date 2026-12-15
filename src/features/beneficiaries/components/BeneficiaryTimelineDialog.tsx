import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { formatIsoToDhakaYmd, formatYmdDisplay } from '../../../design-system/dates';
import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../../../design-system/forms';
import { AppDialog } from '../../../design-system/modals';
import { AppTable, useTableState, type AppColumn } from '../../../design-system/tables';
import { PaymentTimeline } from '../../../components/payments/PaymentTimeline';
import type { Beneficiary, BeneficiaryList, PaymentTransaction } from '../../../types/tax';
import {
  formatBeneficiaryDisplayTag,
  getBeneficiaryTimelineEntries,
  resolveBeneficiaryTagKey,
  type BeneficiaryTimelineEntry,
} from '../beneficiaryLogic';
import { buildBeneficiaryTimelineGroups } from '../beneficiaryTimelineGroups';
import { BeneficiaryTimelineFilters } from './BeneficiaryTimelineFilters';
import { BeneficiaryTimelineHeader } from './BeneficiaryTimelineHeader';

interface BeneficiaryTimelineDialogProps {
  beneficiary: Beneficiary | null;
  lists?: readonly BeneficiaryList[];
  transactions: readonly PaymentTransaction[];
  ownerScope: string;
  disablePortal?: boolean;
  onClose: () => void;
  onViewReceipt: (tx: PaymentTransaction, entry: BeneficiaryTimelineEntry) => void;
}

export const BeneficiaryTimelineDialog: React.FC<BeneficiaryTimelineDialogProps> = (props) => {
  const { t } = useTranslation();
  if (!props.beneficiary) return null;
  const tagLabel = formatBeneficiaryDisplayTag(props.beneficiary, t);
  return (
    <AppDialog
      open
      onClose={props.onClose}
      disablePortal={props.disablePortal}
      title={`${props.beneficiary.name.trim() || props.beneficiary.tin} · ${tagLabel}`}
      maxWidth="lg"
      headerVariant="v1"
      responsiveBottomSheet
      id="beneficiary-timeline-dialog"
    >
      <BeneficiaryTimelineContent key={props.beneficiary.id} {...props} beneficiary={props.beneficiary} tagLabel={tagLabel} />
    </AppDialog>
  );
};

interface ContentProps extends Omit<BeneficiaryTimelineDialogProps, 'beneficiary' | 'onClose'> {
  beneficiary: Beneficiary;
  tagLabel: string;
}

const BeneficiaryTimelineContent: React.FC<ContentProps> = ({
  beneficiary, tagLabel, lists = [], transactions, ownerScope, onViewReceipt,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');
  const [tagFilter, setTagFilter] = useState('all');
  const [headFilter, setHeadFilter] = useState('all');
  const [ayFilter, setAyFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeFilterValue>({ from: '', to: '' });

  const allEntries = useMemo(
    () => getBeneficiaryTimelineEntries(transactions, ownerScope, beneficiary, t),
    [beneficiary, ownerScope, t, transactions]
  );

  const resetFilters = () => { setTagFilter('all'); setHeadFilter('all'); setAyFilter('all'); setDateRange({ from: '', to: '' }); };
  const hasActiveFilters = tagFilter !== 'all' || headFilter !== 'all' || ayFilter !== 'all' || Boolean(dateRange.from || dateRange.to);

  const filtered = useMemo(() => allEntries.filter((entry) => {
    if (tagFilter !== 'all' && entry.tagKey !== tagFilter) return false;
    if (headFilter !== 'all' && !entry.headCodes.includes(headFilter)) return false;
    if (ayFilter !== 'all' && !entry.assessmentYears.includes(ayFilter)) return false;
    return isDateWithinInclusiveRange(entry.transaction.createdAt, dateRange);
  }), [allEntries, ayFilter, dateRange, headFilter, tagFilter]);

  const allTotalPaid = allEntries.filter((e) => e.transaction.status === 'Completed').reduce((sum, e) => sum + e.allocatedAmount, 0);
  const filteredTotalPaid = filtered.filter((e) => e.transaction.status === 'Completed').reduce((sum, e) => sum + e.allocatedAmount, 0);
  const latestCompleted = allEntries.find((e) => e.transaction.status === 'Completed') ?? null;

  const timelineGroups = useMemo(
    () => buildBeneficiaryTimelineGroups(filtered, isBn, onViewReceipt),
    [filtered, isBn, onViewReceipt]
  );

  const columns: AppColumn<BeneficiaryTimelineEntry>[] = [
    {
      key: 'date', header: isBn ? 'করবর্ষ / তারিখ ও রেফারেন্স' : 'AY / Date & Ref', sortable: true, accessor: (e) => e.transaction.createdAt,
      cell: (e) => {
        const ymd = formatIsoToDhakaYmd(e.transaction.createdAt);
        return (
          <div>
            <div className="font-mono font-semibold text-citizen-text">{e.assessmentYears.join(', ') || '—'}</div>
            <div className="text-sm text-citizen-muted font-mono">{ymd ? formatYmdDisplay(ymd, isBn ? 'bn' : 'en') : e.transaction.createdAt}</div>
            <div className="text-sm font-mono text-citizen-muted truncate max-w-[220px]" title={e.transaction.transactionRef}>{e.transaction.transactionRef}</div>
          </div>
        );
      },
    },
    { key: 'headSummary', header: isBn ? 'কর খাত' : 'Tax Head(s)', cell: (e) => <span className="text-base font-normal text-citizen-text">{isBn ? e.headSummaryBn : e.headSummaryEn}</span> },
    {
      key: 'allocatedAmount', header: isBn ? 'বরাদ্দকৃত পরিমাণ' : 'Allocated (BDT)', align: 'right', sortable: true, accessor: (e) => e.allocatedAmount,
      cell: (e) => (
        <div className="text-right">
          <span className="font-mono font-normal tabular-nums text-citizen-text">৳ {e.allocatedAmount.toLocaleString()}</span>
          {e.isCombinedBatch && <div className="text-sm font-mono text-citizen-muted">{isBn ? `মোট ব্যাচ: ৳ ${e.transaction.totalAmount.toLocaleString()}` : `Batch: ৳ ${e.transaction.totalAmount.toLocaleString()}`}</div>}
        </div>
      ),
    },
    {
      key: 'status', header: t('status'),
      cell: (e) => <span className={`text-sm font-normal px-2 py-0.5 rounded border border-citizen-border ${e.transaction.status === 'Completed' ? 'bg-citizen-status-success-bg text-citizen-status-success' : 'bg-citizen-status-warning-bg text-citizen-status-warning'}`}>{e.transaction.status}</span>,
    },
    {
      key: 'actions', header: t('actions'), align: 'right',
      cell: (e) => <AppButton actionType="secondary" size="small" startIcon={<Eye size={13} />} onClick={() => onViewReceipt(e.transaction, e)}>{isBn ? 'বিস্তারিত' : 'Details'}</AppButton>,
    },
  ];

  const { sortState, handleSort, pagedData, pagination, handlePageChange, handleRowsPerPageChange, totalRows } = useTableState(filtered, {
    columns, initialSort: { columnKey: 'date', direction: 'desc' }, initialRowsPerPage: 5,
  });

  const tagMap = new Map<string, string>([[resolveBeneficiaryTagKey(beneficiary), tagLabel]]);
  allEntries.forEach((e) => tagMap.set(e.tagKey, e.tagLabel));
  const tagOptions = [...tagMap.entries()].map(([value, label]) => ({ value, label }));
  const headOptionsMap = new Map(allEntries.flatMap((e) => e.heads).map((h) => [h.code, h]));
  const ayOptions = [...new Set(allEntries.flatMap((e) => e.assessmentYears))];

  const emptyMessage = allEntries.length === 0
    ? (isBn ? 'এই উপকারভোগীর জন্য এখনো কোনো পেমেন্টের ইতিহাস নেই।' : 'No payment history yet for this beneficiary.')
    : (isBn ? 'সক্রিয় ফিল্টারের সাথে কোনো লেনদেন মেলেনি।' : 'No payment records match the active filters.');

  const filtersNode = (
    <BeneficiaryTimelineFilters
      tagFilter={tagFilter} headFilter={headFilter} ayFilter={ayFilter} dateRange={dateRange}
      tagOptions={tagOptions} headOptions={[...headOptionsMap.values()]} ayOptions={ayOptions} hasActiveFilters={hasActiveFilters}
      onChangeTag={setTagFilter} onChangeHead={setHeadFilter} onChangeAy={setAyFilter} onChangeDateRange={setDateRange} onResetFilters={resetFilters}
    />
  );

  return (
    <div className="space-y-4">
      <BeneficiaryTimelineHeader
        beneficiary={beneficiary} tagLabel={tagLabel} lists={lists} totalEntries={allEntries.length}
        filteredTotalPaid={filteredTotalPaid} allTotalPaid={allTotalPaid} hasActiveFilters={hasActiveFilters}
        latestCompletedEntry={latestCompleted} onViewReceipt={(entry) => onViewReceipt(entry.transaction, entry)}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-citizen-text m-0">{isBn ? 'পেমেন্ট সময়রেখা' : 'Payment Timeline'}</h3>
        <div className="inline-flex gap-1.5" role="group" aria-label={isBn ? 'প্রদর্শনের ধরন' : 'Display mode'}>
          {viewMode === 'timeline' ? (
            <AppButton actionType="primary" size="small" onClick={() => setViewMode('timeline')}>
              {isBn ? 'সময়রেখা' : 'Timeline'}
            </AppButton>
          ) : (
            <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => setViewMode('timeline')}>
              {isBn ? 'সময়রেখা' : 'Timeline'}
            </AppButton>
          )}
          {viewMode === 'table' ? (
            <AppButton actionType="primary" size="small" onClick={() => setViewMode('table')}>
              {isBn ? 'সারণি' : 'Table'}
            </AppButton>
          ) : (
            <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => setViewMode('table')}>
              {isBn ? 'সারণি' : 'Table'}
            </AppButton>
          )}
        </div>
      </div>

      {viewMode === 'timeline' ? (
        <div className="space-y-4 rounded-xl border border-citizen-border bg-citizen-surface p-4">
          {filtersNode}
          {timelineGroups.length === 0 ? (
            <p data-testid="beneficiary-profile-empty" className="py-6 text-center text-sm text-citizen-muted m-0">{emptyMessage}</p>
          ) : (
            <PaymentTimeline groups={timelineGroups} listTestId="beneficiary-chronological-timeline" ariaLabel={isBn ? 'উপকারভোগীর পেমেন্ট সময়রেখা' : 'Beneficiary payment timeline'} />
          )}
        </div>
      ) : (
        <AppTable
          title={isBn ? 'পেমেন্ট সময়রেখা' : 'Payment Timeline'}
          titleHeadingLevel="h3"
          toolbarFilters={filtersNode}
          columns={columns} data={pagedData} keyExtractor={(e) => e.transaction.id} sortState={sortState} onSort={handleSort}
          pagination={pagination} onPageChange={handlePageChange} onRowsPerPageChange={handleRowsPerPageChange} totalRows={totalRows} emptyMessage={emptyMessage}
        />
      )}
    </div>
  );
};
