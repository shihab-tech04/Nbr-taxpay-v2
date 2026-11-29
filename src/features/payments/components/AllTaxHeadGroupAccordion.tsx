import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { AppButton, AppCardButton, AppIconButton } from '../../../design-system/buttons';
import { AppCurrencyField, AppTextArea } from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import type { TaxHeadCategory, TaxHeadItem } from '../../../types/tax';
import type { AllTaxCategorySpec } from '../allTaxCatalogue';
import { parseRowValidatedAmount, type AllTaxHeadRow, type HeadRowError } from '../allTaxRowLogic';
import { AllTaxAssessmentYearField } from './AllTaxAssessmentYearField';

interface AllTaxHeadGroupAccordionProps {
  group: AllTaxCategorySpec;
  heads: readonly TaxHeadItem[];
  expanded: boolean;
  activeTaxpayerTin: string;
  allRows: readonly AllTaxHeadRow[];
  rowErrors: Record<string, HeadRowError>;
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
  group, heads, expanded, activeTaxpayerTin, allRows, rowErrors,
  onToggleGroup, onToggleHead, onAddAyForHead, onRemoveRow,
  onUpdateRowAy, onToggleRowAyConfirmed, onUpdateRowAmount, onUpdateRowRemarks,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const groupRows = allRows.filter((r) => r.taxpayerTin === activeTaxpayerTin && r.category === group.id);
  const groupSubtotal = groupRows.reduce((s, r) => s + (parseRowValidatedAmount(r) ?? 0), 0);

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
            <span className="text-[11px] text-slate-500 dark:text-slate-400">({heads.length})</span>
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
            return (
              <div key={head.id} className="p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <AppCheckbox
                      data-testid={`head-checkbox-${head.id}`}
                      checked={checked}
                      onChange={(_, c) => onToggleHead(head, c)}
                      label={<span className="text-sm font-semibold text-slate-900 dark:text-white">[{head.code}] {isBn ? head.nameBn : head.nameEn}</span>}
                    />
                    {(isBn ? head.descriptionBn : head.descriptionEn) && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-7 m-0">{isBn ? head.descriptionBn : head.descriptionEn}</p>
                    )}
                  </div>
                  {checked && head.category !== 'tax_with_return' && (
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
                    {matchingRows.map((row, rowInHeadIdx) => {
                      const globalIdx = allRows.findIndex((r) => r.rowId === row.rowId);
                      const validAmt = parseRowValidatedAmount(row);
                      const errs = rowErrors[row.rowId] ?? {};
                      const amtTestId = rowInHeadIdx === 0 ? `head-amount-input-${row.headId}` : `head-amount-input-${row.headId}-${rowInHeadIdx}`;
                      const remTestId = rowInHeadIdx === 0 ? `head-remarks-input-${row.headId}` : `head-remarks-input-${row.headId}-${rowInHeadIdx}`;
                      return (
                        <div key={row.rowId} data-testid={`head-row-config-${row.headId}`} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-700 pb-2">
                            <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">
                              AY {row.assessmentYear}
                            </span>
                            <div className="flex items-center gap-2">
                              <span data-testid={`head-row-calc-${row.rowId}`} className={`text-xs font-mono font-bold ${validAmt !== null ? 'text-teal-700 dark:text-teal-300' : 'text-amber-700 dark:text-amber-300'}`}>
                                {validAmt !== null ? `৳ ${validAmt.toLocaleString()}` : (isBn ? 'বৈধ পরিমাণ অপেক্ষমাণ (ন্যূনতম ৳১০০)' : 'Pending valid amount (min ৳100)')}
                              </span>
                              {row.requiresAyConfirmation && (
                                <AppButton
                                  actionType="secondary"
                                  surface="soft"
                                  size="small"
                                  data-testid={`confirm-cloned-ay-${globalIdx}`}
                                  onClick={() => onToggleRowAyConfirmed(row.rowId, true)}
                                >
                                  {isBn ? 'ক্লোন কর বর্ষ নিশ্চিত করুন' : 'Confirm AY'}
                                </AppButton>
                              )}
                              {matchingRows.length > 1 && (
                                <AppIconButton size="small" intent="destructive" aria-label={isBn ? `কর বর্ষ ${row.assessmentYear} সরান` : `Remove AY ${row.assessmentYear}`} onClick={() => onRemoveRow(row.rowId)}>
                                  <Trash2 size={14} />
                                </AppIconButton>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                            <AllTaxAssessmentYearField
                              assessmentYear={row.assessmentYear}
                              ayConfirmed={row.ayConfirmed}
                              ayError={errs.ayError}
                              checkboxTestId={`alltax-ay-confirm-${row.rowId}`}
                              onChangeAssessmentYear={(ay) => onUpdateRowAy(row.rowId, ay)}
                              onChangeAyConfirmed={(c) => onToggleRowAyConfirmed(row.rowId, c)}
                            />
                            <AppCurrencyField
                              label={t('amountLabel')}
                              value={row.amountInput}
                              minAmount={100}
                              decimalScale={2}
                              error={Boolean(errs.amountError)}
                              helperText={errs.amountError || t('amountHelper')}
                              onChange={(e) => onUpdateRowAmount(row.rowId, e.target.value)}
                              slotProps={{ htmlInput: { 'data-testid': amtTestId } }}
                            />
                          </div>

                          <AppTextArea
                            label={isBn ? 'মন্তব্য / নোট (ঐচ্ছিক)' : 'Remarks / Note (Optional)'}
                            value={row.remarks}
                            minRows={2}
                            maxRows={3}
                            onChange={(e) => onUpdateRowRemarks(row.rowId, e.target.value)}
                            placeholder={isBn ? 'যেমন: ত্রৈমাসিক কিস্তি বা চালান নোট' : 'e.g. Quarterly installment or return note'}
                            helperText={`${row.remarks.length}/500`}
                            slotProps={{ htmlInput: { maxLength: 500, 'data-testid': remTestId } }}
                          />
                        </div>
                      );
                    })}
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
