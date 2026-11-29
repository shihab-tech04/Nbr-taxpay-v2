import type {
  AccountMockEvent,
  CorrectionRequest,
  PaymentTransaction,
  UnifiedActivityItem,
  UnifiedActivityKind,
  UnsolicitedPaymentReport,
  UnverifiedCorrectionInquiry,
} from '../types/tax';
import { formatCorrectionChanges } from './correctionLogic';
import type { ReceivedPaymentEntry } from './receivedPaymentsLogic';
import { filterUnifiedActivityEntries, isOtherPaidTransaction, summarizeRecipients } from './unifiedActivityHelpers';
import { getUnsolicitedReasonLabel } from './unsolicitedReportsLogic';

export { filterUnifiedActivityEntries };

export function buildUnifiedActivityEntries(params: {
  isAuthenticated: boolean;
  activeScope: string;
  userTin: string;
  userName: string;
  transactions: readonly PaymentTransaction[];
  receivedEntries: readonly ReceivedPaymentEntry[];
  corrections: readonly CorrectionRequest[];
  unsolicitedReports: readonly UnsolicitedPaymentReport[];
  unverifiedInquiries: readonly UnverifiedCorrectionInquiry[];
  accountEvents: readonly AccountMockEvent[];
  isBn: boolean;
}): UnifiedActivityItem[] {
  const {
    isAuthenticated, activeScope, userTin, userName,
    transactions, receivedEntries, corrections, unsolicitedReports, unverifiedInquiries, accountEvents, isBn,
  } = params;
  const items: UnifiedActivityItem[] = [];
  const seen = new Set<string>();
  const pushUnique = (item: UnifiedActivityItem) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    items.push(item);
  };

  for (const tx of transactions) {
    if (tx.ownerScope && tx.ownerScope !== activeScope) continue;
    const otherPaid = isOtherPaidTransaction(tx, userTin);
    const kind: UnifiedActivityKind = otherPaid ? 'other_paid' : 'self_paid';
    const recipient = otherPaid ? summarizeRecipients(tx, isBn) : { name: tx.taxpayerName || userName || 'Walk-In', tin: tx.taxpayerTin || 'Walk-In' };
    pushUnique({
      id: `${kind}:${tx.transactionRef}`,
      kind,
      originalRef: tx.transactionRef,
      secondaryRef: tx.challanNumber || undefined,
      payerName: tx.taxpayerName || (isBn ? 'ওয়াক-ইন' : 'Walk-In'),
      payerTin: tx.taxpayerTin || 'Walk-In',
      recipientName: recipient.name,
      recipientTin: recipient.tin,
      headSummaryEn: tx.items.map((i) => `[${i.headCode}] ${i.headNameEn}`).join(', '),
      headSummaryBn: tx.items.map((i) => `[${i.headCode}] ${i.headNameBn}`).join(', '),
      assessmentYear: [...new Set(tx.items.map((i) => i.assessmentYear).filter(Boolean))].join(', ') || '—',
      allocatedAmount: tx.totalAmount,
      status: tx.status,
      createdAt: tx.createdAt,
      targetRoute: `/history?ref=${encodeURIComponent(tx.transactionRef)}`,
      sourceTransaction: tx,
      recipientMode: false,
    });
  }

  if (isAuthenticated && /^\d{12,13}$/.test(userTin.trim())) {
    for (const rec of receivedEntries) {
      if (rec.recipientTin !== userTin.trim()) continue;
      pushUnique({
        id: `received:${rec.originalTransactionRef}:${rec.recipientTin}`,
        kind: 'received',
        originalRef: rec.originalTransactionRef,
        secondaryRef: rec.challanNumber || undefined,
        payerName: rec.payerName,
        payerTin: rec.payerTin,
        recipientName: userName || rec.recipientTin,
        recipientTin: rec.recipientTin,
        headSummaryEn: rec.headSummaryEn,
        headSummaryBn: rec.headSummaryBn,
        assessmentYear: rec.assessmentYears.join(', ') || '—',
        allocatedAmount: rec.allocatedAmount,
        status: 'Completed',
        createdAt: rec.createdAt,
        targetRoute: `/history?tab=received&ref=${encodeURIComponent(rec.originalTransactionRef)}`,
        sourceTransaction: rec.redactedTransaction,
        recipientMode: true,
      });
    }
    for (const cor of corrections) {
      if (cor.ownerScope && cor.ownerScope !== activeScope) continue;
      pushUnique({
        id: `correction:${cor.id}`,
        kind: 'correction',
        originalRef: cor.challanNumber || cor.transactionRef || cor.id,
        secondaryRef: cor.ticketNumber,
        payerName: userName || userTin,
        payerTin: cor.taxpayerTin || userTin,
        recipientName: userName || userTin,
        recipientTin: cor.taxpayerTin || userTin,
        headSummaryEn: formatCorrectionChanges(cor, false),
        headSummaryBn: formatCorrectionChanges(cor, true),
        assessmentYear: cor.proposedAssessmentYear || cor.currentAssessmentYear || '—',
        allocatedAmount: null,
        status: cor.status,
        createdAt: cor.createdAt.includes('T') ? cor.createdAt : `${cor.createdAt}T09:00:00Z`,
        targetRoute: `/corrections?ticketId=${encodeURIComponent(cor.id)}`,
      });
    }
    for (const rep of unsolicitedReports) {
      if (rep.recipientScope !== activeScope) continue;
      pushUnique({
        id: `unsolicited:${rep.id}`,
        kind: 'unsolicited',
        originalRef: rep.originalTransactionRef,
        secondaryRef: rep.ticketNumber,
        payerName: rep.payerName,
        payerTin: rep.payerTin,
        recipientName: userName || rep.recipientTin,
        recipientTin: rep.recipientTin,
        headSummaryEn: getUnsolicitedReasonLabel(rep.reason, 'en'),
        headSummaryBn: getUnsolicitedReasonLabel(rep.reason, 'bn'),
        assessmentYear: '—',
        allocatedAmount: rep.allocatedAmount,
        status: rep.status,
        createdAt: rep.createdAt,
        targetRoute: `/history?tab=received&ref=${encodeURIComponent(rep.originalTransactionRef)}`,
      });
    }
    for (const evt of accountEvents) {
      if (evt.ownerScope !== activeScope) continue;
      pushUnique({
        id: `account_event:${evt.id}`,
        kind: 'account_event',
        originalRef: evt.sourceRef,
        payerName: 'NBR Citizen Registry',
        payerTin: userTin,
        recipientName: userName || userTin,
        recipientTin: userTin,
        headSummaryEn: evt.titleEn,
        headSummaryBn: evt.titleBn,
        assessmentYear: '—',
        allocatedAmount: null,
        status: evt.status,
        createdAt: evt.createdAt,
        targetRoute: evt.targetRoute,
      });
    }
  }

  for (const inq of unverifiedInquiries) {
    if (inq.ownerScope !== activeScope) continue;
    pushUnique({
      id: `inquiry:${inq.id}`,
      kind: 'inquiry',
      originalRef: inq.originalReference,
      secondaryRef: inq.ticketNumber,
      payerName: userName || 'Walk-In',
      payerTin: userTin || 'Walk-In',
      recipientName: '—',
      recipientTin: '—',
      headSummaryEn: inq.reason,
      headSummaryBn: inq.reason,
      assessmentYear: '—',
      allocatedAmount: null,
      status: inq.status,
      createdAt: inq.createdAt.includes('T') ? inq.createdAt : `${inq.createdAt}T08:00:00Z`,
      targetRoute: '/corrections',
    });
  }
  return items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
