import { TABLE_TOKENS } from '../theme';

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
  container: 'border border-citizen-border bg-citizen-surface overflow-hidden',
  subtleBar: 'bg-citizen-surface-subtle border-b border-citizen-border',
  thead: 'bg-citizen-surface-subtle',
  theadCell: 'text-sm font-normal text-citizen-muted bg-citizen-surface-subtle rounded p-1 align-middle',
  tableBase: 'w-full border-separate border-spacing-[2px] text-left',
  bodyDivider: '',
  rowHover: 'group transition-colors',
  bodyCell: 'text-base font-normal text-citizen-text bg-citizen-surface group-hover:bg-citizen-surface-hover rounded p-1 align-middle leading-[1.45] transition-colors',
  bodyText: 'text-base font-normal text-citizen-text',
  mutedText: 'text-sm font-normal text-citizen-muted',
} as const;

export const APP_TABLE_HEAD_CELL_SX = {
  padding: `${TABLE_TOKENS.cellPaddingPx}px`,
  height: `${TABLE_TOKENS.headerHeightPx}px`,
  minHeight: `${TABLE_TOKENS.headerHeightPx}px`,
  verticalAlign: 'middle',
  borderBottom: 'none',
  borderRadius: `${TABLE_TOKENS.cellRadiusPx}px`,
  fontSize: TABLE_TOKENS.headerFontSize,
  fontWeight: TABLE_TOKENS.headerFontWeight,
  lineHeight: 1.3,
  overflowWrap: 'break-word',
  wordBreak: 'normal',
  color: 'var(--citizen-muted)',
  backgroundColor: 'var(--citizen-surface-subtle)',
} as const;

export const APP_TABLE_SORT_LABEL_SX = {
  fontWeight: 400,
  color: 'inherit',
  whiteSpace: 'normal',
  lineHeight: 1.25,
  '& .MuiTableSortLabel-icon': { fontSize: '12px', ml: 0, mr: 0, flexShrink: 0 },
  '&:hover': { color: 'var(--citizen-text)' },
  '&.Mui-active': { fontWeight: 400, color: 'var(--citizen-text)' },
} as const;

export const APP_TABLE_BODY_CELL_SX = {
  padding: `${TABLE_TOKENS.cellPaddingPx}px`,
  height: `${TABLE_TOKENS.rowHeightPx}px`,
  minHeight: `${TABLE_TOKENS.rowHeightPx}px`,
  verticalAlign: 'middle',
  borderBottom: 'none',
  borderRadius: `${TABLE_TOKENS.cellRadiusPx}px`,
  fontSize: TABLE_TOKENS.bodyFontSize,
  fontWeight: TABLE_TOKENS.bodyFontWeight,
  lineHeight: TABLE_TOKENS.bodyLineHeight,
  overflowWrap: 'anywhere',
  color: 'var(--citizen-text)',
} as const;
