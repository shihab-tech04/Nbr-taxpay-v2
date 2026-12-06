import type { PaymentLineItem, PaymentTransaction, TaxHeadCategory } from '../../types/tax';
import type { ReceivedPaymentEntry } from '../receivedPaymentsLogic';

export interface V1SimulationAllocationRaw {
  id: string; lineNo: number; beneficiary: string; category: string; assessmentYear: string; amountMinor: number;
}

export interface V1SimulationTransactionRaw {
  id: string; transactionId: string; payer: string; state: string; createdAt: string;
  totalMinor: number; simulationOnly: true; paymentChannel?: string | null; paymentChannelMode?: string | null;
  allocations: V1SimulationAllocationRaw[];
}

export interface V1ProjectionIdentity { profileTin?: string | null; displayName?: string | null; }

export const SIM_USER_RE = /^user(?:[1-9]|[1-4][0-9]|5[0-5])$/;
const SAVED_TIN_RE = /^SAVED_TIN:([0-9]{12,13})$/;
const VERIFIED_TIN_RE = /^\d{12,13}$/;

export const isRecordObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const normalizeV1Ay = (raw: string): string => {
  const short = /^(20\d{2})-(\d{2})$/.exec(raw.trim());
  return short ? `${short[1]}-20${short[2]}` : raw.trim();
};

function mapV1Category(raw: string): TaxHeadCategory {
  const upper = raw.toUpperCase();
  if (upper.includes('TRAVEL')) return 'travel_tax';
  if (upper.includes('GIFT')) return 'gift_tax';
  if (upper.includes('SOURCE') || upper.includes('TDS')) return 'source_tax';
  if (upper.includes('ADVANCE')) return 'advance_tax';
  if (upper.includes('PENALTY')) return 'penalty';
  if (upper.includes('ASSESSED') || upper.includes('DEMAND')) return 'assessed_demand';
  if (upper.includes('APPELLATE')) return 'appellate_tribunal';
  if (upper.includes('RETURN')) return 'tax_with_return';
  return 'other_tax';
}

const V1_CATEGORY_LABELS: Record<TaxHeadCategory, { en: string; bn: string }> = {
  tax_with_return: { en: 'Tax with Return', bn: 'রিটার্ন কর' },
  advance_tax: { en: 'Advance Tax', bn: 'অগ্রিম আয়কর' },
  source_tax: { en: 'Source Tax', bn: 'উৎসে কর' },
  travel_tax: { en: 'Travel Tax', bn: 'ভ্রমণ কর' },
  gift_tax: { en: 'Gift Tax', bn: 'দানকর' },
  penalty: { en: 'Penalty', bn: 'জরিমানা' },
  assessed_demand: { en: 'Assessed Demand', bn: 'নির্ধারিত দাবি' },
  appellate_tribunal: { en: 'Appellate Tribunal', bn: 'আপীলেট ট্রাইব্যুনাল' },
  other_tax: { en: 'Other Tax', bn: 'অন্যান্য কর' },
};

function mapV1Status(state: string): PaymentTransaction['status'] {
  const upper = state.toUpperCase();
  if (upper === 'SIMULATED' || upper === 'COMPLETED' || upper === 'TREASURY_SCROLLED') return 'Completed';
  if (upper === 'FAILED' || upper === 'CANCELLED' || upper === 'REVERSED') return 'Failed';
  return 'Pending';
}

const V1_CHANNEL_MAP: Record<string, PaymentTransaction['paymentChannel']> = {
  bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket',
  'visa/mastercard': 'Visa/Mastercard', card: 'Visa/Mastercard',
  citybank: 'CityBank', 'city bank': 'CityBank',
  sonalibank: 'SonaliBank', 'sonali bank': 'SonaliBank', 'zero-tax': 'Zero-Tax',
};

const resolveV1PaymentChannel = (raw: unknown): PaymentTransaction['paymentChannel'] =>
  typeof raw === 'string' ? (V1_CHANNEL_MAP[raw.trim().toLowerCase()] ?? 'Unavailable') : 'Unavailable';

const resolveV1ChannelMode = (raw: unknown): 'NOW' | 'OTC' | undefined => {
  const upper = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return upper === 'NOW' || upper === 'OTC' ? upper : undefined;
};

const extractRecipientTin = (beneficiary: string): string => {
  const saved = SAVED_TIN_RE.exec(beneficiary);
  return saved ? saved[1] : beneficiary;
};

export function validateV1SimulationTransaction(
  raw: unknown,
  profileId: string,
  view: 'payer' | 'beneficiary'
): V1SimulationTransactionRaw {
  if (
    !isRecordObject(raw) || raw.simulationOnly !== true ||
    typeof raw.id !== 'string' || !raw.id.trim() ||
    typeof raw.transactionId !== 'string' || !raw.transactionId.trim() ||
    typeof raw.payer !== 'string' || !SIM_USER_RE.test(raw.payer) ||
    typeof raw.state !== 'string' || !raw.state.trim() ||
    typeof raw.createdAt !== 'string' || !Number.isFinite(Date.parse(raw.createdAt)) ||
    typeof raw.totalMinor !== 'number' || !Number.isSafeInteger(raw.totalMinor) || raw.totalMinor <= 0 ||
    !Array.isArray(raw.allocations)
  ) {
    throw new Error('Unrecognized account payment record');
  }
  if (view === 'payer' && raw.payer !== profileId) {
    throw new Error('Payer history contains a different account');
  }
  const allocations: V1SimulationAllocationRaw[] = raw.allocations.map((item) => {
    if (
      !isRecordObject(item) || typeof item.id !== 'string' || !item.id.trim() ||
      typeof item.lineNo !== 'number' || !Number.isSafeInteger(item.lineNo) || item.lineNo < 1 ||
      typeof item.beneficiary !== 'string' || (!SIM_USER_RE.test(item.beneficiary) && !SAVED_TIN_RE.test(item.beneficiary)) ||
      typeof item.category !== 'string' || !item.category.trim() ||
      typeof item.assessmentYear !== 'string' || !/^20\d{2}-(?:\d{2}|20\d{2})$/.test(item.assessmentYear) ||
      typeof item.amountMinor !== 'number' || !Number.isSafeInteger(item.amountMinor) || item.amountMinor <= 0
    ) {
      throw new Error('Unrecognized account payment allocation');
    }
    if (view === 'beneficiary' && item.beneficiary !== profileId) {
      throw new Error('Beneficiary history contains another account allocation');
    }
    return item as unknown as V1SimulationAllocationRaw;
  });
  const sumMinor = allocations.reduce((acc, a) => acc + a.amountMinor, 0);
  if (sumMinor <= 0 || sumMinor > raw.totalMinor || (view === 'payer' && sumMinor !== raw.totalMinor)) {
    throw new Error('Account payment amount does not reconcile');
  }
  return { ...(raw as unknown as V1SimulationTransactionRaw), allocations };
}

export function projectV1RowsToDashboardModels(
  profileId: string,
  payerRowsRaw: readonly unknown[],
  beneficiaryRowsRaw: readonly unknown[],
  identity?: V1ProjectionIdentity
): { transactions: PaymentTransaction[]; receivedEntries: ReceivedPaymentEntry[] } {
  const scope = `v1_${profileId}`;
  const verifiedTin = identity?.profileTin && VERIFIED_TIN_RE.test(identity.profileTin.trim()) ? identity.profileTin.trim() : null;
  const selfName = identity?.displayName?.trim() || 'Your account';
  const seenPayer = new Set<string>();
  const transactions: PaymentTransaction[] = [];

  for (const raw of payerRowsRaw) {
    const row = validateV1SimulationTransaction(raw, profileId, 'payer');
    if (seenPayer.has(row.transactionId)) throw new Error('Duplicate payer transaction');
    seenPayer.add(row.transactionId);
    const channel = resolveV1PaymentChannel(row.paymentChannel);
    const channelMode = resolveV1ChannelMode(row.paymentChannelMode);
    const items: PaymentLineItem[] = row.allocations.map((alloc) => {
      const category = mapV1Category(alloc.category);
      const label = V1_CATEGORY_LABELS[category];
      return {
        headId: `${alloc.category}-${alloc.lineNo}`, headCode: alloc.category, headNameEn: label.en, headNameBn: label.bn,
        assessmentYear: normalizeV1Ay(alloc.assessmentYear), amount: alloc.amountMinor / 100,
        taxpayerTin: alloc.beneficiary === profileId ? (verifiedTin ?? profileId) : extractRecipientTin(alloc.beneficiary),
        taxpayerName: alloc.beneficiary === profileId ? selfName : alloc.beneficiary, category,
      };
    });
    transactions.push({
      id: row.id, transactionRef: row.transactionId, challanNumber: row.transactionId, bankRef: row.transactionId,
      taxpayerTin: verifiedTin ?? profileId, taxpayerName: identity?.displayName?.trim() || profileId,
      ownerScope: scope, originMode: 'signed_in', category: items[0]?.category ?? 'other_tax',
      items, totalAmount: row.totalMinor / 100, paymentChannel: channel, ...(channelMode ? { paymentChannelMode: channelMode } : {}),
      status: mapV1Status(row.state), createdAt: row.createdAt,
    });
  }

  const seenReceived = new Set<string>();
  const receivedEntries: ReceivedPaymentEntry[] = [];
  for (const raw of beneficiaryRowsRaw) {
    const row = validateV1SimulationTransaction(raw, profileId, 'beneficiary');
    if (row.payer === profileId) continue;
    if (seenReceived.has(row.transactionId)) throw new Error('Duplicate beneficiary transaction');
    seenReceived.add(row.transactionId);
    const channel = resolveV1PaymentChannel(row.paymentChannel);
    const channelMode = resolveV1ChannelMode(row.paymentChannelMode);
    const allocatedMinor = row.allocations.reduce((s, a) => s + a.amountMinor, 0);
    const items: PaymentLineItem[] = row.allocations.map((alloc) => {
      const category = mapV1Category(alloc.category);
      const label = V1_CATEGORY_LABELS[category];
      return {
        headId: `${alloc.category}-${alloc.lineNo}`, headCode: alloc.category, headNameEn: label.en, headNameBn: label.bn,
        assessmentYear: normalizeV1Ay(alloc.assessmentYear), amount: alloc.amountMinor / 100,
        taxpayerTin: verifiedTin ?? '', taxpayerName: selfName, category,
      };
    });
    const redactedTransaction: PaymentTransaction = {
      id: `recv-${row.id}`, transactionRef: row.transactionId, challanNumber: row.transactionId, bankRef: row.transactionId,
      taxpayerTin: row.payer, taxpayerName: row.payer,
      beneficiaryTin: verifiedTin ?? '', beneficiaryName: selfName, ownerScope: `v1_payer_${row.payer}`, originMode: 'signed_in',
      category: items[0]?.category ?? 'other_tax', items, totalAmount: allocatedMinor / 100,
      paymentChannel: channel, ...(channelMode ? { paymentChannelMode: channelMode } : {}), status: mapV1Status(row.state), createdAt: row.createdAt,
    };
    receivedEntries.push({
      id: `v1-recv-${row.id}`, originalTransactionRef: row.transactionId,
      payerName: row.payer, payerTin: row.payer, recipientTin: verifiedTin ?? profileId,
      allocatedAmount: allocatedMinor / 100,
      assessmentYears: [...new Set(items.map((i) => i.assessmentYear))],
      headSummaryEn: items.map((i) => i.headNameEn).join(', '),
      headSummaryBn: items.map((i) => i.headNameBn).join(', '),
      createdAt: row.createdAt, challanNumber: row.transactionId,
      paymentChannel: channel, redactedTransaction,
    });
  }

  return { transactions, receivedEntries };
}
