import React from 'react';
import {
  canonicalPaymentStatusLabel,
  isPendingCanonicalStatus,
  type CanonicalPaymentStatus,
} from '../../shared/paymentStatusLifecycle';
import type { Language } from '../../types/tax';

export interface PaymentStatusBadgeProps {
  status: CanonicalPaymentStatus | string;
  language: Language;
  testId?: string;
  className?: string;
}

function getStatusBadgeToneClass(status: CanonicalPaymentStatus | string): string {
  const upper = String(status || 'RECORDED').toUpperCase();
  if (upper.includes('REJECT')) {
    return 'bg-citizen-status-danger-bg text-citizen-status-danger border-citizen-status-danger/25';
  }
  if (isPendingCanonicalStatus(upper) || upper === 'PENDING') {
    return 'bg-citizen-status-warning-bg text-citizen-status-warning border-citizen-status-warning/25';
  }
  return 'bg-citizen-status-success-bg text-citizen-status-success border-citizen-status-success/25';
}

export const PaymentStatusBadge: React.FC<PaymentStatusBadgeProps> = ({
  status,
  language,
  testId,
  className = '',
}) => (
  <span
    data-testid={testId}
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-sm font-medium whitespace-nowrap ${getStatusBadgeToneClass(status)} ${className}`.trim()}
  >
    {canonicalPaymentStatusLabel(status, language)}
  </span>
);
