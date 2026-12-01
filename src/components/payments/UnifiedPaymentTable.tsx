import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AppTable, useTableState } from '../../design-system/tables';
import { buildUnifiedPaymentColumns } from './unifiedPaymentColumns';
import { UnifiedPaymentMobileCard } from './UnifiedPaymentMobileCard';
import type { UnifiedPaymentRow } from './unifiedPaymentTableLogic';

interface UnifiedPaymentTableProps {
  rows: readonly UnifiedPaymentRow[];
  onOpenDetails: (row: UnifiedPaymentRow) => void;
  initialRowsPerPage?: number;
  emptyMessage?: string;
  mobileTestId?: string;
}

export const UnifiedPaymentTable: React.FC<UnifiedPaymentTableProps> = ({
  rows,
  onOpenDetails,
  initialRowsPerPage = 10,
  emptyMessage,
  mobileTestId = 'history-mobile-cards',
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
    <>
      <div className="hidden md:block">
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
          getRowClassName={(r) => (r.isUnread ? 'bg-teal-50/60 dark:bg-teal-950/30 font-semibold' : '')}
          getRowProps={(r) => ({ 'data-unread': r.isUnread ? 'true' : 'false' })}
        />
      </div>

      <div className="md:hidden space-y-3" data-testid={mobileTestId}>
        {pagedData.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            {resolvedEmpty}
          </div>
        ) : (
          pagedData.map((r) => <UnifiedPaymentMobileCard key={r.id} row={r} onOpenDetails={onOpenDetails} />)
        )}
      </div>
    </>
  );
};
