import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { getActiveWalkInSessionId } from '../../shared/accountSession';
import type { GiftActualPayerInput } from './giftTaxPayerValidation';
import type { GiftFlowStep, GiftPartyRecord, GiftRelationship } from './giftTaxTypes';

const GIFT_SUBMISSION_PREFIX = 'sohojkor_gift_submission_v1_';

export type GiftSubmissionStatus = 'in_flight' | 'retryable' | 'acknowledged';

export interface GiftSubmissionAttemptRecord {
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

function getSessionStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function getStorageKey(activeScope: string): string {
  return `${GIFT_SUBMISSION_PREFIX}${activeScope}`;
}

export function createGiftIdempotencyKey(): string {
  return `gift-sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function clearGiftSubmissionRecord(activeScope: string): void {
  if (!activeScope) return;
  const storage = getSessionStorage();
  if (storage) storage.removeItem(getStorageKey(activeScope));
}

export function clearAcknowledgedGiftSubmission(activeScope: string): void {
  const existing = readGiftSubmissionRecord(activeScope);
  if (existing?.status === 'acknowledged') {
    clearGiftSubmissionRecord(activeScope);
  }
}

export function readGiftSubmissionRecord(activeScope: string): GiftSubmissionAttemptRecord | null {
  if (!activeScope) return null;
  const storage = getSessionStorage();
  if (!storage) return null;
  const key = getStorageKey(activeScope);
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GiftSubmissionAttemptRecord;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.ownerScope !== activeScope ||
      typeof parsed.idempotencyKey !== 'string' ||
      parsed.idempotencyKey.trim().length < 8 ||
      (parsed.status !== 'in_flight' && parsed.status !== 'retryable' && parsed.status !== 'acknowledged')
    ) {
      storage.removeItem(key);
      return null;
    }
    if (activeScope === 'walkin' && parsed.walkInSessionId !== getActiveWalkInSessionId()) {
      storage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    storage.removeItem(key);
    return null;
  }
}

export function writeGiftSubmissionRecord(
  activeScope: string,
  record: Omit<GiftSubmissionAttemptRecord, 'ownerScope' | 'walkInSessionId' | 'updatedAt'>
): void {
  if (!activeScope) return;
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    const full: GiftSubmissionAttemptRecord = {
      ...record,
      ownerScope: activeScope,
      ...(activeScope === 'walkin' ? { walkInSessionId: getActiveWalkInSessionId() } : {}),
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(getStorageKey(activeScope), JSON.stringify(full));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
