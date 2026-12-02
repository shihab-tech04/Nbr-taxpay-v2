import React from 'react';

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
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <p role="status" className="taxpay-table-state p-6 text-sm text-slate-500 dark:text-slate-400">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`taxpay-ledger-records ${containerRoundedClassName} border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden`}
    >
      {scrollNote ? (
        <p
          className="taxpay-register-scroll-note hidden md:block px-4 py-2 text-sm text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40"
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
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">{desktopBody}</tbody>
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
