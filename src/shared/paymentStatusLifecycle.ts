import type { Language } from '../types/tax';
import { ALL_TAX_CATALOGUE } from './allTaxCatalogue';
import { TAX_HEADS } from './mockData';

export type CanonicalPaymentStatus =
  | 'RECORDED'
  | 'REQUESTED_FOR_CORRECTION'
  | 'CORRECTION_APPROVED'
  | 'CORRECTION_REJECTED'
  | 'REPORTED'
  | 'REPORT_RESOLVED'
  | 'REPORT_REJECTED';

export const CANONICAL_PAYMENT_STATUS_ORDER: readonly CanonicalPaymentStatus[] = [
  'RECORDED',
  'REQUESTED_FOR_CORRECTION',
  'CORRECTION_APPROVED',
  'CORRECTION_REJECTED',
  'REPORTED',
  'REPORT_RESOLVED',
  'REPORT_REJECTED',
] as const;

const STATUS_LABELS: Record<CanonicalPaymentStatus, { en: string; bn: string }> = {
  RECORDED: { en: 'Recorded', bn: 'নথিভুক্ত' },
  REQUESTED_FOR_CORRECTION: { en: 'Requested for correction', bn: 'সংশোধনের আবেদন' },
  CORRECTION_APPROVED: { en: 'Correction approved', bn: 'সংশোধন অনুমোদিত' },
  CORRECTION_REJECTED: { en: 'Correction rejected', bn: 'সংশোধন প্রত্যাখ্যাত' },
  REPORTED: { en: 'Reported', bn: 'রিপোর্টকৃত' },
  REPORT_RESOLVED: { en: 'Report resolved', bn: 'রিপোর্ট নিষ্পত্তিকৃত' },
  REPORT_REJECTED: { en: 'Report rejected', bn: 'রিপোর্ট প্রত্যাখ্যাত' },
};

export function canonicalPaymentStatusLabel(status: CanonicalPaymentStatus | string, language: Language): string {
  const key = String(status || 'RECORDED').toUpperCase() as CanonicalPaymentStatus;
  const entry = STATUS_LABELS[key];
  if (entry) return language === 'bn' ? entry.bn : entry.en;
  return String(status || (language === 'bn' ? 'নথিভুক্ত' : 'Recorded'));
}

export function isPendingCanonicalStatus(status: CanonicalPaymentStatus | string): boolean {
  const normalized = String(status ?? '').toUpperCase();
  return normalized === 'REQUESTED_FOR_CORRECTION' || normalized === 'REPORTED';
}

export function isReportCaseKind(caseKind: string | null | undefined): boolean {
  return String(caseKind ?? '').toUpperCase().includes('UNSOLICITED');
}

export interface LifecycleCaseLike {
  id?: string | null;
  transactionId?: string | null;
  transactionRef?: string | null;
  challanNumber?: string | null;
  originalTransactionRef?: string | null;
  eventId?: string | null;
  event_id?: string | null;
  recipientEventId?: string | null;
  recipient_event_id?: string | null;
  ticketNumber?: string | null;
  caseKind?: string | null;
  reviewState?: string | null;
  status?: string | null;
  createdAt?: string | null;
  reviewUpdatedAt?: string | null;
  reviewReason?: string | null;
}

export function resolveCaseLifecycleStatus(record: LifecycleCaseLike | null | undefined): CanonicalPaymentStatus {
  if (!record) return 'RECORDED';
  const isReport = isReportCaseKind(record.caseKind) || /^URP-/i.test(String(record.ticketNumber ?? ''));
  const rawState = String(record.reviewState ?? record.status ?? '').trim().toUpperCase();
  if (
    rawState === 'APPROVED' || rawState === 'RESOLVED' || rawState === 'APPLIED' ||
    rawState === 'CORRECTION_APPROVED' || rawState === 'REPORT_RESOLVED'
  ) {
    return isReport ? 'REPORT_RESOLVED' : 'CORRECTION_APPROVED';
  }
  if (
    rawState === 'REJECTED' || rawState === 'DECLINED' ||
    rawState === 'CORRECTION_REJECTED' || rawState === 'REPORT_REJECTED'
  ) {
    return isReport ? 'REPORT_REJECTED' : 'CORRECTION_REJECTED';
  }
  return isReport ? 'REPORTED' : 'REQUESTED_FOR_CORRECTION';
}

export function resolvePaymentLifecycleStatus(cases: readonly LifecycleCaseLike[]): CanonicalPaymentStatus {
  if (!cases.length) return 'RECORDED';
  const sorted = [...cases].sort((a, b) => {
    const aTime = Date.parse(String(a.reviewUpdatedAt ?? a.createdAt ?? '')) || 0;
    const bTime = Date.parse(String(b.reviewUpdatedAt ?? b.createdAt ?? '')) || 0;
    return bTime - aTime;
  });
  return resolveCaseLifecycleStatus(sorted[0]);
}

export function matchLinkedCasesForTransaction<T extends LifecycleCaseLike>(
  cases: readonly T[],
  target: { paymentId?: string | null; reference?: string | null; eventId?: string | null }
): T[] {
  const payId = String(target.paymentId ?? '').trim().toLowerCase();
  const ref = String(target.reference ?? '').trim().toLowerCase();
  const evId = String(target.eventId ?? '').trim().toLowerCase();
  return cases.filter((item) => {
    const itemPayId = String(item.transactionId ?? '').trim().toLowerCase();
    const itemRef = String(item.transactionRef ?? item.originalTransactionRef ?? item.challanNumber ?? '').trim().toLowerCase();
    const itemEventId = String(item.eventId ?? item.event_id ?? item.recipientEventId ?? item.recipient_event_id ?? '').trim().toLowerCase();
    if (payId && itemPayId && itemPayId === payId) return true;
    if (ref && itemRef && itemRef === ref) return true;
    if (evId && itemEventId && itemEventId === evId) return true;
    if (payId && itemRef && itemRef === payId) return true;
    if (ref && itemPayId && itemPayId === ref) return true;
    return false;
  });
}

export interface PaymentStatusHistoryEntry {
  id: string;
  status: CanonicalPaymentStatus;
  title: string;
  occurredAt?: string | null;
  note?: string | null;
  reference?: string | null;
}

export function buildPaymentStatusHistory(
  input: {
    paymentRecordedAt?: string | null;
    paymentReference?: string | null;
    cases?: readonly LifecycleCaseLike[];
  },
  language: Language
): PaymentStatusHistoryEntry[] {
  const tr = (en: string, bn: string) => (language === 'bn' ? bn : en);
  const entries: PaymentStatusHistoryEntry[] = [];
  if (input.paymentRecordedAt || input.paymentReference) {
    entries.push({
      id: `recorded:${input.paymentReference ?? 'payment'}`,
      status: 'RECORDED',
      title: tr('Payment recorded', 'পেমেন্ট নথিভুক্ত হয়েছে'),
      occurredAt: input.paymentRecordedAt ?? null,
      reference: input.paymentReference ?? null,
    });
  }
  for (let i = 0; i < (input.cases?.length ?? 0); i += 1) {
    const item = input.cases![i];
    const isReport = isReportCaseKind(item.caseKind) || /^URP-/i.test(String(item.ticketNumber ?? ''));
    const caseId = String(item.id ?? `case-${i}`);
    const submittedStatus: CanonicalPaymentStatus = isReport ? 'REPORTED' : 'REQUESTED_FOR_CORRECTION';
    entries.push({
      id: `submitted:${caseId}`,
      status: submittedStatus,
      title: isReport
        ? tr('Unsolicited payment report submitted', 'অযাচিত পেমেন্টের রিপোর্ট জমা দেওয়া হয়েছে')
        : tr('Correction request submitted', 'সংশোধনের আবেদন জমা দেওয়া হয়েছে'),
      occurredAt: item.createdAt ?? null,
      reference: item.ticketNumber ?? null,
    });
    const resolvedStatus = resolveCaseLifecycleStatus(item);
    if (!isPendingCanonicalStatus(resolvedStatus)) {
      entries.push({
        id: `decision:${caseId}`,
        status: resolvedStatus,
        title: canonicalPaymentStatusLabel(resolvedStatus, language),
        occurredAt: item.reviewUpdatedAt ?? null,
        note: item.reviewReason ?? null,
      });
    }
  }
  return entries;
}

export function resolveHeadLabelByCode(code: string | null | undefined, language: Language): string {
  const clean = String(code ?? '').trim();
  if (!clean) return '—';
  const match = TAX_HEADS.find((h) => h.code === clean || h.id === clean)
    ?? ALL_TAX_CATALOGUE.find((h) => h.code === clean || h.id === clean);
  return match ? (language === 'bn' ? match.nameBn : match.nameEn) : clean;
}
