import React from 'react';
import { useTranslation } from 'react-i18next';
import InputAdornment from '@mui/material/InputAdornment';
import { ArrowLeft, ArrowRight, Info } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppDatePicker, AppTextArea, AppTextField, getDhakaTodayYmd } from '../../../design-system/forms';
import { getGiftSampleAyLabel } from '../giftTaxDate';
import { GIFT_EXEMPT_ALLOWANCE, GIFT_MAX_REMARKS_UNITS, formatGiftTaka, getUnicodeCharCount } from '../giftTaxLogic';
import { evaluateGiftExemptionState, type EvaluatedGiftExemptionState, type GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftFormErrors, GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from '../giftTaxTypes';
import { GiftTaxRoleExemptionControls } from './GiftTaxRoleExemptionControls';

interface GiftTaxValuationStepProps {
  donor?: GiftPartyRecord | null;
  donee?: GiftPartyRecord | null;
  relationship?: GiftRelationship | '';
  relationshipTag?: string;
  declaredRole?: GiftDeclaredRole;
  claimExemption?: boolean;
  fullSiblingConfirmed?: boolean;
  exemptionConfirmChecked?: boolean;
  exemptionState?: EvaluatedGiftExemptionState;
  giftAmountInput: string;
  giftDate: string;
  remarks: string;
  calculation: GiftTaxCalculation;
  errors: GiftFormErrors;
  hideInlineFooter?: boolean;
  roleControlMode?: 'both' | 'exemption';
  onChangeAmount: (val: string) => void;
  onChangeGiftDate: (val: string) => void;
  onChangeRemarks: (val: string) => void;
  onChangeDeclaredRole?: (role: GiftDeclaredRole) => void;
  onToggleClaimExemption?: (checked: boolean) => void;
  onToggleFullSibling?: (checked: boolean) => void;
  onToggleConfirmChecked?: (checked: boolean) => void;
  onConfirmExemption?: () => void;
  onCancelExemption?: () => void;
  onBack: () => void;
  onNext: () => void;
}

export const GiftTaxValuationStep: React.FC<GiftTaxValuationStepProps> = ({
  donor = null, donee = null, relationship = '', relationshipTag = '',
  declaredRole = 'donor', claimExemption = false, fullSiblingConfirmed = false, exemptionConfirmChecked = false, exemptionState,
  giftAmountInput, giftDate, remarks, calculation, errors,
  hideInlineFooter = false, roleControlMode = 'both', onChangeAmount, onChangeGiftDate, onChangeRemarks,
  onChangeDeclaredRole = () => {}, onToggleClaimExemption = () => {}, onToggleFullSibling = () => {},
  onToggleConfirmChecked = () => {}, onConfirmExemption = () => {}, onCancelExemption = () => {},
  onBack, onNext,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const fieldSx = { '& .MuiFormHelperText-root': { fontSize: '0.875rem' }, '& .MuiInputLabel-root': { fontSize: '0.875rem' } };
  const resolvedExState = exemptionState ?? evaluateGiftExemptionState({
    donorTin: donor?.tin, doneeTin: donee?.tin, relationship, relationshipTag,
    declaredRole, claimExemption, fullSiblingConfirmed, exemptionConfirmationKey: '',
  });
  const ratesText = calculation.appliedRates.length > 0 ? calculation.appliedRates.map((r) => `${r}%`).join(', ') : '0%';
  const sampleAyLabel = getGiftSampleAyLabel(giftDate, lang);

  return (
    <div className="space-y-5" data-testid="gift-stage-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
            {isBn ? 'দান ও করের তথ্য' : 'Gift & tax information'}
          </h3>
          <p className="text-sm text-[#526880] dark:text-slate-400 m-0 mt-0.5">
            {isBn ? 'দানের বিবরণ লিখুন ও যাচাই করুন।' : 'Enter and review the details of the gift.'}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-[#eef4fc] dark:bg-blue-950/50 border border-[#cedded] dark:border-blue-800 text-sm font-mono font-semibold text-[#2358a5] dark:text-blue-200" data-testid="gift-stage2-ay-badge">
          {isBn ? 'নমুনা করবর্ষ:' : 'Sample AY:'} {sampleAyLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start" data-testid="gift-stage-2-fields">
        <AppTextField
          id="gift-tax-amount" type="text" label={isBn ? 'দানের পরিমাণ (৳)' : 'Gift amount (৳)'}
          value={giftAmountInput} placeholder="2500000" fullWidth sx={fieldSx}
          onChange={(e) => onChangeAmount(e.target.value)}
          error={Boolean(errors.giftAmount)}
          helperText={errors.giftAmount || (isBn ? 'বার্ষিক ২০,০০০ টাকা অব্যাহতি সীমা প্রযোজ্য' : 'Annual ৳20,000 exempt allowance applies')}
          required
          slotProps={{
            input: { startAdornment: <InputAdornment position="start"><span aria-hidden="true" className="font-semibold text-emerald-700 dark:text-emerald-400 select-none leading-none">৳</span></InputAdornment> },
            htmlInput: { inputMode: 'decimal', autoComplete: 'off', 'data-testid': 'gift-amount-input' },
          }}
        />
        <AppDatePicker
          label={isBn ? 'দানের তারিখ' : 'Date of gift'} value={giftDate} onChange={onChangeGiftDate}
          maxDate={getDhakaTodayYmd()} error={Boolean(errors.giftDate)} helperText={errors.giftDate || t('giftDateHelper')} required testId="gift-date-input"
        />
        <div className="sm:col-span-2">
          <AppTextArea
            id="gift-tax-remarks" label={isBn ? 'চালানের মন্তব্য (ঐচ্ছিক)' : 'Challan Remarks (optional)'} value={remarks} rows={2} fullWidth sx={fieldSx}
            onChange={(e) => onChangeRemarks(e.target.value)} placeholder={isBn ? 'ঐচ্ছিক চালান মন্তব্য' : 'Optional challan remarks'}
            error={Boolean(errors.remarks)} helperText={errors.remarks || `${getUnicodeCharCount(remarks)}/${GIFT_MAX_REMARKS_UNITS}`}
            slotProps={{ htmlInput: { 'data-testid': 'gift-remarks-input' } }}
          />
        </div>
      </div>

      <GiftTaxRoleExemptionControls
        donor={donor} donee={donee} relationship={relationship} relationshipTag={relationshipTag}
        declaredRole={declaredRole} claimExemption={claimExemption} fullSiblingConfirmed={fullSiblingConfirmed}
        exemptionConfirmChecked={exemptionConfirmChecked} exemptionState={resolvedExState} exemptionError={errors.exemption}
        mode={roleControlMode}
        onChangeDeclaredRole={onChangeDeclaredRole} onToggleClaimExemption={onToggleClaimExemption}
        onToggleFullSibling={onToggleFullSibling} onToggleConfirmChecked={onToggleConfirmChecked}
        onConfirmExemption={onConfirmExemption} onCancelExemption={onCancelExemption}
      />

      <div className="p-4 bg-[#f7faff] dark:bg-slate-900 rounded-xl border border-[#dbe3ef] dark:border-slate-700 border-l-[4px] border-l-[#8251b4] space-y-3 text-sm" data-testid="gift-illustrative-estimate">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <span className="font-bold text-[#17243c] dark:text-white block">
              {isBn ? 'উদাহরণমূলক প্রগতিশীল কর প্রাক্কলন' : 'Illustrative Progressive Gift Tax Estimate'}
            </span>
            <span className="text-sm text-[#526880] dark:text-slate-400 block">
              {isBn
                ? `অব্যাহতি সীমা: ৳ ${formatGiftTaka(GIFT_EXEMPT_ALLOWANCE)} · প্রকৃত অব্যাহতিপ্রাপ্ত: ৳ ${formatGiftTaka(calculation.actualExemptedAmount)} · করযোগ্য: ৳ ${formatGiftTaka(calculation.taxableAmount)} · হার: ${ratesText}`
                : `Allowance Limit: ৳ ${formatGiftTaka(GIFT_EXEMPT_ALLOWANCE)} · Actual Exempted: ৳ ${formatGiftTaka(calculation.actualExemptedAmount)} · Taxable: ৳ ${formatGiftTaka(calculation.taxableAmount)} · Rates: ${ratesText}`}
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
          <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={onBack} sx={{ minHeight: 45, borderRadius: '9px' }}>{t('back')}</AppButton>
          <AppButton actionType="primary" endIcon={<ArrowRight size={16} />} onClick={onNext} previewRestricted sx={{ minHeight: 45, px: 3, borderRadius: '9px', bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}>
            {isBn ? 'চূড়ান্ত পর্যালোচনায় এগিয়ে যান' : 'Continue to Final Preview'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
