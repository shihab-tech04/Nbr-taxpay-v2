import React from 'react';
import { Download, Mail, MailOpen, Printer, ShieldAlert } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import type { PaymentCertificateRecord } from '../../shared/certificateUtils';
import type { QueuedFirstLoginNotice } from '../../shared/firstLoginNotices';
import { CertificatePaper } from '../certificates/CertificatePaper';
import { ReceivedPaymentNoticeDetails } from '../history/ReceivedPaymentNoticeDetails';

interface ReceivedNoticeCertificateViewProps {
  notice: QueuedFirstLoginNotice;
  cert: PaymentCertificateRecord | null;
  paperRef: React.RefObject<HTMLElement | null>;
  exportError: string | null;
  isBn: boolean;
  onCopySuccess: (id: string) => void;
}

export const ReceivedNoticeCertificateView: React.FC<ReceivedNoticeCertificateViewProps> = ({
  notice,
  cert,
  paperRef,
  exportError,
  isBn,
  onCopySuccess,
}) => {
  const entry = notice.receivedEntry;

  return (
    <div data-testid="received-notice-certificate-view" className="space-y-3">
      {exportError && (
        <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {exportError}
        </div>
      )}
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
  onToggleRead: () => void;
  onPrint: () => void;
  onDownload: () => void;
  onReportPayment?: () => void;
}

export const ReceivedNoticeCertificateActions: React.FC<ReceivedNoticeCertificateActionsProps> = ({
  hasCertificate,
  isUnread,
  isBn,
  canToggleRead,
  onToggleRead,
  onPrint,
  onDownload,
  onReportPayment,
}) => (
  <div className="flex flex-wrap items-center justify-end gap-2 w-full">
    {onReportPayment && (
      <AppButton
        actionType="secondary"
        surface="outlined"
        size="small"
        startIcon={<ShieldAlert size={15} />}
        data-testid="received-notice-cert-report"
        onClick={onReportPayment}
      >
        {isBn ? 'পেমেন্ট রিপোর্ট করুন' : 'Report Payment'}
      </AppButton>
    )}
    {canToggleRead && (
      <AppButton
        actionType="secondary"
        surface="outlined"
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
    {hasCertificate && (
      <>
        <AppButton
          actionType="secondary"
          size="small"
          startIcon={<Printer size={15} />}
          onClick={onPrint}
        >
          {isBn ? 'প্রিন্ট' : 'Print'}
        </AppButton>
        <AppButton
          actionType="primary"
          size="small"
          startIcon={<Download size={15} />}
          onClick={onDownload}
        >
          {isBn ? 'পিডিএফ ডাউনলোড' : 'Download PDF'}
        </AppButton>
      </>
    )}
  </div>
);
