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
  const allocations: DemoLocalAllocation[] = [];
  tx.items.forEach((item, index) => {
    const amountMinor = Math.round(item.amount * 100);
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) return;

    const targetTin = (item.taxpayerTin || tx.beneficiaryTin || tx.taxpayerTin || '').trim();
    const matchedRecipient = targetTin ? lookupTinIdentity(targetTin) : null;
    const matchedHead = findEligibleAllTaxHead(item.headId);
    const parsedHeadId = matchedHead ? Number(matchedHead.id) : null;
    const ay = /^\d{4}-(?:\d{2}|\d{4})$/.test(item.assessmentYear) ? item.assessmentYear : '2026-2027';

    allocations.push({
      id: sanitizeDemoToken(`line-${index + 1}-${item.headId || 'item'}`, `line-${index + 1}`),
      recipient: matchedRecipient?.userId ?? null,
      headId: parsedHeadId !== null && Number.isSafeInteger(parsedHeadId) ? parsedHeadId : null,
      economicCode: matchedHead ? matchedHead.code : (item.headCode?.trim() || null),
      assessmentYear: ay,
      amountMinor,
      zone: matchedRecipient?.profile.zone ?? null,
      circle: matchedRecipient?.profile.circle ?? null,
      range: null,
    });
  });

  if (allocations.length === 0) return null;
  const reference = sanitizeDemoToken(tx.transactionRef, `SIM-${tx.id}`);
  const idempotencyKey = sanitizeDemoToken(tx.idempotencyKey || tx.transactionRef, reference);
  return { idempotencyKey, reference, service: toDemoService(tx.category), allocations };
}

export function syncTransactionToDisconnectedDemoRepo(
  tx: PaymentTransaction,
  activeScope: string,
  isAuthenticated: boolean,
  isPreview?: boolean
): void {
  if (!isExplicitDisconnectedDemoMode() || !isRestrictedOperationAllowed('payment_submit', isPreview)) return;
  if (typeof window === 'undefined' || !window.localStorage) return;

  let actor: DemoActor | null = null;
  if (isAuthenticated && activeScope.startsWith('acct_')) {
    const verified = lookupTinIdentity(activeScope.slice(5));
    if (verified) actor = { kind: 'account', id: verified.userId };
  } else if (activeScope === 'walkin') {
    const sid = sanitizeDemoToken(tx.walkInSessionId || getActiveWalkInSessionId() || 'walkin-session', 'walkin-session');
    actor = { kind: 'guest', id: sid };
  }
  if (!actor) return;

  const intent = mapPaymentTransactionToDemoIntent(tx);
  if (!intent) return;

  const method = sanitizeDemoToken(tx.paymentChannel || tx.paymentChannelMode || 'SIMULATED', 'SIMULATED');
  try {
    const repo = openDisconnectedDemoRepository(() => actor);
    const started = repo.begin(intent, method);
    if (tx.status === 'Completed' && started.status !== 'COMPLETED') {
      repo.transition(started.id, 'COMPLETED');
    } else if (tx.status === 'Failed' && started.status !== 'FAILED') {
      repo.transition(started.id, 'FAILED');
    }
  } catch {
    // Fail closed if storage is corrupted or unavailable without altering existing records.
  }
}
