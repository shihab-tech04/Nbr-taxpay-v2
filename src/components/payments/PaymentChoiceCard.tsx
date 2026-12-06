import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppCardButton } from '../../design-system/buttons';

export interface PaymentChoiceCardProps {
  testId: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'neutral' | 'gift';
  minHeight?: number;
}

const TONE_CLASSES: Record<NonNullable<PaymentChoiceCardProps['tone']>, { badge: string; arrow: string; hoverBorderVar: string; hoverBgVar: string }> = {
  primary: {
    badge: 'bg-citizen-primary-light text-citizen-primary',
    arrow: 'text-citizen-primary',
    hoverBorderVar: 'var(--citizen-primary)',
    hoverBgVar: 'var(--citizen-primary-light)',
  },
  neutral: {
    badge: 'bg-citizen-surface-subtle border border-citizen-border text-citizen-muted',
    arrow: 'text-citizen-muted',
    hoverBorderVar: 'var(--citizen-primary)',
    hoverBgVar: 'var(--citizen-primary-light)',
  },
  gift: {
    badge: 'bg-citizen-gift-light text-citizen-gift',
    arrow: 'text-citizen-gift',
    hoverBorderVar: 'var(--citizen-gift)',
    hoverBgVar: 'var(--citizen-gift-light)',
  },
};

export const PaymentChoiceCard: React.FC<PaymentChoiceCardProps> = ({
  testId,
  icon,
  title,
  description,
  onClick,
  disabled = false,
  tone = 'primary',
  minHeight = 88,
}) => {
  const palette = TONE_CLASSES[tone];
  return (
    <AppCardButton
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className="w-full disabled:opacity-55 disabled:cursor-not-allowed text-left flex items-center gap-3.5 transition-colors"
      sx={{
        width: '100%',
        minHeight,
        alignItems: 'center',
        gap: 1.75,
        p: 2,
        borderRadius: 'var(--taxpay-radius-control)',
        border: '1px solid var(--citizen-border)',
        backgroundColor: 'var(--citizen-surface)',
        transition: 'border-color 150ms ease, background-color 150ms ease',
        '&:hover:not(:disabled)': {
          borderColor: palette.hoverBorderVar,
          backgroundColor: palette.hoverBgVar,
        },
      }}
    >
      <span className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${palette.badge}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <strong className="block text-base font-semibold text-citizen-text break-words">
          {title}
        </strong>
        <span className="block text-sm text-citizen-muted">
          {description}
        </span>
      </span>
      <ArrowRight className={`${palette.arrow} shrink-0`} size={18} strokeWidth={1.9} aria-hidden="true" />
    </AppCardButton>
  );
};
