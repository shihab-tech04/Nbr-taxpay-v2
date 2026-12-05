import React, { useRef, useState } from 'react';
import { Award, Bell } from 'lucide-react';
import { AppToast } from '../../design-system/feedback';
import { AppDialog } from '../../design-system/modals';
import { exportCertificateElementToPdf } from '../../shared/certificatePdfExport';
import { buildPaymentCertificateRecord } from '../../shared/certificateUtils';
import { isTransactionCorrectionEligible } from '../../shared/correctionLogic';
import { useOptionalDomainState } from '../../shared/DomainStateContext';
import type { QueuedFirstLoginNotice } from '../../shared/firstLoginNotices';
import { useOptionalSession } from '../../shared/SessionContext';
import type { PaymentTransaction } from '../../types/tax';
import { CorrectionRequestModal } from '../corrections/CorrectionRequestModal';
import { ReceivedNoticeListCard } from './ReceivedNoticeListCard';
import { ReceivedNoticeCertificateActions, ReceivedNoticeCertificateView } from './ReceivedNoticeCertificateView';

interface ReceivedPaymentNoticeModalProps {
  recipientNotices: readonly QueuedFirstLoginNotice[];
  isBn: boolean;
  disablePortal?: boolean;
  onLockSnapshot: () => void;
  onReleaseSnapshot: () => void;
  onDismissBatch: (noticeIds: readonly string[], skipMarkReadIds: readonly string[]) => void;
  onMarkNotificationRead?: (notificationId: string) => void;
  onToggleNotificationRead?: (notificationId: string) => void;
  onReportPayment?: (notice: QueuedFirstLoginNotice) => void;
}

export const ReceivedPaymentNoticeModal: React.FC<ReceivedPaymentNoticeModalProps> = ({
  recipientNotices, isBn, disablePortal = false, onLockSnapshot, onReleaseSnapshot,
  onDismissBatch, onMarkNotificationRead, onToggleNotificationRead, onReportPayment,
}) => {
  const domainState = useOptionalDomainState();
  const session = useOptionalSession();
  const paperRef = useRef<HTMLElement>(null);
  const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(null);
  const [readOverrides, setReadOverrides] = useState<Record<string, boolean>>({});
  const [correctionTx, setCorrectionTx] = useState<PaymentTransaction | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const activeCertNotice = selectedNoticeId ? recipientNotices.find((n) => n.id === selectedNoticeId) ?? null : null;
  if (recipientNotices.length === 0) return null;

  const resolveUnread = (notice: QueuedFirstLoginNotice): boolean => (
    Object.prototype.hasOwnProperty.call(readOverrides, notice.id) ? !readOverrides[notice.id] : (notice.isUnread ?? true)
  );
  const resetLocalSession = () => {
    onReleaseSnapshot(); setSelectedNoticeId(null); setReadOverrides({}); setCorrectionTx(null); setExportError(null);
  };
  const dismissRecipientModal = () => {
    const ids = recipientNotices.map((n) => n.id);
    const skipIds = ids.filter((id) => readOverrides[id] === false);
    resetLocalSession();
    onDismissBatch(ids, skipIds);
  };
  const handleViewCertificate = (notice: QueuedFirstLoginNotice) => {
    onLockSnapshot(); setSelectedNoticeId(notice.id); setExportError(null);
    if (resolveUnread(notice)) {
      setReadOverrides((prev) => ({ ...prev, [notice.id]: true }));
      if (notice.notificationId) onMarkNotificationRead?.(notice.notificationId);
    }
  };
  const handleToggleCertRead = (notice: QueuedFirstLoginNotice) => {
    const currentlyUnread = resolveUnread(notice);
    setReadOverrides((prev) => ({ ...prev, [notice.id]: currentlyUnread }));
    if (notice.notificationId) onToggleNotificationRead?.(notice.notificationId);
  };
  const handleReportFromModal = (notice: QueuedFirstLoginNotice) => {
    const otherIds = recipientNotices.map((n) => n.id).filter((id) => id !== notice.id);
    resetLocalSession();
    if (otherIds.length > 0) onDismissBatch(otherIds, []);
    onReportPayment?.(notice);
  };

  const activeEntryTx = activeCertNotice?.receivedEntry?.redactedTransaction ?? null;
  const activeCert = activeEntryTx ? buildPaymentCertificateRecord(activeEntryTx, true) : null;
  const correctionEligible = Boolean(
    domainState && isTransactionCorrectionEligible(activeEntryTx, domainState.activeScope, Boolean(session?.isAuthenticated))
  );
  const handleDownload = async () => {
    if (!activeCert) return;
    setExportError(null);
    if (await exportCertificateElementToPdf(activeCert, paperRef.current, 'certificate')) {
      setToastMsg(isBn ? `${activeCert.certificateId}.pdf ডাউনলোড হয়েছে` : `Downloaded ${activeCert.certificateId}.pdf`);
    } else {
      setExportError(isBn ? 'পিডিএফ ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Could not export PDF. Please retry.');
    }
  };

  const listTitle = recipientNotices.length === 1
    ? (isBn ? recipientNotices[0].titleBn : recipientNotices[0].titleEn)
    : (isBn ? `প্রাপ্ত পেমেন্ট বিজ্ঞপ্তি (${recipientNotices.length}টি)` : `Received Payment Notices (${recipientNotices.length})`);
  const hasCertActions = Boolean(activeCertNotice && (onReportPayment || activeCertNotice.notificationId || activeCert || correctionEligible));

  return (
    <>
      <AppDialog
        open
        disablePortal={disablePortal}
        onClose={dismissRecipientModal}
        onBack={activeCertNotice ? () => { setSelectedNoticeId(null); setExportError(null); } : undefined}
        backLabel={isBn ? 'প্রাপ্ত পেমেন্ট তালিকায় ফিরুন' : 'Back to received payments'}
        closeLabel={isBn ? 'বিজ্ঞপ্তি বন্ধ করুন' : 'Close notification'}
        maxWidth={activeCertNotice ? false : 'sm'}
        modalSize={activeCertNotice ? 'receipt' : undefined}
        headerVariant="v1"
        responsiveBottomSheet
        id="first-login-notice-dialog"
        title={
          <div className="flex items-start gap-2.5">
            {activeCertNotice ? <Award className="text-citizen-primary shrink-0 mt-0.5" size={20} /> : <Bell className="text-citizen-primary shrink-0 mt-0.5" size={20} />}
            <span className="whitespace-normal break-words">{activeCertNotice ? (isBn ? 'প্রাপ্ত পেমেন্ট সনদ' : 'Received Payment Certificate') : listTitle}</span>
          </div>
        }
        subtitle={
          activeCertNotice
            ? (activeCert ? `${activeCert.certificateId} · ${activeCert.transactionRef}` : activeCertNotice.issuedAt)
            : (isBn ? `আপনার যাচাইকৃত টিআইএন-এ নথিভুক্ত পেমেন্ট (${recipientNotices.length}টি) · ${recipientNotices[0].issuedAt}` : `Recorded payments under your verified TIN (${recipientNotices.length}) · ${recipientNotices[0].issuedAt}`)
        }
        actions={hasCertActions && activeCertNotice ? (
          <ReceivedNoticeCertificateActions
            hasCertificate={Boolean(activeCert)} isUnread={resolveUnread(activeCertNotice)} isBn={isBn}
            canToggleRead={Boolean(activeCertNotice.notificationId)} correctionEligible={correctionEligible}
            onToggleRead={() => handleToggleCertRead(activeCertNotice)} onDownload={() => void handleDownload()}
            onReportPayment={onReportPayment ? () => handleReportFromModal(activeCertNotice) : undefined}
            onApplyCorrection={correctionEligible && activeEntryTx ? () => setCorrectionTx(activeEntryTx) : undefined}
          />
        ) : undefined}
      >
        <div data-testid="authenticated-received-payment-notice" className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
          {activeCertNotice ? (
            <ReceivedNoticeCertificateView
              notice={activeCertNotice} cert={activeCert} paperRef={paperRef} exportError={exportError} isBn={isBn}
              onCopySuccess={(id) => setToastMsg(isBn ? `${id} কপি হয়েছে` : `Copied ${id} to clipboard`)}
              onRetryDownload={() => void handleDownload()}
            />
          ) : (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isBn
                  ? 'আপনার যাচাইকৃত করদাতা প্রোফাইলে নথিভুক্ত পেমেন্টসমূহ নিচে দেখুন। সনদ দেখতে View Certificate-এ ক্লিক করুন বা অপরিচিত পেমেন্ট রিপোর্ট করুন।'
                  : 'Review payments recorded under your verified taxpayer profile. Select View Certificate to inspect details or Report Payment if unrecognized.'}
              </p>
              <div data-testid="received-notice-scroll-list" className="max-h-[58dvh] sm:max-h-[460px] overflow-y-auto space-y-3 pr-1">
                {recipientNotices.map((notice, idx) => (
                  <ReceivedNoticeListCard
                    key={notice.id} notice={notice} index={idx} isBn={isBn} isUnread={resolveUnread(notice)}
                    onViewCertificate={handleViewCertificate} onReportPayment={onReportPayment ? handleReportFromModal : undefined}
                  />
                ))}
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {isBn ? 'শুধু নথিভুক্ত পেমেন্ট; সরকারি নিষ্পত্তি বা কর ক্রেডিট নিশ্চিত নয়।' : 'Recorded payment only; settlement and tax credit are not confirmed.'}
              </p>
            </>
          )}
        </div>
      </AppDialog>
      {correctionEligible && correctionTx && (
        <CorrectionRequestModal open onClose={() => setCorrectionTx(null)} initialTransaction={correctionTx} disablePortal={disablePortal} />
      )}
      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" anchorOrigin={{ vertical: 'top', horizontal: 'center' }} />
    </>
  );
};
