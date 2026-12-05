import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Award } from 'lucide-react';
import type { PaymentTransaction } from '../../types/tax';
import { AppStateView, AppToast } from '../../design-system/feedback';
import { AppDialog } from '../../design-system/modals';
import { exportCertificateElementToPdf, printCertificateElement } from '../../shared/certificatePdfExport';
import { buildPaymentCertificateRecord } from '../../shared/certificateUtils';
import { useOptionalDomainState } from '../../shared/DomainStateContext';
import { isZeroTaxRecord } from '../payments/transactionDisplayUtils';
import { ReceiptModalActions } from '../ReceiptModalActions';
import { CertificateExportErrorAlert } from './CertificateExportErrorAlert';
import { CertificatePaper } from './CertificatePaper';

interface PaymentCertificateDialogProps {
  open: boolean;
  onClose: () => void;
  transaction: PaymentTransaction | null;
  isAuthenticated: boolean;
  activeScope?: string;
  disablePortal?: boolean;
}

export const PaymentCertificateDialog: React.FC<PaymentCertificateDialogProps> = ({
  open,
  onClose,
  transaction,
  isAuthenticated,
  activeScope,
  disablePortal = false,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const domainState = useOptionalDomainState();
  const resolvedScope = activeScope ?? domainState?.activeScope;
  const paperRef = useRef<HTMLElement>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastFailedAction, setLastFailedAction] = useState<'pdf' | 'print' | null>(null);

  if (!transaction) return null;

  const isForeignScope = Boolean(
    resolvedScope && transaction.ownerScope && transaction.ownerScope !== resolvedScope
  );
  const cert = isForeignScope ? null : buildPaymentCertificateRecord(transaction, isAuthenticated);
  const zeroTax = isZeroTaxRecord(transaction);

  const handleDownload = async () => {
    if (!cert) return;
    setExportError(null);
    setLastFailedAction(null);
    const ok = await exportCertificateElementToPdf(cert, paperRef.current, 'certificate');
    if (ok) {
      setToastMsg(isBn ? `${cert.certificateId}.pdf ডাউনলোড হয়েছে` : `Downloaded ${cert.certificateId}.pdf`);
    } else {
      setLastFailedAction('pdf');
      setExportError(isBn ? 'পিডিএফ ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Could not export PDF. Please retry.');
    }
  };

  const handlePrint = async () => {
    if (!cert) return;
    setExportError(null);
    setLastFailedAction(null);
    const ok = await printCertificateElement(cert, paperRef.current);
    if (!ok) {
      setLastFailedAction('print');
      setExportError(isBn ? 'প্রিন্ট প্রিভিউ তৈরি করা যায়নি। আবার চেষ্টা করুন।' : 'Could not prepare print view. Please retry.');
    }
  };

  return (
    <>
      <AppDialog
        open={open}
        onClose={onClose}
        modalSize="receipt"
        headerVariant="v1"
        responsiveBottomSheet
        disablePortal={disablePortal}
        id="payment-certificate-dialog"
        title={
          <div className="flex items-center gap-2.5">
            <Award className="text-citizen-primary shrink-0" size={22} />
            <div className="min-w-0">
              <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                {zeroTax
                  ? (isBn ? 'শূন্য-কর মূল্যায়ন বিবরণী' : 'Zero-Tax Assessment Summary')
                  : (isBn ? 'সহজকর পেমেন্ট সনদ' : 'Sohojkor Payment Certificate')}
              </div>
              <div className="text-sm font-mono text-slate-500 font-normal">
                {cert ? `${cert.certificateId} · ${cert.transactionRef}` : transaction.transactionRef}
              </div>
            </div>
          </div>
        }
        closeLabel={isBn ? 'সনদ বন্ধ করুন' : 'Close certificate'}
        actions={
          cert ? (
            <ReceiptModalActions
              transaction={transaction}
              hasCertificate
              isAuthenticated={isAuthenticated}
              recipientViewMode={false}
              hasPayeeCandidates={false}
              correctionEligible={false}
              canReportPayment={false}
              onOpenSavePayee={() => {}}
              onOpenCorrection={() => {}}
              onOpenReportPayment={() => {}}
              onPrint={() => void handlePrint()}
              onDownloadPdf={() => void handleDownload()}
            />
          ) : undefined
        }
      >
        {!cert ? (
          <AppStateView
            variant="error"
            title={isBn ? 'সনদ প্রিভিউ অনুপলব্ধ' : 'Certificate Preview Unavailable'}
            description={
              isBn
                ? 'লেনদেনের মোট অঙ্ক ও কর খাতের যোগফল সমন্বিত নয় অথবা লেনদেনটি সম্পন্ন হয়নি।'
                : 'Transaction allocations could not be reconciled or payment status is not completed.'
            }
          />
        ) : (
          <div className="space-y-3">
            <CertificateExportErrorAlert
              error={exportError}
              isBn={isBn}
              onRetry={lastFailedAction === 'print' ? () => void handlePrint() : lastFailedAction === 'pdf' ? () => void handleDownload() : undefined}
            />
            <CertificatePaper
              cert={cert}
              paperRef={paperRef}
              onCopySuccess={(id) =>
                setToastMsg(isBn ? `${id} কপি হয়েছে` : `Copied ${id} to clipboard`)
              }
            />
          </div>
        )}
      </AppDialog>
      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </>
  );
};
