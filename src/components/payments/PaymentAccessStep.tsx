import React from 'react';
import { useTranslation } from 'react-i18next';
import { LogIn, UserCheck } from 'lucide-react';
import { PaymentChoiceCard } from './PaymentChoiceCard';
import { getPaymentAccessCopy, type PaymentServiceKind } from './paymentEntryLogic';

interface PaymentAccessStepProps {
  service: PaymentServiceKind;
  onLoginToPay: () => void;
  onContinueWalkIn: () => void;
}

export const PaymentAccessStep: React.FC<PaymentAccessStepProps> = ({
  service,
  onLoginToPay,
  onContinueWalkIn,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const copy = getPaymentAccessCopy(service, isBn);
  const primaryTone = service === 'gift_tax' ? 'gift' : 'primary';

  return (
    <div data-testid="payment-access-step" data-service={service} className="space-y-4">
      <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
        {copy.heading}
      </h3>
      <div className="grid grid-cols-1 gap-3" role="group" aria-label={copy.groupAriaLabel}>
        <PaymentChoiceCard
          testId="payment-access-login-btn"
          tone={primaryTone}
          icon={<LogIn size={22} strokeWidth={1.9} aria-hidden="true" />}
          title={copy.loginTitle}
          description={copy.loginDescription}
          onClick={onLoginToPay}
        />
        <PaymentChoiceCard
          testId="payment-access-walkin-btn"
          tone="neutral"
          icon={<UserCheck size={22} strokeWidth={1.9} aria-hidden="true" />}
          title={copy.walkInTitle}
          description={copy.walkInDescription}
          onClick={onContinueWalkIn}
        />
      </div>
    </div>
  );
};
