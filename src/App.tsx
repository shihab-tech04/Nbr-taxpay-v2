/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline, Alert } from '@mui/material';
import { PUBLIC_PREVIEW } from './shared/previewMode';
import { AppProvider, useApp } from './shared/AppContext';
import { getTheme } from './design-system/theme';
import { AppDateLocalizationProvider } from './design-system/dates';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { CitizenShellLayout } from './components/shell/CitizenShellLayout';
import { CitizenMobileBottomNav } from './components/shell/CitizenMobileBottomNav';
import { CitizenMobileHeader } from './components/shell/CitizenMobileHeader';
import { TaxpayerReferenceRail } from './components/shell/TaxpayerReferenceRail';
import { normalizeLegacyCitizenLocation, resolveCitizenShellMode } from './components/shell/citizenShellMode';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { FirstLoginNoticeDialog } from './components/account/FirstLoginNoticeDialog';
import { buildFirstLoginNoticeQueue, type QueuedFirstLoginNotice } from './shared/firstLoginNotices';
import { HomePage } from './features/home';
import { LoginView } from './features/account/LoginView';
import { DashboardView } from './features/dashboard/DashboardView';
import { AllTaxPaymentsView } from './features/payments/AllTaxPaymentsView';
import { TravelTaxView } from './features/travel-tax/TravelTaxView';
import { GiftTaxView } from './features/gift-tax/GiftTaxView';
import { clearAcknowledgedGiftSubmission } from './features/gift-tax/giftTaxSubmissionStorage';
import { BeneficiariesView } from './features/beneficiaries/BeneficiariesView';
import { HistoryView } from './features/history/HistoryView';
import { DraftsView } from './features/drafts/DraftsView';
import { CorrectionsView } from './features/corrections/CorrectionsView';
import { SupportView } from './features/support/SupportView';
import { PublicGuidesView } from './features/support/PublicGuidesView';
import { PublicFaqGlossaryView } from './features/support/PublicFaqGlossaryView';
import { PublicResourcesView } from './features/support/PublicResourcesView';
import { PublicLegalView } from './features/support/PublicLegalView';
import { PublicNotFoundView } from './features/support/PublicNotFoundView';
import { ProfileView } from './features/profile';
import { TaxCreditCertificatesView } from './features/certificates/TaxCreditCertificatesView';
import { NotificationsView } from './features/notifications/NotificationsView';
import './i18n/i18n';

const Router = import.meta.env?.BASE_URL === '/' ? BrowserRouter : HashRouter;

const previewView = (view: React.ReactNode) => PUBLIC_PREVIEW ? (
  <fieldset disabled className="m-0 min-w-0 w-full border-0 p-0" aria-label="Read-only prototype screen">{view}</fieldset>
) : view;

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
  const isTaxpayerSession = isAuthenticated && !PUBLIC_PREVIEW;
  const shellMode = resolveCitizenShellMode(location.pathname, isAuthenticated, PUBLIC_PREVIEW);

  useEffect(() => {
    const normalized = normalizeLegacyCitizenLocation(location.pathname, location.search);
    if (normalized.changed) navigate(`${normalized.pathname}${normalized.search}${location.hash}`, { replace: true });
    const langParam = new URLSearchParams(location.search).get('lang');
    if ((langParam === 'en' || langParam === 'bn') && langParam !== language) setLanguage(langParam);
    if (location.pathname !== '/gift-tax') clearAcknowledgedGiftSubmission(activeScope);
  }, [activeScope, language, location.hash, location.pathname, location.search, navigate, setLanguage]);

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
    <Alert severity="warning" role="status">
      Experimental read-only UI preview — not an official tax service. Sample data only. Sign-in, real personal data entry, payments and submissions are unavailable. পরীক্ষামূলক প্রদর্শনী — সরকারি কর সেবা নয়। প্রকৃত তথ্য বা অর্থ প্রদান করবেন না।
    </Alert>
  );

  const routesNode = (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginView />} />
      <Route path="/dashboard" element={previewView(<DashboardView />)} />
      <Route path="/profile" element={previewView(<ProfileView />)} />
      <Route path="/all-taxes" element={<AllTaxPaymentsView />} />
      <Route path="/travel-tax" element={<TravelTaxView />} />
      <Route path="/gift-tax" element={<GiftTaxView />} />
      <Route path="/beneficiaries" element={previewView(<BeneficiariesView />)} />
      <Route path="/history" element={previewView(<HistoryView />)} />
      <Route path="/ledger" element={previewView(<HistoryView />)} />
      <Route path="/drafts" element={previewView(<DraftsView />)} />
      <Route path="/corrections" element={previewView(<CorrectionsView />)} />
      <Route path="/certificates" element={previewView(<TaxCreditCertificatesView />)} />
      <Route path="/notifications" element={previewView(<NotificationsView />)} />
      <Route path="/support" element={<SupportView />} />
      <Route path="/guides" element={<PublicGuidesView />} />
      <Route path="/faq" element={<PublicFaqGlossaryView />} />
      <Route path="/resources" element={<PublicResourcesView />} />
      <Route path="/legal" element={<PublicLegalView slug="legal" />} />
      <Route path="/privacy" element={<PublicLegalView slug="privacy" />} />
      <Route path="/terms" element={<PublicLegalView slug="terms" />} />
      <Route path="/security" element={<PublicLegalView slug="security" />} />
      <Route path="*" element={<PublicNotFoundView />} />
    </Routes>
  );

  return (
    <CitizenShellLayout
      mode={shellMode}
      language={language}
      mainRef={mainContentRef}
      navbar={<Navbar />}
      desktopRail={isTaxpayerSession ? <TaxpayerReferenceRail /> : undefined}
      mobileHeader={<CitizenMobileHeader isTaxpayer={isTaxpayerSession} menuOpen={mobileMenuOpen} onMenuOpenChange={setMobileMenuOpen} />}
      footer={<Footer />}
      mobileBottomNav={isTaxpayerSession ? <CitizenMobileBottomNav menuOpen={mobileMenuOpen} /> : undefined}
      previewBanner={previewBanner}
      modalBackdrop={<HomePage isBackgroundBackdrop />}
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
      {routesNode}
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
