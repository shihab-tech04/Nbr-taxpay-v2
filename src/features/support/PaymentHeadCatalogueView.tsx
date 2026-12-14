import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ArrowLeft, Download } from 'lucide-react';
import { downloadCsvFile, escapeCsvCell } from '../../components/payments/paymentFilterLogic';
import { AppButton } from '../../design-system/buttons';
import { AppSearchField, AppSelectField } from '../../design-system/forms';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { AppTable, useTableState, type AppColumn } from '../../design-system/tables';
import { TAX_HEADS } from '../../shared/mockData';
import type { TaxHeadItem } from '../../types/tax';

const CATEGORY_OPTIONS = [
  { value: 'all', en: 'All groups', bn: 'সব শ্রেণি' },
  { value: 'tax_with_return', en: 'Tax with return', bn: 'রিটার্নসহ কর' },
  { value: 'advance_tax', en: 'Advance tax', bn: 'অগ্রিম কর' },
  { value: 'assessed_demand', en: 'Assessed demand', bn: 'দাবিকৃত কর' },
  { value: 'source_tax', en: 'Withholding / Source tax', bn: 'উৎসে কর' },
  { value: 'penalty', en: 'Penalty', bn: 'জরিমানা' },
  { value: 'appellate_tribunal', en: 'Appellate tribunal', bn: 'আপীলাত ট্রাইব্যুনাল' },
  { value: 'other_tax', en: 'Other tax', bn: 'অন্যান্য কর' },
  { value: 'travel_tax', en: 'Travel tax', bn: 'ভ্রমণ কর' },
  { value: 'gift_tax', en: 'Gift tax', bn: 'দানকর' },
] as const;

export const PaymentHeadCatalogueView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const tr = (en: string, bn: string) => (isBn ? bn : en);

  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TAX_HEADS.filter((head) => {
      if (group !== 'all' && head.category !== group) return false;
      if (!q) return true;
      return (
        head.code.toLowerCase().includes(q) ||
        head.nameEn.toLowerCase().includes(q) ||
        head.nameBn.toLowerCase().includes(q) ||
        head.id.toLowerCase().includes(q)
      );
    });
  }, [group, search]);

  const handleDownloadCsv = () => {
    const headers = ['ID', tr('Original source group', 'মূল খাতের ধরন'), tr('Payment head', 'পেমেন্ট খাত'), 'Bangla', tr('Source code', 'খাত কোড')];
    const rows = filtered.map((h) => [h.id, h.category, h.nameEn, h.nameBn, h.code].map(escapeCsvCell).join(','));
    downloadCsvFile('Sohojkor_source_payment_heads.csv', [headers.map(escapeCsvCell).join(','), ...rows].join('\n'));
  };

  const columns: AppColumn<TaxHeadItem>[] = [
    {
      key: 'name',
      header: tr('Payment head', 'পেমেন্ট খাত'),
      sortable: true,
      accessor: (h) => (isBn ? h.nameBn : h.nameEn),
      cell: (h) => (
        <div>
          <div className="font-medium text-citizen-text">{isBn ? h.nameBn : h.nameEn}</div>
          <div className="text-sm text-citizen-muted">{isBn ? h.nameEn : h.nameBn}</div>
        </div>
      ),
    },
    {
      key: 'code',
      header: tr('Source code', 'খাত কোড'),
      sortable: true,
      accessor: (h) => h.code,
      cell: (h) => <span className="font-mono text-sm text-citizen-text">{h.code}</span>,
    },
    {
      key: 'category',
      header: tr('Original source group', 'মূল খাতের ধরন'),
      sortable: true,
      accessor: (h) => h.category,
      cell: (h) => <span className="text-sm text-citizen-muted capitalize">{h.category.replace(/_/g, ' ')}</span>,
    },
    {
      key: 'status',
      header: tr('Review status', 'যাচাই অবস্থা'),
      cell: () => (
        <span className="text-sm text-citizen-muted">
          {tr('Reference catalogue entry', 'রেফারেন্স তালিকাভুক্ত')}
        </span>
      ),
    },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } =
    useTableState(filtered, { columns, initialSort: { columnKey: 'code', direction: 'asc' }, initialRowsPerPage: 20 });

  return (
    <AppPageContainer data-testid="payment-head-catalogue-view">
      <AppPageHeader
        title={tr('Payment head catalogue', 'পেমেন্ট খাতের তালিকা')}
        subtitle={tr(
          'Search payment heads, reference codes and categories preserved from the public tax reference.',
          'পাবলিক কর রেফারেন্স থেকে সংরক্ষিত পেমেন্ট খাত, কোড ও শ্রেণি অনুসন্ধান করুন।',
        )}
        actions={
          <AppButton to="/" actionType="secondary" surface="outlined" size="small" startIcon={<ArrowLeft size={16} />}>
            {tr('Back to public portal', 'পাবলিক পোর্টালে ফিরুন')}
          </AppButton>
        }
      />

      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3 text-sm text-amber-950">
        <AlertTriangle size={18} className="shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
        <p>
          {tr(
            'Reference snapshot for citizen guidance. Section references here are catalogue labels, not legally verified Treasury economic account codes.',
            'নাগরিক সহায়তার জন্য রেফারেন্স তালিকা। এখানকার কোডসমূহ রেফারেন্স লেবেল, আইনিভাবে যাচাইকৃত ট্রেজারি অর্থনৈতিক কোড নয়।',
          )}
        </p>
      </div>

      <div className="rounded-xl border border-citizen-border bg-citizen-surface p-4 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_240px] gap-4 items-end">
        <AppSearchField
          publicCapability="public_help_question"
          label={tr('Search source heads', 'পেমেন্ট খাত খুঁজুন')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          placeholder={tr('ID, name or section (e.g. 16A, Surcharge)', 'কোড বা খাতের নাম লিখুন (যেমন: 16A, সারচার্জ)')}
          clearAriaLabel={tr('Clear search', 'অনুসন্ধান মুছুন')}
        />
        <AppSelectField
          publicCapability="public_help_question"
          label={tr('Original source group', 'মূল খাতের ধরন')}
          value={group}
          onChange={(e) => setGroup(e.target.value)}
          options={CATEGORY_OPTIONS.map((o) => ({ value: o.value, label: tr(o.en, o.bn) }))}
        />
      </div>

      <AppTable
        title={tr('Source payment heads', 'পেমেন্ট খাতসমূহ')}
        subtitle={tr(`${filtered.length} records`, `${filtered.length}টি রেকর্ড`)}
        toolbarActions={
          <AppButton actionType="secondary" surface="outlined" size="small" disabled={filtered.length === 0} startIcon={<Download size={15} />} onClick={handleDownloadCsv}>
            {tr('Download source heads CSV', 'কর খাতের তালিকা CSV ডাউনলোড')}
          </AppButton>
        }
        columns={columns}
        data={pagedData}
        keyExtractor={(h) => h.id}
        sortState={sortState}
        onSort={handleSort}
        pagination={pagination}
        onPageChange={handlePageChange}
        onRowsPerPageChange={handleRowsPerPageChange}
        totalRows={totalRows}
        emptyMessage={tr('No source records match this search.', 'এই অনুসন্ধানে কোনো পেমেন্ট খাত পাওয়া যায়নি।')}
      />
    </AppPageContainer>
  );
};
