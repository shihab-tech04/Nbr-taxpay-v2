import type { Beneficiary, TaxHeadCategory } from '../types/tax';
import { getActiveWalkInSessionId } from './accountSession';

const GUEST_ALLTAX_KEY = 'sohojkor_guest_alltax_recovery_v1';
const GUEST_GIFT_KEY = 'sohojkor_guest_gift_recovery_v1';

export interface GuestTaxpayerEntry {
  tin: string;
  name: string;
  source: 'self' | 'beneficiary' | 'one_time';
}

export interface GuestAllTaxLineItem {
  headId: string;
  headCode: string;
  headNameEn: string;
  headNameBn: string;
  assessmentYear: string;
  amount: number;
  taxpayerTin?: string;
  taxpayerName?: string;
  category?: TaxHeadCategory;
  remarks?: string;
  requiresAyConfirmation?: boolean;
}

export interface GuestAllTaxRecovery {
  walkInSessionId: string;
  step: 'chooser' | 'taxpayer' | 'form' | 'preview' | 'channel';
  selectedCategory: TaxHeadCategory;
  liabilityMode: 'own' | 'facilitation';
  selectedTaxpayers: GuestTaxpayerEntry[];
  selectedTaxpayerTin: string;
  assessmentYear: string;
  selectedHeadId: string;
  amountInput: string;
  remarks: string;
  isForBeneficiary: boolean;
  beneficiaryTin: string;
  items: GuestAllTaxLineItem[];
  channelMode: 'NOW' | 'OTC' | '';
  paymentChannel: string;
  updatedAt: string;
}

export interface GuestGiftPartyRecord {
  tin: string;
  name: string;
  classification?: string;
  relationship?: Beneficiary['relationship'];
  relationshipTag?: string;
}

export interface GuestGiftRecovery {
  walkInSessionId: string;
  stage: 1 | 2 | 3;
  step: 'stages' | 'channel';
  donor: GuestGiftPartyRecord | null;
  donee: GuestGiftPartyRecord | null;
  donorTinInput: string;
  doneeTinInput: string;
  relationship: Beneficiary['relationship'] | '';
  relationshipTag: string;
  giftAmountInput: string;
  giftDate: string;
  description: string;
  remarks: string;
  assessmentYear: string;
  ayConfirmed: boolean;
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

function readGuestPayload<T extends { walkInSessionId: string }>(
  key: string,
  activeScope: string
): T | null {
  if (activeScope !== 'walkin') return null;
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as T;
    if (!parsed || parsed.walkInSessionId !== getActiveWalkInSessionId()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeGuestPayload<T extends { walkInSessionId: string }>(
  key: string,
  activeScope: string,
  payload: Omit<T, 'walkInSessionId' | 'updatedAt'>
): void {
  if (activeScope !== 'walkin') return;
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.setItem(
      key,
      JSON.stringify({
        ...payload,
        walkInSessionId: getActiveWalkInSessionId(),
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage quota / disabled storage cleanly
  }
}

export function readGuestAllTaxRecovery(activeScope: string): GuestAllTaxRecovery | null {
  return readGuestPayload<GuestAllTaxRecovery>(GUEST_ALLTAX_KEY, activeScope);
}

export function writeGuestAllTaxRecovery(
  activeScope: string,
  payload: Omit<GuestAllTaxRecovery, 'walkInSessionId' | 'updatedAt'>
): void {
  writeGuestPayload<GuestAllTaxRecovery>(GUEST_ALLTAX_KEY, activeScope, payload);
}

export function clearGuestAllTaxRecovery(): void {
  const storage = getSessionStorage();
  if (storage) storage.removeItem(GUEST_ALLTAX_KEY);
}

export function readGuestGiftRecovery(activeScope: string): GuestGiftRecovery | null {
  return readGuestPayload<GuestGiftRecovery>(GUEST_GIFT_KEY, activeScope);
}

export function writeGuestGiftRecovery(
  activeScope: string,
  payload: Omit<GuestGiftRecovery, 'walkInSessionId' | 'updatedAt'>
): void {
  writeGuestPayload<GuestGiftRecovery>(GUEST_GIFT_KEY, activeScope, payload);
}

export function clearGuestGiftRecovery(): void {
  const storage = getSessionStorage();
  if (storage) storage.removeItem(GUEST_GIFT_KEY);
}
