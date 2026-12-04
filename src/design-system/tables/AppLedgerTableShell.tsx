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
  desktopHead: React.ReactNode;
  desktopBody: React.ReactNode;
  mobileCards: React.ReactNode;
}

export const AppLedgerTableShell: React.FC<AppLedgerTableShellProps> = ({
  isEmpty,
  emptyMessage,
  tableTestId,
  tableAriaLabel,
  tableClassName = 'hidden w-full text-left text-sm md:table',
  scrollNote,
  scrollRegionAriaLabel,
  containerRoundedClassName = 'rounded-2xl',
  mobileCardsTestId,
  desktopHead,
  desktopBody,
  mobileCards,
}) => {
  if (isEmpty) {
    return (
      <div className={`rounded-2xl ${CITIZEN_TABLE_TOKENS.container}`}>
        <p role="status" className={`taxpay-table-state p-6 ${CITIZEN_TABLE_TOKENS.mutedText}`}>
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`taxpay-ledger-records ${containerRoundedClassName} ${CITIZEN_TABLE_TOKENS.container}`}
    >
      {scrollNote ? (
        <p
          className={`taxpay-register-scroll-note hidden md:block px-4 py-2 ${CITIZEN_TABLE_TOKENS.mutedText} ${CITIZEN_TABLE_TOKENS.subtleBar}`}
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
        <table data-testid={tableTestId} aria-label={tableAriaLabel} className={tableClassName}>
          {desktopHead}
          <tbody className={CITIZEN_TABLE_TOKENS.bodyDivider}>{desktopBody}</tbody>
        </table>
      </div>

      <ul
        data-testid={mobileCardsTestId}
        className="taxpay-mobile-table-cards grid gap-2.5 p-3 md:hidden"
        aria-label={tableAriaLabel}
      >
        {mobileCards}
      </ul>
    </div>
  );
};
