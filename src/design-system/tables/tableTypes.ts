export type TableSortDirection = 'asc' | 'desc';

export interface TableSortState<T = string> {
  columnKey: T;
  direction: TableSortDirection;
}

export interface TablePaginationState {
  page: number;
  rowsPerPage: number;
}

export interface AppColumn<T, K extends keyof T | string = string> {
  key: K;
  header: string | React.ReactNode;
  accessor?: (row: T) => unknown;
  cell?: (row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export const CITIZEN_TABLE_TOKENS = {
  container: 'border border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 overflow-hidden',
  subtleBar: 'bg-citizen-surface-subtle dark:bg-slate-800/70 border-b border-citizen-border dark:border-slate-800',
  thead: 'bg-citizen-surface-subtle dark:bg-slate-800/70',
  theadCell: 'font-semibold text-citizen-muted dark:text-slate-300 text-sm',
  bodyDivider: 'divide-y divide-citizen-border dark:divide-slate-800',
  rowHover: 'hover:bg-citizen-surface-subtle/70 dark:hover:bg-slate-800/40 transition-colors',
  bodyText: 'text-sm text-citizen-text dark:text-slate-100',
  mutedText: 'text-sm text-citizen-muted dark:text-slate-300',
} as const;

