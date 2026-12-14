import React from 'react';
import { useTranslation } from 'react-i18next';
import { CreditCard } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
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
  onRequestDelete?: (beneficiary: Beneficiary) => void;
}

function maskTinForRow(tin: string): string {
  const digits = tin.replace(/\D/g, '');
  if (digits.length < 6) return tin;
  return `${digits.slice(0, 3)}••••••${digits.slice(-3)}`;
}

/**
 * Exact V1 Beneficiaries register (B01-B07):
 * Selection checkbox + Beneficiary (clickable name to profile, masked TIN, tag) + Actions (Edit text, Make payment with CreditCard 16px).
 * No separate List or Phone columns, no standalone Timeline or row-delete Trash2 icons.
 */
export const BeneficiariesTable: React.FC<BeneficiariesTableProps> = ({
  beneficiaries, selectedIds, toolbarSlot, onToggleSelect, onToggleSelectAll,
  onMakePayment, onViewTimeline, onRequestEdit,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const selectedSet = new Set(selectedIds);

  const baseColumns: AppColumn<Beneficiary>[] = [
    {
      key: 'name',
      header: isBn ? 'উপকারভোগী' : 'Beneficiary',
      sortable: true,
      accessor: (b) => b.name || formatBeneficiaryDisplayTag(b, t),
      cell: (b) => {
        const finalTag = formatBeneficiaryDisplayTag(b, t);
        const displayName = formatBeneficiaryDisplayName(b, t);
        return (
          <div className="min-w-0">
            <AppButton
              actionType="secondary"
              surface="ghost"
              size="small"
              data-testid={`beneficiary-profile-link-${b.id}`}
              onClick={() => onViewTimeline(b)}
              sx={{ p: 0, minHeight: 'auto', minWidth: 0, justifyContent: 'flex-start', textAlign: 'left', color: 'var(--citizen-text)', '&:hover': { bgcolor: 'transparent', color: 'var(--taxpay-primary)', textDecoration: 'underline' } }}
            >
              {displayName}
            </AppButton>
            <div className="flex flex-wrap items-center gap-2 text-sm text-citizen-muted">
              <span className="font-mono text-citizen-primary">{maskTinForRow(b.tin)}</span>
              {finalTag && (
                <span className="inline-block px-1.5 py-0.5 rounded bg-citizen-surface-subtle text-sm text-citizen-muted">
                  {finalTag}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: isBn ? 'কার্যক্রম' : 'Actions',
      align: 'right',
      cell: (b) => {
        const displayName = formatBeneficiaryDisplayName(b, t);
        return (
          <div className="inline-flex flex-wrap items-center justify-end gap-2">
            <AppButton
              actionType="secondary"
              surface="outlined"
              size="small"
              previewRestricted
              aria-label={isBn ? `${displayName} সম্পাদনা` : `Edit ${displayName}`}
              onClick={() => onRequestEdit(b)}
            >
              {isBn ? 'সম্পাদনা' : 'Edit'}
            </AppButton>
            <AppButton
              actionType="primary"
              size="small"
              startIcon={<CreditCard size={16} aria-hidden="true" />}
              onClick={() => onMakePayment(b)}
            >
              {isBn ? 'পেমেন্ট করুন' : 'Make payment'}
            </AppButton>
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
      emptyMessage={isBn ? 'কোনো উপকারভোগী পাওয়া যায়নি।' : 'No beneficiaries found.'}
    />
  );
};
