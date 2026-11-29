import { formatBeneficiaryDisplayTag, resolveBeneficiaryTagKey } from '../../shared/beneficiaryUtils';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import type { Beneficiary, PaymentTransaction } from '../../types/tax';

export interface HistoryTagEntry {
  key: string;
  label: string;
}

export function formatTxBeneficiarySummary(tx: PaymentTransaction, isBn: boolean): string {
  if (tx.category === 'gift_tax' && tx.giftDetails) {
    const g = tx.giftDetails;
    return `${isBn ? 'মাধ্যমে' : 'Through'}: ${g.throughName} (${g.throughTin}) · ${g.relationshipTag}`;
  }
  if (tx.beneficiaryTin || tx.beneficiaryName) {
    return `${tx.beneficiaryName || (isBn ? 'প্রাপক' : 'Beneficiary')}${tx.beneficiaryTin ? ` (${tx.beneficiaryTin})` : ''}`;
  }
  const extraTins = Array.from(
    new Set(
      tx.items
        .map((i) => i.taxpayerTin?.trim())
        .filter((tin): tin is string => Boolean(tin && tin !== tx.taxpayerTin))
    )
  );
  if (extraTins.length === 1) {
    const match = tx.items.find((i) => i.taxpayerTin === extraTins[0]);
    return `${match?.taxpayerName || extraTins[0]} (${extraTins[0]})`;
  }
  if (extraTins.length > 1) {
    return isBn ? `${extraTins.length}জন করদাতা` : `${extraTins.length} taxpayers`;
  }
  return isBn ? 'নিজস্ব / প্রযোজ্য নয়' : 'Self / —';
}

export function formatTxHeadSummary(tx: PaymentTransaction, isBn: boolean): string {
  if (tx.category === 'travel_tax' && tx.travelDetails) {
    const td = tx.travelDetails;
    const count = td.passengers?.length ?? tx.items.length;
    const route = [td.departurePort, td.destination].filter(Boolean).join(' → ');
    const mode = td.travelMode ?? 'Land';
    if (isBn) return `ভ্রমণ কর (Travel Tax · ${mode} · ${route || '—'}) · ${count} জন`;
    return `Travel Tax (${mode} · ${route || '—'}) · ${count} passenger(s)`;
  }
  const first = tx.items[0];
  if (!first) return tx.category.replace(/_/g, ' ');
  const label = `[${first.headCode}] ${isBn ? first.headNameBn : first.headNameEn}`;
  if (tx.category === 'gift_tax' && tx.giftDetails) {
    const meta = [tx.giftDetails.giftDate, tx.giftDetails.remarks].filter(Boolean).join(' · ');
    return meta ? `${label} (${meta})` : label;
  }
  return tx.items.length > 1 ? `${label} (+${tx.items.length - 1})` : label;
}

export function formatTxAySummary(tx: PaymentTransaction): string {
  const years = Array.from(new Set(tx.items.map((i) => i.assessmentYear).filter(Boolean)));
  return years.length > 0 ? years.join(', ') : '—';
}

export function collectTxTaxHeadCodes(tx: PaymentTransaction): string[] {
  return Array.from(new Set(tx.items.map((i) => i.headCode).filter(Boolean)));
}

export function collectTxBeneficiaryTins(tx: PaymentTransaction): string[] {
  const tins = new Set<string>();
  if (tx.beneficiaryTin?.trim()) tins.add(tx.beneficiaryTin.trim());
  if (tx.giftDetails?.throughTin?.trim()) tins.add(tx.giftDetails.throughTin.trim());
  for (const item of tx.items) {
    const tin = item.taxpayerTin?.trim();
    if (tin && tin !== tx.taxpayerTin.trim()) tins.add(tin);
  }
  return [...tins];
}

function pushTagRef(
  map: Map<string, string>,
  ref: Pick<Beneficiary, 'relationship' | 'relationshipNote'>,
  t: (key: string) => string
): void {
  const key = resolveBeneficiaryTagKey(ref);
  if (!map.has(key)) map.set(key, formatBeneficiaryDisplayTag(ref, t));
}

export function collectTxTagEntries(
  tx: PaymentTransaction,
  beneficiaries: readonly Beneficiary[] = [],
  t: (key: string) => string = (k) => k
): HistoryTagEntry[] {
  const map = new Map<string, string>();
  if (tx.category === 'gift_tax' && tx.giftDetails) {
    const gRel = tx.giftDetails.relationship;
    const gNote = tx.giftDetails.relationshipTag?.trim();
    if (gRel) pushTagRef(map, { relationship: gRel as Beneficiary['relationship'], relationshipNote: gNote }, t);
    else if (gNote) pushTagRef(map, { relationship: 'Others', relationshipNote: gNote }, t);
  }
  const candidateTins = new Set([...collectTxBeneficiaryTins(tx), tx.taxpayerTin.trim()].filter(Boolean));
  for (const b of beneficiaries) {
    if (candidateTins.has(b.tin.trim())) pushTagRef(map, b, t);
  }
  return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
}

export function collectReceivedTagEntries(
  entry: ReceivedPaymentEntry,
  beneficiaries: readonly Beneficiary[] = [],
  t: (key: string) => string = (k) => k
): HistoryTagEntry[] {
  const map = new Map<string, string>();
  const payerTin = entry.payerTin.trim();
  for (const b of beneficiaries) {
    if (b.tin.trim() === payerTin) pushTagRef(map, b, t);
  }
  const g = entry.redactedTransaction.giftDetails;
  if (g?.relationship) {
    pushTagRef(map, { relationship: g.relationship as Beneficiary['relationship'], relationshipNote: g.relationshipTag }, t);
  } else if (g?.relationshipTag?.trim()) {
    pushTagRef(map, { relationship: 'Others', relationshipNote: g.relationshipTag.trim() }, t);
  }
  return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
}

export function matchesHistorySearch(tx: PaymentTransaction, rawQuery: string, isBn: boolean): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const travelFields = tx.travelDetails
    ? [
        tx.travelDetails.travelMode ?? '', tx.travelDetails.departurePort ?? '', tx.travelDetails.destination ?? '',
        tx.travelDetails.travelDate ?? '', tx.travelDetails.contactMobile ?? '', tx.travelDetails.passportMasked ?? '',
        ...(tx.travelDetails.passengers ?? []).flatMap((p) => [p.passengerName, p.passportMasked, p.nationality ?? '', p.passportType]),
      ]
    : [];
  const haystacks = [
    tx.transactionRef, tx.challanNumber, tx.taxpayerTin, tx.taxpayerName, tx.status,
    tx.beneficiaryTin ?? '', tx.beneficiaryName ?? '',
    tx.giftDetails?.onBehalfOfName ?? '', tx.giftDetails?.throughName ?? '', tx.giftDetails?.relationshipTag ?? '',
    tx.giftDetails?.giftDate ?? '', tx.giftDetails?.remarks ?? '',
    tx.category, tx.paymentChannel, formatTxHeadSummary(tx, isBn), formatTxAySummary(tx), ...travelFields,
  ];
  return haystacks.some((h) => h.toLowerCase().includes(q));
}
