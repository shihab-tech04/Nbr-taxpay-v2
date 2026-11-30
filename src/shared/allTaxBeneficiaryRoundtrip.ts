import type { Beneficiary, TaxHeadCategory } from '../types/tax';

const ROUNDTRIP_STORAGE_KEY = 'sohojkor_alltax_beneficiary_roundtrip_v1';

export type AllTaxRoundtripStep = 'entry' | 'taxpayer' | 'heads' | 'preview' | 'channel' | 'success';

export interface AllTaxRoundtripTaxpayer {
  tin: string;
  name: string;
  source: 'self' | 'beneficiary' | 'one_time';
  beneficiaryId?: string;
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
  activeDraftRevision?: number;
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
  remarks?: string;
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

export function readAllTaxRoundtripSnapshot(ownerScope: string): AllTaxBeneficiaryRoundtripSnapshot | null {
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(ROUNDTRIP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AllTaxBeneficiaryRoundtripSnapshot;
    if (!parsed || parsed.ownerScope !== ownerScope) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function consumeAllTaxRoundtripSnapshot(ownerScope: string): AllTaxBeneficiaryRoundtripSnapshot | null {
  const parsed = readAllTaxRoundtripSnapshot(ownerScope);
  if (!parsed) return null;
  const storage = getSessionStorage();
  if (storage) storage.removeItem(ROUNDTRIP_STORAGE_KEY);
  return parsed;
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
  const benById = new Map(beneficiaries.map((b) => [b.id, b]));
  const benByTin = new Map(beneficiaries.map((b) => [b.tin.trim(), b]));
  const nextTaxpayers: AllTaxRoundtripTaxpayer[] = [];
  const remappedTinByOld = new Map<string, string>();
  let removedTaxpayerCount = 0;

  for (const tp of snapshot.selectedTaxpayers) {
    const oldTin = tp.tin.trim();
    const ben = (tp.beneficiaryId ? benById.get(tp.beneficiaryId) : undefined) ?? benByTin.get(oldTin);
    if (tp.source === 'beneficiary') {
      if (!ben) {
        removedTaxpayerCount += 1;
        continue;
      }
      const nextTin = ben.tin.trim();
      if (nextTin !== oldTin) remappedTinByOld.set(oldTin, nextTin);
      nextTaxpayers.push({ ...tp, tin: nextTin, name: ben.name.trim() || tp.name, beneficiaryId: ben.id });
      continue;
    }
    nextTaxpayers.push(ben ? { ...tp, name: ben.name.trim() || tp.name, beneficiaryId: ben.id } : tp);
  }

  const allowedTins = new Set(nextTaxpayers.map((tp) => tp.tin.trim()).filter(Boolean));
  const benNameMap = new Map(nextTaxpayers.map((tp) => [tp.tin.trim(), tp.name]));
  const reconciledRows = snapshot.headRows
    .map((row) => {
      const mappedTin = remappedTinByOld.get(row.taxpayerTin.trim()) ?? row.taxpayerTin.trim();
      return {
        ...row,
        taxpayerTin: mappedTin,
        taxpayerName: benNameMap.get(mappedTin) ?? row.taxpayerName,
      };
    })
    .filter((row) => allowedTins.has(row.taxpayerTin));

  const mappedActiveTin = remappedTinByOld.get(snapshot.selectedTaxpayerTin.trim()) ?? snapshot.selectedTaxpayerTin;
  const nextActiveTin = nextTaxpayers.some((tp) => tp.tin === mappedActiveTin)
    ? mappedActiveTin
    : (nextTaxpayers[0]?.tin ?? '');

  return {
    selectedTaxpayers: nextTaxpayers,
    selectedTaxpayerTin: nextActiveTin,
    headRows: reconciledRows,
    removedTaxpayerCount,
  };
}
