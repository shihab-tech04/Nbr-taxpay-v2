import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { usePreferences } from '../../shared/PreferencesContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { HomePage } from '../../features/home';
import { LoginView } from '../../features/account/LoginView';
import { DashboardView } from '../../features/dashboard/DashboardView';
import { AllTaxPaymentsView } from '../../features/payments/AllTaxPaymentsView';
import { TravelTaxView } from '../../features/travel-tax/TravelTaxView';
import { GiftTaxView } from '../../features/gift-tax/GiftTaxView';
import { BeneficiariesView } from '../../features/beneficiaries/BeneficiariesView';
import { HistoryView } from '../../features/history/HistoryView';
import { DraftsView } from '../../features/drafts/DraftsView';
import { CorrectionsView } from '../../features/corrections/CorrectionsView';
import { SupportView } from '../../features/support/SupportView';
import { PublicGuidesView } from '../../features/support/PublicGuidesView';
import { PublicFaqGlossaryView } from '../../features/support/PublicFaqGlossaryView';
import { PublicResourcesView } from '../../features/support/PublicResourcesView';
import { PublicLegalView } from '../../features/support/PublicLegalView';
import { PublicNotFoundView } from '../../features/support/PublicNotFoundView';
import { ProfileView } from '../../features/profile';
import { TaxCreditCertificatesView } from '../../features/certificates/TaxCreditCertificatesView';
import { NotificationsView } from '../../features/notifications/NotificationsView';

const PreviewRouteWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language } = usePreferences();
  if (!PUBLIC_PREVIEW) return <>{children}</>;
  return (
    <fieldset
      disabled
      className="m-0 min-w-0 w-full border-0 p-0"
      aria-label={language === 'bn' ? 'শুধুমাত্র দেখার জন্য প্রোটোটাইপ স্ক্রিন' : 'Read-only prototype screen'}
    >
      {children}
    </fieldset>
  );
};

const previewView = (view: React.ReactNode) => <PreviewRouteWrapper>{view}</PreviewRouteWrapper>;

export const CitizenRouteSwitch: React.FC<{ routeLoc?: string }> = ({ routeLoc }) => (
  <Routes location={routeLoc}>
    <Route path="/" element={<HomePage isBackgroundBackdrop={Boolean(routeLoc)} />} />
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
