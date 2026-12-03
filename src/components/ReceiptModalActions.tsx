import React from 'react';
import { useTranslation } from 'react-i18next';
import { Download, FileEdit, Mail, MailOpen, Printer, RotateCcw, ShieldAlert, UserPlus } from 'lucide-react';
import { AppButton } from '../design-system/buttons';
import type { PaymentTransaction, UnsolicitedPaymentReport } from '../types/tax';

interface ReceiptModalActionsProps {
  transaction: PaymentTransaction;
  hasCertificate: boolean;
  isAuthenticated: boolean;
  recipientViewMode: boolean;
  hasPayeeCandidates: boolean;
  correctionEligible: boolean;
  canReportPayment: boolean;
  activeUnsolicitedReport?: UnsolicitedPaymentReport;
  isRecordRead?: boolean;
  onToggleRead?: () => void;
  onPayAgain?: (tx: PaymentTransaction) => void;
  onOpenSavePayee: () => void;
  onOpenCorrection: () => void;
  onOpenReportPayment: () => void;
  onPrint: () => void;
  onDownloadPdf: () => void;
}

export function hasVisibleReceiptModalActions(props: Pick<
  ReceiptModalActionsProps,
  | 'transaction'
  | 'hasCertificate'
  | 'isAuthenticated'
  | 'recipientViewMode'
  | 'hasPayeeCandidates'
  | 'correctionEligible'
  | 'canReportPayment'
  | 'onToggleRead'
  | 'onPayAgain'
>): boolean {
  const showPayAgain = Boolean(!props.recipientViewMode && props.transaction.status === 'Completed' && props.onPayAgain);
  const showToggleRead = Boolean(props.recipientViewMode && props.isAuthenticated && props.onToggleRead);
  const showReport = Boolean(props.recipientViewMode && props.isAuthenticated && props.canReportPayment);
  return Boolean(
    props.hasCertificate ||
      showPayAgain ||
      props.hasPayeeCandidates ||
      props.correctionEligible ||
      showToggleRead ||
      showReport
  );
}

export const ReceiptModalActions: React.FC<ReceiptModalActionsProps> = ({
  transaction,
  hasCertificate,
  isAuthenticated,
  recipientViewMode,
  hasPayeeCandidates,
  correctionEligible,
  canReportPayment,
  activeUnsolicitedReport,
  isRecordRead,
  onToggleRead,
  onPayAgain,
  onOpenSavePayee,
  onOpenCorrection,
  onOpenReportPayment,
  onPrint,
  onDownloadPdf,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';

  return (
    <div className="flex flex-wrap items-center justify-end gap-2 w-full">
      <div className="flex flex-wrap justify-end gap-2">
        {!recipientViewMode && transaction.status === 'Completed' && onPayAgain && (
          <AppButton
            actionType="secondary"
            surface="soft"
            size="small"
            data-testid="receipt-pay-again-btn"
            onClick={() => onPayAgain(transaction)}
            startIcon={<RotateCcw size={15} />}
          >
            {t('payAgain')}
          </AppButton>
        )}
        {hasPayeeCandidates && (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid="receipt-save-payee-btn"
            onClick={onOpenSavePayee}
            startIcon={<UserPlus size={15} />}
          >
            {isBn ? 'বেনিফিশিয়ারিতে সংরক্ষণ' : 'Save Payee'}
          </AppButton>
        )}
        {correctionEligible && (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid="receipt-correction-btn"
            onClick={onOpenCorrection}
            startIcon={<FileEdit size={15} />}
          >
            {isBn ? 'সংশোধন আবেদন' : 'Request Correction'}
          </AppButton>
        )}
        {recipientViewMode && isAuthenticated && canReportPayment && (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid="receipt-report-unsolicited-btn"
            onClick={onOpenReportPayment}
            startIcon={<ShieldAlert size={15} className="text-amber-600" />}
          >
            {activeUnsolicitedReport ? (isBn ? 'প্রতিবেদিত রিপোর্ট দেখুন' : 'View Report Status') : (isBn ? 'অপরিচিত পেমেন্ট রিপোর্ট' : 'Report Unsolicited')}
          </AppButton>
        )}
        {recipientViewMode && isAuthenticated && onToggleRead && (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid="receipt-toggle-read-btn"
            onClick={onToggleRead}
            startIcon={isRecordRead ? <MailOpen size={15} /> : <Mail size={15} />}
          >
            {isRecordRead ? (isBn ? 'অপঠিত চিহ্নিত করুন' : 'Mark unread') : (isBn ? 'পঠিত হিসেবে চিহ্নিত করুন' : 'Mark as read')}
          </AppButton>
        )}
        {hasCertificate && (
          <>
            <AppButton actionType="secondary" size="small" onClick={onPrint} startIcon={<Printer size={15} />}>
              {isBn ? 'প্রিন্ট' : 'Print'}
            </AppButton>
            <AppButton
              actionType="primary"
              size="small"
              onClick={onDownloadPdf}
              startIcon={<Download size={15} />}
            >
              {isBn ? 'পিডিএফ ডাউনলোড' : 'Download PDF'}
            </AppButton>
          </>
        )}
      </div>
    </div>
  );
};
