import type { PaymentTransaction } from '../types/tax';
import { findEligibleAllTaxHead } from './allTaxCatalogue';
import { getActiveWalkInSessionId, lookupTinIdentity } from './accountSession';
import { openDisconnectedDemoRepository, type DemoActor, type DemoLocalAllocation, type DemoLocalIntent, type DemoService } from './disconnectedDemoRepository';
import { isExplicitDisconnectedDemoMode } from './disconnectedDemoValidation';
import { isRestrictedOperationAllowed } from './previewPolicy';

function toDemoService(category: PaymentTransaction['category']): DemoService {
  if (category === 'gift_tax') return 'GIFT_TAX';
  if (category === 'travel_tax') return 'TRAVEL_TAX';
  return 'INCOME_TAX';
}

function sanitizeDemoToken(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/[^A-Za-z0-9._:/-]+/g, '-').replace(/^[^A-Za-z0-9]+/, '').slice(0, 150);
  return cleaned.length > 0 ? cleaned : fallback;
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

  let mappedMinorSum = 0;
  const allocations: DemoLocalAllocation[] = tx.items.map((item, index) => {
    const amountMinor = Math.round(item.amount * 100);
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
      throw new Error(`Invalid allocation amount on item ${index + 1} for disconnected demo sync.`);
    }
    if (typeof item.assessmentYear !== 'string' || !/^\d{4}-(?:\d{2}|\d{4})$/.test(item.assessmentYear)) {
      throw new Error(`Missing or invalid assessment year on item ${index + 1} for disconnected demo sync.`);
    }

    const targetTin = (item.taxpayerTin || tx.beneficiaryTin || tx.taxpayerTin || '').trim();
    const matchedRecipient = targetTin ? lookupTinIdentity(targetTin) : null;
    const matchedHead = findEligibleAllTaxHead(item.headId);
    const parsedHeadId = matchedHead ? Number(matchedHead.id) : null;
    const circle = item.circle?.trim() || tx.circle?.trim() || matchedRecipient?.profile.circle || null;
    mappedMinorSum += amountMinor;

    return {
      id: sanitizeDemoToken(`line-${index + 1}-${item.headId || 'item'}`, `line-${index + 1}`),
      recipient: matchedRecipient?.userId ?? null,
      headId: parsedHeadId !== null && Number.isSafeInteger(parsedHeadId) ? parsedHeadId : null,
      economicCode: matchedHead ? matchedHead.code : (item.headCode?.trim() || null),
      assessmentYear: item.assessmentYear,
      amountMinor,
      zone: matchedRecipient?.profile.zone ?? null,
      circle,
      range: null,
    };
  });

  if (mappedMinorSum !== expectedTotalMinor) {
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
  isPreview?: boolean
): void {
  if (!isExplicitDisconnectedDemoMode() || !isRestrictedOperationAllowed('payment_submit', isPreview)) return;
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('Disconnected demo storage is unavailable.');
  }

  let actor: DemoActor | null = null;
  if (isAuthenticated && activeScope.startsWith('acct_')) {
    const verified = lookupTinIdentity(activeScope.slice(5));
    if (verified) actor = { kind: 'account', id: verified.userId };
  } else if (activeScope === 'walkin') {
    const sid = sanitizeDemoToken(tx.walkInSessionId || getActiveWalkInSessionId() || 'walkin-session', 'walkin-session');
    actor = { kind: 'guest', id: sid };
  }
  if (!actor) {
    throw new Error('Disconnected demo actor could not be resolved for transaction sync.');
  }

  const intent = mapPaymentTransactionToDemoIntent(tx);
  if (!intent) return;

  const method = sanitizeDemoToken(tx.paymentChannel || tx.paymentChannelMode || 'SIMULATED', 'SIMULATED');
  const repo = openDisconnectedDemoRepository(() => actor);
  const started = repo.begin(intent, method);
  if (tx.status === 'Completed' && started.status !== 'COMPLETED') {
    repo.transition(started.id, 'COMPLETED');
  } else if (tx.status === 'Failed' && started.status !== 'FAILED') {
    repo.transition(started.id, 'FAILED');
  }
}

export function syncTransactionToDisconnectedDemoRepo(
  tx: PaymentTransaction,
  activeScope: string,
  isAuthenticated: boolean,
  isPreview?: boolean
): void {
  syncTransactionToDisconnectedDemoRepoStrict(tx, activeScope, isAuthenticated, isPreview);
}
