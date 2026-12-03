import React, { useLayoutEffect } from 'react';
import { ArrowRight, Gift, Plane } from 'lucide-react';
import { AppCardButton } from '../../../../design-system/buttons';
import { registerPaymentModalActivity } from '../../../../shared/paymentModalActivity';
import type { HomeCopy } from '../../model/home.types';
import { HomeDialogShell } from './HomeDialogShell';

export function OtherTaxDialog({
  open,
  onClose,
  onBack,
  backLabel,
  c,
  onNavigate,
  disablePortal = false,
}: {
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  backLabel?: string;
  c: HomeCopy;
  onNavigate: (path: string) => void;
  disablePortal?: boolean;
}) {
  const isBn = c.langSwitch !== 'বাংলা';
  const resolvedBackLabel = backLabel ?? (isBn ? 'পেমেন্ট পদ্ধতি নির্বাচন করতে ফিরুন' : 'Back to payment access');
  useLayoutEffect(() => (open ? registerPaymentModalActivity() : undefined), [open]);
  const choices = [
    {
      key: 'travel',
      path: '/travel-tax',
      Icon: Plane,
      title: c.dialogs.otherTaxChoices.travelTitle,
      body: c.dialogs.otherTaxChoices.travelBody,
      accentColor: '#087992',
      softBg: '#e9f8fc',
    },
    {
      key: 'gift',
      path: '/gift-tax',
      Icon: Gift,
      title: c.dialogs.otherTaxChoices.giftTitle,
      body: c.dialogs.otherTaxChoices.giftBody,
      accentColor: '#8251b4',
      softBg: '#f5effb',
    },
  ] as const;

  return (
    <HomeDialogShell
      open={open}
      onClose={onClose}
      onBack={onBack ?? onClose}
      backLabel={resolvedBackLabel}
      titleId="home2-other-tax-dialog-title"
      title={c.dialogs.otherTaxTitle}
      closeLabel={c.dialogs.close}
      disablePortal={disablePortal}
    >
      <p className="mb-4 text-sm text-[#3e4b62]">{c.dialogs.otherTaxSubtitle}</p>
      <div className="space-y-3" data-testid="other-tax-chooser">
        {choices.map(({ key, path, Icon, title, body, accentColor, softBg }) => (
          <AppCardButton
            key={key}
            data-service-choice={key}
            onClick={() => onNavigate(path)}
            sx={{
              width: '100%',
              minHeight: 88,
              gap: 1.75,
              borderRadius: '13px',
              border: '1px solid #dbe3ef',
              bgcolor: '#ffffff',
              p: 2,
              alignItems: 'center',
              transition: 'border-color 150ms ease, background-color 150ms ease, box-shadow 150ms ease',
              '&:hover': {
                borderColor: accentColor,
                bgcolor: softBg,
                boxShadow: '0 4px 16px rgba(21, 42, 70, 0.06)',
              },
            }}
          >
            <div
              data-testid={`other-tax-${key}-icon`}
              className="grid size-[46px] shrink-0 place-items-center rounded-xl"
              style={{ backgroundColor: softBg, color: accentColor }}
            >
              <Icon className="size-[22px]" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <div className="text-base font-bold text-[#0f1d34]">{title}</div>
              <div className="text-sm text-[#3e4b62]">{body}</div>
            </div>
            <ArrowRight className="size-[18px] shrink-0" style={{ color: accentColor }} aria-hidden="true" />
          </AppCardButton>
        ))}
      </div>
    </HomeDialogShell>
  );
}
