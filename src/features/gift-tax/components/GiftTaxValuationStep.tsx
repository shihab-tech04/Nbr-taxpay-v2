import React from 'react';
import { useTranslation } from 'react-i18next';
import InputAdornment from '@mui/material/InputAdornment';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppDatePicker, AppTextField, getDhakaTodayYmd } from '../../../design-system/forms';
import { evaluateGiftExemptionState, type EvaluatedGiftExemptionState, type GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftFormErrors, GiftPartyRecord, GiftRelationship } from '../giftTaxTypes';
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
  errors: GiftFormErrors;
  hideInlineFooter?: boolean;
  roleControlMode?: 'both' | 'exemption';
  onChangeAmount: (val: string) => void;
  onChangeGiftDate: (val: string) => void;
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
  giftAmountInput, giftDate, errors,
  hideInlineFooter = false, roleControlMode = 'both', onChangeAmount, onChangeGiftDate,
  onChangeDeclaredRole = () => {}, onToggleClaimExemption = () => {}, onToggleFullSibling = () => {},
  onToggleConfirmChecked = () => {}, onConfirmExemption = () => {}, onCancelExemption = () => {},
  onBack, onNext,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const fieldSx = { '& .MuiFormHelperText-root': { fontSize: '0.875rem' }, '& .MuiInputLabel-root': { fontSize: '0.875rem' } };
  const resolvedExState = exemptionState ?? evaluateGiftExemptionState({
    donorTin: donor?.tin, doneeTin: donee?.tin, relationship, relationshipTag,
    declaredRole, claimExemption, fullSiblingConfirmed, exemptionConfirmationKey: '',
  });

  return (
    <div className="space-y-5" data-testid="gift-stage-2">
      <div>
        <h3 className="text-base font-bold text-citizen-text dark:text-white m-0">
          {isBn ? 'দান ও করের তথ্য' : 'Gift & tax information'}
        </h3>
        <p className="text-sm text-citizen-muted dark:text-slate-400 m-0 mt-0.5">
          {isBn ? 'দানের বিবরণ লিখুন ও যাচাই করুন।' : 'Enter and review the details of the gift.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start" data-testid="gift-stage-2-fields">
        <AppDatePicker
          label={isBn ? 'দানের তারিখ' : 'Date of gift'} value={giftDate} onChange={onChangeGiftDate}
          maxDate={getDhakaTodayYmd()} error={Boolean(errors.giftDate)} helperText={errors.giftDate || t('giftDateHelper')} required testId="gift-date-input"
        />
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

      {!hideInlineFooter && (
        <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
          <AppButton actionType="secondary" geometry="action" startIcon={<ArrowLeft size={15} />} onClick={onBack}>{t('back')}</AppButton>
          <AppButton actionType="primary" geometry="action" endIcon={<ArrowRight size={16} />} onClick={onNext} previewRestricted>
            {isBn ? 'চূড়ান্ত পর্যালোচনায় এগিয়ে যান' : 'Continue to Final Preview'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
