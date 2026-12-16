import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { NBR_PUBLICATIONS_URL } from '../model/routeContract';
import { HOME_COLORS } from '../model/home.colors';
import { useBrandLogos } from '../hooks/useBrandLogos';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { CitizenFooterBrand } from '../../../components/shell/CitizenFooterPrimitives';
import { buildPublicFooterLinks } from '../model/publicFooterLinks';

const FOOTER_NAV_BTN_SX = {
  minHeight: 36,
  minWidth: 'auto',
  padding: '6px 8px',
  '&.MuiButton-sizeSmall': { padding: '6px 8px' },
  borderRadius: '8px',
  fontSize: '14px',
  fontWeight: 500,
  color: '#3e4b62',
  whiteSpace: 'nowrap',
  '&:hover': { bgcolor: '#f4f7fc', color: '#0f1d34' },
} as const;

export function HomeFooter({
  c,
  variant,
  onAction,
}: {
  c: HomeCopy;
  variant: 'desktop' | 'mobile';
  onAction: (action: HomeAction) => void;
}) {
  const isBn = c.langSwitch !== 'বাংলা';
  const brand = useBrandLogos();

  if (variant === 'mobile') {
    return (
      <footer role="contentinfo" data-home2-view="chrome" className="home2-v2-type w-full space-y-3 pt-1 pb-2">
        <div
          data-testid="public-footer-brand-box"
          className="flex items-center justify-between gap-3 rounded-[20px] bg-white px-4 py-3.5 ring-1 ring-[#dfe5ee] sm:gap-4 sm:px-5"
        >
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <img
              src={brand.nbrLogoUrl}
              alt="Government of Bangladesh emblem"
              width={793}
              height={157}
              className="block size-[26px] shrink-0 object-cover object-left sm:size-[30px]"
            />
            <span className="h-5 w-px shrink-0 bg-[#dfe5ee] sm:h-6" aria-hidden="true" />
            <CitizenFooterBrand
              isBn={isBn}
              logoTestId="home2-footer-logo"
              logoClassName="block h-8 w-[88px] shrink-0 object-contain object-left sm:h-9 sm:w-[110px]"
              onNavigateHome={() => onAction('home')}
            />
          </div>
          <p className="min-w-0 text-right text-[14px] leading-snug text-[#4d5b72] sm:whitespace-nowrap">
            {c.footer.tagline}
            <span className="mx-1.5 text-[#c4cfdf] sm:mx-2" aria-hidden="true">·</span>
            <span className="text-[#5d697e]">{c.footer.copyright}</span>
          </p>
        </div>
      </footer>
    );
  }

  const links = buildPublicFooterLinks(c);

  return (
    <footer role="contentinfo" data-home2-view="chrome" className="home2-v2-type border-t border-[#dfe5ee] bg-white">
      <div className="mx-auto w-full max-w-[1240px] py-4 pr-32 pl-6 lg:pr-[152px] min-[1460px]:px-8">
        <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-x-5 gap-y-2 border-b border-[#edf1f7] pb-3.5">
          <div className="flex shrink-0 items-center gap-3">
            <img
              src={brand.nbrLogoUrl}
              alt="Government of Bangladesh emblem"
              width={793}
              height={157}
              className="block size-[30px] shrink-0 object-cover object-left"
            />
            <span className="h-6 w-px shrink-0" style={{ backgroundColor: HOME_COLORS.border }} aria-hidden="true" />
            <CitizenFooterBrand isBn={isBn} logoTestId="home2-footer-logo" onNavigateHome={() => onAction('home')} />
          </div>
          <nav aria-label="Footer" data-testid="home2-footer-nav" className="flex flex-wrap xl:flex-nowrap items-center gap-x-0.5 gap-y-1">
            {links.map((l) =>
              l.external ? (
                <AppButton
                  key={l.action}
                  href={NBR_PUBLICATIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`home2-footer-${l.action}`}
                  actionType="secondary"
                  palette="home"
                  surface="ghost"
                  size="small"
                  endIcon={<ArrowUpRight className="size-3.5 shrink-0 text-[#5d697e]" aria-hidden="true" />}
                  sx={FOOTER_NAV_BTN_SX}
                >
                  {l.label}
                </AppButton>
              ) : (
                <AppButton
                  key={l.action}
                  actionType="secondary"
                  palette="home"
                  surface="ghost"
                  size="small"
                  data-testid={`home2-footer-${l.action}`}
                  onClick={() => onAction(l.action)}
                  sx={FOOTER_NAV_BTN_SX}
                >
                  {l.label}
                </AppButton>
              )
            )}
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 pt-3">
          <p className="text-[14px] leading-snug text-[#4d5b72]">{c.footer.tagline}</p>
          <p className="text-[14px] leading-snug text-[#5d697e]">{c.footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
