import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { ArrowRight, LogOut, ShieldAlert, UserCheck } from 'lucide-react';
import { ContextualGuideLink } from '../../components/ContextualGuideLink';
import { resolveContextualReturnPath } from '../../components/shell/citizenShellMode';
import { AppButton } from '../../design-system/buttons';
import { AppDialog } from '../../design-system/modals';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { LoginCredentialsPanel } from './LoginCredentialsPanel';
import { LoginOtpStep } from './LoginOtpStep';
import { useLoginOtpFlow } from './useLoginOtpFlow';

const LOGIN_FORM_ID = 'citizen-login-form';

export const LoginView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const location = useLocation();
  const flow = useLoginOtpFlow();
  const closeReturnPath = resolveContextualReturnPath(location.state, '/');

  const activeError = flow.step === 'tin' ? flow.tinError : flow.otpError;
  const mask = flow.lookupResult
    ? (flow.channel === 'sms' ? flow.lookupResult.maskedSms : flow.lookupResult.maskedEmail)
    : '—';

  const footerAction = flow.step === 'tin' ? (
    <AppButton
      type="submit"
      form={LOGIN_FORM_ID}
      actionType="primary"
      size="large"
      fullWidth
      previewRestricted
      disabled={flow.isAuthenticated}
      endIcon={<ArrowRight size={18} aria-hidden="true" />}
      sx={{ minHeight: 48, borderRadius: '9px', fontSize: '0.875rem', fontWeight: 400, width: '100%' }}
    >
      {isBn ? 'ওটিপি দিয়ে এগিয়ে যান' : 'Continue with OTP'}
    </AppButton>
  ) : (
    <AppButton
      type="submit"
      form={LOGIN_FORM_ID}
      actionType="primary"
      size="large"
      fullWidth
      previewRestricted
      disabled={flow.isSubmitting || !isRestrictedOperationAllowed('sign_in')}
      endIcon={<UserCheck size={18} aria-hidden="true" />}
      sx={{ minHeight: 48, borderRadius: '9px', fontSize: '0.875rem', fontWeight: 400, width: '100%' }}
    >
      {flow.isSubmitting
        ? (isBn ? 'যাচাই হচ্ছে...' : 'Verifying...')
        : (isBn ? 'কোড যাচাই করুন' : 'Verify code')}
    </AppButton>
  );

  return (
    <AppDialog
      open
      disablePortal
      id="citizen-login-modal"
      headerVariant="v1"
      responsiveBottomSheet
      previewLockBody={PUBLIC_PREVIEW}
      dividers
      maxWidth={false}
      modalSize="login"
      title={isBn ? 'আপনার সহজকর অ্যাকাউন্টে লগইন করুন' : 'Login to your sohojkor account'}
      onBack={flow.step === 'otp' ? flow.handleBackToCredentials : () => flow.navigate(closeReturnPath)}
      backLabel={flow.step === 'otp' ? (isBn ? 'তথ্য পরিবর্তনে ফিরুন' : 'Return to credentials') : closeReturnPath === '/' ? (isBn ? 'মূল পাতায় ফিরুন' : 'Back to Home') : (isBn ? 'আগের পেজে ফিরুন' : 'Back')}
      onClose={() => flow.navigate(closeReturnPath)}
      closeLabel={isBn ? 'বন্ধ করুন' : 'Close login'}
      contentClassName="p-4 sm:px-[22px] sm:py-5"
      actions={footerAction}
    >
      <div className="space-y-4">
        <p className="text-sm text-citizen-muted">
          {isBn
            ? '৩০টি অনুমোদিত অ্যাকাউন্ট, পাসওয়ার্ড ও ওটিপি দিয়ে লগইন করুন'
            : 'Login using any of 30 approved accounts, password & OTP'}
        </p>
        {flow.isAuthenticated && (
          <div role="status" className="p-3 bg-citizen-status-warning-bg border border-citizen-border rounded-lg text-sm text-citizen-status-warning flex items-center justify-between gap-3">
            <span>{isBn ? `${flow.user.name} হিসেবে লগইন করা আছে।` : `Logged in as ${flow.user.name}.`}</span>
            <AppButton type="button" actionType="secondary" size="small" startIcon={<LogOut size={16} />} onClick={flow.handleSignOut}>{t('signOut')}</AppButton>
          </div>
        )}

        {activeError && (
          <div role="alert" className="p-3 bg-citizen-status-error-bg border border-citizen-border rounded-lg text-sm text-citizen-status-error">{activeError}</div>
        )}

        {flow.step === 'tin' ? (
          <LoginCredentialsPanel
            formId={LOGIN_FORM_ID}
            hideSubmitButton
            identifier={flow.identifier}
            password={flow.password}
            showRecovery={flow.showRecovery}
            lookupResult={flow.lookupResult}
            channel={flow.channel}
            fieldError={flow.tinError}
            isAuthenticated={flow.isAuthenticated}
            onChangeIdentifier={flow.handleIdentifierChange}
            onChangePassword={flow.handlePasswordChange}
            onToggleRecovery={() => flow.setShowRecovery((p) => !p)}
            onSelectChannel={flow.handleChannelSelect}
            onFillDemo={flow.handleFillDemo}
            onSubmit={flow.handleCredentialsSubmit}
          />
        ) : (
          <LoginOtpStep
            formId={LOGIN_FORM_ID}
            hideActionButtons
            channel={flow.channel}
            mask={mask}
            otp={flow.otp}
            otpError={flow.otpError}
            resendCount={flow.resendCount}
            cooldownSec={flow.cooldownSec}
            verifiedStatus={flow.verifiedStatus}
            isSubmitting={flow.isSubmitting}
            onOtpChange={flow.handleOtpChange}
            onResendOtp={flow.handleResendOtp}
            onBackToCredentials={flow.handleBackToCredentials}
            onSubmit={flow.handleOtpSubmit}
          />
        )}

        <div className="pt-3 border-t border-citizen-border space-y-2 text-center text-sm text-citizen-muted">
          <div className="flex items-center justify-center gap-1.5 text-sm text-citizen-muted">
            <ShieldAlert size={14} className="text-citizen-status-warning shrink-0" />
            <span>{isBn ? 'ফ্রন্টএন্ড প্রিভিউ সিমুলেশন।' : 'Frontend preview simulation.'}</span>
          </div>
          <AppButton actionType="secondary" surface="outlined" size="small" fullWidth onClick={() => flow.navigate(flow.walkInTarget)}>
            {isBn ? 'ওয়াক-ইন হিসেবে পেমেন্ট করুন' : 'Continue as Walk-In Taxpayer'}
          </AppButton>
          <div className="flex justify-center pt-1">
            <ContextualGuideLink guide="guest-signed-in" labelEn="Guest & Login Guide" labelBn="অতিথি ও লগইন নির্দেশিকা" />
          </div>
        </div>
      </div>
    </AppDialog>
  );
};
