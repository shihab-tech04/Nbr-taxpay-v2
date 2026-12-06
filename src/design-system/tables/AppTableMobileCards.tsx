import React from 'react';
import { AppSkeleton, AppStateView } from '../feedback';
import type { AppColumn } from './tableTypes';

interface AppTableMobileCardsProps<T> {
  columns: readonly AppColumn<T>[];
  data: readonly T[];
  keyExtractor: (row: T, index: number) => string;
  isLoading: boolean;
  isError: boolean;
  resolvedEmpty: string;
  resolvedError: string;
  resolvedRetry: string;
  onRetry?: () => void;
  mobileCardsTestId?: string;
  getRowClassName?: (row: T, index: number) => string;
  getRowProps?: (row: T, index: number) => Record<string, string | boolean | undefined>;
}

export function AppTableMobileCards<T>({
  columns, data, keyExtractor, isLoading, isError, resolvedEmpty, resolvedError, resolvedRetry, onRetry,
  mobileCardsTestId, getRowClassName, getRowProps,
}: AppTableMobileCardsProps<T>) {
  if (isLoading) {
    return (
      <div className="p-3 md:hidden">
        <AppSkeleton variant="table-row" count={3} />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="p-3 md:hidden">
        <AppStateView variant="error" title={resolvedError} onRetry={onRetry} retryLabel={resolvedRetry} className="my-2" />
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="py-10 px-4 text-center text-sm font-normal text-citizen-muted italic md:hidden">
        {resolvedEmpty}
      </div>
    );
  }

  return (
    <ul data-testid={mobileCardsTestId} className="grid gap-2.5 p-3 md:hidden">
      {data.map((row, idx) => {
        const rowProps = getRowProps?.(row, idx) ?? {};
        const isUnread = rowProps['data-unread'] === 'true' || rowProps['data-unread'] === true;
        const fieldCols = columns.filter((col) => col.key !== 'actions');
        const actionCols = columns.filter((col) => col.key === 'actions');

        const renderCell = (col: AppColumn<T>) => (
          col.cell
            ? col.cell(row, idx)
            : col.accessor
              ? String(col.accessor(row) ?? '')
              : String((row as Record<string, unknown>)[col.key as string] ?? '')
        );

        return (
          <li
            key={keyExtractor(row, idx)}
            {...rowProps}
            className={`rounded-xl border border-citizen-border p-3 space-y-2.5 text-base font-normal text-citizen-text ${isUnread ? 'bg-citizen-surface-selected border-l-4 border-l-citizen-primary' : 'bg-citizen-surface'} ${getRowClassName?.(row, idx) ?? ''}`}
          >
            <dl className="grid grid-cols-1 gap-2">
              {fieldCols.map((col) => (
                <div key={String(col.key)} className="flex flex-col gap-0.5 border-b border-citizen-border/60 pb-1.5 last:border-b-0 last:pb-0">
                  <dt className="text-sm font-normal text-citizen-muted">{col.header}</dt>
                  <dd className="text-base font-normal text-citizen-text m-0">{renderCell(col)}</dd>
                </div>
              ))}
            </dl>
            {actionCols.length > 0 && (
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-citizen-border">
                {actionCols.map((col) => (
                  <React.Fragment key={String(col.key)}>{renderCell(col)}</React.Fragment>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
