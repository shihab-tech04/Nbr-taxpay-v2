import React from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCircle } from 'lucide-react';
import type { QueuedFirstLoginNotice } from '../../shared/firstLoginNotices';
import { AppButton } from '../../design-system/buttons';
import { AppDialog } from '../../design-system/modals';

interface FirstLoginNoticeDialogProps {
  notices: readonly QueuedFirstLoginNotice[];
  onAcknowledge: (noticeId: string) => void;
  disablePortal?: boolean;
}

export const FirstLoginNoticeDialog: React.FC<FirstLoginNoticeDialogProps> = ({
  notices,
  onAcknowledge,
  disablePortal = false,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const current = notices[0];

  if (!current) return null;

  const fallbackBadge =
    current.kind === 'recipient'
      ? isBn ? 'প্রাপ্ত পেমেন্ট বিজ্ঞপ্তি' : 'Received Payment Notice'
      : current.kind === 'system'
        ? isBn ? 'যাচাইকৃত অ্যাকাউন্ট ঘটনা' : 'Verified Account Event'
        : undefined;
  const badgeText = (isBn ? current.badgeBn : current.badgeEn) ?? fallbackBadge;

  return (
    <AppDialog
      open
      disablePortal={disablePortal}
      onClose={() => onAcknowledge(current.id)}
      maxWidth="sm"
      id="first-login-notice-dialog"
      title={
        <div className="flex items-start gap-2.5">
          <Bell className="text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" size={20} />
          <span className="whitespace-normal break-words">{isBn ? current.titleBn : current.titleEn}</span>
        </div>
      }
      subtitle={
        isBn
          ? `অপেক্ষমাণ বিজ্ঞপ্তি: ${notices.length}টি · ${current.issuedAt}`
          : `Queued notice (${notices.length} remaining) · ${current.issuedAt}`
      }
      actions={
        <div className="flex items-center justify-end w-full">
          <AppButton
            actionType="primary"
            size="small"
            startIcon={<CheckCircle size={16} />}
            onClick={() => onAcknowledge(current.id)}
          >
            {notices.length > 1
              ? isBn
                ? 'বুঝেছি ও পরবর্তী'
                : 'Acknowledge & Next'
              : isBn
                ? 'বুঝেছি'
                : 'Acknowledge'}
          </AppButton>
        </div>
      }
    >
      <div data-testid="first-login-notice-body" className="space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
        {badgeText && (
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 text-[11px] font-semibold">
            {badgeText}
          </span>
        )}
        <p>{isBn ? current.bodyBn : current.bodyEn}</p>
      </div>
    </AppDialog>
  );
};
