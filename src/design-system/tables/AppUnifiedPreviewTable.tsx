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
    className={`overflow-x-auto border-b border-citizen-border last:border-b-0 ${className}`.trim()}
  >
    <table
      aria-label={ariaLabel}
      data-preview-table-variant={variant}
      className={`w-full border-separate border-spacing-[2px] text-left ${CITIZEN_TABLE_TOKENS.bodyText} [&_thead_th]:bg-citizen-surface-subtle [&_thead_th]:rounded [&_thead_th]:p-1 [&_thead_th]:text-sm [&_thead_th]:font-normal [&_thead_th]:text-citizen-muted [&_tbody_th]:bg-citizen-surface [&_tbody_th]:rounded [&_tbody_th]:p-1 [&_tbody_th]:text-sm [&_tbody_th]:font-normal [&_tbody_th]:text-citizen-muted [&_tbody_td]:bg-citizen-surface [&_tbody_td]:rounded [&_tbody_td]:p-1 [&_tbody_td]:text-base [&_tbody_td]:font-normal [&_tbody_td]:text-citizen-text [&_tbody_td]:align-top ${
        variant === 'kv'
          ? '[&_tbody_th]:w-[42%] sm:[&_tbody_th]:w-[38%]'
          : ''
      } ${tableClassName}`.trim()}
    >
      {children}
    </table>
  </div>
);
