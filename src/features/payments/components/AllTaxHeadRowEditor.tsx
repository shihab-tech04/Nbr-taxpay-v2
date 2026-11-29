import React from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../design-system/buttons';
import { AppCurrencyField } from '../../../design-system/forms';
import { SUGGESTED_TAX_AMOUNTS } from '../allTaxBatchSelection';
import { parseRowValidatedAmount, type AllTaxHeadRow, type HeadRowError } from '../allTaxRowLogic';
import { amountInTakaWords } from '../amountInWords';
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
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const validAmt = parseRowValidatedAmount(row);
  const words = validAmt !== null ? amountInTakaWords(validAmt, isBn ? 'bn' : 'en') : null;
  const amtTestId = rowInHeadIdx === 0 ? `head-amount-input-${row.headId}` : `head-amount-input-${row.headId}-${rowInHeadIdx}`;

  return (
    <div
      data-testid={`head-row-config-${row.headId}`}
      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-700 pb-2">
        <span className="text-sm font-mono font-semibold text-slate-700 dark:text-slate-200">
          AY {row.assessmentYear}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid={`head-row-calc-${row.rowId}`}
            className={`text-sm font-mono font-bold ${validAmt !== null ? 'text-teal-700 dark:text-teal-300' : 'text-amber-700 dark:text-amber-300'}`}
          >
            {validAmt !== null ? `৳ ${validAmt.toLocaleString()}` : (isBn ? 'বৈধ পরিমাণ অপেক্ষমাণ (ন্যূনতম ৳১০০)' : 'Pending valid amount (min ৳100)')}
          </span>
          {row.requiresAyConfirmation && (
            <AppButton
              actionType="secondary"
              surface="soft"
              size="medium"
              data-testid={`confirm-cloned-ay-${globalIdx}`}
              onClick={() => onToggleRowAyConfirmed(row.rowId, true)}
              sx={{ minHeight: 36, px: 1.5, py: 0.5 }}
            >
              {isBn ? 'ক্লোন কর বর্ষ নিশ্চিত করুন' : 'Confirm AY'}
            </AppButton>
          )}
          {canRemoveRow && (
            <AppIconButton
              size="small"
              intent="destructive"
              aria-label={isBn ? `কর বর্ষ ${row.assessmentYear} সরান` : `Remove AY ${row.assessmentYear}`}
              onClick={() => onRemoveRow(row.rowId)}
            >
              <Trash2 size={16} />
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
          label={t('amountBdt')}
          value={row.amountInput}
          minAmount={100}
          decimalScale={2}
          error={Boolean(errs.amountError)}
          helperText={errs.amountError || (isBn ? 'ন্যূনতম ১০০ টাকা (দশমিক অনুমোদিত)।' : 'Minimum ৳100 (supports decimals).')}
          onChange={(e) => onUpdateRowAmount(row.rowId, e.target.value)}
          sx={{
            '& .MuiFormHelperText-root': { fontSize: '0.875rem' },
            '& .MuiInputLabel-root': { fontSize: '0.875rem' },
          }}
          slotProps={{ htmlInput: { 'data-testid': amtTestId } }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {isBn ? 'দ্রুত পরিমাণ:' : 'Suggested:'}
        </span>
        {SUGGESTED_TAX_AMOUNTS.map((amt) => {
          const chipId = rowInHeadIdx === 0
            ? `suggested-amount-${row.headId}-${amt}`
            : `suggested-amount-${row.headId}-${rowInHeadIdx}-${amt}`;
          return (
            <AppButton
              key={amt}
              data-testid={chipId}
              actionType="secondary"
              surface={row.amountInput === String(amt) ? 'soft' : 'outlined'}
              size="medium"
              onClick={() => onUpdateRowAmount(row.rowId, String(amt))}
              sx={{ minHeight: 34, px: 1.5, py: 0.25 }}
            >
              ৳ {amt.toLocaleString()}
            </AppButton>
          );
        })}
      </div>

      {words && (
        <p className="text-sm text-slate-600 dark:text-slate-300 m-0">
          {words}
        </p>
      )}
    </div>
  );
};
