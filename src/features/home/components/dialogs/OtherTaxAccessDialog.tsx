import React, { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { PaymentAccessFooter, PaymentAccessStep } from '../../../../components/payments/PaymentAccessStep';
import { getPaymentAccessCopy, usePaymentLoginFlow } from '../../../../components/payments/paymentEntryLogic';
import { registerPaymentModalActivity } from '../../../../shared/paymentModalActivity';
import type { HomeCopy } from '../../model/home.types';
import { HomeDialogShell } from './HomeDialogShell';

export function OtherTaxAccessDialog({
  open,
  onClose,
  onContinueWalkIn,
  onAuthenticated,
  c,
  disablePortal = false,
}: {
  open: boolean;
  onClose: () => void;
  onContinueWalkIn: () => void;
  onAuthenticated: () => void;
  c: HomeCopy;
  disablePortal?: boolean;
}) {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const copy = getPaymentAccessCopy('other_tax', isBn);
  const formId = 'other-tax-access-login-form';
  const loginFlow = usePaymentLoginFlow({ onAuthSuccess: onAuthenticated });
  useLayoutEffect(() => (open ? registerPaymentModalActivity() : undefined), [open]);

  return (
    <HomeDialogShell
      open={open}
      onClose={() => {
        loginFlow.handleBackToCredentials();
        onClose();
      }}
      onBack={loginFlow.step === 'otp' ? loginFlow.handleBackToCredentials : undefined}
      backLabel={copy.backToCredentialsLabel}
      titleId="home2-other-tax-access-dialog-title"
      title={copy.modalTitle}
      subtitle={copy.modalSubtitle}
      closeLabel={c.dialogs.close}
      disablePortal={disablePortal}
      actions={
        <PaymentAccessFooter
          service="other_tax"
          formId={formId}
          step={loginFlow.step}
          isSubmitting={loginFlow.isSubmitting}
          isAuthenticated={loginFlow.isAuthenticated}
          onContinueWalkIn={() => {
            loginFlow.handleBackToCredentials();
            onContinueWalkIn();
          }}
        />
      }
    >
      <PaymentAccessStep service="other_tax" formId={formId} loginFlow={loginFlow} />
    </HomeDialogShell>
  );
}
