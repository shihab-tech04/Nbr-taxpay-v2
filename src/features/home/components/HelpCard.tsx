import React from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { HOME_COLORS } from '../model/home.colors';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { LineArt } from './LineArt';

export function HelpCard({
  c,
  variant = 'desktop',
  onAction,
}: {
  c: HomeCopy;
  variant?: 'desktop' | 'mobile';
  onAction: (action: HomeAction) => void;
}) {
  const isMobile = variant === 'mobile';

  return (
    <div
      data-testid="home2-help-card"
      className={`relative overflow-hidden rounded-[20px] bg-[#cce4eb] ring-1 ring-black/[0.05] ${
        isMobile ? 'p-5' : 'flex flex-1 flex-col justify-between gap-5 p-6'
      }`}
    >
      <LineArt
        name="guide"
        accent="#acd0dc"
        className={`absolute top-4 right-4 text-[#162d53] ${isMobile ? 'size-14' : 'size-16'}`}
      />
      <div className={`relative ${isMobile ? 'pr-16' : 'pr-20'}`}>
        <h3
          className={`leading-tight font-bold tracking-[-0.015em] ${
            isMobile ? 'text-[16px]' : 'text-[18px]'
          }`}
        >
          {c.help.title}
        </h3>
        <p
          className={`leading-snug text-[#3e4b62] ${
            isMobile ? 'mt-1 text-[12.5px]' : 'mt-1.5 text-[13px]'
          }`}
        >
          {c.help.body}
        </p>
      </div>
      <div className={`relative grid grid-cols-2 gap-2 ${isMobile ? 'mt-4' : ''}`}>
        <AppButton
          actionType="secondary"
          palette="home"
          surface="ghost"
          size="medium"
          data-testid="home2-card-guide-action"
          onClick={() => onAction('guide')}
          endIcon={<ArrowRight className="size-4 shrink-0" aria-hidden="true" />}
          className="home2-press"
          sx={{
            minWidth: 0,
            minHeight: 40,
            height: 40,
            px: isMobile ? 1 : { xs: 1, xl: 1.5 },
            borderRadius: '8px',
            bgcolor: '#ffffff',
            color: HOME_COLORS.textPrimary,
            fontSize: '13px',
            fontWeight: 400,
            lineHeight: 1.25,
            whiteSpace: 'nowrap',
            boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.05)',
            '& .MuiButton-endIcon': { ml: '4px', mr: 0 },
            '&:hover': { bgcolor: 'rgba(255,255,255,0.85)' },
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
          startIcon={<MessageCircle className="size-4 shrink-0" aria-hidden="true" />}
          className="home2-press"
          sx={{
            minWidth: 0,
            minHeight: 40,
            height: 40,
            px: isMobile ? 1 : { xs: 1, xl: 1.5 },
            borderRadius: '8px',
            bgcolor: 'rgba(255,255,255,0.5)',
            color: HOME_COLORS.textPrimary,
            fontSize: '13px',
            fontWeight: 400,
            lineHeight: 1.25,
            whiteSpace: 'nowrap',
            boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.05)',
            '& .MuiButton-startIcon': { mr: '4px', ml: 0 },
            '&:hover': { bgcolor: 'rgba(255,255,255,0.85)' },
          }}
        >
          {c.help.chat}
        </AppButton>
      </div>
    </div>
  );
}
