import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { resolvePortForModeSwitch } from './travelTaxPorts';
import type { ConfirmedPassenger, TravelDetailsInput, TravelStage } from './travelTaxTypes';
import type { PaymentTransaction } from '../../types/tax';

export interface TravelRecoveryState {
  activeDraftId?: string;
  stage: TravelStage;
  step: 'stages' | 'success';
  passengers: ConfirmedPassenger[];
  details: TravelDetailsInput;
  receiptMobile: string;
  completedTx: PaymentTransaction | null;
}

interface StoredTravelSnapshot {
  activeDraftId?: string;
  stage: TravelStage;
  passengers: Array<{
    id: string;
    passportType: 'BD' | 'Foreign';
    passportMasked: string;
    passengerName: string;
    dob: string;
    nationality?: string;
  }>;
  details: TravelDetailsInput;
  receiptMobile: string;
  completedTxRef?: string;
  walkInSessionId?: string;
}

function getStorageKey(activeScope: string): string {
  return `sohojkor_travel_recovery_${activeScope}`;
}

function getSessionStorageSafe(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) return window.sessionStorage;
  } catch {
    return null;
  }
  return null;
}

export function clearTravelRecovery(activeScope: string): void {
  const store = getSessionStorageSafe();
  if (!store) return;
  try {
    store.removeItem(getStorageKey(activeScope));
  } catch {
    // Ignore restricted sessionStorage errors.
  }
}

export function writeTravelRecovery(
  activeScope: string,
  payload: {
    activeDraftId?: string;
    stage: TravelStage;
    passengers: readonly ConfirmedPassenger[];
    details: TravelDetailsInput;
    receiptMobile: string;
    completedTxRef?: string;
  }
): void {
  const store = getSessionStorageSafe();
  if (!store) return;
  const hasAnyData =
    Boolean(payload.completedTxRef) ||
    Boolean(payload.activeDraftId) ||
    payload.passengers.length > 0 ||
    Boolean(payload.details.departurePort || payload.details.destination || payload.details.travelDate || payload.receiptMobile.trim());
  if (!hasAnyData) {
    clearTravelRecovery(activeScope);
    return;
  }
  const snapshot: StoredTravelSnapshot = {
    activeDraftId: payload.activeDraftId,
    stage: payload.stage,
    passengers: payload.passengers.map((p) => ({
      id: p.id,
      passportType: p.passportType,
      passportMasked: p.passportMasked,
      passengerName: p.passengerName,
      dob: p.dob,
      nationality: p.nationality,
    })),
    details: payload.details,
    receiptMobile: payload.receiptMobile,
    completedTxRef: payload.completedTxRef,
    walkInSessionId: activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined,
  };
  try {
    store.setItem(getStorageKey(activeScope), JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function readTravelRecovery(
  activeScope: string,
  transactions: readonly PaymentTransaction[]
): TravelRecoveryState | null {
  const store = getSessionStorageSafe();
  if (!store) return null;
  try {
    const raw = store.getItem(getStorageKey(activeScope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTravelSnapshot>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (activeScope === 'walkin' && parsed.walkInSessionId !== getActiveWalkInSessionId()) return null;

    if (typeof parsed.completedTxRef === 'string' && parsed.completedTxRef) {
      const matched = transactions.find(
        (tx) =>
          tx.transactionRef === parsed.completedTxRef &&
          tx.category === 'travel_tax' &&
          (!tx.ownerScope || tx.ownerScope === activeScope)
      );
      if (matched) {
        return {
          stage: 3,
          step: 'success',
          passengers: [],
          details: {
            travelMode: matched.travelDetails?.travelMode ?? 'Land',
            departurePort: matched.travelDetails?.departurePort ?? '',
            destination: matched.travelDetails?.destination ?? '',
            travelDate: matched.travelDetails?.travelDate ?? '',
          },
          receiptMobile: matched.travelDetails?.contactMobile ?? '',
          completedTx: matched,
        };
      }
    }

    const mode = parsed.details?.travelMode === 'Water' ? 'Water' : 'Land';
    const passengers: ConfirmedPassenger[] = Array.isArray(parsed.passengers)
      ? parsed.passengers.map((p) => ({
          id: p.id,
          passportType: p.passportType === 'Foreign' ? 'Foreign' : 'BD',
          passportNumber: '',
          passportMasked: p.passportMasked || '••••',
          passengerName: p.passengerName || '',
          dob: p.dob || '',
          nationality: p.nationality,
          needsRevalidation: true,
        }))
      : [];

    return {
      activeDraftId: parsed.activeDraftId,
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
      completedTx: null,
    };
  } catch {
    return null;
  }
}
