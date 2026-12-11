import React from 'react';
import {
  ArrowUpRight,
  CalendarCheck,
  ChevronRight,
  FilePen,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { AppButton, AppCardButton } from '../../../design-system/buttons';
import { NBR_PUBLICATIONS_URL } from '../model/routeContract';
import { HOME_COLORS } from '../model/home.colors';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { CitizenFooterBrand } from '../../../components/shell/CitizenFooterPrimitives';
import { HomeTile } from './HomeBrand';

const FOOTER_NAV_BTN_SX = {
  minHeight: 32,
  px: 1.5,
  py: 0.75,
  borderRadius: '8px',
  fontSize: '13px',
  fontWeight: 400,
} as const;

interface FooterLinkItem {
  action: HomeAction;
  label: string;
  icon: LucideIcon;
  external?: boolean;
}

function buildFooterLinks(c: HomeCopy): FooterLinkItem[] {
  return [
    { action: 'status', label: c.links.status, icon: CalendarCheck },
    { action: 'receipts', label: c.links.receipts, icon: FilePen },
    { action: 'security', label: c.links.security, icon: ShieldCheck },
    { action: 'nbr', label: c.links.nbr, icon: ArrowUpRight, external: true },
  ];
}

export function MobileQuickLinks({
  c,
  onAction,
}: {
  c: HomeCopy;
  onAction: (action: HomeAction) => void;
}) {
  const links = buildFooterLinks(c);

  return (
    <HomeTile
      delay={500}
      testId="home2-mobile-quick-links"
      className="overflow-hidden rounded-[20px] bg-white ring-1 ring-[#DFE5EE]"
    >
      {links.map((l, i) => {
        const divider = i ? 'border-t border-[#DFE5EE]' : '';
        if (l.external) {
          return (
            <a
              key={l.action}
              href={NBR_PUBLICATIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex min-h-[48px] w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-[#F4F6FA] active:bg-[#F4F6FA] ${divider}`}
            >
              <l.icon className="size-[18px] shrink-0 text-[#5D697E]" aria-hidden="true" />
              <span className="flex-1 text-[13.5px] font-normal text-[#0F1D34]">{l.label}</span>
              <ArrowUpRight className="size-4 shrink-0 text-[#5D697E]/70" aria-hidden="true" />
            </a>
          );
        }
        return (
          <AppCardButton
            key={l.action}
            onClick={() => onAction(l.action)}
            className="w-full text-left transition"
            sx={{
              width: '100%',
              minHeight: 48,
              alignItems: 'center',
              gap: 1.5,
              px: 2,
              py: 1.75,
              borderRadius: 0,
              textAlign: 'left',
              borderTop: i ? `1px solid ${HOME_COLORS.border}` : 'none',
              '&:hover': { bgcolor: HOME_COLORS.surfaceLight },
              '&:active': { bgcolor: HOME_COLORS.surfaceLight },
            }}
          >
            <l.icon className="size-[18px] shrink-0 text-[#5D697E]" aria-hidden="true" />
            <span className="flex-1 text-[13.5px] font-normal text-[#0F1D34]">{l.label}</span>
            <ChevronRight className="size-4 shrink-0 text-[#5D697E]/70" aria-hidden="true" />
          </AppCardButton>
        );
      })}
    </HomeTile>
  );
}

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
  if (variant === 'mobile') {
    return (
      <footer
        role="contentinfo"
        className="home2-v2-type flex flex-col items-center gap-2 pt-4 pb-1 text-center"
      >
        <CitizenFooterBrand
          isBn={isBn}
          logoTestId="home2-footer-logo"
          onNavigateHome={() => onAction('home')}
        />
        <p className="text-[11.5px] text-[#5D697E]">
          {c.footer.tagline} · {c.footer.copyright}
        </p>
      </footer>
    );
  }

  const links = buildFooterLinks(c);

  return (
    <footer role="contentinfo" className="home2-v2-type border-t border-[#DFE5EE] bg-white">
      <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-8 lg:pr-32 py-5">
        <div className="flex items-center gap-4">
          <CitizenFooterBrand
            isBn={isBn}
            logoTestId="home2-footer-logo"
            onNavigateHome={() => onAction('home')}
          />
          <span className="h-8 w-px bg-[#DFE5EE]" aria-hidden="true" />
          <p className="max-w-[130px] text-[12px] leading-snug text-[#5D697E]">
            {c.footer.tagline}
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-1">
          {links.map((l) =>
            l.external ? (
              <AppButton
                key={l.action}
                href={NBR_PUBLICATIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                actionType="secondary"
                palette="home"
                surface="ghost"
                size="small"
                endIcon={<ArrowUpRight className="size-3.5" aria-hidden="true" />}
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
                onClick={() => onAction(l.action)}
                sx={FOOTER_NAV_BTN_SX}
              >
                {l.label}
              </AppButton>
            )
          )}
          <AppButton
            actionType="secondary"
            palette="home"
            surface="ghost"
            size="small"
            data-testid="home2-footer-report"
            onClick={() => onAction('report')}
            sx={FOOTER_NAV_BTN_SX}
          >
            {c.nav.report}
          </AppButton>
        </nav>
        <div className="text-[12px] text-[#5D697E]">
          <p>{c.footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
