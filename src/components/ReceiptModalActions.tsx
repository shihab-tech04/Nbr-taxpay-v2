import React from 'react';
import { useTranslation } from 'react-i18next';
import { Download, FileEdit, Mail, MailOpen, Printer, RotateCcw, ShieldAlert, UserPlus } from 'lucide-react';
import { AppButton } from '../design-system/buttons';
import type { PaymentTransaction, UnsolicitedPaymentReport } from '../types/tax';

export interface ReceiptModalActionsProps {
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
    <>
      {!recipientViewMode && transaction.status === 'Completed' && onPayAgain && (
        <AppButton
          actionType="secondary"
          surface="soft"
          geometry="action"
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
          geometry="action"
          size="small"
          previewRestricted
          data-testid="receipt-save-payee-btn"
          onClick={onOpenSavePayee}
          startIcon={<UserPlus size={15} />}
        >
          {isBn ? 'প্রাপক সংরক্ষণ' : 'Save Payee'}
        </AppButton>
      )}
      {correctionEligible && (
        <AppButton
          actionType="secondary"
          surface="outlined"
          geometry="action"
          size="small"
          previewRestricted
          data-testid="receipt-apply-correction-btn"
          onClick={onOpenCorrection}
          startIcon={<FileEdit size={15} />}
        >
          {t('applyForCorrection')}
        </AppButton>
      )}
      {recipientViewMode && isAuthenticated && onToggleRead && (
        <AppButton
          actionType="secondary"
          surface="outlined"
          geometry="action"
          size="small"
          data-testid="receipt-toggle-read-btn"
          onClick={onToggleRead}
          startIcon={isRecordRead ? <Mail size={15} /> : <MailOpen size={15} />}
        >
          {isRecordRead
            ? (isBn ? 'অপঠিত হিসেবে চিহ্নিত করুন' : 'Mark as Unread')
            : (isBn ? 'পঠিত হিসেবে চিহ্নিত করুন' : 'Mark as Read')}
        </AppButton>
      )}
      {recipientViewMode && isAuthenticated && canReportPayment && (
        <AppButton
          actionType="secondary"
          surface="outlined"
          geometry="action"
          size="small"
          previewRestricted
          data-testid="receipt-report-unsolicited-btn"
          onClick={onOpenReportPayment}
          startIcon={<ShieldAlert size={15} />}
        >
          {activeUnsolicitedReport
            ? (isBn ? `প্রতিবেদিত (${activeUnsolicitedReport.status})` : `Reported (${activeUnsolicitedReport.status})`)
            : (isBn ? 'পেমেন্ট রিপোর্ট করুন' : 'Report Payment')}
        </AppButton>
      )}
      {hasCertificate && (
        <>
          <AppButton actionType="secondary" geometry="action" size="small" onClick={onPrint} startIcon={<Printer size={15} />}>
            {isBn ? 'সনদ প্রিন্ট করুন' : 'Print certificate'}
          </AppButton>
          <AppButton
            actionType="primary"
            geometry="action"
            size="small"
            onClick={onDownloadPdf}
            startIcon={<Download size={15} />}
            sx={{ flex: '1 1 0' }}
          >
            {isBn ? 'ডাউনলোড' : 'Download'}
          </AppButton>
        </>
      )}
    </>
  );
};
