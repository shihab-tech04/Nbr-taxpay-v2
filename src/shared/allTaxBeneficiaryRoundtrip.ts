import type { Beneficiary, TaxHeadCategory } from '../types/tax';

const ROUNDTRIP_STORAGE_KEY = 'sohojkor_alltax_beneficiary_roundtrip_v1';

export type AllTaxRoundtripStep = 'entry' | 'taxpayer' | 'heads' | 'preview' | 'channel' | 'success';

export interface AllTaxRoundtripTaxpayer {
  tin: string;
  name: string;
  source: 'self' | 'beneficiary' | 'one_time';
}

export interface AllTaxRoundtripRow {
  rowId: string;
  taxpayerTin: string;
  taxpayerName: string;
  headId: string;
  headCode: string;
  headNameEn: string;
  headNameBn: string;
  category: TaxHeadCategory;
  assessmentYear: string;
  ayConfirmed: boolean;
  requiresAyConfirmation?: boolean;
  amountInput: string;
  remarks: string;
}

export interface AllTaxBeneficiaryRoundtripSnapshot {
  ownerScope: string;
  activeDraftId?: string;
  step: AllTaxRoundtripStep;
  selectedTaxpayers: AllTaxRoundtripTaxpayer[];
  selectedTaxpayerTin: string;
  searchQuery: string;
  headRows: AllTaxRoundtripRow[];
  expandedGroups: TaxHeadCategory[];
  payerName: string;
  payerPhone: string;
  payerEmail: string;
  nbrNoticeRef: string;
  guestPayerTin: string;
  confirmedGuestPayer: { tin: string; name: string; classification?: string } | null;
  channelMode: 'NOW' | 'OTC' | '';
  paymentChannel: string;
  updatedAt: string;
}

function getSessionStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export function writeAllTaxRoundtripSnapshot(snapshot: Omit<AllTaxBeneficiaryRoundtripSnapshot, 'updatedAt'>): void {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.setItem(
      ROUNDTRIP_STORAGE_KEY,
      JSON.stringify({ ...snapshot, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function hasAllTaxRoundtripSnapshot(ownerScope: string): boolean {
  const storage = getSessionStorage();
  if (!storage) return false;
  try {
    const raw = storage.getItem(ROUNDTRIP_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as AllTaxBeneficiaryRoundtripSnapshot;
    return Boolean(parsed && parsed.ownerScope === ownerScope);
  } catch {
    return false;
  }
}

export function consumeAllTaxRoundtripSnapshot(ownerScope: string): AllTaxBeneficiaryRoundtripSnapshot | null {
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(ROUNDTRIP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AllTaxBeneficiaryRoundtripSnapshot;
    if (!parsed || parsed.ownerScope !== ownerScope) return null;
    storage.removeItem(ROUNDTRIP_STORAGE_KEY);
    return parsed;
  } catch {
    return null;
  }
}

export function clearAllTaxRoundtripSnapshot(): void {
  const storage = getSessionStorage();
  if (storage) storage.removeItem(ROUNDTRIP_STORAGE_KEY);
}

export function reconcileRoundtripWithBeneficiaries(
  snapshot: AllTaxBeneficiaryRoundtripSnapshot,
  beneficiaries: readonly Beneficiary[]
): {
  selectedTaxpayers: AllTaxRoundtripTaxpayer[];
  selectedTaxpayerTin: string;
  headRows: AllTaxRoundtripRow[];
  removedTaxpayerCount: number;
} {
  const benByTin = new Map(beneficiaries.map((b) => [b.tin.trim(), b]));
  const nextTaxpayers: AllTaxRoundtripTaxpayer[] = [];
  let removedTaxpayerCount = 0;

  for (const tp of snapshot.selectedTaxpayers) {
    const ben = benByTin.get(tp.tin.trim());
    if (tp.source === 'beneficiary') {
      if (!ben) {
        removedTaxpayerCount += 1;
        continue;
      }
      nextTaxpayers.push({ ...tp, name: ben.name.trim() || tp.name });
      continue;
    }
    nextTaxpayers.push(ben ? { ...tp, name: ben.name.trim() || tp.name } : tp);
  }

  const allowedTins = new Set(nextTaxpayers.map((tp) => tp.tin.trim()).filter(Boolean));
  const benNameMap = new Map(nextTaxpayers.map((tp) => [tp.tin.trim(), tp.name]));
  const reconciledRows = snapshot.headRows
    .filter((row) => allowedTins.has(row.taxpayerTin.trim()))
    .map((row) => ({
      ...row,
      taxpayerName: benNameMap.get(row.taxpayerTin.trim()) ?? row.taxpayerName,
    }));

  const nextActiveTin = nextTaxpayers.some((tp) => tp.tin === snapshot.selectedTaxpayerTin)
    ? snapshot.selectedTaxpayerTin
    : (nextTaxpayers[0]?.tin ?? '');

  return {
    selectedTaxpayers: nextTaxpayers,
    selectedTaxpayerTin: nextActiveTin,
    headRows: reconciledRows,
    removedTaxpayerCount,
  };
}
