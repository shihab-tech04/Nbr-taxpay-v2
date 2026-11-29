import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { resolvePortForModeSwitch } from './travelTaxPorts';
import type { ConfirmedPassenger, TravelDetailsInput, TravelStage } from './travelTaxTypes';

export interface TravelRecoveryState {
  activeDraftId?: string;
  stage: TravelStage;
  step: 'stages';
  passengers: ConfirmedPassenger[];
  details: TravelDetailsInput;
  receiptMobile: string;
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
  }
): void {
  const store = getSessionStorageSafe();
  if (!store) return;
  const hasAnyData =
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
    walkInSessionId: activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined,
  };
  try {
    store.setItem(getStorageKey(activeScope), JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function readTravelRecovery(activeScope: string): TravelRecoveryState | null {
  const store = getSessionStorageSafe();
  if (!store) return null;
  try {
    const raw = store.getItem(getStorageKey(activeScope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTravelSnapshot>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (activeScope === 'walkin' && parsed.walkInSessionId !== getActiveWalkInSessionId()) return null;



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
    };
  } catch {
    return null;
  }
}
