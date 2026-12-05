import type { GiftDetails, GiftPartyRecord } from '../../types/giftTax';
import type { Beneficiary } from '../../types/tax';

export type GiftRelationship = Beneficiary['relationship'];

export const APPROVED_GIFT_RELATIONSHIPS: readonly GiftRelationship[] = [
  'Clients',
  'Father',
  'Mother',
  'Siblings',
  'Son',
  'Daughter',
  'Spouse',
  'Friends',
  'Others',
] as const;

export interface GiftTaxBracketLine {
  id: string;
  labelEn: string;
  labelBn: string;
  rate: number;
  taxableSlice: number;
  taxAmount: number;
}

export interface GiftTaxCalculation {
  giftAmount: number;
  allowance: number;
  allowanceLimit: number;
  actualExemptedAmount: number;
  exemptionApplied: boolean;
  taxableAmount: number;
  appliedRates: readonly number[];
  calculatedTax: number;
  brackets: GiftTaxBracketLine[];
}

export type GiftStage = 1 | 2 | 3 | 4;
export type GiftFlowStep = 'stages' | 'SIMULATED_NO_TAX' | 'channel' | 'success';

export interface GiftFormErrors {
  donor?: string;
  donee?: string;
  relationship?: string;
  relationshipTag?: string;
  exemption?: string;
  giftAmount?: string;
  giftDate?: string;
  description?: string;
  remarks?: string;
  payerName?: string;
  payerMobile?: string;
  payerEmail?: string;
  payerReference?: string;
  payerTin?: string;
}

export interface RemovedPartyUndoState {
  role: 'donor' | 'donee';
  party: GiftPartyRecord;
  relationship?: GiftRelationship | '';
  relationshipTag?: string;
}

export interface GiftRouteState {
  draftId?: string;
  reuseTxRef?: string;
  reuseTx?: unknown;
}

export type { GiftDetails, GiftPartyRecord };
