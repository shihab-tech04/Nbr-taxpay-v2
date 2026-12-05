import React from 'react';
import type { CitizenShellMode } from './citizenShellMode';

interface CitizenShellLayoutProps {
  mode: CitizenShellMode;
  navbar: React.ReactNode;
  footer: React.ReactNode;
  mobileBottomNav?: React.ReactNode;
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
  mobileBottomNav,
  previewBanner,
  modalBackdrop,
  firstLoginNotice,
  children,
}) => {
  const isInner = mode === 'inner';
  const isHomeModal = mode === 'home-modal';
  const hasMobileDock = isInner && Boolean(mobileBottomNav);

  return (
    <div
      data-testid="citizen-shell-root"
      data-shell-mode={mode}
      className={`flex flex-col min-h-screen ${hasMobileDock ? 'pb-[72px] lg:pb-0' : ''}`}
    >
      {isInner && (
        <a
          href="#main-content"
          data-testid="skip-to-main-link"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-taxpay-primary focus:text-white focus:text-sm focus:font-semibold"
        >
          Skip to main content
        </a>
      )}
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
      {mode === 'home' ? children : <main id="main-content" tabIndex={-1} className="flex-grow focus:outline-none">{children}</main>}
      {isInner && footer}
      {hasMobileDock && mobileBottomNav}
      {isInner && firstLoginNotice}
    </div>
  );
};
