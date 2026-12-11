import React, { useCallback, useEffect, useSyncExternalStore } from 'react';
import { homeCopy } from './i18n';
import { useHomeNavigation } from './hooks/useHomeNavigation';
import { HomeDesktopLayout } from './components/HomeDesktopLayout';
import { HomeMobileLayout } from './components/HomeMobileLayout';
import { HomeDialogs } from './components/HomeDialogs';
import './home2.css';
import './slider2.css';

function useMediaQuery(query: string, serverFallback = true): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {};
      }
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query]
  );

  const getSnapshot = () => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return serverFallback;
    }
    return window.matchMedia(query).matches;
  };

  return useSyncExternalStore(subscribe, getSnapshot, () => serverFallback);
}

export const HomePage: React.FC<{ isBackgroundBackdrop?: boolean }> = ({
  isBackgroundBackdrop = false,
}) => {
  const {
    language,
    signedIn,
    toggleLanguage,
    handleAction,
    handleSearch,
    navigate,
    sliderPaused,
    otherTaxStep,
    closeOtherTax,
    continueOtherTaxWalkIn,
    continueOtherTaxAuthenticated,
    backToOtherTaxAccess,
    helpOpen,
    setHelpOpen,
    helpTriggerRef,
    verifyOpen,
    setVerifyOpen,
    verifyIntent,
    lookupOutcome,
    setLookupOutcome,
  } = useHomeNavigation(isBackgroundBackdrop);

  const isDesktop = useMediaQuery('(min-width: 960px)', true);
  const isTablet = useMediaQuery('(min-width: 431px) and (max-width: 959px)', false);
  const c = homeCopy[language];

  useEffect(() => {
    if (!isBackgroundBackdrop) {
      document.title = c.meta.title;
    }
  }, [c.meta.title, isBackgroundBackdrop]);

  const Layout = isDesktop ? HomeDesktopLayout : HomeMobileLayout;

  return (
    <div
      data-testid="home2-root"
      data-design="uploaded-mobile-bento"
      data-viewport={isDesktop ? 'desktop' : 'mobile'}
      data-layout-tier={isDesktop ? 'desktop' : isTablet ? 'tablet' : 'mobile'}
      className="home2-import-root"
      lang={language}
    >
      <div data-home2-view>
        <Layout
          c={c}
          language={language}
          onToggleLang={toggleLanguage}
          onAction={handleAction}
          onSearch={handleSearch}
          signedIn={signedIn}
          sliderPaused={sliderPaused || isBackgroundBackdrop}
          isBackgroundBackdrop={isBackgroundBackdrop}
          isTablet={isTablet}
        />
      </div>

      {!isBackgroundBackdrop && (
        <HomeDialogs
          c={c}
          language={language}
          signedIn={signedIn}
          otherTaxStep={otherTaxStep}
          onCloseOtherTax={closeOtherTax}
          onWalkInOtherTax={continueOtherTaxWalkIn}
          onAuthenticatedOtherTax={continueOtherTaxAuthenticated}
          onBackToOtherTaxAccess={backToOtherTaxAccess}
          helpOpen={helpOpen}
          onCloseHelp={() => setHelpOpen(false)}
          helpTriggerRef={helpTriggerRef}
          verifyOpen={verifyOpen}
          onCloseVerify={() => setVerifyOpen(false)}
          verifyIntent={verifyIntent}
          lookupOutcome={lookupOutcome}
          onCloseLookup={() => setLookupOutcome(null)}
          onNavigate={(path, state) => navigate(path, state ? { state } : undefined)}
        />
      )}
    </div>
  );
};
