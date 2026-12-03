import type { PaymentTransaction } from '../types/tax';
import { findEligibleAllTaxHead } from './allTaxCatalogue';
import { getActiveWalkInSessionId, lookupTinIdentity } from './accountSession';
import {
  openDisconnectedDemoRepository,
  type DemoActor,
  type DemoLocalAllocation,
  type DemoLocalIntent,
  type DemoLocalTransaction,
  type DemoService,
} from './disconnectedDemoRepository';
import { isDemoAccount, isExplicitDisconnectedDemoMode } from './disconnectedDemoValidation';
import { isRestrictedOperationAllowed } from './previewPolicy';

export interface DisconnectedSyncHooks {
  onAfterBegin?: (tx: DemoLocalTransaction) => void;
  onBeforeTransition?: (tx: DemoLocalTransaction) => void;
  onAfterTransition?: (tx: DemoLocalTransaction) => void;
}

function toDemoService(category: PaymentTransaction['category']): DemoService {
  if (category === 'gift_tax') return 'GIFT_TAX';
  if (category === 'travel_tax') return 'TRAVEL_TAX';
  return 'INCOME_TAX';
}

function sanitizeDemoToken(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/[^A-Za-z0-9._:/-]+/g, '-').replace(/^[^A-Za-z0-9]+/, '').slice(0, 150);
  return cleaned.length > 0 ? cleaned : fallback;
}

function resolveRecordedField(
  itemValue: string | null | undefined,
  txValue: string | null | undefined,
  giftValue?: string | null
): string | null {
  if (itemValue !== undefined) return itemValue ? itemValue.trim() || null : null;
  if (txValue !== undefined) return txValue ? txValue.trim() || null : null;
  if (giftValue !== undefined) return giftValue ? giftValue.trim() || null : null;
  return null;
}

export function resolveDisconnectedSyncActor(
  tx: Pick<PaymentTransaction, 'walkInSessionId'>,
  activeScope: string,
  isAuthenticated: boolean
): DemoActor {
  if (isAuthenticated && activeScope.startsWith('acct_')) {
    const verified = lookupTinIdentity(activeScope.slice(5));
    if (verified) return { kind: 'account', id: verified.userId };
  } else if (activeScope === 'walkin') {
    const sid = sanitizeDemoToken(tx.walkInSessionId || getActiveWalkInSessionId() || 'walkin-session', 'walkin-session');
    return { kind: 'guest', id: sid };
  }
  throw new Error('Disconnected demo actor could not be resolved for transaction sync.');
}

export function mapPaymentTransactionToDemoIntent(tx: PaymentTransaction): DemoLocalIntent | null {
  const expectedTotalMinor = Math.round(tx.totalAmount * 100);
  if (!Number.isSafeInteger(expectedTotalMinor) || expectedTotalMinor < 0) {
    throw new Error('Invalid payment total for disconnected demo sync.');
  }
  if (expectedTotalMinor === 0 && tx.items.every((item) => item.amount === 0)) {
    return null;
  }
  if (tx.items.length === 0) {
    throw new Error('Payment transaction contains no allocations for disconnected demo sync.');
  }

  const allowZeroLine = tx.category === 'travel_tax';
  let mappedMinorSum = 0;
  const allocations: DemoLocalAllocation[] = tx.items.map((item, index) => {
    const amountMinor = Math.round(item.amount * 100);
    const validLine = Number.isSafeInteger(amountMinor) && (allowZeroLine ? amountMinor >= 0 : amountMinor > 0);
    if (!validLine) {
      throw new Error(`Invalid allocation amount on item ${index + 1} for disconnected demo sync.`);
    }
    if (typeof item.assessmentYear !== 'string' || !/^\d{4}[-\u2013](?:\d{2}|\d{4})$/.test(item.assessmentYear)) {
      throw new Error(`Missing or invalid assessment year on item ${index + 1} for disconnected demo sync.`);
    }
    const targetTin = (item.taxpayerTin || tx.beneficiaryTin || tx.taxpayerTin || '').trim();
    const matchedRecipient = targetTin ? lookupTinIdentity(targetTin) : null;
    let recipient: string | null = matchedRecipient?.userId ?? null;
    if (item.recipientUserId !== undefined) {
      if (item.recipientUserId !== null && !isDemoAccount(item.recipientUserId)) {
        throw new Error(`Invalid recorded recipient identity on item ${index + 1}.`);
      }
      recipient = item.recipientUserId;
    }
    const rawHead = item.headId?.trim();
    const matchedHead = findEligibleAllTaxHead(rawHead);
    const directHeadId = rawHead && /^\d+$/.test(rawHead) ? Number(rawHead) : null;
    const headId = directHeadId !== null && Number.isSafeInteger(directHeadId) ? directHeadId : (matchedHead ? Number(matchedHead.id) : null);
    const giftDonorZone = tx.category === 'gift_tax' ? tx.giftDetails?.donorZone : undefined;
    const giftDonorCircle = tx.category === 'gift_tax' ? tx.giftDetails?.donorCircle : undefined;
    mappedMinorSum += amountMinor;

    return {
      id: sanitizeDemoToken(item.allocationId || `line-${index + 1}-${item.headId || 'item'}`, `line-${index + 1}`),
      recipient,
      headId: headId !== null && Number.isSafeInteger(headId) ? headId : null,
      economicCode: item.headCode?.trim() || matchedHead?.code || null,
      assessmentYear: item.assessmentYear,
      amountMinor,
      zone: resolveRecordedField(item.zone, tx.zone, giftDonorZone),
      circle: resolveRecordedField(item.circle, tx.circle, giftDonorCircle),
      range: resolveRecordedField(item.range, tx.range),
    };
  });

  if (mappedMinorSum <= 0 || mappedMinorSum !== expectedTotalMinor) {
    throw new Error('Allocation total mismatch for disconnected demo sync.');
  }
  const reference = sanitizeDemoToken(tx.transactionRef, `SIM-${tx.id}`);
  const idempotencyKey = sanitizeDemoToken(tx.idempotencyKey || tx.transactionRef, reference);
  return { idempotencyKey, reference, service: toDemoService(tx.category), allocations };
}

export function syncTransactionToDisconnectedDemoRepoStrict(
  tx: PaymentTransaction,
  activeScope: string,
  isAuthenticated: boolean,
  isPreview?: boolean,
  hooks?: DisconnectedSyncHooks
): void {
  if (!isExplicitDisconnectedDemoMode() || !isRestrictedOperationAllowed('payment_submit', isPreview)) return;
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('Disconnected demo storage is unavailable.');
  }
  const actor = resolveDisconnectedSyncActor(tx, activeScope, isAuthenticated);
  const intent = mapPaymentTransactionToDemoIntent(tx);
  if (!intent) return;

  const method = sanitizeDemoToken(tx.paymentChannel || tx.paymentChannelMode || 'SIMULATED', 'SIMULATED');
  const repo = openDisconnectedDemoRepository(() => actor);
  const started = repo.begin(intent, method);
  hooks?.onAfterBegin?.(started);
  hooks?.onBeforeTransition?.(started);
  let current = started;
  if (tx.status === 'Completed' && current.status === 'FAILED') {
    current = repo.transition(current.id, 'INITIATED');
  }
  if (tx.status === 'Completed' && current.status !== 'COMPLETED') {
    current = repo.transition(current.id, 'COMPLETED');
  } else if (tx.status === 'Failed' && current.status !== 'FAILED') {
    current = repo.transition(current.id, 'FAILED');
  }
  hooks?.onAfterTransition?.(current);
}

export function syncTransactionToDisconnectedDemoRepo(
  tx: PaymentTransaction,
  activeScope: string,
  isAuthenticated: boolean,
  isPreview?: boolean
): void {
  syncTransactionToDisconnectedDemoRepoStrict(tx, activeScope, isAuthenticated, isPreview);
}
