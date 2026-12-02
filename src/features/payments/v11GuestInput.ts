import type { TaxHeadCategory } from '../../types/tax';

const sampleTin = (...chunks: string[]) => chunks.join('');

export const V11_GUEST_TINS = [
  sampleTin('1234', '5678', '9012'),
  sampleTin('9876', '5432', '1098'),
  sampleTin('5544', '8721', '3600'),
  sampleTin('4455', '6677', '8899'),
  sampleTin('1122', '3344', '5566'),
  sampleTin('6677', '8899', '0011'),
] as const;

export interface V11GuestNotice {
  tin: string;
  reference: string;
  category: TaxHeadCategory;
  assessmentYear: string;
  amount: number;
  defaultHeadId: string | null;
}

export const V11_GUEST_NOTICES: readonly V11GuestNotice[] = [
  {
    tin: V11_GUEST_TINS[0],
    reference: 'DN-2026-001187',
    category: 'assessed_demand',
    assessmentYear: '2025-2026',
    amount: 80000,
    defaultHeadId: '145',
  },
  {
    tin: V11_GUEST_TINS[0],
    reference: 'PN-2026-000392',
    category: 'penalty',
    assessmentYear: '2025-2026',
    amount: 10000,
    defaultHeadId: null,
  },
  {
    tin: V11_GUEST_TINS[2],
    reference: 'DN-2026-004512',
    category: 'assessed_demand',
    assessmentYear: '2025-2026',
    amount: 250000,
    defaultHeadId: '145',
  },
] as const;

const KNOWN_GUEST_TINS = new Set<string>(V11_GUEST_TINS);

export function isV11GuestTin(tin: string): boolean {
  return KNOWN_GUEST_TINS.has(tin.trim());
}

export function findV11GuestNotice(tin: string, reference: string): V11GuestNotice | null {
  const cleanTin = tin.trim();
  const normalizedRef = reference.trim().toUpperCase();
  if (!cleanTin || !normalizedRef) return null;
  return V11_GUEST_NOTICES.find((n) => n.tin === cleanTin && n.reference === normalizedRef) ?? null;
}

export function findRestoredV11GuestNotice(
  tin: string,
  reference: string,
  category?: TaxHeadCategory
): V11GuestNotice | null {
  const notice = findV11GuestNotice(tin, reference);
  if (!notice) return null;
  if (category && notice.category !== category) return null;
  return notice;
}
