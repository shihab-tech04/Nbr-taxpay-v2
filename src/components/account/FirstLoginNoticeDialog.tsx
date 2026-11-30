import React from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCircle, ShieldAlert } from 'lucide-react';
import type { QueuedFirstLoginNotice } from '../../shared/firstLoginNotices';
import { AppButton } from '../../design-system/buttons';
import { AppDialog } from '../../design-system/modals';
import { ReceivedPaymentNoticeDetails } from '../history/ReceivedPaymentNoticeDetails';

interface FirstLoginNoticeDialogProps {
  notices: readonly QueuedFirstLoginNotice[];
  onAcknowledge: (noticeId: string) => void;
  onReportPayment?: (notice: QueuedFirstLoginNotice) => void;
  disablePortal?: boolean;
}

export const FirstLoginNoticeDialog: React.FC<FirstLoginNoticeDialogProps> = ({
  notices,
  onAcknowledge,
  onReportPayment,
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
  const isStructuredRecipient = current.kind === 'recipient' && Boolean(current.receivedEntry);
  const primaryLabel =
    notices.length > 1
      ? (isBn ? 'বুঝেছি ও পরবর্তী' : 'Acknowledge & Next')
      : isStructuredRecipient && onReportPayment
        ? (isBn ? 'বন্ধ করুন' : 'Close')
        : (isBn ? 'বুঝেছি' : 'Acknowledge');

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
        <div className="flex flex-wrap items-center justify-end gap-2 w-full">
          {current.kind === 'recipient' && onReportPayment && (
            <AppButton
              actionType="secondary"
              surface="outlined"
              size="small"
              startIcon={<ShieldAlert size={15} />}
              data-testid="received-notice-report"
              onClick={() => onReportPayment(current)}
            >
              {isBn ? 'পেমেন্ট রিপোর্ট করুন' : 'Report Payment'}
            </AppButton>
          )}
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
        data-testid={current.kind === 'recipient' ? 'authenticated-received-payment-notice' : 'first-login-notice-body'}
        className="space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
      >
        {badgeText && (
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 text-[11px] font-semibold">
            {badgeText}
          </span>
        )}
        {current.receivedEntry ? (
          <>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {isBn
                ? 'আপনার যাচাইকৃত করদাতা প্রোফাইলে একটি পেমেন্ট রেকর্ড হয়েছে। পেমেন্টের বিবরণ যাচাই করুন। পেমেন্টটি অপরিচিত বা আপনার অনুমতি ছাড়া করা হয়েছে বলে মনে হলে রিপোর্ট করতে পারেন।'
                : 'A payment has been recorded for your verified taxpayer profile. Please review the payment details below. If you do not recognize this payment or believe it was initiated without your authorization, you can report it.'}
            </p>
            <ReceivedPaymentNoticeDetails entry={current.receivedEntry} isBn={isBn} variant="notice" />
          </>
        ) : (
          <p>{isBn ? current.bodyBn : current.bodyEn}</p>
        )}
        {current.kind === 'recipient' && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isBn
              ? 'শুধু নথিভুক্ত পেমেন্ট; সরকারি নিষ্পত্তি বা কর ক্রেডিট নিশ্চিত নয়।'
              : 'Recorded payment only; settlement and tax credit are not confirmed.'}
          </p>
        )}
      </div>
    </AppDialog>
  );
};
