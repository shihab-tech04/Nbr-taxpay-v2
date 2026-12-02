import React from 'react';

export type CitizenShellMode = 'home' | 'home-modal' | 'inner';

export const CITIZEN_HOME_MODAL_ROUTES = new Set(['/login', '/all-taxes', '/travel-tax', '/gift-tax']);

export function resolveCitizenShellMode(pathname: string): CitizenShellMode {
  if (pathname === '/') return 'home';
  if (CITIZEN_HOME_MODAL_ROUTES.has(pathname)) return 'home-modal';
  return 'inner';
}

export interface CitizenShellLayoutProps {
  mode: CitizenShellMode;
  navbar: React.ReactNode;
  footer: React.ReactNode;
  previewBanner?: React.ReactNode;
  modalBackdrop?: React.ReactNode;
  firstLoginNotice?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Canonical citizen application shell coordinating public Home2, Home2 modal
 * routes, and authenticated/inner citizen views with exactly one <main>
 * landmark, zero duplicated active headers/footers, and inert modal backdrops.
 */
export const CitizenShellLayout: React.FC<CitizenShellLayoutProps> = ({
  mode,
  navbar,
  footer,
  previewBanner,
  modalBackdrop,
  firstLoginNotice,
  children,
}) => {
  const isInner = mode === 'inner';
  const isHomeModal = mode === 'home-modal';

  return (
    <div data-testid="citizen-shell-root" data-shell-mode={mode} className="flex flex-col min-h-screen">
      {isInner && navbar}
      {previewBanner}
      {isHomeModal && modalBackdrop && (
        <div
          aria-hidden="true"
          inert
          data-testid="home2-modal-backdrop"
          className="pointer-events-none select-none"
        >
          {modalBackdrop}
        </div>
      )}
      {mode === 'home' ? children : <main className="flex-grow">{children}</main>}
      {isInner && footer}
      {isInner && firstLoginNotice}
    </div>
  );
};
