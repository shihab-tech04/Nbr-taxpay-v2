import React from 'react';
import { useTranslation } from 'react-i18next';
import InputAdornment from '@mui/material/InputAdornment';
import { ArrowRight, HelpCircle, Lock } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppPasswordField } from '../../design-system/forms';
import { AppRadioGroup } from '../../design-system/selection';
import { FORM_TOKENS } from '../../design-system/theme';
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

const V1_LOGIN_INPUT_SX = {
  '& .MuiOutlinedInput-root': {
    minHeight: FORM_TOKENS.heightMedium,
    borderRadius: `${FORM_TOKENS.loginBorderRadius}px`,
    fontSize: '0.9375rem',
  },
  '& .MuiInputLabel-root': { fontSize: '0.875rem', fontWeight: 400 },
  '& .MuiFormHelperText-root': { fontSize: '0.875rem' },
} as const;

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
        inputSx={V1_LOGIN_INPUT_SX}
        onChangeIdentifier={onChangeIdentifier}
        onFillDemo={onFillDemo}
      />

      <AppPasswordField
        label={isBn ? 'পাসওয়ার্ড' : 'Password'}
        value={password}
        onChange={(e) => onChangePassword(e.target.value)}
        placeholder={isBn ? 'আপনার পাসওয়ার্ড লিখুন' : 'Enter your password'}
        required
        sx={V1_LOGIN_INPUT_SX}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Lock size={18} className="text-[#4a6282]" aria-hidden="true" />
              </InputAdornment>
            ),
          },
          htmlInput: { autoComplete: 'current-password' },
        }}
      />

      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-500">{isBn ? 'আপনার তথ্য ভুলে গেছেন?' : 'Forgot your details?'}</span>
        <AppButton
          type="button" actionType="secondary" surface="ghost" size="small"
          startIcon={<HelpCircle size={14} />} aria-expanded={showRecovery} aria-controls="taxpayer-login-recovery"
          onClick={onToggleRecovery} sx={{ whiteSpace: 'nowrap', flexShrink: 0, color: '#2b5cab', fontSize: '0.875rem', fontWeight: 600 }}
        >
          {isBn ? 'অ্যাকাউন্ট পুনরুদ্ধার' : 'Recover account'}
        </AppButton>
      </div>

      {showRecovery && (
        <div id="taxpayer-login-recovery" role="status" className="taxpayer-login-recovery-panel">
          {isBn
            ? 'সকল ৩০টি অনুমোদিত ডেমো অ্যাকাউন্টের পাসওয়ার্ড তাদের ইউজার আইডির সমান (যেমন: user1 / user1)।'
            : 'For all 30 authorized demo accounts, the password matches the User ID (e.g., user1 / user1).'}
        </div>
      )}

      {lookupResult && (
        <div data-testid="login-masked-contacts" className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2 text-sm">
          <div className="font-semibold text-slate-700 dark:text-slate-200">{lookupResult.maskedNameHint}</div>
          <AppRadioGroup
            orientation="horizontal" name="otp-channel"
            label={isBn ? 'ওটিপি পাঠানোর মাধ্যম' : 'Select masked contact'}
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
          endIcon={<ArrowRight size={18} />} sx={{ minHeight: 48, borderRadius: '9px', fontSize: '0.875rem', fontWeight: 700 }}
        >
          {isBn ? 'ওটিপি দিয়ে এগিয়ে যান' : 'Continue with OTP'}
        </AppButton>
      )}
    </form>
  );
};
