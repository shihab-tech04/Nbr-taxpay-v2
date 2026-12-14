import React, { useRef, useState } from 'react';
import { PaymentTransaction, PaymentLineItem } from '../types/tax';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Clock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { formatIsoToDhakaYmd, formatYmdDisplay, isValidYmd } from '../design-system/dates/dateUtils';
import { AppAlert, AppToast } from '../design-system/feedback';
import { AppTable, useTableState } from '../design-system/tables';
import { AppDialog } from '../design-system/modals';
import { extractEligibleTxPayees } from '../shared/beneficiaryUtils';
import { exportCertificateElementToPdf, printCertificateElement } from '../shared/certificatePdfExport';
import { buildPaymentCertificateRecord } from '../shared/certificateUtils';
import { isTransactionCorrectionEligible } from '../shared/correctionLogic';
import { useOptionalDomainState } from '../shared/DomainStateContext';
import { useOptionalSession } from '../shared/SessionContext';
import { maskTinForDisplay } from '../shared/tinDisplay';
import { findActiveReportForRef } from '../shared/unsolicitedReportsLogic';
import { ReceiptLifecycleSection } from './ReceiptLifecycleSection';
import { ReceiptModalActions } from './ReceiptModalActions';
import { buildReceiptLineColumns, buildRecipientReportEntry, hasVisibleReceiptModalActions, isScopedRecipientTransaction, resolveReceiptModalHeading } from './receiptModalUtils';
import { SaveBeneficiaryFromTxModal } from './beneficiaries/SaveBeneficiaryFromTxModal';
import { CertificateExportErrorAlert } from './certificates/CertificateExportErrorAlert';
import { CertificatePaper } from './certificates/CertificatePaper';
import { CorrectionRequestModal } from './corrections/CorrectionRequestModal';
import { UnsolicitedReportDialog } from './history/UnsolicitedReportDialog';
import { ReceiptGiftAttributionBlock } from './payments/ReceiptGiftAttributionBlock';
import { TravelManifestBlock } from './payments/TravelManifestBlock';
import { formatBankRefDisplay, formatChallanDisplay, formatChannelSummary, formatTakaAmount, isZeroTaxRecord } from './payments/transactionDisplayUtils';

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  transaction: PaymentTransaction | null;
  isAuthenticated?: boolean;
  activeRecipientTin?: string;
  disablePortal?: boolean;
  focusedRecipient?: { tin: string; name?: string; allocatedAmount: number } | null;
  recipientViewMode?: boolean;
  onReportUnsolicited?: () => void;
  onPayAgain?: (tx: PaymentTransaction) => void;
  isRecordRead?: boolean;
  onToggleRead?: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  open, onClose, transaction, isAuthenticated = false, activeRecipientTin, disablePortal = false, focusedRecipient = null,
  recipientViewMode = false, onReportUnsolicited, onPayAgain, isRecordRead, onToggleRead,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const session = useOptionalSession();
  const domainState = useOptionalDomainState();
  const [corrOpen, setCorrOpen] = useState(false);
  const [savePayeeOpen, setSavePayeeOpen] = useState(false);
  const [unsolicitedOpen, setUnsolicitedOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [exportErr, setExportErr] = useState<{ msg: string; action: 'pdf' | 'print' } | null>(null);
  const paperRef = useRef<HTMLElement>(null);
  const columns = buildReceiptLineColumns({ isBn, t, focusedRecipient });
  const { sortState, handleSort, sortedData } = useTableState(transaction?.items ?? [], { columns, initialSort: { columnKey: 'headNameEn', direction: 'asc' } });
  if (!transaction) return null;
  const effectiveAuth = Boolean(isAuthenticated && (!session || session.isAuthenticated));
  const sessionTin = session ? (session.isAuthenticated ? session.user.tin.trim() : '') : undefined;
  const propTin = activeRecipientTin?.trim();
  const resolvedRecipientTin =
    sessionTin !== undefined && propTin !== undefined
      ? (sessionTin === propTin ? sessionTin : '')
      : (sessionTin ?? propTin);
  const recipientScopeValid = !recipientViewMode || isScopedRecipientTransaction(transaction, focusedRecipient, {
    isAuthenticated: effectiveAuth, activeRecipientTin: resolvedRecipientTin, activeScope: domainState?.activeScope,
  });
  const cert = recipientScopeValid ? buildPaymentCertificateRecord(transaction, effectiveAuth) : null;
  const zeroTax = isZeroTaxRecord(transaction);
  const isPending = !zeroTax && transaction.status === 'Pending';
  const scope = domainState?.activeScope ?? (effectiveAuth && transaction.taxpayerTin ? `acct_${transaction.taxpayerTin}` : 'walkin');
  const correctionEligible = recipientScopeValid && Boolean(domainState) && isTransactionCorrectionEligible(transaction, scope, effectiveAuth);
  const payeeCandidates = !recipientViewMode && !focusedRecipient && !isPending && effectiveAuth && domainState && (!transaction.ownerScope || transaction.ownerScope === scope)
    ? extractEligibleTxPayees(transaction, transaction.taxpayerTin, domainState.beneficiaries)
    : [];
  const activeUnsolicitedReport = recipientViewMode && recipientScopeValid && domainState ? findActiveReportForRef(domainState.unsolicitedReports, scope, transaction.transactionRef) : undefined;
  const matchedRecipientNotif = recipientViewMode && recipientScopeValid && domainState
    ? domainState.notifications.find((n) => n.kind === 'recipient' && n.targetRef === transaction.transactionRef)
    : undefined;
  const resolvedIsRead = isRecordRead !== undefined ? isRecordRead : Boolean(matchedRecipientNotif?.readAt);
  const resolvedToggleRead = onToggleRead ?? (matchedRecipientNotif && domainState ? () => domainState.toggleNotificationRead(matchedRecipientNotif.id) : undefined);
  const recipientReportEntry = recipientViewMode && recipientScopeValid && effectiveAuth ? buildRecipientReportEntry({ transaction, scope, focusedRecipient }) : null;

  const handleDownloadPdf = async () => {
    if (!cert) return;
    setExportErr(null);
    if (await exportCertificateElementToPdf(cert, paperRef.current)) setToastMsg(isBn ? `${cert.certificateId}.pdf ডাউনলোড হয়েছে` : `Downloaded ${cert.certificateId}.pdf`);
    else setExportErr({ action: 'pdf', msg: isBn ? 'পিডিএফ ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Unable to download the certificate. Try again.' });
  };
  const handlePrint = async () => {
    if (!cert) return;
    setExportErr(null);
    if (!(await printCertificateElement(cert, paperRef.current))) setExportErr({ action: 'print', msg: isBn ? 'প্রিন্ট প্রিভিউ তৈরি করা যায়নি। আবার চেষ্টা করুন।' : 'Could not prepare print view. Please retry.' });
  };

  const canReportPayment = Boolean(domainState || onReportUnsolicited);
  const hasActions = recipientScopeValid && hasVisibleReceiptModalActions({
    transaction, hasCertificate: Boolean(cert), isAuthenticated: effectiveAuth, recipientViewMode,
    hasPayeeCandidates: payeeCandidates.length > 0, correctionEligible, canReportPayment,
    onToggleRead: resolvedToggleRead, onPayAgain,
  });
  const headingText = resolveReceiptModalHeading({ hasCert: Boolean(cert), zeroTax, isPending, isGift: transaction.category === 'gift_tax', recipientScopeValid, isBn });

  return (
    <>
      <AppDialog
        open={open} onClose={onClose} modalSize="receipt" headerVariant="v1" responsiveBottomSheet disablePortal={disablePortal} id="receipt-modal"
        closeLabel={cert ? (isBn ? 'মডাল বন্ধ করুন' : 'Close modal') : (isBn ? 'বিস্তারিত বন্ধ করুন' : 'Close payment details')}
        title={
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${!recipientScopeValid || isPending ? 'bg-citizen-status-warning-bg text-citizen-status-warning' : 'bg-citizen-status-success-bg text-citizen-status-success'}`}>{!recipientScopeValid || isPending ? <Clock size={24} /> : <CheckCircle size={24} />}</div>
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-citizen-text">{headingText}</h3>
              {recipientScopeValid && <p className="text-sm text-citizen-muted font-normal">Ref: {transaction.transactionRef}</p>}
            </div>
          </div>
        }
        actions={hasActions ? (
          <ReceiptModalActions
            transaction={transaction} hasCertificate={Boolean(cert)} isAuthenticated={effectiveAuth}
            recipientViewMode={recipientViewMode} hasPayeeCandidates={payeeCandidates.length > 0}
            correctionEligible={correctionEligible} canReportPayment={canReportPayment}
            activeUnsolicitedReport={activeUnsolicitedReport} isRecordRead={resolvedIsRead}
            onToggleRead={resolvedToggleRead} onPayAgain={onPayAgain}
            onOpenSavePayee={() => setSavePayeeOpen(true)} onOpenCorrection={() => setCorrOpen(true)}
            onOpenReportPayment={() => { if (domainState) setUnsolicitedOpen(true); else onReportUnsolicited?.(); }}
            onPrint={() => void handlePrint()} onDownloadPdf={() => void handleDownloadPdf()}
          />
        ) : undefined}
      >
        <div className="space-y-6">
          <CertificateExportErrorAlert error={exportErr?.msg ?? null} isBn={isBn} onRetry={exportErr ? () => void (exportErr.action === 'print' ? handlePrint() : handleDownloadPdf()) : undefined} />
          {!recipientScopeValid ? (
            <AppAlert severity="warning" data-testid="recipient-unscoped-record-alert">
              {isBn ? 'এই প্রাপক রেকর্ডটি একক প্রাপকের জন্য যাচাইকৃত নয়। গোপনীয়তা সুরক্ষার কারণে বিবরণ ও সনদ প্রদর্শন বন্ধ রাখা হয়েছে।' : 'This recipient record is not scoped to a single verified recipient allocation. Details and certificate actions are blocked to protect taxpayer privacy.'}
            </AppAlert>
          ) : (
            <>
              {recipientViewMode && <div data-testid="receipt-recipient-scope-banner" className="p-3 rounded-lg bg-citizen-primary-light border border-citizen-primary/25 text-sm text-citizen-primary-dark">{isBn ? 'প্রাপক বরাদ্দ রসিদ — শুধুমাত্র আপনার নিশ্চিতকৃত অংশ দেখানো হচ্ছে।' : 'Recipient allocation — Only your confirmed allocation is included; unrelated batch recipients are hidden.'}</div>}
              {focusedRecipient && (
                <div data-testid="receipt-beneficiary-allocation-banner" className="p-3 rounded-lg bg-citizen-primary-light border border-citizen-primary/25 text-sm flex flex-wrap items-center justify-between gap-2">
                  <div><span className="font-normal text-citizen-primary-dark block">{isBn ? 'এই বেনিফিশিয়ারির বরাদ্দ অংশ' : 'Focused Beneficiary Allocation Share'}</span><span className="font-mono text-citizen-text">{focusedRecipient.name?.trim() ? `${focusedRecipient.name} (${maskTinForDisplay(focusedRecipient.tin)})` : maskTinForDisplay(focusedRecipient.tin)}</span></div>
                  <div className="text-right tabular-nums"><div className="font-normal text-sm text-citizen-text">৳ {focusedRecipient.allocatedAmount.toLocaleString()}</div><div className="text-sm text-citizen-muted">{isBn ? 'সম্মিলিত ব্যাচ মোট:' : 'Combined Batch Total:'} ৳ {transaction.totalAmount.toLocaleString()}</div></div>
                </div>
              )}
              {cert ? <CertificatePaper cert={cert} paperRef={paperRef} focusedTin={focusedRecipient?.tin} maskPayerTin={recipientViewMode} onCopySuccess={(id) => setToastMsg(isBn ? `${id} কপি হয়েছে` : `Copied ${id} to clipboard`)} /> : <>
              {!isPending && transaction.category !== 'gift_tax' && <p role="status" data-testid="certificate-unavailable-status" className="text-sm text-citizen-muted m-0">{isBn ? 'এই রেকর্ডের জন্য পেমেন্ট সনদ পাওয়া যাচ্ছে না।' : 'A payment certificate is not available for this record.'}</p>}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 bg-citizen-surface-subtle rounded-lg text-sm">
                <div><span className="text-citizen-muted block">{t('challanNumberLabel')}</span><span className="text-citizen-text font-normal text-sm tabular-nums">{formatChallanDisplay(transaction.challanNumber, zeroTax, isBn, transaction.status)}</span></div>
                <div><span className="text-citizen-muted block">{isBn ? 'ব্যাংক রেফারেন্স' : 'Bank reference'}</span><span className="text-citizen-text font-normal text-sm tabular-nums">{formatBankRefDisplay(transaction.bankRef, zeroTax, isBn, transaction.status)}</span></div>
                <div><span className="text-citizen-muted block">{isBn ? 'তারিখ ও অবস্থা' : 'Date & Status'}</span><span className="text-citizen-text font-normal text-sm">{formatYmdDisplay(formatIsoToDhakaYmd(transaction.createdAt), isBn ? 'bn' : 'en') || transaction.createdAt} · {transaction.status}</span></div>
                <div><span className="text-citizen-muted block">{t('taxpayerTin')}</span><span className="text-citizen-text font-normal text-sm tabular-nums">{transaction.taxpayerTin ? (recipientViewMode ? maskTinForDisplay(transaction.taxpayerTin) : transaction.taxpayerTin) : (transaction.originMode === 'signed_in' ? (isBn ? 'অপ্রদত্ত' : 'Not provided') : 'Walk-In')}</span></div>
                <div><span className="text-citizen-muted block">{transaction.giftDetails ? (isBn ? 'প্রকৃত পেমেন্টকারী' : 'Actual Payer') : t('name')}</span><span className="text-citizen-text font-normal text-sm">{transaction.taxpayerName}</span></div>
                <div><span className="text-citizen-muted block">{isBn ? 'পেমেন্ট মাধ্যম' : 'Payment channel'}</span><span className="text-sm font-normal text-citizen-text">{formatChannelSummary({ paymentChannel: transaction.paymentChannel, paymentChannelMode: transaction.paymentChannelMode, isZeroTax: zeroTax, isBn })}</span></div>
                {transaction.receiptMobile && <div><span className="text-citizen-muted block">{isBn ? 'রসিদ মোবাইল' : 'Receipt mobile'}</span><span className="text-citizen-text font-normal text-sm tabular-nums">{transaction.receiptMobile}</span></div>}
                {transaction.receiptEmail && <div><span className="text-citizen-muted block">{isBn ? 'ইমেইল' : 'Payer email'}</span><span className="text-citizen-text font-normal text-sm break-all">{transaction.receiptEmail}</span></div>}
                {transaction.nbrNoticeReference && <div><span className="text-citizen-muted block">{isBn ? 'রেফারেন্স' : 'Payer reference'}</span><span className="text-citizen-text font-normal text-sm break-words">{transaction.nbrNoticeReference}</span></div>}
                {transaction.giftDate && isValidYmd(transaction.giftDate) && <div data-testid="receipt-gift-date"><span className="text-citizen-muted block">{t('giftDate')}</span><span className="text-citizen-text font-normal text-sm tabular-nums">{transaction.giftDate}</span></div>}
                {transaction.category === 'travel_tax' && <TravelManifestBlock travelDetails={transaction.travelDetails} totalAmount={transaction.totalAmount} testId="receipt-travel-summary" />}
              </div>
              {transaction.giftDetails ? (
                <ReceiptGiftAttributionBlock giftDetails={transaction.giftDetails} />
              ) : transaction.beneficiaryTin ? (
                <div className="p-3 bg-citizen-primary-light rounded-lg border border-citizen-primary/25 text-sm">
                  <span className="font-normal text-citizen-primary-dark">{isBn ? 'প্রাপকের পক্ষে দাখিলকৃত: ' : 'Filed On Behalf Of Beneficiary: '}</span>
                  <span className="text-citizen-text">{transaction.beneficiaryName} ({transaction.beneficiaryTin})</span>
                </div>
              ) : null}
              <AppTable<PaymentLineItem>
                title={isBn ? 'কর খাত বিভাজন' : 'Tax head allocations'} titleHeadingLevel="h3"
                toolbarActions={<span className="text-sm font-normal text-citizen-text tabular-nums">{isBn ? 'নমুনা মোট' : 'Sample total'}: ৳ {formatTakaAmount(transaction.totalAmount)}</span>}
                columns={columns} data={sortedData} keyExtractor={(_, i) => String(i)} sortState={sortState} onSort={handleSort}
              />
              {Boolean(transaction.remarks) && (
                <div className="p-3 rounded-lg bg-citizen-surface-subtle border border-citizen-border text-sm space-y-1">
                  <span className="font-normal text-citizen-text block">{isBn ? 'পেমেন্ট মন্তব্য / চালান রেফারেন্স' : 'Payment Remarks / Invoice Reference'}</span>
                  <p data-testid="receipt-payment-remarks" className="text-citizen-muted whitespace-pre-wrap break-words m-0">{transaction.remarks}</p>
                </div>
              )}
              <div className={`flex items-center gap-3 p-3 rounded-lg border border-citizen-border text-sm ${isPending ? 'bg-citizen-status-warning-bg text-citizen-status-warning' : 'bg-citizen-status-success-bg text-citizen-status-success'}`}>
                {isPending ? <ShieldAlert size={20} className="shrink-0 text-citizen-status-warning" /> : <ShieldCheck size={20} className="shrink-0 text-citizen-status-success" />}
                <span>{zeroTax ? (isBn ? 'শূন্য-কর মূল্যায়ন বিবরণী: কোনো আর্থিক নিষ্পত্তি, সরকারি চালান বা কর ক্রেডিট ইস্যু করা হয়নি।' : 'Zero-tax assessment summary only. No financial settlement, official challan, or tax credit has been issued.') : isPending ? (isBn ? 'কাউন্টারে জমা (OTC) এখনও অপেক্ষমাণ। ব্যাংক কাউন্টার থেকে নিশ্চিত না হওয়া পর্যন্ত এটি সম্পন্ন পেমেন্ট বা সরকারি চালান নয়।' : 'Over-the-Counter (OTC) deposit is Pending confirmation. This deposit slip is NOT a completed payment receipt or official challan.') : (isBn ? 'এটি কেবল একটি নমুনা রসিদ। কোনো পেমেন্ট বা সরকারি চালান ইস্যু করা হয়নি।' : 'Illustrative receipt only. No payment or official challan has been issued.')}</span>
              </div>
              </>}
              <ReceiptLifecycleSection transaction={transaction} language={isBn ? 'bn' : 'en'} />
            </>
          )}
        </div>
      </AppDialog>
      {correctionEligible && <CorrectionRequestModal open={corrOpen} onClose={() => setCorrOpen(false)} initialTransaction={transaction} disablePortal={disablePortal} />}
      {domainState && payeeCandidates.length > 0 && <SaveBeneficiaryFromTxModal open={savePayeeOpen} onClose={() => setSavePayeeOpen(false)} transaction={transaction} payerTin={transaction.taxpayerTin} beneficiaries={domainState.beneficiaries} lists={domainState.beneficiaryLists} onSaveBeneficiary={domainState.addBeneficiary} disablePortal={disablePortal} onSaved={(savedLabel) => setToastMsg(isBn ? `${savedLabel} প্রাপক হিসেবে সংরক্ষিত হয়েছে` : `Saved ${savedLabel} to Beneficiaries`)} />}
      {domainState && recipientReportEntry && <UnsolicitedReportDialog open={unsolicitedOpen} onClose={() => setUnsolicitedOpen(false)} entry={recipientReportEntry} recipientScope={scope} existingReports={domainState.unsolicitedReports} onSubmitReport={(inp) => { const r = domainState.reportUnsolicitedPayment(inp); if (r) setToastMsg(isBn ? `অযাচিত প্রতিবেদন (${r.ticketNumber}) জমা হয়েছে` : `Logged report ${r.ticketNumber}`); return r; }} disablePortal={disablePortal} />}
      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" anchorOrigin={{ vertical: 'top', horizontal: 'center' }} />
    </>
  );
};
