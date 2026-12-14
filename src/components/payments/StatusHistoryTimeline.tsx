import React from 'react';
import { formatIsoToDhakaYmd, formatYmdDisplay } from '../../design-system/dates/dateUtils';
import type { PaymentStatusHistoryEntry } from '../../shared/paymentStatusLifecycle';
import type { Language } from '../../types/tax';
import { PaymentStatusBadge } from './PaymentStatusBadge';

export interface StatusHistoryTimelineProps {
  entries: readonly PaymentStatusHistoryEntry[];
  language: Language;
  testId?: string;
}

export const StatusHistoryTimeline: React.FC<StatusHistoryTimelineProps> = ({
  entries,
  language,
  testId = 'status-history-timeline',
}) => {
  if (!entries.length) return null;
  const bn = language === 'bn';

  return (
    <section
      data-testid={testId}
      aria-label={bn ? 'অবস্থার ইতিহাস' : 'Status history'}
      className="space-y-2.5 rounded-xl border border-citizen-border bg-citizen-surface-subtle p-3.5"
    >
      <p className="text-sm font-semibold text-citizen-text m-0">
        {bn ? 'অবস্থার ধারাবাহিকতা' : 'Status timeline'}
      </p>
      <ol className="space-y-2.5 list-none m-0 p-0">
        {entries.map((entry) => {
          const formattedDate = entry.occurredAt
            ? formatYmdDisplay(formatIsoToDhakaYmd(entry.occurredAt), language) || entry.occurredAt
            : null;
          return (
            <li
              key={entry.id}
              className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-citizen-border bg-citizen-surface px-3 py-2.5 text-sm"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-medium text-citizen-text m-0">{entry.title}</p>
                {entry.reference && (
                  <p className="text-sm font-mono text-citizen-muted m-0">{entry.reference}</p>
                )}
                {formattedDate && (
                  <p className="text-sm text-citizen-muted m-0">{formattedDate}</p>
                )}
                {entry.note && (
                  <p className="text-sm text-citizen-muted break-words m-0">{entry.note}</p>
                )}
              </div>
              <PaymentStatusBadge status={entry.status} language={language} />
            </li>
          );
        })}
      </ol>
    </section>
  );
};
