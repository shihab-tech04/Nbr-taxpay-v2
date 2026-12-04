import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { ArrowLeft, ArrowRight, CheckCircle, Pencil } from 'lucide-react';
import {
  PaymentReviewDetails,
  PaymentReviewTotal,
} from '../../../components/payments/PaymentPreviewSections';
import { PaymentRemarksField } from '../../../components/payments/PaymentRemarksField';
import { SignedInFacilitatorDetailsCard } from '../../../components/payments/SignedInFacilitatorDetailsCard';
import { AppButton } from '../../../design-system/buttons';
import { formatGiftTaka } from '../giftTaxLogic';
import { deriveGiftTaxPayerPresentation } from '../giftTaxPayerPresentation';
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
  const resolvedRole: GiftDeclaredRole = p.declaredRole ?? 'donor';
  const payerPresentation = deriveGiftTaxPayerPresentation({
    flowType: p.isAuthenticated ? 'account' : 'guest',
    role: resolvedRole,
    donor: p.donor,
    accountUser: p.accountUser ?? null,
    payer: p.payer,
  });

  return (
    <div className="space-y-5" data-testid="gift-stage-3">
      {p.submitError ? <Alert severity="error" data-testid="payment-submit-error">{p.submitError}</Alert> : null}

      <PaymentReviewDetails
        language={lang}
        actions={
          <>
            <AppButton
              actionType="secondary"
              surface="outlined"
              size="small"
              startIcon={<Pencil size={13} />}
              onClick={p.onEditParties}
              data-testid="gift-edit-parties-btn"
            >
              {isBn ? 'দাতা / গ্রহীতা' : 'Donor / Donee'}
            </AppButton>
            <AppButton
              actionType="secondary"
              surface="outlined"
              size="small"
              startIcon={<Pencil size={13} />}
              onClick={p.onEditValuation}
              data-testid="gift-edit-valuation-btn"
            >
              {isBn ? 'দান ও পরিমাণ' : 'Gift & amount'}
            </AppButton>
          </>
        }
      >
        <GiftTaxPreviewTable
          donor={p.donor}
          donee={p.donee}
          relationship={p.relationship}
          relationshipTag={p.relationshipTag}
          giftDate={p.giftDate}
          assessmentYear={p.assessmentYear}
          declaredRole={resolvedRole}
          claimExemption={Boolean(p.claimExemption)}
          calculation={p.calculation}
        />

        <PaymentReviewTotal
          language={lang}
          amount={p.calculation.calculatedTax}
          label={
            isBn
              ? 'আনুমানিক দানকরের মোট (সরকারি দায় নয়):'
              : 'Estimated Gift Tax total (Illustrative, Not Official):'
          }
          formattedValue={`৳ ${formatGiftTaka(p.calculation.calculatedTax)}`}
          amountTestId="gift-preview-tax-total"
          inWordsTestId="gift-preview-total-in-words"
        />
      </PaymentReviewDetails>

      {!isZeroTax && (
        <div data-testid="gift-tax-payer-stage" data-payer-mode={payerPresentation.mode}>
          {p.isAuthenticated && p.accountUser ? (
            <SignedInFacilitatorDetailsCard
              name={payerPresentation.facilitatorAccountDetails?.name || p.accountUser.name}
              tin={p.accountUser.tin}
              mobile={payerPresentation.displayMobile || p.accountUser.phone}
              email={p.accountUser.email}
              restoredPaymentEmail={p.payer.payerEmail}
              facilitator={resolvedRole === 'facilitator'}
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

      <PaymentRemarksField
        id="gift-tax-final-remarks"
        language={lang}
        value={p.remarks}
        onChange={(nextVal) => p.onChangeRemarks?.(nextVal)}
        rows={3}
        variant="card"
        externalError={p.errors.remarks ?? null}
        testId="gift-preview-remarks-section"
        inputTestId="gift-final-remarks-textarea"
        subLabel={isBn ? 'চালানের মন্তব্য' : 'Challan Remarks'}
        placeholder={isBn ? 'যেমন দানের দলিল বা পেমেন্ট রেফারেন্স' : 'e.g. Gift document or payment reference'}
      />

      <div className="p-3.5 rounded-xl border border-[#e8ca91] bg-[#fff8ea] text-[#704719] dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200 text-sm leading-relaxed">
        {t('giftTaxDonorCreditNote')}
      </div>

      {isZeroTax && (
        <Alert severity="info" data-testid="gift-zero-tax-notice">
          {p.calculation.exemptionApplied
            ? isBn
              ? `নিশ্চিতকৃত নিকট-পরিবার অব্যাহতি প্রয়োগ হওয়ায় প্রকৃত অব্যাহতিপ্রাপ্ত পরিমাণ ৳ ${formatGiftTaka(p.calculation.actualExemptedAmount)} এবং প্রাক্কলিত কর ৳ ০। শূন্য-কর পর্যালোচনায় কোনো পেমেন্ট মাধ্যম বা আর্থিক রেকর্ড তৈরি হবে না।`
              : `Confirmed close-family exemption applied (actual exempted amount: ৳ ${formatGiftTaka(p.calculation.actualExemptedAmount)}; ৳0 estimated tax). Reviewing the zero-tax summary requires no acknowledgement or payment channel and creates no financial record.`
            : isBn
              ? 'ঘোষিত দানের মূল্য ২০,০০০ টাকার অব্যাহতি সীমার মধ্যে রয়েছে (প্রাক্কলিত কর ৳ ০)। শূন্য-কর পর্যালোচনায় কোনো সম্মতি, পেমেন্ট মাধ্যম বা আর্থিক রেকর্ড তৈরি হবে না।'
              : 'Declared gift value falls within the ৳20,000 exempt allowance (৳0 estimated tax). Reviewing the zero-tax summary requires no acknowledgement or payment channel and creates no financial record.'}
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
          <AppButton actionType="secondary" geometry="action" startIcon={<ArrowLeft size={15} />} onClick={p.onBack}>{t('back')}</AppButton>
          <AppButton
            actionType="primary"
            geometry="action"
            intent={isZeroTax ? 'confirm' : undefined}
            previewRestricted
            endIcon={isZeroTax ? <CheckCircle size={16} /> : <ArrowRight size={16} />}
            onClick={p.onProceed}
            data-testid="gift-proceed-channel-btn"
            sx={{ flex: '1 1 240px' }}
          >
            {isZeroTax
              ? isBn ? 'শূন্য-কর পর্যালোচনা দেখুন' : 'Review Simulated No-Tax Summary'
              : isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
