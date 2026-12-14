import React from 'react';
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { usePreferences } from '../../shared/PreferencesContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { HomePage } from '../../features/home';
import { LoginView } from '../../features/account/LoginView';
import { ManageAuthorizationView } from '../../features/account/ManageAuthorizationView';
import { DashboardView } from '../../features/dashboard/DashboardView';
import { AllTaxPaymentsView } from '../../features/payments/AllTaxPaymentsView';
import { PaymentServicesView } from '../../features/payments/PaymentServicesView';
import { TravelTaxView } from '../../features/travel-tax/TravelTaxView';
import { GiftTaxView } from '../../features/gift-tax/GiftTaxView';
import { BeneficiariesView } from '../../features/beneficiaries/BeneficiariesView';
import { HistoryView } from '../../features/history/HistoryView';
import { DraftsView } from '../../features/drafts/DraftsView';
import { CorrectionsView } from '../../features/corrections/CorrectionsView';
import { SupportView } from '../../features/support/SupportView';
import { PublicGuidesView } from '../../features/support/PublicGuidesView';
import { PublicFaqGlossaryView } from '../../features/support/PublicFaqGlossaryView';
import { PublicGlossaryView } from '../../features/support/PublicGlossaryView';
import { PaymentHeadCatalogueView } from '../../features/support/PaymentHeadCatalogueView';
import { PublicReportView } from '../../features/support/PublicReportView';
import { ReceiptLookupView } from '../../features/support/ReceiptLookupView';
import { PublicResourcesView } from '../../features/support/PublicResourcesView';
import { PublicLegalView } from '../../features/support/PublicLegalView';
import { ProfileView } from '../../features/profile';
import { AccountSettingsView } from '../../features/profile/AccountSettingsView';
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

const DraftsRouteEntry: React.FC = () => {
  const [searchParams] = useSearchParams();
  if (searchParams.get('draftId')?.trim()) {
    return previewView(<DraftsView />);
  }
  return <Navigate to="/dashboard" replace />;
};

export const CitizenRouteSwitch: React.FC<{ routeLoc?: string }> = ({ routeLoc }) => (
  <Routes location={routeLoc}>
    <Route path="/" element={<HomePage isBackgroundBackdrop={Boolean(routeLoc)} />} />
    <Route path="/login" element={<LoginView />} />
    <Route path="/dashboard" element={previewView(<DashboardView />)} />
    <Route path="/secure-workspace" element={previewView(<DashboardView />)} />
    <Route path="/profile" element={previewView(<ProfileView />)} />
    <Route path="/account-settings" element={previewView(<AccountSettingsView />)} />
    <Route path="/manage-authorization" element={previewView(<ManageAuthorizationView />)} />
    <Route path="/services" element={<PaymentServicesView />} />
    <Route path="/all-taxes" element={<AllTaxPaymentsView />} />
    <Route path="/travel-tax" element={<TravelTaxView />} />
    <Route path="/gift-tax" element={<GiftTaxView />} />
    <Route path="/beneficiaries" element={previewView(<BeneficiariesView />)} />
    <Route path="/history" element={previewView(<HistoryView />)} />
    <Route path="/journey" element={previewView(<HistoryView />)} />
    <Route path="/ledger" element={previewView(<HistoryView />)} />
    <Route path="/drafts" element={<DraftsRouteEntry />} />
    <Route path="/corrections" element={previewView(<CorrectionsView />)} />
    <Route path="/certificates" element={previewView(<TaxCreditCertificatesView />)} />
    <Route path="/notifications" element={previewView(<NotificationsView />)} />
    <Route path="/verify" element={<ReceiptLookupView />} />
    <Route path="/head-catalogue" element={<PaymentHeadCatalogueView />} />
    <Route path="/glossary" element={<PublicGlossaryView />} />
    <Route path="/report" element={<PublicReportView />} />
    <Route path="/support" element={<SupportView />} />
    <Route path="/guides" element={<PublicGuidesView />} />
    <Route path="/faq" element={<PublicFaqGlossaryView />} />
    <Route path="/resources" element={<PublicResourcesView />} />
    <Route path="/legal" element={<PublicLegalView slug="legal" />} />
    <Route path="/privacy" element={<PublicLegalView slug="privacy" />} />
    <Route path="/terms" element={<PublicLegalView slug="terms" />} />
    <Route path="/security" element={<PublicLegalView slug="security" />} />
    <Route path="/taxpayer_home" element={previewView(<DashboardView />)} />
    <Route path="/account_settings" element={<Navigate to="/account-settings" replace />} />
    <Route path="/head_catalogue" element={<Navigate to="/head-catalogue" replace />} />
    <Route path="/manage_authorization" element={<Navigate to="/manage-authorization" replace />} />
    <Route path="/secure_workspace" element={<Navigate to="/dashboard" replace />} />
    <Route path="/user_guide" element={<Navigate to="/guides" replace />} />
    <Route path="/guidance" element={<Navigate to="/guides" replace />} />
    <Route path="/account_notifications" element={<Navigate to="/notifications" replace />} />
    <Route path="/payment_notifications" element={<Navigate to="/notifications" replace />} />
    <Route path="/account_profile" element={<Navigate to="/profile" replace />} />
    <Route path="/guestwh" element={<Navigate to="/all-taxes" replace />} />
    <Route path="/taxpayer_login" element={<Navigate to="/login" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
