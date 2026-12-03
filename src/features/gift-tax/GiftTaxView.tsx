import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Gift } from 'lucide-react';
import { PaymentAccessFooter, PaymentAccessStep } from '../../components/payments/PaymentAccessStep';
import { SharedPayTaxProgressiveModal } from '../../components/payments/SharedPayTaxProgressiveModal';
import { SharedPaymentChannelStep } from '../../components/payments/SharedPaymentChannelStep';
import { SharedPaymentResultStep } from '../../components/payments/SharedPaymentResultStep';
import { useApp } from '../../shared/AppContext';
import { buildSuggestedTinList } from '../../shared/taxpayerDirectory';
import { getGiftStepLabel } from './giftTaxFlowStateHelpers';
import { formatGiftTaka } from './giftTaxLogic';
import { GiftTaxModalFooter } from './components/GiftTaxModalFooter';
import { GiftTaxPartiesStep } from './components/GiftTaxPartiesStep';
import { GiftTaxPreviewStep } from './components/GiftTaxPreviewStep';
import { GiftTaxRightRailExtras } from './components/GiftTaxRightRailExtras';
import { GiftTaxSampleDialog } from './components/GiftTaxSampleDialog';
import { GiftTaxSimulatedNoTaxView } from './components/GiftTaxSimulatedNoTaxView';
import { GiftTaxValuationStep } from './components/GiftTaxValuationStep';
import { useGiftTaxFlow } from './useGiftTaxFlow';

export const GiftTaxView: React.FC = () => {
  const { activeScope } = useApp();
  const location = useLocation();
  return <GiftTaxFlowContent key={`${activeScope}:${location.key}`} />;
};

const GiftTaxFlowContent: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const flow = useGiftTaxFlow();
  const gateActive = flow.entry.isEntryGateActive;
  const stepLabel = gateActive ? flow.entry.accessCopy.stepIndicator : getGiftStepLabel(flow.step, flow.stage, isBn);

  const handleModalBack = () => {
    if (flow.entry.handleEntryModalBack()) return;
    if (flow.step === 'channel' || flow.step === 'SIMULATED_NO_TAX') { flow.setStep('stages'); if (flow.step === 'SIMULATED_NO_TAX') flow.setStage(3); return; }
    if (flow.step === 'stages' && flow.stage > 1) { flow.setStage((flow.stage - 1) as 1 | 2); return; }
    flow.goDashboard();
  };
  const accessActive = flow.entry.entryMode === 'access';
  const canBack = flow.step !== 'success' && (gateActive ? flow.entry.canBackOnAccess : (flow.entry.canBackToOtherTax || flow.entry.canBackToEntry || flow.step === 'channel' || flow.step === 'SIMULATED_NO_TAX' || flow.stage > 1));
  const summaryLines = flow.stage >= 2 && flow.hasValidatedEstimate ? [
    { id: 'gift-value', label: isBn ? 'ঘোষিত দানের মূল্য' : 'Declared Gift Value', meta: flow.giftDate || undefined, amountText: `৳ ${formatGiftTaka(flow.calculation.giftAmount)}` },
    { id: 'gift-tax-est', label: isBn ? 'আনুমানিক দানকর' : 'Estimated Gift Tax', meta: isBn ? `প্রকৃত অব্যাহতি: ৳ ${formatGiftTaka(flow.calculation.actualExemptedAmount)}` : `Exempted: ৳ ${formatGiftTaka(flow.calculation.actualExemptedAmount)}`, amountText: `৳ ${formatGiftTaka(flow.calculation.calculatedTax)}` },
  ] : [];

  return (
    <>
      <SharedPayTaxProgressiveModal
        open
        disablePortal
        modalVariant={gateActive ? 'chooser' : flow.step === 'success' || flow.step === 'SIMULATED_NO_TAX' ? 'result' : 'embedded'}
        accentTone="gift"
        progressCurrent={!gateActive && flow.step === 'stages' ? flow.stage : undefined}
        progressTotal={3}
        showSummaryRail={!gateActive && flow.step === 'stages' && flow.stage < 3}
        showSummaryTotal={!gateActive && flow.step === 'stages' && flow.stage >= 2}
        hideLineItemsWhenCustom={false}
        onClose={flow.goDashboard}
        onBack={canBack ? handleModalBack : undefined}
        backLabel={flow.entry.backLabel}
        isDirty={!gateActive && flow.isDirty}
        dirtyCancelLabel={isBn ? 'বাতিল' : 'Cancel'}
        icon={accessActive ? undefined : <Gift className="text-[#8251b4]" size={20} />}
        helpGuideId="gift-tax"
        title={accessActive ? flow.entry.accessCopy.modalTitle : flow.step === 'success' ? (isBn ? 'পেমেন্টের ফলাফল' : 'Payment result') : flow.step === 'SIMULATED_NO_TAX' ? (isBn ? 'শূন্য-কর সিমুলেটেড পর্যালোচনা' : 'Simulated no-tax review') : flow.step === 'channel' ? (isBn ? 'পেমেন্ট চ্যানেল' : 'Payment channel') : flow.stage === 3 ? (isBn ? 'চূড়ান্ত পর্যালোচনা' : 'Final preview') : (isBn ? 'দানকর' : 'Gift tax')}
        subtitle={accessActive ? flow.entry.accessCopy.modalSubtitle : flow.isAuthenticated ? (isBn ? 'দানকর' : 'Gift tax') : (isBn ? 'ওয়াক-ইন পেমেন্ট' : 'Walk-in payment')}
        stepIndicator={stepLabel}
        summaryTitle={flow.stage === 1 ? (isBn ? 'এই পেমেন্টের দাতা ও গ্রহীতা' : 'Donor & Donee in this Payment') : (isBn ? 'পেমেন্ট সারসংক্ষেপ' : 'Payment summary')}
        summaryMetaBadges={flow.stage >= 2 ? [isBn ? 'খাত 0130 · দানকর' : 'Code 0130 · Gift Tax'] : []}
        summaryCustomContent={!gateActive && flow.step === 'stages' && flow.stage < 3 ? <GiftTaxRightRailExtras stage={flow.stage} donor={flow.donor} donee={flow.donee} relationship={flow.relationship} relationshipTag={flow.relationshipTag} giftDate={flow.giftDate} assessmentYear={flow.derivedAssessmentYear} declaredRole={flow.declaredRole} claimExemption={flow.claimExemption} ownDonorLocked={flow.ownDonorLocked} undoParty={flow.undoParty} calculation={flow.calculation} onEditParty={flow.handleEditParty} onRemoveParty={flow.handleRemoveParty} onUndoRemove={flow.handleUndoRemove} /> : undefined}
        mobileSummaryExtra={!gateActive && flow.step === 'stages' && flow.stage === 2 ? (
          <div data-testid="gift-mobile-assessment-year" className="flex items-center justify-between gap-2 text-sm">
            <span className="text-[#586b84] dark:text-slate-400">{isBn ? 'করবর্ষ' : 'Assessment year'}</span>
            <output className="font-mono font-semibold text-[#17243c] dark:text-white">{flow.derivedAssessmentYear ?? (isBn ? 'উপলব্ধ নয়' : 'Unavailable')}</output>
          </div>
        ) : undefined}
        summaryLines={summaryLines}
        summaryEmptyText={flow.stage === 1 ? (isBn ? 'দাতা ও গ্রহীতা যোগ করুন।' : 'No donor or donee added') : (isBn ? 'আনুমানিক কর দেখতে বৈধ দানের পরিমাণ লিখুন।' : 'Enter gift amount to preview estimate.')}
        summaryTotalLabel={isBn ? 'আনুমানিক দানকর' : 'Estimated Gift Tax'}
        summaryTotalAmount={flow.completedTx?.totalAmount ?? flow.calculation.calculatedTax}
        summaryTotalValidated={flow.hasValidatedEstimate}
        summaryFooterNote={t('giftTaxNonStatutoryDisclaimer')}
        footerActions={accessActive ? (
          <PaymentAccessFooter service="gift_tax" formId={flow.entry.accessFormId} step={flow.entry.loginFlow.step} isSubmitting={flow.entry.loginFlow.isSubmitting} isAuthenticated={flow.isAuthenticated} onContinueWalkIn={flow.entry.continueAsWalkIn} />
        ) : gateActive ? undefined : (
          <GiftTaxModalFooter step={flow.step} stage={flow.stage} isZeroTax={flow.calculation.calculatedTax === 0} onBackStage={() => flow.setStage((flow.stage - 1) as 1 | 2)} onProceedStage1={flow.handleProceedStage1} onProceedStage2={flow.handleProceedStage2} onProceedFromPreview={flow.handleProceedFromPreview} />
        )}
      >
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
            giftAmountInput={flow.giftAmountInput} giftDate={flow.giftDate} remarks={flow.remarks}
            calculation={flow.calculation} errors={flow.errors} hideInlineFooter roleControlMode="exemption"
            onChangeAmount={(v) => { flow.setGiftAmountInput(v); if (flow.errors.giftAmount) flow.setErrors((p) => ({ ...p, giftAmount: undefined })); }}
            onChangeGiftDate={(v) => { flow.setGiftDate(v); if (flow.errors.giftDate) flow.setErrors((p) => ({ ...p, giftDate: undefined })); }}
            onChangeRemarks={(v) => { flow.setRemarks(v); if (flow.errors.remarks) flow.setErrors((p) => ({ ...p, remarks: undefined })); }}
            onChangeDeclaredRole={flow.handleChangeDeclaredRole} onToggleClaimExemption={flow.handleToggleClaimExemption}
            onToggleFullSibling={flow.handleToggleFullSibling} onToggleConfirmChecked={flow.setExemptionConfirmChecked}
            onConfirmExemption={flow.handleConfirmExemption} onCancelExemption={flow.handleCancelExemption}
            onBack={() => flow.setStage(1)} onNext={flow.handleProceedStage2}
          />
        )}

        {!gateActive && flow.step === 'stages' && flow.stage === 3 && flow.donor && flow.donee && flow.relationship && (
          <GiftTaxPreviewStep
            donor={flow.donor} donee={flow.donee} relationship={flow.relationship} relationshipTag={flow.relationshipTag}
            giftDate={flow.giftDate} assessmentYear={flow.derivedAssessmentYear} declaredRole={flow.declaredRole} claimExemption={flow.claimExemption}
            remarks={flow.remarks} payer={flow.payer} isAuthenticated={flow.isAuthenticated} accountUser={flow.user} errors={flow.errors} calculation={flow.calculation}
            submitError={flow.submitError} hideInlineFooter
            onChangeRemarks={(v) => { flow.setRemarks(v); if (flow.errors.remarks) flow.setErrors((p) => ({ ...p, remarks: undefined })); }}
            onChangePayerField={flow.updatePayerField}
            onEditParties={() => flow.setStage(1)} onEditValuation={() => flow.setStage(2)}
            onBack={() => flow.setStage(2)} onProceed={flow.handleProceedFromPreview} onClosePreview={flow.goDashboard}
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
            testId="gift-tax-channel-step" channelMode={flow.channelMode} paymentChannel={flow.paymentChannel}
            totalAmount={flow.calculation.calculatedTax} itemCount={1}
            itemCountLabel={isBn ? `দাতা ${flow.donor?.name ?? ''} (পক্ষে), গ্রহীতা ${flow.donee?.name ?? ''} (মাধ্যমে) ও পরিশোধকারী ${flow.payer.payerName.trim() || ''} — Pay Now বা OTC ও মাধ্যম নির্বাচন করুন।` : `Select Pay Now or OTC and an explicit method for Donor ${flow.donor?.name ?? ''} (On Behalf Of) via ${flow.donee?.name ?? ''} (Through), paid by ${flow.payer.payerName.trim() || 'Actual Payer'}.`}
            channelError={flow.channelError} requireAcknowledgement acknowledged={flow.acknowledged}
            acknowledgementLabel={isBn ? 'আমি নিশ্চিত করছি যে দাতার নামে কর ক্রেডিট (On Behalf Of), গ্রহীতার (Through) এবং প্রকৃত পেমেন্টকারীর বিবরণ সঠিক ও এটি একটি উদাহরণমূলক প্রাক্কলন।' : 'I confirm Donor credit attribution (On Behalf Of: Donor), Donee (Through), Actual Payer details, and understand this is an illustrative prototype payment.'}
            acknowledgementError={flow.ackError} submitError={flow.submitError} isSubmitting={flow.isSubmitting}
            onChangeAcknowledged={(c) => { flow.setAcknowledged(c); if (c) flow.setAckError(''); }}
            onChangeChannelMode={flow.setChannelMode} onChangeChannel={flow.setPaymentChannel}
            onBack={() => flow.setStep('stages')} onConfirmPayment={flow.handleConfirmChannelPayment}
          />
        )}

        {!gateActive && flow.step === 'success' && flow.completedTx && (
          <SharedPaymentResultStep
            transaction={flow.completedTx} isAuthenticated={flow.isAuthenticated}
            onViewReceipt={() => flow.setShowReceipt(true)}
            onSignInToClaim={() => navigate(`/login?returnTo=${encodeURIComponent(`/history?claimRef=${flow.completedTx!.transactionRef}`)}`)}
            onContinueWalkIn={flow.resetWalkIn} onReturnDashboard={flow.goDashboard}
          />
        )}
      </SharedPayTaxProgressiveModal>

      <GiftTaxSampleDialog
        open={!gateActive && Boolean(flow.showReceipt && (flow.step === 'SIMULATED_NO_TAX' || (flow.step === 'success' && flow.completedTx)))}
        language={flow.lang}
        kind={flow.step === 'SIMULATED_NO_TAX' ? 'zero-review' : 'payment-review'}
        donor={flow.donor} donee={flow.donee} relationship={flow.relationship} relationshipTag={flow.relationshipTag}
        giftDate={flow.giftDate} assessmentYear={flow.derivedAssessmentYear} declaredRole={flow.declaredRole}
        claimExemption={flow.claimExemption} remarks={flow.remarks} calculation={flow.calculation}
        sampleReference={flow.completedTx?.transactionRef} onClose={() => flow.setShowReceipt(false)}
      />
    </>
  );
};
