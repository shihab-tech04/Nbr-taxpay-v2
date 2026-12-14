import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { HOME_COLORS } from '../model/home.colors';
import { HomeTile } from './HomeBrand';
import { AllTaxPaymentsCard } from './AllTaxPaymentsCard';
import { PaymentHistoryCard } from './PaymentHistoryCard';
import {
  DesktopMiniTile,
  DesktopWideTile,
  MobileMiniTile,
  MobileSecurityTile,
} from './ServiceTile';
import { HelpCard } from './HelpCard';

export function HomeServiceGrid({
  c,
  variant,
  signedIn,
  onAction,
  isTablet = false,
  showHelpCard = true,
}: {
  c: HomeCopy;
  variant: 'desktop' | 'mobile';
  signedIn: boolean;
  onAction: (action: HomeAction) => void;
  isTablet?: boolean;
  showHelpCard?: boolean;
}) {
  const f = c.features;
  const open = (action: HomeAction) => () => onAction(action);

  if (variant === 'mobile') {
    const mobileTiles = [
      { delay: 260, art: 'certificate' as const, action: 'certificates' as const, title: f.certs.title, body: f.certs.short, tone: 'bg-[#cecfeb]', bgColor: HOME_COLORS.bentoCertificates, accent: '#b0b1dc', tabletSpan: 'col-span-3' },
      { delay: 300, art: 'edit' as const, action: 'corrections' as const, title: f.corrections.title, body: f.corrections.short, tone: 'bg-[#e3d2d4]', bgColor: HOME_COLORS.bentoCorrections, accent: '#cfb5b9', tabletSpan: 'col-span-3' },
      { delay: 340, art: 'repeat' as const, action: 'again' as const, title: f.again.title, body: f.again.short, tone: 'bg-[#cce4eb]', bgColor: HOME_COLORS.bentoPayAgainMobile, accent: '#acd0dc', tabletSpan: 'col-span-3 min-[600px]:col-span-2' },
      { delay: 380, art: 'folder' as const, action: 'drafts' as const, title: f.drafts.title, body: f.drafts.short, tone: 'bg-[#d5e6d4]', bgColor: HOME_COLORS.bentoDrafts, accent: '#bad4b9', tabletSpan: 'col-span-3 min-[600px]:col-span-2' },
    ];
    return (
      <>
        <HomeTile delay={140} className="px-1 pt-3 pb-1">
          <h2 id="features-title" className="text-[22px] leading-tight font-bold tracking-[-0.025em]">
            {c.section.title}
          </h2>
        </HomeTile>
        <div
          data-testid="home2-service-grid"
          data-grid-variant={isTablet ? 'tablet-6col' : 'mobile-2col'}
          className={isTablet ? 'grid grid-cols-6 gap-3' : 'grid grid-cols-2 gap-3'}
        >
          <HomeTile delay={180} className={isTablet ? 'col-span-6' : 'col-span-2'}>
            <AllTaxPaymentsCard c={c} variant="mobile" onAction={onAction} />
          </HomeTile>
          <HomeTile delay={220} className={isTablet ? 'col-span-3 row-span-2' : 'row-span-2'}>
            <PaymentHistoryCard c={c} variant="mobile" onAction={onAction} />
          </HomeTile>
          {mobileTiles.map((tile) => (
            <MobileMiniTile
              key={tile.action}
              delay={tile.delay}
              art={tile.art}
              title={tile.title}
              body={tile.body}
              onClick={open(tile.action)}
              tone={tile.tone}
              bgColor={tile.bgColor}
              accent={tile.accent}
              className={isTablet ? tile.tabletSpan : undefined}
            />
          ))}
          <MobileSecurityTile
            delay={420}
            title={f.secure.title}
            body={f.secure.body}
            onClick={open('security')}
            className={isTablet ? 'col-span-6 min-[600px]:col-span-2' : 'col-span-2'}
          />
          {showHelpCard && (
            <HomeTile delay={460} className={isTablet ? 'col-span-6' : 'col-span-2'}>
              <HelpCard c={c} variant="mobile" onAction={onAction} />
            </HomeTile>
          )}
        </div>
      </>
    );
  }

  const desktopMiniTiles = [
    { delay: 320, art: 'certificate' as const, action: 'certificates' as const, title: f.certs.title, body: f.certs.body, tone: 'bg-[#cecfeb]', bgColor: HOME_COLORS.bentoCertificates, accent: '#b0b1dc' },
    { delay: 360, art: 'edit' as const, action: 'corrections' as const, title: f.corrections.title, body: f.corrections.body, tone: 'bg-[#e3d2d4]', bgColor: HOME_COLORS.bentoCorrections, accent: '#cfb5b9' },
  ];
  const desktopWideTiles = [
    { delay: 400, art: 'repeat' as const, action: 'again' as const, title: f.again.title, body: f.again.body, tone: 'bg-[#e3ddd4]', bgColor: HOME_COLORS.bentoPayAgainDesktop, accent: '#cfc6b9' },
    { delay: 440, art: 'folder' as const, action: 'drafts' as const, title: f.drafts.title, body: f.drafts.body, tone: 'bg-[#d5e6d4]', bgColor: HOME_COLORS.bentoDrafts, accent: '#bad4b9' },
    { delay: 480, art: 'shield' as const, action: 'security' as const, title: f.secure.title, body: f.secure.body, tone: 'bg-[#cad8ef]', bgColor: HOME_COLORS.bentoSecurity, accent: '#a5bce1' },
  ];

  return (
    <section className="home2-v2-type mt-6" aria-labelledby="features-title">
      <HomeTile delay={200} className="mb-3 flex items-center justify-between gap-6">
        <h2
          id="features-title"
          className="min-w-0 text-[24px] leading-tight font-bold tracking-[-0.02em]"
        >
          {c.section.title}
        </h2>
        <AppButton
          actionType="secondary"
          palette="home"
          surface="outlined"
          size="medium"
          data-testid="home2-dashboard-action"
          onClick={open('login')}
          endIcon={
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          }
          className="home2-press group shrink-0"
          sx={{
            minHeight: 44,
            px: 2,
            py: 1,
            fontSize: '14px',
            fontWeight: 400,
            color: HOME_COLORS.accentText,
            borderColor: HOME_COLORS.border,
            bgcolor: '#ffffff',
            '&:hover': {
              bgcolor: HOME_COLORS.surfaceLight,
              color: HOME_COLORS.textPrimary,
              borderColor: HOME_COLORS.border,
            },
          }}
        >
          {signedIn ? c.dashboardCta : c.section.cta}
        </AppButton>
      </HomeTile>

      <div data-testid="home2-service-grid" className="grid grid-cols-12 gap-3">
        <HomeTile delay={240} className="col-span-5">
          <AllTaxPaymentsCard c={c} variant="desktop" onAction={onAction} />
        </HomeTile>
        <HomeTile delay={280} className="col-span-4">
          <PaymentHistoryCard c={c} variant="desktop" onAction={onAction} />
        </HomeTile>
        <div className="col-span-3 flex flex-col gap-3">
          {desktopMiniTiles.map((tile) => (
            <DesktopMiniTile
              key={tile.action}
              delay={tile.delay}
              art={tile.art}
              title={tile.title}
              body={tile.body}
              onClick={open(tile.action)}
              tone={tile.tone}
              bgColor={tile.bgColor}
              accent={tile.accent}
              className="flex-1"
            />
          ))}
        </div>
        {desktopWideTiles.map((tile) => (
          <DesktopWideTile
            key={tile.action}
            delay={tile.delay}
            art={tile.art}
            title={tile.title}
            body={tile.body}
            onClick={open(tile.action)}
            tone={tile.tone}
            bgColor={tile.bgColor}
            accent={tile.accent}
          />
        ))}
      </div>
    </section>
  );
}
