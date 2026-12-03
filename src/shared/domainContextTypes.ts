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
  UnsolicitedReportReason,
  UnverifiedCorrectionInquiry,
} from '../types/tax';
import type { SaveDraftOptions, SaveDraftResult } from './draftConflictLogic';
import type { ReceivedPaymentEntry } from './receivedPaymentsLogic';
import type { WalkInClaimResult } from './walkInClaim';

export interface DomainStateContextValue {
  activeScope: string;
  beneficiaryLists: BeneficiaryList[];
  createBeneficiaryList: (name: string) => BeneficiaryList | null;
  renameBeneficiaryList: (listId: string, name: string) => void;
  deleteBeneficiaryList: (listId: string, transferToListId?: string) => boolean;
  beneficiaries: Beneficiary[];
  addBeneficiary: (b: Omit<Beneficiary, 'id' | 'createdAt'>) => void;
  updateBeneficiary: (id: string, patch: Partial<Omit<Beneficiary, 'id' | 'createdAt'>>) => void;
  deleteBeneficiary: (id: string) => void;
  bulkMoveBeneficiaries: (ids: string[], targetListId?: string) => number;
  bulkDeleteBeneficiaries: (ids: string[]) => number;
  transactions: PaymentTransaction[];
  receivedPayments: ReceivedPaymentEntry[];
  addTransaction: (tx: Omit<PaymentTransaction, 'id' | 'createdAt' | 'transactionRef' | 'challanNumber' | 'bankRef'>) => PaymentTransaction;
  claimWalkInTransaction: (tx: PaymentTransaction, targetTin: string, targetName: string) => PaymentTransaction | null;
  claimWalkInTransactionDetailed: (txOrRef: PaymentTransaction | string, targetTin: string) => WalkInClaimResult;
  drafts: PaymentDraft[];
  saveDraft: (draft: Omit<PaymentDraft, 'id' | 'updatedAt'>, existingDraftId?: string, options?: SaveDraftOptions) => SaveDraftResult;
  deleteDraft: (id: string) => void;
  corrections: CorrectionRequest[];
  addCorrection: (c: Omit<CorrectionRequest, 'id' | 'createdAt' | 'status'>) => CorrectionRequest | null;
  unsolicitedReports: UnsolicitedPaymentReport[];
  reportUnsolicitedPayment: (input: {
    originalTransactionRef: string;
    reason: UnsolicitedReportReason;
    details: string;
  }) => UnsolicitedPaymentReport | null;
  unverifiedInquiries: UnverifiedCorrectionInquiry[];
  addUnverifiedInquiry: (inq: Omit<UnverifiedCorrectionInquiry, 'id' | 'ticketNumber' | 'createdAt' | 'status' | 'ownerScope'>) => UnverifiedCorrectionInquiry | null;
  supportTickets: SupportTicket[];
  addSupportTicket: (s: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => void;
  accountEvents: AccountMockEvent[];
  notifications: AppNotification[];
  unreadNotificationCount: number;
  notificationsError: boolean;
  retryLoadNotifications: () => void;
  markNotificationRead: (id: string) => void;
  toggleNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}
