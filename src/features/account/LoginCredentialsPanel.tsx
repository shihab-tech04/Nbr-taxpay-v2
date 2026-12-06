import React from 'react';
import { useTranslation } from 'react-i18next';
import InputAdornment from '@mui/material/InputAdornment';
import { ArrowRight, HelpCircle, Lock } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppPasswordField } from '../../design-system/forms';
import { AppRadioGroup } from '../../design-system/selection';
import type { OtpDeliveryChannel, TinLookupResult } from './accountAdapter';
import { UserIdComboboxField } from './UserIdComboboxField';

interface LoginCredentialsPanelProps {
  formId?: string;
  hideSubmitButton?: boolean;
  identifier: string;
  password: string;
  showRecovery: boolean;
  lookupResult: TinLookupResult | null;
  channel: OtpDeliveryChannel;
  fieldError: string;
  isAuthenticated: boolean;
  onChangeIdentifier: (val: string) => void;
  onChangePassword: (val: string) => void;
  onToggleRecovery: () => void;
  onSelectChannel: (channel: OtpDeliveryChannel) => void;
  onFillDemo: (userId: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const LoginCredentialsPanel: React.FC<LoginCredentialsPanelProps> = ({
  formId, hideSubmitButton = false, identifier, password, showRecovery, lookupResult, channel, fieldError,
  isAuthenticated, onChangeIdentifier, onChangePassword, onToggleRecovery, onSelectChannel, onFillDemo, onSubmit,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <form id={formId} onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
      <UserIdComboboxField
        identifier={identifier}
        selectedUserId={lookupResult?.userId}
        fieldError={fieldError}
        onChangeIdentifier={onChangeIdentifier}
        onFillDemo={onFillDemo}
      />

      <AppPasswordField
        label={isBn ? 'পাসওয়ার্ড' : 'Password'}
        value={password}
        onChange={(e) => onChangePassword(e.target.value)}
        required
        surfaceVariant="auth"
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Lock size={18} className="text-citizen-muted" aria-hidden="true" />
              </InputAdornment>
            ),
          },
          htmlInput: { autoComplete: 'current-password' },
        }}
      />

      <div className="flex items-center justify-between text-sm">
        <span className="text-citizen-muted">{isBn ? 'আপনার তথ্য ভুলে গেছেন?' : 'Forgot your details?'}</span>
        <AppButton
          type="button" actionType="secondary" surface="ghost" size="small"
          startIcon={<HelpCircle size={14} />} aria-expanded={showRecovery} aria-controls="taxpayer-login-recovery"
          onClick={onToggleRecovery} sx={{ whiteSpace: 'nowrap', flexShrink: 0, color: 'var(--citizen-primary)', fontSize: '0.875rem', fontWeight: 400 }}
        >
          {isBn ? 'অ্যাকাউন্ট পুনরুদ্ধার' : 'Recover account'}
        </AppButton>
      </div>

      {showRecovery && (
        <div id="taxpayer-login-recovery" role="status" className="taxpayer-login-recovery-panel">
          {isBn
            ? 'আপনার ইউজার আইডি বা পাসওয়ার্ড পুনরুদ্ধার করতে নিবন্ধিত টিআইএন এবং যাচাইকৃত মোবাইল নম্বর বা ইমেইল ব্যবহার করুন, অথবা এনবিআর হেল্পলাইনে যোগাযোগ করুন।'
            : 'To recover your User ID or password, verify your registered TIN with your mobile number or email, or contact the NBR helpline.'}
        </div>
      )}

      {lookupResult && (
        <div data-testid="login-masked-contacts" className="p-3.5 rounded-xl bg-citizen-surface-subtle border border-citizen-border space-y-2 text-sm">
          <div className="font-normal text-citizen-text">{lookupResult.maskedNameHint}</div>
          <AppRadioGroup
            orientation="horizontal" name="otp-channel"
            label={isBn ? 'ওটিপি পাঠানোর মাধ্যম' : 'Select verification channel'}
            value={channel} onChange={(_, val) => onSelectChannel(val as OtpDeliveryChannel)}
            options={[
              { value: 'sms', label: `SMS (${lookupResult.maskedSms})` },
              { value: 'email', label: `Email (${lookupResult.maskedEmail})` },
            ]}
          />
        </div>
      )}

      {!hideSubmitButton && (
        <AppButton
          type="submit" actionType="primary" size="large" fullWidth previewRestricted disabled={isAuthenticated}
          endIcon={<ArrowRight size={18} />} sx={{ minHeight: 48, borderRadius: '9px', fontSize: '0.875rem', fontWeight: 400 }}
        >
          {isBn ? 'ওটিপি দিয়ে এগিয়ে যান' : 'Continue with OTP'}
        </AppButton>
      )}
    </form>
  );
};
