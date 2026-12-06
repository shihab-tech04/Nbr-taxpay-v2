import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Language } from '../../types/tax';
import { AppButton } from '../buttons';
import { AppSelectField } from '../forms';

export interface AppTablePaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizes?: readonly number[];
  alwaysShow?: boolean;
  rowsPerPageLabel?: string;
  ariaLabel?: string;
  language?: Language;
  dataTestId?: string;
}

export const AppTablePagination: React.FC<AppTablePaginationProps> = ({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizes = [10, 20, 50],
  alwaysShow = true,
  rowsPerPageLabel,
  ariaLabel,
  language = 'en',
  dataTestId = 'table-pagination',
}) => {
  const bn = language === 'bn';
  if (!alwaysShow && totalItems <= pageSize) return null;

  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * safeSize + 1;
  const end = totalItems === 0 ? 0 : Math.min(totalItems, safePage * safeSize);
  const rowsLabel = rowsPerPageLabel ?? (bn ? 'প্রতি পৃষ্ঠায় সারি:' : 'Rows per page:');
  const resolvedPageSizes = pageSizes.includes(safeSize) ? pageSizes : [...pageSizes, safeSize].sort((a, b) => a - b);

  return (
    <nav
      aria-label={ariaLabel ?? (bn ? 'সারণি পৃষ্ঠা বিভাজন' : 'Table pagination')}
      data-testid={dataTestId}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-citizen-border bg-citizen-surface-subtle px-3 sm:px-4 py-3 text-sm font-normal text-citizen-muted"
    >
      <p className="tabular-nums font-normal text-citizen-muted" role="status" aria-live="polite">
        {totalItems === 0
          ? (bn ? 'মোট ০টি রেকর্ড' : 'Showing 0 of 0 records')
          : bn
            ? `মোট ${totalItems}টি রেকর্ডের মধ্যে ${start}–${end}`
            : `Showing ${start}–${end} of ${totalItems} records`}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-citizen-muted whitespace-nowrap font-normal">{rowsLabel}</span>
          <div className="w-20">
            <AppSelectField
              aria-label={rowsLabel}
              value={safeSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value) || safeSize)}
              options={resolvedPageSizes.map((size) => ({ value: size, label: String(size) }))}
              slotProps={{ select: { SelectDisplayProps: { 'aria-label': rowsLabel } } }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            aria-label={bn ? 'পূর্ববর্তী পৃষ্ঠায় যান' : 'Go to previous page'}
            startIcon={<ChevronLeft size={14} />}
            disabled={safePage <= 1}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
          >
            {bn ? 'পূর্ববর্তী' : 'Previous'}
          </AppButton>
          <span className="px-2 font-normal tabular-nums text-citizen-text">
            {bn ? `পৃষ্ঠা ${safePage} / ${totalPages}` : `Page ${safePage} of ${totalPages}`}
          </span>
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            aria-label={bn ? 'পরবর্তী পৃষ্ঠায় যান' : 'Go to next page'}
            endIcon={<ChevronRight size={14} />}
            disabled={safePage >= totalPages || totalItems === 0}
            onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          >
            {bn ? 'পরবর্তী' : 'Next'}
          </AppButton>
        </div>
      </div>
    </nav>
  );
};
