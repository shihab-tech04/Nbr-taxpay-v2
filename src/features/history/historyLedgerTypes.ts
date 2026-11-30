import type { Language, PaymentTransaction } from '../../types/tax';

export type LedgerEventCategory = 'all' | 'liabilities' | 'credits' | 'payments' | 'corrections' | 'refunds';
export type CreditEvidenceStatus = 'RECORDED_ONLY' | 'OFFICIAL_POSTING';

export interface TaxAccountEvent {
  id: string;
  occurredAt: string;
  code: string;
  title: string;
  assessmentYear: string;
  component: string;
  amountMinor: number | null;
  effectMinor: number | null;
  balanceAfterMinor: number | null;
  actor: string;
  source: string;
  /** Original provider identity and section; never inferred from category or channel. */
  sourceCode?: string;
  taxType?: string;
  dhara?: string;
  creditEvidenceStatus?: CreditEvidenceStatus;
  simulationOnly?: true;
  taxEventId?: string;
  paymentId?: string;
  challanNo?: string;
  reference?: string;
  status?: string;
  reason?: string;
  linkedReferences?: string[];
}

export type FinancialLedgerFilter =
  | 'all'
  | 'liabilities'
  | 'credits'
  | 'confirmedPayments'
  | 'refunds'
  | 'adjustments'
  | 'corrections'
  | 'penalties'
  | 'reversals'
  | 'payments';

export const FINANCIAL_LEDGER_FILTERS: readonly { key: FinancialLedgerFilter; en: string; bn: string }[] = [
  { key: 'all', en: 'All', bn: 'সব' },
  { key: 'liabilities', en: 'Liabilities', bn: 'দায়' },
  { key: 'credits', en: 'Credits', bn: 'ক্রেডিট' },
  { key: 'confirmedPayments', en: 'Payments', bn: 'পরিশোধ' },
  { key: 'refunds', en: 'Refunds', bn: 'ফেরত' },
  { key: 'adjustments', en: 'Adjustments', bn: 'সমন্বয়' },
  { key: 'corrections', en: 'Corrections', bn: 'সংশোধন' },
  { key: 'penalties', en: 'Penalties', bn: 'জরিমানা' },
  { key: 'reversals', en: 'Reversals', bn: 'প্রত্যাবর্তন' },
  { key: 'payments', en: 'Payment lifecycle', bn: 'পেমেন্টের ধাপ' },
];

export interface PaymentHistoryMilestone {
  id: string;
  title: string;
  occurredAt: string;
  actor?: string;
  source?: string;
  note?: string;
}

export interface PaymentLifecycleRecord {
  reference: string;
  taxEventId?: string;
  transactionId?: string;
  challanNo?: string;
  payerName?: string;
  payerTin?: string;
  assessmentYear?: string;
  paymentType?: string;
  channel?: string;
  amountMinor: number;
  createdAt: string;
  status: string;
  taxCreditStatus?: string;
  liabilitySettled?: string;
  remainingBalance?: string;
  source?: string;
  events: PaymentHistoryMilestone[];
  allocations?: { id: string; title: string; assessmentYear: string; amountMinor: number }[];
}

export const LEDGER_CATEGORIES: readonly { key: LedgerEventCategory; en: string; bn: string }[] = [
  { key: 'all', en: 'All', bn: 'সব' },
  { key: 'liabilities', en: 'Liabilities', bn: 'দায়' },
  { key: 'credits', en: 'Credits', bn: 'ক্রেডিট' },
  { key: 'payments', en: 'Payment lifecycle', bn: 'পেমেন্টের ধাপ' },
  { key: 'corrections', en: 'Corrections', bn: 'সংশোধন' },
  { key: 'refunds', en: 'Refunds', bn: 'ফেরত' },
];

export const EXTERNAL_LEDGER_SOURCE_LABELS: Readonly<Record<string, string>> = {
  ETIN_EXTERNAL: 'e-TIN / External Registry',
  CHALLAN_PORTAL: 'Imported Challan Feed',
};

export function ledgerEventClass(code: string): Exclude<LedgerEventCategory, 'all'> {
  if (/LIABILITY|DEMAND|INTEREST|PENALTY/i.test(code)) return 'liabilities';
  if (/REFUND/i.test(code)) return 'refunds';
  if (/CORRECTION|ADJUST|DISPUT|REVERSE|REVERSAL/i.test(code)) return 'corrections';
  if (/CREDIT|WITHHOLD|TDS|AIT|ADVANCE_TAX_PAID/i.test(code)) return 'credits';
  return 'payments';
}

export function isFinancialLedgerRowEligible(
  e: TaxAccountEvent,
  simulationPresentation: boolean,
  financialBalanceVerified: boolean
): boolean {
  if (e.effectMinor === null || !Number.isSafeInteger(e.effectMinor)) return false;
  if (e.creditEvidenceStatus === 'RECORDED_ONLY') return false;
  if (/^(PENDING|FAILED|CANCELLED|CANCELED|SIMULATED|SIMULATED_SUCCESS)$/i.test(e.status ?? '')) return false;
  if (simulationPresentation) {
    return e.simulationOnly === true && !e.creditEvidenceStatus && e.status === 'SCENARIO_POSTED';
  }
  return !e.simulationOnly && (e.creditEvidenceStatus === 'OFFICIAL_POSTING' || (financialBalanceVerified && /^(CONFIRMED|POSTED)$/i.test(e.status ?? '')));
}

export function matchesFinancialFilter(e: TaxAccountEvent, filter: FinancialLedgerFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'payments') return ledgerEventClass(e.code) === 'payments';
  if (filter === 'penalties') return /PENALTY/i.test(e.code);
  if (filter === 'refunds') return /REFUND/i.test(e.code);
  if (filter === 'adjustments') return /ADJUST/i.test(e.code);
  if (filter === 'corrections') return /CORRECT/i.test(e.code);
  if (filter === 'reversals') return /REVERS|DISPUT/i.test(e.code);
  if (filter === 'credits') return /CREDIT|WITHHOLD|TDS|AIT/i.test(e.code);
  if (filter === 'confirmedPayments') return /PAYMENT|CHALLAN|ADVANCE_TAX_PAID/i.test(e.code);
  return /LIABILITY|DEMAND|INTEREST/i.test(e.code) && !/PENALTY/i.test(e.code);
}

export function formatMinorBdt(minor: number, language: Language): string {
  return (
    '৳ ' +
    new Intl.NumberFormat(language === 'bn' ? 'bn-BD' : 'en-BD', {
      minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(minor / 100)
  );
}

export function formatLedgerDateTime(value: string, language: Language): string {
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime())
    ? new Intl.DateTimeFormat(language === 'bn' ? 'bn-BD' : 'en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(parsed)
    : '—';
}

export function buildPaymentLifecycleRecord(tx: PaymentTransaction, language: Language): PaymentLifecycleRecord {
  const bn = language === 'bn';
  const channel = tx.paymentChannelMode ? `${tx.paymentChannelMode} · ${tx.paymentChannel}` : tx.paymentChannel;
  const noteLines = tx.items
    .map((item) => item.remarks?.trim())
    .filter((line): line is string => Boolean(line));
  return {
    reference: tx.transactionRef,
    transactionId: tx.id,
    challanNo: tx.challanNumber || undefined,
    payerName: tx.taxpayerName || undefined,
    payerTin: tx.taxpayerTin || undefined,
    assessmentYear: [...new Set(tx.items.map((i) => i.assessmentYear).filter(Boolean))].join(', ') || undefined,
    paymentType: tx.category,
    channel,
    amountMinor: Math.round(tx.totalAmount * 100),
    createdAt: tx.createdAt,
    status: tx.status === 'Completed' ? 'SIMULATED_SUCCESS' : 'PENDING',
    taxCreditStatus: 'Not verified',
    liabilitySettled: 'Not verified',
    remainingBalance: 'Not verified',
    source: 'Sohojkor Citizen Record',
    events: [
      {
        id: `${tx.id}-recorded`,
        title: bn ? 'পেমেন্ট রেকর্ড সংরক্ষিত' : 'Payment record saved',
        occurredAt: tx.createdAt,
        actor: tx.taxpayerName || tx.taxpayerTin || (bn ? 'করদাতা' : 'Taxpayer'),
        source: channel,
        note: noteLines.length > 0 ? noteLines.join('\n') : undefined,
      },
    ],
    allocations: tx.items.map((item, idx) => ({
      id: `${tx.id}-alloc-${idx}`,
      title: bn ? item.headNameBn : item.headNameEn,
      assessmentYear: item.assessmentYear,
      amountMinor: Math.round(item.amount * 100),
    })),
  };
}
