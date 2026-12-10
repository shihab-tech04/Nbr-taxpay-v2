import type { PaymentTransaction } from '../../types/tax';
import type { TaxAccountEvent } from './historyLedgerTypes';
import { resolveTransactionRecordedTaxType } from './ledgerRecordedTaxType';

export function projectTransactionEvents(
  tx: PaymentTransaction,
  activeScope: string,
  isBn: boolean,
  pushUnique: (evt: TaxAccountEvent) => void
): void {
  if (tx.ownerScope && tx.ownerScope !== activeScope) return;
  const lang = isBn ? 'bn' : 'en';
  const channel = tx.paymentChannelMode ? `${tx.paymentChannelMode} · ${tx.paymentChannel}` : tx.paymentChannel;

  const ayMap = new Map<string, { amountMinor: number; heads: string[]; items: typeof tx.items }>();
  for (const item of tx.items) {
    const ay = item.assessmentYear?.trim() || '—';
    const existing = ayMap.get(ay) || { amountMinor: 0, heads: [], items: [] };
    existing.amountMinor += Math.round(item.amount * 100);
    existing.items.push(item);
    const headLabel = `[${item.headCode}] ${isBn ? item.headNameBn : item.headNameEn}`;
    if (!existing.heads.includes(headLabel)) existing.heads.push(headLabel);
    ayMap.set(ay, existing);
  }

  const totalItemsMinor = Array.from(ayMap.values()).reduce((sum, v) => sum + v.amountMinor, 0);
  const txTotalMinor = Math.round(tx.totalAmount * 100);
  const useAySplit = ayMap.size > 0 && totalItemsMinor === txTotalMinor;

  const resolveTargetTaxpayer = (items: readonly (typeof tx.items)[number][]) => {
    const first = items.find((i) => i.taxpayerName?.trim() || i.taxpayerTin?.trim());
    return {
      taxpayerName:
        first?.taxpayerName?.trim() ||
        tx.giftDetails?.doneeName?.trim() ||
        tx.beneficiaryName?.trim() ||
        tx.taxpayerName?.trim() ||
        undefined,
      taxpayerTin:
        first?.taxpayerTin?.trim() ||
        tx.giftDetails?.doneeTin?.trim() ||
        tx.beneficiaryTin?.trim() ||
        tx.taxpayerTin?.trim() ||
        null,
    };
  };

  if (useAySplit) {
    for (const [ay, data] of ayMap.entries()) {
      const note = [...new Set([...data.items.map((i) => i.remarks?.trim()), tx.remarks?.trim()].filter((v): v is string => Boolean(v)))].join('\n');
      const target = resolveTargetTaxpayer(data.items);
      pushUnique({
        id: `evt-tx-${tx.id}-${ay}`,
        occurredAt: tx.createdAt,
        code: tx.status === 'Pending' ? 'PAYMENT_PENDING_CONFIRMATION' : 'PAYMENT_RECORDED',
        title: isBn ? `পেমেন্ট রেকর্ড (${tx.transactionRef})` : `Payment recorded (${tx.transactionRef})`,
        assessmentYear: ay,
        taxType: resolveTransactionRecordedTaxType(data.items, tx.category, lang),
        component: data.heads.join(', ') || tx.category,
        amountMinor: data.amountMinor,
        effectMinor: null,
        balanceAfterMinor: null,
        actor: tx.taxpayerName || (isBn ? 'করদাতা' : 'Taxpayer'),
        source: `Sohojkor · ${channel}`,
        payerName: tx.taxpayerName?.trim() || undefined,
        payerTin: tx.taxpayerTin?.trim() || null,
        taxpayerName: target.taxpayerName,
        taxpayerTin: target.taxpayerTin,
        creditEvidenceStatus: 'RECORDED_ONLY',
        taxEventId: tx.id,
        paymentId: tx.id,
        challanNo: tx.challanNumber || undefined,
        reference: tx.transactionRef,
        status: tx.status,
        reason: note || undefined,
      });
    }
  } else {
    const heads = tx.items.map((i) => `[${i.headCode}] ${isBn ? i.headNameBn : i.headNameEn}`).join(', ');
    const uniqueYears = [...new Set(tx.items.map((i) => i.assessmentYear?.trim()).filter(Boolean))];
    const singleOrUnallocatedYear = uniqueYears.length === 1 ? uniqueYears[0] : '—';
    const note = [...new Set([...tx.items.map((i) => i.remarks?.trim()), tx.remarks?.trim()].filter((v): v is string => Boolean(v)))].join('\n');
    const target = resolveTargetTaxpayer(tx.items);
    pushUnique({
      id: `evt-tx-${tx.id}`,
      occurredAt: tx.createdAt,
      code: tx.status === 'Pending' ? 'PAYMENT_PENDING_CONFIRMATION' : 'PAYMENT_RECORDED',
      title: isBn ? `পেমেন্ট রেকর্ড (${tx.transactionRef})` : `Payment recorded (${tx.transactionRef})`,
      assessmentYear: singleOrUnallocatedYear,
      taxType: resolveTransactionRecordedTaxType(tx.items, tx.category, lang),
      component: heads || tx.category,
      amountMinor: txTotalMinor,
      effectMinor: null,
      balanceAfterMinor: null,
      actor: tx.taxpayerName || (isBn ? 'করদাতা' : 'Taxpayer'),
      source: `Sohojkor · ${channel}`,
      payerName: tx.taxpayerName?.trim() || undefined,
      payerTin: tx.taxpayerTin?.trim() || null,
      taxpayerName: target.taxpayerName,
      taxpayerTin: target.taxpayerTin,
      creditEvidenceStatus: 'RECORDED_ONLY',
      taxEventId: tx.id,
      paymentId: tx.id,
      challanNo: tx.challanNumber || undefined,
      reference: tx.transactionRef,
      status: tx.status,
      reason: note || undefined,
    });
  }
}

export function projectReceivedAllocationEvents(
  entry: {
    originalTransactionRef: string;
    payerName: string;
    payerTin?: string;
    recipientName?: string;
    recipientTin: string;
    allocatedAmount: number;
    headSummaryEn: string;
    headSummaryBn: string;
    assessmentYears: string[];
    createdAt: string;
    challanNumber: string;
    redactedTransaction: PaymentTransaction;
  },
  isBn: boolean,
  pushUnique: (evt: TaxAccountEvent) => void
): void {
  const lang = isBn ? 'bn' : 'en';
  const ayMap = new Map<string, { amountMinor: number; heads: string[]; items: typeof entry.redactedTransaction.items }>();
  for (const item of entry.redactedTransaction.items) {
    const ay = item.assessmentYear?.trim() || '—';
    const bucket = ayMap.get(ay) || { amountMinor: 0, heads: [], items: [] };
    bucket.amountMinor += Math.round(item.amount * 100);
    bucket.items.push(item);
    const headLabel = `[${item.headCode}] ${isBn ? item.headNameBn : item.headNameEn}`;
    if (!bucket.heads.includes(headLabel)) bucket.heads.push(headLabel);
    ayMap.set(ay, bucket);
  }
  const recipientName = entry.recipientName || entry.redactedTransaction.items[0]?.taxpayerName || undefined;
  const totalItemsMinor = Array.from(ayMap.values()).reduce((sum, b) => sum + b.amountMinor, 0);
  const allocMinor = Math.round(entry.allocatedAmount * 100);
  if (ayMap.size > 0 && totalItemsMinor === allocMinor) {
    for (const [ay, data] of ayMap.entries()) {
      pushUnique({
        id: `evt-recv-${entry.originalTransactionRef}-${entry.recipientTin}-${ay}`,
        occurredAt: entry.createdAt,
        code: 'RECIPIENT_ALLOCATION_RECORDED',
        title: isBn ? `প্রাপ্ত বরাদ্দ (${entry.payerName})` : `Received allocation (${entry.payerName})`,
        assessmentYear: ay,
        taxType: resolveTransactionRecordedTaxType(data.items, entry.redactedTransaction.category, lang),
        component: data.heads.join(', ') || (isBn ? entry.headSummaryBn : entry.headSummaryEn),
        amountMinor: data.amountMinor,
        effectMinor: null,
        balanceAfterMinor: null,
        actor: entry.payerName,
        source: 'Sohojkor · Recipient Allocation',
        payerName: entry.payerName,
        payerTin: entry.payerTin?.trim() || null,
        taxpayerName: recipientName,
        taxpayerTin: entry.recipientTin,
        creditEvidenceStatus: 'RECORDED_ONLY',
        challanNo: entry.challanNumber || undefined,
        reference: entry.originalTransactionRef,
        status: entry.redactedTransaction.status,
      });
    }
  } else {
    const singleOrFallbackYear = entry.assessmentYears.length === 1 ? entry.assessmentYears[0] : '—';
    pushUnique({
      id: `evt-recv-${entry.originalTransactionRef}-${entry.recipientTin}`,
      occurredAt: entry.createdAt,
      code: 'RECIPIENT_ALLOCATION_RECORDED',
      title: isBn ? `প্রাপ্ত বরাদ্দ (${entry.payerName})` : `Received allocation (${entry.payerName})`,
      assessmentYear: singleOrFallbackYear,
      taxType: resolveTransactionRecordedTaxType(entry.redactedTransaction.items, entry.redactedTransaction.category, lang),
      component: isBn ? entry.headSummaryBn : entry.headSummaryEn,
      amountMinor: allocMinor,
      effectMinor: null,
      balanceAfterMinor: null,
      actor: entry.payerName,
      source: 'Sohojkor · Recipient Allocation',
      payerName: entry.payerName,
      payerTin: entry.payerTin?.trim() || null,
      taxpayerName: recipientName,
      taxpayerTin: entry.recipientTin,
      creditEvidenceStatus: 'RECORDED_ONLY',
      challanNo: entry.challanNumber || undefined,
      reference: entry.originalTransactionRef,
      status: entry.redactedTransaction.status,
    });
  }
}
