import type {
  AccountMockEvent,
  AppNotification,
  Beneficiary,
  BeneficiaryList,
  CorrectionRequest,
  PaymentDraft,
  PaymentTransaction,
  SupportTicket,
  UnsolicitedPaymentReport,
  UnverifiedCorrectionInquiry,
} from '../types/tax';

export interface ScopedDomainData {
  beneficiaryLists: BeneficiaryList[];
  beneficiaries: Beneficiary[];
  transactions: PaymentTransaction[];
  drafts: PaymentDraft[];
  corrections: CorrectionRequest[];
  unverifiedInquiries: UnverifiedCorrectionInquiry[];
  supportTickets: SupportTicket[];
  notifications: AppNotification[];
  unsolicitedReports: UnsolicitedPaymentReport[];
  accountEvents?: AccountMockEvent[];
}
