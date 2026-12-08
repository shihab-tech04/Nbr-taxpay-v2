import React, { useEffect, useId, useRef, useState } from 'react';
import { CircleHelp, MessageCircle } from 'lucide-react';
import { AppButton, AppCardButton } from '../../../design-system/buttons';
import { HOME_COLORS } from '../model/home.colors';
import type { HomeAction, HomeCopy } from '../model/home.types';

export function HomeHelpMenu({
  c,
  variant,
  onAction,
}: {
  c: HomeCopy;
  variant: 'desktop' | 'mobile';
  onAction: (action: HomeAction) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const choose = (action: 'guide' | 'help') => {
    setOpen(false);
    onAction(action);
  };

  return (
    <div ref={root} className="relative">
      {open && (
        <div
          id={id}
          role="group"
          aria-label={c.nav.help}
          className="absolute right-0 bottom-full mb-2 w-44 rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-[#dfe5ee]"
        >
          <AppCardButton
            data-testid="home2-guide-action"
            onClick={() => choose('guide')}
            sx={{
              minHeight: 40,
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: 1,
              borderRadius: '8px',
              px: 1.25,
              py: 1,
              textAlign: 'left',
              fontSize: '13px',
              fontWeight: 400,
              color: HOME_COLORS.accentText,
              '&:hover': { bgcolor: HOME_COLORS.softAccentBg },
            }}
          >
            <CircleHelp className="size-4 shrink-0 text-citizen-primary" aria-hidden="true" />
            <span>{c.help.guide}</span>
          </AppCardButton>
          <AppCardButton
            data-testid="home2-chat-action"
            onClick={() => choose('help')}
            sx={{
              minHeight: 40,
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: 1,
              borderRadius: '8px',
              px: 1.25,
              py: 1,
              textAlign: 'left',
              fontSize: '13px',
              fontWeight: 400,
              color: HOME_COLORS.accentText,
              '&:hover': { bgcolor: HOME_COLORS.softAccentBg },
            }}
          >
            <MessageCircle className="size-4 shrink-0 text-citizen-primary" aria-hidden="true" />
            <span>{c.help.chat}</span>
          </AppCardButton>
        </div>
      )}
      {variant === 'desktop' ? (
        <AppButton
          ref={trigger}
          actionType="secondary"
          palette="home"
          surface="outlined"
          geometry="pill"
          data-testid="home2-help-trigger"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          className="home2-press"
          startIcon={<MessageCircle className="size-[18px]" aria-hidden="true" />}
          onClick={() => setOpen((v) => !v)}
          sx={{ fontFamily: 'inherit', boxShadow: '0 6px 18px -8px rgba(15,29,52,0.3)' }}
        >
          {c.nav.help}
        </AppButton>
      ) : (
        <AppCardButton
          ref={trigger}
          data-testid="home2-help-trigger"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => setOpen((v) => !v)}
          sx={{
            minWidth: 56,
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.5,
            borderRadius: '8px',
            px: 0.75,
            py: 0.5,
            fontSize: '10.5px',
            fontWeight: 400,
            color: open ? HOME_COLORS.accentText : HOME_COLORS.textMuted,
            textAlign: 'center',
          }}
        >
          <span
            className="grid h-7 w-11 place-items-center rounded-full"
            style={open ? { backgroundColor: HOME_COLORS.softAccentBg } : undefined}
          >
            <MessageCircle className="size-[19px]" strokeWidth={open ? 2.2 : 1.8} aria-hidden="true" />
          </span>
          {c.nav.help}
        </AppCardButton>
      )}
    </div>
  );
}
