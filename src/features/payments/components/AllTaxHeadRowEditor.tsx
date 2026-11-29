import React from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../design-system/buttons';
import { AppCurrencyField, AppTextArea } from '../../../design-system/forms';
import { parseRowValidatedAmount, type AllTaxHeadRow, type HeadRowError } from '../allTaxRowLogic';
import { AllTaxAssessmentYearField } from './AllTaxAssessmentYearField';

interface AllTaxHeadRowEditorProps {
  row: AllTaxHeadRow;
  globalIdx: number;
  rowInHeadIdx: number;
  canRemoveRow: boolean;
  errs: HeadRowError;
  onRemoveRow: (rowId: string) => void;
  onUpdateRowAy: (rowId: string, ay: string) => void;
  onToggleRowAyConfirmed: (rowId: string, checked: boolean) => void;
  onUpdateRowAmount: (rowId: string, val: string) => void;
  onUpdateRowRemarks: (rowId: string, val: string) => void;
}

export const AllTaxHeadRowEditor: React.FC<AllTaxHeadRowEditorProps> = ({
  row,
  globalIdx,
  rowInHeadIdx,
  canRemoveRow,
  errs,
  onRemoveRow,
  onUpdateRowAy,
  onToggleRowAyConfirmed,
  onUpdateRowAmount,
  onUpdateRowRemarks,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const validAmt = parseRowValidatedAmount(row);
  const amtTestId = rowInHeadIdx === 0 ? `head-amount-input-${row.headId}` : `head-amount-input-${row.headId}-${rowInHeadIdx}`;
  const remTestId = rowInHeadIdx === 0 ? `head-remarks-input-${row.headId}` : `head-remarks-input-${row.headId}-${rowInHeadIdx}`;

  return (
    <div
      data-testid={`head-row-config-${row.headId}`}
      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
    >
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
          {canRemoveRow && (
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
};
