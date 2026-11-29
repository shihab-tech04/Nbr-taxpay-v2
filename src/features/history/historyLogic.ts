import type { PaymentTransaction } from '../../types/tax';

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

export function matchesHistorySearch(tx: PaymentTransaction, rawQuery: string, isBn: boolean): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const travelFields = tx.travelDetails
    ? [
        tx.travelDetails.travelMode ?? '',
        tx.travelDetails.departurePort ?? '',
        tx.travelDetails.destination ?? '',
        tx.travelDetails.travelDate ?? '',
        tx.travelDetails.contactMobile ?? '',
        tx.travelDetails.passportMasked ?? '',
        ...(tx.travelDetails.passengers ?? []).flatMap((p) => [
          p.passengerName,
          p.passportMasked,
          p.nationality ?? '',
          p.passportType,
        ]),
      ]
    : [];
  const haystacks = [
    tx.transactionRef,
    tx.challanNumber,
    tx.taxpayerTin,
    tx.taxpayerName,
    tx.status,
    tx.beneficiaryTin ?? '',
    tx.beneficiaryName ?? '',
    tx.giftDetails?.onBehalfOfName ?? '',
    tx.giftDetails?.throughName ?? '',
    tx.giftDetails?.relationshipTag ?? '',
    tx.giftDetails?.giftDate ?? '',
    tx.giftDetails?.remarks ?? '',
    tx.category,
    tx.paymentChannel,
    formatTxHeadSummary(tx, isBn),
    formatTxAySummary(tx),
    ...travelFields,
  ];
  return haystacks.some((h) => h.toLowerCase().includes(q));
}
