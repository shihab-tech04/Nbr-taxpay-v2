import React from 'react';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { HomeTile } from './HomeBrand';
import { AllTaxPaymentsCard } from './AllTaxPaymentsCard';
import { PaymentHistoryCard } from './PaymentHistoryCard';
import { DesktopHorizontalTile, MobileHorizontalTile } from './ServiceTile';
import { HelpCard } from './HelpCard';
import { buildSecondaryTiles } from './homeServiceTileConfig';

export function HomeServiceGrid({
  c,
  variant,
  onAction,
  isTablet = false,
  showHelpCard = true,
}: {
  c: HomeCopy;
  variant: 'desktop' | 'mobile';
  signedIn?: boolean;
  onAction: (action: HomeAction) => void;
  isTablet?: boolean;
  showHelpCard?: boolean;
}) {
  const tiles = buildSecondaryTiles(c.features, variant);

  if (variant === 'mobile') {
    return (
      <>
        <HomeTile delay={140} className="px-0.5 pt-2">
          <h2 id="features-title" className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-[#0f1d34]">
            {c.section.title}
          </h2>
        </HomeTile>
        <div
          data-testid="home2-service-grid"
          data-grid-variant={isTablet ? 'tablet-6col' : 'mobile-2col'}
          className={isTablet ? 'grid grid-cols-6 gap-3.5' : 'grid grid-cols-2 gap-3'}
        >
          <HomeTile delay={180} className={isTablet ? 'col-span-6' : 'col-span-2'}>
            <AllTaxPaymentsCard c={c} variant="mobile" onAction={onAction} />
          </HomeTile>
          <HomeTile delay={220} className={isTablet ? 'col-span-3' : 'col-span-2'}>
            <PaymentHistoryCard c={c} variant="mobile" onAction={onAction} />
          </HomeTile>
          <div
            className={
              isTablet
                ? 'col-span-3 flex flex-col gap-3.5'
                : 'col-span-2 grid grid-cols-2 gap-3'
            }
          >
            {tiles.side.map((tile) => (
              <MobileHorizontalTile
                key={tile.benefit}
                benefit={tile.benefit}
                delay={tile.delay}
                art={tile.art}
                title={tile.title}
                body={tile.body}
                mobileBody={tile.mobileBody}
                stackOnMobile={!isTablet && tile.stackOnMobile}
                onClick={() => onAction(tile.action)}
                tone={tile.tone}
                bodyTone={tile.bodyTone}
                bgColor={tile.bgColor}
                accent={tile.accent}
                className={isTablet ? 'flex-1' : 'h-full'}
              />
            ))}
          </div>
          {tiles.row.map((tile) => (
            <MobileHorizontalTile
              key={tile.benefit}
              benefit={tile.benefit}
              delay={tile.delay}
              art={tile.art}
              title={tile.title}
              body={tile.body}
              mobileBody={tile.mobileBody}
              stackOnMobile={!isTablet && tile.stackOnMobile}
              onClick={() => onAction(tile.action)}
              tone={tile.tone}
              bodyTone={tile.bodyTone}
              bgColor={tile.bgColor}
              accent={tile.accent}
              className={
                isTablet
                  ? 'col-span-2'
                  : tile.benefit === 'security'
                    ? 'col-span-2'
                    : 'h-full'
              }
            />
          ))}
          {showHelpCard && (
            <HomeTile delay={460} className={isTablet ? 'col-span-6' : 'col-span-2'}>
              <HelpCard c={c} variant="mobile" onAction={onAction} isTablet={isTablet} />
            </HomeTile>
          )}
        </div>
      </>
    );
  }

  return (
    <section className="home2-v2-type mt-7" aria-labelledby="features-title">
      <HomeTile delay={200} className="mb-4 flex items-center">
        <h2
          id="features-title"
          className="min-w-0 text-[25px] leading-tight font-bold tracking-[-0.02em] text-[#0f1d34]"
        >
          {c.section.title}
        </h2>
      </HomeTile>

      <div data-testid="home2-service-grid" className="space-y-4">
        <div className="grid grid-cols-[minmax(0,1.62fr)_minmax(0,1.08fr)_minmax(0,1fr)] gap-4">
          <HomeTile delay={240}>
            <AllTaxPaymentsCard c={c} variant="desktop" onAction={onAction} />
          </HomeTile>
          <HomeTile delay={280}>
            <PaymentHistoryCard c={c} variant="desktop" onAction={onAction} />
          </HomeTile>
          <div className="flex flex-col gap-4">
            {tiles.side.map((tile) => (
              <DesktopHorizontalTile
                key={tile.benefit}
                benefit={tile.benefit}
                delay={tile.delay}
                art={tile.art}
                title={tile.title}
                body={tile.body}
                onClick={() => onAction(tile.action)}
                tone={tile.tone}
                bodyTone={tile.bodyTone}
                bgColor={tile.bgColor}
                accent={tile.accent}
                className="flex-1"
              />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {tiles.row.map((tile) => (
            <DesktopHorizontalTile
              key={tile.benefit}
              benefit={tile.benefit}
              delay={tile.delay}
              art={tile.art}
              title={tile.title}
              body={tile.body}
              onClick={() => onAction(tile.action)}
              tone={tile.tone}
              bodyTone={tile.bodyTone}
              bgColor={tile.bgColor}
              accent={tile.accent}
              className="min-h-[104px]"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
