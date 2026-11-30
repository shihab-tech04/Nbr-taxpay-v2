import type { AccountMockEvent, CorrectionRequest, PaymentTransaction, UnsolicitedPaymentReport } from '../../types/tax';
import { isDateWithinInclusiveRange } from '../../design-system/dates/dateUtils';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import { getUnsolicitedReasonLabel } from '../../shared/unsolicitedReportsLogic';
import { escapeCsvCell } from './historyExport';
import { ledgerEventClass, matchesFinancialFilter, type FinancialLedgerFilter, type LedgerEventCategory, type TaxAccountEvent } from './historyLedgerTypes';
import { resolveTransactionRecordedTaxType } from './ledgerRecordedTaxType';

export interface LedgerFilterInput {
  year: string;
  category: LedgerEventCategory;
  sourceFilter: string;
  search: string;
  financialCategory?: FinancialLedgerFilter;
  taxTypeFilter?: string;
  headFilter?: string;
  fromDate?: string;
  toDate?: string;
}

export function projectCitizenLedgerEvents(params: {
  isAuthenticated: boolean;
  activeScope: string;
  userTin: string;
  userName: string;
  transactions: readonly PaymentTransaction[];
  receivedEntries: readonly ReceivedPaymentEntry[];
  corrections: readonly CorrectionRequest[];
  unsolicitedReports: readonly UnsolicitedPaymentReport[];
  accountEvents: readonly AccountMockEvent[];
  isBn: boolean;
}): TaxAccountEvent[] {
  const { isAuthenticated, activeScope, userTin, userName, transactions, receivedEntries, corrections, unsolicitedReports, accountEvents, isBn } = params;
  const lang = isBn ? 'bn' : 'en';
  const events: TaxAccountEvent[] = [];
  const seen = new Set<string>();
  const pushUnique = (evt: TaxAccountEvent) => { if (!seen.has(evt.id)) { seen.add(evt.id); events.push(evt); } };

  for (const tx of transactions) {
    if (tx.ownerScope && tx.ownerScope !== activeScope) continue;
    const channel = tx.paymentChannelMode ? `${tx.paymentChannelMode} · ${tx.paymentChannel}` : tx.paymentChannel;
    const heads = tx.items.map((i) => `[${i.headCode}] ${isBn ? i.headNameBn : i.headNameEn}`).join(', ');
    const years = [...new Set(tx.items.map((i) => i.assessmentYear).filter(Boolean))].join(', ') || '—';
    const note = tx.items.map((i) => i.remarks?.trim()).filter(Boolean).join('\n');
    pushUnique({
      id: `evt-tx-${tx.id}`,
      occurredAt: tx.createdAt,
      code: tx.status === 'Pending' ? 'PAYMENT_PENDING_CONFIRMATION' : 'PAYMENT_RECORDED',
      title: isBn ? `পেমেন্ট রেকর্ড (${tx.transactionRef})` : `Payment recorded (${tx.transactionRef})`,
      assessmentYear: years,
      taxType: resolveTransactionRecordedTaxType(tx.items, tx.category, lang),
      component: heads || tx.category,
      amountMinor: Math.round(tx.totalAmount * 100),
      effectMinor: null,
      balanceAfterMinor: null,
      actor: tx.taxpayerName || (isBn ? 'করদাতা' : 'Taxpayer'),
      source: `Sohojkor · ${channel}`,
      creditEvidenceStatus: 'RECORDED_ONLY',
      taxEventId: tx.id,
      paymentId: tx.id,
      challanNo: tx.challanNumber || undefined,
      reference: tx.transactionRef,
      status: tx.status,
      reason: note || undefined,
    });
  }

  if (isAuthenticated && /^\d{12,13}$/.test(userTin.trim())) {
    for (const entry of receivedEntries) {
      if (entry.recipientTin !== userTin.trim()) continue;
      pushUnique({
        id: `evt-recv-${entry.originalTransactionRef}-${entry.recipientTin}`,
        occurredAt: entry.createdAt,
        code: 'RECIPIENT_ALLOCATION_RECORDED',
        title: isBn ? `প্রাপ্ত বরাদ্দ (${entry.payerName})` : `Received allocation (${entry.payerName})`,
        assessmentYear: entry.assessmentYears.join(', ') || '—',
        taxType: resolveTransactionRecordedTaxType(entry.redactedTransaction.items, entry.redactedTransaction.category, lang),
        component: isBn ? entry.headSummaryBn : entry.headSummaryEn,
        amountMinor: Math.round(entry.allocatedAmount * 100),
        effectMinor: null,
        balanceAfterMinor: null,
        actor: entry.payerName,
        source: 'Sohojkor · Recipient Allocation',
        creditEvidenceStatus: 'RECORDED_ONLY',
        challanNo: entry.challanNumber || undefined,
        reference: entry.originalTransactionRef,
        status: entry.redactedTransaction.status,
      });
    }

    for (const cor of corrections) {
      if (cor.ownerScope && cor.ownerScope !== activeScope) continue;
      pushUnique({
        id: `evt-cor-${cor.id}`,
        occurredAt: cor.createdAt.includes('T') ? cor.createdAt : `${cor.createdAt}T09:00:00Z`,
        code: 'CORRECTION_REQUEST',
        title: isBn ? `চালান সংশোধন অনুরোধ (${cor.ticketNumber ?? cor.challanNumber})` : `Challan correction (${cor.ticketNumber ?? cor.challanNumber})`,
        assessmentYear: cor.proposedAssessmentYear || cor.currentAssessmentYear || '—',
        component: cor.currentHeadName || cor.reason,
        amountMinor: null,
        effectMinor: null,
        balanceAfterMinor: null,
        actor: userName || cor.taxpayerTin || userTin,
        source: 'Sohojkor · Correction Inquiry',
        reference: cor.ticketNumber ?? cor.challanNumber,
        challanNo: cor.challanNumber || undefined,
        status: cor.status,
        reason: cor.description || cor.reason,
      });
    }

    for (const rep of unsolicitedReports) {
      if (rep.recipientScope !== activeScope) continue;
      pushUnique({
        id: `evt-uns-${rep.id}`,
        occurredAt: rep.createdAt,
        code: 'DISPUTE_REPORTED',
        title: isBn ? `অযাচিত পেমেন্ট প্রতিবেদন (${rep.ticketNumber})` : `Unsolicited payment report (${rep.ticketNumber})`,
        assessmentYear: '—',
        component: getUnsolicitedReasonLabel(rep.reason, isBn),
        amountMinor: Math.round(rep.allocatedAmount * 100),
        effectMinor: null,
        balanceAfterMinor: null,
        actor: userName || rep.recipientTin,
        source: 'Sohojkor · Recipient Report',
        reference: rep.ticketNumber,
        challanNo: rep.challanNumber || undefined,
        status: rep.status,
        reason: rep.details || undefined,
        linkedReferences: [rep.originalTransactionRef, rep.ticketNumber],
      });
    }

    for (const evt of accountEvents) {
      if (evt.ownerScope !== activeScope) continue;
      pushUnique({
        id: `evt-ext-${evt.id}`,
        occurredAt: evt.createdAt,
        code: 'EXTERNAL_REGISTRY_EVENT',
        title: isBn ? evt.titleBn : evt.titleEn,
        assessmentYear: '—',
        component: isBn ? evt.summaryBn : evt.summaryEn,
        amountMinor: null,
        effectMinor: null,
        balanceAfterMinor: null,
        actor: 'NBR Citizen Registry',
        source: 'e-TIN / External Registry',
        sourceCode: 'ETIN_EXTERNAL',
        creditEvidenceStatus: 'RECORDED_ONLY',
        reference: evt.sourceRef,
        status: evt.status,
      });
    }
  }

  return events.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.id.localeCompare(a.id));
}

export function filterLedgerEvents(events: readonly TaxAccountEvent[], filter: LedgerFilterInput): TaxAccountEvent[] {
  const q = filter.search.trim().toLocaleLowerCase();
  const hasDateBounds = Boolean(filter.fromDate || filter.toDate);
  return events
    .filter((e) => {
      if (filter.year !== 'all' && e.assessmentYear !== filter.year) return false;
      if (filter.financialCategory !== undefined) {
        if (!matchesFinancialFilter(e, filter.financialCategory)) return false;
      } else if (filter.category !== 'all' && ledgerEventClass(e.code) !== filter.category) {
        return false;
      }
      if (filter.sourceFilter !== 'all') {
        if (filter.sourceFilter === 'SOHOJKOR' && e.sourceCode) return false;
        if (filter.sourceFilter !== 'SOHOJKOR' && e.sourceCode !== filter.sourceFilter) return false;
      }
      if (filter.taxTypeFilter && filter.taxTypeFilter !== 'all' && (e.taxType ?? '') !== filter.taxTypeFilter) return false;
      if (filter.headFilter && filter.headFilter !== 'all' && e.component !== filter.headFilter) return false;
      if (hasDateBounds && !isDateWithinInclusiveRange(e.occurredAt, { from: filter.fromDate ?? '', to: filter.toDate ?? '' })) return false;
      if (!q) return true;
      const haystack = `${e.title} ${e.taxType ?? ''} ${e.reference ?? ''} ${e.taxEventId ?? ''} ${e.id} ${e.component} ${e.source} ${e.dhara ?? ''} ${e.challanNo ?? ''}`;
      return haystack.toLocaleLowerCase().includes(q);
    })
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.id.localeCompare(a.id));
}

export function buildLedgerCsv(events: readonly TaxAccountEvent[]): string {
  const headers = ['Date', 'Source', 'Dhara', 'Assessment year', 'Tax type', 'Tax head', 'Event', 'Source status', 'Recorded amount (paisa)', 'Confirmed credit effect (paisa)', 'Challan', 'Reference', 'Credit evidence'];
  const lines = events.map((e) =>
    [e.occurredAt, e.source, e.dhara ?? '', e.assessmentYear, e.taxType ?? '', e.component, e.code, e.status ?? '', e.creditEvidenceStatus === 'OFFICIAL_POSTING' ? '' : (e.amountMinor ?? ''), e.effectMinor ?? '', e.challanNo ?? '', e.reference ?? '', e.creditEvidenceStatus ?? '']
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.map(escapeCsvCell).join(','), ...lines].join('\n');
}
