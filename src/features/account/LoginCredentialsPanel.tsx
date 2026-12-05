import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import InputAdornment from '@mui/material/InputAdornment';
import Popper from '@mui/material/Popper';
import { ArrowRight, HelpCircle, Lock, UserRound } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppPasswordField, AppTextField, matchAutocompleteOptions } from '../../design-system/forms';
import { AppRadioGroup } from '../../design-system/selection';
import { FORM_TOKENS, MODAL_TOKENS } from '../../design-system/theme';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { getAllApprovedAccounts } from '../../shared/taxpayerAccountsDirectory';
import type { OtpDeliveryChannel, TinLookupResult } from './accountAdapter';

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
  const accountOptions = useMemo(() => getAllApprovedAccounts(isBn), [isBn]);
  const filteredAccounts = useMemo(() => matchAutocompleteOptions(accountOptions, identifier), [accountOptions, identifier]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const canOpenSuggestions = suggestionsOpen && filteredAccounts.length > 0 && isRestrictedOperationAllowed('sign_in');
  const selectAccount = (value: string) => { onFillDemo(value); setSuggestionsOpen(false); };

  return (
    <form id={formId} onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
      <div ref={anchorRef} className="relative">
        <AppTextField
          id="demo-account-autocomplete"
          label={isBn ? 'ইউজার আইডি' : 'User ID'}
          value={identifier}
          onChange={(e) => { onChangeIdentifier(e.target.value); setSuggestionsOpen(true); }}
          onFocus={() => setSuggestionsOpen(true)}
          onBlur={() => window.setTimeout(() => setSuggestionsOpen(false), 150)}
          onKeyDown={(e) => { if (e.key === 'Escape') setSuggestionsOpen(false); }}
          placeholder={isBn ? 'আপনার ইউজার আইডি লিখুন' : 'Enter your User ID'}
          required
          error={Boolean(fieldError)}
          helperText={
            isBn
              ? 'অনুমোদিত ১২-অঙ্কের টিআইএন অথবা যেকোনো অনুমোদিত ডেমো ইউজার আইডি (user1 - user30) লিখুন।'
              : 'Enter an approved 12-digit TIN or any authorized demo User ID (user1 - user30).'
          }
          sx={V1_LOGIN_INPUT_SX}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <UserRound size={18} className="text-[#4a6282]" aria-hidden="true" />
                </InputAdornment>
              ),
            },
            htmlInput: {
              autoComplete: 'username',
              role: 'combobox',
              'aria-autocomplete': 'list',
              'aria-expanded': canOpenSuggestions,
            },
          }}
        />
        <Popper
          open={canOpenSuggestions}
          anchorEl={anchorRef.current}
          placement="bottom-start"
          style={{
            zIndex: MODAL_TOKENS.zIndex.modalPopup,
            width: anchorRef.current?.clientWidth || 320,
            maxWidth: 'calc(100vw - 16px)',
          }}
        >
          <ul
            role="listbox"
            aria-label={isBn ? 'অনুমোদিত অ্যাকাউন্ট তালিকা' : 'Authorized accounts'}
            className="mt-1 max-h-64 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 shadow-lg"
          >
            {filteredAccounts.map((opt) => (
              <li
                key={opt.value}
                role="option"
                aria-selected={lookupResult?.userId === opt.value}
                data-option-value={opt.value}
                onMouseDown={(e) => { e.preventDefault(); selectAccount(opt.value); }}
                onClick={() => selectAccount(opt.value)}
                className="cursor-pointer px-3.5 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <span className="block font-medium text-slate-900 dark:text-slate-100">{opt.label}</span>
                {opt.secondary && <span className="block text-sm text-slate-600 dark:text-slate-400">{opt.secondary}</span>}
              </li>
            ))}
          </ul>
        </Popper>
      </div>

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
