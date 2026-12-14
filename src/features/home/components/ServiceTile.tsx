import React from 'react';
import { AppCardButton } from '../../../design-system/buttons';
import { HomeTile } from './HomeBrand';
import { LineArt, type LineArtName } from './LineArt';

const surface = 'rounded-[22px] ring-1 ring-black/[0.04]';
const desktopHover =
  'transition duration-200 ease-in-out hover:-translate-y-0.5 hover:ring-black/[0.08] hover:shadow-[0_14px_30px_-18px_rgba(15,29,52,0.28)]';

export interface ServiceTileProps {
  benefit: string;
  art: LineArtName;
  title: string;
  body: string;
  onClick: () => void;
  tone: string;
  bodyTone: string;
  bgColor: string;
  accent: string;
  delay: number;
  className?: string;
}

export function DesktopHorizontalTile({
  benefit,
  art,
  title,
  body,
  onClick,
  tone,
  bodyTone,
  bgColor,
  accent,
  delay,
  className = '',
}: ServiceTileProps) {
  return (
    <HomeTile delay={delay} className={className}>
      <AppCardButton
        data-benefit={benefit}
        onClick={onClick}
        className={`home2-press group relative flex h-full w-full items-center justify-between gap-3 overflow-hidden px-5 py-4.5 text-left ${surface} ${desktopHover} ${tone}`}
        sx={{
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%',
          height: '100%',
          borderRadius: '22px',
          bgcolor: bgColor,
          px: 2.5,
          py: 2.25,
          gap: 1.5,
        }}
      >
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] leading-snug font-bold tracking-[-0.015em] text-[#0f1d34]">{title}</h3>
          <p className={`mt-1 text-[14px] leading-snug ${bodyTone}`}>{body}</p>
        </div>
        <LineArt name={art} accent={accent} className="size-11 shrink-0 text-[#162d53]" />
      </AppCardButton>
    </HomeTile>
  );
}

export function MobileHorizontalTile({
  benefit,
  art,
  title,
  body,
  onClick,
  tone,
  bodyTone,
  bgColor,
  accent,
  delay,
  className = '',
}: ServiceTileProps) {
  return (
    <HomeTile delay={delay} className={className}>
      <AppCardButton
        data-benefit={benefit}
        onClick={onClick}
        className={`home2-press group relative flex h-full w-full items-center justify-between gap-3.5 overflow-hidden px-5 py-4 text-left transition duration-200 ease-in-out ${surface} ${tone}`}
        sx={{
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%',
          height: '100%',
          borderRadius: '22px',
          bgcolor: bgColor,
          px: 2.5,
          py: 2,
          gap: 1.75,
        }}
      >
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] leading-snug font-bold tracking-[-0.015em] text-[#0f1d34]">{title}</h3>
          <p className={`mt-1 text-[14px] leading-snug ${bodyTone}`}>{body}</p>
        </div>
        <LineArt name={art} accent={accent} className="size-11 shrink-0 text-[#162d53]" />
      </AppCardButton>
    </HomeTile>
  );
}
