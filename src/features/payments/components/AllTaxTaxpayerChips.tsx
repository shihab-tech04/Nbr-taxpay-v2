import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AppCardButton, AppIconButton } from '../../../design-system/buttons';
import { maskTinForDisplay } from '../../../design-system/forms';
import type { AllTaxHeadRow, HeadRowError, SelectedTaxpayerEntry } from '../allTaxRowLogic';

interface AllTaxTaxpayerChipsProps {
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  activeTin: string;
  headRows: readonly AllTaxHeadRow[];
  rowErrors: Record<string, HeadRowError>;
  onSelectTin: (tin: string) => void;
}

export const AllTaxTaxpayerChips: React.FC<AllTaxTaxpayerChipsProps> = ({
  selectedTaxpayers,
  activeTin,
  headRows,
  rowErrors,
  onSelectTin,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const stripRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const sync = () => {
      setEdges({
        left: el.scrollLeft > 4,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      });
    };
    sync();
    el.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      el.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [selectedTaxpayers.length]);

  const scrollChips = (dir: -1 | 1) => {
    stripRef.current?.scrollBy({ left: dir * 220, behavior: 'smooth' });
  };

  if (selectedTaxpayers.length === 0) return null;

  return (
    <div className="relative flex items-center gap-1.5 border-b border-citizen-border pb-3.5">
      {edges.left && (
        <AppIconButton
          size="small"
          onClick={() => scrollChips(-1)}
          aria-label={isBn ? 'আগের করদাতারা' : 'Previous taxpayers'}
          className="w-9 h-9 shrink-0 rounded-lg border border-citizen-border bg-citizen-surface text-citizen-primary"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </AppIconButton>
      )}
      <div
        ref={stripRef}
        role="group"
        aria-label={isBn ? 'করদাতা নির্বাচন চিপস' : 'Selected taxpayers'}
        className="flex flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain py-0.5 flex-1 min-w-0"
      >
        {selectedTaxpayers.map((tp) => {
          const active = tp.tin === activeTin;
          const tpRows = headRows.filter((r) => r.taxpayerTin === tp.tin);
          const issues = tpRows.filter((r) => Boolean(rowErrors[r.rowId])).length;
          const noHeads = tpRows.length === 0;
          const masked = maskTinForDisplay(tp.tin);
          return (
            <AppCardButton
              key={tp.tin}
              selected={active}
              data-testid={`taxpayer-tab-${tp.tin}`}
              aria-pressed={active}
              title={`${tp.name} · ${masked}`}
              onClick={() => onSelectTin(tp.tin)}
              className={`shrink-0 inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-[9px] border text-sm font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-taxpay-primary border-taxpay-primary text-white'
                  : 'bg-citizen-surface border-citizen-border text-citizen-text hover:bg-citizen-surface-subtle'
              }`}
              sx={{
                minHeight: 44,
                px: 1.75,
                py: 1,
                borderRadius: '9px',
                gap: 1,
                alignItems: 'center',
                flexShrink: 0,
                bgcolor: active ? 'var(--color-taxpay-primary)' : 'var(--citizen-surface)',
                color: active ? 'common.white' : 'var(--citizen-text)',
                border: active ? '1px solid var(--color-taxpay-primary)' : '1px solid var(--citizen-border)',
                '&:hover': {
                  bgcolor: active ? 'var(--color-taxpay-primary-hover)' : 'var(--citizen-surface-subtle)',
                  borderColor: active ? 'var(--color-taxpay-primary-hover)' : 'var(--citizen-primary)',
                },
              }}
            >
              <span>{tp.name}</span>
              <span className={`font-mono text-sm ${active ? 'text-white/80' : 'text-citizen-muted'}`}>
                ({masked})
              </span>
              {tpRows.length > 0 && (
                <span
                  aria-hidden="true"
                  className={`px-1.5 py-0.5 rounded-full text-sm font-mono font-semibold leading-none ${
                    active ? 'bg-white/20 text-white' : 'bg-citizen-primary-light text-citizen-primary'
                  }`}
                >
                  {tpRows.length}
                </span>
              )}
              {(issues > 0 || (noHeads && selectedTaxpayers.length > 1)) && (
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-full text-sm font-semibold inline-grid place-items-center leading-none ${
                    active ? 'bg-white text-citizen-status-warning' : 'bg-citizen-status-warning-bg text-citizen-status-warning border border-citizen-border'
                  }`}
                >
                  !
                </span>
              )}
            </AppCardButton>
          );
        })}
      </div>
      {edges.right && (
        <AppIconButton
          size="small"
          onClick={() => scrollChips(1)}
          aria-label={isBn ? 'পরবর্তী করদাতারা' : 'Next taxpayers'}
          className="w-9 h-9 shrink-0 rounded-lg border border-citizen-border bg-citizen-surface text-citizen-primary"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </AppIconButton>
      )}
    </div>
  );
};
