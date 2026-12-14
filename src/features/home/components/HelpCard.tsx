import React from 'react';
import { MessageCircle } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { HOME_COLORS } from '../model/home.colors';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { LineArt } from './LineArt';

export function HelpCard({
  c,
  variant = 'desktop',
  onAction,
  isTablet = false,
}: {
  c: HomeCopy;
  variant?: 'desktop' | 'mobile';
  onAction: (action: HomeAction) => void;
  isTablet?: boolean;
}) {
  const isMobile = variant === 'mobile';
  const paddingClass = isMobile && !isTablet ? 'gap-3.5 p-4' : isMobile ? 'flex-1 justify-between gap-3.5 p-5' : 'flex-1 justify-center gap-4 px-5 py-5';

  return (
    <div
      data-testid="home2-help-card"
      className={`flex flex-col rounded-[22px] bg-[#dfedf0] ring-1 ring-black/[0.04] ${paddingClass}`}
    >
      <div className={`flex justify-between gap-3 ${isMobile ? 'items-start' : 'items-center'}`}>
        <h3 className={`text-[18px] leading-snug font-bold tracking-[-0.015em] text-[#0f1d34] ${isMobile ? 'pt-0.5' : ''}`}>
          {c.help.title}
        </h3>
        <LineArt name="guide" accent="#bfd9e0" className="size-11 shrink-0 text-[#162d53]" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <AppButton
          actionType="secondary"
          palette="home"
          surface="ghost"
          size="medium"
          data-testid="home2-card-guide-action"
          onClick={() => onAction('guide')}
          className="home2-press"
          sx={{
            minWidth: 0,
            minHeight: 44,
            height: 44,
            px: isMobile ? 1.25 : 1.5,
            borderRadius: '12px',
            bgcolor: '#ffffff',
            color: HOME_COLORS.textPrimary,
            fontSize: '14px',
            fontWeight: 600,
            lineHeight: 1.25,
            whiteSpace: 'nowrap',
            boxShadow: '0 1px 2px rgba(15,29,52,0.04), inset 0 0 0 1px rgba(0,0,0,0.04)',
            '&:hover': { bgcolor: '#f7fafc' },
          }}
        >
          {c.help.guide}
        </AppButton>
        <AppButton
          actionType="secondary"
          palette="home"
          surface="ghost"
          size="medium"
          data-testid="home2-card-chat-action"
          onClick={() => onAction('help')}
          startIcon={<MessageCircle className="size-4 shrink-0 text-[#162d53]" aria-hidden="true" />}
          className="home2-press"
          sx={{
            minWidth: 0,
            minHeight: 44,
            height: 44,
            px: isMobile ? 1.25 : 1.5,
            borderRadius: '12px',
            bgcolor: '#ffffff',
            color: HOME_COLORS.textPrimary,
            fontSize: '14px',
            fontWeight: 600,
            lineHeight: 1.25,
            whiteSpace: 'nowrap',
            boxShadow: '0 1px 2px rgba(15,29,52,0.04), inset 0 0 0 1px rgba(0,0,0,0.04)',
            '& .MuiButton-startIcon': { mr: '6px', ml: 0 },
            '&:hover': { bgcolor: '#f7fafc' },
          }}
        >
          <span className="truncate">{c.help.chat}</span>
        </AppButton>
      </div>
    </div>
  );
}
