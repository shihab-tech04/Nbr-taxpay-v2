/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { BrowserRouter, HashRouter, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { PUBLIC_PREVIEW } from './shared/previewMode';
import { AppProvider, useApp } from './shared/AppContext';
import { getTheme } from './design-system/theme';
import { AppDateLocalizationProvider } from './design-system/dates';
import { AppAlert } from './design-system/feedback';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { CitizenShellLayout } from './components/shell/CitizenShellLayout';
import { CitizenMobileBottomNav } from './components/shell/CitizenMobileBottomNav';
import { CitizenMobileHeader } from './components/shell/CitizenMobileHeader';
import { CitizenRouteSwitch } from './components/shell/CitizenRouteSwitch';
import { TaxpayerReferenceRail } from './components/shell/TaxpayerReferenceRail';
import { usePublicMobileNavCompact } from './components/shell/usePublicMobileNavCompact';
import { normalizeLegacyCitizenLocation, resolveCitizenShellMode, resolveContextualReturnPath, resolveOriginShellContext } from './components/shell/citizenShellMode';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { FirstLoginNoticeDialog } from './components/account/FirstLoginNoticeDialog';
import { buildFirstLoginNoticeQueue, type QueuedFirstLoginNotice } from './shared/firstLoginNotices';
import { HomePage } from './features/home';
import { clearAcknowledgedGiftSubmission } from './features/gift-tax/giftTaxSubmissionStorage';
import './i18n/i18n';

const Router = import.meta.env?.BASE_URL === '/' ? BrowserRouter : HashRouter;

const AppRoutes: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user, isAuthenticated, activeScope, language, setLanguage, receivedPayments, unseenNotices, acknowledgedNoticeIds, notifications,
    acknowledgeNotices, markNotificationRead, toggleNotificationRead,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainContentRef = useRef<HTMLElement | null>(null);
  const priorPathRef = useRef<string | null>(null);
  const lastNonModalLocationRef = useRef<string>('/');
  const isTaxpayerSession = isAuthenticated && !PUBLIC_PREVIEW;
  const shellMode = resolveCitizenShellMode(location.pathname, isAuthenticated, PUBLIC_PREVIEW);
  const normalized = normalizeLegacyCitizenLocation(location.pathname, location.search);
  const { compact: mobileWorkspaceCompact, resetCompact: resetMobileWorkspaceCompact } = usePublicMobileNavCompact({
    disabled: mobileMenuOpen || shellMode !== 'private-workspace' || !isTaxpayerSession,
    desktopMinWidth: 901,
  });

  useEffect(() => {
    if (normalized.changed) navigate(`${normalized.pathname}${normalized.search}${location.hash}`, { replace: true });
    const langParam = new URLSearchParams(location.search).get('lang');
    if ((langParam === 'en' || langParam === 'bn') && langParam !== language) setLanguage(langParam);
    if (location.pathname !== '/gift-tax') clearAcknowledgedGiftSubmission(activeScope);
    if (shellMode !== 'home-modal') lastNonModalLocationRef.current = `${location.pathname}${location.search}`;
  }, [activeScope, language, location.hash, location.pathname, location.search, navigate, normalized.changed, normalized.pathname, normalized.search, setLanguage, shellMode]);

  useEffect(() => {
    const prev = priorPathRef.current;
    if (prev !== null && prev !== location.pathname && prev !== '/login' && location.pathname !== '/login') {
      mainContentRef.current?.focus({ preventScroll: true });
    }
    priorPathRef.current = location.pathname;
  }, [location.pathname]);

  const receivedEntries = React.useMemo(() => (isTaxpayerSession ? receivedPayments : []), [isTaxpayerSession, receivedPayments]);
  const queuedNotices = React.useMemo(
    () => buildFirstLoginNoticeQueue({
      isAuthenticated, userTin: user.tin, staticNotices: unseenNotices,
      acknowledgedIds: acknowledgedNoticeIds, notifications, receivedEntries, isPreview: PUBLIC_PREVIEW,
    }),
    [acknowledgedNoticeIds, isAuthenticated, notifications, receivedEntries, unseenNotices, user.tin]
  );

  const handleAcknowledgeManyNotices = React.useCallback(
    (noticeIds: readonly string[], skipMarkReadIds: readonly string[] = []) => {
      acknowledgeNotices(noticeIds);
      const skipSet = new Set(skipMarkReadIds);
      for (const id of noticeIds) {
        if (skipSet.has(id)) continue;
        const matched = queuedNotices.find((n) => n.id === id);
        if (matched?.notificationId) markNotificationRead(matched.notificationId);
      }
    },
    [acknowledgeNotices, markNotificationRead, queuedNotices]
  );

  const handleAcknowledgeQueuedNotice = React.useCallback((noticeId: string) => handleAcknowledgeManyNotices([noticeId]), [handleAcknowledgeManyNotices]);
  const handleReportQueuedNotice = React.useCallback(
    (notice: QueuedFirstLoginNotice) => {
      handleAcknowledgeQueuedNotice(notice.id);
      const base = notice.targetRoute || '/history?tab=received';
      navigate(`${base}${base.includes('?') ? '&' : '?'}report=1`);
    },
    [handleAcknowledgeQueuedNotice, navigate]
  );

  const previewBanner = PUBLIC_PREVIEW && (
    <AppAlert severity="warning" role="status">
      Experimental read-only UI preview — not an official tax service. Sample data only. Sign-in, real personal data entry, payments and submissions are unavailable. পরীক্ষামূলক প্রদর্শনী — সরকারি কর সেবা নয়। প্রকৃত তথ্য বা অর্থ প্রদান করবেন না।
    </AppAlert>
  );

  const originLocation = resolveContextualReturnPath(location.state, lastNonModalLocationRef.current || '/');
  const originPathname = originLocation.split('?')[0] || '/';
  const backdropContext = resolveOriginShellContext(originPathname, isAuthenticated, PUBLIC_PREVIEW);
  const backdropNode = shellMode === 'home-modal'
    ? (backdropContext === 'home' ? <HomePage isBackgroundBackdrop /> : <CitizenRouteSwitch routeLoc={originLocation} />)
    : undefined;

  if (normalized.changed) {
    return <Navigate to={`${normalized.pathname}${normalized.search}${location.hash}`} replace />;
  }

  return (
    <CitizenShellLayout
      mode={shellMode}
      backdropContext={backdropContext}
      language={language}
      mainRef={mainContentRef}
      navbar={<Navbar />}
      desktopRail={isTaxpayerSession ? <TaxpayerReferenceRail /> : undefined}
      mobileHeader={
        <CitizenMobileHeader
          isTaxpayer={isTaxpayerSession}
          menuOpen={mobileMenuOpen}
          onMenuOpenChange={setMobileMenuOpen}
          compact={mobileWorkspaceCompact}
        />
      }
      footer={<Footer />}
      mobileBottomNav={
        isTaxpayerSession ? (
          <CitizenMobileBottomNav
            menuOpen={mobileMenuOpen}
            onOpenMenu={() => setMobileMenuOpen(true)}
            compact={mobileWorkspaceCompact}
            onResetCompact={resetMobileWorkspaceCompact}
          />
        ) : undefined
      }
      previewBanner={previewBanner}
      modalBackdrop={backdropNode}
      firstLoginNotice={
        isTaxpayerSession ? (
          <FirstLoginNoticeDialog
            notices={queuedNotices}
            onAcknowledge={handleAcknowledgeQueuedNotice}
            onAcknowledgeMany={handleAcknowledgeManyNotices}
            onMarkNotificationRead={markNotificationRead}
            onToggleNotificationRead={toggleNotificationRead}
            onReportPayment={handleReportQueuedNotice}
          />
        ) : undefined
      }
    >
      <CitizenRouteSwitch />
    </CitizenShellLayout>
  );
};

const AppContent: React.FC = () => {
  const { themeMode, language } = useApp();
  const theme = React.useMemo(() => getTheme(themeMode, language), [themeMode, language]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppDateLocalizationProvider>
        <Router>
          <AppErrorBoundary>
            <AppRoutes />
          </AppErrorBoundary>
        </Router>
      </AppDateLocalizationProvider>
    </ThemeProvider>
  );
};

export default function App() {
  return <AppProvider><AppContent /></AppProvider>;
}
