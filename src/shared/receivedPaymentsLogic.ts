import type { PaymentTransaction } from '../types/tax';
import { resolveRecipientAllocation } from './beneficiaryUtils';
import { isTransactionReconciled } from './certificateUtils';
import { PUBLIC_PREVIEW } from './previewMode';
import { isRestrictedOperationAllowed } from './previewPolicy';
import { listMockSampleSourceScopes } from './scopedDomainSeeds';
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

function collectAllSourceScopes(recipientScope: string, includeMockSeeds: boolean): string[] {
  const scopes = new Set<string>(includeMockSeeds ? listMockSampleSourceScopes(recipientScope) : []);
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
    // Ignore restricted storage iteration; seeded scopes already included when enabled.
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
      if (!isTransactionReconciled(tx)) continue;

      const allocation = resolveRecipientAllocation(tx, cleanTin);
      if (!allocation) continue;

      const resolvedRecipientName =
        allocation.items.find((item) => item.taxpayerTin?.trim() === cleanTin)?.taxpayerName?.trim() ||
        (tx.giftDetails?.doneeTin?.trim() === cleanTin ? tx.giftDetails.doneeName?.trim() : undefined) ||
        recipientName?.trim() ||
        cleanTin;

      const includeGiftContext =
        tx.category === 'gift_tax' &&
        Boolean(tx.giftDetails) &&
        tx.giftDetails?.doneeTin?.trim() === cleanTin;

      const scopedTravelDetails =
        tx.category === 'travel_tax' && tx.travelDetails
          ? (() => {
              const td = tx.travelDetails;
              const allocatedPassengerIds = new Set(
                allocation.items.map((it) => it.passengerId).filter((id): id is string => Boolean(id))
              );
              const matchedPassengers = (td.passengers ?? []).filter(
                (p) => p.taxpayerTin?.trim() === cleanTin || allocatedPassengerIds.has(p.id)
              );
              return {
                travelMode: td.travelMode,
                departurePort: td.departurePort,
                destination: td.destination,
                travelDate: td.travelDate,
                ...(matchedPassengers.length > 0 ? { passengers: matchedPassengers } : {}),
              };
            })()
          : undefined;

      const redactedTransaction: PaymentTransaction = {
        id: tx.id,
        transactionRef: tx.transactionRef,
        taxpayerTin: tx.taxpayerTin,
        taxpayerName: tx.taxpayerName,
        beneficiaryTin: cleanTin,
        beneficiaryName: resolvedRecipientName,
        ownerScope: bucket.scope,
        originMode: tx.originMode,
        category: tx.category,
        ...(includeGiftContext ? { giftDate: tx.giftDate, giftDetails: tx.giftDetails } : {}),
        ...(scopedTravelDetails ? { travelDetails: scopedTravelDetails } : {}),
        items: allocation.items.map((item) => ({
          ...(item.allocationId ? { allocationId: item.allocationId } : {}),
          headId: item.headId,
          headCode: item.headCode,
          headNameEn: item.headNameEn,
          headNameBn: item.headNameBn,
          assessmentYear: item.assessmentYear,
          amount: item.amount,
          taxpayerTin: cleanTin,
          taxpayerName: resolvedRecipientName,
          category: item.category,
          remarks: item.remarks,
          ...(item.economicCode ? { economicCode: item.economicCode } : {}),
          ...(item.sectionReference ? { sectionReference: item.sectionReference } : {}),
          ...(item.codeProvenance ? { codeProvenance: item.codeProvenance } : {}),
          ...(item.passengerId ? { passengerId: item.passengerId } : {}),
        })),
        totalAmount: allocation.allocatedAmount,
        paymentChannel: tx.paymentChannel,
        status: tx.status,
        createdAt: tx.createdAt,
        challanNumber: tx.challanNumber,
        bankRef: tx.bankRef,
      };

      seenRefs.add(tx.transactionRef);
      results.push({
        id: `recv-${tx.transactionRef}-${cleanTin}`,
        originalTransactionRef: tx.transactionRef,
        payerTin: tx.taxpayerTin,
        payerName: tx.taxpayerName,
        recipientTin: cleanTin,
        allocatedAmount: allocation.allocatedAmount,
        headSummaryEn: allocation.items.map((i) => `[${i.headCode}] ${i.headNameEn}`).join(', '),
        headSummaryBn: allocation.items.map((i) => `[${i.headCode}] ${i.headNameBn}`).join(', '),
        assessmentYears: [...new Set(allocation.items.map((i) => i.assessmentYear).filter(Boolean))],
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
  recipientName?: string,
  isPreview = PUBLIC_PREVIEW
): ReceivedPaymentEntry[] {
  if (!isRestrictedOperationAllowed('sign_in', isPreview)) return [];
  const cleanTin = recipientTin.trim();
  if (!/^\d{12,13}$/.test(cleanTin)) return [];
  const recipientScope = `acct_${cleanTin}`;
  const buckets = collectAllSourceScopes(recipientScope, !isPreview).map((scope) => ({
    scope,
    transactions: readScopedDomainData(scope, { includeAllSessions: true, isPreview }).transactions,
  }));
  return collectReceivedPaymentEntries(buckets, cleanTin, recipientName);
}
