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

/**
 * Selects the latest assessment year with completed payer activity, falling back
 * to the latest completed received-payment year, and finally DEFAULT_DASHBOARD_AY
 * for empty/new accounts.
 */
export function resolveDefaultDashboardAssessmentYear(
  transactions: readonly PaymentTransaction[],
  availableYears: readonly string[],
  activeScope: string,
  receivedEntries: readonly ReceivedPaymentEntry[] = []
): string {
  const payerYears = new Set<string>();
  for (const tx of transactions) {
    if (tx.ownerScope && tx.ownerScope !== activeScope) continue;
    if (tx.status !== 'Completed') continue;
    for (const item of tx.items) {
      const norm = normalizeAssessmentYear(item.assessmentYear);
      if (/^\d{4}-\d{4}$/.test(norm)) payerYears.add(norm);
    }
  }
  if (payerYears.size > 0) {
    const sorted = [...payerYears].sort((a, b) => b.localeCompare(a));
    const preferred = sorted.find((y) => availableYears.includes(y));
    if (preferred) return preferred;
    return sorted[0];
  }

  const receivedYears = new Set<string>();
  for (const entry of receivedEntries) {
    if (entry.redactedTransaction.status !== 'Completed') continue;
    for (const item of entry.redactedTransaction.items) {
      const norm = normalizeAssessmentYear(item.assessmentYear);
      if (/^\d{4}-\d{4}$/.test(norm)) receivedYears.add(norm);
    }
  }
  if (receivedYears.size > 0) {
    const sorted = [...receivedYears].sort((a, b) => b.localeCompare(a));
    const preferred = sorted.find((y) => availableYears.includes(y));
    if (preferred) return preferred;
    return sorted[0];
  }

  if (availableYears.includes(DEFAULT_DASHBOARD_AY)) return DEFAULT_DASHBOARD_AY;
  return availableYears[0] || DEFAULT_DASHBOARD_AY;
}

export interface DashboardYearMetrics {
  selectedYear: string;
  totalPaid: number;
  selfPaid: number;
  paidForOthers: number;
  unknownRecipientPaid: number;
  receivedTotal: number;
  completedChallansCount: number;
}

export function computeDashboardMetricsForYear(params: {
  activeScope: string;
  userTin: string;
  selfAlias?: string | null;
  transactions: readonly PaymentTransaction[];
  receivedEntries: readonly ReceivedPaymentEntry[];
  selectedYear: string;
}): DashboardYearMetrics {
  const { activeScope, userTin, selfAlias, transactions, receivedEntries, selectedYear } = params;
  const cleanUserTin = userTin.trim();
  const cleanSelfAlias = (selfAlias ?? '').trim();
  const targetAy = normalizeAssessmentYear(selectedYear) || DEFAULT_DASHBOARD_AY;

  let totalPaidMinor = 0;
  let selfPaidMinor = 0;
  let paidForOthersMinor = 0;
  let unknownRecipientMinor = 0;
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
      const isSelf = Boolean((cleanUserTin && recipientTin === cleanUserTin) || (cleanSelfAlias && recipientTin === cleanSelfAlias));
      if (!recipientTin) {
        unknownRecipientMinor += minor;
      } else if (isSelf) {
        selfPaidMinor += minor;
      } else {
        paidForOthersMinor += minor;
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
    paidForOthers: paidForOthersMinor / 100,
    unknownRecipientPaid: unknownRecipientMinor / 100,
    receivedTotal: receivedMinor / 100,
    completedChallansCount: matchedTxIds.size,
  };
}
