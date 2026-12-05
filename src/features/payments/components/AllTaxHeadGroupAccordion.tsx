import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { AppButton, AppCardButton } from '../../../design-system/buttons';
import { AppCheckbox } from '../../../design-system/selection';
import type { TaxHeadCategory, TaxHeadItem } from '../../../types/tax';
import type { AllTaxCategorySpec } from '../../../shared/allTaxCatalogue';
import { formatSourceHeadSection } from '../../../shared/v11SourceHeads';
import { parseRowValidatedAmount, type AllTaxHeadRow, type HeadRowError } from '../allTaxRowLogic';
import { sumAmountsInMinorUnits } from '../amountInWords';
import { resolveSuggestionUserId } from '../paymentAmountSuggestions';
import { AllTaxHeadRowEditor } from './AllTaxHeadRowEditor';
import { TaxHeadLawTooltip } from './TaxHeadLawTooltip';

interface AllTaxHeadGroupAccordionProps {
  group: AllTaxCategorySpec;
  heads: readonly TaxHeadItem[];
  expanded: boolean;
  isAuthenticated?: boolean;
  userTin?: string;
  activeTaxpayerTin: string;
  allRows: readonly AllTaxHeadRow[];
  rowErrors: Record<string, HeadRowError>;
  focusedHeadId?: string;
  onToggleGroup: (cat: TaxHeadCategory) => void;
  onToggleHead: (head: TaxHeadItem, checked: boolean) => void;
  onAddAyForHead: (head: TaxHeadItem) => void;
  onRemoveRow: (rowId: string) => void;
  onUpdateRowAy: (rowId: string, ay: string) => void;
  onToggleRowAyConfirmed: (rowId: string, checked: boolean) => void;
  onUpdateRowAmount: (rowId: string, val: string) => void;
}

export const AllTaxHeadGroupAccordion: React.FC<AllTaxHeadGroupAccordionProps> = ({
  group, heads, expanded, isAuthenticated = false, userTin = '', activeTaxpayerTin, allRows, rowErrors, focusedHeadId,
  onToggleGroup, onToggleHead, onAddAyForHead, onRemoveRow,
  onUpdateRowAy, onToggleRowAyConfirmed, onUpdateRowAmount,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const suggestionUserId = resolveSuggestionUserId(isAuthenticated, userTin, activeTaxpayerTin);
  const groupRows = allRows.filter((r) => r.taxpayerTin === activeTaxpayerTin && r.category === group.id);
  const groupSubtotal = sumAmountsInMinorUnits(groupRows.map((r) => parseRowValidatedAmount(r) ?? 0));
  const eligibleCount = heads.filter((h) => !h.blocked).length;

  return (
    <div data-testid={`tax-group-${group.id}`} className="rounded-xl border border-citizen-border bg-citizen-surface overflow-hidden">
      <AppCardButton
        data-testid={`tax-group-toggle-${group.id}`}
        aria-expanded={expanded}
        onClick={() => onToggleGroup(group.id)}
        sx={{
          width: '100%',
          minHeight: 48,
          px: 2,
          py: 1.5,
          borderRadius: 0,
          bgcolor: expanded ? 'var(--citizen-surface-subtle)' : 'var(--citizen-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          '&:hover': { bgcolor: 'var(--citizen-primary-light)' },
        }}
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-citizen-primary-light border border-citizen-border text-sm font-mono font-bold text-citizen-primary-dark">
              {group.code}
            </span>
            <span className="text-base font-bold text-citizen-text">{isBn ? group.titleBn : group.titleEn}</span>
            <span className="text-sm text-citizen-muted">({eligibleCount})</span>
            {groupRows.length > 0 && (
              <span className="px-2 py-0.5 rounded bg-citizen-primary-light border border-citizen-border text-sm font-mono font-semibold text-citizen-primary-dark">
                {groupRows.length} {isBn ? 'টি নির্বাচিত' : 'checked'} · ৳ {groupSubtotal.toLocaleString()}
              </span>
            )}
          </div>
          <p className="text-sm text-citizen-muted m-0">{isBn ? group.descriptionBn : group.descriptionEn}</p>
        </div>
        {expanded ? <ChevronUp size={18} className="shrink-0 text-citizen-muted" /> : <ChevronDown size={18} className="shrink-0 text-citizen-muted" />}
      </AppCardButton>

      {expanded && (
        <div className="divide-y divide-citizen-border border-t border-citizen-border">
          {heads.map((head) => {
            const matchingRows = allRows.filter((r) => r.taxpayerTin === activeTaxpayerTin && r.headId === head.id);
            const checked = matchingRows.length > 0;
            const isBlocked = Boolean(head.blocked);
            const secondaryLabel = isBn ? head.nameEn : head.nameBn;
            const blockedNote = isBn ? head.blockedReasonBn : head.blockedReasonEn;
            const isFocused = focusedHeadId === head.id;

            return (
              <div
                key={head.id}
                data-head-row={head.id}
                data-highlighted={isFocused ? 'true' : undefined}
                className={`p-4 space-y-3 transition-colors ${isFocused ? 'bg-citizen-primary-light ring-1 ring-inset ring-citizen-primary/40' : ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-start gap-1.5">
                      <AppCheckbox
                        size="medium"
                        data-testid={`head-checkbox-${head.id}`}
                        checked={checked}
                        disabled={isBlocked}
                        onChange={(_, c) => onToggleHead(head, c)}
                        label={
                          <span className="text-base font-semibold text-citizen-text">
                            <span className="font-mono text-citizen-primary">{formatSourceHeadSection(head.code)}</span> — {isBn ? head.nameBn : head.nameEn}
                          </span>
                        }
                      />
                      <span className="pt-1 shrink-0">
                        <TaxHeadLawTooltip head={head} isBn={isBn} />
                      </span>
                    </div>
                    {secondaryLabel && secondaryLabel !== (isBn ? head.nameBn : head.nameEn) && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 pl-8 m-0">{secondaryLabel}</p>
                    )}
                    {(isBn ? head.descriptionBn : head.descriptionEn) && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 pl-8 m-0">{isBn ? head.descriptionBn : head.descriptionEn}</p>
                    )}
                    {isBlocked && blockedNote && (
                      <p data-testid={`head-blocked-note-${head.id}`} className="text-sm text-rose-700 dark:text-rose-400 pl-8 m-0 font-medium">
                        {blockedNote}
                      </p>
                    )}
                  </div>
                  {checked && !isBlocked && head.category !== 'tax_with_return' && (
                    <AppButton
                      data-testid={`add-ay-${head.id}`}
                      actionType="secondary"
                      surface="soft"
                      size="medium"
                      startIcon={<Plus size={14} />}
                      onClick={() => onAddAyForHead(head)}
                      sx={{ minHeight: 36, px: 1.5, py: 0.5 }}
                    >
                      {isBn ? 'আরেকটি কর বর্ষ যোগ করুন' : 'Add Another AY'}
                    </AppButton>
                  )}
                </div>

                {checked && (
                  <div className="pl-2 sm:pl-8 space-y-3">
                    {matchingRows.map((row, rowInHeadIdx) => (
                      <AllTaxHeadRowEditor
                        key={row.rowId}
                        row={row}
                        globalIdx={allRows.findIndex((r) => r.rowId === row.rowId)}
                        rowInHeadIdx={rowInHeadIdx}
                        canRemoveRow={matchingRows.length > 1}
                        suggestionUserId={suggestionUserId}
                        errs={rowErrors[row.rowId] ?? {}}
                        onRemoveRow={onRemoveRow}
                        onUpdateRowAy={onUpdateRowAy}
                        onToggleRowAyConfirmed={onToggleRowAyConfirmed}
                        onUpdateRowAmount={onUpdateRowAmount}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
