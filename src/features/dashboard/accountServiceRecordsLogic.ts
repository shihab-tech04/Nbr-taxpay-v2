import { maskTinForDisplay } from '../../shared/tinDisplay';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import type { PaymentTransaction } from '../../types/tax';

export interface ServiceRecordRow {
  id: string;
  reference: string;
  serviceEn: string;
  serviceBn: string;
  assessmentYear: string;
  recordedAt: string;
  role: 'payer' | 'recipient';
  counterpartyLabel: string;
  status: 'Completed' | 'Pending' | 'Failed';
  amount: number;
  sourceTx: PaymentTransaction;
  notificationId?: string;
}

const SERVICE_LABEL: Record<string, { en: string; bn: string }> = {
  income_tax: { en: 'Income Tax', bn: 'আয়কর' },
  advance_tax: { en: 'Advance Income Tax', bn: 'অগ্রিম আয়কর' },
  source_tax: { en: 'Source Tax (TDS/TCS)', bn: 'উৎসে কর (টিডিএস/টিসিএস)' },
  travel_tax: { en: 'Travel Tax', bn: 'ভ্রমণ কর' },
  gift_tax: { en: 'Gift Tax', bn: 'দানকর' },
};

export function buildAccountServiceRecordRows(
  transactions: readonly PaymentTransaction[],
  receivedEntries: readonly ReceivedPaymentEntry[],
  activeScope: string
): ServiceRecordRow[] {
  const payerRows: ServiceRecordRow[] = transactions
    .filter((tx) => !tx.ownerScope || tx.ownerScope === activeScope)
    .map((tx) => {
      const svc = SERVICE_LABEL[tx.category ?? 'income_tax'] ?? SERVICE_LABEL.income_tax;
      const ay = Array.from(new Set(tx.items.map((i) => i.assessmentYear).filter(Boolean))).join(', ') || '—';
      const party = tx.beneficiaryName || tx.taxpayerName || '—';
      const tin = tx.beneficiaryTin || tx.taxpayerTin;
      return {
        id: `payer-${tx.id}`,
        reference: tx.transactionRef,
        serviceEn: tx.items[0]?.headNameEn || svc.en,
        serviceBn: tx.items[0]?.headNameBn || svc.bn,
        assessmentYear: ay,
        recordedAt: tx.createdAt,
        role: 'payer',
        counterpartyLabel: tin ? `${party} (${maskTinForDisplay(tin)})` : party,
        status: tx.status,
        amount: tx.totalAmount,
        sourceTx: tx,
      };
    });

  const receivedRows: ServiceRecordRow[] = receivedEntries.map((entry) => ({
    id: `recv-${entry.id}`,
    reference: entry.originalTransactionRef,
    serviceEn: entry.headSummaryEn,
    serviceBn: entry.headSummaryBn,
    assessmentYear: entry.assessmentYears.join(', ') || '—',
    recordedAt: entry.createdAt,
    role: 'recipient',
    counterpartyLabel: `${entry.payerName} (${maskTinForDisplay(entry.payerTin)})`,
    status: entry.redactedTransaction.status,
    amount: entry.allocatedAmount,
    sourceTx: entry.redactedTransaction,
  }));

  return [...payerRows, ...receivedRows];
}

export function filterAndSortServiceRecords(
  rows: readonly ServiceRecordRow[],
  search: string,
  statusFilter: 'all' | ServiceRecordRow['status'],
  sortOrder: 'newest' | 'oldest'
): ServiceRecordRow[] {
  const q = search.trim().toLowerCase();
  return rows
    .filter((row) => statusFilter === 'all' || row.status === statusFilter)
    .filter((row) => !q || `${row.reference} ${row.serviceEn} ${row.serviceBn} ${row.assessmentYear} ${row.counterpartyLabel}`.toLowerCase().includes(q))
    .sort((a, b) => (sortOrder === 'newest' ? b.recordedAt.localeCompare(a.recordedAt) : a.recordedAt.localeCompare(b.recordedAt)));
}
