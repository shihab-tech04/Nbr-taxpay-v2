import React from 'react';
import type { CitizenShellMode } from './citizenShellMode';
import { useDesktopWorkspaceMedia } from './useShellMediaQuery';

interface CitizenShellLayoutProps {
  mode: CitizenShellMode | 'inner';
  language?: 'en' | 'bn';
  navbar?: React.ReactNode;
  desktopRail?: React.ReactNode;
  mobileHeader?: React.ReactNode;
  footer?: React.ReactNode;
  mobileBottomNav?: React.ReactNode;
  previewBanner?: React.ReactNode;
  modalBackdrop?: React.ReactNode;
  firstLoginNotice?: React.ReactNode;
  mainRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

/**
 * Canonical citizen application shell coordinating all 6 presentation contexts:
 * (A/B) Home2 guest & signed-in, (C/D) desktop left-rail & mobile private workspace,
 * (E) public information pages, and (F) contextual payment/login modal overlays,
 * with strictly one active <main> landmark and zero duplicate headers/docks/Pay CTAs.
 */
export const CitizenShellLayout: React.FC<CitizenShellLayoutProps> = ({
  mode,
  language = 'en',
  navbar,
  desktopRail,
  mobileHeader,
  footer,
  mobileBottomNav,
  previewBanner,
  modalBackdrop,
  firstLoginNotice,
  mainRef,
  children,
}) => {
  const isDesktop = useDesktopWorkspaceMedia(true);
  const normalizedMode: CitizenShellMode = mode === 'inner' ? 'public-info' : mode;
  const isPrivateWorkspace = normalizedMode === 'private-workspace';
  const isPublicInfo = normalizedMode === 'public-info';
  const isHomeModal = normalizedMode === 'home-modal';
  const hasSkipLink = isPrivateWorkspace || isPublicInfo;

  const rootClassName = isPrivateWorkspace
    ? 'taxpay-citizen-shell taxpay-taxpayer-reference taxpay-authenticated-content flex flex-col min-h-screen'
    : isPublicInfo
      ? 'taxpay-citizen-shell taxpay-public-mobile-shell flex flex-col min-h-screen'
      : 'flex flex-col min-h-screen';

  return (
    <div
      data-testid="citizen-shell-root"
      data-shell-mode={normalizedMode}
      lang={language}
      className={rootClassName}
    >
      {hasSkipLink && (
        <a
          href="#main-content"
          data-testid="skip-to-main-link"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-taxpay-primary focus:text-white focus:text-sm focus:font-semibold"
        >
          {language === 'bn' ? 'মূল কনটেন্টে যান' : 'Skip to main content'}
        </a>
      )}

      {isPrivateWorkspace && isDesktop && desktopRail}
      {isPrivateWorkspace && !isDesktop && mobileHeader}
      {isPublicInfo && (isDesktop ? navbar : (mobileHeader ?? navbar))}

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

      {normalizedMode === 'home' ? (
        children
      ) : (
        <main
          ref={mainRef}
          id="main-content"
          tabIndex={-1}
          className={
            isPrivateWorkspace
              ? 'taxpay-workspace-main flex-1 min-w-0 focus:outline-none'
              : 'flex-grow min-w-0 focus:outline-none'
          }
        >
          {children}
        </main>
      )}

      {isPublicInfo && footer}
      {isPrivateWorkspace && !isDesktop && mobileBottomNav}
      {(isPrivateWorkspace || isPublicInfo) && firstLoginNotice}
    </div>
  );
};
