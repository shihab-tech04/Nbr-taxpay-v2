import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { readDurableScopedDomainData } from '../../shared/scopedDomainStorage';
import type { PaymentDraft, PaymentTransaction } from '../../types/tax';
import { resolvePortForModeSwitch } from './travelTaxPorts';
import type { ConfirmedPassenger, TravelDetailsInput, TravelStage } from './travelTaxTypes';

export type TravelRecoveryState =
  | {
      activeDraftId?: string; activeDraftRevision?: number; stage: TravelStage; step: 'stages';
      passengers: ConfirmedPassenger[]; details: TravelDetailsInput; receiptMobile: string;
    }
  | { step: 'success'; completedTransaction: PaymentTransaction };

interface StoredTravelSnapshot {
  step?: 'stages' | 'success'; ownerScope?: string; completedTransactionRef?: string;
  activeDraftId?: string; activeDraftRevision?: number; stage?: TravelStage;
  passengers?: Array<{ id: string; passportType: 'BD' | 'Foreign'; passportMasked: string; passengerName: string; dob: string; nationality?: string }>;
  details?: TravelDetailsInput; receiptMobile?: string; walkInSessionId?: string;
}

function getStorageKey(activeScope: string): string { return `sohojkor_travel_recovery_${activeScope}`; }

function getSessionStorageSafe(): Storage | null {
  try { if (typeof window !== 'undefined' && window.sessionStorage) return window.sessionStorage; } catch { return null; }
  return null;
}

export function createTravelIdempotencyKey(activeDraftId?: string): string {
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return activeDraftId ? `travel-draft:${activeDraftId}:${suffix}` : `travel-sub-${suffix}`;
}

export function getDraftIdFromTravelIdempotencyKey(idempotencyKey?: string): string | undefined {
  if (typeof idempotencyKey !== 'string' || !idempotencyKey.startsWith('travel-draft:')) return undefined;
  const rest = idempotencyKey.slice('travel-draft:'.length);
  const sep = rest.lastIndexOf(':');
  return sep > 0 && rest.slice(sep + 1).trim().length > 0 ? rest.slice(0, sep) : undefined;
}

export function findCompletedTravelDraftTransaction(params: {
  activeDraftId?: string; activeScope: string; drafts: readonly PaymentDraft[]; transactions: readonly PaymentTransaction[];
}): PaymentTransaction | null {
  const { activeDraftId, activeScope, drafts, transactions } = params;
  if (!activeDraftId || !drafts.some((d) => d.id === activeDraftId && d.category === 'travel_tax')) return null;
  const durable = readDurableScopedDomainData(activeScope);
  const pool: PaymentTransaction[] = [
    ...transactions,
    ...(durable.exists && !durable.corrupt ? durable.data.transactions : []),
  ];
  return (
    pool.find((tx) => {
      if (tx.category !== 'travel_tax') return false;
      const txScope = tx.ownerScope ?? (tx.originMode === 'walk_in' ? 'walkin' : undefined);
      return txScope === activeScope && getDraftIdFromTravelIdempotencyKey(tx.idempotencyKey) === activeDraftId;
    }) ?? null
  );
}

export function clearTravelRecovery(activeScope: string): void {
  const store = getSessionStorageSafe();
  if (!store) return;
  try { store.removeItem(getStorageKey(activeScope)); } catch { /* ignore restricted sessionStorage errors */ }
}

export function writeCompletedTravelRecovery(activeScope: string, completedTransactionRef: string): void {
  const store = getSessionStorageSafe();
  const cleanRef = completedTransactionRef.trim();
  if (!store || !cleanRef) { clearTravelRecovery(activeScope); return; }
  const snapshot: StoredTravelSnapshot = {
    step: 'success', ownerScope: activeScope, completedTransactionRef: cleanRef,
    walkInSessionId: activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined,
  };
  try { store.setItem(getStorageKey(activeScope), JSON.stringify(snapshot)); } catch { /* ignore */ }
}

export function writeTravelRecovery(
  activeScope: string,
  payload: {
    activeDraftId?: string; activeDraftRevision?: number; stage: TravelStage;
    passengers: readonly ConfirmedPassenger[]; details: TravelDetailsInput; receiptMobile: string;
  }
): void {
  const store = getSessionStorageSafe();
  if (!store) return;
  const hasAnyData =
    Boolean(payload.activeDraftId) ||
    payload.passengers.length > 0 ||
    Boolean(payload.details.departurePort || payload.details.destination || payload.details.travelDate || payload.receiptMobile.trim());
  if (!hasAnyData) { clearTravelRecovery(activeScope); return; }
  const snapshot: StoredTravelSnapshot = {
    step: 'stages', ownerScope: activeScope, activeDraftId: payload.activeDraftId, activeDraftRevision: payload.activeDraftRevision, stage: payload.stage,
    passengers: payload.passengers.map((p) => ({
      id: p.id, passportType: p.passportType, passportMasked: p.passportMasked,
      passengerName: p.passengerName, dob: p.dob, nationality: p.nationality,
    })),
    details: payload.details, receiptMobile: payload.receiptMobile,
    walkInSessionId: activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined,
  };
  try { store.setItem(getStorageKey(activeScope), JSON.stringify(snapshot)); } catch { /* ignore */ }
}

export function readTravelRecovery(
  activeScope: string,
  transactions: readonly PaymentTransaction[] = []
): TravelRecoveryState | null {
  const store = getSessionStorageSafe();
  if (!store) return null;
  try {
    const raw = store.getItem(getStorageKey(activeScope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTravelSnapshot>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.ownerScope && parsed.ownerScope !== activeScope) return null;
    const activeWalkInSessionId = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
    if (activeScope === 'walkin' && parsed.walkInSessionId !== activeWalkInSessionId) return null;

    if (parsed.step === 'success') {
      const ref = typeof parsed.completedTransactionRef === 'string' ? parsed.completedTransactionRef.trim() : '';
      if (!ref) return null;
      const matched = transactions.find((tx) => {
        if (tx.transactionRef !== ref || tx.category !== 'travel_tax') return false;
        const txScope = tx.ownerScope ?? (tx.originMode === 'walk_in' ? 'walkin' : undefined);
        if (txScope !== activeScope) return false;
        if (activeScope === 'walkin' && tx.walkInSessionId !== activeWalkInSessionId) return false;
        return true;
      });
      return matched ? { step: 'success', completedTransaction: matched } : null;
    }

    const mode = parsed.details?.travelMode === 'Water' ? 'Water' : 'Land';
    const passengers: ConfirmedPassenger[] = Array.isArray(parsed.passengers)
      ? parsed.passengers.map((p) => ({
          id: p.id, passportType: p.passportType === 'Foreign' ? 'Foreign' : 'BD',
          passportNumber: '', passportMasked: p.passportMasked || '••••',
          passengerName: p.passengerName || '', dob: p.dob || '', nationality: p.nationality, needsRevalidation: true,
        }))
      : [];

    return {
      activeDraftId: parsed.activeDraftId,
      activeDraftRevision: typeof parsed.activeDraftRevision === 'number' ? parsed.activeDraftRevision : undefined,
      stage: passengers.length > 0 ? 1 : (parsed.stage === 2 ? 2 : 1),
      step: 'stages',
      passengers,
      details: {
        travelMode: mode,
        departurePort: resolvePortForModeSwitch(parsed.details?.departurePort ?? '', mode),
        destination: (parsed.details?.destination ?? '').trim(),
        travelDate: parsed.details?.travelDate ?? '',
      },
      receiptMobile: typeof parsed.receiptMobile === 'string' ? parsed.receiptMobile : '',
    };
  } catch {
    return null;
  }
}
