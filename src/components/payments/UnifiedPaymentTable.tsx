import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AppTable, useTableState } from '../../design-system/tables';
import { buildUnifiedPaymentColumns } from './unifiedPaymentColumns';
import type { UnifiedPaymentRow } from './unifiedPaymentTableLogic';

interface UnifiedPaymentTableProps {
  rows: readonly UnifiedPaymentRow[];
  onOpenDetails: (row: UnifiedPaymentRow) => void;
  initialRowsPerPage?: number;
  emptyMessage?: string;
  tableTestId?: string;
  paginationTestId?: string;
  title?: React.ReactNode;
  titleHeadingLevel?: 'h2' | 'h3';
  subtitle?: React.ReactNode;
  toolbarActions?: React.ReactNode;
  toolbarFilters?: React.ReactNode;
  toolbarSlot?: React.ReactNode;
  hideMobileCards?: boolean;
}

export const UnifiedPaymentTable: React.FC<UnifiedPaymentTableProps> = ({
  rows,
  onOpenDetails,
  initialRowsPerPage = 10,
  emptyMessage,
  tableTestId = 'history-unified-table',
  paginationTestId,
  title,
  titleHeadingLevel,
  subtitle,
  toolbarActions,
  toolbarFilters,
  toolbarSlot,
  hideMobileCards = true,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  const columns = useMemo(
    () => buildUnifiedPaymentColumns({ isBn, t, onOpenDetails }),
    [isBn, onOpenDetails, t]
  );

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } =
    useTableState([...rows], {
      columns,
      initialSort: { columnKey: 'createdAt', direction: 'desc' },
      initialRowsPerPage,
    });

  const resolvedEmpty = emptyMessage ?? (isBn ? 'কোনো পেমেন্ট রেকর্ড পাওয়া যায়নি।' : 'No payment records found.');

  return (
    <AppTable
      columns={columns}
      data={pagedData}
      keyExtractor={(r) => r.id}
      sortState={sortState}
      onSort={handleSort}
      pagination={pagination}
      onPageChange={handlePageChange}
      onRowsPerPageChange={handleRowsPerPageChange}
      totalRows={totalRows}
      title={title}
      titleHeadingLevel={titleHeadingLevel}
      subtitle={subtitle}
      toolbarActions={toolbarActions}
      toolbarFilters={toolbarFilters}
      toolbarSlot={toolbarSlot}
      hideMobileCards={hideMobileCards}
      emptyMessage={resolvedEmpty}
      tableTestId={tableTestId}
      paginationTestId={paginationTestId ?? `${tableTestId}-pagination`}
      getRowClassName={(r) => (r.isUnread ? 'bg-citizen-surface-selected' : '')}
      getRowProps={(r) => ({ 'data-unread': r.isUnread ? 'true' : 'false' })}
      onRowClick={onOpenDetails}
    />
  );
};
