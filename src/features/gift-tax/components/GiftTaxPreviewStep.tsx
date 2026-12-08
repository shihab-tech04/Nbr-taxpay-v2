import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CheckCircle, Pencil } from 'lucide-react';
import {
  PaymentReviewDetails,
  PaymentReviewTotal,
} from '../../../components/payments/PaymentPreviewSections';
import { SignedInFacilitatorDetailsCard } from '../../../components/payments/SignedInFacilitatorDetailsCard';
import { AppButton } from '../../../design-system/buttons';
import { AppAlert } from '../../../design-system/feedback';
import { maskTinForDisplay } from '../../../design-system/forms';
import { AppUnifiedPreviewTable } from '../../../design-system/tables';
import { formatGiftTaka } from '../giftTaxLogic';
import { deriveGiftTaxPayerPresentation } from '../giftTaxPayerPresentation';
import type { GiftActualPayerInput } from '../giftTaxPayerValidation';
import type { GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from '../giftTaxTypes';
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
  calculation: GiftTaxCalculation;
  submitError?: string;
  hideInlineFooter?: boolean;
  onEditParties: () => void;
  onEditValuation: () => void;
  onEditPayer?: () => void;
  onBack: () => void;
  onProceed: () => void;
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
  const payerTitle = resolvedRole === 'facilitator'
    ? (isBn ? 'সহায়তাকারীর তথ্য' : 'Facilitator Details')
    : (isBn ? 'পরিশোধকারীর তথ্য' : 'Payer Details');

  return (
    <div className="space-y-5" data-testid={isZeroTax ? 'gift-stage-3' : 'gift-stage-4'}>
      {p.submitError ? <AppAlert severity="error" data-testid="payment-submit-error">{p.submitError}</AppAlert> : null}

      <PaymentReviewDetails
        language={lang}
        actions={
          <>
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditParties} data-testid="gift-edit-parties-btn">
              {isBn ? 'দাতা / গ্রহীতা' : 'Donor / Donee'}
            </AppButton>
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditValuation} data-testid="gift-edit-valuation-btn">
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
          label={isBn ? 'আনুমানিক দানকরের মোট (সরকারি দায় নয়):' : 'Estimated Gift Tax total (Illustrative, Not Official):'}
          formattedValue={`৳ ${formatGiftTaka(p.calculation.calculatedTax)}`}
          amountTestId="gift-preview-tax-total"
          inWordsTestId="gift-preview-total-in-words"
        />
      </PaymentReviewDetails>

      {!isZeroTax && (
        <div className="space-y-4" data-testid="gift-preview-payer-summary" data-payer-mode={payerPresentation.mode}>
          {p.isAuthenticated && p.accountUser ? (
            <SignedInFacilitatorDetailsCard
              name={payerPresentation.facilitatorAccountDetails?.name || p.accountUser.name}
              tin={p.accountUser.tin}
              mobile={payerPresentation.displayMobile || p.accountUser.phone}
              email={p.accountUser.email}
              restoredPaymentEmail={p.payer.payerEmail}
              facilitator={resolvedRole === 'facilitator'}
              headerRight={p.onEditPayer ? (
                <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditPayer} data-testid="gift-edit-payer-btn">
                  {t('edit')}
                </AppButton>
              ) : undefined}
            />
          ) : (
            <section className="rounded-xl border border-citizen-border bg-citizen-surface overflow-hidden">
              <div className="min-h-12 px-4 py-2.5 bg-citizen-surface-subtle border-b border-citizen-border flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-citizen-text m-0">{payerTitle}</h3>
                {p.onEditPayer && (
                  <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditPayer} data-testid="gift-edit-payer-btn">
                    {t('edit')}
                  </AppButton>
                )}
              </div>
              <AppUnifiedPreviewTable variant="kv" testId="gift-preview-payer-table" ariaLabel={payerTitle}>
                <tbody>
                  <tr><th scope="row">{isBn ? 'প্রকৃত পেমেন্টকারীর নাম' : 'Actual Payer Name'}</th><td>{p.payer.payerName.trim() || '—'}</td></tr>
                  <tr><th scope="row">{isBn ? 'রসিদ মোবাইল নম্বর' : 'Receipt Mobile'}</th><td className="font-mono">{p.payer.payerMobile.trim() || '—'}</td></tr>
                  <tr><th scope="row">{isBn ? 'ইমেইল ঠিকানা' : 'Email Address'}</th><td>{p.payer.payerEmail.trim() || (isBn ? 'প্রদান করা হয়নি' : 'Not provided')}</td></tr>
                  {p.payer.payerTin.trim() && <tr><th scope="row">{isBn ? 'পেমেন্টকারীর টিআইএন' : 'Payer TIN'}</th><td className="font-mono">{maskTinForDisplay(p.payer.payerTin)}</td></tr>}
                  {p.payer.payerReference.trim() && <tr><th scope="row">{isBn ? 'রেফারেন্স' : 'Reference'}</th><td className="break-words">{p.payer.payerReference}</td></tr>}
                </tbody>
              </AppUnifiedPreviewTable>
            </section>
          )}

          {p.remarks.length > 0 && (
            <section className="rounded-xl border border-citizen-border bg-citizen-surface overflow-hidden" data-testid="gift-preview-remarks-section">
              <AppUnifiedPreviewTable variant="kv" testId="gift-preview-remarks-table" ariaLabel={isBn ? 'চালানের মন্তব্য' : 'Challan Remarks'}>
                <tbody>
                  <tr>
                    <th scope="row">{isBn ? 'চালানের মন্তব্য' : 'Challan Remarks'}</th>
                    <td data-testid="gift-preview-remarks" className="whitespace-pre-wrap break-words">{p.remarks}</td>
                  </tr>
                </tbody>
              </AppUnifiedPreviewTable>
            </section>
          )}
        </div>
      )}

      <div className="p-3.5 rounded-xl border border-citizen-border bg-citizen-status-warning-bg text-citizen-status-warning text-sm leading-relaxed">
        {t('giftTaxDonorCreditNote')}
      </div>

      {isZeroTax && (
        <AppAlert severity="info" data-testid="gift-zero-tax-notice">
          {p.calculation.exemptionApplied
            ? isBn
              ? `নিশ্চিতকৃত নিকট-পরিবার অব্যাহতি প্রয়োগ হওয়ায় প্রকৃত অব্যাহতিপ্রাপ্ত পরিমাণ ৳ ${formatGiftTaka(p.calculation.actualExemptedAmount)} এবং প্রাক্কলিত কর ৳ ০। শূন্য-কর পর্যালোচনায় কোনো পেমেন্ট মাধ্যম বা আর্থিক রেকর্ড তৈরি হবে না।`
              : `Confirmed close-family exemption applied (actual exempted amount: ৳ ${formatGiftTaka(p.calculation.actualExemptedAmount)}; ৳0 estimated tax). Reviewing the zero-tax summary requires no acknowledgement or payment channel and creates no financial record.`
            : isBn
              ? 'ঘোষিত দানের মূল্য ২০,০০০ টাকার অব্যাহতি সীমার মধ্যে রয়েছে (প্রাক্কলিত কর ৳ ০)। শূন্য-কর পর্যালোচনায় কোনো সম্মতি, পেমেন্ট মাধ্যম বা আর্থিক রেকর্ড তৈরি হবে না।'
              : 'Declared gift value falls within the ৳20,000 exempt allowance (৳0 estimated tax). Reviewing the zero-tax summary requires no acknowledgement or payment channel and creates no financial record.'}
        </AppAlert>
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
