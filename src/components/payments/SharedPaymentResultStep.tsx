import React from 'react';
import type { PaymentTransaction } from '../../types/tax';
import { SharedPaymentResultV1 } from './SharedPaymentResultV1';

export interface SharedPaymentResultStepProps {
  transaction: PaymentTransaction;
  isAuthenticated: boolean;
  uiVariant?: 'legacy' | 'v1';
  onViewReceipt: () => void;
  onSignInToClaim: () => void;
  onContinueWalkIn: () => void;
  onReturnDashboard: () => void;
}

export const SharedPaymentResultStep: React.FC<SharedPaymentResultStepProps> = (props) => (
  <SharedPaymentResultV1
    transaction={props.transaction}
    isAuthenticated={props.isAuthenticated}
    onViewReceipt={props.onViewReceipt}
    onSignInToClaim={props.onSignInToClaim}
    onContinueWalkIn={props.onContinueWalkIn}
    onReturnDashboard={props.onReturnDashboard}
  />
);
