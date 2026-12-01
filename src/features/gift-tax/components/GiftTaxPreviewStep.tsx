import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { ArrowLeft, ArrowRight, CheckCircle, Pencil } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppTextArea } from '../../../design-system/forms';
import { amountInTakaWords } from '../../../components/payments/amountInWords';
import { SignedInFacilitatorDetailsCard } from '../../../components/payments/SignedInFacilitatorDetailsCard';
import { GIFT_MAX_REMARKS_UNITS, formatGiftTaka, getUnicodeCharCount } from '../giftTaxLogic';
import type { GiftActualPayerInput } from '../giftTaxPayerValidation';
import type { GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftFormErrors, GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from '../giftTaxTypes';
import { GiftTaxPayerFieldsSection } from './GiftTaxPayerFieldsSection';
import { GiftTaxPreviewTable } from './GiftTaxPreviewTable';

interface GiftTaxPreviewStepProps {
  donor: GiftPartyRecord;
  donee: GiftPartyRecord;
  relationship: GiftRelationship;
  relationshipTag: string;
  giftDate: string;
  assessmentYear?: string;
  declaredRole?: GiftDeclaredRole;
  claimExemption?: boolean;
  remarks: string;
  payer: GiftActualPayerInput;
  isAuthenticated?: boolean;
  accountUser?: { name: string; tin: string; phone: string; email: string };
  errors: GiftFormErrors;
  calculation: GiftTaxCalculation;
  submitError?: string;
  hideInlineFooter?: boolean;
  onChangeRemarks?: (val: string) => void;
  onChangePayerField: (field: keyof GiftActualPayerInput, val: string) => void;
  onEditParties: () => void;
  onEditValuation: () => void;
  onBack: () => void;
  onProceed: () => void;
  onClosePreview?: () => void;
}

export const GiftTaxPreviewStep: React.FC<GiftTaxPreviewStepProps> = (p) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const isZeroTax = p.calculation.calculatedTax === 0;
  const taxWords = amountInTakaWords(p.calculation.calculatedTax, lang);

  return (
    <div className="space-y-5" data-testid="gift-stage-3">
      {p.submitError && <Alert severity="error" data-testid="payment-submit-error">{p.submitError}</Alert>}

      <section className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="min-h-[48px] px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
            {isBn ? 'পেমেন্টের বিবরণ' : 'Payment details'}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditParties} data-testid="gift-edit-parties-btn">
              {isBn ? 'দাতা / গ্রহীতা' : 'Donor / Donee'}
            </AppButton>
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditValuation} data-testid="gift-edit-valuation-btn">
              {isBn ? 'দান ও পরিমাণ' : 'Gift & amount'}
            </AppButton>
          </div>
        </div>

        <GiftTaxPreviewTable
          donor={p.donor}
          donee={p.donee}
          relationship={p.relationship}
          relationshipTag={p.relationshipTag}
          giftDate={p.giftDate}
          assessmentYear={p.assessmentYear}
          declaredRole={p.declaredRole ?? 'donor'}
          claimExemption={Boolean(p.claimExemption)}
          calculation={p.calculation}
        />

        <div className="px-4 py-3.5 bg-[#fafbfc] dark:bg-slate-800/40 border-t border-[#e2e7ec] dark:border-slate-800 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#17243c] dark:text-slate-200">
              {isBn ? 'আনুমানিক দানকরের মোট (সরকারি দায় নয়):' : 'Estimated Gift Tax total (Illustrative, Not Official):'}
            </span>
            <strong className="text-xl font-bold font-mono text-[#6c3e9e] dark:text-purple-300" data-testid="gift-preview-tax-total">
              ৳ {formatGiftTaka(p.calculation.calculatedTax)}
            </strong>
          </div>
          {taxWords && <p className="text-sm text-[#66788c] dark:text-slate-400 m-0 text-right">{taxWords}</p>}
        </div>
      </section>

      {!isZeroTax && (
        <div data-testid="gift-tax-payer-stage">
          {p.isAuthenticated && p.accountUser ? (
            <SignedInFacilitatorDetailsCard
              name={p.accountUser.name}
              tin={p.accountUser.tin}
              mobile={p.payer.payerMobile || p.accountUser.phone}
              email={p.accountUser.email}
              restoredPaymentEmail={p.payer.payerEmail}
              facilitator={p.declaredRole === 'facilitator'}
            />
          ) : (
            <GiftTaxPayerFieldsSection
              payer={p.payer}
              errors={p.errors}
              onChange={p.onChangePayerField}
            />
          )}
        </div>
      )}

      <section className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden" data-testid="gift-preview-remarks-section">
        <div className="px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800 flex items-center justify-between gap-2">
          <label htmlFor="gift-tax-final-remarks" className="text-sm font-bold text-[#17243c] dark:text-white">
            {isBn ? 'পেমেন্টের মন্তব্য / ইনভয়েস রেফারেন্স' : 'Payment Remarks / Invoice Reference'}{' '}
            <span className="font-normal text-[#566982] dark:text-slate-400">{isBn ? '(ঐচ্ছিক)' : '(Optional)'}</span>
          </label>
          <span className="text-sm font-mono text-[#566982] dark:text-slate-400">{getUnicodeCharCount(p.remarks)}/{GIFT_MAX_REMARKS_UNITS}</span>
        </div>
        <div className="p-4 space-y-1.5">
          <AppTextArea
            id="gift-tax-final-remarks"
            rows={4}
            value={p.remarks}
            onChange={(e) => p.onChangeRemarks?.(e.target.value)}
            placeholder={isBn ? 'যেমন দানের দলিল বা পেমেন্ট রেফারেন্স' : 'e.g. Gift document or payment reference'}
            error={Boolean(p.errors.remarks)}
            helperText={p.errors.remarks || (isBn ? 'সর্বোচ্চ ৪৫০ অক্ষর (অক্ষত অবস্থায় সংরক্ষিত)' : 'Maximum 450 characters (exact text preserved)')}
            slotProps={{ htmlInput: { 'data-testid': 'gift-final-remarks-textarea', 'aria-label': isBn ? 'মন্তব্য' : 'Remarks' } }}
          />
        </div>
      </section>

      <div className="p-3.5 rounded-xl border border-[#e8ca91] bg-[#fff8ea] text-[#704719] dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200 text-sm leading-relaxed">
        {t('giftTaxDonorCreditNote')}
      </div>

      {isZeroTax && (
        <Alert severity="info" data-testid="gift-zero-tax-notice">
          {p.calculation.exemptionApplied
            ? (isBn
              ? `নিশ্চিতকৃত নিকট-পরিবার অব্যাহতি প্রয়োগ হওয়ায় প্রকৃত অব্যাহতিপ্রাপ্ত পরিমাণ ৳ ${formatGiftTaka(p.calculation.actualExemptedAmount)} এবং প্রাক্কলিত কর ৳ ০। শূন্য-কর পর্যালোচনায় কোনো পেমেন্ট মাধ্যম বা আর্থিক রেকর্ড তৈরি হবে না।`
              : `Confirmed close-family exemption applied (actual exempted amount: ৳ ${formatGiftTaka(p.calculation.actualExemptedAmount)}; ৳0 estimated tax). Reviewing the zero-tax summary requires no acknowledgement or payment channel and creates no financial record.`)
            : (isBn
              ? 'ঘোষিত দানের মূল্য ২০,০০০ টাকার অব্যাহতি সীমার মধ্যে রয়েছে (প্রাক্কলিত কর ৳ ০)। শূন্য-কর পর্যালোচনায় কোনো সম্মতি, পেমেন্ট মাধ্যম বা আর্থিক রেকর্ড তৈরি হবে না।'
              : 'Declared gift value falls within the ৳20,000 exempt allowance (৳0 estimated tax). Reviewing the zero-tax summary requires no acknowledgement or payment channel and creates no financial record.')}
        </Alert>
      )}

      {p.onClosePreview && (
        <div className="flex justify-start">
          <AppButton actionType="secondary" surface="ghost" size="small" onClick={p.onClosePreview} data-testid="gift-close-preview-btn">
            {isBn ? 'পর্যালোচনা বন্ধ করুন' : 'Close preview'}
          </AppButton>
        </div>
      )}

      {!p.hideInlineFooter && (
        <div className="flex flex-wrap justify-between items-center gap-3 pt-1">
          <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={p.onBack} sx={{ minHeight: 45, borderRadius: '9px' }}>{t('back')}</AppButton>
          <AppButton
            actionType="primary"
            intent={isZeroTax ? 'confirm' : undefined}
            previewRestricted
            endIcon={isZeroTax ? <CheckCircle size={16} /> : <ArrowRight size={16} />}
            onClick={p.onProceed}
            data-testid="gift-proceed-channel-btn"
            sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 240px', ...(isZeroTax ? {} : { bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }) }}
          >
            {isZeroTax
              ? (isBn ? 'শূন্য-কর পর্যালোচনা দেখুন' : 'Review Simulated No-Tax Summary')
              : (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel')}
          </AppButton>
        </div>
      )}
    </div>
  );
};
