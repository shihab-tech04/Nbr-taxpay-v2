import { formatIsoToDhakaYmd, formatYmdDisplay } from '../../design-system/dates';
import type { PaymentTimelineGroup } from '../../components/payments/PaymentTimeline';
import type { PaymentTransaction } from '../../types/tax';
import type { BeneficiaryTimelineEntry } from './beneficiaryLogic';

/**
 * Pure helper grouping beneficiary payment entries by Assessment Year for the
 * V1 Main (4d6bd5d5) chronological PaymentTimeline presentation.
 */
export function buildBeneficiaryTimelineGroups(
  entries: readonly BeneficiaryTimelineEntry[],
  isBn: boolean,
  onSelect: (tx: PaymentTransaction, entry: BeneficiaryTimelineEntry) => void
): PaymentTimelineGroup[] {
  const byYear = new Map<string, BeneficiaryTimelineEntry[]>();
  for (const entry of entries) {
    const yr = entry.assessmentYears[0] || (isBn ? 'করবর্ষ উল্লেখ নেই' : 'Unspecified AY');
    const bucket = byYear.get(yr) ?? [];
    bucket.push(entry);
    byYear.set(yr, bucket);
  }
  return [...byYear.entries()].map(([yr, groupEntries]) => {
    const subtotal = groupEntries
      .filter((e) => e.transaction.status === 'Completed')
      .reduce((sum, e) => sum + e.allocatedAmount, 0);
    return {
      key: yr,
      title: isBn ? `করবর্ষ ${yr}` : `Assessment year ${yr}`,
      summary: `${groupEntries.length} ${isBn ? 'টি রেকর্ড' : groupEntries.length === 1 ? 'record' : 'records'} · ৳ ${subtotal.toLocaleString()}`,
      entries: groupEntries.map((e) => {
        const ymd = formatIsoToDhakaYmd(e.transaction.createdAt);
        return {
          key: e.transaction.id,
          title: isBn ? e.headSummaryBn : e.headSummaryEn,
          assessmentYear: e.assessmentYears.join(', ') || undefined,
          dateLabel: ymd ? formatYmdDisplay(ymd, isBn ? 'bn' : 'en') : e.transaction.createdAt,
          dateTime: e.transaction.createdAt,
          reference: e.transaction.transactionRef,
          amount: `৳ ${e.allocatedAmount.toLocaleString()}`,
          statusLabel: e.transaction.status,
          statusTone: e.transaction.status === 'Completed' ? 'positive' : e.transaction.status === 'Failed' ? 'attention' : 'pending',
          onClick: () => onSelect(e.transaction, e),
        };
      }),
    };
  });
}
