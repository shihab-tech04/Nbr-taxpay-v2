import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Ship } from 'lucide-react';
import { ReceiptModal } from '../../components/ReceiptModal';
import { DraftConflictBanner } from '../../components/payments/DraftConflictBanner';
import { PaymentAccessFooter, PaymentAccessStep } from '../../components/payments/PaymentAccessStep';
import { SharedPayTaxProgressiveModal, type DesktopRailMode, type MobileSummaryMode } from '../../components/payments/SharedPayTaxProgressiveModal';
import { SharedPaymentChannelStep } from '../../components/payments/SharedPaymentChannelStep';
import { SharedPaymentResultStep } from '../../components/payments/SharedPaymentResultStep';
import { useApp } from '../../shared/AppContext';
import { TravelChannelReviewSummary } from './components/TravelChannelReviewSummary';
import { TravelDetailsStep } from './components/TravelDetailsStep';
import { TravelPassengerRail } from './components/TravelPassengerRail';
import { TravelPassengerStep } from './components/TravelPassengerStep';
import { TravelSummaryBreakdown } from './components/TravelSummaryBreakdown';
import { TravelTaxModalFooter } from './components/TravelTaxModalFooter';
import { TravelTaxPreviewStep } from './components/TravelTaxPreviewStep';
import { buildTravelSummaryBreakdown } from './travelSummaryUtils';
import { TRAVEL_TAX_ECONOMIC_CODE, TRAVEL_TAX_YEAR } from './travelTaxTypes';
import { useTravelTaxFlow } from './useTravelTaxFlow';

export const TravelTaxView: React.FC = () => {
  const { activeScope } = useApp();
  const location = useLocation();
  return <TravelTaxFlowContent key={`${activeScope}:${location.key}`} />;
};

const TravelTaxFlowContent: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const lang = isBn ? 'bn' : 'en';
  const navigate = useNavigate();
  const flow = useTravelTaxFlow();
  const gateActive = flow.entry.isEntryGateActive;

  const stepLabel = gateActive ? flow.entry.accessCopy.stepIndicator
    : flow.step === 'channel' ? (isBn ? 'পেমেন্ট মাধ্যম' : 'Payment channel')
      : flow.step === 'success' ? (isBn ? 'সম্পন্ন' : 'Complete')
        : isBn ? `ধাপ ${flow.stage} / ৩` : `Stage ${flow.stage} of 3`;

  const handleModalBack = () => {
    if (flow.entry.handleEntryModalBack()) return;
    if (flow.step === 'channel') { flow.setStep('stages'); return; }
    if (flow.step === 'stages' && flow.stage > 1) { flow.setStage((flow.stage - 1) as 1 | 2); return; }
    flow.goDashboard();
  };
  const accessActive = flow.entry.entryMode === 'access';
  const canBack = flow.step !== 'success' && (gateActive ? flow.entry.canBackOnAccess : (flow.entry.canBackToOtherTax || flow.entry.canBackToEntry || flow.step === 'channel' || flow.stage > 1));

  const isStage1 = !gateActive && flow.step === 'stages' && flow.stage === 1;
  const isStage2 = !gateActive && flow.step === 'stages' && flow.stage === 2;
  const isStage3 = !gateActive && flow.step === 'stages' && flow.stage === 3;
  const desktopRailMode: DesktopRailMode = isStage1 ? 'identity' : isStage2 ? 'calculation' : 'none';
  const mobileSummaryMode: MobileSummaryMode = isStage2 || isStage3 ? 'disclosure' : 'none';

  const summaryData = buildTravelSummaryBreakdown(flow.confirmedPassengers, flow.details, lang, flow.completedTx?.totalAmount);
  const calculationNode = (
    <TravelSummaryBreakdown
      data={summaryData}
      travelMode={flow.details.travelMode}
      passengerCount={flow.confirmedPassengers.length}
    />
  );

  return (
    <>
      <SharedPayTaxProgressiveModal
        open
        disablePortal
        modalVariant={gateActive ? 'chooser' : flow.step === 'success' ? 'result' : 'embedded'}
        accentTone="pay"
        progressCurrent={!gateActive && flow.step === 'stages' ? flow.stage : undefined}
        progressTotal={3}
        desktopRailMode={desktopRailMode}
        mobileSummaryMode={mobileSummaryMode}
        splitGridClass={isStage1 ? 'lg:grid-cols-[minmax(0,1.55fr)_minmax(270px,0.95fr)]' : undefined}
        disclosureKey={isStage2 ? 'travel-stage-2' : isStage3 ? 'travel-stage-3' : undefined}
        disclosureTitle={isBn ? 'পেমেন্টের হিসাব' : 'Payment calculation'}
        disclosureTotalText={summaryData.disclosureTotalText}
        disclosureContent={<div className="p-3.5">{calculationNode}</div>}
        fullHeightMobile={isStage1}
        onClose={flow.goDashboard}
        onBack={canBack ? handleModalBack : undefined}
        backLabel={flow.entry.backLabel}
        isDirty={!gateActive && flow.step !== 'success' && flow.isDirty}
        onSaveDraft={flow.isAuthenticated ? flow.handleSaveDraft : undefined}
        dirtyCancelLabel={isBn ? 'বাতিল' : 'Cancel'}
        icon={accessActive ? undefined : <Ship className="text-[#087992]" size={20} />}
        helpGuideId="travel-tax"
        title={accessActive ? flow.entry.accessCopy.modalTitle : (isBn ? 'ভ্রমণ কর' : 'Travel tax')}
        subtitle={accessActive ? flow.entry.accessCopy.modalSubtitle : t('travelTaxModalSubtitle')}
        stepIndicator={stepLabel}
        summaryTitle={isStage1 ? (isBn ? 'নিশ্চিত যাত্রী' : 'Confirmed passengers') : (isBn ? 'পেমেন্টের হিসাব' : 'Payment calculation')}
        summaryMetaBadges={isStage2 ? [`${t('travelTaxYearLabel')}: ${TRAVEL_TAX_YEAR}`, `${t('travelEconomicCodeLabel')}: ${TRAVEL_TAX_ECONOMIC_CODE}`] : []}
        summaryLines={[]}
        summaryEmptyText={isBn ? 'মূল্যায়ন শুরু করতে অন্তত একজন যাত্রী নিশ্চিত করুন।' : 'Confirm at least one passenger to preview assessment totals.'}
        summaryTotalLabel={t('totalPayable')}
        summaryTotalAmount={summaryData.totalAmount}
        summaryTotalValidated={summaryData.hasAnyCalculation}
        summaryPendingTotalText={summaryData.disclosureTotalText}
        showSummaryTotal={isStage2}
        hideLineItemsWhenCustom
        summaryCustomContent={
          isStage1 ? (
            <TravelPassengerRail
              confirmedPassengers={flow.confirmedPassengers}
              onEditConfirmed={flow.handleEditConfirmed}
              onRemoveConfirmed={flow.handleRemoveConfirmed}
            />
          ) : isStage2 ? calculationNode : undefined
        }
        footerActions={accessActive ? (
          <PaymentAccessFooter service="travel_tax" formId={flow.entry.accessFormId} step={flow.entry.loginFlow.step} isSubmitting={flow.entry.loginFlow.isSubmitting} isAuthenticated={flow.isAuthenticated} onContinueWalkIn={flow.entry.continueAsWalkIn} />
        ) : gateActive || flow.step === 'success' ? undefined : (
          <TravelTaxModalFooter
            step={flow.step} stage={flow.stage} isAuthenticated={flow.isAuthenticated}
            canProceedStage1={flow.confirmedPassengers.length > 0 && !flow.draft.medicalAssessment && !flow.entryOpen}
            totalAmount={flow.breakdown.totalAmount} isSubmitting={flow.isSubmitting} submitError={flow.submitError}
            onSaveDraft={flow.handleSaveDraft} onProceedStage1={flow.handleProceedFromPassengers}
            onProceedStage2={flow.handleProceedFromDetails} onProceedStage3={flow.handleProceedFromPreview}
            onBackChannel={() => flow.setStep('stages')} onConfirmChannel={flow.handleConfirmChannelPayment}
          />
        )}
      >
        {accessActive && <PaymentAccessStep service="travel_tax" formId={flow.entry.accessFormId} loginFlow={flow.entry.loginFlow} />}
        {!gateActive && (
          <DraftConflictBanner
            conflictDraft={flow.draftConflict} missingDraftConflict={flow.draftDeletedConflict}
            onReloadLatest={flow.reloadLatestConflictDraft} onOverwrite={flow.overwriteConflictDraft}
            onSaveAsNew={flow.overwriteConflictDraft} onDismiss={flow.dismissDraftConflict}
          />
        )}
        {isStage1 && (
          <TravelPassengerStep
            hideInlineFooter
            confirmedPassengers={flow.confirmedPassengers} draft={flow.draft} entryOpen={flow.entryOpen}
            editingId={flow.editingId} errors={flow.passengerErrors} routeSeedError={flow.routeSeedError}
            isAuthenticated={flow.isAuthenticated} taxpayerName={flow.user.name} taxpayerTin={flow.user.tin}
            onChangeDraft={(next) => { flow.setDraft(next); flow.setPassengerErrors({}); }}
            onCheckBdPassport={flow.handleCheckBdPassport} onConfirmPassenger={flow.handleConfirmPassenger}
            onOpenAddAnother={flow.handleOpenAddAnother} onCancelEntry={flow.handleCancelEntry}
            onSaveDraft={flow.handleSaveDraft} onProceed={flow.handleProceedFromPassengers}
          />
        )}
        {isStage2 && (
          <TravelDetailsStep
            hideInlineFooter
            passengers={flow.confirmedPassengers} details={flow.details} errors={flow.detailsErrors}
            isAuthenticated={flow.isAuthenticated} onChangeDetails={(next) => { flow.setDetails(next); flow.setDetailsErrors({}); }}
            onBack={() => flow.setStage(1)} onSaveDraft={flow.handleSaveDraft} onProceed={flow.handleProceedFromDetails}
          />
        )}
        {isStage3 && (
          <TravelTaxPreviewStep
            hideInlineFooter
            passengers={flow.breakdown.items} details={flow.details} totalAmount={flow.breakdown.totalAmount}
            receiptMobile={flow.receiptMobile} mobileError={flow.mobileError} submitError={flow.submitError}
            passengerConfirmations={flow.passengerConfirmations} onTogglePassengerConfirmation={flow.togglePassengerConfirmation}
            isAuthenticated={flow.isAuthenticated} accountUser={flow.user}
            onChangeReceiptMobile={(val) => { flow.setReceiptMobile(val); if (flow.mobileError) flow.setMobileError(''); }}
            onEditPassengers={() => flow.setStage(1)} onEditDetails={() => flow.setStage(2)}
            onSaveDraft={flow.handleSaveDraft} onProceed={flow.handleProceedFromPreview}
          />
        )}
        {!gateActive && flow.step === 'channel' && (
          <SharedPaymentChannelStep
            hideInlineFooter
            testId="travel-tax-channel-step"
            channelMode={flow.channelMode} paymentChannel={flow.paymentChannel}
            totalAmount={flow.breakdown.totalAmount} itemCount={flow.breakdown.items.length}
            reviewSummary={
              <TravelChannelReviewSummary passengers={flow.breakdown.items} details={flow.details} receiptMobile={flow.receiptMobile} totalAmount={flow.breakdown.totalAmount} />
            }
            channelError={flow.channelError} requireAcknowledgement acknowledged={flow.acknowledged}
            acknowledgementError={flow.ackError} submitError={flow.submitError} isSubmitting={flow.isSubmitting}
            itemCountLabel={isBn ? `${flow.breakdown.items.length} জন যাত্রীর ভ্রমণ কর পরিশোধের চ্যানেল (Pay Now / OTC) ও মাধ্যম বেছে নিন।` : `Select Pay Now or OTC and an explicit method for ${flow.breakdown.items.length} confirmed passenger(s).`}
            onChangeAcknowledged={flow.setAcknowledged} onChangeChannelMode={flow.setChannelMode} onChangeChannel={flow.setPaymentChannel}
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

      <ReceiptModal disablePortal open={!gateActive && Boolean(flow.completedTx && flow.step === 'success' && flow.showReceipt)} onClose={() => flow.setShowReceipt(false)} transaction={flow.completedTx} isAuthenticated={flow.isAuthenticated} />
    </>
  );
};
