import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, History } from 'lucide-react';
import { AppCardButton } from '../../../design-system/buttons';
import type { TaxHeadItem } from '../../../types/tax';
import { formatSourceHeadSection } from '../../../shared/v11SourceHeads';
import { resolveFrequentTooltipHeadId, type FrequentTaxHeadItem } from '../allTaxLogic';

interface AllTaxFrequentShortcutsProps {
  heads: readonly FrequentTaxHeadItem[];
  onSelect: (head: TaxHeadItem) => void;
}

function formatLastUsedDate(value: string | undefined, isBn: boolean): string {
  if (!value) return '';
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return '';
  return new Intl.DateTimeFormat(isBn ? 'bn-BD' : 'en-GB', {
    dateStyle: 'medium',
    timeZone: 'Asia/Dhaka',
  }).format(new Date(parsed));
}

export const AllTaxFrequentShortcuts: React.FC<AllTaxFrequentShortcutsProps> = ({ heads, onSelect }) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [lastSource, setLastSource] = useState<'hover' | 'focus'>('hover');

  if (heads.length === 0) return null;

  const visibleHeads = heads.slice(0, 5);
  const tooltipHeadId = resolveFrequentTooltipHeadId(focusedId, hoveredId, lastSource);
  const activeTooltipHead = visibleHeads.find((h) => h.id === tooltipHeadId) ?? null;

  return (
    <div data-testid="frequent-tax-heads" className="relative space-y-2 pb-1">
      <div className="flex items-center gap-1.5 text-sm font-semibold text-citizen-primary-dark">
        <History size={16} aria-hidden="true" className="shrink-0 text-citizen-primary" />
        <span>{isBn ? 'বেশি ব্যবহৃত করের খাত' : 'Frequently used tax payment heads'}</span>
      </div>
      <div
        role="group"
        aria-label={isBn ? 'বেশি ব্যবহৃত করের খাত' : 'Frequently used tax payment heads'}
        className="flex flex-nowrap items-stretch gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain pb-1"
      >
        {visibleHeads.map((head) => {
          const label = isBn ? head.nameBn : head.nameEn;
          const lastUsed = formatLastUsedDate(head.lastUsedAt, isBn);
          const tooltipId = tooltipHeadId === head.id ? `frequent-head-tooltip-${head.id}` : undefined;
          return (
            <AppCardButton
              key={head.id}
              data-testid={`frequent-head-btn-${head.id}`}
              aria-describedby={tooltipId}
              onClick={() => onSelect(head)}
              onMouseEnter={() => { setHoveredId(head.id); setLastSource('hover'); }}
              onMouseLeave={() => setHoveredId((prev) => (prev === head.id ? null : prev))}
              onFocus={() => { setFocusedId(head.id); setLastSource('focus'); }}
              onBlur={() => setFocusedId((prev) => (prev === head.id ? null : prev))}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && tooltipHeadId !== null) {
                  e.preventDefault();
                  e.stopPropagation();
                  setHoveredId(null);
                  setFocusedId(null);
                }
              }}
              className="shrink-0 inline-flex items-center justify-between gap-2 min-h-[44px] max-w-[260px] px-3 py-1.5 rounded-lg border border-citizen-border bg-citizen-surface hover:bg-citizen-primary-light text-left text-sm font-semibold text-citizen-primary transition-colors"
              sx={{
                minHeight: 44,
                px: 1.5,
                py: 0.75,
                borderRadius: '8px',
                border: '1px solid var(--citizen-border)',
                bgcolor: 'var(--citizen-surface)',
                alignItems: 'center',
                gap: 1,
                flexShrink: 0,
                '&:hover': {
                  borderColor: 'var(--citizen-primary)',
                  bgcolor: 'var(--citizen-primary-light)',
                },
              }}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate">
                  <span className="font-mono text-citizen-muted mr-1">{formatSourceHeadSection(head.code)}</span>
                  {label}
                </span>
                {lastUsed && (
                  <span className="block truncate text-sm font-normal text-citizen-muted">
                    {isBn ? `সর্বশেষ: ${lastUsed}` : `Last: ${lastUsed}`}
                  </span>
                )}
              </span>
              <ChevronRight size={15} className="shrink-0" aria-hidden="true" />
            </AppCardButton>
          );
        })}
      </div>
      {activeTooltipHead && (
        <div
          id={`frequent-head-tooltip-${activeTooltipHead.id}`}
          role="tooltip"
          className="pointer-events-none absolute left-0 top-full z-20 mt-1 max-w-full rounded-lg border border-citizen-border bg-taxpay-dark dark:bg-slate-800 px-3 py-1.5 text-sm text-white shadow-md"
        >
          {formatSourceHeadSection(activeTooltipHead.code)} · {isBn ? activeTooltipHead.nameBn : activeTooltipHead.nameEn}
        </div>
      )}
    </div>
  );
};
