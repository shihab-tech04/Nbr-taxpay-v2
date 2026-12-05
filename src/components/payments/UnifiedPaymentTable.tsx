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
}

export const UnifiedPaymentTable: React.FC<UnifiedPaymentTableProps> = ({
  rows,
  onOpenDetails,
  initialRowsPerPage = 10,
  emptyMessage,
  tableTestId = 'history-unified-table',
  paginationTestId,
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
      emptyMessage={resolvedEmpty}
      tableTestId={tableTestId}
      paginationTestId={paginationTestId ?? `${tableTestId}-pagination`}
      getRowClassName={(r) => (r.isUnread ? 'bg-citizen-primary-light/80 dark:bg-blue-950/30 font-semibold' : '')}
      getRowProps={(r) => ({ 'data-unread': r.isUnread ? 'true' : 'false' })}
    />
  );
};
