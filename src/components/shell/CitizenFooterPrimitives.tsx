import React from 'react';
import { Link } from 'react-router-dom';
import { CitizenBrandHomeLink, CitizenSohojkorLogo } from './CitizenBrandPrimitives';

export interface FooterNavItem {
  label: string;
  to?: string;
  href?: string;
  note?: string;
}

export function CitizenFooterBrand({
  isBn,
  logoTestId,
  linkTestId,
  useRouterLink = false,
  onNavigateHome,
  linkClassName = 'block shrink-0',
  logoClassName = 'block h-10 w-auto object-contain',
}: {
  isBn: boolean;
  logoTestId: string;
  linkTestId?: string;
  useRouterLink?: boolean;
  onNavigateHome?: () => void;
  linkClassName?: string;
  logoClassName?: string;
}) {
  return (
    <CitizenBrandHomeLink
      isBn={isBn}
      useRouterLink={useRouterLink}
      testId={linkTestId}
      className={linkClassName}
      onNavigateHome={onNavigateHome}
    >
      <CitizenSohojkorLogo testId={logoTestId} className={logoClassName} />
    </CitizenBrandHomeLink>
  );
}

export function CitizenFooterLinkSection({
  title,
  items,
}: {
  title: string;
  items: readonly FooterNavItem[];
}) {
  return (
    <div>
      <h4 className="text-[#0f1d34] dark:text-white text-sm font-semibold mb-3">{title}</h4>
      <ul className="space-y-2 text-sm">
        {items.map((item) => (
          <li key={item.label}>
            {item.to ? (
              <Link to={item.to} className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">
                {item.label}
              </Link>
            ) : item.href ? (
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2c5ead] dark:text-blue-400 hover:underline transition-colors"
              >
                {item.label}
              </a>
            ) : (
              <span className="text-[#1c3d70] dark:text-blue-300 font-medium">{item.note ?? item.label}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CitizenFooterLegalBar({
  copyright,
  links,
}: {
  copyright: string;
  links: ReadonlyArray<{ to: string; label: string }>;
}) {
  return (
    <div className="max-w-7xl mx-auto px-6 pt-6 border-t border-[#dfe5ee] dark:border-slate-800 text-center text-sm text-[#5d697e] dark:text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-4">
      <p>{copyright}</p>
      <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-3">
        {links.map((item, idx) => (
          <React.Fragment key={item.to}>
            {idx > 0 && <span aria-hidden="true">·</span>}
            <Link to={item.to} className="hover:text-[#0f1d34] dark:hover:text-white transition-colors">
              {item.label}
            </Link>
          </React.Fragment>
        ))}
      </nav>
    </div>
  );
}
