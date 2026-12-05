import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Gift } from 'lucide-react';
import { PaymentAccessFooter } from '../../components/payments/PaymentAccessStep';
import { SharedPayTaxProgressiveModal } from '../../components/payments/SharedPayTaxProgressiveModal';
import { useApp } from '../../shared/AppContext';
import { getGiftStepLabel } from './giftTaxFlowStateHelpers';
import { giftStageNumberForKey, resolveGiftStageKey } from './giftTaxJourney';
import { formatGiftTaka } from './giftTaxLogic';
import { GiftTaxModalBody } from './components/GiftTaxModalBody';
import { GiftTaxModalFooter } from './components/GiftTaxModalFooter';
import { GiftTaxRightRailExtras } from './components/GiftTaxRightRailExtras';
import { GiftTaxSampleDialog } from './components/GiftTaxSampleDialog';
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
  const isZeroTax = flow.calculation.calculatedTax === 0;
  const stageKey = resolveGiftStageKey(flow.stage, isZeroTax);
  const stepLabel = gateActive ? flow.entry.accessCopy.stepIndicator : getGiftStepLabel(flow.step, flow.stage, isBn, flow.totalStages);

  const handleModalBack = () => {
    if (flow.entry.handleEntryModalBack()) return;
    if (flow.step === 'channel') { flow.setStep('stages'); flow.setStage(giftStageNumberForKey('preview', isZeroTax)); return; }
    if (flow.step === 'SIMULATED_NO_TAX') { flow.setStep('stages'); flow.setStage(giftStageNumberForKey('preview', true)); return; }
    if (flow.step === 'stages' && stageKey !== 'parties') { flow.handleBackStage(); return; }
    flow.goDashboard();
  };

  const accessActive = flow.entry.entryMode === 'access';
  const canBack = flow.step !== 'success' && (gateActive ? flow.entry.canBackOnAccess : (flow.entry.canBackToOtherTax || flow.entry.canBackToEntry || flow.step === 'channel' || flow.step === 'SIMULATED_NO_TAX' || stageKey !== 'parties'));
  const summaryLines = flow.stage >= 2 && flow.hasValidatedEstimate ? [
    { id: 'gift-value', label: isBn ? 'ঘোষিত দানের মূল্য' : 'Declared Gift Value', meta: flow.giftDate || undefined, amountText: `৳ ${formatGiftTaka(flow.calculation.giftAmount)}` },
    { id: 'gift-tax-est', label: isBn ? 'আনুমানিক দানকর' : 'Estimated Gift Tax', meta: isBn ? `প্রকৃত অব্যাহতি: ৳ ${formatGiftTaka(flow.calculation.actualExemptedAmount)}` : `Exempted: ৳ ${formatGiftTaka(flow.calculation.actualExemptedAmount)}`, amountText: `৳ ${formatGiftTaka(flow.calculation.calculatedTax)}` },
  ] : [];

  const isPreviewStage = stageKey === 'preview';
  const modalTitle = accessActive
    ? flow.entry.accessCopy.modalTitle
    : flow.step === 'success' ? (isBn ? 'পেমেন্টের ফলাফল' : 'Payment result')
      : flow.step === 'SIMULATED_NO_TAX' ? (isBn ? 'শূন্য-কর সিমুলেটেড পর্যালোচনা' : 'Simulated no-tax review')
        : flow.step === 'channel' ? (isBn ? 'পেমেন্ট চ্যানেল' : 'Payment channel')
          : isPreviewStage ? (isBn ? 'চূড়ান্ত পর্যালোচনা' : 'Final preview')
            : stageKey === 'payer' ? ((flow.declaredRole === 'facilitator' || flow.isAuthenticated) ? (isBn ? 'সহায়তাকারীর ও মন্তব্যের তথ্য' : 'Facilitator & remarks details') : (isBn ? 'প্রকৃত পেমেন্টকারী ও মন্তব্য' : 'Actual payer & remarks'))
              : (isBn ? 'দানকর' : 'Gift tax');

  const footerActions = accessActive ? (
    <PaymentAccessFooter service="gift_tax" formId={flow.entry.accessFormId} step={flow.entry.loginFlow.step} isSubmitting={flow.entry.loginFlow.isSubmitting} isAuthenticated={flow.isAuthenticated} onContinueWalkIn={flow.entry.continueAsWalkIn} />
  ) : gateActive || flow.step === 'success' || flow.step === 'SIMULATED_NO_TAX' ? undefined : (
    <GiftTaxModalFooter
      step={flow.step} stage={flow.stage} isZeroTax={isZeroTax} isAuthenticated={flow.isAuthenticated} declaredRole={flow.declaredRole}
      isSubmitting={flow.isSubmitting} submitError={flow.submitError}
      onBackStage={flow.handleBackStage}
      onProceedStage1={flow.handleProceedStage1} onProceedStage2={flow.handleProceedStage2} onProceedStage3={flow.handleProceedStage3}
      onProceedFromPreview={flow.handleProceedFromPreview}
      onBackChannel={() => { flow.setStep('stages'); flow.setStage(giftStageNumberForKey('preview', isZeroTax)); }}
      onConfirmChannel={flow.handleConfirmChannelPayment}
    />
  );

  return (
    <>
      <SharedPayTaxProgressiveModal
        open
        disablePortal
        modalVariant={gateActive ? 'chooser' : flow.step === 'success' || flow.step === 'SIMULATED_NO_TAX' ? 'result' : 'embedded'}
        accentTone="gift"
        progressCurrent={!gateActive && flow.step === 'stages' ? flow.stage : undefined}
        progressTotal={flow.totalStages}
        showSummaryRail={!gateActive && flow.step === 'stages' && flow.stage <= 2}
        showSummaryTotal={!gateActive && flow.step === 'stages' && flow.stage >= 2}
        hideLineItemsWhenCustom={false}
        onClose={flow.goDashboard}
        onBack={canBack ? handleModalBack : undefined}
        backLabel={flow.entry.backLabel}
        isDirty={!gateActive && flow.isDirty}
        dirtyCancelLabel={isBn ? 'বাতিল' : 'Cancel'}
        icon={accessActive ? undefined : <Gift className="text-citizen-gift" size={20} />}
        helpGuideId="gift-tax"
        title={modalTitle}
        subtitle={accessActive ? flow.entry.accessCopy.modalSubtitle : flow.isAuthenticated ? (isBn ? 'দানকর' : 'Gift tax') : (isBn ? 'ওয়াক-ইন পেমেন্ট' : 'Walk-in payment')}
        stepIndicator={stepLabel}
        summaryTitle={flow.stage === 1 ? (isBn ? 'এই পেমেন্টের দাতা ও গ্রহীতা' : 'Donor & Donee in this Payment') : (isBn ? 'পেমেন্ট সারসংক্ষেপ' : 'Payment summary')}
        summaryMetaBadges={flow.stage >= 2 ? [isBn ? 'খাত 0130 · দানকর' : 'Code 0130 · Gift Tax'] : []}
        summaryCustomContent={!gateActive && flow.step === 'stages' && flow.stage <= 2 ? <GiftTaxRightRailExtras stage={flow.stage as 1 | 2} donor={flow.donor} donee={flow.donee} relationship={flow.relationship} relationshipTag={flow.relationshipTag} giftDate={flow.giftDate} assessmentYear={flow.derivedAssessmentYear} declaredRole={flow.declaredRole} claimExemption={flow.claimExemption} ownDonorLocked={flow.ownDonorLocked} undoParty={flow.undoParty} calculation={flow.calculation} onEditParty={flow.handleEditParty} onRemoveParty={flow.handleRemoveParty} onUndoRemove={flow.handleUndoRemove} /> : undefined}
        mobileSummaryExtra={!gateActive && flow.step === 'stages' && flow.stage === 2 ? (
          <div data-testid="gift-mobile-assessment-year" className="flex items-center justify-between gap-2 text-sm">
            <span className="text-citizen-muted">{isBn ? 'করবর্ষ' : 'Assessment year'}</span>
            <output className="font-mono font-semibold text-citizen-text">{flow.derivedAssessmentYear ?? (isBn ? 'উপলব্ধ নয়' : 'Unavailable')}</output>
          </div>
        ) : undefined}
        summaryLines={summaryLines}
        summaryEmptyText={flow.stage === 1 ? (isBn ? 'কোনো দাতা বা গ্রহীতা যোগ করা হয়নি' : 'No donor or donee added') : (isBn ? 'আনুমানিক কর দেখতে বৈধ দানের পরিমাণ লিখুন।' : 'Enter gift amount to preview estimate.')}
        summaryTotalLabel={isBn ? 'আনুমানিক দানকর' : 'Estimated Gift Tax'}
        summaryTotalAmount={flow.completedTx?.totalAmount ?? flow.calculation.calculatedTax}
        summaryTotalValidated={flow.hasValidatedEstimate}
        summaryFooterNote={t('giftTaxNonStatutoryDisclaimer')}
        footerActions={footerActions}
      >
        <GiftTaxModalBody
          flow={flow}
          accessActive={accessActive}
          gateActive={gateActive}
          isBn={isBn}
          onSignInToClaim={(txRef) => navigate(`/login?returnTo=${encodeURIComponent(`/history?claimRef=${txRef}`)}`)}
        />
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
