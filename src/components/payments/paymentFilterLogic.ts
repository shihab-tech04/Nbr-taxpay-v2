import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../../design-system/forms';
import { getTxStatusDisplay, isZeroTaxRecord } from './transactionDisplayUtils';
import { formatBeneficiaryDisplayTag, resolveBeneficiaryTagKey } from '../../shared/beneficiaryUtils';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { recordedTransactionYears } from '../../shared/transactionTableSummary';
import { extractTinTokens, normalizeTinToken } from '../../shared/unifiedActivityHelpers';
import type { Beneficiary, PaymentTransaction, UnifiedActivityItem } from '../../types/tax';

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

export function countActiveAdvancedFilters(filters: HistoryFilterState, isReceivedTab = false): number {
  return [Boolean(filters.dateRange.from || filters.dateRange.to), filters.taxHead !== 'all', filters.assessmentYear !== 'all', filters.beneficiaryTin !== 'all', filters.relationshipTag !== 'all', !isReceivedTab && filters.status !== 'all'].filter(Boolean).length;
}

function collectTxBeneficiaryTinsLocal(tx: PaymentTransaction): string[] {
  const tins = new Set<string>();
  const payerTin = normalizeTinToken(tx.taxpayerTin);
  for (const t of [...extractTinTokens(tx.beneficiaryTin), ...extractTinTokens(tx.giftDetails?.doneeTin), ...extractTinTokens(tx.giftDetails?.throughTin)]) {
    if (t !== payerTin) tins.add(t);
  }
  for (const item of tx.items) {
    const tin = normalizeTinToken(item.taxpayerTin);
    if (tin && tin !== payerTin) tins.add(tin);
  }
  return [...tins];
}

function pushTag(map: Map<string, string>, ref: Pick<Beneficiary, 'relationship' | 'relationshipNote'>, t: (k: string) => string) {
  const key = resolveBeneficiaryTagKey(ref);
  if (!map.has(key)) map.set(key, formatBeneficiaryDisplayTag(ref, t));
}

function collectTagsForTx(tx: PaymentTransaction, beneficiaries: readonly Beneficiary[], t: (k: string) => string = (k) => k) {
  const map = new Map<string, string>();
  if (tx.category === 'gift_tax' && tx.giftDetails) {
    if (tx.giftDetails.relationship) pushTag(map, { relationship: tx.giftDetails.relationship as Beneficiary['relationship'], relationshipNote: tx.giftDetails.relationshipTag?.trim() }, t);
    else if (tx.giftDetails.relationshipTag?.trim()) pushTag(map, { relationship: 'Others', relationshipNote: tx.giftDetails.relationshipTag.trim() }, t);
  }
  const tins = new Set([...collectTxBeneficiaryTinsLocal(tx), normalizeTinToken(tx.taxpayerTin)].filter(Boolean));
  for (const b of beneficiaries) if (tins.has(normalizeTinToken(b.tin))) pushTag(map, b, t);
  return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
}

function collectTagsForReceived(entry: ReceivedPaymentEntry, beneficiaries: readonly Beneficiary[], t: (k: string) => string = (k) => k) {
  const map = new Map<string, string>();
  const payerTin = normalizeTinToken(entry.payerTin);
  for (const b of beneficiaries) if (normalizeTinToken(b.tin) === payerTin) pushTag(map, b, t);
  const g = entry.redactedTransaction.giftDetails;
  if (g?.relationship) pushTag(map, { relationship: g.relationship as Beneficiary['relationship'], relationshipNote: g.relationshipTag }, t);
  else if (g?.relationshipTag?.trim()) pushTag(map, { relationship: 'Others', relationshipNote: g.relationshipTag.trim() }, t);
  return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
}

export function matchesHistorySearch(tx: PaymentTransaction, rawQuery: string, isBn: boolean): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const travel = tx.travelDetails
    ? [tx.travelDetails.travelMode ?? '', tx.travelDetails.departurePort ?? '', tx.travelDetails.destination ?? '', tx.travelDetails.travelDate ?? '', tx.travelDetails.contactMobile ?? '', tx.travelDetails.passportMasked ?? '', ...(tx.travelDetails.passengers ?? []).flatMap((p) => [p.passengerName, p.passportMasked, p.nationality ?? '', p.passportType])]
    : [];
  const headText = tx.items.map((i) => `[${i.headCode}] ${isBn ? i.headNameBn : i.headNameEn} ${i.assessmentYear}`).join(' ');
  const haystacks = [tx.transactionRef, tx.challanNumber, tx.taxpayerTin, tx.taxpayerName, tx.status, tx.beneficiaryTin ?? '', tx.beneficiaryName ?? '', tx.giftDetails?.onBehalfOfName ?? '', tx.giftDetails?.throughName ?? '', tx.giftDetails?.relationshipTag ?? '', tx.giftDetails?.giftDate ?? '', tx.giftDetails?.remarks ?? '', tx.category, tx.paymentChannel, headText, ...travel];
  return haystacks.some((h) => h.toLowerCase().includes(q));
}

export function buildHistoryFilterOptions(transactions: readonly PaymentTransaction[], receivedEntries: readonly ReceivedPaymentEntry[], isBn: boolean, beneficiaries: readonly Beneficiary[] = [], t: (key: string) => string = (k) => k) {
  const headMap = new Map<string, string>();
  const aySet = new Set<string>();
  const benMap = new Map<string, string>();
  const tagMap = new Map<string, string>();
  const addBenOpt = (rawTin?: string, rawName?: string) => {
    const tin = normalizeTinToken(rawTin);
    if (!tin) return;
    const cleanName = rawName && !/^SAVED_TIN:/i.test(rawName.trim()) ? rawName.trim() : '';
    benMap.set(tin, `${cleanName || maskTinForDisplay(tin)} (${maskTinForDisplay(tin)})`);
  };
  for (const b of beneficiaries) tagMap.set(resolveBeneficiaryTagKey(b), formatBeneficiaryDisplayTag(b, t));
  for (const tx of transactions) {
    const payerTin = normalizeTinToken(tx.taxpayerTin);
    for (const item of tx.items) {
      if (item.headCode) headMap.set(item.headCode, `[${item.headCode}] ${isBn ? item.headNameBn : item.headNameEn}`);
      if (item.assessmentYear) aySet.add(item.assessmentYear);
      const itemTin = normalizeTinToken(item.taxpayerTin);
      if (itemTin && itemTin !== payerTin) addBenOpt(itemTin, item.taxpayerName);
    }
    if (tx.beneficiaryTin) addBenOpt(tx.beneficiaryTin, tx.beneficiaryName);
    if (tx.giftDetails?.throughTin) addBenOpt(tx.giftDetails.throughTin, tx.giftDetails.throughName);
    collectTagsForTx(tx, beneficiaries, t).forEach((tag) => { if (!tagMap.has(tag.key)) tagMap.set(tag.key, tag.label); });
  }
  for (const entry of receivedEntries) {
    entry.assessmentYears.forEach((ay) => aySet.add(ay));
    entry.redactedTransaction.items.forEach((it) => { if (it.headCode) headMap.set(it.headCode, `[${it.headCode}] ${isBn ? it.headNameBn : it.headNameEn}`); });
    if (entry.payerTin) addBenOpt(entry.payerTin, entry.payerName);
    collectTagsForReceived(entry, beneficiaries, t).forEach((tag) => { if (!tagMap.has(tag.key)) tagMap.set(tag.key, tag.label); });
  }
  return {
    taxHeads: Array.from(headMap.entries()).map(([value, label]) => ({ value, label })),
    assessmentYears: recordedTransactionYears([...aySet]).map((ay) => ({ value: ay, label: ay })),
    beneficiaries: Array.from(benMap.entries()).map(([value, label]) => ({ value, label })),
    relationshipTags: Array.from(tagMap.entries()).map(([value, label]) => ({ value, label })),
  };
}

export function filterHistoryTransactions(transactions: readonly PaymentTransaction[], filters: HistoryFilterState, isBn: boolean, beneficiaries: readonly Beneficiary[] = []): PaymentTransaction[] {
  const targetBenTin = filters.beneficiaryTin !== 'all' && filters.beneficiaryTin !== '__self__' ? normalizeTinToken(filters.beneficiaryTin) : '';
  return transactions.filter((tx) => {
    if (!matchesHistorySearch(tx, filters.search, isBn) || !isDateWithinInclusiveRange(tx.createdAt, filters.dateRange)) return false;
    if (filters.status !== 'all' && tx.status !== filters.status) return false;
    if (filters.taxHead !== 'all' && !tx.items.some((i) => i.headCode.trim() === filters.taxHead.trim())) return false;
    if (filters.assessmentYear !== 'all' && !tx.items.some((i) => i.assessmentYear.trim() === filters.assessmentYear.trim())) return false;
    if (filters.beneficiaryTin !== 'all') {
      const benTins = collectTxBeneficiaryTinsLocal(tx);
      if (filters.beneficiaryTin === '__self__') { if (benTins.length > 0) return false; }
      else if (!targetBenTin || !benTins.includes(targetBenTin)) return false;
    }
    return filters.relationshipTag === 'all' || collectTagsForTx(tx, beneficiaries).some((tag) => tag.key === filters.relationshipTag);
  });
}

export function filterReceivedEntries(entries: readonly ReceivedPaymentEntry[], filters: HistoryFilterState, isBn: boolean, beneficiaries: readonly Beneficiary[] = []): ReceivedPaymentEntry[] {
  const q = filters.search.trim().toLowerCase();
  const targetBenTin = filters.beneficiaryTin !== 'all' && filters.beneficiaryTin !== '__self__' ? normalizeTinToken(filters.beneficiaryTin) : '';
  return entries.filter((entry) => {
    if (!isDateWithinInclusiveRange(entry.createdAt, filters.dateRange) || filters.status === 'Pending') return false;
    if (filters.taxHead !== 'all' && !entry.redactedTransaction.items.some((i) => i.headCode.trim() === filters.taxHead.trim())) return false;
    if (filters.assessmentYear !== 'all' && !entry.assessmentYears.includes(filters.assessmentYear.trim())) return false;
    if (filters.beneficiaryTin !== 'all' && filters.beneficiaryTin !== '__self__' && (!targetBenTin || normalizeTinToken(entry.payerTin) !== targetBenTin)) return false;
    if (filters.relationshipTag !== 'all' && !collectTagsForReceived(entry, beneficiaries).some((tag) => tag.key === filters.relationshipTag)) return false;
    return !q || [entry.originalTransactionRef, entry.challanNumber, entry.payerName, entry.payerTin, isBn ? entry.headSummaryBn : entry.headSummaryEn, entry.assessmentYears.join(', ')].some((s) => s.toLowerCase().includes(q));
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
    const ben = tx.beneficiaryName ? `${tx.beneficiaryName}${tx.beneficiaryTin ? ` (${tx.beneficiaryTin})` : ''}` : 'Self / —';
    const head = tx.items.map((i) => `[${i.headCode}] ${isBn ? i.headNameBn : i.headNameEn}`).join('; ') || tx.category;
    const ay = Array.from(new Set(tx.items.map((i) => i.assessmentYear).filter(Boolean))).join(', ') || '—';
    return [tx.transactionRef, tx.challanNumber || (zero ? 'Not Issued (Zero-Tax)' : tx.status === 'Pending' ? 'Pending OTC Confirmation' : '—'), tx.createdAt.slice(0, 10), getTxStatusDisplay(tx.status, false).label, tx.paymentChannelMode ? `${tx.paymentChannelMode} · ${tx.paymentChannel}` : tx.paymentChannel, tx.taxpayerName || (tx.originMode === 'signed_in' ? 'Not provided' : 'Walk-In'), tx.taxpayerTin || (tx.originMode === 'signed_in' ? 'Not provided' : 'Walk-In'), ben, head, ay, tx.totalAmount].map(escapeCsvCell).join(',');
  });
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function buildReceivedHistoryCsv(entries: readonly ReceivedPaymentEntry[], isBn: boolean): string {
  const headers = ['Original Reference', 'Challan Number', 'Date', 'Status', 'Payment Channel', 'Facilitated By', 'Facilitator TIN', 'Allocated Tax Head', 'Assessment Year', 'Your Allocation (BDT)'];
  const rows = entries.map((e) => [e.originalTransactionRef, e.challanNumber || '—', e.createdAt.slice(0, 10), 'Completed', e.paymentChannel, e.payerName, e.payerTin, isBn ? e.headSummaryBn : e.headSummaryEn, e.assessmentYears.join(', '), e.allocatedAmount].map(escapeCsvCell).join(','));
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function buildUnifiedActivityCsv(items: readonly UnifiedActivityItem[], isBn: boolean): string {
  const headers = ['Activity Type', 'Original Reference', 'Ticket / Challan', 'Date', 'Status', 'Payer', 'Recipient', 'Details / Tax Head', 'Assessment Year', 'Allocated Amount (BDT)'];
  const rows = items.map((item) => [item.kind, item.originalRef, item.secondaryRef || '—', item.createdAt.slice(0, 10), item.status, `${item.payerName} (${item.payerTin})`, `${item.recipientName} (${item.recipientTin})`, isBn ? item.headSummaryBn : item.headSummaryEn, item.assessmentYear, item.allocatedAmount ?? '—'].map(escapeCsvCell).join(','));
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
