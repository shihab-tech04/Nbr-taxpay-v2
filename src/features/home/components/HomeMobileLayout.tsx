import React, { Suspense, lazy, useState } from 'react';
import type { HomeViewProps } from '../model/home.types';
import { HomeTile } from './HomeBrand';
import { HomeHeader } from './HomeHeader';
import { Slider2 } from './Slider2';
import { PaymentRecordSearch } from './PaymentRecordSearch';
import { HelpCard } from './HelpCard';
import { HomeServiceGrid } from './HomeServiceGrid';
import { HomeFooter } from './HomeFooter';
import { MobileQuickLinks } from './HomeMobileQuickLinks';
import { HomeMobileNavigation } from './HomeMobileNavigation';
import { usePublicMobileNavCompact } from '../../../components/shell/usePublicMobileNavCompact';

const CitizenMenuDialog = lazy(() =>
  import('../../../components/shell/CitizenMenuDialog').then((m) => ({
    default: m.CitizenMenuDialog,
  }))
);

export function HomeMobileLayout({
  c,
  language,
  onToggleLang,
  onAction,
  onSearch,
  signedIn,
  sliderPaused,
  isBackgroundBackdrop = false,
  isTablet = false,
}: HomeViewProps) {
  const CenterTag = isBackgroundBackdrop ? 'div' : 'main';
  const [menuOpen, setMenuOpen] = useState(false);
  const { compact, resetCompact } = usePublicMobileNavCompact({ disabled: menuOpen || isBackgroundBackdrop });

  return (
    <div className="min-h-screen w-full bg-[#f5f7fb]">
      <div
        data-testid={isTablet ? 'home2-tablet-shell' : 'home2-mobile-shell'}
        className={
          isTablet
            ? 'mx-auto min-h-screen w-full bg-[#f5f7fb] pb-24'
            : 'mx-auto min-h-screen w-full max-w-[430px] bg-[#f5f7fb] pb-24'
        }
      >
        {!isBackgroundBackdrop && (
          <a
            className="home2-skip-link"
            href="#main-content"
            onClick={(e) => {
              const target = document.getElementById('main-content');
              if (!target) return;
              e.preventDefault();
              target.focus();
            }}
          >
            {language === 'bn' ? 'মূল কনটেন্টে যান' : 'Skip to main content'}
          </a>
        )}
        <HomeHeader
          c={c}
          variant="mobile"
          signedIn={signedIn}
          onToggleLang={onToggleLang}
          onAction={onAction}
          menuOpen={menuOpen}
          onOpenMenu={() => setMenuOpen(true)}
          compact={compact}
        />

        <CenterTag
          id={isBackgroundBackdrop ? undefined : 'main-content'}
          tabIndex={isBackgroundBackdrop ? undefined : -1}
          className="mx-auto w-full max-w-[920px] space-y-3.5 px-4 pt-3.5 sm:px-6 sm:pt-4 focus:outline-none"
        >
          <HomeTile>
            <Slider2 language={language} c={c} onAction={onAction} paused={sliderPaused} />
          </HomeTile>

          {isTablet ? (
            <div
              data-testid="home2-tablet-search-guide"
              className="home2-v2-type grid grid-cols-1 items-stretch gap-3.5 min-[600px]:grid-cols-2"
            >
              <HomeTile delay={80} className="flex flex-col">
                <PaymentRecordSearch c={c} variant="mobile" onSearch={onSearch} />
              </HomeTile>
              <HomeTile delay={120} className="flex flex-col">
                <HelpCard c={c} variant="mobile" isTablet onAction={onAction} />
              </HomeTile>
            </div>
          ) : (
            <HomeTile delay={80}>
              <PaymentRecordSearch c={c} variant="mobile" onSearch={onSearch} />
            </HomeTile>
          )}

          <div className="home2-v2-type space-y-3.5">
            <HomeServiceGrid
              c={c}
              variant="mobile"
              isTablet={isTablet}
              showHelpCard={!isTablet}
              signedIn={signedIn}
              onAction={onAction}
            />
            <MobileQuickLinks c={c} onAction={onAction} />
          </div>
        </CenterTag>

        <div className="mx-auto w-full max-w-[920px] px-4 sm:px-6">
          <HomeFooter c={c} variant="mobile" onAction={onAction} />
        </div>

        <HomeMobileNavigation
          c={c}
          onAction={onAction}
          isTablet={isTablet}
          signedIn={signedIn}
          compact={compact}
          menuOpen={menuOpen}
          onOpenMenu={() => setMenuOpen(true)}
          onResetCompact={resetCompact}
        />

        {signedIn && !isBackgroundBackdrop && menuOpen && (
          <Suspense fallback={null}>
            <CitizenMenuDialog
              open
              onClose={() => {
                setMenuOpen(false);
                requestAnimationFrame(() => {
                  document.querySelector<HTMLElement>('[data-mobile-dock-more="true"]')?.focus();
                });
              }}
              isTaxpayer
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
