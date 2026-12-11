import React from 'react';
import type { HomeViewProps } from '../model/home.types';
import { HomeTile } from './HomeBrand';
import { HomeHeader } from './HomeHeader';
import { Slider2 } from './Slider2';
import { PaymentRecordSearch } from './PaymentRecordSearch';
import { HelpCard } from './HelpCard';
import { HomeServiceGrid } from './HomeServiceGrid';
import { HomeFooter, MobileQuickLinks } from './HomeFooter';
import { HomeMobileNavigation } from './HomeMobileNavigation';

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
  return (
    <div className={isTablet ? 'min-h-screen w-full bg-[#f4f6fa]' : 'min-h-screen w-full bg-[#e6eaf1]'}>
      <div
        data-testid={isTablet ? 'home2-tablet-shell' : 'home2-mobile-shell'}
        className={
          isTablet
            ? 'mx-auto min-h-screen w-full bg-[#f4f6fa] pb-24'
            : 'mx-auto min-h-screen w-full max-w-[430px] bg-[#f4f6fa] pb-24 shadow-[0_0_60px_-20px_rgba(15,29,52,0.25)]'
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
        />

        <CenterTag
          id={isBackgroundBackdrop ? undefined : 'main-content'}
          tabIndex={isBackgroundBackdrop ? undefined : -1}
          className={
            isTablet
              ? 'space-y-4 px-5 pt-4 focus:outline-none md:px-7'
              : 'space-y-3 px-4 pt-3 focus:outline-none'
          }
        >
          <HomeTile>
            <Slider2 language={language} c={c} onAction={onAction} paused={sliderPaused} />
          </HomeTile>

          {isTablet ? (
            <div
              data-testid="home2-tablet-search-guide"
              className="home2-v2-type grid grid-cols-1 items-stretch gap-3 min-[600px]:grid-cols-2"
            >
              <HomeTile delay={80} className="flex flex-col">
                <PaymentRecordSearch c={c} variant="mobile" onSearch={onSearch} />
              </HomeTile>
              <HomeTile delay={120} className="flex flex-col">
                <HelpCard c={c} variant="mobile" onAction={onAction} />
              </HomeTile>
            </div>
          ) : (
            <HomeTile delay={80}>
              <PaymentRecordSearch c={c} variant="mobile" onSearch={onSearch} />
            </HomeTile>
          )}

          <div className="home2-v2-type space-y-3">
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

        <div className={isTablet ? 'px-5 md:px-7' : 'px-4'}>
          <HomeFooter c={c} variant="mobile" onAction={onAction} />
        </div>

        <HomeMobileNavigation c={c} onAction={onAction} isTablet={isTablet} />
      </div>
    </div>
  );
}
