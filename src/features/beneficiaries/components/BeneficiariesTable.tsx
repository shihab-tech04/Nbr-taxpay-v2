import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, History, Pencil, Trash2 } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../design-system/buttons';
import { AppCheckbox } from '../../../design-system/selection';
import { AppTable, useTableState, type AppColumn } from '../../../design-system/tables';
import type { Beneficiary, BeneficiaryList } from '../../../types/tax';
import { formatBeneficiaryDisplayName, formatBeneficiaryDisplayTag } from '../beneficiaryLogic';

interface BeneficiariesTableProps {
  beneficiaries: readonly Beneficiary[];
  lists: readonly BeneficiaryList[];
  selectedIds: readonly string[];
  toolbarSlot?: React.ReactNode;
  onToggleSelect: (id: string, checked: boolean) => void;
  onToggleSelectAll: (ids: string[], checked: boolean) => void;
  onMakePayment: (beneficiary: Beneficiary) => void;
  onViewTimeline: (beneficiary: Beneficiary) => void;
  onRequestEdit: (beneficiary: Beneficiary) => void;
  onRequestDelete: (beneficiary: Beneficiary) => void;
}

export const BeneficiariesTable: React.FC<BeneficiariesTableProps> = ({
  beneficiaries, lists, selectedIds, toolbarSlot, onToggleSelect, onToggleSelectAll,
  onMakePayment, onViewTimeline, onRequestEdit, onRequestDelete,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const listNameById = new Map(lists.map((l) => [l.id, l.name]));
  const selectedSet = new Set(selectedIds);

  const baseColumns: AppColumn<Beneficiary>[] = [
    {
      key: 'name',
      header: isBn ? 'নাম ও টিআইএন' : 'Name & TIN',
      sortable: true,
      accessor: (b) => b.name || formatBeneficiaryDisplayTag(b, t),
      cell: (b) => {
        const finalTag = formatBeneficiaryDisplayTag(b, t);
        const title = b.name.trim() ? `${b.name.trim()} · ${finalTag}` : finalTag;
        return (
          <div>
            <div className="font-normal text-citizen-text">{title}</div>
            <div className="text-sm text-citizen-primary font-mono">{b.tin}</div>
          </div>
        );
      },
    },
    {
      key: 'listId',
      header: isBn ? 'তালিকা' : 'List',
      sortable: true,
      accessor: (b) => (b.listId ? listNameById.get(b.listId) ?? '' : ''),
      cell: (b) => (
        <span className="inline-block px-2 py-0.5 rounded bg-citizen-surface-subtle text-sm font-normal text-citizen-text">
          {(b.listId && listNameById.get(b.listId)) || (isBn ? 'অনির্ধারিত' : 'Unassigned')}
        </span>
      ),
    },
    {
      key: 'phone',
      header: t('phone'),
      sortable: true,
      accessor: (b) => b.phone ?? '',
      cell: (b) => <span className="font-mono break-all">{b.phone?.trim() || '—'}</span>,
    },
    {
      key: 'actions',
      header: t('actions'),
      align: 'right',
      cell: (b) => {
        const displayName = formatBeneficiaryDisplayName(b, t);
        return (
          <div className="inline-flex flex-wrap items-center justify-end gap-1">
            <AppButton actionType="primary" size="small" endIcon={<ArrowRight size={13} />} onClick={() => onMakePayment(b)}>
              {isBn ? 'কর দিন' : 'Make Payment'}
            </AppButton>
            <AppIconButton size="small" aria-label={`Timeline ${displayName}`} title={isBn ? 'পেমেন্ট সময়রেখা' : 'Payment Timeline'} onClick={() => onViewTimeline(b)}>
              <History size={15} />
            </AppIconButton>
            <AppIconButton size="small" previewRestricted aria-label={`Edit ${displayName}`} title={t('edit')} onClick={() => onRequestEdit(b)}>
              <Pencil size={15} />
            </AppIconButton>
            <AppIconButton intent="destructive" size="small" previewRestricted aria-label={isBn ? `${displayName} মুছুন` : `Delete ${displayName}`} title={t('delete')} onClick={() => onRequestDelete(b)}>
              <Trash2 size={15} />
            </AppIconButton>
          </div>
        );
      },
    },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } =
    useTableState(beneficiaries, { columns: baseColumns, initialSort: { columnKey: 'name', direction: 'asc' }, initialRowsPerPage: 5 });

  const pagedIds = pagedData.map((b) => b.id);
  const allVisibleSelected = pagedIds.length > 0 && pagedIds.every((id) => selectedSet.has(id));
  const someVisibleSelected = !allVisibleSelected && pagedIds.some((id) => selectedSet.has(id));

  const columns: AppColumn<Beneficiary>[] = [
    {
      key: 'select',
      header: (
        <AppCheckbox
          label={<span className="sr-only">{t('selectAllVisible')}</span>}
          checked={allVisibleSelected}
          indeterminate={someVisibleSelected}
          previewRestricted
          className="[&_.MuiFormControlLabel-root]:!mr-0"
          onChange={(e) => onToggleSelectAll(pagedIds, e.target.checked)}
        />
      ),
      cell: (b) => (
        <AppCheckbox
          label={<span className="sr-only">{`Select ${formatBeneficiaryDisplayName(b, t)}`}</span>}
          checked={selectedSet.has(b.id)}
          previewRestricted
          className="[&_.MuiFormControlLabel-root]:!mr-0"
          onChange={(e) => onToggleSelect(b.id, e.target.checked)}
        />
      ),
    },
    ...baseColumns,
  ];

  return (
    <AppTable
      columns={columns}
      data={pagedData}
      keyExtractor={(b) => b.id}
      sortState={sortState}
      onSort={handleSort}
      pagination={pagination}
      onPageChange={handlePageChange}
      onRowsPerPageChange={handleRowsPerPageChange}
      totalRows={totalRows}
      toolbarSlot={toolbarSlot}
      tableTestId="beneficiaries-unified-table"
      paginationTestId="beneficiaries-unified-table-pagination"
      emptyMessage={isBn ? 'কোনো বেনিফিশিয়ারি পাওয়া যায়নি।' : 'No beneficiaries found.'}
    />
  );
};
