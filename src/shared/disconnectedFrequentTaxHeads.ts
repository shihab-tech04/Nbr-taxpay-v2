import type { TaxHeadItem } from '../types/tax';
import { findEligibleAllTaxHead } from './allTaxCatalogue';
import { lookupTinIdentity } from './accountSession';
import { openSessionDisconnectedDemoStore } from './SessionContext';
import { isExplicitDisconnectedDemoMode, type DemoLifecycle, type DemoLocalAllocation } from './disconnectedDemoValidation';
import { isRestrictedOperationAllowed } from './previewPolicy';

export type DisconnectedFrequentTaxHead = TaxHeadItem & {
  lastUsedAt?: string;
};

export type DisconnectedHeadHistoryRecord = {
  status: DemoLifecycle;
  createdAt: string;
  allocations: readonly Pick<DemoLocalAllocation, 'headId' | 'economicCode'>[];
};

/**
 * V1 PR #1186 contract: adapt only the shared disconnected demo repository's
 * exact completed payer head identities (headId + economicCode) without inferring
 * missing categories, heads, or outcomes.
 */
export function rankDisconnectedFrequentTaxHeads(
  transactions: readonly DisconnectedHeadHistoryRecord[],
  limit = 5
): DisconnectedFrequentTaxHead[] {
  if (!Number.isInteger(limit) || limit < 1) return [];
  const counts = new Map<string, { head: DisconnectedFrequentTaxHead; count: number; last: number }>();
  let completedTxCount = 0;

  for (const tx of transactions) {
    if (tx.status !== 'COMPLETED') continue;
    const timestamp = Date.parse(tx.createdAt);
    if (!Number.isFinite(timestamp)) continue;

    const txHeads = new Map<string, DisconnectedFrequentTaxHead>();
    for (const allocation of tx.allocations) {
      if (allocation.headId === null || allocation.economicCode === null) continue;
      const head = findEligibleAllTaxHead(String(allocation.headId));
      if (!head || head.code !== allocation.economicCode) continue;
      txHeads.set(head.id, head);
    }

    if (txHeads.size === 0) continue;
    completedTxCount += 1;
    for (const [headId, head] of txHeads) {
      const prev = counts.get(headId);
      counts.set(headId, {
        head,
        count: (prev?.count ?? 0) + 1,
        last: Math.max(prev?.last ?? 0, timestamp),
      });
    }
  }

  if (completedTxCount < 2) return [];
  return [...counts.values()]
    .sort(
      (a, b) =>
        b.count - a.count ||
        b.last - a.last ||
        Number(a.head.id) - Number(b.head.id) ||
        a.head.code.localeCompare(b.head.code)
    )
    .slice(0, Math.min(5, limit))
    .map((entry) => ({
      ...entry.head,
      lastUsedAt: Number.isFinite(entry.last) && entry.last > 0 ? new Date(entry.last).toISOString() : undefined,
    }));
}

/**
 * Returns ranked frequent heads from the shared disconnected demo repository when
 * VITE_SUPABASE_DISABLED=true, or `null` when standard mode is active.
 */
export function resolveDisconnectedFrequentTaxHeadsForUser(
  userTin: string,
  isAuthenticated: boolean,
  limit = 5,
  isPreview?: boolean
): DisconnectedFrequentTaxHead[] | null {
  if (!isExplicitDisconnectedDemoMode()) return null;
  if (!isAuthenticated || !isRestrictedOperationAllowed('sign_in', isPreview)) return [];
  const verified = lookupTinIdentity(userTin);
  if (!verified) return [];
  try {
    const repo = openSessionDisconnectedDemoStore(() => ({ kind: 'account', id: verified.userId }));
    return rankDisconnectedFrequentTaxHeads(repo.payerHistory(), limit);
  } catch {
    return [];
  }
}
