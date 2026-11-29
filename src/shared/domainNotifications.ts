import type { AccountMockEvent, AppNotification, CorrectionRequest, PaymentDraft, PaymentTransaction, UnsolicitedPaymentReport } from '../types/tax';
import { PUBLIC_PREVIEW } from './previewMode';
import { getReceivedPaymentsForTin, type ReceivedPaymentEntry } from './receivedPaymentsLogic';
import type { ScopedDomainData } from './scopedDomainSeeds';

export function sortNotificationsNewest(items: AppNotification[]): AppNotification[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function buildPaymentNotification(scope: string, tx: PaymentTransaction): AppNotification {
  const firstItem = tx.items[0];
  const isZero = (tx.category === 'travel_tax' || tx.category === 'gift_tax') && tx.totalAmount === 0;
  const isPending = !isZero && tx.status === 'Pending';
  const channelText = tx.paymentChannelMode ? `${tx.paymentChannelMode} · ${tx.paymentChannel}` : tx.paymentChannel;
  return {
    id: `notif-${tx.id}`,
    ownerScope: scope,
    kind: 'payment',
    titleEn: isZero
      ? `Zero-Tax ${tx.category === 'travel_tax' ? 'Travel ' : tx.category === 'gift_tax' ? 'Gift ' : ''}Assessment (${tx.transactionRef})`
      : isPending
        ? `OTC Deposit Pending Confirmation (${tx.transactionRef})`
        : `Sample Payment Recorded (${tx.transactionRef})`,
    titleBn: isZero
      ? `শূন্য-কর ${tx.category === 'travel_tax' ? 'ভ্রমণ ' : tx.category === 'gift_tax' ? 'দান ' : ''}মূল্যায়ন সম্পন্ন (${tx.transactionRef})`
      : isPending
        ? `ওটিসি জমা নিশ্চিতকরণের অপেক্ষায় (${tx.transactionRef})`
        : `নমুনা পেমেন্ট সংরক্ষিত হয়েছে (${tx.transactionRef})`,
    bodyEn: isZero
      ? `${firstItem?.headNameEn ?? tx.category} completed without online payment or official challan.`
      : isPending
        ? `${firstItem?.headNameEn ?? tx.category} — ৳ ${tx.totalAmount.toLocaleString()} via ${channelText}. Payment remains Pending until bank counter confirmation.`
        : `${firstItem?.headNameEn ?? tx.category} — ৳ ${tx.totalAmount.toLocaleString()} via ${channelText}.`,
    bodyBn: isZero
      ? `${firstItem?.headNameBn ?? tx.category} অনলাইন পেমেন্ট বা সরকারি চালান ছাড়াই সম্পন্ন হয়েছে।`
      : isPending
        ? `${firstItem?.headNameBn ?? tx.category} — ৳ ${tx.totalAmount.toLocaleString()} (${channelText})। ব্যাংক কাউন্টার থেকে নিশ্চিত না হওয়া পর্যন্ত পেমেন্ট অপেক্ষমাণ থাকবে।`
        : `${firstItem?.headNameBn ?? tx.category} — ৳ ${tx.totalAmount.toLocaleString()} (${channelText})।`,
    createdAt: tx.createdAt,
    targetRoute: `/history?ref=${encodeURIComponent(tx.transactionRef)}`,
    targetRef: tx.transactionRef,
    amount: tx.totalAmount,
    headLabel: firstItem ? `${firstItem.headCode} · ${firstItem.headNameEn}` : undefined,
    assessmentYear: firstItem?.assessmentYear,
  };
}

export function buildRecipientNotification(scope: string, entry: ReceivedPaymentEntry): AppNotification {
  const ayText = entry.assessmentYears.join(', ') || '—';
  return {
    id: `notif-recv-${entry.originalTransactionRef}-${entry.recipientTin}`,
    ownerScope: scope,
    kind: 'recipient',
    titleEn: `Payment Received from ${entry.payerName} (${entry.originalTransactionRef})`,
    titleBn: `${entry.payerName}-এর কাছ থেকে পেমেন্ট প্রাপ্তি (${entry.originalTransactionRef})`,
    bodyEn: `Allocated: ৳ ${entry.allocatedAmount.toLocaleString()} · Head: ${entry.headSummaryEn} · AY ${ayText} · Ref: ${entry.originalTransactionRef}`,
    bodyBn: `বরাদ্দকৃত পরিমাণ: ৳ ${entry.allocatedAmount.toLocaleString()} · খাত: ${entry.headSummaryBn} · কর বর্ষ ${ayText} · রেফ: ${entry.originalTransactionRef}`,
    createdAt: entry.createdAt,
    targetRoute: `/history?tab=received&ref=${encodeURIComponent(entry.originalTransactionRef)}`,
    targetRef: entry.originalTransactionRef,
    amount: entry.allocatedAmount,
    headLabel: entry.headSummaryEn,
    assessmentYear: entry.assessmentYears[0],
  };
}

export function buildDraftNotification(scope: string, draft: PaymentDraft): AppNotification {
  const first = draft.items[0];
  const total = draft.items.reduce((sum, item) => sum + item.amount, 0);
  return {
    id: `notif-${draft.id}`,
    ownerScope: scope,
    kind: 'draft',
    titleEn: `Tax Draft Saved (${draft.title})`,
    titleBn: `কর খসড়া সংরক্ষিত হয়েছে (${draft.title})`,
    bodyEn: `${draft.items.length} item(s) · ৳ ${total.toLocaleString()} saved to resume later.`,
    bodyBn: `${draft.items.length}টি আইটেম · ৳ ${total.toLocaleString()} পরবর্তীতে সম্পন্ন করার জন্য সংরক্ষিত।`,
    createdAt: new Date().toISOString(),
    targetRoute: `/drafts?draftId=${encodeURIComponent(draft.id)}`,
    targetRef: draft.id,
    amount: total,
    assessmentYear: first?.assessmentYear,
  };
}

export function buildCorrectionNotification(scope: string, correction: CorrectionRequest): AppNotification {
  const createdIso = correction.createdAt.includes('T') ? correction.createdAt : `${correction.createdAt}T09:00:00Z`;
  return {
    id: `notif-${correction.id}`,
    ownerScope: scope,
    kind: 'correction',
    titleEn: `Correction Submitted (${correction.ticketNumber ?? correction.challanNumber})`,
    titleBn: `সংশোধনের আবেদন জমা হয়েছে (${correction.ticketNumber ?? correction.challanNumber})`,
    bodyEn: `${correction.reason} — status: ${correction.status}.`,
    bodyBn: `${correction.reason} — অবস্থা: ${correction.status}।`,
    createdAt: createdIso,
    targetRoute: `/corrections?ticketId=${encodeURIComponent(correction.id)}`,
    targetRef: correction.ticketNumber ?? correction.challanNumber,
  };
}

export function buildUnsolicitedReportNotification(scope: string, report: UnsolicitedPaymentReport): AppNotification {
  return {
    id: `notif-${report.id}`,
    ownerScope: scope,
    kind: 'unsolicited',
    titleEn: `Unsolicited Payment Reported (${report.ticketNumber})`,
    titleBn: `অযাচিত পেমেন্ট প্রতিবেদন দাখিল (${report.ticketNumber})`,
    bodyEn: `Ref ${report.originalTransactionRef} (${report.payerName}) — ৳ ${report.allocatedAmount.toLocaleString()} logged with status ${report.status}.`,
    bodyBn: `রেফ ${report.originalTransactionRef} (${report.payerName}) — ৳ ${report.allocatedAmount.toLocaleString()} প্রতিবেদন নথিভুক্ত হয়েছে (${report.status})।`,
    createdAt: report.createdAt,
    targetRoute: `/history?tab=received&ref=${encodeURIComponent(report.originalTransactionRef)}`,
    targetRef: report.originalTransactionRef,
    amount: report.allocatedAmount,
  };
}

export function buildAccountEventNotification(scope: string, evt: AccountMockEvent): AppNotification {
  return {
    id: `notif-evt-${evt.id}`,
    ownerScope: scope,
    kind: 'system',
    titleEn: evt.titleEn,
    titleBn: evt.titleBn,
    bodyEn: evt.summaryEn,
    bodyBn: evt.summaryBn,
    createdAt: evt.createdAt,
    targetRoute: evt.targetRoute,
    targetRef: evt.sourceRef,
  };
}

export function prependScopedNotification(existing: AppNotification[], next: AppNotification): AppNotification[] {
  return sortNotificationsNewest([next, ...existing.filter((item) => item.id !== next.id)]);
}

export function reconcileScopedNotifications(
  scope: string,
  data: ScopedDomainData,
  userTin: string,
  userName: string,
  isPreview = PUBLIC_PREVIEW
): AppNotification[] {
  if (isPreview || scope === 'walkin' || !/^\d{12,13}$/.test(userTin.trim())) return [];
  const base = data.notifications.filter((n) => n.ownerScope === scope);
  const seenIds = new Set(base.map((n) => n.id));
  const seenRefs = new Set(base.filter((n) => n.targetRef).map((n) => `${n.kind}:${n.targetRef}`));
  const additions: AppNotification[] = [];
  const pushOnce = (notif: AppNotification, altRef?: string) => {
    const key = notif.targetRef ? `${notif.kind}:${notif.targetRef}` : '';
    const altKey = altRef ? `${notif.kind}:${altRef}` : '';
    if (seenIds.has(notif.id) || (key && seenRefs.has(key)) || (altKey && seenRefs.has(altKey))) return;
    seenIds.add(notif.id);
    if (key) seenRefs.add(key);
    additions.push(notif);
  };

  for (const tx of data.transactions) if (tx.status === 'Completed') pushOnce(buildPaymentNotification(scope, tx));
  for (const entry of getReceivedPaymentsForTin(userTin, userName, isPreview)) {
    const rn = buildRecipientNotification(scope, entry);
    if (!seenIds.has(rn.id)) {
      seenIds.add(rn.id);
      additions.push(rn);
    }
  }
  for (const corr of data.corrections) pushOnce(buildCorrectionNotification(scope, corr), corr.challanNumber);
  for (const rep of data.unsolicitedReports ?? []) pushOnce(buildUnsolicitedReportNotification(scope, rep));
  for (const evt of data.accountEvents ?? []) pushOnce(buildAccountEventNotification(scope, evt));
  return sortNotificationsNewest([...base, ...additions]);
}
