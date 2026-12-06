import React from 'react';
import { CITIZEN_TABLE_TOKENS } from './tableTypes';

export interface AppLedgerTableShellProps {
  isEmpty: boolean;
  emptyMessage: string;
  tableTestId: string;
  tableAriaLabel: string;
  tableClassName?: string;
  scrollNote?: string;
  scrollRegionAriaLabel?: string;
  containerRoundedClassName?: string;
  mobileCardsTestId?: string;
  toolbar?: React.ReactNode;
  pagination?: React.ReactNode;
  desktopHead: React.ReactNode;
  desktopBody: React.ReactNode;
  mobileCards: React.ReactNode;
}

const LEDGER_UNIFIED_CELL_CLASSES =
  'border-separate border-spacing-[2px] text-left [&_thead_th]:text-sm [&_thead_th]:font-normal [&_thead_th]:text-citizen-muted [&_thead_th]:bg-citizen-surface-subtle [&_thead_th]:rounded [&_thead_th]:p-1 [&_tbody_th]:bg-citizen-surface [&_tbody_th]:text-sm [&_tbody_th]:font-normal [&_tbody_th]:text-citizen-muted [&_tbody_th]:rounded [&_tbody_th]:p-1 [&_tbody_td]:bg-citizen-surface [&_tbody_td]:text-base [&_tbody_td]:font-normal [&_tbody_td]:text-citizen-text [&_tbody_td]:rounded [&_tbody_td]:p-1 [&_tbody_tr:hover_td]:bg-citizen-surface-hover';

export const AppLedgerTableShell: React.FC<AppLedgerTableShellProps> = ({
  isEmpty,
  emptyMessage,
  tableTestId,
  tableAriaLabel,
  tableClassName = 'hidden w-full md:table',
  scrollNote,
  scrollRegionAriaLabel,
  containerRoundedClassName = 'rounded-2xl',
  mobileCardsTestId,
  toolbar,
  pagination,
  desktopHead,
  desktopBody,
  mobileCards,
}) => (
  <div className={`taxpay-ledger-records ${containerRoundedClassName} ${CITIZEN_TABLE_TOKENS.container}`}>
    {toolbar}
    {isEmpty ? (
      <p role="status" className={`taxpay-table-state p-6 ${CITIZEN_TABLE_TOKENS.mutedText}`}>
        {emptyMessage}
      </p>
    ) : (
      <>
        {scrollNote ? (
          <p
            className={`taxpay-register-scroll-note hidden md:block lg:hidden px-4 py-2 ${CITIZEN_TABLE_TOKENS.mutedText} ${CITIZEN_TABLE_TOKENS.subtleBar}`}
            role="note"
          >
            {scrollNote}
          </p>
        ) : null}
        <div
          role={scrollRegionAriaLabel ? 'region' : undefined}
          aria-label={scrollRegionAriaLabel}
          tabIndex={scrollRegionAriaLabel ? 0 : undefined}
          className="overflow-x-auto focus:outline-none"
        >
          <table data-testid={tableTestId} aria-label={tableAriaLabel} className={`${LEDGER_UNIFIED_CELL_CLASSES} ${tableClassName}`}>
            {desktopHead}
            <tbody>{desktopBody}</tbody>
          </table>
        </div>

        <ul
          data-testid={mobileCardsTestId}
          className="taxpay-mobile-table-cards grid gap-2.5 p-3 md:hidden"
          aria-label={tableAriaLabel}
        >
          {mobileCards}
        </ul>
      </>
    )}
    {pagination}
  </div>
);
