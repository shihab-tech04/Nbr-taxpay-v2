import { findReceivedNotification } from '../../components/payments/unifiedPaymentHelpers';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import type { AppNotification, PaymentTransaction } from '../../types/tax';
import { normalizeAssessmentYear } from './dashboardMetricsLogic';

export interface ReceivedAySummary {
  selectedYear: string;
  selectedAyEntries: ReceivedPaymentEntry[];
  selectedAyCompletedMinor: number;
  selectedAyCount: number;
  selectedAyUnreadCount: number;
  allCompletedMinor: number;
  allCount: number;
  allUnreadCount: number;
  shouldAutoExpandAllYears: boolean;
  unallocatedMixedAyCount: number;
}

export function filterTransactionsByOptionalAy(
  transactions: readonly PaymentTransaction[],
  selectedYear?: string
): PaymentTransaction[] {
  if (!selectedYear) return [...transactions];
  const target = normalizeAssessmentYear(selectedYear);
  return transactions.filter((tx) =>
    tx.items.some((item) => normalizeAssessmentYear(item.assessmentYear) === target)
  );
}

function sumEntryCompletedMinor(entry: ReceivedPaymentEntry, targetAy?: string): number {
  if (entry.redactedTransaction.status !== 'Completed') return 0;
  if (!targetAy) {
    const minor = Number.isFinite(entry.allocatedAmount) ? Math.round(entry.allocatedAmount * 100) : 0;
    return minor > 0 ? minor : 0;
  }
  const items = entry.redactedTransaction.items;
  if (items.length > 0) {
    let minorSum = 0;
    for (const item of items) {
      if (normalizeAssessmentYear(item.assessmentYear) !== targetAy) continue;
      if (!Number.isFinite(item.amount)) continue;
      const minor = Math.round(item.amount * 100);
      if (minor > 0) minorSum += minor;
    }
    return minorSum;
  }
  const uniqueNormalizedAys = Array.from(
    new Set(entry.assessmentYears.map((ay) => normalizeAssessmentYear(ay)).filter(Boolean))
  );
  if (uniqueNormalizedAys.length !== 1 || uniqueNormalizedAys[0] !== targetAy) return 0;
  if (!Number.isFinite(entry.allocatedAmount)) return 0;
  const fallbackMinor = Math.round(entry.allocatedAmount * 100);
  return fallbackMinor > 0 ? fallbackMinor : 0;
}

export function summarizeReceivedForAy(
  entries: readonly ReceivedPaymentEntry[],
  notifications: readonly AppNotification[],
  selectedYear?: string
): ReceivedAySummary {
  const target = normalizeAssessmentYear(selectedYear);
  const selectedAyEntries = target
    ? entries.filter((entry) =>
        entry.assessmentYears.some((ay) => normalizeAssessmentYear(ay) === target) ||
        entry.redactedTransaction.items.some((it) => normalizeAssessmentYear(it.assessmentYear) === target)
      )
    : [...entries];

  const sumCompletedMinor = (list: readonly ReceivedPaymentEntry[], ayTarget?: string) =>
    list.reduce((sum, entry) => sum + sumEntryCompletedMinor(entry, ayTarget), 0);

  const countUnread = (list: readonly ReceivedPaymentEntry[]) =>
    list.filter((entry) => {
      const notif = findReceivedNotification(entry, notifications);
      return notif ? !notif.readAt : true;
    }).length;

  const unallocatedMixedAyCount = selectedAyEntries.filter((entry) => {
    if (entry.redactedTransaction.items.length > 0 || entry.redactedTransaction.status !== 'Completed') return false;
    const uniqueAys = new Set(entry.assessmentYears.map((ay) => normalizeAssessmentYear(ay)).filter(Boolean));
    return Boolean(target) && uniqueAys.size > 1 && uniqueAys.has(target);
  }).length;

  return {
    selectedYear: target,
    selectedAyEntries,
    selectedAyCompletedMinor: sumCompletedMinor(selectedAyEntries, target || undefined),
    selectedAyCount: selectedAyEntries.length,
    selectedAyUnreadCount: countUnread(selectedAyEntries),
    allCompletedMinor: sumCompletedMinor(entries),
    allCount: entries.length,
    allUnreadCount: countUnread(entries),
    shouldAutoExpandAllYears: Boolean(target) && selectedAyEntries.length === 0 && entries.length > 0,
    unallocatedMixedAyCount,
  };
}
