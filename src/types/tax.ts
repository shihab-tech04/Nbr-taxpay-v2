import type { AccountMockEvent, AccountMockEventType, UnifiedActivityItem, UnifiedActivityKind } from './activity';
import type { BeneficiaryRelationship, GiftDetails, GiftDraftSnapshot, GiftPartyRecord, YmdDateString, YmdDay, YmdMonth } from './giftTax';
import type { PaymentLineItem, PaymentTransaction, TaxHeadCategory, TravelDetails, TravelPassengerRecord } from './paymentTransaction';
import type { UnsolicitedPaymentReport, UnsolicitedReportReason, UnsolicitedReportStatus } from './unsolicitedReport';
export type {
  AccountMockEvent, AccountMockEventType, BeneficiaryRelationship, GiftDetails, GiftDraftSnapshot,
  GiftPartyRecord, PaymentLineItem, PaymentTransaction, TaxHeadCategory, TravelDetails, TravelPassengerRecord,
  UnifiedActivityItem, UnifiedActivityKind, UnsolicitedPaymentReport, UnsolicitedReportReason, UnsolicitedReportStatus,
  YmdDateString, YmdDay, YmdMonth,
};

export type Language = 'en' | 'bn';

export type TaxpayerType = 'Individual' | 'Company' | 'Firm';

export interface UserProfile {
  tin: string;
  name: string;
  circle: string;
  zone: string;
  email: string;
  phone: string;
  registeredDate: string;
  lastLoginAt?: string;
  taxpayerType: TaxpayerType;
}

export interface BeneficiaryList {
  id: string;
  name: string;
  createdAt: string;
}
export interface Beneficiary {
  id: string;
  name: string;
  tin: string;
  relationship: BeneficiaryRelationship;
  relationshipNote?: string;
  listId?: string;
  phone?: string;
  email?: string;
  createdAt: string;
}

export interface TaxHeadItem {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string;
  category: TaxHeadCategory;
  defaultRate?: number;
  isWithholding?: boolean;
  descriptionEn?: string;
  descriptionBn?: string;
  blocked?: boolean;
  blockedReasonEn?: string;
  blockedReasonBn?: string;
}

export interface TravelDraftSnapshot {
  passengers: TravelPassengerRecord[];
  travelMode: 'Land' | 'Water';
  departurePort: string;
  destination: string;
  travelDate: string;
  contactMobile?: string;
  stage?: 1 | 2 | 3;
}
export interface PaymentDraft {
  id: string;
  revision?: number;
  title: string;
  category: TaxHeadCategory;
  items: PaymentLineItem[];
  beneficiaryTin?: string;
  receiptEmail?: string;
  remarks?: string;
  travelDraft?: TravelDraftSnapshot;
  giftDraft?: GiftDraftSnapshot;
  updatedAt: string;
}

export interface CorrectionRequest {
  id: string;
  ticketNumber?: string;
  ownerScope?: string;
  transactionId: string;
  transactionRef?: string;
  challanNumber: string;
  allocationIndex?: number;
  taxpayerTin?: string;
  currentAssessmentYear?: string;
  currentCircle?: string;
  currentHeadCode?: string;
  currentHeadName?: string;
  proposedAssessmentYear?: string;
  proposedCircle?: string;
  proposedHeadCode?: string;
  proposedHeadName?: string;
  reason: string;
  description: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected';
  createdAt: string;
}

export interface UnverifiedCorrectionInquiry {
  id: string;
  ticketNumber: string;
  ownerScope: string;
  walkInSessionId?: string;
  originalReference: string;
  reason: string;
  requestedOutcome: string;
  evidenceNote?: string;
  status: 'Logged (Unverified Inquiry)';
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: 'Technical' | 'Tax Assessment' | 'Payment Issue' | 'Other';
  message: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
}
export interface AppNotification {
  id: string;
  ownerScope: string;
  kind: 'payment' | 'recipient' | 'correction' | 'unsolicited' | 'draft' | 'system';
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  createdAt: string;
  readAt?: string;
  targetRoute: string;
  targetRef?: string;
  amount?: number;
  headLabel?: string;
  assessmentYear?: string;
}
