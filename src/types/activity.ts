import type { PaymentTransaction } from './paymentTransaction';

export type AccountMockEventType =
  | 'jurisdiction_update'
  | 'correction_decision'
  | 'report_update'
  | 'account_notice';

export interface AccountMockEvent {
  id: string;
  ownerScope: string;
  sourceRef: string;
  eventType: AccountMockEventType;
  titleEn: string;
  titleBn: string;
  summaryEn: string;
  summaryBn: string;
  status: 'Verified' | 'Updated' | 'Resolved';
  createdAt: string;
  targetRoute: string;
}

export type UnifiedActivityKind =
  | 'self_paid'
  | 'other_paid'
  | 'received'
  | 'correction'
  | 'unsolicited'
  | 'account_event'
  | 'inquiry';

export interface UnifiedActivityItem {
  id: string;
  kind: UnifiedActivityKind;
  originalRef: string;
  secondaryRef?: string;
  payerName: string;
  payerTin: string;
  recipientName: string;
  recipientTin: string;
  headSummaryEn: string;
  headSummaryBn: string;
  assessmentYear: string;
  allocatedAmount: number | null;
  status: string;
  createdAt: string;
  targetRoute?: string;
  sourceTransaction?: PaymentTransaction;
  recipientMode?: boolean;
}
