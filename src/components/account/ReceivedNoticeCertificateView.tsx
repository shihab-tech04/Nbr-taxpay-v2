import React from 'react';
import { useTranslation } from 'react-i18next';
import { Download, FileEdit, Mail, MailOpen, ShieldAlert } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import type { PaymentCertificateRecord } from '../../shared/certificateUtils';
import type { QueuedFirstLoginNotice } from '../../shared/firstLoginNotices';
import { CertificateExportErrorAlert } from '../certificates/CertificateExportErrorAlert';
import { CertificatePaper } from '../certificates/CertificatePaper';
import { ReceivedPaymentNoticeDetails } from '../history/ReceivedPaymentNoticeDetails';

interface ReceivedNoticeCertificateViewProps {
  notice: QueuedFirstLoginNotice;
  cert: PaymentCertificateRecord | null;
  paperRef: React.RefObject<HTMLElement | null>;
  exportError: string | null;
  isBn: boolean;
  onCopySuccess: (id: string) => void;
  onRetryDownload?: () => void;
}

export const ReceivedNoticeCertificateView: React.FC<ReceivedNoticeCertificateViewProps> = ({
  notice,
  cert,
  paperRef,
  exportError,
  isBn,
  onCopySuccess,
  onRetryDownload,
}) => {
  const entry = notice.receivedEntry;

  return (
    <div data-testid="received-notice-certificate-view" className="space-y-3">
      <CertificateExportErrorAlert error={exportError} isBn={isBn} onRetry={onRetryDownload} />
      {cert && entry ? (
        <CertificatePaper
          cert={cert}
          paperRef={paperRef}
          focusedTin={entry.recipientTin}
          maskPayerTin
          onCopySuccess={onCopySuccess}
        />
      ) : entry ? (
        <div className="space-y-3">
          <AppStateView
            variant="empty"
            className="max-w-none my-0"
            title={isBn ? 'সনদ প্রিভিউ অনুপলব্ধ' : 'Certificate Preview Unavailable'}
            description={
              isBn
                ? 'এই প্রাপ্ত পেমেন্টের বিস্তারিত তথ্য নিচে দেখানো হয়েছে।'
                : 'Showing the verified received-payment allocation summary below.'
            }
          />
          <ReceivedPaymentNoticeDetails entry={entry} isBn={isBn} variant="notice" />
        </div>
      ) : (
        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          {isBn ? notice.bodyBn : notice.bodyEn}
        </p>
      )}
    </div>
  );
};

interface ReceivedNoticeCertificateActionsProps {
  hasCertificate: boolean;
  isUnread: boolean;
  isBn: boolean;
  canToggleRead: boolean;
  correctionEligible?: boolean;
  onToggleRead: () => void;
  onDownload: () => void;
  onReportPayment?: () => void;
  onApplyCorrection?: () => void;
}

export const ReceivedNoticeCertificateActions: React.FC<ReceivedNoticeCertificateActionsProps> = ({
  hasCertificate,
  isUnread,
  isBn,
  canToggleRead,
  correctionEligible = false,
  onToggleRead,
  onDownload,
  onReportPayment,
  onApplyCorrection,
}) => {
  const { t } = useTranslation();
  return (
    <>
      {onReportPayment && (
        <AppButton
          actionType="secondary"
          surface="outlined"
          geometry="action"
          size="small"
          startIcon={<ShieldAlert size={15} />}
          data-testid="received-notice-cert-report"
          onClick={onReportPayment}
        >
          {isBn ? 'পেমেন্ট রিপোর্ট করুন' : 'Report Payment'}
        </AppButton>
      )}
      {correctionEligible && onApplyCorrection && (
        <AppButton
          actionType="secondary"
          surface="outlined"
          geometry="action"
          size="small"
          previewRestricted
          startIcon={<FileEdit size={15} />}
          data-testid="received-notice-apply-correction"
          onClick={onApplyCorrection}
        >
          {t('applyForCorrection')}
        </AppButton>
      )}
      {canToggleRead && (
        <AppButton
          actionType="secondary"
          surface="outlined"
          geometry="action"
          size="small"
          startIcon={isUnread ? <MailOpen size={15} /> : <Mail size={15} />}
          data-testid="received-notice-toggle-read"
          onClick={onToggleRead}
        >
          {isUnread
            ? (isBn ? 'পঠিত হিসেবে চিহ্নিত করুন' : 'Mark as Read')
            : (isBn ? 'অপঠিত হিসেবে চিহ্নিত করুন' : 'Mark as Unread')}
        </AppButton>
      )}
      {/* Notification certificate footer excludes Print and Pay Again; Download label follows exact V1 text. */}
      {hasCertificate && (
        <AppButton
          actionType="primary"
          geometry="action"
          size="small"
          startIcon={<Download size={15} />}
          onClick={onDownload}
          sx={{ flex: '1 1 0' }}
        >
          {isBn ? 'ডাউনলোড' : 'Download'}
        </AppButton>
      )}
    </>
  );
};
