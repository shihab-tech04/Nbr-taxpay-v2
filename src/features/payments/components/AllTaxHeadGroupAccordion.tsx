import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { AppButton, AppCardButton } from '../../../design-system/buttons';
import { AppCheckbox } from '../../../design-system/selection';
import type { TaxHeadCategory, TaxHeadItem } from '../../../types/tax';
import type { AllTaxCategorySpec } from '../allTaxCatalogue';
import { parseRowValidatedAmount, type AllTaxHeadRow, type HeadRowError } from '../allTaxRowLogic';
import { sumAmountsInMinorUnits } from '../amountInWords';
import { AllTaxHeadRowEditor } from './AllTaxHeadRowEditor';

interface AllTaxHeadGroupAccordionProps {
  group: AllTaxCategorySpec;
  heads: readonly TaxHeadItem[];
  expanded: boolean;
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
  onUpdateRowRemarks: (rowId: string, val: string) => void;
}

export const AllTaxHeadGroupAccordion: React.FC<AllTaxHeadGroupAccordionProps> = ({
  group, heads, expanded, activeTaxpayerTin, allRows, rowErrors, focusedHeadId,
  onToggleGroup, onToggleHead, onAddAyForHead, onRemoveRow,
  onUpdateRowAy, onToggleRowAyConfirmed, onUpdateRowAmount, onUpdateRowRemarks,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const groupRows = allRows.filter((r) => r.taxpayerTin === activeTaxpayerTin && r.category === group.id);
  const groupSubtotal = sumAmountsInMinorUnits(groupRows.map((r) => parseRowValidatedAmount(r) ?? 0));
  const eligibleCount = heads.filter((h) => !h.blocked).length;

  return (
    <div data-testid={`tax-group-${group.id}`} className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
      <AppCardButton
        data-testid={`tax-group-toggle-${group.id}`}
        aria-expanded={expanded}
        onClick={() => onToggleGroup(group.id)}
        sx={{ width: '100%', px: 2, py: 1.5, bgcolor: expanded ? 'action.selected' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-[11px] font-mono font-bold text-teal-800 dark:text-teal-200">
              {group.code}
            </span>
            <span className="text-sm font-bold text-slate-900 dark:text-white">{isBn ? group.titleBn : group.titleEn}</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">({eligibleCount})</span>
            {groupRows.length > 0 && (
              <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                {groupRows.length} {isBn ? 'টি নির্বাচিত' : 'checked'} · ৳ {groupSubtotal.toLocaleString()}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">{isBn ? group.descriptionBn : group.descriptionEn}</p>
        </div>
        {expanded ? <ChevronUp size={18} className="shrink-0 text-slate-500" /> : <ChevronDown size={18} className="shrink-0 text-slate-500" />}
      </AppCardButton>

      {expanded && (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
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
                className={`p-4 space-y-3 transition-colors ${isFocused ? 'bg-teal-50/60 dark:bg-teal-950/30 ring-1 ring-inset ring-teal-500/40' : ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <AppCheckbox
                      data-testid={`head-checkbox-${head.id}`}
                      checked={checked}
                      disabled={isBlocked}
                      onChange={(_, c) => onToggleHead(head, c)}
                      label={
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          <span className="font-mono text-teal-800 dark:text-teal-300">[{head.code}]</span> {isBn ? head.nameBn : head.nameEn}
                        </span>
                      }
                    />
                    {secondaryLabel && secondaryLabel !== (isBn ? head.nameBn : head.nameEn) && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-7 m-0">{secondaryLabel}</p>
                    )}
                    {(isBn ? head.descriptionBn : head.descriptionEn) && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-7 m-0">{isBn ? head.descriptionBn : head.descriptionEn}</p>
                    )}
                    {isBlocked && blockedNote && (
                      <p data-testid={`head-blocked-note-${head.id}`} className="text-xs text-rose-700 dark:text-rose-400 pl-7 m-0 font-medium">
                        {blockedNote}
                      </p>
                    )}
                  </div>
                  {checked && !isBlocked && head.category !== 'tax_with_return' && (
                    <AppButton
                      data-testid={`add-ay-${head.id}`}
                      actionType="secondary"
                      surface="soft"
                      size="small"
                      startIcon={<Plus size={13} />}
                      onClick={() => onAddAyForHead(head)}
                    >
                      {isBn ? 'আরেকটি কর বর্ষ যোগ করুন' : 'Add Another AY'}
                    </AppButton>
                  )}
                </div>

                {checked && (
                  <div className="pl-2 sm:pl-7 space-y-3">
                    {matchingRows.map((row, rowInHeadIdx) => (
                      <AllTaxHeadRowEditor
                        key={row.rowId}
                        row={row}
                        globalIdx={allRows.findIndex((r) => r.rowId === row.rowId)}
                        rowInHeadIdx={rowInHeadIdx}
                        canRemoveRow={matchingRows.length > 1}
                        errs={rowErrors[row.rowId] ?? {}}
                        onRemoveRow={onRemoveRow}
                        onUpdateRowAy={onUpdateRowAy}
                        onToggleRowAyConfirmed={onToggleRowAyConfirmed}
                        onUpdateRowAmount={onUpdateRowAmount}
                        onUpdateRowRemarks={onUpdateRowRemarks}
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
