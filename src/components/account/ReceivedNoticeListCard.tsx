import React from 'react';
import { Award, ShieldAlert } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import type { QueuedFirstLoginNotice } from '../../shared/firstLoginNotices';
import { ReceivedPaymentNoticeDetails } from '../history/ReceivedPaymentNoticeDetails';

interface ReceivedNoticeListCardProps {
  notice: QueuedFirstLoginNotice;
  index: number;
  isBn: boolean;
  isUnread: boolean;
  onViewCertificate: (notice: QueuedFirstLoginNotice) => void;
  onReportPayment?: (notice: QueuedFirstLoginNotice) => void;
}

export const ReceivedNoticeListCard: React.FC<ReceivedNoticeListCardProps> = ({
  notice,
  index,
  isBn,
  isUnread,
  onViewCertificate,
  onReportPayment,
}) => {
  const title = isBn ? notice.titleBn : notice.titleEn;
  const surfaceClass = isUnread
    ? 'border-citizen-border border-l-4 border-l-citizen-primary bg-citizen-surface-selected'
    : 'border-citizen-border bg-citizen-surface';

  return (
    <article
      data-testid={index === 0 ? 'received-notice-card' : `received-notice-card-${notice.id}`}
      data-unread={isUnread ? 'true' : 'false'}
      className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${surfaceClass}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-sm leading-snug font-normal text-citizen-text flex items-center gap-2">
          {isUnread && <span className="inline-block w-2 h-2 rounded-full bg-citizen-primary shrink-0" aria-hidden="true" />}
          <span>{title}</span>
        </h3>
        <span className="text-sm font-mono font-normal text-citizen-muted shrink-0">
          {notice.issuedAt}
        </span>
      </div>

      {notice.receivedEntry ? (
        <ReceivedPaymentNoticeDetails entry={notice.receivedEntry} isBn={isBn} variant="notice" />
      ) : (
        <p className="text-sm font-normal text-citizen-text leading-relaxed">
          {isBn ? notice.bodyBn : notice.bodyEn}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {onReportPayment && (
          <AppButton
            actionType="secondary"
            surface="outlined"
            geometry="action"
            size="small"
            startIcon={<ShieldAlert size={15} />}
            data-testid={index === 0 ? 'received-notice-report' : `received-notice-report-${notice.id}`}
            onClick={() => onReportPayment(notice)}
          >
            {isBn ? 'পেমেন্ট রিপোর্ট করুন' : 'Report Payment'}
          </AppButton>
        )}

        <AppButton
          actionType="primary"
          geometry="action"
          size="small"
          startIcon={<Award size={15} />}
          data-testid={index === 0 ? 'received-notice-view-cert' : `received-notice-view-cert-${notice.id}`}
          onClick={() => onViewCertificate(notice)}
        >
          {isBn ? 'সনদ দেখুন' : 'View Certificate'}
        </AppButton>
      </div>
    </article>
  );
};
