import type { HomeViewProps } from '../model/home.types';
import { HomeTile } from './HomeBrand';
import { HomeHeader } from './HomeHeader';
import { Slider2 } from './Slider2';
import { PaymentRecordSearch } from './PaymentRecordSearch';
import { HelpCard } from './HelpCard';
import { HomeHelpMenu } from './HomeHelpMenu';
import { HomeServiceGrid } from './HomeServiceGrid';
import { HomeFooter } from './HomeFooter';

export function HomeDesktopLayout({
  c,
  language,
  onToggleLang,
  onAction,
  onSearch,
  signedIn,
  sliderPaused,
  isBackgroundBackdrop = false,
}: HomeViewProps) {
  const CenterTag = isBackgroundBackdrop ? 'div' : 'main';
  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb]">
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
        variant="desktop"
        signedIn={signedIn}
        onToggleLang={onToggleLang}
        onAction={onAction}
      />

      <CenterTag
        id={isBackgroundBackdrop ? undefined : 'main-content'}
        tabIndex={isBackgroundBackdrop ? undefined : -1}
        className="mx-auto w-full max-w-[1240px] flex-1 px-6 pt-5 pb-10 xl:px-8 focus:outline-none"
      >
        <section
          aria-label={c.heroTitle}
          className="grid grid-cols-[minmax(0,1fr)_clamp(340px,31vw,388px)] gap-4"
        >
          <HomeTile>
            <Slider2 language={language} c={c} onAction={onAction} paused={sliderPaused} />
          </HomeTile>

          <div className="home2-v2-type flex flex-col gap-4">
            <HomeTile delay={80} className="flex flex-1 flex-col">
              <PaymentRecordSearch c={c} variant="desktop" onSearch={onSearch} />
            </HomeTile>
            <HomeTile delay={140} className="flex flex-1 flex-col">
              <HelpCard c={c} variant="desktop" onAction={onAction} />
            </HomeTile>
          </div>
        </section>

        <HomeServiceGrid
          c={c}
          variant="desktop"
          signedIn={signedIn}
          onAction={onAction}
        />
      </CenterTag>

      <HomeFooter c={c} variant="desktop" onAction={onAction} />

      <aside data-testid="home2-floating-help" aria-label={c.nav.help} className="home2-v2-type fixed right-6 bottom-6 z-30">
        <HomeHelpMenu c={c} variant="desktop" onAction={onAction} />
      </aside>
    </div>
  );
}
