import React from 'react';
import { MessageCircle } from 'lucide-react';
import type { HomeViewProps } from '../model/home.types';
import { HomeTile } from './HomeBrand';
import { HomeHeader } from './HomeHeader';
import { Slider2 } from './Slider2';
import { PaymentRecordSearch } from './PaymentRecordSearch';
import { HelpCard } from './HelpCard';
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
}: HomeViewProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f6fa]">
      <HomeHeader
        c={c}
        variant="desktop"
        signedIn={signedIn}
        onToggleLang={onToggleLang}
        onAction={onAction}
      />

      <main className="mx-auto w-full max-w-[1240px] flex-1 px-8 pt-5 pb-14">
        <section
          aria-label={c.heroTitle}
          className="grid grid-cols-[minmax(0,1fr)_clamp(320px,30vw,372px)] gap-3"
        >
          <HomeTile>
            <Slider2 language={language} c={c} onAction={onAction} paused={sliderPaused} />
          </HomeTile>

          <div className="home2-v2-type flex flex-col gap-4">
            <HomeTile delay={80}>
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
      </main>

      <HomeFooter c={c} variant="desktop" onAction={onAction} />

      {/* V1 desktop floating bottom-right Help control */}
      <aside aria-label="Quick Help" className="fixed bottom-6 right-6 z-40 hidden md:block">
        <button
          type="button"
          data-testid="home2-floating-help"
          className="flex items-center gap-2 rounded-full bg-[#1c3d70] px-4 py-3 text-white shadow-lg transition-all hover:bg-[#162d53] focus:outline-none focus:ring-2 focus:ring-[#1c3d70] focus:ring-offset-2"
          onClick={() => onAction('help')}
          aria-label={c.help.chat}
        >
          <MessageCircle className="size-5" aria-hidden="true" />
          <span className="text-[13px] font-semibold">{c.help.chat}</span>
        </button>
      </aside>
    </div>
  );
}
