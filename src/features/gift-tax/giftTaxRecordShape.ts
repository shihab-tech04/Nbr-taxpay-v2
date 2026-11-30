import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { validateTin } from '../../design-system/forms';
import type { GiftActualPayerInput } from './giftTaxPayerValidation';
import type { GiftDeclaredRole } from './giftTaxRelationshipEligibility';
import { APPROVED_GIFT_RELATIONSHIPS, type GiftFlowStep, type GiftPartyRecord, type GiftRelationship } from './giftTaxTypes';

export const CURRENT_GIFT_SUBMISSION_SCHEMA_VERSION = 2 as const;
export type GiftSubmissionStatus = 'in_flight' | 'retryable' | 'acknowledged';

export interface GiftSubmissionAttemptRecord {
  schemaVersion?: 1 | 2;
  ownerScope: string;
  walkInSessionId?: string;
  idempotencyKey: string;
  status: GiftSubmissionStatus;
  txRef?: string;
  stage: 1 | 2 | 3;
  step: GiftFlowStep;
  donor: GiftPartyRecord | null;
  donee: GiftPartyRecord | null;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  declaredRole?: GiftDeclaredRole;
  claimExemption?: boolean;
  fullSiblingConfirmed?: boolean;
  exemptionConfirmationKey?: string;
  giftAmountInput: string;
  giftDate: string;
  description: string;
  remarks: string;
  payer: GiftActualPayerInput;
  assessmentYear: string;
  channelMode: PaymentChannelMode | '';
  paymentChannel: ActivePaymentChannel | '';
  updatedAt: string;
}

function isRecordObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
}

function isValidOptionalString(val: unknown): boolean {
  return val === undefined || typeof val === 'string';
}

function isValidPartyShape(val: unknown): val is GiftPartyRecord | null {
  if (val === null) return true;
  if (!isRecordObject(val)) return false;
  if (typeof val.tin !== 'string' || !validateTin(val.tin).valid) return false;
  if (typeof val.name !== 'string' || val.name.trim().length === 0) return false;
  return isValidOptionalString(val.zone) && isValidOptionalString(val.circle);
}

function isValidPayerShape(val: unknown): boolean {
  if (!isRecordObject(val)) return false;
  return (
    typeof val.payerName === 'string' &&
    typeof val.payerMobile === 'string' &&
    typeof val.payerEmail === 'string' &&
    typeof val.payerReference === 'string' &&
    typeof val.payerTin === 'string'
  );
}

function isValidRelationshipShape(rel: unknown): boolean {
  return rel === '' || (typeof rel === 'string' && APPROVED_GIFT_RELATIONSHIPS.includes(rel as GiftRelationship));
}

export function isValidGiftSubmissionRecordShape(
  raw: unknown,
  activeScope: string
): raw is GiftSubmissionAttemptRecord {
  if (!isRecordObject(raw) || raw.ownerScope !== activeScope) return false;
  if (typeof raw.idempotencyKey !== 'string' || raw.idempotencyKey.trim().length < 8) return false;
  if (raw.status !== 'in_flight' && raw.status !== 'retryable' && raw.status !== 'acknowledged') return false;
  if (raw.stage !== 1 && raw.stage !== 2 && raw.stage !== 3) return false;
  if (raw.step !== 'stages' && raw.step !== 'SIMULATED_NO_TAX' && raw.step !== 'channel' && raw.step !== 'success') return false;
  if (!isValidPartyShape(raw.donor) || !isValidPartyShape(raw.donee) || !isValidPayerShape(raw.payer)) return false;
  if (!isValidRelationshipShape(raw.relationship) || typeof raw.relationshipTag !== 'string') return false;
  if (
    typeof raw.giftAmountInput !== 'string' || typeof raw.giftDate !== 'string' ||
    typeof raw.description !== 'string' || typeof raw.remarks !== 'string' ||
    typeof raw.assessmentYear !== 'string' || typeof raw.updatedAt !== 'string'
  ) return false;
  if (raw.channelMode !== '' && raw.channelMode !== 'NOW' && raw.channelMode !== 'OTC') return false;
  if (typeof raw.paymentChannel !== 'string') return false;
  if (!isValidOptionalString(raw.txRef) || !isValidOptionalString(raw.walkInSessionId)) return false;
  if (raw.schemaVersion !== undefined && raw.schemaVersion !== 1 && raw.schemaVersion !== 2) return false;
  if (raw.schemaVersion === 2) {
    if (raw.declaredRole !== 'donor' && raw.declaredRole !== 'facilitator') return false;
    if (typeof raw.claimExemption !== 'boolean' || typeof raw.fullSiblingConfirmed !== 'boolean') return false;
    if (typeof raw.exemptionConfirmationKey !== 'string') return false;
  } else {
    if (raw.declaredRole !== undefined && raw.declaredRole !== 'donor' && raw.declaredRole !== 'facilitator') return false;
    if (raw.claimExemption !== undefined && typeof raw.claimExemption !== 'boolean') return false;
    if (raw.fullSiblingConfirmed !== undefined && typeof raw.fullSiblingConfirmed !== 'boolean') return false;
    if (!isValidOptionalString(raw.exemptionConfirmationKey)) return false;
  }
  return true;
}
