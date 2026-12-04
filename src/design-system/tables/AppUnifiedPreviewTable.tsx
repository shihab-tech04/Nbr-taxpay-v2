import React from 'react';
import { CITIZEN_TABLE_TOKENS } from './tableTypes';

export interface AppUnifiedPreviewTableProps {
  ariaLabel: string;
  variant?: 'columnar' | 'kv';
  testId?: string;
  className?: string;
  tableClassName?: string;
  children: React.ReactNode;
}

export const AppUnifiedPreviewTable: React.FC<AppUnifiedPreviewTableProps> = ({
  ariaLabel,
  variant = 'columnar',
  testId,
  className = '',
  tableClassName = '',
  children,
}) => (
  <div
    data-testid={testId}
    data-unified-table="true"
    className={`overflow-x-auto border-b border-citizen-border last:border-b-0 dark:border-slate-800 ${className}`.trim()}
  >
    <table
      aria-label={ariaLabel}
      data-preview-table-variant={variant}
      className={`w-full border-collapse text-left ${CITIZEN_TABLE_TOKENS.bodyText} [&_thead]:bg-citizen-surface-subtle dark:[&_thead]:bg-slate-800/70 [&_thead_th]:border-b [&_thead_th]:border-citizen-border dark:[&_thead_th]:border-slate-800 [&_thead_th]:px-4 [&_thead_th]:py-2.5 [&_thead_th]:text-sm [&_thead_th]:font-semibold [&_thead_th]:text-citizen-muted dark:[&_thead_th]:text-slate-300 [&_tbody_tr]:border-b [&_tbody_tr]:border-citizen-border/70 last:[&_tbody_tr]:border-b-0 dark:[&_tbody_tr]:border-slate-800/70 [&_tbody_th]:px-4 [&_tbody_th]:py-2.5 [&_tbody_th]:text-sm [&_tbody_th]:font-medium [&_tbody_th]:text-citizen-muted dark:[&_tbody_th]:text-slate-300 [&_tbody_td]:px-4 [&_tbody_td]:py-2.5 [&_tbody_td]:text-sm [&_tbody_td]:align-top ${
        variant === 'kv'
          ? '[&_tbody_th]:w-[42%] sm:[&_tbody_th]:w-[38%] [&_tbody_td]:font-medium [&_tbody_td]:text-citizen-text dark:[&_tbody_td]:text-white'
          : ''
      } ${tableClassName}`.trim()}
    >
      {children}
    </table>
  </div>
);
