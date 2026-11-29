import React from 'react';
import { useTranslation } from 'react-i18next';
import InputAdornment from '@mui/material/InputAdornment';
import { ArrowLeft, ArrowRight, Info, Save } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppDatePicker, AppTextArea, AppTextField, getDhakaTodayYmd } from '../../../design-system/forms';
import { GIFT_EXEMPT_ALLOWANCE, GIFT_MAX_DESCRIPTION_CHARS, GIFT_MAX_REMARKS_UNITS, formatGiftTaka } from '../giftTaxLogic';
import type { GiftFormErrors, GiftTaxCalculation } from '../giftTaxTypes';

interface GiftTaxValuationStepProps {
  giftAmountInput: string;
  description: string;
  giftDate: string;
  remarks: string;
  calculation: GiftTaxCalculation;
  errors: GiftFormErrors;
  isAuthenticated: boolean;
  hideInlineFooter?: boolean;
  onChangeAmount: (val: string) => void;
  onChangeDescription: (val: string) => void;
  onChangeGiftDate: (val: string) => void;
  onChangeRemarks: (val: string) => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onNext: () => void;
}

export const GiftTaxValuationStep: React.FC<GiftTaxValuationStepProps> = ({
  giftAmountInput, description, giftDate, remarks, calculation, errors, isAuthenticated,
  hideInlineFooter = false, onChangeAmount, onChangeDescription, onChangeGiftDate, onChangeRemarks,
  onSaveDraft, onBack, onNext,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const fieldSx = { '& .MuiFormHelperText-root': { fontSize: '0.875rem' }, '& .MuiInputLabel-root': { fontSize: '0.875rem' } };

  return (
    <div className="space-y-5" data-testid="gift-stage-2">
      <div>
        <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
          {isBn ? 'দান ও করের তথ্য' : 'Gift & tax information'}
        </h3>
        <p className="text-sm text-[#526880] dark:text-slate-400 m-0 mt-0.5">
          {isBn ? 'দানের বিবরণ লিখুন ও যাচাই করুন।' : 'Enter and review the details of the gift.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start" data-testid="gift-stage-2-fields">
        <AppTextField
          id="gift-tax-amount"
          type="text"
          label={isBn ? 'দানের পরিমাণ (৳)' : 'Gift amount (৳)'}
          value={giftAmountInput}
          placeholder="2500000"
          fullWidth
          sx={fieldSx}
          onChange={(e) => onChangeAmount(e.target.value)}
          error={Boolean(errors.giftAmount)}
          helperText={errors.giftAmount || (isBn ? 'বার্ষিক ২০,০০০ টাকা অব্যাহতি সীমা প্রযোজ্য' : 'Annual ৳20,000 exempt allowance applies')}
          required
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <span aria-hidden="true" className="font-semibold text-emerald-700 dark:text-emerald-400 select-none leading-none">৳</span>
                </InputAdornment>
              ),
            },
            htmlInput: { inputMode: 'decimal', autoComplete: 'off', 'data-testid': 'gift-amount-input' },
          }}
        />

        <AppDatePicker
          label={isBn ? 'দানের তারিখ' : 'Date of gift'}
          value={giftDate}
          onChange={onChangeGiftDate}
          maxDate={getDhakaTodayYmd()}
          error={Boolean(errors.giftDate)}
          helperText={errors.giftDate || t('giftDateHelper')}
          required
          testId="gift-date-input"
        />

        <div className="sm:col-span-2">
          <AppTextField
            id="gift-tax-description"
            label={isBn ? 'দানের বিবরণ (ঐচ্ছিক)' : 'Gift description (optional)'}
            value={description}
            fullWidth
            sx={fieldSx}
            onChange={(e) => onChangeDescription(e.target.value)}
            placeholder={isBn ? 'দানের বিবরণ লিখুন' : 'Enter gift details'}
            error={Boolean(errors.description)}
            helperText={errors.description || `${description.length}/${GIFT_MAX_DESCRIPTION_CHARS}`}
            slotProps={{ htmlInput: { maxLength: GIFT_MAX_DESCRIPTION_CHARS, 'data-testid': 'gift-description-input' } }}
          />
        </div>

        <div className="sm:col-span-2">
          <AppTextArea
            id="gift-tax-remarks"
            label={isBn ? 'মন্তব্য (ঐচ্ছিক)' : 'Remarks (optional)'}
            value={remarks}
            rows={2}
            fullWidth
            sx={fieldSx}
            onChange={(e) => onChangeRemarks(e.target.value)}
            placeholder={isBn ? 'ঐচ্ছিক চালান মন্তব্য' : 'Optional challan remarks'}
            error={Boolean(errors.remarks)}
            helperText={errors.remarks || `${remarks.length}/${GIFT_MAX_REMARKS_UNITS}`}
            slotProps={{ htmlInput: { maxLength: GIFT_MAX_REMARKS_UNITS, 'data-testid': 'gift-remarks-input' } }}
          />
        </div>
      </div>

      <div className="p-4 bg-[#f7faff] dark:bg-slate-900 rounded-xl border border-[#dbe3ef] dark:border-slate-700 border-l-[4px] border-l-[#8251b4] space-y-3 text-sm" data-testid="gift-illustrative-estimate">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <span className="font-bold text-[#17243c] dark:text-white block">
              {isBn ? 'উদাহরণমূলক প্রগতিশীল কর প্রাক্কলন' : 'Illustrative Progressive Gift Tax Estimate'}
            </span>
            <span className="text-sm text-[#526880] dark:text-slate-400 block">
              {isBn
                ? `অব্যাহতি সীমা: ৳ ${formatGiftTaka(GIFT_EXEMPT_ALLOWANCE)} · করযোগ্য মূল্য: ৳ ${formatGiftTaka(calculation.taxableAmount)}`
                : `Exempt Allowance: ৳ ${formatGiftTaka(GIFT_EXEMPT_ALLOWANCE)} · Taxable Excess: ৳ ${formatGiftTaka(calculation.taxableAmount)}`}
            </span>
          </div>
          <strong className="text-2xl font-bold font-mono text-[#6c3e9e] dark:text-purple-300 whitespace-nowrap" data-testid="gift-calculated-tax">
            ৳ {formatGiftTaka(calculation.calculatedTax)}
          </strong>
        </div>

        {calculation.brackets.length > 0 && (
          <div className="pt-2.5 border-t border-[#e2e7ec] dark:border-slate-800 space-y-1.5 font-mono text-sm">
            {calculation.brackets.map((b) => (
              <div key={b.id} className="flex justify-between gap-2 text-[#273b50] dark:text-slate-300">
                <span>{isBn ? b.labelBn : b.labelEn} (৳ {formatGiftTaka(b.taxableSlice)})</span>
                <strong>৳ {formatGiftTaka(b.taxAmount)}</strong>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2.5 border-t border-[#e2e7ec] dark:border-slate-800 flex items-start gap-2 text-sm text-[#704719] dark:text-amber-200">
          <Info size={16} className="shrink-0 mt-0.5" />
          <span>{t('giftTaxNonStatutoryDisclaimer')}</span>
        </div>
      </div>

      {!hideInlineFooter && (
        <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
          <div className="flex items-center gap-2">
            <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={onBack} sx={{ minHeight: 45, borderRadius: '9px' }}>{t('back')}</AppButton>
            {isAuthenticated && <AppButton actionType="secondary" surface="outlined" startIcon={<Save size={15} />} onClick={onSaveDraft} previewRestricted sx={{ minHeight: 45, borderRadius: '9px' }}>{t('saveDraft')}</AppButton>}
          </div>
          <AppButton actionType="primary" endIcon={<ArrowRight size={16} />} onClick={onNext} previewRestricted sx={{ minHeight: 45, px: 3, borderRadius: '9px', bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}>
            {isBn ? 'চূড়ান্ত পর্যালোচনায় এগিয়ে যান' : 'Continue to Final Preview'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
