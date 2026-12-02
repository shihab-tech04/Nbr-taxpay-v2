import React from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCw, UserCheck } from 'lucide-react';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { AppButton } from '../../design-system/buttons';
import { AppNumberField } from '../../design-system/forms';
import type { OtpDeliveryChannel } from './accountAdapter';

interface LoginOtpStepProps {
  formId?: string;
  hideActionButtons?: boolean;
  channel: OtpDeliveryChannel;
  mask: string;
  otp: string;
  otpError: string;
  resendCount: number;
  cooldownSec: number;
  verifiedStatus: string;
  isSubmitting: boolean;
  onOtpChange: (value: string) => void;
  onResendOtp: () => void;
  onBackToCredentials: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const LoginOtpStep: React.FC<LoginOtpStepProps> = ({
  formId,
  hideActionButtons = false,
  channel,
  mask,
  otp,
  otpError,
  resendCount,
  cooldownSec,
  verifiedStatus,
  isSubmitting,
  onOtpChange,
  onResendOtp,
  onBackToCredentials,
  onSubmit,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <form id={formId} onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="p-3 bg-[#eef4fc] dark:bg-blue-950/40 border border-[#cfe0f8] dark:border-blue-900 rounded-lg text-sm text-[#1e4484] dark:text-blue-200 space-y-1">
        <div>
          {isBn
            ? <>ওটিপি মাধ্যম <strong className="uppercase">{channel}</strong> · <strong className="font-mono">{mask}</strong> (ডেমো: <span className="font-mono font-bold">111111</span> / <span className="font-mono font-bold">123456</span>)</>
            : <>OTP via <strong className="uppercase">{channel}</strong> to <strong className="font-mono">{mask}</strong> (Demo: <span className="font-mono font-bold">111111</span> / <span className="font-mono font-bold">123456</span>)</>}
        </div>
        {resendCount > 0 && (
          <div data-testid="otp-resent-status" className="font-semibold text-emerald-700 dark:text-emerald-300">
            {isBn ? `পুনরায় ওটিপি পাঠানো হয়েছে (#${resendCount})` : `OTP resent (#${resendCount})`}
          </div>
        )}
        {verifiedStatus && (
          <div data-testid="otp-verified-status" role="status" className="font-semibold text-[#1c3d70] dark:text-blue-100">
            {verifiedStatus}
          </div>
        )}
      </div>
      <AppNumberField
        label={t('otpLabel')}
        maxLength={6}
        value={otp}
        disabled={isSubmitting}
        onChange={(e) => onOtpChange(e.target.value)}
        placeholder={t('otpPlaceholder')}
        required
        error={Boolean(otpError)}
        helperText={otpError || t('otpHelperText')}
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
          disabled={cooldownSec > 0 || isSubmitting}
          startIcon={<RotateCw size={14} />}
          onClick={onResendOtp}
        >
          {cooldownSec > 0 ? `${cooldownSec}s` : (isBn ? 'পুনরায় পাঠান' : 'Resend OTP')}
        </AppButton>
        <AppButton type="button" actionType="secondary" surface="ghost" size="small" onClick={onBackToCredentials}>
          {hideActionButtons ? (isBn ? 'লগইনে ফিরুন' : 'Back to Login') : (isBn ? 'টিআইএন পরিবর্তন' : 'Change TIN')}
        </AppButton>
      </div>
      {!hideActionButtons && (
        <div className="flex gap-3">
          <AppButton type="button" actionType="secondary" onClick={onBackToCredentials} sx={{ width: '38%', borderRadius: '12px', py: 1.5, fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
            {isBn ? 'লগইনে ফিরুন' : 'Back to Login'}
          </AppButton>
          <AppButton
            type="submit"
            actionType="primary"
            previewRestricted
            disabled={isSubmitting || !isRestrictedOperationAllowed('sign_in')}
            endIcon={<UserCheck size={16} />}
            sx={{ width: '66.667%', borderRadius: '12px', py: 1.5 }}
          >
            {isSubmitting
              ? (isBn ? 'যাচাই হচ্ছে...' : 'Verifying...')
              : (isBn ? 'যাচাই ও সাইন ইন করুন' : 'Verify & Sign In')}
          </AppButton>
        </div>
      )}
    </form>
  );
};
