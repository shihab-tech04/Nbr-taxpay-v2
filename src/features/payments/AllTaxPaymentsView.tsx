import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Landmark } from 'lucide-react';
import { ReceiptModal } from '../../components/ReceiptModal';
import { DraftConflictBanner } from '../../components/payments/DraftConflictBanner';
import { PaymentAccessFooter, PaymentAccessStep } from '../../components/payments/PaymentAccessStep';
import { SharedPayTaxProgressiveModal } from '../../components/payments/SharedPayTaxProgressiveModal';
import { maskTinForDisplay } from '../../design-system/forms';
import { AppConfirmDialog } from '../../design-system/modals';
import { useApp } from '../../shared/AppContext';
import { AllTaxChannelStep } from './components/AllTaxChannelStep';
import { AllTaxEntryStep } from './components/AllTaxEntryStep';
import { AllTaxGroupedSummary } from './components/AllTaxGroupedSummary';
import { AllTaxHeadsStep } from './components/AllTaxHeadsStep';
import { AllTaxModalFooter } from './components/AllTaxModalFooter';
import { AllTaxPreviewStep } from './components/AllTaxPreviewStep';
import { AllTaxResultStep } from './components/AllTaxResultStep';
import { AllTaxSummaryRail } from './components/AllTaxSummaryRail';
import { AllTaxTaxpayerStep } from './components/AllTaxTaxpayerStep';
import { buildAllTaxSummaryLines, resolveAllTaxStagePresentation } from './allTaxViewConfig';
import { useAllTaxPaymentFlow } from './useAllTaxPaymentFlow';

export const AllTaxPaymentsView: React.FC = () => {
  const { activeScope } = useApp();
  const location = useLocation();
  return <AllTaxFlowContent key={`${activeScope}:${location.key}`} />;
};

const AllTaxFlowContent: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const flow = useAllTaxPaymentFlow();
  const gateActive = flow.entry.isEntryGateActive;

  const handleModalBack = () => {
    if (flow.entry.handleEntryModalBack()) return;
    if (flow.step === 'heads') { flow.setStep('taxpayer'); return; }
    if (flow.step === 'preview') { flow.setStep('heads'); return; }
    if (flow.step === 'channel') { flow.setStep('preview'); return; }
    flow.goDashboard();
  };

  const summaryLines = buildAllTaxSummaryLines(flow.validItems, isBn);
  const stepLabel = flow.entry.entryMode === 'access' ? flow.entry.accessCopy.stepIndicator : flow.entry.entryMode === 'draft_entry' ? (isBn ? 'শুরু করুন' : 'Start / Resume') : ({
    entry: isBn ? 'শুরু করুন' : 'Start / Resume', taxpayer: isBn ? 'ধাপ ১: করদাতার তথ্য' : 'Stage 1: Taxpayer Information',
    heads: isBn ? 'ধাপ ২: পেমেন্ট খাত' : 'Stage 2: Payment Head', preview: isBn ? 'ধাপ ৩: চূড়ান্ত প্রিভিউ' : 'Stage 3: Final Preview',
    channel: isBn ? 'পেমেন্ট মাধ্যম' : 'Payment Channel', success: isBn ? 'পেমেন্ট ফলাফল' : 'Payment Result',
  } as const)[flow.step];

  const isDirty = !gateActive && flow.step !== 'success' && (flow.headRows.length > 0 || flow.selectedTaxpayers.length > 0 || Boolean(flow.searchQuery || flow.remarks || flow.payerName || flow.nbrNoticeRef || flow.guestPayerTin || flow.channelMode || flow.paymentChannel));
  const accessActive = flow.entry.entryMode === 'access';
  const canBack = gateActive ? ((flow.entry.entryMode === 'draft_entry' && flow.entry.showDraftList) || flow.entry.canBackOnAccess) : (flow.step !== 'success' && (flow.entry.canBackToOtherTax || flow.entry.canBackToEntry || flow.step !== 'taxpayer'));
  const modalVariant = gateActive ? 'chooser' : flow.step === 'success' ? 'result' : 'embedded';
  const railCfg = resolveAllTaxStagePresentation({
    gateActive, step: flow.step, isBn, totalAmount: flow.totalAmount, completedTotalAmount: flow.completedTx?.totalAmount,
    hasValidatedTotal: flow.hasValidatedTotal, selectedTaxpayers: flow.selectedTaxpayers, headRows: flow.headRows,
  });

  const handleJumpToHead = (tin: string, _headId?: string) => {
    flow.setSelectedTaxpayerTin(tin);
  };

  const stage2GroupedSummary = (
    <AllTaxGroupedSummary
      selectedTaxpayers={flow.selectedTaxpayers} headRows={flow.headRows}
      totalAmount={flow.totalAmount} hasValidatedTotal={flow.hasValidatedTotal}
      onJumpToTaxpayerHead={handleJumpToHead}
    />
  );

  const summaryCustomContent = flow.step === 'taxpayer' ? (
    <AllTaxSummaryRail
      selectedTaxpayers={flow.selectedTaxpayers} headRows={flow.headRows} automaticScope={flow.automaticScope}
      canRemoveTaxpayer showFinancialSubtotals={false} onRequestRemoveTaxpayer={flow.requestRemoveTaxpayer}
    />
  ) : stage2GroupedSummary;

  const footerActions = accessActive ? (
    <PaymentAccessFooter service="all_taxes" formId={flow.entry.accessFormId} step={flow.entry.loginFlow.step} isSubmitting={flow.entry.loginFlow.isSubmitting} isAuthenticated={flow.isAuthenticated} onContinueWalkIn={flow.entry.continueAsWalkIn} />
  ) : !gateActive && flow.step !== 'entry' && flow.step !== 'success' ? (
    <AllTaxModalFooter
      step={flow.step} isAuthenticated={flow.isAuthenticated} isSubmitting={flow.isSubmitting} submitError={flow.submitError}
      onSaveDraft={flow.handleSaveDraft} onProceedToHeads={flow.handleProceedToHeads} onProceedToPreview={flow.handleProceedToPreview}
      onBackToHeads={() => flow.setStep('heads')} onProceedToChannel={flow.handleProceedToChannel}
      onBackToPreview={() => flow.setStep('preview')} onConfirmPayment={flow.handleConfirmPayment}
    />
  ) : undefined;

  return (
    <>
      <SharedPayTaxProgressiveModal
        open disablePortal modalVariant={modalVariant} accentTone="pay"
        progressCurrent={railCfg.stageNumber} progressTotal={3}
        desktopRailMode={railCfg.desktopRailMode} mobileSummaryMode={railCfg.mobileSummaryMode}
        disclosureKey={railCfg.disclosureKey} disclosureTitle={railCfg.disclosureTitle}
        disclosureTotalText={railCfg.disclosureTotalText} disclosureContent={<div className="p-3">{stage2GroupedSummary}</div>}
        showSummaryTotal={railCfg.showSummaryTotal} hideLineItemsWhenCustom footerActions={footerActions}
        onClose={flow.goDashboard} onBack={canBack ? handleModalBack : undefined} backLabel={flow.entry.backLabel}
        isDirty={isDirty} onSaveDraft={flow.isAuthenticated ? flow.handleSaveDraft : undefined} dirtyCancelLabel={isBn ? 'বাতিল' : 'Cancel'}
        icon={accessActive ? undefined : <Landmark className="text-citizen-primary" size={20} />} helpGuideId="all-tax-payments"
        title={accessActive ? flow.entry.accessCopy.modalTitle : (isBn ? 'সকল কর প্রদান (Pay Tax)' : 'All Tax Payments (সকল কর প্রদান)')}
        subtitle={accessActive ? flow.entry.accessCopy.modalSubtitle : (isBn ? 'করদাতার তথ্য, খাত নির্বাচন ও চূড়ান্ত প্রিভিউ' : 'Taxpayer Information, Payment Head & Final Preview')}
        stepIndicator={stepLabel} summaryTitle={railCfg.summaryTitle} summaryLines={summaryLines}
        summaryEmptyText={isBn ? 'খাত ও পরিমাণ যুক্ত করলে এখানে হিসাব দেখা যাবে।' : 'Configure tax heads and amounts to preview calculation totals.'}
        summaryTotalLabel={t('totalPayable')} summaryTotalAmount={flow.completedTx?.totalAmount ?? flow.totalAmount}
        summaryTotalValidated={flow.hasValidatedTotal} summaryCustomContent={summaryCustomContent}
      >
        {!gateActive && <DraftConflictBanner conflictDraft={flow.draftConflict} missingDraftConflict={flow.draftDeletedConflict} onReloadLatest={flow.reloadLatestConflictDraft} onOverwrite={flow.overwriteConflictDraft} onSaveAsNew={flow.overwriteConflictDraft} onDismiss={flow.dismissDraftConflict} />}
        {!gateActive && flow.formBannerError && flow.step !== 'heads' && (
          <div role="alert" className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-lg text-sm text-rose-700 dark:text-rose-300">{flow.formBannerError}</div>
        )}
        {accessActive && <PaymentAccessStep service="all_taxes" formId={flow.entry.accessFormId} loginFlow={flow.entry.loginFlow} />}
        {flow.entry.entryMode === 'draft_entry' && (
          <AllTaxEntryStep ownedDrafts={flow.ownedAllTaxDrafts} showDraftList={flow.entry.showDraftList} onChangeShowDraftList={flow.entry.setShowDraftList} onStartNew={flow.startNewPayment} onResumeDraft={flow.resumeOwnedDraft} />
        )}
        {!gateActive && flow.step === 'taxpayer' && (
          <AllTaxTaxpayerStep
            hideInlineFooter isAuthenticated={flow.isAuthenticated} userTin={flow.user.tin} userName={flow.user.name}
            userCircle={flow.user.circle} userTaxpayerType={flow.user.taxpayerType} automaticScope={flow.automaticScope}
            beneficiaries={flow.beneficiaries} beneficiaryLists={flow.beneficiaryLists} selectedTaxpayers={flow.selectedTaxpayers}
            onChangeSelectedTaxpayers={flow.setSelectedTaxpayers} onRequestRemoveTaxpayer={flow.requestRemoveTaxpayer}
            onRequestRemoveTaxpayers={flow.requestRemoveTaxpayers} onSaveNewBeneficiary={flow.addBeneficiary}
            onManageBeneficiaries={flow.goManageBeneficiaries} onNext={flow.handleProceedToHeads}
          />
        )}
        {!gateActive && flow.step === 'heads' && (
          <AllTaxHeadsStep
            hideInlineFooter isAuthenticated={flow.isAuthenticated} userTin={flow.user.tin} selectedTaxpayers={flow.selectedTaxpayers} selectedTaxpayerTin={flow.selectedTaxpayerTin}
            frequentHeads={flow.frequentHeads} searchQuery={flow.searchQuery} expandedGroups={flow.expandedGroups}
            headRows={flow.headRows} remarks={flow.remarks} remarksStatus={flow.remarksStatus} rowErrors={flow.rowErrors}
            formBannerError={flow.formBannerError} totalAmount={flow.totalAmount} hasValidatedTotal={flow.hasValidatedTotal} focusHeadRequest={flow.focusHeadRequest}
            onChangeSelectedTaxpayerTin={flow.setSelectedTaxpayerTin} onChangeSearchQuery={flow.setSearchQuery} onChangeRemarks={flow.setRemarks}
            onToggleGroup={flow.handleToggleGroup} onToggleHead={flow.handleToggleHead} onSelectAllHeads={flow.handleSelectAllHeads}
            onSelectAllMatchingHeads={flow.handleSelectAllMatchingHeads} onClearTaxpayerHeads={flow.handleClearTaxpayerHeads}
            onActivateFrequentHead={flow.handleActivateFrequentHead} onAddAyForHead={flow.handleAddAyForHead} onRemoveRow={flow.handleRemoveRow}
            onUpdateRowAy={flow.handleUpdateRowAy} onToggleRowAyConfirmed={flow.handleToggleRowAyConfirmed} onUpdateRowAmount={flow.handleUpdateRowAmount}
            onFocusFirstError={flow.focusFirstErrorRow} onBackToTaxpayers={() => flow.setStep('taxpayer')} onSaveDraft={flow.handleSaveDraft} onProceedToPreview={flow.handleProceedToPreview}
          />
        )}
        {!gateActive && flow.step === 'preview' && (
          <AllTaxPreviewStep
            hideInlineFooter isAuthenticated={flow.isAuthenticated} hasConfirmedAccountMobile={flow.hasConfirmedAccountMobile}
            userTin={flow.payerAndRecipients.payerTin} userName={flow.payerAndRecipients.payerName} accountEmail={flow.user.email}
            payerName={flow.payerName} payerPhone={flow.payerPhone} payerEmail={flow.payerEmail} nbrNoticeRef={flow.nbrNoticeRef}
            remarks={flow.remarks} guestPayerTin={flow.guestPayerTin} confirmedGuestPayer={flow.confirmedGuestPayer}
            isFacilitation={flow.automaticScope === 'facilitation'} payerContactErrors={flow.payerContactErrors}
            groupedBreakdown={flow.groupedBreakdown} totalAmount={flow.totalAmount} onChangePayerName={flow.setPayerName}
            onChangePayerPhone={flow.setPayerPhone} onChangePayerEmail={flow.setPayerEmail} onChangeNbrNoticeRef={flow.setNbrNoticeRef}
            onChangeGuestPayerTin={flow.setGuestPayerTin} onConfirmGuestPayer={flow.confirmGuestPayer} onEditTaxpayers={() => flow.setStep('taxpayer')}
            onEditTaxpayerHeads={(tin) => { flow.setSelectedTaxpayerTin(tin); flow.setStep('heads'); }} onBack={() => flow.setStep('heads')} onProceedToChannel={flow.handleProceedToChannel}
          />
        )}
        {!gateActive && flow.step === 'channel' && (
          <AllTaxChannelStep
            hideInlineFooter channelMode={flow.channelMode} paymentChannel={flow.paymentChannel} totalAmount={flow.totalAmount} itemCount={flow.validItems.length}
            channelError={flow.channelError} requireAcknowledgement acknowledged={flow.acknowledged} acknowledgementError={flow.ackError}
            submitError={flow.submitError} isSubmitting={flow.isSubmitting} onChangeChannelMode={flow.setChannelMode}
            onChangeChannel={flow.setPaymentChannel} onChangeAcknowledged={flow.setAcknowledged} onBack={() => flow.setStep('preview')} onConfirmPayment={flow.handleConfirmPayment}
          />
        )}
        {!gateActive && flow.step === 'success' && flow.completedTx && (
          <AllTaxResultStep
            transaction={flow.completedTx} isAuthenticated={flow.isAuthenticated} onViewReceipt={() => flow.setShowReceipt(true)}
            onSignInToClaim={() => navigate(`/login?returnTo=${encodeURIComponent(`/history?claimRef=${flow.completedTx!.transactionRef}`)}`)}
            onContinueWalkIn={flow.resetWalkIn} onReturnDashboard={flow.goDashboard}
          />
        )}
      </SharedPayTaxProgressiveModal>

      <AppConfirmDialog
        open={Boolean(flow.pendingRemoveTaxpayer)} onClose={flow.cancelRemoveTaxpayer} onConfirm={flow.confirmRemoveTaxpayer}
        intent="destructive" disablePortal id="alltax-remove-taxpayer-confirm"
        title={isBn ? 'করদাতা ও বরাদ্দকৃত খাত সরান?' : 'Remove Taxpayer & Allocations?'}
        message={flow.pendingRemoveTaxpayer ? (flow.pendingRemoveTaxpayer.tins.length === 1
          ? (isBn ? `${flow.pendingRemoveTaxpayer.label} (${maskTinForDisplay(flow.pendingRemoveTaxpayer.tins[0])}) সরিয়ে দিলে তাঁর ${flow.pendingRemoveTaxpayer.rowCount}টি নির্বাচিত কর খাত (৳ ${flow.pendingRemoveTaxpayer.subtotal.toLocaleString()}) মুছে যাবে।` : `Removing ${flow.pendingRemoveTaxpayer.label} (${maskTinForDisplay(flow.pendingRemoveTaxpayer.tins[0])}) will also remove ${flow.pendingRemoveTaxpayer.rowCount} configured tax head allocation(s) totaling ৳ ${flow.pendingRemoveTaxpayer.subtotal.toLocaleString()}.`)
          : (isBn ? `নির্বাচিত ${flow.pendingRemoveTaxpayer.label} জন করদাতাকে সরিয়ে দিলে তাঁদের ${flow.pendingRemoveTaxpayer.rowCount}টি কর খাত (৳ ${flow.pendingRemoveTaxpayer.subtotal.toLocaleString()}) মুছে যাবে।` : `Removing ${flow.pendingRemoveTaxpayer.label} selected taxpayers will also remove ${flow.pendingRemoveTaxpayer.rowCount} configured tax head allocation(s) totaling ৳ ${flow.pendingRemoveTaxpayer.subtotal.toLocaleString()}.`)) : ''}
        confirmLabel={isBn ? 'হ্যাঁ, সরান' : 'Remove Taxpayer'} cancelLabel={isBn ? 'বাতিল' : 'Keep Taxpayer'}
      />

      <ReceiptModal disablePortal open={Boolean(flow.completedTx && flow.step === 'success' && flow.showReceipt)} onClose={() => flow.setShowReceipt(false)} transaction={flow.completedTx} isAuthenticated={flow.isAuthenticated} />
    </>
  );
};
