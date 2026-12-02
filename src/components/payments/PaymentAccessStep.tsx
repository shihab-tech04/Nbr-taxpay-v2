import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { LoginCredentialsPanel } from '../../features/account/LoginCredentialsPanel';
import { LoginOtpStep } from '../../features/account/LoginOtpStep';
import { useLoginOtpFlow } from '../../features/account/useLoginOtpFlow';
import { getPaymentAccessCopy, type PaymentAccessKind } from './paymentEntryLogic';

export type PaymentLoginFlowState = ReturnType<typeof useLoginOtpFlow>;

interface PaymentAccessStepProps {
  service: PaymentAccessKind;
  formId: string;
  loginFlow: PaymentLoginFlowState;
}

export const PaymentAccessStep: React.FC<PaymentAccessStepProps> = ({
  service,
  formId,
  loginFlow,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const copy = getPaymentAccessCopy(service, isBn);
  const activeError = loginFlow.step === 'tin' ? loginFlow.tinError : loginFlow.otpError;
  const mask = loginFlow.lookupResult
    ? (loginFlow.channel === 'sms' ? loginFlow.lookupResult.maskedSms : loginFlow.lookupResult.maskedEmail)
    : '—';

  return (
    <div data-testid="payment-access-step" data-service={service} className="space-y-4">
      <p className="text-sm text-[#4a5c73] dark:text-slate-300 m-0">
        {copy.introCopy}
      </p>

      {activeError && (
        <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-lg text-sm text-rose-700 dark:text-rose-300">
          {activeError}
        </div>
      )}

      {loginFlow.step === 'tin' ? (
        <LoginCredentialsPanel
          formId={formId}
          hideSubmitButton
          identifier={loginFlow.identifier}
          password={loginFlow.password}
          showRecovery={loginFlow.showRecovery}
          lookupResult={loginFlow.lookupResult}
          channel={loginFlow.channel}
          fieldError={loginFlow.tinError}
          isAuthenticated={loginFlow.isAuthenticated}
          onChangeIdentifier={loginFlow.handleIdentifierChange}
          onChangePassword={loginFlow.handlePasswordChange}
          onToggleRecovery={() => loginFlow.setShowRecovery((prev) => !prev)}
          onSelectChannel={loginFlow.handleChannelSelect}
          onFillDemo={loginFlow.handleFillDemo}
          onSubmit={loginFlow.handleCredentialsSubmit}
        />
      ) : (
        <LoginOtpStep
          formId={formId}
          hideActionButtons
          channel={loginFlow.channel}
          mask={mask}
          otp={loginFlow.otp}
          otpError={loginFlow.otpError}
          resendCount={loginFlow.resendCount}
          cooldownSec={loginFlow.cooldownSec}
          verifiedStatus={loginFlow.verifiedStatus}
          isSubmitting={loginFlow.isSubmitting}
          onOtpChange={loginFlow.handleOtpChange}
          onResendOtp={loginFlow.handleResendOtp}
          onBackToCredentials={loginFlow.handleBackToCredentials}
          onSubmit={loginFlow.handleOtpSubmit}
        />
      )}
    </div>
  );
};

interface PaymentAccessFooterProps {
  service: PaymentAccessKind;
  formId: string;
  step: 'tin' | 'otp';
  isSubmitting: boolean;
  isAuthenticated: boolean;
  onContinueWalkIn: () => void;
}

export const PaymentAccessFooter: React.FC<PaymentAccessFooterProps> = ({
  service,
  formId,
  step,
  isSubmitting,
  isAuthenticated,
  onContinueWalkIn,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const copy = getPaymentAccessCopy(service, isBn);
  const submitLabel = step === 'otp'
    ? (isSubmitting ? copy.verifyingLabel : copy.otpSubmitLabel)
    : copy.loginSubmitLabel;

  return (
    <div className="w-full flex flex-col gap-3" data-testid="payment-access-footer">
      <AppButton
        type="submit"
        form={formId}
        actionType="primary"
        size="large"
        fullWidth
        previewRestricted
        disabled={isSubmitting || isAuthenticated}
        data-testid="payment-access-login-btn"
        endIcon={<ArrowRight size={18} aria-hidden="true" />}
        sx={{ minHeight: 48, borderRadius: '9px' }}
      >
        {submitLabel}
      </AppButton>

      <div
        className="flex items-center gap-4 w-full text-sm font-medium text-[#5c6d84] dark:text-slate-400"
        aria-hidden="true"
      >
        <span className="h-px flex-1 bg-[#e1e6ee] dark:bg-slate-700" />
        <span>{copy.orLabel}</span>
        <span className="h-px flex-1 bg-[#e1e6ee] dark:bg-slate-700" />
      </div>

      <AppButton
        type="button"
        actionType="secondary"
        surface="outlined"
        size="large"
        fullWidth
        disabled={isSubmitting}
        data-testid="payment-access-walkin-btn"
        onClick={onContinueWalkIn}
        endIcon={<ArrowRight size={18} aria-hidden="true" />}
        sx={{ minHeight: 48, borderRadius: '9px', borderColor: '#c7d8ee' }}
      >
        {copy.walkInLabel}
      </AppButton>
    </div>
  );
};
