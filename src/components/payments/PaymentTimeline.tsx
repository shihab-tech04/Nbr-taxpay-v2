import React from 'react';
import { CalendarDays } from 'lucide-react';
import { AppCardButton } from '../../design-system/buttons';

export type PaymentTimelineTone = 'positive' | 'pending' | 'attention';

export interface PaymentTimelineEntry {
  key: string;
  title: string;
  assessmentYear?: string;
  dateLabel: string;
  dateTime?: string;
  reference?: string;
  amount: string;
  statusLabel?: string;
  statusTone?: PaymentTimelineTone;
  onClick?: () => void;
  ariaLabel?: string;
}

export interface PaymentTimelineGroup {
  key: string;
  title: string;
  summary?: string;
  entries: readonly PaymentTimelineEntry[];
}

export interface PaymentTimelineProps {
  groups: readonly PaymentTimelineGroup[];
  listTestId?: string;
  ariaLabel?: string;
}

const TONE_CLASS: Record<PaymentTimelineTone, string> = {
  positive: 'bg-citizen-status-success-bg text-citizen-status-success border-citizen-border',
  pending: 'bg-citizen-status-warning-bg text-citizen-status-warning border-citizen-border',
  attention: 'bg-citizen-status-error-bg text-citizen-status-error border-citizen-border',
};

/**
 * Reusable chronological payment timeline matching V1 Main (4d6bd5d5) with
 * grouped year headers, vertical rail indicators, and full-card interactive items.
 */
export const PaymentTimeline: React.FC<PaymentTimelineProps> = ({
  groups,
  listTestId,
  ariaLabel,
}) => {
  if (groups.length === 0) return null;

  return (
    <div className="space-y-6" aria-label={ariaLabel}>
      {groups.map((group) => (
        <section key={group.key} className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-citizen-border pb-2.5">
            <h4 className="text-[15px] font-bold text-citizen-text m-0">{group.title}</h4>
            {group.summary && (
              <span className="text-sm font-medium tabular-nums text-citizen-muted">
                {group.summary}
              </span>
            )}
          </div>

          <ol
            className="relative ms-2.5 space-y-3 border-s-2 border-citizen-border ps-6 list-none m-0"
            data-testid={listTestId}
          >
            {group.entries.map((entry) => {
              const cardContent = (
                <div className="flex w-full flex-col gap-2 text-left">
                  <div className="flex items-start justify-between gap-4">
                    <span className="min-w-0 text-[15px] font-semibold leading-snug text-citizen-text transition-colors duration-200 group-hover:text-citizen-primary">
                      {entry.title}
                    </span>
                    <span className="shrink-0 text-base font-bold tabular-nums font-mono text-citizen-text">
                      {entry.amount}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                    {entry.assessmentYear && (
                      <span className="font-semibold text-citizen-text font-mono">
                        {entry.assessmentYear}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 text-citizen-muted">
                      <CalendarDays size={14} aria-hidden="true" className="shrink-0" />
                      {entry.dateTime ? (
                        <time dateTime={entry.dateTime}>{entry.dateLabel}</time>
                      ) : (
                        <span>{entry.dateLabel}</span>
                      )}
                    </span>
                    {entry.statusLabel && (
                      <span className={`inline-flex rounded border px-2 py-0.5 text-sm font-normal ${TONE_CLASS[entry.statusTone ?? 'positive']}`}>
                        {entry.statusLabel}
                      </span>
                    )}
                  </div>

                  {entry.reference && (
                    <p
                      className="block max-w-full truncate font-mono text-sm text-citizen-muted m-0"
                      title={entry.reference}
                    >
                      {entry.reference}
                    </p>
                  )}
                </div>
              );

              return (
                <li key={entry.key} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -start-[31px] top-5 h-2.5 w-2.5 rounded-full bg-citizen-primary ring-4 ring-[var(--citizen-surface)]"
                  />
                  {entry.onClick ? (
                    <AppCardButton
                      onClick={entry.onClick}
                      aria-label={entry.ariaLabel ?? `${entry.title} — ${entry.amount}`}
                      className="group block w-full rounded-xl border border-citizen-border bg-citizen-surface px-5 py-4 text-left transition-all duration-200 hover:border-citizen-primary hover:bg-citizen-surface-hover"
                      sx={{ width: '100%', display: 'block', p: '16px 20px', textAlign: 'left', borderRadius: '12px' }}
                    >
                      {cardContent}
                    </AppCardButton>
                  ) : (
                    <div className="rounded-xl border border-citizen-border bg-citizen-surface px-5 py-4">
                      {cardContent}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
};
