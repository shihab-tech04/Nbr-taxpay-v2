import React from 'react';
import { useTranslation } from 'react-i18next';
import { LogOut, RotateCw, ShieldAlert, UserCheck } from 'lucide-react';
import { ContextualGuideLink } from '../../components/ContextualGuideLink';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { AppButton } from '../../design-system/buttons';
import { AppNumberField } from '../../design-system/forms';
import { AppDialog } from '../../design-system/modals';
import { LoginCredentialsPanel } from './LoginCredentialsPanel';
import { useLoginOtpFlow } from './useLoginOtpFlow';

export const LoginView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const flow = useLoginOtpFlow();

  const activeError = flow.step === 'tin' ? flow.tinError : flow.otpError;
  const mask = flow.lookupResult
    ? (flow.channel === 'sms' ? flow.lookupResult.maskedSms : flow.lookupResult.maskedEmail)
    : '—';

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#f4f7fb] dark:bg-slate-950 flex items-center justify-center px-4 py-8">
      <AppDialog
        open
        disablePortal
        id="citizen-login-modal"
        headerVariant="v1"
        responsiveBottomSheet
        dividers
        maxWidth="sm"
        title={isBn ? 'আপনার সহজকর অ্যাকাউন্টে সাইন ইন করুন' : 'Login to your sohojkor account'}
        onBack={flow.step === 'otp' ? flow.handleBackToCredentials : () => flow.navigate('/')}
        backLabel={flow.step === 'otp' ? (isBn ? 'তথ্য পরিবর্তনে ফিরুন' : 'Return to credentials') : (isBn ? 'হোম পেজে ফিরুন' : 'Back to Home')}
        onClose={() => flow.navigate('/')}
        closeLabel={isBn ? 'বন্ধ করুন' : 'Close login'}
        contentClassName="p-5 sm:p-6"
      >
        <div className="space-y-5">
          <p className="text-sm text-slate-600 dark:text-slate-400 m-0">
            {isBn
              ? '৩০টি অনুমোদিত অ্যাকাউন্ট, পাসওয়ার্ড ও ওটিপি দিয়ে সাইন ইন করুন'
              : 'Sign in using any of 30 approved accounts, password & OTP'}
          </p>
          {flow.isAuthenticated && (
            <div role="status" className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 rounded-lg text-sm text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
              <span>{isBn ? `${flow.user.name} হিসেবে সাইন ইন করা আছে।` : `Signed in as ${flow.user.name}.`}</span>
              <AppButton type="button" actionType="secondary" size="small" startIcon={<LogOut size={14} />} onClick={flow.handleSignOut}>{t('signOut')}</AppButton>
            </div>
          )}

          {activeError && (
            <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 rounded-lg text-sm text-rose-700 dark:text-rose-300">{activeError}</div>
          )}

          {flow.step === 'tin' ? (
            <LoginCredentialsPanel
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
            <form onSubmit={flow.handleOtpSubmit} noValidate className="space-y-4">
              <div className="p-3 bg-[#eef4fc] dark:bg-blue-950/40 border border-[#cfe0f8] dark:border-blue-900 rounded-lg text-sm text-[#1e4484] dark:text-blue-200 space-y-1">
                <div>
                  {isBn
                    ? <>ওটিপি মাধ্যম <strong className="uppercase">{flow.channel}</strong> · <strong className="font-mono">{mask}</strong> (ডেমো: <span className="font-mono font-bold">111111</span> / <span className="font-mono font-bold">123456</span>)</>
                    : <>OTP via <strong className="uppercase">{flow.channel}</strong> to <strong className="font-mono">{mask}</strong> (Demo: <span className="font-mono font-bold">111111</span> / <span className="font-mono font-bold">123456</span>)</>}
                </div>
                {flow.resendCount > 0 && (
                  <div data-testid="otp-resent-status" className="font-semibold text-emerald-700 dark:text-emerald-300">
                    {isBn ? `পুনরায় ওটিপি পাঠানো হয়েছে (#${flow.resendCount})` : `OTP resent (#${flow.resendCount})`}
                  </div>
                )}
                {flow.verifiedStatus && (
                  <div data-testid="otp-verified-status" role="status" className="font-semibold text-[#1c3d70] dark:text-blue-100">
                    {flow.verifiedStatus}
                  </div>
                )}
              </div>
              <AppNumberField
                label={t('otpLabel')}
                maxLength={6}
                value={flow.otp}
                disabled={flow.isSubmitting}
                onChange={(e) => flow.handleOtpChange(e.target.value)}
                placeholder={t('otpPlaceholder')}
                required
                error={Boolean(flow.otpError)}
                helperText={flow.otpError || t('otpHelperText')}
                sx={{ '& .MuiFormHelperText-root': { fontSize: '0.875rem' } }}
                slotProps={{ htmlInput: { autoComplete: 'one-time-code', className: 'text-center font-mono tracking-widest text-lg' } }}
              />
              <div className="flex items-center justify-between text-sm">
                <AppButton
                  type="button"
                  actionType="secondary"
                  surface="ghost"
                  size="small"
                  previewRestricted
                  disabled={flow.cooldownSec > 0 || flow.isSubmitting}
                  startIcon={<RotateCw size={14} />}
                  onClick={flow.handleResendOtp}
                >
                  {flow.cooldownSec > 0 ? `${flow.cooldownSec}s` : (isBn ? 'পুনরায় পাঠান' : 'Resend OTP')}
                </AppButton>
                <AppButton type="button" actionType="secondary" surface="ghost" size="small" onClick={flow.handleBackToCredentials}>
                  {isBn ? 'টিআইএন পরিবর্তন' : 'Change TIN'}
                </AppButton>
              </div>
              <div className="flex gap-3">
                <AppButton type="button" actionType="secondary" onClick={flow.handleBackToCredentials} sx={{ width: '38%', borderRadius: '12px', py: 1.5, fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
                  {isBn ? 'সাইন ইন-এ ফিরুন' : 'Back to Login'}
                </AppButton>
                <AppButton
                  type="submit"
                  actionType="primary"
                  previewRestricted
                  disabled={flow.isSubmitting || !isRestrictedOperationAllowed('sign_in')}
                  endIcon={<UserCheck size={16} />}
                  sx={{ width: '66.667%', borderRadius: '12px', py: 1.5 }}
                >
                  {flow.isSubmitting
                    ? (isBn ? 'যাচাই হচ্ছে...' : 'Verifying...')
                    : (isBn ? 'যাচাই ও সাইন ইন করুন' : 'Verify & Sign In')}
                </AppButton>
              </div>
            </form>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-center text-sm text-slate-500">
            <div className="flex items-center justify-center gap-1.5 text-sm text-slate-500">
              <ShieldAlert size={14} className="text-amber-600 shrink-0" />
              <span>{isBn ? 'ফ্রন্টএন্ড প্রিভিউ সিমুলেশন।' : 'Frontend preview simulation.'}</span>
            </div>
            <AppButton actionType="secondary" surface="outlined" size="small" fullWidth onClick={() => flow.navigate('/all-taxes')}>
              {isBn ? 'ওয়াক-ইন হিসেবে পেমেন্ট করুন' : 'Continue as Walk-In Taxpayer'}
            </AppButton>
            <div className="flex justify-center pt-1">
              <ContextualGuideLink guide="guest-signed-in" labelEn="Guest & Sign-In Guide" labelBn="অতিথি ও সাইন-ইন নির্দেশিকা" />
            </div>
          </div>
        </div>
      </AppDialog>
    </div>
  );
};
