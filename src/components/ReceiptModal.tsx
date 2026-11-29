import React, { useRef, useState } from 'react';
import { PaymentTransaction, PaymentLineItem } from '../types/tax';
import { useTranslation } from 'react-i18next';
import { Award, CheckCircle, Clock, Download, FileEdit, Printer, ShieldAlert, ShieldCheck, UserPlus } from 'lucide-react';
import { AppButton } from '../design-system/buttons';
import { isValidYmd } from '../design-system/dates/dateUtils';
import { AppToast } from '../design-system/feedback';
import { AppTable, useTableState, type AppColumn } from '../design-system/tables';
import { AppDialog } from '../design-system/modals';
import { extractEligibleTxPayees } from '../shared/beneficiaryUtils';
import { exportHtmlElementToPdf } from '../shared/certificatePdfExport';
import { buildPaymentCertificateRecord, isTransactionReconciled } from '../shared/certificateUtils';
import { isTransactionCorrectionEligible } from '../shared/correctionLogic';
import { useOptionalDomainState } from '../shared/DomainStateContext';
import { findActiveReportForRef } from '../shared/unsolicitedReportsLogic';
import type { ReceivedPaymentEntry } from '../shared/receivedPaymentsLogic';
import { ReceiptExportPaper } from './ReceiptExportPaper';
import { SaveBeneficiaryFromTxModal } from './beneficiaries/SaveBeneficiaryFromTxModal';
import { PaymentCertificateDialog } from './certificates/PaymentCertificateDialog';
import { CorrectionRequestModal } from './corrections/CorrectionRequestModal';
import { UnsolicitedReportDialog } from './history/UnsolicitedReportDialog';
import { TravelManifestBlock } from './payments/TravelManifestBlock';
import { formatBankRefDisplay, formatChallanDisplay, formatChannelSummary, formatTakaAmount, isZeroTaxRecord } from './payments/transactionDisplayUtils';

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  transaction: PaymentTransaction | null;
  isAuthenticated?: boolean;
  disablePortal?: boolean;
  focusedRecipient?: { tin: string; name?: string; allocatedAmount: number } | null;
  recipientViewMode?: boolean;
  onReportUnsolicited?: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  open, onClose, transaction, isAuthenticated = false, disablePortal = false, focusedRecipient = null, recipientViewMode = false, onReportUnsolicited,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const domainState = useOptionalDomainState();
  const [certOpen, setCertOpen] = useState(false);
  const [corrOpen, setCorrOpen] = useState(false);
  const [savePayeeOpen, setSavePayeeOpen] = useState(false);
  const [unsolicitedOpen, setUnsolicitedOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const paperRef = useRef<HTMLElement>(null);

  const columns: AppColumn<PaymentLineItem>[] = [
    {
      key: 'headNameEn', header: isBn ? 'কর খাতের কোড ও নাম' : 'Tax Head Code & Name', sortable: true, accessor: (item) => (isBn ? item.headNameBn : item.headNameEn),
      cell: (item) => {
        const isFocused = Boolean(focusedRecipient && item.taxpayerTin?.trim() === focusedRecipient.tin.trim());
        return (
          <div className={isFocused ? 'border-l-2 border-teal-600 pl-2' : undefined}>
            <div className="font-medium">{isBn ? item.headNameBn : item.headNameEn}</div>
            <div className="text-[11px] text-slate-500 font-mono">{isBn ? 'কোড' : 'Code'}: {item.headCode}{item.taxpayerTin ? ` · ${item.taxpayerName ?? ''} (${item.taxpayerTin})` : ''}{item.remarks ? ` · ${item.remarks}` : ''}</div>
          </div>
        );
      },
    },
    { key: 'assessmentYear', header: t('assessmentYear'), sortable: true, accessor: (item) => item.assessmentYear, cell: (item) => <span className="font-mono">{item.assessmentYear}</span> },
    { key: 'amount', header: t('amountBdt'), align: 'right', sortable: true, accessor: (item) => item.amount, cell: (item) => <span className="font-semibold font-mono">৳ {formatTakaAmount(item.amount)}</span> },
  ];

  const { sortState, handleSort, sortedData } = useTableState(transaction?.items ?? [], { columns, initialSort: { columnKey: 'headNameEn', direction: 'asc' } });
  if (!transaction) return null;

  const cert = buildPaymentCertificateRecord(transaction, isAuthenticated);
  const zeroTax = isZeroTaxRecord(transaction);
  const isPending = !zeroTax && transaction.status === 'Pending';
  const canExportReceiptPdf = Boolean(!isPending && isTransactionReconciled(transaction) && transaction.transactionRef.trim() && (zeroTax || (transaction.challanNumber.trim() && transaction.bankRef.trim())));
  const scope = domainState?.activeScope ?? (isAuthenticated && transaction.taxpayerTin ? `acct_${transaction.taxpayerTin}` : 'walkin');
  const correctionEligible = !recipientViewMode && Boolean(domainState) && isTransactionCorrectionEligible(transaction, scope, isAuthenticated);
  const payeeCandidates = !recipientViewMode && !focusedRecipient && !isPending && isAuthenticated && domainState && (!transaction.ownerScope || transaction.ownerScope === scope)
    ? extractEligibleTxPayees(transaction, transaction.taxpayerTin, domainState.beneficiaries)
    : [];
  const activeUnsolicitedReport = recipientViewMode && domainState ? findActiveReportForRef(domainState.unsolicitedReports, scope, transaction.transactionRef) : undefined;
  const recipientReportEntry: ReceivedPaymentEntry | null = recipientViewMode && isAuthenticated ? {
    id: `rec-${transaction.id}`, originalTransactionRef: transaction.transactionRef, challanNumber: transaction.challanNumber, createdAt: transaction.createdAt,
    payerTin: transaction.taxpayerTin, payerName: transaction.taxpayerName, recipientTin: focusedRecipient?.tin ?? (scope.startsWith('acct_') ? scope.slice(5) : ''),
    paymentChannel: transaction.paymentChannel, allocatedAmount: focusedRecipient?.allocatedAmount ?? transaction.totalAmount,
    headSummaryEn: transaction.items[0]?.headNameEn ?? '', headSummaryBn: transaction.items[0]?.headNameBn ?? '', assessmentYears: Array.from(new Set(transaction.items.map((i) => i.assessmentYear))), redactedTransaction: transaction,
  } : null;

  const handleDownloadPdf = async () => {
    if (!canExportReceiptPdf) { setExportError(isBn ? 'অসমন্বিত বা অপেক্ষমাণ লেনদেনের পিডিএফ তৈরি সম্ভব নয়।' : 'Receipt PDF unavailable for unreconciled or pending records.'); return; }
    setExportError(null);
    const filePrefix = (transaction.challanNumber || transaction.transactionRef).replace(/[^a-zA-Z0-9-]/g, '').slice(0, 80);
    if (await exportHtmlElementToPdf({ paperElement: paperRef.current, fileName: `Payment-receipt-${filePrefix}.pdf`, title: `Sohojkor Sample Challan Receipt ${filePrefix}` })) setToastMsg(isBn ? `${filePrefix}.pdf ডাউনলোড হয়েছে` : `Downloaded ${filePrefix}.pdf`);
    else setExportError(isBn ? 'পিডিএফ ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Could not export receipt PDF. Please retry.');
  };

  return (
    <>
      <AppDialog
        open={open} onClose={onClose} maxWidth="md" responsiveBottomSheet disablePortal={disablePortal} id="receipt-modal"
        closeLabel={isBn ? 'রসিদ বন্ধ করুন' : 'Close receipt'}
        title={
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isPending ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'}`}>{isPending ? <Clock size={24} /> : <CheckCircle size={24} />}</div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{zeroTax ? (isBn ? 'শূন্য-কর মূল্যায়ন বিবরণী — কোনো চালান ইস্যু হয়নি' : 'Zero-Tax Assessment Summary — No Challan Issued') : isPending ? (isBn ? 'ওটিসি জমা স্লিপ — নিশ্চিতকরণের অপেক্ষায় (সম্পন্ন নয়)' : 'OTC Deposit Slip — Pending Confirmation (Not Completed)') : (isBn ? 'নমুনা চালান — পরিশোধের জন্য বৈধ নয়' : 'Sample challan — not valid for payment')}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-normal">Ref: {transaction.transactionRef}</p>
            </div>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <AppButton actionType="secondary" size="small" onClick={onClose}>{t('back')}</AppButton>
            <div className="flex flex-wrap gap-2">
              {payeeCandidates.length > 0 && <AppButton actionType="secondary" surface="outlined" size="small" previewRestricted onClick={() => setSavePayeeOpen(true)} startIcon={<UserPlus size={16} />}>{isBn ? 'প্রাপক সংরক্ষণ' : 'Save Payee'}</AppButton>}
              {correctionEligible && <AppButton actionType="secondary" surface="outlined" size="small" previewRestricted onClick={() => setCorrOpen(true)} startIcon={<FileEdit size={16} />}>{t('applyForCorrection')}</AppButton>}
              {recipientViewMode && isAuthenticated && (domainState || onReportUnsolicited) && (
                <AppButton actionType="secondary" surface="outlined" size="small" previewRestricted data-testid="receipt-report-unsolicited-btn" onClick={() => { if (domainState) setUnsolicitedOpen(true); else onReportUnsolicited?.(); }} startIcon={<ShieldAlert size={16} />}>
                  {activeUnsolicitedReport ? (isBn ? `প্রতিবেদিত (${activeUnsolicitedReport.status})` : `Reported (${activeUnsolicitedReport.status})`) : (isBn ? 'অযাচিত প্রতিবেদন' : 'Report Unsolicited')}
                </AppButton>
              )}
              {cert && <AppButton actionType="secondary" surface="soft" size="small" onClick={() => setCertOpen(true)} startIcon={<Award size={16} />}>{zeroTax ? (isBn ? 'মূল্যায়ন সনদ' : 'Summary Sheet') : (isBn ? 'পেমেন্ট সনদ' : 'Certificate')}</AppButton>}
              <AppButton actionType="secondary" size="small" onClick={() => window.print()} startIcon={<Printer size={16} />}>{t('printChallan')}</AppButton>
              <AppButton actionType="primary" size="small" disabled={!canExportReceiptPdf} onClick={() => void handleDownloadPdf()} startIcon={<Download size={16} />}>{t('downloadChallan')}</AppButton>
            </div>
          </div>
        }
      >
        <div className="space-y-6">
          {exportError && <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">{exportError}</div>}
          {recipientViewMode && <div data-testid="receipt-recipient-scope-banner" className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200">{isBn ? 'প্রাপক বরাদ্দ রসিদ — শুধুমাত্র আপনার নিশ্চিতকৃত অংশ দেখানো হচ্ছে।' : 'Recipient Allocation Receipt — Only your confirmed allocation is included; unrelated batch recipients are hidden.'}</div>}
          {focusedRecipient && (
            <div data-testid="receipt-beneficiary-allocation-banner" className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs flex flex-wrap items-center justify-between gap-2">
              <div><span className="font-semibold text-teal-900 dark:text-teal-200 block">{isBn ? 'এই বেনিফিশিয়ারির বরাদ্দ অংশ' : 'Focused Beneficiary Allocation Share'}</span><span className="font-mono text-slate-700 dark:text-slate-300">{focusedRecipient.name?.trim() ? `${focusedRecipient.name} (${focusedRecipient.tin})` : focusedRecipient.tin}</span></div>
              <div className="text-right font-mono"><div className="font-bold text-sm text-teal-700 dark:text-teal-300">৳ {focusedRecipient.allocatedAmount.toLocaleString()}</div><div className="text-[11px] text-slate-500">{isBn ? 'সম্মিলিত ব্যাচ মোট:' : 'Combined Batch Total:'} ৳ {transaction.totalAmount.toLocaleString()}</div></div>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg text-xs">
            <div><span className="text-slate-500 block">{t('challanNumberLabel')}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{formatChallanDisplay(transaction.challanNumber, zeroTax, isBn, transaction.status)}</strong></div>
            <div><span className="text-slate-500 block">{isBn ? 'ব্যাংক রেফারেন্স' : 'Bank Reference'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{formatBankRefDisplay(transaction.bankRef, zeroTax, isBn, transaction.status)}</strong></div>
            <div><span className="text-slate-500 block">{isBn ? 'তারিখ ও অবস্থা' : 'Date & Status'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm">{new Date(transaction.createdAt).toLocaleString()} · {transaction.status}</strong></div>
            <div><span className="text-slate-500 block">{t('taxpayerTin')}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{transaction.taxpayerTin || (transaction.originMode === 'signed_in' ? (isBn ? 'অপ্রদত্ত' : 'Not provided') : 'Walk-In')}</strong></div>
            <div><span className="text-slate-500 block">{transaction.giftDetails ? (isBn ? 'প্রকৃত পেমেন্টকারী' : 'Actual Payer') : t('name')}</span><strong className="text-slate-900 dark:text-slate-100 text-sm">{transaction.taxpayerName}</strong></div>
            <div><span className="text-slate-500 block">{isBn ? 'পেমেন্ট মাধ্যম' : 'Payment Channel'}</span><strong className="text-sm font-semibold text-teal-700 dark:text-teal-400">{formatChannelSummary({ paymentChannel: transaction.paymentChannel, paymentChannelMode: transaction.paymentChannelMode, isZeroTax: zeroTax, isBn })}</strong></div>
            {transaction.receiptMobile && <div><span className="text-slate-500 block">{isBn ? 'রসিদ মোবাইল' : 'Receipt Mobile'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{transaction.receiptMobile}</strong></div>}
            {transaction.receiptEmail && <div><span className="text-slate-500 block">{isBn ? 'ইমেইল' : 'Payer Email'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm break-all">{transaction.receiptEmail}</strong></div>}
            {transaction.nbrNoticeReference && <div><span className="text-slate-500 block">{isBn ? 'রেফারেন্স' : 'Payer Reference'}</span><strong className="text-slate-900 dark:text-slate-100 text-sm break-words">{transaction.nbrNoticeReference}</strong></div>}
            {transaction.giftDate && isValidYmd(transaction.giftDate) && <div data-testid="receipt-gift-date"><span className="text-slate-500 block">{t('giftDate')}</span><strong className="text-slate-900 dark:text-slate-100 text-sm font-mono">{transaction.giftDate}</strong></div>}
            {transaction.category === 'travel_tax' && <TravelManifestBlock travelDetails={transaction.travelDetails} totalAmount={transaction.totalAmount} testId="receipt-travel-summary" />}
          </div>
          {transaction.giftDetails ? (
            <div data-testid="receipt-gift-attribution" className="p-3 bg-teal-50 dark:bg-teal-950/30 rounded-lg border border-teal-200 dark:border-teal-800 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div><span className="font-semibold text-teal-900 dark:text-teal-200 block">{isBn ? 'ক্রেডিট ও পক্ষভুক্তি (দাতা / On Behalf Of)' : 'Credit Attribution & On Behalf Of (Donor)'}</span><span className="text-slate-700 dark:text-slate-300 font-mono">{transaction.giftDetails.onBehalfOfName} ({transaction.giftDetails.onBehalfOfTin})</span></div>
              <div><span className="font-semibold text-teal-900 dark:text-teal-200 block">{isBn ? 'যার মাধ্যমে (গ্রহীতা / Through)' : 'Through (Donee & Relationship)'}</span><span className="text-slate-700 dark:text-slate-300 font-mono">{transaction.giftDetails.throughName} ({transaction.giftDetails.throughTin}) · {transaction.giftDetails.relationshipTag}</span></div>
              <div><span className="font-semibold text-teal-900 dark:text-teal-200 block">{isBn ? 'ঘোষিত দানের মূল্য' : 'Declared Gift Value'}</span><span className="font-mono">৳ {formatTakaAmount(transaction.giftDetails.giftValue)}</span></div>
              <div><span className="font-semibold text-teal-900 dark:text-teal-200 block">{t('giftDescription')}</span><span>{transaction.giftDetails.description || '—'}</span></div>
              {transaction.giftDetails.remarks && <div className="sm:col-span-2" data-testid="receipt-gift-remarks"><span className="font-semibold text-teal-900 dark:text-teal-200 block">{t('giftRemarksOptional')}</span><span className="whitespace-pre-wrap break-words block">{transaction.giftDetails.remarks}</span></div>}
            </div>
          ) : transaction.beneficiaryTin ? (
            <div className="p-3 bg-teal-50 dark:bg-teal-950/30 rounded-lg border border-teal-200 dark:border-teal-800 text-xs">
              <span className="font-semibold text-teal-900 dark:text-teal-200">{isBn ? 'প্রাপকের পক্ষে দাখিলকৃত: ' : 'Filed On Behalf Of Beneficiary: '}</span>
              <span className="text-slate-700 dark:text-slate-300">{transaction.beneficiaryName} ({transaction.beneficiaryTin})</span>
            </div>
          ) : null}
          <div>
            <div className="flex items-center justify-between mb-3"><h4 className="text-sm font-semibold text-slate-900 dark:text-white">{isBn ? 'কর খাত বিভাজন' : 'Tax Head Allocations'}</h4><span className="text-xs font-bold text-teal-700 dark:text-teal-400 font-mono">{isBn ? 'নমুনা মোট' : 'Sample Total'}: ৳ {formatTakaAmount(transaction.totalAmount)}</span></div>
            <AppTable<PaymentLineItem> columns={columns} data={sortedData} keyExtractor={(_, i) => String(i)} sortState={sortState} onSort={handleSort} />
          </div>
          {Boolean(transaction.remarks) && (
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-200 block">{isBn ? 'পেমেন্ট মন্তব্য / চালান রেফারেন্স' : 'Payment Remarks / Invoice Reference'}</span>
              <p data-testid="receipt-payment-remarks" className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words m-0">{transaction.remarks}</p>
            </div>
          )}
          <div className={`flex items-center gap-3 p-3 rounded-lg border text-xs ${isPending ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200' : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'}`}>
            {isPending ? <ShieldAlert size={20} className="shrink-0 text-amber-600" /> : <ShieldCheck size={20} className="shrink-0 text-emerald-600" />}
            <span>{zeroTax ? (isBn ? 'শূন্য-কর মূল্যায়ন বিবরণী: কোনো আর্থিক নিষ্পত্তি, সরকারি চালান বা কর ক্রেডিট ইস্যু করা হয়নি।' : 'Zero-tax assessment summary only. No financial settlement, official challan, or tax credit has been issued.') : isPending ? (isBn ? 'কাউন্টারে জমা (OTC) এখনও অপেক্ষমাণ। ব্যাংক কাউন্টার থেকে নিশ্চিত না হওয়া পর্যন্ত এটি সম্পন্ন পেমেন্ট বা সরকারি চালান নয়।' : 'Over-the-Counter (OTC) deposit is Pending confirmation. This deposit slip is NOT a completed payment receipt or official challan.') : (isBn ? 'এটি কেবল একটি নমুনা রসিদ। কোনো পেমেন্ট বা সরকারি চালান ইস্যু করা হয়নি।' : 'Illustrative receipt only. No payment or official challan has been issued.')}</span>
          </div>
          {canExportReceiptPdf && <div className="fixed -left-[9999px] top-0 w-[760px]" aria-hidden="true"><ReceiptExportPaper transaction={transaction} paperRef={paperRef} /></div>}
        </div>
      </AppDialog>
      {cert && <PaymentCertificateDialog open={certOpen} onClose={() => setCertOpen(false)} transaction={transaction} isAuthenticated={isAuthenticated} disablePortal={disablePortal} />}
      {correctionEligible && <CorrectionRequestModal open={corrOpen} onClose={() => setCorrOpen(false)} initialTransaction={transaction} disablePortal={disablePortal} />}
      {domainState && payeeCandidates.length > 0 && <SaveBeneficiaryFromTxModal open={savePayeeOpen} onClose={() => setSavePayeeOpen(false)} transaction={transaction} payerTin={transaction.taxpayerTin} beneficiaries={domainState.beneficiaries} lists={domainState.beneficiaryLists} onSaveBeneficiary={domainState.addBeneficiary} disablePortal={disablePortal} onSaved={(savedLabel) => setToastMsg(isBn ? `${savedLabel} প্রাপক হিসেবে সংরক্ষিত হয়েছে` : `Saved ${savedLabel} to Beneficiaries`)} />}
      {domainState && recipientReportEntry && <UnsolicitedReportDialog open={unsolicitedOpen} onClose={() => setUnsolicitedOpen(false)} entry={recipientReportEntry} recipientScope={scope} existingReports={domainState.unsolicitedReports} onSubmitReport={(inp) => { const r = domainState.reportUnsolicitedPayment(inp); if (r) setToastMsg(isBn ? `অযাচিত প্রতিবেদন (${r.ticketNumber}) জমা হয়েছে` : `Logged report ${r.ticketNumber}`); return r; }} disablePortal={disablePortal} />}
      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </>
  );
};
