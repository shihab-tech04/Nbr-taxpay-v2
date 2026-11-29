import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Award, Eye } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../../../design-system/forms';
import { AppDialog } from '../../../design-system/modals';
import { AppTable, useTableState, type AppColumn } from '../../../design-system/tables';
import { isCertificateEligibleTransaction } from '../../../shared/certificateUtils';
import type { Beneficiary, BeneficiaryList, PaymentTransaction } from '../../../types/tax';
import {
  formatBeneficiaryDisplayTag,
  getBeneficiaryTimelineEntries,
  resolveBeneficiaryTagKey,
  type BeneficiaryTimelineEntry,
} from '../beneficiaryLogic';
import { BeneficiaryTimelineFilters } from './BeneficiaryTimelineFilters';
import { BeneficiaryTimelineHeader } from './BeneficiaryTimelineHeader';

interface BeneficiaryTimelineDialogProps {
  beneficiary: Beneficiary | null;
  lists?: readonly BeneficiaryList[];
  transactions: readonly PaymentTransaction[];
  ownerScope: string;
  onClose: () => void;
  onViewReceipt: (tx: PaymentTransaction, entry: BeneficiaryTimelineEntry) => void;
  onViewCertificate: (tx: PaymentTransaction) => void;
}

export const BeneficiaryTimelineDialog: React.FC<BeneficiaryTimelineDialogProps> = (props) => {
  const { t } = useTranslation();
  if (!props.beneficiary) return null;
  const tagLabel = formatBeneficiaryDisplayTag(props.beneficiary, t);
  return (
    <AppDialog
      open
      onClose={props.onClose}
      title={`${props.beneficiary.name.trim() || props.beneficiary.tin} · ${tagLabel}`}
      maxWidth="lg"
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
  beneficiary, tagLabel, lists = [], transactions, ownerScope, onViewReceipt, onViewCertificate,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [tagFilter, setTagFilter] = useState('all');
  const [headFilter, setHeadFilter] = useState('all');
  const [ayFilter, setAyFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeFilterValue>({ from: '', to: '' });

  const allEntries = useMemo(
    () => getBeneficiaryTimelineEntries(transactions, ownerScope, beneficiary, t),
    [beneficiary, ownerScope, t, transactions]
  );

  const resetFilters = () => {
    setTagFilter('all');
    setHeadFilter('all');
    setAyFilter('all');
    setDateRange({ from: '', to: '' });
  };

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

  const columns: AppColumn<BeneficiaryTimelineEntry>[] = [
    {
      key: 'date', header: isBn ? 'তারিখ ও রেফারেন্স' : 'Date & Ref', sortable: true, accessor: (e) => e.transaction.createdAt,
      cell: (e) => (
        <div>
          <div className="font-mono font-bold text-slate-900 dark:text-white">{e.transaction.transactionRef}</div>
          <div className="text-[11px] text-slate-500 font-mono">{new Date(e.transaction.createdAt).toLocaleDateString()}</div>
        </div>
      ),
    },
    { key: 'headSummary', header: isBn ? 'কর খাত' : 'Tax Head(s)', cell: (e) => <span className="text-xs">{isBn ? e.headSummaryBn : e.headSummaryEn}</span> },
    { key: 'ay', header: isBn ? 'কর বর্ষ' : 'AY', cell: (e) => <span className="font-mono text-xs">{e.assessmentYears.join(', ') || '—'}</span> },
    {
      key: 'allocatedAmount', header: isBn ? 'বরাদ্দকৃত পরিমাণ' : 'Allocated (BDT)', align: 'right', sortable: true, accessor: (e) => e.allocatedAmount,
      cell: (e) => (
        <div className="text-right">
          <span className="font-mono font-bold text-teal-700 dark:text-teal-400">৳ {e.allocatedAmount.toLocaleString()}</span>
          {e.isCombinedBatch && <div className="text-[10px] font-mono text-slate-500">{isBn ? `মোট ব্যাচ: ৳ ${e.transaction.totalAmount.toLocaleString()}` : `Batch: ৳ ${e.transaction.totalAmount.toLocaleString()}`}</div>}
        </div>
      ),
    },
    {
      key: 'status', header: t('status'),
      cell: (e) => <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${e.transaction.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'}`}>{e.transaction.status}</span>,
    },
    {
      key: 'actions', header: t('actions'), align: 'right',
      cell: (e) => (
        <div className="inline-flex gap-1.5">
          <AppButton actionType="secondary" size="small" startIcon={<Eye size={13} />} onClick={() => onViewReceipt(e.transaction, e)}>{isBn ? 'রসিদ' : 'Receipt'}</AppButton>
          {isCertificateEligibleTransaction(e.transaction) && <AppButton actionType="secondary" surface="soft" size="small" startIcon={<Award size={13} />} onClick={() => onViewCertificate(e.transaction)}>{isBn ? 'সনদ' : 'Certificate'}</AppButton>}
        </div>
      ),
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
    ? (isBn ? 'আপনার অ্যাকাউন্টে এই প্রাপকের জন্য কোনো লেনদেন পাওয়া যায়নি।' : 'No payment records found for this beneficiary under your account.')
    : (isBn ? 'সক্রিয় ফিল্টারের সাথে কোনো লেনদেন মেলেনি।' : 'No payment records match the active filters.');

  return (
    <div className="space-y-4">
      <BeneficiaryTimelineHeader
        beneficiary={beneficiary} tagLabel={tagLabel} lists={lists} totalEntries={allEntries.length}
        filteredTotalPaid={filteredTotalPaid} allTotalPaid={allTotalPaid} hasActiveFilters={hasActiveFilters}
        latestCompletedEntry={latestCompleted} onViewReceipt={(entry) => onViewReceipt(entry.transaction, entry)} onViewCertificate={onViewCertificate}
      />

      <BeneficiaryTimelineFilters
        tagFilter={tagFilter} headFilter={headFilter} ayFilter={ayFilter} dateRange={dateRange}
        tagOptions={tagOptions} headOptions={[...headOptionsMap.values()]} ayOptions={ayOptions} hasActiveFilters={hasActiveFilters}
        onChangeTag={setTagFilter} onChangeHead={setHeadFilter} onChangeAy={setAyFilter} onChangeDateRange={setDateRange} onResetFilters={resetFilters}
      />

      <AppTable
        columns={columns} data={pagedData} keyExtractor={(e) => e.transaction.id} sortState={sortState} onSort={handleSort}
        pagination={pagination} onPageChange={handlePageChange} onRowsPerPageChange={handleRowsPerPageChange} totalRows={totalRows} emptyMessage={emptyMessage}
      />
    </div>
  );
};
