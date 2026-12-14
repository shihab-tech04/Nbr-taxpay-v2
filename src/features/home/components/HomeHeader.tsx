import React from 'react';
import { Menu } from 'lucide-react';
import { AppIconButton } from '../../../design-system/buttons';
import { CitizenDualBrandLockup } from '../../../components/shell/CitizenBrandPrimitives';
import {
  CitizenHomeAuthButton,
  CitizenLanguageToggle,
} from '../../../components/shell/CitizenHeaderControls';
import type { HomeAction, HomeCopy } from '../model/home.types';

export function HomeHeader({
  c,
  variant,
  signedIn,
  onToggleLang,
  onAction,
  menuOpen = false,
  onOpenMenu,
  compact = false,
}: {
  c: HomeCopy;
  variant: 'desktop' | 'mobile';
  signedIn: boolean;
  onToggleLang: () => void;
  onAction: (action: HomeAction) => void;
  menuOpen?: boolean;
  onOpenMenu?: () => void;
  compact?: boolean;
}) {
  const isBn = c.langSwitch !== 'বাংলা';
  const authLabel = signedIn ? c.dashboard : c.login;

  if (variant === 'mobile') {
    return (
      <header
        role="banner"
        inert={compact}
        data-home2-view="chrome"
        data-testid="unified-top-nav"
        className={`home2-v2-type sticky top-0 z-30 border-b border-[#dfe5ee] bg-white/95 text-[#0f1d34] backdrop-blur-xl transition-transform duration-200 ${
          compact ? 'public-mobile-header--hidden' : ''
        }`}
      >
        {signedIn && onOpenMenu ? (
          <div className="mx-auto grid min-h-[64px] w-full max-w-[920px] grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-cols-[minmax(44px,1fr)_auto_minmax(44px,1fr)] items-center gap-2 px-3 py-2 sm:px-5 max-[350px]:px-2">
            <div className="flex items-center justify-start">
              <AppIconButton
                onClick={onOpenMenu}
                aria-label={isBn ? 'মেনু খুলুন' : 'Open menu'}
                aria-haspopup="dialog"
                aria-expanded={menuOpen}
                data-mobile-dock-more="true"
                className="public-mobile-header__icon-btn"
                sx={{ width: 44, height: 44, minWidth: 44, minHeight: 44, borderRadius: '13px', border: '1px solid #dfe5ee', bgcolor: '#ffffff', color: '#0f1d34', flexShrink: 0 }}
              >
                <Menu size={20} strokeWidth={2} aria-hidden="true" />
              </AppIconButton>
            </div>
            <div className="flex min-w-0 items-center justify-center">
              <CitizenDualBrandLockup variant="home-mobile" isBn={isBn} onNavigateHome={() => onAction('home')} />
            </div>
            <div className="flex items-center justify-end">
              <CitizenHomeAuthButton variant="mobile" label={authLabel} onClick={() => onAction('login')} />
            </div>
          </div>
        ) : (
          <div className="mx-auto flex min-h-[64px] w-full max-w-[920px] flex-nowrap items-center justify-between gap-2 px-3 py-2 sm:px-6 max-[350px]:gap-[5px] max-[350px]:px-2">
            <CitizenDualBrandLockup variant="home-mobile" isBn={isBn} onNavigateHome={() => onAction('home')} />
            <div className="ml-auto flex shrink-0 items-center gap-1.5 max-[350px]:gap-1">
              <CitizenLanguageToggle
                variant="home-mobile"
                label={c.langSwitch}
                ariaLabel={isBn ? `English · ভাষা পরিবর্তন করুন · ${c.langSwitchLabel}` : c.langSwitchLabel}
                testId="home-mobile-lang-switch"
                onToggle={onToggleLang}
              />
              <CitizenHomeAuthButton variant="mobile" label={authLabel} onClick={() => onAction('login')} />
            </div>
          </div>
        )}
      </header>
    );
  }

  return (
    <header
      role="banner"
      data-home2-view="chrome"
      data-testid="unified-top-nav"
      className="home2-v2-type sticky top-0 z-30 border-b border-[#dfe5ee] bg-white/95 text-[#0f1d34] backdrop-blur-xl"
    >
      <div className="mx-auto grid h-16 w-full max-w-[1240px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 xl:px-8">
        <CitizenDualBrandLockup variant="home-desktop" size="lg" isBn={isBn} onNavigateHome={() => onAction('home')} />
        <div className="flex items-center gap-2 justify-self-end">
          <CitizenLanguageToggle
            variant="home-desktop"
            label={c.langSwitch}
            ariaLabel={isBn ? `English · ভাষা পরিবর্তন করুন · ${c.langSwitchLabel}` : c.langSwitchLabel}
            testId="home-desktop-lang-switch"
            onToggle={onToggleLang}
          />
          <CitizenHomeAuthButton variant="desktop" label={authLabel} onClick={() => onAction('login')} />
        </div>
      </div>
    </header>
  );
}
