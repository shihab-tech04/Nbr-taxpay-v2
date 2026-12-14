import React from 'react';
import {
  buildPaymentStatusHistory,
  matchLinkedCasesForTransaction,
  type LifecycleCaseLike,
} from '../shared/paymentStatusLifecycle';
import { useOptionalDomainState } from '../shared/DomainStateContext';
import type { Language, PaymentTransaction } from '../types/tax';
import { StatusHistoryTimeline } from './payments/StatusHistoryTimeline';

interface ReceiptLifecycleSectionProps {
  transaction: PaymentTransaction;
  language: Language;
}

export const ReceiptLifecycleSection: React.FC<ReceiptLifecycleSectionProps> = ({
  transaction,
  language,
}) => {
  const domainState = useOptionalDomainState();
  const cases: LifecycleCaseLike[] = domainState
    ? [
        ...matchLinkedCasesForTransaction(domainState.corrections, {
          paymentId: transaction.id,
          reference: transaction.transactionRef,
        }),
        ...matchLinkedCasesForTransaction(
          domainState.unsolicitedReports.map((r) => ({ ...r, caseKind: 'UNSOLICITED_PAYMENT_REPORT' })),
          { paymentId: transaction.id, reference: transaction.transactionRef }
        ),
      ]
    : [];

  if (!cases.length) return null;

  const entries = buildPaymentStatusHistory(
    {
      paymentRecordedAt: transaction.createdAt,
      paymentReference: transaction.transactionRef,
      cases,
    },
    language
  );

  return <StatusHistoryTimeline entries={entries} language={language} testId="receipt-status-timeline" />;
};
