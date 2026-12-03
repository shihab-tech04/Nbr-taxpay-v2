import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCircle } from 'lucide-react';
import type { QueuedFirstLoginNotice } from '../../shared/firstLoginNotices';
import { usePaymentModalActive } from '../../shared/paymentModalActivity';
import { AppButton } from '../../design-system/buttons';
import { AppDialog } from '../../design-system/modals';
import { ReceivedPaymentNoticeModal } from './ReceivedPaymentNoticeModal';

interface FirstLoginNoticeDialogProps {
  notices: readonly QueuedFirstLoginNotice[];
  onAcknowledge: (noticeId: string) => void;
  onAcknowledgeMany?: (noticeIds: readonly string[], skipMarkReadIds?: readonly string[]) => void;
  onMarkNotificationRead?: (notificationId: string) => void;
  onToggleNotificationRead?: (notificationId: string) => void;
  onReportPayment?: (notice: QueuedFirstLoginNotice) => void;
  disablePortal?: boolean;
}

export const FirstLoginNoticeDialog: React.FC<FirstLoginNoticeDialogProps> = ({
  notices,
  onAcknowledge,
  onAcknowledgeMany,
  onMarkNotificationRead,
  onToggleNotificationRead,
  onReportPayment,
  disablePortal = false,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const paymentModalActive = usePaymentModalActive();
  const [activeRecipientSnapshot, setActiveRecipientSnapshot] = useState<readonly QueuedFirstLoginNotice[] | null>(null);
  const current = notices[0];
  const recipientNotices = notices.filter((n) => n.kind === 'recipient');
  const inRecipientMode = Boolean(activeRecipientSnapshot) || current?.kind === 'recipient';

  // Defer incoming notice presentation during active payment dialogs without acknowledging or dismissing unseen arrivals.
  if (paymentModalActive) return null;

  if (inRecipientMode) {
    const handleDismissBatch = (ids: readonly string[], skipIds: readonly string[]) => {
      if (onAcknowledgeMany) {
        onAcknowledgeMany(ids, skipIds);
      } else {
        ids.forEach((id) => onAcknowledge(id));
      }
    };

    return (
      <ReceivedPaymentNoticeModal
        recipientNotices={activeRecipientSnapshot ?? recipientNotices}
        isBn={isBn}
        disablePortal={disablePortal}
        onLockSnapshot={() => setActiveRecipientSnapshot((prev) => prev ?? recipientNotices)}
        onReleaseSnapshot={() => setActiveRecipientSnapshot(null)}
        onDismissBatch={handleDismissBatch}
        onMarkNotificationRead={onMarkNotificationRead}
        onToggleNotificationRead={onToggleNotificationRead}
        onReportPayment={onReportPayment}
      />
    );
  }

  if (!current) return null;

  const fallbackBadge = current.kind === 'system'
    ? (isBn ? 'যাচাইকৃত অ্যাকাউন্ট ঘটনা' : 'Verified Account Event')
    : undefined;
  const badgeText = (isBn ? current.badgeBn : current.badgeEn) ?? fallbackBadge;
  const primaryLabel = notices.length > 1
    ? (isBn ? 'বুঝেছি ও পরবর্তী' : 'Acknowledge & Next')
    : (isBn ? 'বুঝেছি' : 'Acknowledge');

  return (
    <AppDialog
      open
      disablePortal={disablePortal}
      onClose={() => onAcknowledge(current.id)}
      maxWidth="sm"
      responsiveBottomSheet
      id="first-login-notice-dialog"
      title={
        <div className="flex items-start gap-2.5">
          <Bell className="text-[#2c5ead] dark:text-blue-400 shrink-0 mt-0.5" size={20} />
          <span className="whitespace-normal break-words">{isBn ? current.titleBn : current.titleEn}</span>
        </div>
      }
      subtitle={
        isBn
          ? `অপেক্ষমাণ বিজ্ঞপ্তি: ${notices.length}টি · ${current.issuedAt}`
          : `Queued notice (${notices.length} remaining) · ${current.issuedAt}`
      }
      actions={
        <div className="flex flex-wrap items-center justify-end gap-2 w-full">
          <AppButton
            actionType="primary"
            size="small"
            startIcon={<CheckCircle size={16} />}
            data-testid="received-notice-close"
            onClick={() => onAcknowledge(current.id)}
          >
            {primaryLabel}
          </AppButton>
        </div>
      }
    >
      <div
        data-testid="first-login-notice-body"
        className="space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
      >
        {badgeText && (
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#eaf2ff] dark:bg-blue-950/50 text-[#1c3d70] dark:text-blue-200 border border-[#cfe0f8] dark:border-blue-800 text-sm font-semibold">
            {badgeText}
          </span>
        )}
        <p>{isBn ? current.bodyBn : current.bodyEn}</p>
      </div>
    </AppDialog>
  );
};
