import { findReceivedNotification } from '../../components/payments/unifiedPaymentHelpers';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import { formatSourceHeadSection } from '../../shared/v11SourceHeads';
import type { AppNotification, PaymentLineItem, PaymentTransaction, TaxHeadCategory } from '../../types/tax';

export type CoreAccountServiceCode = Exclude<TaxHeadCategory, 'gift_tax'>;
export interface ServiceRecordRow {
  id: string;
  reference: string;
  serviceKey: TaxHeadCategory;
  serviceEn: string;
  serviceBn: string;
  headDetailEn: string;
  headDetailBn: string;
  assessmentYear: string;
  recordedAt: string;
  role: 'payer' | 'recipient';
  counterpartyLabel: string;
  status: 'Completed' | 'Pending' | 'Failed';
  amount: number;
  sourceTx: PaymentTransaction;
  notificationId?: string;
  isUnread?: boolean;
}

export interface AccountServiceSummary {
  totalCount: number;
  distinctCoreServices: number;
  incomeTaxMinor: number;
  hasIncomeTax: boolean;
  travelTaxMinor: number;
  hasTravelTax: boolean;
  attentionCount: number;
}

export interface AccountServiceNextAction {
  id: string;
  kind: 'review' | 'explore';
  serviceKey: TaxHeadCategory | null;
  reason: 'failed' | 'pending' | 'previous' | 'first';
  row?: ServiceRecordRow;
}

export const CORE_ACCOUNT_SERVICE_CODES: readonly CoreAccountServiceCode[] = [
  'tax_with_return', 'advance_tax', 'assessed_demand', 'penalty',
  'source_tax', 'appellate_tribunal', 'other_tax', 'travel_tax',
];

export const ACCOUNT_SERVICE_LABELS: Record<TaxHeadCategory, { en: string; bn: string }> = {
  tax_with_return: { en: 'Tax with return', bn: 'রিটার্নের সঙ্গে কর' },
  advance_tax: { en: 'Advance income tax', bn: 'অগ্রিম আয়কর' },
  assessed_demand: { en: 'Assessed tax demand', bn: 'নির্ধারিত কর দাবি' },
  penalty: { en: 'Penalty payment', bn: 'জরিমানা পরিশোধ' },
  source_tax: { en: 'Source tax deposit (TDS/TCS)', bn: 'উৎসে কর জমা (টিডিএস/টিসিএস)' },
  appellate_tribunal: { en: 'Appellate Tribunal payment', bn: 'আপিল ট্রাইব্যুনাল পেমেন্ট' },
  other_tax: { en: 'Other tax payments', bn: 'অন্যান্য কর পরিশোধ' },
  travel_tax: { en: 'Travel tax', bn: 'ভ্রমণ কর' },
  gift_tax: { en: 'Gift tax', bn: 'দানকর' },
};

const NEXT_ACTION_COPY: Record<AccountServiceNextAction['reason'], { en: string; bn: string }> = {
  failed: { en: 'A payment request failed. Check its record before deciding whether another payment is necessary.', bn: 'একটি পেমেন্ট অনুরোধ ব্যর্থ হয়েছে। নতুন পরিশোধের সিদ্ধান্তের আগে রেকর্ডটি দেখুন।' },
  pending: { en: 'A payment request is pending. Check the existing record before paying again.', bn: 'একটি পেমেন্ট অনুরোধ অপেক্ষমাণ। পুনরায় পরিশোধের আগে রেকর্ডটি যাচাই করুন।' },
  previous: { en: 'This service has an earlier record. Review available options if you need a new payment.', bn: 'এই সেবার আগের রেকর্ড আছে। নতুন পরিশোধ প্রয়োজন হলে বিকল্পগুলো দেখুন।' },
  first: { en: 'There is no stored service activity. Explore payment types and choose only what applies.', bn: 'সেবার কোনো রেকর্ড নেই। পরিশোধের ধরন দেখুন এবং প্রযোজ্য হলে বেছে নিন।' },
};

export function resolveAccountServiceCategory(raw?: TaxHeadCategory): TaxHeadCategory {
  return raw && raw in ACCOUNT_SERVICE_LABELS ? raw : 'tax_with_return';
}

function resolveRowCategories(items: readonly PaymentLineItem[], fallback?: TaxHeadCategory): TaxHeadCategory[] {
  const unique = Array.from(new Set(items.map((item) => resolveAccountServiceCategory(item.category ?? fallback))));
  return unique.length > 0 ? unique : [resolveAccountServiceCategory(fallback)];
}

function formatServiceDetailList(items: readonly PaymentLineItem[], isBn: boolean, fallback: string): string {
  if (items.length === 0) return fallback;
  return items
    .map((item) => {
      const codePrefix = item.headCode ? `${formatSourceHeadSection(item.headCode)} — ` : '';
      return `${codePrefix}${isBn ? item.headNameBn : item.headNameEn}`;
    })
    .join(', ');
}

export function buildAccountServiceRecordRows(
  transactions: readonly PaymentTransaction[],
  receivedEntries: readonly ReceivedPaymentEntry[],
  activeScope: string,
  notifications: readonly AppNotification[] = []
): ServiceRecordRow[] {
  const payerRows: ServiceRecordRow[] = transactions
    .filter((tx) => !tx.ownerScope || tx.ownerScope === activeScope)
    .map((tx) => {
      const cats = resolveRowCategories(tx.items, tx.category);
      const serviceKey = cats[0];
      const serviceEn = cats.map((cat) => ACCOUNT_SERVICE_LABELS[cat].en).join(' · ');
      const serviceBn = cats.map((cat) => ACCOUNT_SERVICE_LABELS[cat].bn).join(' · ');
      const ay = Array.from(new Set(tx.items.map((i) => i.assessmentYear).filter(Boolean))).join(', ') || '—';
      const party = tx.beneficiaryName || tx.taxpayerName || '—';
      const tin = tx.beneficiaryTin || tx.taxpayerTin;
      return {
        id: `payer-${tx.id}`, reference: tx.transactionRef, serviceKey, serviceEn, serviceBn,
        headDetailEn: formatServiceDetailList(tx.items, false, serviceEn),
        headDetailBn: formatServiceDetailList(tx.items, true, serviceBn),
        assessmentYear: ay, recordedAt: tx.createdAt, role: 'payer',
        counterpartyLabel: tin ? `${party} (${maskTinForDisplay(tin)})` : party, status: tx.status, amount: tx.totalAmount, sourceTx: tx,
      };
    });

  const receivedRows: ServiceRecordRow[] = receivedEntries.map((entry) => {
    const items = entry.redactedTransaction.items;
    const cats = resolveRowCategories(items, entry.redactedTransaction.category);
    const serviceKey = cats[0];
    const notif = findReceivedNotification(entry, notifications);
    return {
      id: `recv-${entry.id}`, reference: entry.originalTransactionRef, serviceKey,
      serviceEn: cats.map((cat) => ACCOUNT_SERVICE_LABELS[cat].en).join(' · '),
      serviceBn: cats.map((cat) => ACCOUNT_SERVICE_LABELS[cat].bn).join(' · '),
      headDetailEn: formatServiceDetailList(items, false, entry.headSummaryEn),
      headDetailBn: formatServiceDetailList(items, true, entry.headSummaryBn),
      assessmentYear: entry.assessmentYears.join(', ') || '—',
      recordedAt: entry.createdAt, role: 'recipient', counterpartyLabel: `${entry.payerName} (${maskTinForDisplay(entry.payerTin)})`,
      status: entry.redactedTransaction.status, amount: entry.allocatedAmount, sourceTx: entry.redactedTransaction,
      notificationId: notif?.id ?? `notif-recv-${entry.originalTransactionRef}-${entry.recipientTin}`, isUnread: notif ? !notif.readAt : true,
    };
  });

  return [...payerRows, ...receivedRows];
}

export function summarizeAccountServiceRecords(rows: readonly ServiceRecordRow[]): AccountServiceSummary {
  const coreSet = new Set<CoreAccountServiceCode>();
  let incomeTaxMinor = 0;
  let hasIncomeTax = false;
  let travelTaxMinor = 0;
  let hasTravelTax = false;
  let attentionCount = 0;
  for (const row of rows) {
    const items = row.sourceTx?.items ?? [];
    const cats = items.length > 0 ? resolveRowCategories(items, row.serviceKey) : [row.serviceKey];
    for (const cat of cats) {
      if (cat !== 'gift_tax') coreSet.add(cat);
    }
    if (row.status !== 'Completed') { attentionCount += 1; continue; }
    const rowMinor = Number.isFinite(row.amount) ? Math.max(0, Math.round(row.amount * 100)) : 0;
    const itemsMinor = items.reduce((s, i) => s + (Number.isFinite(i.amount) ? Math.max(0, Math.round(i.amount * 100)) : 0), 0);
    if (items.length > 0 && itemsMinor === rowMinor) {
      for (const item of items) {
        const cat = resolveAccountServiceCategory(item.category ?? row.serviceKey);
        const minor = Number.isFinite(item.amount) ? Math.round(item.amount * 100) : 0;
        if (minor < 0 || cat === 'gift_tax') continue;
        if (cat === 'travel_tax') { travelTaxMinor += minor; hasTravelTax = true; } else { incomeTaxMinor += minor; hasIncomeTax = true; }
      }
    } else {
      const hasTravel = cats.includes('travel_tax');
      const hasIncome = cats.some((cat) => cat !== 'gift_tax' && cat !== 'travel_tax');
      if (hasTravel) { hasTravelTax = true; if (!hasIncome) travelTaxMinor += rowMinor; }
      if (hasIncome) { hasIncomeTax = true; if (!hasTravel) incomeTaxMinor += rowMinor; }
    }
  }
  return { totalCount: rows.length, distinctCoreServices: coreSet.size, incomeTaxMinor, hasIncomeTax, travelTaxMinor, hasTravelTax, attentionCount };
}

export function buildAccountServiceNextActions(rows: readonly ServiceRecordRow[]): AccountServiceNextAction[] {
  const rank = (s: ServiceRecordRow['status']) => (s === 'Failed' ? 0 : s === 'Pending' ? 1 : 2);
  const ordered = [...rows].sort((a, b) => rank(a.status) - rank(b.status) || b.recordedAt.localeCompare(a.recordedAt) || a.reference.localeCompare(b.reference));
  const actions: AccountServiceNextAction[] = [];
  const seen = new Set<TaxHeadCategory>();
  for (const row of ordered) {
    if (row.status === 'Completed' || seen.has(row.serviceKey)) continue;
    seen.add(row.serviceKey);
    actions.push({ id: row.id, kind: 'review', serviceKey: row.serviceKey, reason: row.status === 'Failed' ? 'failed' : 'pending', row });
    if (actions.length === 2) break;
  }
  const previous = ordered.find((r) => r.status === 'Completed' && !seen.has(r.serviceKey));
  if (previous) actions.push({ id: `previous-${previous.serviceKey}`, kind: 'explore', serviceKey: previous.serviceKey, reason: 'previous' });
  if (!actions.length) actions.push({ id: 'explore-services', kind: 'explore', serviceKey: null, reason: 'first' });
  return actions;
}

export function getNextActionDescription(action: AccountServiceNextAction, isBn: boolean): string {
  return NEXT_ACTION_COPY[action.reason][isBn ? 'bn' : 'en'];
}

export function filterAndSortServiceRecords(
  rows: readonly ServiceRecordRow[], search: string, statusFilter: 'all' | ServiceRecordRow['status'], sortOrder: 'newest' | 'oldest'
): ServiceRecordRow[] {
  const q = search.trim().toLowerCase();
  return rows
    .filter((row) => statusFilter === 'all' || row.status === statusFilter)
    .filter((row) => !q || `${row.reference} ${row.serviceEn} ${row.serviceBn} ${row.headDetailEn} ${row.headDetailBn} ${row.assessmentYear} ${row.counterpartyLabel}`.toLowerCase().includes(q))
    .sort((a, b) => (sortOrder === 'newest' ? b.recordedAt.localeCompare(a.recordedAt) : a.recordedAt.localeCompare(b.recordedAt)));
}
