import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDownLeft, ArrowUpRight, Bell, Check, FileEdit, FileWarning, Mail, Receipt, ShieldAlert } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { formatIsoToDhakaYmd, formatYmdDisplay } from '../../design-system/dates/dateUtils';
import type { AppNotification } from '../../types/tax';

interface NotificationItemCardProps {
  item: AppNotification;
  onMarkRead: (id: string) => void;
  onToggleRead?: (id: string) => void;
  onOpenTarget: (item: AppNotification) => void;
}

function getKindLabel(kind: AppNotification['kind'], isBn: boolean): string {
  switch (kind) {
    case 'payment': return isBn ? 'পেমেন্ট' : 'Payment';
    case 'recipient': return isBn ? 'প্রাপ্ত পেমেন্ট' : 'Received';
    case 'correction': return isBn ? 'সংশোধন' : 'Correction';
    case 'unsolicited': return isBn ? 'অযাচিত প্রতিবেদন' : 'Report';
    case 'draft': return isBn ? 'খসড়া' : 'Draft';
    default: return isBn ? 'অ্যাকাউন্ট ঘটনা' : 'Account Event';
  }
}

export const NotificationItemCard: React.FC<NotificationItemCardProps> = ({
  item,
  onMarkRead,
  onToggleRead,
  onOpenTarget,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const isUnread = !item.readAt;

  const KindIcon =
    item.kind === 'payment'
      ? Receipt
      : item.kind === 'recipient'
        ? ArrowDownLeft
        : item.kind === 'draft'
          ? FileEdit
          : item.kind === 'correction'
            ? FileWarning
            : item.kind === 'unsolicited'
              ? ShieldAlert
              : Bell;

  return (
    <article
      data-testid={`notification-card-${item.id}`}
      data-unread={isUnread ? 'true' : 'false'}
      className={`rounded-2xl border p-4 sm:p-5 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
        isUnread
          ? 'border-l-4 border-l-citizen-primary bg-citizen-surface-selected border-citizen-border'
          : 'bg-citizen-surface border-citizen-border'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            isUnread
              ? 'bg-taxpay-primary text-white'
              : 'bg-citizen-surface-subtle text-citizen-muted'
          }`}
        >
          <KindIcon size={18} />
        </div>
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {isUnread && (
              <span
                data-testid={`notification-unread-dot-${item.id}`}
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-citizen-primary shrink-0"
              />
            )}
            <h2 className="text-sm font-normal text-citizen-text break-words m-0">
              {isBn ? item.titleBn : item.titleEn}
            </h2>
            <span className="px-2 py-0.5 rounded text-sm font-normal bg-citizen-surface-subtle text-citizen-muted border border-citizen-border">
              {getKindLabel(item.kind, isBn)}
            </span>
          </div>
          <p className="text-sm font-normal text-citizen-muted break-words">
            {isBn ? item.bodyBn : item.bodyEn}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-sm font-normal text-citizen-muted taxpay-type-financial">
            <span>{formatYmdDisplay(formatIsoToDhakaYmd(item.createdAt), isBn ? 'bn' : 'en') || item.createdAt}</span>
            {item.headLabel && <span>{item.headLabel}</span>}
            {item.assessmentYear && <span>{isBn ? `করবর্ষ ${item.assessmentYear}` : `Assessment Year (AY ${item.assessmentYear})`}</span>}
            {typeof item.amount === 'number' && <span>৳ {item.amount.toLocaleString()}</span>}
            {item.targetRef && <span>Ref: {item.targetRef}</span>}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {(isUnread || onToggleRead) && (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid={`notification-toggle-read-${item.id}`}
            startIcon={isUnread ? <Check size={14} /> : <Mail size={14} />}
            onClick={() => (onToggleRead ? onToggleRead(item.id) : onMarkRead(item.id))}
          >
            {isUnread ? t('markAsRead') : t('markAsUnread')}
          </AppButton>
        )}
        {item.targetRoute && (
          <AppButton
            actionType="primary"
            size="small"
            endIcon={<ArrowUpRight size={14} />}
            onClick={() => onOpenTarget(item)}
          >
            {t('openNotificationTarget')}
          </AppButton>
        )}
      </div>
    </article>
  );
};
