import type { PaymentLineItem } from '../types/tax';

export interface CertificateTaxpayerGroup {
  key: string;
  recipientName: string;
  recipientTin?: string;
  items: PaymentLineItem[];
  subtotalAmount: number;
}

/**
 * Groups payment certificate line items by taxpayer TIN (or name fallback)
 * matching V1 Main (4d6bd5d5) `groupCertificateLinesByTaxpayer`.
 */
export function groupCertificateItemsByTaxpayer(
  items: readonly PaymentLineItem[],
  fallbackTaxpayer: { name?: string; tin?: string } = {}
): CertificateTaxpayerGroup[] {
  const groups: CertificateTaxpayerGroup[] = [];
  const byKey = new Map<string, CertificateTaxpayerGroup>();

  for (const item of items) {
    const tin = (item.taxpayerTin || fallbackTaxpayer.tin || '').trim();
    const name = (item.taxpayerName || fallbackTaxpayer.name || (tin ? `TIN ${tin}` : '—')).trim();
    const key = tin ? `tin:${tin}` : `name:${name}`;
    let group = byKey.get(key);
    if (!group) {
      group = {
        key,
        recipientName: name,
        recipientTin: tin || undefined,
        items: [],
        subtotalAmount: 0,
      };
      byKey.set(key, group);
      groups.push(group);
    }
    group.items.push(item);
    group.subtotalAmount += item.amount;
  }

  return groups;
}
