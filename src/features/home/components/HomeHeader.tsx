import React from 'react';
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
}: {
  c: HomeCopy;
  variant: 'desktop' | 'mobile';
  signedIn: boolean;
  onToggleLang: () => void;
  onAction: (action: HomeAction) => void;
}) {
  const isBn = c.langSwitch !== 'বাংলা';
  const authLabel = signedIn ? c.dashboard : c.login;

  if (variant === 'mobile') {
    return (
      <header
        role="banner"
        className={`home2-v2-type sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#dfe5ee] bg-white/90 px-3 py-3 backdrop-blur-xl max-[350px]:gap-[5px] max-[350px]:px-2 ${signedIn ? 'flex-wrap' : 'flex-nowrap'}`}
      >
        <CitizenDualBrandLockup variant="home-mobile" isBn={isBn} onNavigateHome={() => onAction('home')} />
        <div className="ml-auto flex shrink-0 items-center gap-1.5 max-[350px]:gap-1">
          <CitizenLanguageToggle
            variant="home-mobile"
            label={c.langSwitch}
            ariaLabel={isBn ? `ভাষা পরিবর্তন করুন · ${c.langSwitchLabel}` : `Switch Language (EN/BN) · ${c.langSwitchLabel}`}
            testId="home-mobile-lang-switch"
            onToggle={onToggleLang}
          />
          <CitizenHomeAuthButton variant="mobile" label={authLabel} onClick={() => onAction('login')} />
        </div>
      </header>
    );
  }

  return (
    <header
      role="banner"
      className="home2-v2-type sticky top-0 z-30 border-b border-[#dfe5ee] bg-white/90 backdrop-blur-xl"
    >
      <div className="mx-auto grid h-16 w-full max-w-[1240px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-8">
        <CitizenDualBrandLockup variant="home-desktop" size="lg" isBn={isBn} onNavigateHome={() => onAction('home')} />
        <div className="flex items-center gap-2 justify-self-end">
          <CitizenLanguageToggle
            variant="home-desktop"
            label={c.langSwitch}
            ariaLabel={isBn ? `ভাষা পরিবর্তন করুন · ${c.langSwitchLabel}` : `Switch Language (EN/BN) · ${c.langSwitchLabel}`}
            testId="home-desktop-lang-switch"
            onToggle={onToggleLang}
          />
          <CitizenHomeAuthButton variant="desktop" label={authLabel} onClick={() => onAction('login')} />
        </div>
      </div>
    </header>
  );
}

