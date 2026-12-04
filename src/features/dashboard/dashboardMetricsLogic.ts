import type { PaymentTransaction } from '../../types/tax';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';

export const DEFAULT_DASHBOARD_AY = '2026-2027';

export function normalizeAssessmentYear(raw?: string): string {
  const cleaned = (raw ?? '').trim().replace(/[–—]/g, '-');
  if (!cleaned) return '';
  const shortMatch = /^(\d{4})-(\d{2})$/.exec(cleaned);
  if (shortMatch) {
    const startYear = Number(shortMatch[1]);
    const endCentury = Math.floor(startYear / 100) * 100;
    const shortEnd = Number(shortMatch[2]);
    const fullEnd = endCentury + shortEnd < startYear ? endCentury + 100 + shortEnd : endCentury + shortEnd;
    return `${shortMatch[1]}-${fullEnd}`;
  }
  return cleaned;
}

export function collectDashboardAssessmentYears(
  transactions: readonly PaymentTransaction[],
  receivedEntries: readonly ReceivedPaymentEntry[],
  activeScope: string
): string[] {
  const years = new Set<string>([DEFAULT_DASHBOARD_AY]);
  for (const tx of transactions) {
    if (tx.ownerScope && tx.ownerScope !== activeScope) continue;
    for (const item of tx.items) {
      const norm = normalizeAssessmentYear(item.assessmentYear);
      if (/^\d{4}-\d{4}$/.test(norm)) years.add(norm);
    }
  }
  for (const entry of receivedEntries) {
    for (const item of entry.redactedTransaction.items) {
      const norm = normalizeAssessmentYear(item.assessmentYear);
      if (/^\d{4}-\d{4}$/.test(norm)) years.add(norm);
    }
  }
  return [...years].sort((a, b) => b.localeCompare(a));
}

export function resolveDefaultDashboardAssessmentYear(
  transactions: readonly PaymentTransaction[],
  availableYears: readonly string[],
  activeScope: string,
  receivedEntries: readonly ReceivedPaymentEntry[] = []
): string {
  const completedYears = new Set<string>();
  for (const tx of transactions) {
    if (tx.ownerScope && tx.ownerScope !== activeScope) continue;
    if (tx.status !== 'Completed') continue;
    for (const item of tx.items) {
      const norm = normalizeAssessmentYear(item.assessmentYear);
      const isZeroTravel = (item.category === 'travel_tax' || tx.category === 'travel_tax') && item.amount === 0;
      if (/^\d{4}-\d{4}$/.test(norm) && Number.isFinite(item.amount) && (item.amount > 0 || isZeroTravel)) {
        completedYears.add(norm);
      }
    }
  }
  if (completedYears.size === 0) {
    for (const entry of receivedEntries) {
      if (entry.redactedTransaction.status !== 'Completed') continue;
      for (const item of entry.redactedTransaction.items) {
        const norm = normalizeAssessmentYear(item.assessmentYear);
        const isZeroTravel = (item.category === 'travel_tax' || entry.redactedTransaction.category === 'travel_tax') && item.amount === 0;
        if (/^\d{4}-\d{4}$/.test(norm) && Number.isFinite(item.amount) && (item.amount > 0 || isZeroTravel)) {
          completedYears.add(norm);
        }
      }
    }
  }
  const latestWithPayments = [...completedYears].sort((a, b) => b.localeCompare(a))[0];
  return latestWithPayments || availableYears[0] || DEFAULT_DASHBOARD_AY;
}

export interface DashboardYearMetrics {
  selectedYear: string;
  totalPaid: number;
  selfPaid: number;
  paidForOthers: number;
  receivedTotal: number;
  completedChallansCount: number;
}

export function computeDashboardMetricsForYear(params: {
  activeScope: string;
  userTin: string;
  transactions: readonly PaymentTransaction[];
  receivedEntries: readonly ReceivedPaymentEntry[];
  selectedYear: string;
}): DashboardYearMetrics {
  const { activeScope, userTin, transactions, receivedEntries, selectedYear } = params;
  const cleanUserTin = userTin.trim();
  const targetAy = normalizeAssessmentYear(selectedYear) || DEFAULT_DASHBOARD_AY;

  let totalPaidMinor = 0;
  let selfPaidMinor = 0;
  const matchedTxIds = new Set<string>();

  for (const tx of transactions) {
    if (tx.ownerScope && tx.ownerScope !== activeScope) continue;
    if (tx.status !== 'Completed') continue;

    let txMatched = false;
    for (const item of tx.items) {
      if (normalizeAssessmentYear(item.assessmentYear) !== targetAy) continue;
      if (!Number.isFinite(item.amount)) continue;
      const minor = Math.round(item.amount * 100);
      const isZeroTravel = (item.category === 'travel_tax' || tx.category === 'travel_tax') && minor === 0;
      if (minor <= 0 && !isZeroTravel) continue;

      totalPaidMinor += minor;
      txMatched = true;
      const recipientTin = (item.taxpayerTin || tx.beneficiaryTin || tx.taxpayerTin || '')
        .replace(/^SAVED_TIN:/i, '')
        .trim();
      if (!recipientTin || recipientTin === cleanUserTin) {
        selfPaidMinor += minor;
      }
    }
    if (txMatched) matchedTxIds.add(tx.id);
  }

  let receivedMinor = 0;
  for (const entry of receivedEntries) {
    if (entry.redactedTransaction.status !== 'Completed') continue;
    for (const item of entry.redactedTransaction.items) {
      if (normalizeAssessmentYear(item.assessmentYear) !== targetAy) continue;
      if (!Number.isFinite(item.amount)) continue;
      const minor = Math.round(item.amount * 100);
      if (minor > 0) receivedMinor += minor;
    }
  }

  return {
    selectedYear: targetAy,
    totalPaid: totalPaidMinor / 100,
    selfPaid: selfPaidMinor / 100,
    paidForOthers: (totalPaidMinor - selfPaidMinor) / 100,
    receivedTotal: receivedMinor / 100,
    completedChallansCount: matchedTxIds.size,
  };
}
