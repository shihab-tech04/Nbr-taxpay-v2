export type UnsolicitedReportReason =
  | 'unauthorized_tin_use'
  | 'unknown_payer'
  | 'wrong_allocation_amount'
  | 'unrecognized_purpose';

export type UnsolicitedReportStatus = 'Reported' | 'Under Review' | 'Resolved';

export interface UnsolicitedPaymentReport {
  id: string;
  ticketNumber: string;
  recipientScope: string;
  recipientTin: string;
  originalTransactionRef: string;
  challanNumber: string;
  payerTin: string;
  payerName: string;
  allocatedAmount: number;
  reason: UnsolicitedReportReason;
  details: string;
  status: UnsolicitedReportStatus;
  createdAt: string;
}
