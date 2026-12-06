import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, History } from 'lucide-react';
import { AppCardButton, AppIconButton } from '../../../design-system/buttons';
import type { TaxHeadItem } from '../../../types/tax';
import { formatSourceHeadSection } from '../../../shared/v11SourceHeads';
import { resolveFrequentTooltipHeadId, type FrequentTaxHeadItem } from '../allTaxLogic';
import {
  formatFrequentLastUsedDate,
  measureTrackScrollState,
  resolveFrequentShortcutArrowIndex,
  truncateGraphemes,
  type TrackScrollState,
} from '../frequentShortcutUtils';

interface AllTaxFrequentShortcutsProps {
  heads: readonly FrequentTaxHeadItem[];
  onSelect: (head: TaxHeadItem) => void;
}

const INITIAL_SCROLL: TrackScrollState = { hasOverflow: false, canScrollLeft: false, canScrollRight: false };

export const AllTaxFrequentShortcuts: React.FC<AllTaxFrequentShortcutsProps> = ({ heads, onSelect }) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const groupUid = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const [lastSource, setLastSource] = useState<'hover' | 'focus'>('hover');
  const [scrollState, setScrollState] = useState<TrackScrollState>(INITIAL_SCROLL);

  const visibleHeads = heads.slice(0, 5);
  const syncScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const next = measureTrackScrollState({
      scrollLeft: el.scrollLeft,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    });
    setScrollState((prev) =>
      prev.hasOverflow === next.hasOverflow &&
      prev.canScrollLeft === next.canScrollLeft &&
      prev.canScrollRight === next.canScrollRight
        ? prev
        : next
    );
  }, []);

  useLayoutEffect(() => { syncScrollState(); }, [syncScrollState, visibleHeads.length, isBn]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof window === 'undefined') return;
    window.addEventListener('resize', syncScrollState);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(syncScrollState) : null;
    ro?.observe(el);
    return () => {
      window.removeEventListener('resize', syncScrollState);
      ro?.disconnect();
    };
  }, [syncScrollState, visibleHeads.length]);

  if (visibleHeads.length === 0) return null;

  const tooltipHeadId = resolveFrequentTooltipHeadId(focusedId, hoveredId, lastSource, dismissedId);
  const activeTooltipHead = visibleHeads.find((h) => h.id === tooltipHeadId) ?? null;
  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy?.({ left: direction * 248, behavior: 'smooth' });
  };

  return (
    <div data-testid="frequent-tax-heads" className="relative space-y-2 pb-1">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm text-citizen-primary-dark">
          <History size={16} aria-hidden="true" className="shrink-0 text-citizen-primary" />
          <span>{isBn ? 'বেশি ব্যবহৃত করের খাত' : 'Frequently used tax payment heads'}</span>
        </div>
        {scrollState.hasOverflow && (
          <div className="flex items-center gap-1 shrink-0">
            <AppIconButton
              size="small"
              data-testid="frequent-heads-prev"
              disabled={!scrollState.canScrollLeft}
              aria-label={isBn ? 'পূর্ববর্তী বেশি ব্যবহৃত খাত' : 'Previous frequent tax heads'}
              onClick={() => scrollByStep(-1)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </AppIconButton>
            <AppIconButton
              size="small"
              data-testid="frequent-heads-next"
              disabled={!scrollState.canScrollRight}
              aria-label={isBn ? 'পরবর্তী বেশি ব্যবহৃত খাত' : 'Next frequent tax heads'}
              onClick={() => scrollByStep(1)}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </AppIconButton>
          </div>
        )}
      </div>
      <div
        ref={trackRef}
        role="group"
        aria-label={isBn ? 'বেশি ব্যবহৃত করের খাত' : 'Frequently used tax payment heads'}
        onScroll={syncScrollState}
        className="flex flex-nowrap items-stretch gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {visibleHeads.map((head, index) => {
          const fullLabel = isBn ? head.nameBn : head.nameEn;
          const displayLabel = truncateGraphemes(fullLabel, 22);
          const sectionCode = formatSourceHeadSection(head.code);
          const lastUsed = formatFrequentLastUsedDate(head.lastUsedAt, isBn);
          const lastUsedId = lastUsed ? `${groupUid}-last-${head.id}` : undefined;
          const tooltipId = tooltipHeadId === head.id ? `frequent-head-tooltip-${head.id}` : undefined;
          const describedBy = [lastUsedId, tooltipId].filter(Boolean).join(' ') || undefined;

          return (
            <AppCardButton
              key={head.id}
              ref={(node) => { buttonRefs.current[index] = node; }}
              data-testid={`frequent-head-btn-${head.id}`}
              aria-label={`${sectionCode} — ${fullLabel}`}
              aria-describedby={describedBy}
              onClick={() => onSelect(head)}
              onMouseEnter={() => { setDismissedId((prev) => (prev === head.id ? prev : null)); setHoveredId(head.id); setLastSource('hover'); }}
              onMouseLeave={() => { setHoveredId((prev) => (prev === head.id ? null : prev)); setDismissedId((prev) => (prev === head.id ? null : prev)); }}
              onFocus={() => { setDismissedId((prev) => (prev === head.id ? prev : null)); setFocusedId(head.id); setLastSource('focus'); }}
              onBlur={() => { setFocusedId((prev) => (prev === head.id ? null : prev)); setDismissedId((prev) => (prev === head.id ? null : prev)); }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && tooltipHeadId !== null) {
                  e.preventDefault();
                  e.stopPropagation();
                  setDismissedId(tooltipHeadId);
                  setHoveredId(null);
                  return;
                }
                const nextIndex = resolveFrequentShortcutArrowIndex(index, visibleHeads.length, e.key);
                if (nextIndex !== null) {
                  e.preventDefault();
                  const nextBtn = buttonRefs.current[nextIndex];
                  nextBtn?.focus();
                  nextBtn?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
                }
              }}
              className="w-[240px] max-w-full shrink-0 inline-flex items-center justify-between gap-2 min-h-[44px] px-3 py-1.5 rounded-lg border border-citizen-border bg-citizen-surface hover:bg-citizen-primary-light text-left text-sm font-normal text-citizen-text transition-colors"
              sx={{
                width: 'min(240px, 100%)',
                flex: '0 0 auto',
                minHeight: 44,
                px: 1.5,
                py: 0.75,
                borderRadius: '8px',
                border: '1px solid var(--citizen-border)',
                bgcolor: 'var(--citizen-surface)',
                alignItems: 'center',
                gap: 1,
                '&:hover': {
                  borderColor: 'var(--citizen-primary)',
                  bgcolor: 'var(--citizen-primary-light)',
                },
              }}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-normal text-citizen-text" title={displayLabel.truncated ? fullLabel : undefined}>
                  <span className="tabular-nums text-citizen-muted mr-1">{sectionCode}</span>
                  {displayLabel.text}
                </span>
                {lastUsed && (
                  <span id={lastUsedId} className="block truncate text-sm font-normal text-citizen-muted">
                    {isBn ? `শেষ ${lastUsed}` : `Last ${lastUsed}`}
                  </span>
                )}
              </span>
              <ChevronRight size={15} className="shrink-0 text-citizen-muted" aria-hidden="true" />
            </AppCardButton>
          );
        })}
      </div>
      {activeTooltipHead && (
        <div
          id={`frequent-head-tooltip-${activeTooltipHead.id}`}
          role="tooltip"
          className="pointer-events-none absolute left-0 top-full z-20 mt-1 max-w-full rounded-lg border border-citizen-border bg-citizen-surface px-3 py-1.5 text-sm font-normal text-citizen-text shadow-md"
        >
          {formatSourceHeadSection(activeTooltipHead.code)} · {isBn ? activeTooltipHead.nameBn : activeTooltipHead.nameEn}
        </div>
      )}
    </div>
  );
};
