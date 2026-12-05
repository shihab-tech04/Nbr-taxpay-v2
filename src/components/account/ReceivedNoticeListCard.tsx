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
    ? 'border-citizen-primary/25 dark:border-blue-800 bg-citizen-primary-light/80 dark:bg-blue-950/25'
    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900';

  return (
    <article
      data-testid={index === 0 ? 'received-notice-card' : `received-notice-card-${notice.id}`}
      data-unread={isUnread ? 'true' : 'false'}
      className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${surfaceClass}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className={`text-sm leading-snug text-slate-900 dark:text-white ${isUnread ? 'font-bold' : 'font-medium'}`}>
          {title}
        </h3>
        <span className="text-sm font-mono text-slate-500 dark:text-slate-400 shrink-0">
          {notice.issuedAt}
        </span>
      </div>

      {notice.receivedEntry ? (
        <ReceivedPaymentNoticeDetails entry={notice.receivedEntry} isBn={isBn} variant="notice" />
      ) : (
        <p className={`text-sm text-slate-700 dark:text-slate-200 leading-relaxed ${isUnread ? 'font-semibold' : ''}`}>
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
