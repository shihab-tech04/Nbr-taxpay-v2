import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Info, Save } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppCurrencyField, AppDatePicker, AppSelectField, AppTextField, getDhakaTodayYmd } from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import { CURRENT_GIFT_ASSESSMENT_YEAR, GIFT_ASSESSMENT_YEAR_OPTIONS, GIFT_EXEMPT_ALLOWANCE } from '../giftTaxLogic';
import type { GiftFormErrors, GiftTaxCalculation } from '../giftTaxTypes';

interface GiftTaxValuationStepProps {
  giftAmountInput: string;
  description: string;
  giftDate: string;
  remarks: string;
  assessmentYear?: string;
  ayConfirmed?: boolean;
  calculation: GiftTaxCalculation;
  errors: GiftFormErrors;
  isAuthenticated: boolean;
  onChangeAmount: (val: string) => void;
  onChangeDescription: (val: string) => void;
  onChangeGiftDate: (val: string) => void;
  onChangeRemarks: (val: string) => void;
  onChangeAssessmentYear?: (val: string) => void;
  onChangeAyConfirmed?: (checked: boolean) => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onNext: () => void;
}

export const GiftTaxValuationStep: React.FC<GiftTaxValuationStepProps> = ({
  giftAmountInput, description, giftDate, remarks, assessmentYear = CURRENT_GIFT_ASSESSMENT_YEAR, ayConfirmed = true,
  calculation, errors, isAuthenticated, onChangeAmount, onChangeDescription, onChangeGiftDate, onChangeRemarks,
  onChangeAssessmentYear, onChangeAyConfirmed, onSaveDraft, onBack, onNext,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const isNonCurrentAy = assessmentYear !== CURRENT_GIFT_ASSESSMENT_YEAR;

  const fieldSx = { '& .MuiFormHelperText-root': { fontSize: '0.875rem' }, '& .MuiInputLabel-root': { fontSize: '0.875rem' } };

  return (
    <div className="space-y-5" data-testid="gift-stage-2">
      <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
        {isBn ? 'ধাপ ২: দান ও কর সংক্রান্ত তথ্য' : 'Stage 2 — Gift & Tax Information'}
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start" data-testid="gift-stage-2-fields">
        <AppCurrencyField
          label={t('giftValueBdt')}
          value={giftAmountInput}
          minAmount={1}
          decimalScale={2}
          fullWidth
          sx={fieldSx}
          onChange={(e) => onChangeAmount(e.target.value)}
          error={Boolean(errors.giftAmount)}
          helperText={errors.giftAmount || (isBn ? 'সর্বনিম্ন ২০,০০০ টাকা অব্যাহতি সীমা প্রযোজ্য' : '৳20,000 exempt allowance applies')}
          required
        />

        <AppDatePicker
          label={t('giftDate')}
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
            label={t('giftDescription')}
            value={description}
            fullWidth
            sx={fieldSx}
            onChange={(e) => onChangeDescription(e.target.value)}
            placeholder={t('giftDescriptionPlaceholder')}
            error={Boolean(errors.description)}
            helperText={errors.description || t('giftDescriptionHelper')}
            slotProps={{ htmlInput: { maxLength: 300 } }}
            required
          />
        </div>

        <div className="sm:col-span-2">
          <AppTextField
            label={t('giftRemarksOptional')}
            value={remarks}
            fullWidth
            sx={fieldSx}
            onChange={(e) => onChangeRemarks(e.target.value)}
            placeholder={t('giftRemarksPlaceholder')}
            error={Boolean(errors.remarks)}
            helperText={errors.remarks || `${remarks.trim().length}/300`}
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />
        </div>

        {onChangeAssessmentYear && (
          <div className="sm:col-span-2 space-y-2">
            <AppSelectField
              label={t('assessmentYear')}
              value={assessmentYear}
              onChange={(e) => onChangeAssessmentYear(e.target.value)}
              helperText={t('assessmentYearHelper')}
              options={GIFT_ASSESSMENT_YEAR_OPTIONS.map((ay) => ({
                value: ay,
                label: ay === CURRENT_GIFT_ASSESSMENT_YEAR ? (isBn ? `${ay} (বর্তমান কর বর্ষ)` : `${ay} (Current AY)`) : ay,
              }))}
            />
            {isNonCurrentAy && onChangeAyConfirmed && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1.5">
                <AppCheckbox
                  data-testid="gift-ay-confirm-checkbox"
                  checked={ayConfirmed}
                  onChange={(_, checked) => onChangeAyConfirmed(checked)}
                  label={isBn
                    ? `আমি নিশ্চিত করছি যে পূর্ববর্তী কর বর্ষ ${assessmentYear} (বর্তমান ${CURRENT_GIFT_ASSESSMENT_YEAR} নয়) নির্বাচন ইচ্ছাকৃত।`
                    : `Confirm non-current Assessment Year ${assessmentYear} (current configured AY is ${CURRENT_GIFT_ASSESSMENT_YEAR}).`}
                />
                {errors.ayConfirm && <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400 m-0">{errors.ayConfirm}</p>}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-4 bg-[#f7faff] dark:bg-slate-900 rounded-xl border border-[#dbe3ef] dark:border-slate-700 border-l-[4px] border-l-[#8251b4] space-y-3 text-sm" data-testid="gift-illustrative-estimate">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <span className="font-bold text-[#17243c] dark:text-white block">
              {isBn ? 'উদাহরণমূলক প্রগতিশীল কর প্রাক্কলন' : 'Illustrative Progressive Gift Tax Estimate'}
            </span>
            <span className="text-sm text-[#526880] dark:text-slate-400 block">
              {isBn ? `অব্যাহতি সীমা: ৳ ${GIFT_EXEMPT_ALLOWANCE.toLocaleString()} · করযোগ্য মূল্য: ৳ ${calculation.taxableAmount.toLocaleString()}` : `Exempt Allowance: ৳ ${GIFT_EXEMPT_ALLOWANCE.toLocaleString()} · Taxable Excess: ৳ ${calculation.taxableAmount.toLocaleString()}`}
            </span>
          </div>
          <strong className="text-2xl font-bold font-mono text-[#6c3e9e] dark:text-purple-300 whitespace-nowrap" data-testid="gift-calculated-tax">
            ৳ {calculation.calculatedTax.toLocaleString()}
          </strong>
        </div>

        {calculation.brackets.length > 0 && (
          <div className="pt-2.5 border-t border-[#e2e7ec] dark:border-slate-800 space-y-1.5 font-mono text-sm">
            {calculation.brackets.map((b) => (
              <div key={b.id} className="flex justify-between gap-2 text-[#273b50] dark:text-slate-300">
                <span>{isBn ? b.labelBn : b.labelEn} (৳ {b.taxableSlice.toLocaleString()})</span>
                <strong>৳ {b.taxAmount.toLocaleString()}</strong>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2.5 border-t border-[#e2e7ec] dark:border-slate-800 flex items-start gap-2 text-sm text-[#704719] dark:text-amber-200">
          <Info size={16} className="shrink-0 mt-0.5" />
          <span>{t('giftTaxNonStatutoryDisclaimer')}</span>
        </div>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
        <div className="flex items-center gap-2">
          <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={onBack} sx={{ minHeight: 45, borderRadius: '9px' }}>{t('back')}</AppButton>
          {isAuthenticated && <AppButton actionType="secondary" surface="outlined" startIcon={<Save size={15} />} onClick={onSaveDraft} previewRestricted sx={{ minHeight: 45, borderRadius: '9px' }}>{t('saveDraft')}</AppButton>}
        </div>
        <AppButton actionType="primary" endIcon={<ArrowRight size={16} />} onClick={onNext} previewRestricted sx={{ minHeight: 45, px: 3, borderRadius: '9px', bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}>
          {isBn ? 'পরবর্তী: চূড়ান্ত প্রিভিউ' : 'Next: Final Preview'}
        </AppButton>
      </div>
    </div>
  );
};
