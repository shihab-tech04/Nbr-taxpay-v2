import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../../design-system/forms';
import { getTxStatusDisplay, isZeroTaxRecord } from '../../components/payments/transactionDisplayUtils';
import { formatBeneficiaryDisplayTag, resolveBeneficiaryTagKey } from '../../shared/beneficiaryUtils';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import type { Beneficiary, PaymentTransaction, UnifiedActivityItem } from '../../types/tax';
import { collectReceivedTagEntries, collectTxBeneficiaryTins, collectTxTagEntries, collectTxTaxHeadCodes, formatTxAySummary, formatTxBeneficiarySummary, formatTxHeadSummary, matchesHistorySearch } from './historyLogic';

export interface HistoryFilterState {
  search: string;
  dateRange: DateRangeFilterValue;
  taxHead: string;
  assessmentYear: string;
  beneficiaryTin: string;
  relationshipTag: string;
  status: string;
}

export const INITIAL_HISTORY_FILTERS: HistoryFilterState = {
  search: '', dateRange: { from: '', to: '' }, taxHead: 'all', assessmentYear: 'all', beneficiaryTin: 'all', relationshipTag: 'all', status: 'all',
};

export function hasActiveHistoryFilters(filters: HistoryFilterState): boolean {
  return Boolean(
    filters.search.trim() || filters.dateRange.from || filters.dateRange.to || filters.taxHead !== 'all' ||
    filters.assessmentYear !== 'all' || filters.beneficiaryTin !== 'all' || filters.relationshipTag !== 'all' || filters.status !== 'all'
  );
}

export function buildHistoryFilterOptions(
  transactions: readonly PaymentTransaction[],
  receivedEntries: readonly ReceivedPaymentEntry[],
  isBn: boolean,
  beneficiaries: readonly Beneficiary[] = [],
  t: (key: string) => string = (k) => k
) {
  const headMap = new Map<string, string>();
  const aySet = new Set<string>();
  const benMap = new Map<string, string>();
  const tagMap = new Map<string, string>();

  for (const b of beneficiaries) {
    tagMap.set(resolveBeneficiaryTagKey(b), formatBeneficiaryDisplayTag(b, t));
  }
  for (const tx of transactions) {
    for (const item of tx.items) {
      if (item.headCode) headMap.set(item.headCode, `[${item.headCode}] ${isBn ? item.headNameBn : item.headNameEn}`);
      if (item.assessmentYear) aySet.add(item.assessmentYear);
      const itemTin = item.taxpayerTin?.trim();
      if (itemTin && itemTin !== tx.taxpayerTin.trim()) benMap.set(itemTin, `${item.taxpayerName?.trim() || itemTin} (${itemTin})`);
    }
    if (tx.beneficiaryTin?.trim()) {
      const bt = tx.beneficiaryTin.trim();
      benMap.set(bt, `${tx.beneficiaryName?.trim() || bt} (${bt})`);
    }
    if (tx.giftDetails?.throughTin?.trim()) {
      const gt = tx.giftDetails.throughTin.trim();
      benMap.set(gt, `${tx.giftDetails.throughName || gt} (${gt})`);
    }
    collectTxTagEntries(tx, beneficiaries, t).forEach((tag) => { if (!tagMap.has(tag.key)) tagMap.set(tag.key, tag.label); });
  }
  for (const entry of receivedEntries) {
    entry.assessmentYears.forEach((ay) => aySet.add(ay));
    entry.redactedTransaction.items.forEach((it) => { if (it.headCode) headMap.set(it.headCode, `[${it.headCode}] ${isBn ? it.headNameBn : it.headNameEn}`); });
    if (entry.payerTin) benMap.set(entry.payerTin, `${entry.payerName} (${entry.payerTin})`);
    collectReceivedTagEntries(entry, beneficiaries, t).forEach((tag) => { if (!tagMap.has(tag.key)) tagMap.set(tag.key, tag.label); });
  }

  return {
    taxHeads: Array.from(headMap.entries()).map(([value, label]) => ({ value, label })),
    assessmentYears: Array.from(aySet).sort((a, b) => b.localeCompare(a)).map((ay) => ({ value: ay, label: ay })),
    beneficiaries: Array.from(benMap.entries()).map(([value, label]) => ({ value, label })),
    relationshipTags: Array.from(tagMap.entries()).map(([value, label]) => ({ value, label })),
  };
}

export function filterHistoryTransactions(
  transactions: readonly PaymentTransaction[],
  filters: HistoryFilterState,
  isBn: boolean,
  beneficiaries: readonly Beneficiary[] = []
): PaymentTransaction[] {
  return transactions.filter((tx) => {
    if (!matchesHistorySearch(tx, filters.search, isBn)) return false;
    if (!isDateWithinInclusiveRange(tx.createdAt, filters.dateRange)) return false;
    if (filters.status !== 'all' && tx.status !== filters.status) return false;
    if (filters.taxHead !== 'all' && !collectTxTaxHeadCodes(tx).includes(filters.taxHead)) return false;
    if (filters.assessmentYear !== 'all' && !tx.items.some((i) => i.assessmentYear === filters.assessmentYear)) return false;
    if (filters.beneficiaryTin !== 'all') {
      const benTins = collectTxBeneficiaryTins(tx);
      if (filters.beneficiaryTin === '__self__') {
        if (benTins.length > 0) return false;
      } else if (!benTins.includes(filters.beneficiaryTin)) {
        return false;
      }
    }
    if (filters.relationshipTag !== 'all' && !collectTxTagEntries(tx, beneficiaries).some((tag) => tag.key === filters.relationshipTag)) return false;
    return true;
  });
}

export function filterReceivedEntries(
  entries: readonly ReceivedPaymentEntry[],
  filters: HistoryFilterState,
  isBn: boolean,
  beneficiaries: readonly Beneficiary[] = []
): ReceivedPaymentEntry[] {
  const q = filters.search.trim().toLowerCase();
  return entries.filter((entry) => {
    if (!isDateWithinInclusiveRange(entry.createdAt, filters.dateRange)) return false;
    if (filters.status === 'Pending') return false;
    if (filters.taxHead !== 'all' && !entry.redactedTransaction.items.some((i) => i.headCode === filters.taxHead)) return false;
    if (filters.assessmentYear !== 'all' && !entry.assessmentYears.includes(filters.assessmentYear)) return false;
    if (filters.beneficiaryTin !== 'all' && filters.beneficiaryTin !== '__self__' && entry.payerTin !== filters.beneficiaryTin) return false;
    if (filters.relationshipTag !== 'all' && !collectReceivedTagEntries(entry, beneficiaries).some((tag) => tag.key === filters.relationshipTag)) return false;
    if (!q) return true;
    return [
      entry.originalTransactionRef, entry.challanNumber, entry.payerName, entry.payerTin,
      isBn ? entry.headSummaryBn : entry.headSummaryEn, entry.assessmentYears.join(', '),
    ].some((s) => s.toLowerCase().includes(q));
  });
}

export function escapeCsvCell(raw: string | number | undefined | null): string {
  const str = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return /[",\n\r]/.test(formulaSafe) ? `"${formulaSafe.replace(/"/g, '""')}"` : formulaSafe;
}

export function buildHistoryCsv(transactions: readonly PaymentTransaction[], isBn: boolean): string {
  const headers = ['Reference', 'Challan Number', 'Date', 'Status', 'Payment Channel', 'Payer Name', 'Payer TIN', 'Beneficiary / Counterparty', 'Tax Head', 'Assessment Year', 'Amount (BDT)'];
  const rows = transactions.map((tx) => {
    const zero = isZeroTaxRecord(tx);
    const status = getTxStatusDisplay(tx.status, false).label;
    return [
      tx.transactionRef,
      tx.challanNumber || (zero ? 'Not Issued (Zero-Tax)' : tx.status === 'Pending' ? 'Pending OTC Confirmation' : '—'),
      tx.createdAt.slice(0, 10),
      status,
      tx.paymentChannelMode ? `${tx.paymentChannelMode} · ${tx.paymentChannel}` : tx.paymentChannel,
      tx.taxpayerName || (tx.originMode === 'signed_in' ? 'Not provided' : 'Walk-In'),
      tx.taxpayerTin || (tx.originMode === 'signed_in' ? 'Not provided' : 'Walk-In'),
      formatTxBeneficiarySummary(tx, isBn),
      formatTxHeadSummary(tx, isBn),
      formatTxAySummary(tx),
      tx.totalAmount,
    ].map(escapeCsvCell).join(',');
  });
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function buildReceivedHistoryCsv(entries: readonly ReceivedPaymentEntry[], isBn: boolean): string {
  const headers = ['Original Reference', 'Challan Number', 'Date', 'Status', 'Payment Channel', 'Paid By', 'Payer TIN', 'Allocated Tax Head', 'Assessment Year', 'Allocated Amount (BDT)'];
  const rows = entries.map((e) => [
    e.originalTransactionRef, e.challanNumber || '—', e.createdAt.slice(0, 10), 'Completed',
    e.paymentChannel, e.payerName, e.payerTin, isBn ? e.headSummaryBn : e.headSummaryEn,
    e.assessmentYears.join(', '), e.allocatedAmount,
  ].map(escapeCsvCell).join(','));
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function buildUnifiedActivityCsv(items: readonly UnifiedActivityItem[], isBn: boolean): string {
  const headers = ['Activity Type', 'Original Reference', 'Ticket / Challan', 'Date', 'Status', 'Payer', 'Recipient', 'Details / Tax Head', 'Assessment Year', 'Allocated Amount (BDT)'];
  const rows = items.map((item) => [
    item.kind,
    item.originalRef,
    item.secondaryRef || '—',
    item.createdAt.slice(0, 10),
    item.status,
    `${item.payerName} (${item.payerTin})`,
    `${item.recipientName} (${item.recipientTin})`,
    isBn ? item.headSummaryBn : item.headSummaryEn,
    item.assessmentYear,
    item.allocatedAmount ?? '—',
  ].map(escapeCsvCell).join(','));
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
