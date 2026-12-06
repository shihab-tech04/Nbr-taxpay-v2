import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { savedTinFromBeneficiary } from '../../shared/transactionTableSummary';
import type { AppNotification, CorrectionRequest, PaymentLineItem, PaymentTransaction, TaxHeadCategory } from '../../types/tax';

export type PaymentOwnershipKind =
  | 'own'
  | 'facilitated'
  | 'received'
  | 'combined'
  | 'automated_deduction'
  | 'external_source';

export interface MaskedTaxpayerIdentity {
  name: string;
  tinMasked: string;
  rawTin: string;
}

export interface UnifiedPaymentRow {
  id: string;
  reference: string;
  challanSubtitle: string;
  facilitatorName: string;
  facilitatorTinMasked: string;
  taxpayers: MaskedTaxpayerIdentity[];
  ownershipKind: PaymentOwnershipKind;
  ownershipLabel: string;
  assessmentYear: string;
  taxTypeLabel: string;
  headDetail: string;
  allocationAmount: number;
  allocationSubtext?: string;
  createdAt: string;
  dateTimeLabel: string;
  status: PaymentTransaction['status'];
  correctionStatus?: CorrectionRequest['status'];
  reportStatusLabel?: string;
  isUnread: boolean;
  recipientMode: boolean;
  notificationId?: string;
  sourceTransaction: PaymentTransaction;
  receivedEntry?: ReceivedPaymentEntry;
}

export function formatPaymentDateTime(iso: string, isBn: boolean): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return iso || '—';
  return new Intl.DateTimeFormat(isBn ? 'bn-BD' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Dhaka',
  }).format(date);
}

export function formatMultiTaxpayerSummary(
  taxpayers: readonly MaskedTaxpayerIdentity[],
  isBn: boolean
): { primaryText: string; extraCount: number; moreLabel: string | null } {
  if (taxpayers.length === 0) return { primaryText: '', extraCount: 0, moreLabel: null };
  const first = taxpayers[0];
  const primaryText = first.tinMasked ? `${first.name} (${first.tinMasked})` : first.name;
  const extraCount = Math.max(0, taxpayers.length - 1);
  const moreLabel = extraCount > 0 ? (isBn ? `+${extraCount} আরও` : `+${extraCount} more`) : null;
  return { primaryText, extraCount, moreLabel };
}

export function collectMaskedTransactionTaxpayers(tx: PaymentTransaction, isBn: boolean): MaskedTaxpayerIdentity[] {
  const seen = new Map<string, MaskedTaxpayerIdentity>();
  const push = (rawTin?: string, rawName?: string) => {
    const rawTinTrimmed = (rawTin ?? '').trim();
    const cleanTin = savedTinFromBeneficiary(rawTinTrimmed) ?? rawTinTrimmed.replace(/^SAVED_TIN:/i, '').trim();
    const rawNameTrimmed = (rawName ?? '').trim();
    const cleanName = savedTinFromBeneficiary(rawNameTrimmed)
      ? maskTinForDisplay(rawNameTrimmed)
      : maskTinForDisplay(rawNameTrimmed) || rawNameTrimmed;
    const key = cleanTin || cleanName;
    if (!key || seen.has(key)) return;
    seen.set(key, {
      name: cleanName || (cleanTin ? maskTinForDisplay(cleanTin) : (isBn ? 'ওয়াক-ইন' : 'Walk-In')),
      tinMasked: maskTinForDisplay(cleanTin),
      rawTin: cleanTin,
    });
  };
  if (tx.category === 'gift_tax' && tx.giftDetails) {
    push(tx.giftDetails.doneeTin, tx.giftDetails.doneeName);
    if (tx.giftDetails.throughTin) push(tx.giftDetails.throughTin, tx.giftDetails.throughName);
  }
  if (tx.category === 'travel_tax' && tx.travelDetails?.passengers?.length) {
    for (const p of tx.travelDetails.passengers) push(p.taxpayerTin || p.passportMasked, p.passengerName);
  }
  for (const item of tx.items) {
    if (item.taxpayerTin || item.taxpayerName) push(item.taxpayerTin, item.taxpayerName);
  }
  if (tx.beneficiaryTin || tx.beneficiaryName) push(tx.beneficiaryTin, tx.beneficiaryName);
  if (seen.size === 0) push(tx.taxpayerTin, tx.taxpayerName);
  return [...seen.values()];
}

export function resolvePaymentOwnership(
  tx: PaymentTransaction,
  userTin: string,
  taxpayers: readonly MaskedTaxpayerIdentity[],
  isBn: boolean,
  selfAlias?: string | null
): { kind: PaymentOwnershipKind; label: string } {
  const hasAutomated = tx.category === 'source_tax' || tx.items.some((i) => i.category === 'source_tax');
  if (hasAutomated) return { kind: 'automated_deduction', label: isBn ? 'স্বয়ংক্রিয় উৎস কর (TDS)' : 'Automated deduction (TDS)' };
  if (tx.claimedByTin || tx.originMode === 'walk_in') return { kind: 'external_source', label: isBn ? 'দাবিকৃত / বাহ্যিক উৎস' : 'External / Claimed source' };
  if (taxpayers.length > 1 || tx.items.length > 1) return { kind: 'combined', label: isBn ? `সম্মিলিত বরাদ্দ (${tx.items.length})` : `Combined allocation (${tx.items.length})` };
  const cleanUser = userTin.trim() || tx.taxpayerTin.trim();
  const cleanAlias = (selfAlias ?? '').trim();
  const isSelfValue = (val: string) => Boolean((cleanUser && val === cleanUser) || (cleanAlias && val === cleanAlias));
  const isFacilitated =
    tx.category === 'gift_tax' ||
    Boolean(tx.beneficiaryTin && !isSelfValue(tx.beneficiaryTin.trim())) ||
    taxpayers.some((tp) => Boolean(tp.rawTin && !isSelfValue(tp.rawTin)));
  return isFacilitated
    ? { kind: 'facilitated', label: isBn ? 'অন্যের পক্ষে পরিশোধিত' : 'Facilitated payment' }
    : { kind: 'own', label: isBn ? 'নিজস্ব পেমেন্ট' : 'Own payment' };
}

export function resolveUnifiedTaxTypeLabel(
  items: readonly Pick<PaymentLineItem, 'category'>[],
  txCategory: TaxHeadCategory,
  isBn: boolean
): string {
  const mapCat = (cat?: TaxHeadCategory): string | undefined => {
    if (!cat) return undefined;
    if (cat === 'travel_tax') return isBn ? 'ভ্রমণ কর' : 'Travel Tax';
    if (cat === 'gift_tax') return isBn ? 'দানকর' : 'Gift Tax';
    if (cat === 'other_tax') return undefined;
    return isBn ? 'আয়কর' : 'Income Tax';
  };
  const labels = new Set<string>();
  for (const it of items) {
    const label = mapCat(it.category ?? txCategory);
    if (label) labels.add(label);
  }
  if (labels.size === 1) return [...labels][0];
  if (labels.size > 1) return isBn ? 'সম্মিলিত কর' : 'Combined Tax';
  return mapCat(txCategory) ?? (isBn ? 'অন্যান্য কর' : 'Other Tax');
}

export function findLinkedCorrectionStatus(
  tx: PaymentTransaction,
  corrections: readonly CorrectionRequest[]
): CorrectionRequest['status'] | undefined {
  return corrections.find(
    (c) =>
      c.transactionId === tx.id ||
      (Boolean(c.transactionRef) && c.transactionRef === tx.transactionRef) ||
      (Boolean(tx.challanNumber) && c.challanNumber === tx.challanNumber)
  )?.status;
}

export function formatCorrectionStatusBadge(status: CorrectionRequest['status'], isBn: boolean): string {
  const map: Record<CorrectionRequest['status'], string> = isBn
    ? { Submitted: 'সংশোধন: জমা হয়েছে', 'Under Review': 'সংশোধন: পর্যালোচনাধীন', Approved: 'সংশোধন: অনুমোদিত', Rejected: 'সংশোধন: প্রত্যাখ্যাত' }
    : { Submitted: 'Correction: Submitted', 'Under Review': 'Correction: Under Review', Approved: 'Correction: Approved', Rejected: 'Correction: Rejected' };
  return map[status];
}

export function findReceivedNotification(
  entry: ReceivedPaymentEntry,
  notifications: readonly AppNotification[]
): AppNotification | undefined {
  const canonicalId = `notif-recv-${entry.originalTransactionRef}-${entry.recipientTin}`;
  return notifications.find(
    (n) => n.id === canonicalId || (n.kind === 'recipient' && n.targetRef === entry.originalTransactionRef)
  );
}
