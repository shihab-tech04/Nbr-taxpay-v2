import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { User, Phone, FileCheck, ArrowLeft, LogIn, Link2Off, Moon, Sun } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppStateView, AppToast } from '../../design-system/feedback';
import { useAppNavigation } from '../../design-system/navigation';
import { usePreferences } from '../../shared/PreferencesContext';
import { useSession } from '../../shared/SessionContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { PROFILE_24_FIELD_MANIFEST, PROFILE_DISPLAY_SUMMARY_FIELDS, type ProfileGroupKey } from './profileTypes';
import { resolveTaxpayerProfile } from './profileUtils';
import { triggerProfileDownload } from './profileDownload';
import { ProfileSummaryCard } from './components/ProfileSummaryCard';
import { ProfileGroupCard } from './components/ProfileGroupCard';
import { ProfileCertificateDialog } from './components/ProfileCertificateDialog';

export const ProfileView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const { goBack } = useAppNavigation();
  const { themeMode, toggleTheme } = usePreferences();
  const { user, isAuthenticated } = useSession();

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [showCertModal, setShowCertModal] = useState(false);
  const [showUnavailable, setShowUnavailable] = useState(false);

  const resolved = resolveTaxpayerProfile(user, isAuthenticated, PUBLIC_PREVIEW);

  if (!resolved) {
    return (
      <div className="min-h-screen bg-citizen-bg text-citizen-text py-14 px-6">
        <div className="max-w-2xl mx-auto" data-testid="profile-auth-gate">
          <AppStateView
            variant="empty"
            title={isBn ? 'প্রোফাইল দেখতে লগইন করুন।' : 'Login to view your profile.'}
            description={
              isBn
                ? '২৪-ক্ষেত্রের করদাতা প্রোফাইল ও ই-টিআইএন তথ্য লগইন ছাড়া প্রদর্শন করা হয় না।'
                : 'Your 24-field taxpayer profile and masked TIN details are isolated behind authenticated login.'
            }
            action={
              <div className="flex flex-wrap justify-center gap-3">
                {!PUBLIC_PREVIEW && (
                  <AppButton actionType="primary" startIcon={<LogIn size={16} />} onClick={() => navigate('/login?returnTo=/profile')}>
                    {t('signIn')}
                  </AppButton>
                )}
                <AppButton actionType="secondary" surface="outlined" onClick={() => navigate('/')}>
                  {t('home')}
                </AppButton>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const { profile, isSampleIdentity, registrationNotLinked } = resolved;
  const canReveal = isAuthenticated && !PUBLIC_PREVIEW;
  const byGroup = (group: ProfileGroupKey) => PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === group);

  const handleCopySuccess = (fieldLabel: string) => {
    setToastMessage(isBn ? `${fieldLabel} কপি হয়েছে` : `Copied ${fieldLabel} to clipboard`);
  };

  const handleDownloadProfile = () => {
    const res = triggerProfileDownload(profile, isBn ? 'bn' : 'en');
    if (res.ok) {
      setDownloadError(null);
      setToastMessage(isBn ? 'প্রোফাইল ডাউনলোড হয়েছে' : 'Profile downloaded');
    } else {
      setDownloadError(res.error);
    }
  };

  return (
    <div data-testid="taxpayer-unified-profile-page" className="min-h-screen bg-citizen-bg text-citizen-text py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="taxpay-workspace-inner space-y-4 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
          <div className="flex items-center gap-3 min-w-0">
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<ArrowLeft size={16} />} onClick={() => goBack('/dashboard')}>
              {t('back')}
            </AppButton>
            <h1 className="taxpay-type-h1 text-citizen-text">
              {isBn ? 'করদাতা প্রোফাইল' : 'Taxpayer profile'}
            </h1>
          </div>
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid="profile-theme-toggle"
            aria-label={isBn ? 'থিম পরিবর্তন করুন' : 'Toggle Theme'}
            onClick={toggleTheme}
            startIcon={themeMode === 'light' ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
          >
            {themeMode === 'light' ? (isBn ? 'ডার্ক মোড' : 'Dark mode') : (isBn ? 'লাইট মোড' : 'Light mode')}
          </AppButton>
        </div>

        <ProfileSummaryCard
          profile={profile}
          summaryFields={PROFILE_DISPLAY_SUMMARY_FIELDS}
          isSampleIdentity={isSampleIdentity}
          canReveal={canReveal}
          onCopySuccess={handleCopySuccess}
          onPrintCertificate={() => setShowCertModal(true)}
          onDownloadProfile={handleDownloadProfile}
          downloadError={downloadError}
        />

        {registrationNotLinked && (
          <section
            data-testid="registration-not-linked"
            role="status"
            className="taxpay-card-flat flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 text-sm"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <Link2Off size={16} className="text-taxpay-primary mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold text-citizen-text">
                  {isBn ? 'নিবন্ধনের রেকর্ড সংযুক্ত নেই' : 'Registration record not linked'}
                </p>
                <p className="text-citizen-muted">
                  {isBn
                    ? 'শুধু অ্যাকাউন্টে সংরক্ষিত তথ্য দেখানো হচ্ছে; কোনো অন্য করদাতার সনদ তথ্য যুক্ত হয়নি।'
                    : 'Only account-backed information is shown. No registration fixture from other taxpayers is merged.'}
                </p>
              </div>
            </div>
            <AppButton
              actionType="secondary"
              surface="outlined"
              size="small"
              aria-expanded={showUnavailable}
              onClick={() => setShowUnavailable((v) => !v)}
            >
              {showUnavailable
                ? isBn ? 'অনুপলব্ধ নিবন্ধন তথ্য লুকান' : 'Hide unavailable registration fields'
                : isBn ? 'অনুপলব্ধ নিবন্ধন তথ্য দেখুন' : 'Show unavailable registration fields'}
            </AppButton>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          <ProfileGroupCard groupKey="personal" titleEn="Personal information" titleBn="ব্যক্তিগত তথ্য" icon={<User size={18} />} fields={byGroup('personal')} profile={profile} canReveal={canReveal} profileContext hideUnavailableRegistration={registrationNotLinked && !showUnavailable} onCopySuccess={handleCopySuccess} className="lg:col-start-1" />
          <ProfileGroupCard groupKey="contact" titleEn="Contact and addresses" titleBn="যোগাযোগ ও ঠিকানা" icon={<Phone size={18} />} fields={byGroup('contact')} profile={profile} canReveal={canReveal} profileContext hideUnavailableRegistration={registrationNotLinked && !showUnavailable} onCopySuccess={handleCopySuccess} className="lg:col-start-2" />
          <ProfileGroupCard groupKey="certificate" titleEn="Certificate details" titleBn="সনদের তথ্য" icon={<FileCheck size={18} />} fields={byGroup('certificate')} profile={profile} canReveal={canReveal} profileContext twoColumnDesktop hideUnavailableRegistration={registrationNotLinked && !showUnavailable} onCopySuccess={handleCopySuccess} className="lg:col-span-2" />
        </div>
      </div>

      <ProfileCertificateDialog open={showCertModal} onClose={() => setShowCertModal(false)} profile={profile} canReveal={canReveal} />
      <AppToast open={Boolean(toastMessage)} onClose={() => setToastMessage(null)} message={toastMessage} severity="success" />
    </div>
  );
};
