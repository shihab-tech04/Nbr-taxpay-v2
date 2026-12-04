import React, { useRef, useState } from 'react';
import { PaymentTransaction, PaymentLineItem } from '../types/tax';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Clock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { isValidYmd } from '../design-system/dates/dateUtils';
import { AppToast } from '../design-system/feedback';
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
    isAuthenticated: effectiveAuth,
    activeRecipientTin: resolvedRecipientTin,
    activeScope: domainState?.activeScope,
  });
  const cert = recipientScopeValid ? buildPaymentCertificateRecord(transaction, effectiveAuth) : null;
  const zeroTax = isZeroTaxRecord(transaction);
  const isPending = !zeroTax && transaction.status === 'Pending';
  const scope = domainState?.activeScope ?? (effectiveAuth && transaction.taxpayerTin ? `acct_${transaction.taxpayerTin}` : 'walkin');
  const correctionEligible = !recipientViewMode && Boolean(domainState) && isTransactionCorrectionEligible(transaction, scope, effectiveAuth);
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
    else setExportErr({ action: 'pdf', msg: isBn ? 'পিডিএফ ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Could not export certificate PDF. Please retry.' });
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
        open={open} onClose={onClose} maxWidth="md" responsiveBottomSheet disablePortal={disablePortal} id="receipt-modal"
        closeLabel={cert ? (isBn ? 'পেমেন্ট সনদ বন্ধ করুন' : 'Close payment certificate') : (isBn ? 'বিস্তারিত বন্ধ করুন' : 'Close payment details')}
        title={
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${!recipientScopeValid || isPending ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'}`}>{!recipientScopeValid || isPending ? <Clock size={24} /> : <CheckCircle size={24} />}</div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{headingText}</h3>
              {recipientScopeValid && <p className="text-sm text-slate-500 dark:text-slate-400 font-normal">Ref: {transaction.transactionRef}</p>}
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
            <div role="alert" data-testid="recipient-unscoped-record-alert" className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-sm text-amber-900 dark:text-amber-200">
              {isBn ? 'এই প্রাপক রেকর্ডটি একক প্রাপকের জন্য যাচাইকৃত নয়। গোপনীয়তা সুরক্ষার কারণে বিবরণ ও সনদ প্রদর্শন বন্ধ রাখা হয়েছে।' : 'This recipient record is not scoped to a single verified recipient allocation. Details and certificate actions are blocked to protect taxpayer privacy.'}
            </div>
          ) : (
            <>
              {recipientViewMode && <div data-testid="receipt-recipient-scope-banner" className="p-3 rounded-lg bg-[#eaf2ff] dark:bg-blue-950/30 border border-[#cfe0f8] dark:border-blue-800 text-sm text-[#1c3d70] dark:text-blue-200">{isBn ? 'প্রাপক বরাদ্দ রসিদ — শুধুমাত্র আপনার নিশ্চিতকৃত অংশ দেখানো হচ্ছে।' : 'Recipient allocation — Only your confirmed allocation is included; unrelated batch recipients are hidden.'}</div>}
              {focusedRecipient && (
                <div data-testid="receipt-beneficiary-allocation-banner" className="p-3 rounded-lg bg-[#eaf2ff] dark:bg-blue-950/30 border border-[#cfe0f8] dark:border-blue-800 text-sm flex flex-wrap items-center justify-between gap-2">
                  <div><span className="font-semibold text-[#1c3d70] dark:text-blue-200 block">{isBn ? 'এই বেনিফিশিয়ারির বরাদ্দ অংশ' : 'Focused Beneficiary Allocation Share'}</span><span className="font-mono text-slate-700 dark:text-slate-300">{focusedRecipient.name?.trim() ? `${focusedRecipient.name} (${maskTinForDisplay(focusedRecipient.tin)})` : maskTinForDisplay(focusedRecipient.tin)}</span></div>
                  <div className="text-right font-mono"><div className="font-bold text-sm text-[#2c5ead] dark:text-blue-300">৳ {focusedRecipient.allocatedAmount.toLocaleString()}</div><div className="text-sm text-slate-500">{isBn ? 'সম্মিলিত ব্যাচ মোট:' : 'Combined Batch Total:'} ৳ {transaction.totalAmount.toLocaleString()}</div></div>
                </div>
              )}
              {cert ? <CertificatePaper cert={cert} paperRef={paperRef} focusedTin={focusedRecipient?.tin} maskPayerTin={recipientViewMode} onCopySuccess={(id) => setToastMsg(isBn ? `${id} কপি হয়েছে` : `Copied ${id} to clipboard`)} /> : <>
              {!isPending && transaction.category !== 'gift_tax' && <p role="status" data-testid="certificate-unavailable-status" className="text-sm text-slate-700 dark:text-slate-300 m-0">{isBn ? 'এই রেকর্ডের জন্য পেমেন্ট সনদ পাওয়া যাচ্ছে না।' : 'A payment certificate is not available for this record.'}</p>}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg text-sm">
                <div><span className="text-slate-500 block">{t('challanNumberLabel')}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{formatChallanDisplay(transaction.challanNumber, zeroTax, isBn, transaction.status)}</strong></div>
                <div><span className="text-slate-500 block">{isBn ? 'ব্যাংক রেফারেন্স' : 'Bank Reference'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{formatBankRefDisplay(transaction.bankRef, zeroTax, isBn, transaction.status)}</strong></div>
                <div><span className="text-slate-500 block">{isBn ? 'তারিখ ও অবস্থা' : 'Date & Status'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm">{new Date(transaction.createdAt).toLocaleString()} · {transaction.status}</strong></div>
                <div><span className="text-slate-500 block">{t('taxpayerTin')}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{transaction.taxpayerTin ? (recipientViewMode ? maskTinForDisplay(transaction.taxpayerTin) : transaction.taxpayerTin) : (transaction.originMode === 'signed_in' ? (isBn ? 'অপ্রদত্ত' : 'Not provided') : 'Walk-In')}</strong></div>
                <div><span className="text-slate-500 block">{transaction.giftDetails ? (isBn ? 'প্রকৃত পেমেন্টকারী' : 'Actual Payer') : t('name')}</span><strong className="text-slate-900 dark:text-slate-100 text-sm">{transaction.taxpayerName}</strong></div>
                <div><span className="text-slate-500 block">{isBn ? 'পেমেন্ট মাধ্যম' : 'Payment Channel'}</span><strong className="text-sm font-semibold text-[#2c5ead] dark:text-blue-400">{formatChannelSummary({ paymentChannel: transaction.paymentChannel, paymentChannelMode: transaction.paymentChannelMode, isZeroTax: zeroTax, isBn })}</strong></div>
                {transaction.receiptMobile && <div><span className="text-slate-500 block">{isBn ? 'রসিদ মোবাইল' : 'Receipt Mobile'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{transaction.receiptMobile}</strong></div>}
                {transaction.receiptEmail && <div><span className="text-slate-500 block">{isBn ? 'ইমেইল' : 'Payer Email'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm break-all">{transaction.receiptEmail}</strong></div>}
                {transaction.nbrNoticeReference && <div><span className="text-slate-500 block">{isBn ? 'রেফারেন্স' : 'Payer Reference'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm break-words">{transaction.nbrNoticeReference}</strong></div>}
                {transaction.giftDate && isValidYmd(transaction.giftDate) && <div data-testid="receipt-gift-date"><span className="text-slate-500 block">{t('giftDate')}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{transaction.giftDate}</strong></div>}
                {transaction.category === 'travel_tax' && <TravelManifestBlock travelDetails={transaction.travelDetails} totalAmount={transaction.totalAmount} testId="receipt-travel-summary" />}
              </div>
              {transaction.giftDetails ? (
                <ReceiptGiftAttributionBlock giftDetails={transaction.giftDetails} />
              ) : transaction.beneficiaryTin ? (
                <div className="p-3 bg-[#eaf2ff] dark:bg-blue-950/30 rounded-lg border border-[#cfe0f8] dark:border-blue-800 text-sm">
                  <span className="font-semibold text-[#1c3d70] dark:text-blue-200">{isBn ? 'প্রাপকের পক্ষে দাখিলকৃত: ' : 'Filed On Behalf Of Beneficiary: '}</span>
                  <span className="text-slate-700 dark:text-slate-300">{transaction.beneficiaryName} ({transaction.beneficiaryTin})</span>
                </div>
              ) : null}
              <div>
                <div className="flex items-center justify-between mb-3"><h4 className="text-sm font-semibold text-slate-900 dark:text-white">{isBn ? 'কর খাত বিভাজন' : 'Tax Head Allocations'}</h4><span className="text-sm font-bold text-[#2c5ead] dark:text-blue-400 font-mono">{isBn ? 'নমুনা মোট' : 'Sample Total'}: ৳ {formatTakaAmount(transaction.totalAmount)}</span></div>
                <AppTable<PaymentLineItem> columns={columns} data={sortedData} keyExtractor={(_, i) => String(i)} sortState={sortState} onSort={handleSort} />
              </div>
              {Boolean(transaction.remarks) && (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block">{isBn ? 'পেমেন্ট মন্তব্য / চালান রেফারেন্স' : 'Payment Remarks / Invoice Reference'}</span>
                  <p data-testid="receipt-payment-remarks" className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words m-0">{transaction.remarks}</p>
                </div>
              )}
              <div className={`flex items-center gap-3 p-3 rounded-lg border text-sm ${isPending ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200' : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'}`}>
                {isPending ? <ShieldAlert size={20} className="shrink-0 text-amber-600" /> : <ShieldCheck size={20} className="shrink-0 text-emerald-600" />}
                <span>{zeroTax ? (isBn ? 'শূন্য-কর মূল্যায়ন বিবরণী: কোনো আর্থিক নিষ্পত্তি, সরকারি চালান বা কর ক্রেডিট ইস্যু করা হয়নি।' : 'Zero-tax assessment summary only. No financial settlement, official challan, or tax credit has been issued.') : isPending ? (isBn ? 'কাউন্টারে জমা (OTC) এখনও অপেক্ষমাণ। ব্যাংক কাউন্টার থেকে নিশ্চিত না হওয়া পর্যন্ত এটি সম্পন্ন পেমেন্ট বা সরকারি চালান নয়।' : 'Over-the-Counter (OTC) deposit is Pending confirmation. This deposit slip is NOT a completed payment receipt or official challan.') : (isBn ? 'এটি কেবল একটি নমুনা রসিদ। কোনো পেমেন্ট বা সরকারি চালান ইস্যু করা হয়নি।' : 'Illustrative receipt only. No payment or official challan has been issued.')}</span>
              </div>
              </>}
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
