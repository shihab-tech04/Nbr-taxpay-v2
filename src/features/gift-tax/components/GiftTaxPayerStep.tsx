import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PaymentRemarksField } from '../../../components/payments/PaymentRemarksField';
import { SignedInFacilitatorDetailsCard } from '../../../components/payments/SignedInFacilitatorDetailsCard';
import { AppButton } from '../../../design-system/buttons';
import { deriveGiftTaxPayerPresentation } from '../giftTaxPayerPresentation';
import type { GiftActualPayerInput } from '../giftTaxPayerValidation';
import { evaluateGiftExemptionState, type GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftFormErrors, GiftPartyRecord, GiftRelationship } from '../giftTaxTypes';
import { GiftTaxPayerFieldsSection } from './GiftTaxPayerFieldsSection';
import { GiftTaxRoleExemptionControls } from './GiftTaxRoleExemptionControls';

interface GiftTaxPayerStepProps {
  donor: GiftPartyRecord | null;
  donee: GiftPartyRecord | null;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  declaredRole?: GiftDeclaredRole;
  payer: GiftActualPayerInput;
  remarks: string;
  isAuthenticated?: boolean;
  accountUser?: { name: string; tin: string; phone: string; email: string };
  errors: GiftFormErrors;
  hideInlineFooter?: boolean;
  onChangeDeclaredRole?: (role: GiftDeclaredRole) => void;
  onChangePayerField: (field: keyof GiftActualPayerInput, val: string) => void;
  onChangeRemarks: (val: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export const GiftTaxPayerStep: React.FC<GiftTaxPayerStepProps> = (p) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const resolvedRole: GiftDeclaredRole = p.declaredRole ?? 'donor';
  const payerPresentation = deriveGiftTaxPayerPresentation({
    flowType: p.isAuthenticated ? 'account' : 'guest',
    role: resolvedRole,
    donor: p.donor,
    accountUser: p.accountUser ?? null,
    payer: p.payer,
  });

  return (
    <div className="space-y-5" data-testid="gift-tax-payer-stage" data-payer-mode={payerPresentation.mode}>
      <div>
        <h3 className="text-base font-bold text-citizen-text m-0">
          {resolvedRole === 'facilitator'
            ? (isBn ? 'সহায়তাকারীর ও মন্তব্যের তথ্য' : 'Facilitator & remarks details')
            : (isBn ? 'প্রকৃত পেমেন্টকারী ও মন্তব্য' : 'Actual payer & remarks')}
        </h3>
        <p className="text-sm text-citizen-muted m-0 mt-0.5">
          {isBn
            ? 'দাতার কর ক্রেডিট অপরিবর্তিত রেখে যিনি অর্থ পরিশোধ করছেন তাঁর তথ্য ও চালান মন্তব্য যাচাই করুন।'
            : 'Confirm the person submitting payment and optional challan remarks while preserving Donor tax-credit attribution.'}
        </p>
      </div>

      {p.onChangeDeclaredRole && (
        <GiftTaxRoleExemptionControls
          mode="role"
          donor={p.donor}
          donee={p.donee}
          relationship={p.relationship}
          relationshipTag={p.relationshipTag}
          declaredRole={resolvedRole}
          claimExemption={false}
          fullSiblingConfirmed={false}
          exemptionConfirmChecked={false}
          exemptionState={evaluateGiftExemptionState({
            donorTin: p.donor?.tin,
            doneeTin: p.donee?.tin,
            relationship: p.relationship,
            relationshipTag: p.relationshipTag,
            declaredRole: resolvedRole,
            claimExemption: false,
            fullSiblingConfirmed: false,
            exemptionConfirmationKey: '',
          })}
          onChangeDeclaredRole={p.onChangeDeclaredRole}
          onToggleClaimExemption={() => {}}
          onToggleFullSibling={() => {}}
          onToggleConfirmChecked={() => {}}
          onConfirmExemption={() => {}}
          onCancelExemption={() => {}}
        />
      )}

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

      <PaymentRemarksField
        id="gift-tax-final-remarks"
        language={lang}
        value={p.remarks}
        onChange={p.onChangeRemarks}
        rows={3}
        variant="card"
        externalError={p.errors.remarks ?? null}
        testId="gift-preview-remarks-section"
        inputTestId="gift-final-remarks-textarea"
        subLabel={isBn ? 'চালানের মন্তব্য (ঐচ্ছিক)' : 'Challan Remarks (optional)'}
        placeholder={isBn ? 'যেমন দানের দলিল বা পেমেন্ট রেফারেন্স' : 'e.g. Gift document or payment reference'}
      />

      <div className="p-3.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200 text-sm leading-relaxed">
        {t('giftTaxDonorCreditNote')}
      </div>

      {!p.hideInlineFooter && (
        <div className="flex flex-wrap justify-between items-center gap-3 pt-1">
          <AppButton actionType="secondary" geometry="action" startIcon={<ArrowLeft size={15} />} onClick={p.onBack}>{t('back')}</AppButton>
          <AppButton actionType="primary" geometry="action" endIcon={<ArrowRight size={16} />} onClick={p.onNext} data-testid="gift-stage3-next-btn">
            {isBn ? 'চূড়ান্ত পর্যালোচনায় এগিয়ে যান' : 'Continue to Final Preview'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
