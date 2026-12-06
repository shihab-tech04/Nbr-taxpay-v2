import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { findActiveReportForRef, getUnsolicitedStatusLabel } from '../../shared/unsolicitedReportsLogic';
import { formatSourceHeadSection } from '../../shared/v11SourceHeads';
import type { AppNotification, CorrectionRequest, PaymentTransaction, UnsolicitedPaymentReport } from '../../types/tax';
import { formatChallanDisplay, formatChannelSummary, isZeroTaxRecord } from './transactionDisplayUtils';
import {
  collectMaskedTransactionTaxpayers,
  findLinkedCorrectionStatus,
  findReceivedNotification,
  formatCorrectionStatusBadge,
  formatMultiTaxpayerSummary,
  formatPaymentDateTime,
  resolvePaymentOwnership,
  resolveUnifiedTaxTypeLabel,
  type MaskedTaxpayerIdentity,
  type PaymentOwnershipKind,
  type UnifiedPaymentRow,
} from './unifiedPaymentHelpers';

export {
  collectMaskedTransactionTaxpayers,
  findLinkedCorrectionStatus,
  findReceivedNotification,
  formatCorrectionStatusBadge,
  formatMultiTaxpayerSummary,
  formatPaymentDateTime,
  resolvePaymentOwnership,
  resolveUnifiedTaxTypeLabel,
  type MaskedTaxpayerIdentity,
  type PaymentOwnershipKind,
  type UnifiedPaymentRow,
};

function summarizeTxHead(tx: PaymentTransaction, isBn: boolean): string {
  if (tx.category === 'travel_tax' && tx.travelDetails) {
    const td = tx.travelDetails;
    const count = td.passengers?.length ?? tx.items.length;
    const route = [td.departurePort, td.destination].filter(Boolean).join(' → ');
    const mode = td.travelMode ?? 'Land';
    return isBn ? `ভ্রমণ কর (${mode} · ${route || '—'}) · ${count} জন` : `Travel Tax (${mode} · ${route || '—'}) · ${count} passenger(s)`;
  }
  const first = tx.items[0];
  if (!first) return tx.category.replace(/_/g, ' ');
  const label = `${formatSourceHeadSection(first.headCode)} — ${isBn ? first.headNameBn : first.headNameEn}`;
  if (tx.category === 'gift_tax' && tx.giftDetails) {
    const meta = [tx.giftDetails.giftDate, tx.giftDetails.remarks].filter(Boolean).join(' · ');
    return meta ? `${label} (${meta})` : label;
  }
  return tx.items.length > 1 ? `${label} (+${tx.items.length - 1})` : label;
}

function summarizeTxAy(tx: PaymentTransaction): string {
  const years = Array.from(new Set(tx.items.map((i) => i.assessmentYear).filter(Boolean)));
  return years.length > 0 ? years.join(', ') : '—';
}

export function buildMyPaymentRows(
  transactions: readonly PaymentTransaction[],
  params: { userTin: string; selfAlias?: string | null; corrections: readonly CorrectionRequest[]; isBn: boolean }
): UnifiedPaymentRow[] {
  const { userTin, selfAlias, corrections, isBn } = params;
  return transactions.map((tx) => {
    const zero = isZeroTaxRecord(tx);
    const taxpayers = collectMaskedTransactionTaxpayers(tx, isBn);
    const ownership = resolvePaymentOwnership(tx, userTin, taxpayers, isBn, selfAlias);
    const payerName = tx.taxpayerName || (tx.originMode === 'signed_in' ? '—' : (isBn ? 'ওয়াক-ইন' : 'Walk-In'));
    return {
      id: tx.id,
      reference: tx.transactionRef,
      challanSubtitle: `${formatChallanDisplay(tx.challanNumber, zero, isBn, tx.status)} · ${formatChannelSummary({ paymentChannel: tx.paymentChannel, paymentChannelMode: tx.paymentChannelMode, isZeroTax: zero, isBn })}`,
      facilitatorName: payerName,
      facilitatorTinMasked: maskTinForDisplay(tx.taxpayerTin),
      taxpayers,
      ownershipKind: ownership.kind,
      ownershipLabel: ownership.label,
      assessmentYear: summarizeTxAy(tx),
      taxTypeLabel: resolveUnifiedTaxTypeLabel(tx.items, tx.category, isBn),
      headDetail: summarizeTxHead(tx, isBn),
      allocationAmount: tx.totalAmount,
      allocationSubtext: zero
        ? (isBn ? 'শূন্য-কর মূল্যায়ন' : 'Zero-Tax')
        : ownership.kind === 'combined'
          ? (isBn ? `${tx.items.length}টি বরাদ্দ` : `${tx.items.length} allocations`)
          : undefined,
      createdAt: tx.createdAt,
      dateTimeLabel: formatPaymentDateTime(tx.createdAt, isBn),
      status: tx.status,
      correctionStatus: findLinkedCorrectionStatus(tx, corrections),
      isUnread: false,
      recipientMode: false,
      sourceTransaction: tx,
    };
  });
}

export function buildReceivedPaymentRows(
  entries: readonly ReceivedPaymentEntry[],
  params: {
    scope: string;
    notifications: readonly AppNotification[];
    reports: readonly UnsolicitedPaymentReport[];
    corrections?: readonly CorrectionRequest[];
    isBn: boolean;
  }
): UnifiedPaymentRow[] {
  const { scope, notifications, reports, corrections = [], isBn } = params;
  return entries.map((entry) => {
    const tx = entry.redactedTransaction;
    const notif = findReceivedNotification(entry, notifications);
    const isUnread = notif ? !notif.readAt : true;
    const activeRep = findActiveReportForRef(reports, scope, entry.originalTransactionRef);
    return {
      id: entry.id,
      reference: entry.originalTransactionRef,
      challanSubtitle: `${entry.challanNumber || '—'} · ${entry.paymentChannel}`,
      facilitatorName: entry.payerName,
      facilitatorTinMasked: maskTinForDisplay(entry.payerTin),
      taxpayers: [{ name: entry.payerName, tinMasked: maskTinForDisplay(entry.payerTin), rawTin: entry.payerTin }],
      ownershipKind: 'received',
      ownershipLabel: isBn ? 'প্রাপ্ত পেমেন্ট' : 'Received payment',
      assessmentYear: entry.assessmentYears.join(', ') || '—',
      taxTypeLabel: resolveUnifiedTaxTypeLabel(tx.items, tx.category, isBn),
      headDetail: tx.items.length > 0
        ? tx.items.map((i) => `${formatSourceHeadSection(i.headCode)} — ${isBn ? i.headNameBn : i.headNameEn}`).join(', ')
        : (isBn ? entry.headSummaryBn : entry.headSummaryEn),
      allocationAmount: entry.allocatedAmount,
      allocationSubtext: isBn ? 'আপনার নিশ্চিতকৃত অংশ' : 'Your confirmed share',
      createdAt: entry.createdAt,
      dateTimeLabel: formatPaymentDateTime(entry.createdAt, isBn),
      status: tx.status,
      correctionStatus: findLinkedCorrectionStatus(tx, corrections),
      reportStatusLabel: activeRep ? getUnsolicitedStatusLabel(activeRep.status, isBn) : undefined,
      isUnread,
      recipientMode: true,
      notificationId: notif?.id ?? `notif-recv-${entry.originalTransactionRef}-${entry.recipientTin}`,
      sourceTransaction: tx,
      receivedEntry: entry,
    };
  });
}
