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

  const ayMap = new Map<string, { amount: number; heads: string[]; items: typeof tx.items }>();
  for (const item of tx.items) {
    const ay = item.assessmentYear || '—';
    const existing = ayMap.get(ay) || { amount: 0, heads: [], items: [] };
    existing.amount += item.amount;
    existing.items.push(item);
    const headLabel = `[${item.headCode}] ${isBn ? item.headNameBn : item.headNameEn}`;
    if (!existing.heads.includes(headLabel)) existing.heads.push(headLabel);
    ayMap.set(ay, existing);
  }

  const totalFromItems = Array.from(ayMap.values()).reduce((sum, v) => sum + v.amount, 0);
  const useAySplit = ayMap.size > 0 && Math.abs(totalFromItems - tx.totalAmount) < 0.01;

  if (useAySplit) {
    for (const [ay, data] of ayMap.entries()) {
      const note = data.items.map((i) => i.remarks?.trim()).filter(Boolean).join('\n');
      pushUnique({
        id: `evt-tx-${tx.id}-${ay}`,
        occurredAt: tx.createdAt,
        code: tx.status === 'Pending' ? 'PAYMENT_PENDING_CONFIRMATION' : 'PAYMENT_RECORDED',
        title: isBn ? `পেমেন্ট রেকর্ড (${tx.transactionRef})` : `Payment recorded (${tx.transactionRef})`,
        assessmentYear: ay,
        taxType: resolveTransactionRecordedTaxType(data.items, tx.category, lang),
        component: data.heads.join(', ') || tx.category,
        amountMinor: Math.round(data.amount * 100),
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
  } else {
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
}
