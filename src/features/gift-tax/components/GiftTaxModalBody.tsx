import React from 'react';
import { PaymentAccessStep } from '../../../components/payments/PaymentAccessStep';
import { SharedPaymentChannelStep } from '../../../components/payments/SharedPaymentChannelStep';
import { SharedPaymentResultStep } from '../../../components/payments/SharedPaymentResultStep';
import { buildSuggestedTinList } from '../../../shared/taxpayerDirectory';
import type { useGiftTaxFlow } from '../useGiftTaxFlow';
import { GiftTaxPartiesStep } from './GiftTaxPartiesStep';
import { GiftTaxPayerStep } from './GiftTaxPayerStep';
import { GiftTaxPreviewStep } from './GiftTaxPreviewStep';
import { GiftTaxSimulatedNoTaxView } from './GiftTaxSimulatedNoTaxView';
import { GiftTaxValuationStep } from './GiftTaxValuationStep';

interface GiftTaxModalBodyProps {
  flow: ReturnType<typeof useGiftTaxFlow>;
  accessActive: boolean;
  gateActive: boolean;
  isBn: boolean;
  onSignInToClaim: (txRef: string) => void;
}

export const GiftTaxModalBody: React.FC<GiftTaxModalBodyProps> = ({
  flow,
  accessActive,
  gateActive,
  isBn,
  onSignInToClaim,
}) => {
  const isZeroTax = flow.calculation.calculatedTax === 0;
  const showPreview = !gateActive && flow.step === 'stages' && (flow.stage === 4 || (flow.stage === 3 && isZeroTax));

  return (
    <>
      {accessActive && <PaymentAccessStep service="gift_tax" formId={flow.entry.accessFormId} loginFlow={flow.entry.loginFlow} />}
      {!gateActive && flow.seedRejected && (
        <div role="alert" className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300">
          {isBn ? 'অনুরোধকৃত দানকর লেনদেন বর্তমান অ্যাকাউন্টে অনুপলব্ধ।' : 'Requested Gift Tax record is unavailable for this account.'}
        </div>
      )}

      {!gateActive && flow.step === 'stages' && flow.stage === 1 && (
        <GiftTaxPartiesStep
          donor={flow.donor} donee={flow.donee} editingDonor={flow.editingParty.donor} editingDonee={flow.editingParty.donee}
          ownDonorLocked={flow.ownDonorLocked} declaredRole={flow.declaredRole}
          donorTinInput={flow.donorTinInput} doneeTinInput={flow.doneeTinInput}
          donorLookupResult={flow.donorLookupResult} doneeLookupResult={flow.doneeLookupResult}
          donorLookupError={flow.donorLookupError} doneeLookupError={flow.doneeLookupError}
          relationship={flow.relationship} relationshipTag={flow.relationshipTag} undoParty={flow.undoParty}
          errors={flow.errors} suggestedTins={buildSuggestedTinList(flow.beneficiaries)} hideInlineFooter
          onChangeDeclaredRole={flow.handleChangeDeclaredRole}
          onChangeDonorTin={(v) => { flow.setDonorTinInput(v); flow.setDonorLookupResult(null); flow.setDonorLookupError(''); }}
          onChangeDoneeTin={(v) => { flow.setDoneeTinInput(v); flow.setDoneeLookupResult(null); flow.setDoneeLookupError(''); }}
          onSearchDonor={flow.handleSearchDonor} onSearchDonee={flow.handleSearchDonee}
          onAddDonor={flow.handleAddDonor} onAddDonee={flow.handleAddDonee}
          onEditParty={flow.handleEditParty} onCancelEditParty={flow.handleCancelEditParty} onRemoveParty={flow.handleRemoveParty} onUndoRemove={flow.handleUndoRemove}
          onSelectRelationship={flow.handleSelectRelationship} onChangeRelationshipTag={flow.handleChangeRelationshipTag}
          onNext={flow.handleProceedStage1}
        />
      )}

      {!gateActive && flow.step === 'stages' && flow.stage === 2 && (
        <GiftTaxValuationStep
          donor={flow.donor} donee={flow.donee} relationship={flow.relationship} relationshipTag={flow.relationshipTag}
          declaredRole={flow.declaredRole} claimExemption={flow.claimExemption} fullSiblingConfirmed={flow.fullSiblingConfirmed}
          exemptionConfirmChecked={flow.exemptionConfirmChecked} exemptionState={flow.exemptionState}
          giftAmountInput={flow.giftAmountInput} giftDate={flow.giftDate}
          calculation={flow.calculation} errors={flow.errors} hideInlineFooter roleControlMode="exemption"
          onChangeAmount={(v) => { flow.setGiftAmountInput(v); if (flow.errors.giftAmount) flow.setErrors((p) => ({ ...p, giftAmount: undefined })); }}
          onChangeGiftDate={(v) => { flow.setGiftDate(v); if (flow.errors.giftDate) flow.setErrors((p) => ({ ...p, giftDate: undefined })); }}
          onChangeDeclaredRole={flow.handleChangeDeclaredRole} onToggleClaimExemption={flow.handleToggleClaimExemption}
          onToggleFullSibling={flow.handleToggleFullSibling} onToggleConfirmChecked={flow.setExemptionConfirmChecked}
          onConfirmExemption={flow.handleConfirmExemption} onCancelExemption={flow.handleCancelExemption}
          onBack={() => flow.setStage(1)} onNext={flow.handleProceedStage2}
        />
      )}

      {!gateActive && flow.step === 'stages' && flow.stage === 3 && !isZeroTax && (
        <GiftTaxPayerStep
          donor={flow.donor} donee={flow.donee} relationship={flow.relationship} relationshipTag={flow.relationshipTag}
          declaredRole={flow.declaredRole} payer={flow.payer} remarks={flow.remarks}
          isAuthenticated={flow.isAuthenticated} accountUser={flow.user} errors={flow.errors} hideInlineFooter
          onChangeDeclaredRole={flow.handleChangeDeclaredRole}
          onChangePayerField={flow.updatePayerField}
          onChangeRemarks={(v) => { flow.setRemarks(v); if (flow.errors.remarks) flow.setErrors((p) => ({ ...p, remarks: undefined })); }}
          onBack={() => flow.setStage(2)} onNext={flow.handleProceedStage3}
        />
      )}

      {showPreview && flow.donor && flow.donee && flow.relationship && (
        <GiftTaxPreviewStep
          donor={flow.donor} donee={flow.donee} relationship={flow.relationship} relationshipTag={flow.relationshipTag}
          giftDate={flow.giftDate} assessmentYear={flow.derivedAssessmentYear} declaredRole={flow.declaredRole} claimExemption={flow.claimExemption}
          remarks={flow.remarks} payer={flow.payer} isAuthenticated={flow.isAuthenticated} accountUser={flow.user}
          calculation={flow.calculation} submitError={flow.submitError} hideInlineFooter
          onEditParties={() => flow.setStage(1)} onEditValuation={() => flow.setStage(2)} onEditPayer={() => flow.setStage(3)}
          onBack={() => flow.setStage(isZeroTax ? 2 : 3)} onProceed={flow.handleProceedFromPreview}
        />
      )}

      {!gateActive && flow.step === 'SIMULATED_NO_TAX' && flow.donor && flow.donee && flow.relationship && (
        <GiftTaxSimulatedNoTaxView
          donor={flow.donor} donee={flow.donee} relationship={flow.relationship} relationshipTag={flow.relationshipTag}
          giftDate={flow.giftDate} assessmentYear={flow.derivedAssessmentYear} declaredRole={flow.declaredRole}
          remarks={flow.remarks} calculation={flow.calculation}
          onViewSampleCertificate={() => flow.setShowReceipt(true)}
          onBackToPreview={() => { flow.setStep('stages'); flow.setStage(3); }}
          onStartAnother={flow.resetWalkIn}
          onClose={flow.goDashboard}
        />
      )}

      {!gateActive && flow.step === 'channel' && (
        <SharedPaymentChannelStep
          hideInlineFooter
          testId="gift-tax-channel-step" channelMode={flow.channelMode} paymentChannel={flow.paymentChannel}
          totalAmount={flow.calculation.calculatedTax} itemCount={1}
          itemCountLabel={isBn ? `দাতা ${flow.donor?.name ?? ''} (পক্ষে), গ্রহীতা ${flow.donee?.name ?? ''} (মাধ্যমে) ও পরিশোধকারী ${flow.payer.payerName.trim() || ''} — Pay Now বা OTC ও মাধ্যম নির্বাচন করুন।` : `Select Pay Now or OTC and an explicit method for Donor ${flow.donor?.name ?? ''} (On Behalf Of) via ${flow.donee?.name ?? ''} (Through), paid by ${flow.payer.payerName.trim() || 'Actual Payer'}.`}
          channelError={flow.channelError} requireAcknowledgement acknowledged={flow.acknowledged}
          acknowledgementLabel={isBn ? 'আমি নিশ্চিত করছি যে দাতার নামে কর ক্রেডিট (On Behalf Of), গ্রহীতার (Through) এবং প্রকৃত পেমেন্টকারীর বিবরণ সঠিক ও এটি একটি উদাহরণমূলক প্রাক্কলন।' : 'I confirm Donor credit attribution (On Behalf Of: Donor), Donee (Through), Actual Payer details, and understand this is an illustrative prototype payment.'}
          acknowledgementError={flow.ackError} submitError={flow.submitError} isSubmitting={flow.isSubmitting}
          onChangeAcknowledged={(c) => { flow.setAcknowledged(c); if (c) flow.setAckError(''); }}
          onChangeChannelMode={flow.setChannelMode} onChangeChannel={flow.setPaymentChannel}
          onBack={() => { flow.setStep('stages'); flow.setStage(4); }} onConfirmPayment={flow.handleConfirmChannelPayment}
        />
      )}

      {!gateActive && flow.step === 'success' && flow.completedTx && (
        <SharedPaymentResultStep
          transaction={flow.completedTx} isAuthenticated={flow.isAuthenticated}
          onViewReceipt={() => flow.setShowReceipt(true)}
          onSignInToClaim={() => onSignInToClaim(flow.completedTx!.transactionRef)}
          onContinueWalkIn={flow.resetWalkIn} onReturnDashboard={flow.goDashboard}
        />
      )}
    </>
  );
};
