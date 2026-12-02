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

const TONE_CLASSES: Record<NonNullable<PaymentChoiceCardProps['tone']>, { badge: string; arrow: string; hoverBorder: string }> = {
  primary: {
    badge: 'bg-[#eef4fc] dark:bg-blue-950/60 text-[#2d5eac] dark:text-blue-300',
    arrow: 'text-[#2d5eac] dark:text-blue-300',
    hoverBorder: 'enabled:hover:border-[#2d5eac] enabled:hover:bg-[#f6f9fe]',
  },
  neutral: {
    badge: 'bg-[#eef1f4] dark:bg-slate-800 text-[#364c69] dark:text-slate-300',
    arrow: 'text-[#5c6d84] dark:text-slate-400',
    hoverBorder: 'enabled:hover:border-[#2d5eac] enabled:hover:bg-[#f6f9fe]',
  },
  gift: {
    badge: 'bg-[#f5effb] dark:bg-purple-950/50 text-[#8251b4] dark:text-purple-300',
    arrow: 'text-[#8251b4] dark:text-purple-300',
    hoverBorder: 'enabled:hover:border-[#8251b4] enabled:hover:bg-[#faf6ff]',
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
      className={`w-full p-4 rounded-xl border border-[#d8e3f1] dark:border-slate-700 bg-white dark:bg-slate-900 ${palette.hoverBorder} dark:enabled:hover:bg-slate-800/80 disabled:opacity-55 disabled:cursor-not-allowed text-left flex items-center gap-3.5 transition-colors`}
      sx={{ width: '100%', minHeight, alignItems: 'center', gap: 1.75, p: 2, borderRadius: '12px', border: '1px solid #d8e3f1' }}
    >
      <span className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${palette.badge}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <strong className="block text-base font-bold text-[#17243c] dark:text-white break-words">
          {title}
        </strong>
        <span className="block text-sm text-[#5c6d84] dark:text-slate-400">
          {description}
        </span>
      </span>
      <ArrowRight className={`${palette.arrow} shrink-0`} size={18} strokeWidth={1.9} aria-hidden="true" />
    </AppCardButton>
  );
};
