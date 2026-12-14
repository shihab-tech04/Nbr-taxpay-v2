import React from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, Paper } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { AppSkeleton, AppStateView } from '../feedback';
import { AppTableMobileCards } from './AppTableMobileCards';
import { AppTablePagination } from './AppTablePagination';
import { AppTableToolbar } from './AppTableToolbar';
import { TABLE_TOKENS } from '../theme';
import {
  APP_TABLE_BODY_CELL_SX,
  APP_TABLE_HEAD_CELL_SX,
  APP_TABLE_SORT_LABEL_SX,
  CITIZEN_TABLE_TOKENS,
  type AppColumn,
  type TablePaginationState,
  type TableSortState,
} from './tableTypes';

export interface AppTableProps<T> {
  columns: readonly AppColumn<T>[];
  data: readonly T[];
  keyExtractor: (row: T, index: number) => string;
  sortState?: TableSortState<string> | null;
  onSort?: (columnKey: string) => void;
  pagination?: TablePaginationState;
  onPageChange?: (newPage: number) => void;
  onRowsPerPageChange?: (newRowsPerPage: number) => void;
  totalRows?: number;
  title?: React.ReactNode;
  titleHeadingLevel?: 'h2' | 'h3';
  subtitle?: React.ReactNode;
  toolbarActions?: React.ReactNode;
  toolbarFilters?: React.ReactNode;
  toolbarSlot?: React.ReactNode;
  toolbarTestId?: string;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  emptyMessage?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
  tableTestId?: string;
  paginationTestId?: string;
  mobileCardsTestId?: string;
  hideMobileCards?: boolean;
  getRowClassName?: (row: T, index: number) => string;
  getRowProps?: (row: T, index: number) => Record<string, string | boolean | undefined>;
  onRowClick?: (row: T, index: number) => void;
}

export function AppTable<T>({
  columns, data, keyExtractor, sortState, onSort, pagination, onPageChange, onRowsPerPageChange,
  totalRows, title, titleHeadingLevel, subtitle, toolbarActions, toolbarFilters, toolbarSlot, toolbarTestId,
  isLoading = false, isError = false, errorMessage, emptyMessage, onRetry, retryLabel,
  className = '', tableTestId, paginationTestId, mobileCardsTestId, hideMobileCards = false, getRowClassName, getRowProps, onRowClick,
}: AppTableProps<T>) {
  const { i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const resolvedEmpty = emptyMessage ?? (isBn ? 'কোনো তথ্য পাওয়া যায়নি।' : 'No records found.');
  const resolvedError = errorMessage ?? (isBn ? 'তথ্য লোড করতে ব্যর্থ হয়েছে।' : 'Failed to load records.');
  const resolvedRetry = retryLabel ?? (isBn ? 'আবার চেষ্টা করুন' : 'Retry');

  const effectiveTotal = totalRows ?? data.length;
  const safePage = pagination
    ? effectiveTotal > 0 && pagination.page * pagination.rowsPerPage >= effectiveTotal
      ? Math.max(0, Math.ceil(effectiveTotal / pagination.rowsPerPage) - 1)
      : pagination.page
    : 0;

  return (
    <Paper elevation={0} data-testid={tableTestId} className={`rounded-2xl ${CITIZEN_TABLE_TOKENS.container} ${className}`}>
      {toolbarSlot ?? (
        <AppTableToolbar
          title={title}
          titleHeadingLevel={titleHeadingLevel}
          subtitle={subtitle}
          actions={toolbarActions}
          filters={toolbarFilters}
          dataTestId={toolbarTestId}
        />
      )}
      <TableContainer
        tabIndex={0}
        className={`${hideMobileCards ? 'block' : 'hidden md:block'} overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-taxpay-primary`}
      >
        <Table
          size="small"
          aria-label="data table"
          className={CITIZEN_TABLE_TOKENS.tableBase}
          sx={{ borderCollapse: 'separate', borderSpacing: `${TABLE_TOKENS.cellGapPx}px` }}
        >
          <TableHead className={CITIZEN_TABLE_TOKENS.thead}>
            <TableRow>
              {columns.map((col) => {
                const isSorted = sortState?.columnKey === col.key;
                const align = col.align ?? 'left';
                return (
                  <TableCell key={String(col.key)} align={align} sx={APP_TABLE_HEAD_CELL_SX} className={CITIZEN_TABLE_TOKENS.theadCell}>
                    {col.sortable && onSort ? (
                      <TableSortLabel active={isSorted} direction={isSorted ? sortState.direction : 'asc'} onClick={() => onSort(String(col.key))} sx={APP_TABLE_SORT_LABEL_SX}>
                        {col.header}
                      </TableSortLabel>
                    ) : (
                      col.header
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ borderBottom: 'none', p: '16px' }}>
                  <span className="sr-only">{isBn ? 'তথ্য লোড হচ্ছে...' : 'Loading data...'}</span>
                  <AppSkeleton variant="table-row" count={3} />
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ borderBottom: 'none', p: '16px' }}>
                  <AppStateView variant="error" title={resolvedError} onRetry={onRetry} retryLabel={resolvedRetry} className="my-2" />
                </TableCell>
              </TableRow>
            ) : (
              data.map((row, idx) => {
                const rowProps = getRowProps?.(row, idx) ?? {};
                const isUnread = rowProps['data-unread'] === 'true' || rowProps['data-unread'] === true;
                const rowClass = getRowClassName?.(row, idx) ?? '';
                const interactiveProps = onRowClick
                  ? {
                      tabIndex: 0,
                      onClick: () => onRowClick(row, idx),
                      onKeyDown: (e: React.KeyboardEvent) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(row, idx);
                        }
                      },
                    }
                  : {};
                return (
                  <TableRow key={keyExtractor(row, idx)} {...rowProps} {...interactiveProps} className={`${CITIZEN_TABLE_TOKENS.rowHover} ${onRowClick ? 'cursor-pointer' : ''} ${rowClass}`}>
                    {columns.map((col) => {
                      const align = col.align ?? 'left';
                      const cellContent = col.cell
                        ? col.cell(row, idx)
                        : col.accessor
                          ? String(col.accessor(row) ?? '')
                          : String((row as Record<string, unknown>)[col.key as string] ?? '');
                      return (
                        <TableCell
                          key={String(col.key)}
                          align={align}
                          sx={APP_TABLE_BODY_CELL_SX}
                          className={`${CITIZEN_TABLE_TOKENS.bodyCell} ${isUnread ? '!bg-citizen-surface-selected' : ''} ${col.className ?? ''}`}
                        >
                          {cellContent}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        {!isLoading && !isError && data.length === 0 && resolvedEmpty && (
          <div className="py-12 text-center text-sm font-normal text-citizen-muted italic">{resolvedEmpty}</div>
        )}
      </TableContainer>

      {!hideMobileCards && (
        <AppTableMobileCards
          columns={columns} data={data} keyExtractor={keyExtractor} isLoading={isLoading} isError={isError}
          resolvedEmpty={resolvedEmpty} resolvedError={resolvedError} resolvedRetry={resolvedRetry} onRetry={onRetry}
          mobileCardsTestId={mobileCardsTestId} getRowClassName={getRowClassName} getRowProps={getRowProps}
        />
      )}

      {pagination && !isLoading && !isError && (
        <AppTablePagination
          page={safePage + 1}
          pageSize={pagination.rowsPerPage}
          totalItems={effectiveTotal}
          pageSizes={[5, 10, 25, 50]}
          onPageChange={(nextPage) => onPageChange?.(nextPage - 1)}
          onPageSizeChange={(nextSize) => onRowsPerPageChange?.(nextSize)}
          language={isBn ? 'bn' : 'en'}
          dataTestId={paginationTestId ?? 'table-pagination'}
        />
      )}
    </Paper>
  );
}
