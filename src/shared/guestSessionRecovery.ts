import type { Beneficiary, TaxHeadCategory } from '../types/tax';
import { getActiveWalkInSessionId } from './accountSession';

const GUEST_ALLTAX_KEY = 'sohojkor_guest_alltax_recovery_v1';
const GUEST_GIFT_KEY = 'sohojkor_guest_gift_recovery_v1';

export interface GuestTaxpayerEntry {
  tin: string;
  name: string;
  source: 'self' | 'beneficiary' | 'one_time';
}

export interface GuestAllTaxRow {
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

export interface GuestAllTaxRecovery {
  walkInSessionId: string;
  step: 'taxpayer' | 'heads' | 'preview' | 'channel';
  selectedTaxpayers: GuestTaxpayerEntry[];
  selectedTaxpayerTin: string;
  searchQuery?: string;
  rows: GuestAllTaxRow[];
  payerName?: string;
  payerPhone?: string;
  payerEmail?: string;
  nbrNoticeRef?: string;
  guestPayerTin?: string;
  confirmedGuestPayer?: { tin: string; name: string; classification?: string } | null;
  remarks?: string;
  channelMode: 'NOW' | 'OTC' | '';
  paymentChannel: string;
  submissionKey?: string;
  completedTransactionRef?: string;
  cleanupPending?: boolean;
  updatedAt: string;
}

export interface GuestGiftPartyRecord {
  tin: string;
  name: string;
  classification?: string;
  zone?: string;
  circle?: string;
  relationship?: Beneficiary['relationship'];
  relationshipTag?: string;
}

export interface GuestGiftRecovery {
  walkInSessionId: string;
  stage: 1 | 2 | 3 | 4;
  step: 'stages' | 'SIMULATED_NO_TAX' | 'channel';
  donor: GuestGiftPartyRecord | null;
  donee: GuestGiftPartyRecord | null;
  donorTinInput: string;
  doneeTinInput: string;
  relationship: Beneficiary['relationship'] | '';
  relationshipTag: string;
  declaredRole?: 'donor' | 'facilitator';
  claimExemption?: boolean;
  fullSiblingConfirmed?: boolean;
  exemptionConfirmationKey?: string;
  giftAmountInput: string;
  giftDate: string;
  description: string;
  remarks: string;
  payerName?: string;
  payerMobile?: string;
  payerEmail?: string;
  payerReference?: string;
  payerTin?: string;
  assessmentYear: string;
  ayConfirmed: boolean;
  channelMode: 'NOW' | 'OTC' | '';
  paymentChannel: string;
  submissionKey?: string;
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

export function patchGuestAllTaxRecoverySubmission(
  activeScope: string,
  patch: Pick<GuestAllTaxRecovery, 'submissionKey' | 'completedTransactionRef' | 'cleanupPending'>
): void {
  const existing = readGuestAllTaxRecovery(activeScope);
  if (!existing) return;
  const { walkInSessionId: _w, updatedAt: _u, ...rest } = existing;
  writeGuestAllTaxRecovery(activeScope, { ...rest, ...patch });
}

export function clearGuestAllTaxRecovery(expectedWalkInSessionId?: string): void {
  const storage = getSessionStorage();
  if (!storage) return;
  if (expectedWalkInSessionId) {
    try {
      const raw = storage.getItem(GUEST_ALLTAX_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GuestAllTaxRecovery>;
        if (parsed && typeof parsed.walkInSessionId === 'string' && parsed.walkInSessionId !== expectedWalkInSessionId) return;
      }
    } catch { /* corrupt record may be removed */ }
  }
  storage.removeItem(GUEST_ALLTAX_KEY);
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
  if (!storage) return;
  try {
    storage.removeItem(GUEST_GIFT_KEY);
  } catch {
    // Ignore restricted sessionStorage removal errors after commit.
  }
}
