import type { PaymentTransaction } from '../types/tax';
import { readScopedDomainData } from './scopedDomainStorage';

export interface ReceivedPaymentEntry {
  id: string;
  originalTransactionRef: string;
  payerTin: string;
  payerName: string;
  recipientTin: string;
  allocatedAmount: number;
  headSummaryEn: string;
  headSummaryBn: string;
  assessmentYears: string[];
  createdAt: string;
  challanNumber: string;
  paymentChannel: PaymentTransaction['paymentChannel'];
  redactedTransaction: PaymentTransaction;
}

const KNOWN_SCOPES = [
  'acct_882349102384',
  'acct_112233445566',
  'acct_445566778899',
  'walkin',
] as const;

function collectAllSourceScopes(recipientScope: string): string[] {
  const scopes = new Set<string>(KNOWN_SCOPES);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const storage = window.localStorage;
      if (typeof storage.length === 'number' && typeof storage.key === 'function') {
        for (let i = 0; i < storage.length; i += 1) {
          const key = storage.key(i);
          if (key && key.startsWith('sohojkor_domain_')) {
            scopes.add(key.slice('sohojkor_domain_'.length));
          }
        }
      }
    }
  } catch {
    // Ignore restricted storage iteration; KNOWN_SCOPES remain available.
  }
  scopes.delete(recipientScope);
  return [...scopes];
}

export function collectReceivedPaymentEntries(
  transactionsByScope: ReadonlyArray<{ scope: string; transactions: readonly PaymentTransaction[] }>,
  recipientTin: string,
  recipientName?: string
): ReceivedPaymentEntry[] {
  const cleanTin = recipientTin.trim();
  if (!/^\d{12,13}$/.test(cleanTin)) return [];
  const recipientScope = `acct_${cleanTin}`;
  const seenRefs = new Set<string>();
  const results: ReceivedPaymentEntry[] = [];

  for (const bucket of transactionsByScope) {
    if (bucket.scope === recipientScope) continue;
    for (const tx of bucket.transactions) {
      if (tx.status !== 'Completed') continue;
      if (tx.ownerScope === recipientScope) continue;
      if (tx.taxpayerTin.trim() === cleanTin) continue;
      if (seenRefs.has(tx.transactionRef)) continue;

      const matchingItems = tx.items.filter((item) => item.taxpayerTin?.trim() === cleanTin);
      const isDirectRecipient =
        matchingItems.length === 0 &&
        (tx.giftDetails?.doneeTin?.trim() === cleanTin || tx.beneficiaryTin?.trim() === cleanTin);

      if (matchingItems.length === 0 && !isDirectRecipient) continue;

      const allocatedItems = matchingItems.length > 0 ? matchingItems : tx.items;
      const allocatedAmount =
        matchingItems.length > 0
          ? matchingItems.reduce((sum, item) => sum + item.amount, 0)
          : tx.totalAmount;

      const resolvedRecipientName =
        matchingItems[0]?.taxpayerName?.trim() ||
        (tx.giftDetails?.doneeTin === cleanTin ? tx.giftDetails.doneeName : undefined) ||
        recipientName?.trim() ||
        cleanTin;

      const redactedTransaction: PaymentTransaction = {
        ...tx,
        ownerScope: bucket.scope,
        beneficiaryTin: cleanTin,
        beneficiaryName: resolvedRecipientName,
        items: allocatedItems.map((item) => ({ ...item })),
        totalAmount: allocatedAmount,
      };

      seenRefs.add(tx.transactionRef);
      results.push({
        id: `recv-${tx.transactionRef}-${cleanTin}`,
        originalTransactionRef: tx.transactionRef,
        payerTin: tx.taxpayerTin,
        payerName: tx.taxpayerName,
        recipientTin: cleanTin,
        allocatedAmount,
        headSummaryEn: allocatedItems.map((i) => `[${i.headCode}] ${i.headNameEn}`).join(', '),
        headSummaryBn: allocatedItems.map((i) => `[${i.headCode}] ${i.headNameBn}`).join(', '),
        assessmentYears: [...new Set(allocatedItems.map((i) => i.assessmentYear).filter(Boolean))],
        createdAt: tx.createdAt,
        challanNumber: tx.challanNumber,
        paymentChannel: tx.paymentChannel,
        redactedTransaction,
      });
    }
  }

  return results.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function getReceivedPaymentsForTin(
  recipientTin: string,
  recipientName?: string
): ReceivedPaymentEntry[] {
  const cleanTin = recipientTin.trim();
  if (!/^\d{12,13}$/.test(cleanTin)) return [];
  const recipientScope = `acct_${cleanTin}`;
  const buckets = collectAllSourceScopes(recipientScope).map((scope) => ({
    scope,
    transactions: readScopedDomainData(scope, { includeAllSessions: true }).transactions,
  }));
  return collectReceivedPaymentEntries(buckets, cleanTin, recipientName);
}
