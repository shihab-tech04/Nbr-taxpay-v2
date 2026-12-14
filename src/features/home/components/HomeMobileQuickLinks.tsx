import React from 'react';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { AppCardButton } from '../../../design-system/buttons';
import { NBR_PUBLICATIONS_URL } from '../model/routeContract';
import { buildPublicFooterLinks } from '../model/publicFooterLinks';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { HomeTile } from './HomeBrand';

export function MobileQuickLinks({
  c,
  onAction,
}: {
  c: HomeCopy;
  onAction: (action: HomeAction) => void;
}) {
  const links = buildPublicFooterLinks(c);

  return (
    <HomeTile
      delay={500}
      testId="home2-mobile-quick-links"
      className="overflow-hidden rounded-[20px] bg-white ring-1 ring-[#dfe5ee]"
    >
      <nav
        aria-label="Footer"
        className="grid grid-cols-1 divide-y divide-[#edf1f7] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        {links.map((l) => {
          const inner = (
            <>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#f4f7fc] text-[#1c3d70] transition group-hover:bg-[#e6edf8]">
                <l.icon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 text-[14px] font-semibold text-[#0f1d34]">{l.label}</span>
              {l.external ? (
                <ArrowUpRight className="size-4 shrink-0 text-[#5d697e] transition group-hover:text-[#1c3d70]" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-4 shrink-0 text-[#5d697e] transition group-hover:translate-x-0.5 group-hover:text-[#1c3d70]" aria-hidden="true" />
              )}
            </>
          );

          if (l.external) {
            return (
              <a
                key={l.action}
                href={NBR_PUBLICATIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[#f7f9fc] active:bg-[#eff4fb]"
              >
                {inner}
              </a>
            );
          }

          return (
            <AppCardButton
              key={l.action}
              data-testid={l.action === 'report' ? 'home2-footer-report' : undefined}
              onClick={() => onAction(l.action)}
              className="group w-full text-left transition"
              sx={{
                width: '100%',
                minHeight: 48,
                alignItems: 'center',
                gap: 1.5,
                px: 2,
                py: 1.5,
                borderRadius: 0,
                textAlign: 'left',
                '&:hover': { bgcolor: '#f7f9fc' },
                '&:active': { bgcolor: '#eff4fb' },
              }}
            >
              {inner}
            </AppCardButton>
          );
        })}
      </nav>
    </HomeTile>
  );
}
