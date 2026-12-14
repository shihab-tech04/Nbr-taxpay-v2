import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppAlert, AppStateView } from '../../design-system/feedback';
import { AppSelectField, AppTextField } from '../../design-system/forms';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { AppCheckbox } from '../../design-system/selection';
import { usePreferences } from '../../shared/PreferencesContext';
import { useSession } from '../../shared/SessionContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { readAppStorage, writeAppStorage } from '../../shared/storageAdapter';

const IN_APP_NOTIF_KEY = 'sohojkor_in_app_notifications';

/**
 * Exact V1 Profile settings destination (N10, N20, S45):
 * Distinct from Taxpayer profile, persisting display name, language and in-app notification preference.
 */
export const AccountSettingsView: React.FC = () => {
  const navigate = useNavigate();
  const { language, setLanguage } = usePreferences();
  const { user, setUser, isAuthenticated } = useSession();
  const isBn = language === 'bn';

  const [displayName, setDisplayName] = useState(user.name || '');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'bn'>(language);
  const [inAppNotifications, setInAppNotifications] = useState<boolean>(
    () => readAppStorage(IN_APP_NOTIF_KEY) !== 'false'
  );
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);

  if (!isAuthenticated) {
    return (
      <AppPageContainer innerClassName="max-w-2xl py-8" testId="account-settings-auth-gate">
        <AppStateView
          variant="empty"
          title={isBn ? 'প্রোফাইল সেটিংস দেখতে লগইন করুন।' : 'Log in to manage profile settings.'}
          description={
            isBn
              ? 'অ্যাকাউন্টের ভাষা ও বিজ্ঞপ্তির পছন্দ সংরক্ষণের জন্য লগইন প্রয়োজন।'
              : 'Log in to review and save your language and notification preferences.'
          }
          action={
            !PUBLIC_PREVIEW ? (
              <AppButton actionType="primary" startIcon={<LogIn size={16} />} onClick={() => navigate('/login?returnTo=/account-settings')}>
                {isBn ? 'লগইন' : 'Log in'}
              </AppButton>
            ) : undefined
          }
        />
      </AppPageContainer>
    );
  }

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (PUBLIC_PREVIEW) {
      setFeedback({
        error: true,
        message: isBn ? 'প্রদর্শনী মোডে সেটিংস সংরক্ষণ করা যায় না।' : 'Settings cannot be modified in read-only preview mode.',
      });
      return;
    }
    const cleanName = displayName.trim();
    if (cleanName && cleanName !== user.name) {
      setUser((prev) => ({ ...prev, name: cleanName }));
    }
    setLanguage(preferredLanguage);
    writeAppStorage(IN_APP_NOTIF_KEY, String(inAppNotifications));
    setFeedback({
      error: false,
      message:
        preferredLanguage === 'bn'
          ? 'অ্যাপ অ্যাকাউন্টে পছন্দ সংরক্ষিত হয়েছে।'
          : 'Preferences saved to your application account.',
    });
  };

  return (
    <AppPageContainer testId="account-settings-view" innerClassName="space-y-4 max-w-3xl">
      <AppPageHeader
        title={isBn ? 'প্রোফাইল সেটিংস' : 'Profile settings'}
        subtitle={
          isBn
            ? 'আপনার অ্যাকাউন্টের প্রদর্শনের নাম, ভাষা এবং ইন-অ্যাপ বিজ্ঞপ্তির পছন্দ পরিচালনা করুন।'
            : 'Manage your display name, preferred language and in-app notification settings.'
        }
      />

      <nav className="flex flex-wrap gap-2" aria-label={isBn ? 'অ্যাকাউন্ট বিভাগ' : 'Account sections'}>
        <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => navigate('/profile')}>
          {isBn ? 'প্রোফাইল' : 'Profile'}
        </AppButton>
        <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => navigate('/notifications')}>
          {isBn ? 'বিজ্ঞপ্তি' : 'Notifications'}
        </AppButton>
        <AppButton actionType="primary" size="small" aria-current="page">
          {isBn ? 'প্রোফাইল সেটিংস' : 'Profile settings'}
        </AppButton>
      </nav>

      {feedback && (
        <AppAlert severity={feedback.error ? 'error' : 'success'} role={feedback.error ? 'alert' : 'status'}>
          {feedback.message}
        </AppAlert>
      )}

      <form onSubmit={handleSave} className="taxpay-card-flat p-5 sm:p-6 space-y-4" data-testid="account-settings-form">
        <AppTextField
          id="taxpay-profile-display-name"
          label={isBn ? 'প্রদর্শনের নাম' : 'Display name'}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />

        <AppSelectField
          id="taxpay-profile-language"
          label={isBn ? 'পছন্দের ভাষা' : 'Preferred language'}
          value={preferredLanguage}
          onChange={(e) => setPreferredLanguage(e.target.value === 'bn' ? 'bn' : 'en')}
          options={[
            { value: 'en', label: 'English' },
            { value: 'bn', label: 'বাংলা' },
          ]}
        />

        <AppCheckbox
          label={isBn ? 'অ্যাকাউন্টের ইন-অ্যাপ বিজ্ঞপ্তি চালু রাখুন' : 'Enable in-app account notifications'}
          checked={inAppNotifications}
          onChange={(e) => setInAppNotifications(e.target.checked)}
        />

        {!inAppNotifications && (
          <p className="text-sm text-citizen-muted">
            {isBn
              ? 'এই অ্যাকাউন্টে ইন-অ্যাপ বিজ্ঞপ্তি বন্ধ রয়েছে। আপনি প্রোফাইল সেটিংস থেকে এটি চালু করতে পারবেন।'
              : 'In-app notifications are turned off in this account. You can enable them under Profile settings.'}
          </p>
        )}

        <div className="pt-2">
          <AppButton type="submit" actionType="primary" data-testid="account-settings-save">
            {isBn ? 'পছন্দ সংরক্ষণ করুন' : 'Save preferences'}
          </AppButton>
        </div>
      </form>
    </AppPageContainer>
  );
};
