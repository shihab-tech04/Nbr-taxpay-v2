import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { resolveSubmittedTxStatus } from '../../components/payments/transactionDisplayUtils';
import type { PaymentDraft, PaymentTransaction } from '../../types/tax';
import { calcAgeOnDate, calculatePassengerTaxForAge, maskPassport } from './travelTaxLogic';
import { getTravelTaxMsg, type TravelLang } from './travelTaxMessages';
import { resolvePortForModeSwitch } from './travelTaxPorts';
import { findCompletedTravelDraftTransaction } from './travelTaxRecovery';
import {
  TRAVEL_TAX_ECONOMIC_CODE, TRAVEL_TAX_YEAR,
  type ConfirmedPassenger, type DraftPassengerInput, type TravelDetailsInput, type TravelStage,
} from './travelTaxTypes';

export interface TravelRouteState {
  draftId?: string;
  reuseTxRef?: string;
  resumeDraft?: unknown;
  reuseTx?: unknown;
}

export interface TravelSeedResolution {
  activeDraftId?: string;
  activeDraftRevision?: number;
  passengers: ConfirmedPassenger[];
  details: TravelDetailsInput;
  receiptMobile: string;
  initialStage: TravelStage;
  hasRouteIntent: boolean;
  rejected: boolean;
  error?: string;
  completedTransaction?: PaymentTransaction;
}

function normalizeMaskedDisplay(masked?: string): string {
  const clean = (masked ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return clean ? `••••${clean.slice(-4)}` : '••••';
}

function normalizeRecoveredDetails(
  rawMode: string | undefined, rawPort: string | undefined, destination: string | undefined, travelDate: string | undefined
): TravelDetailsInput {
  const travelMode = rawMode === 'Water' ? 'Water' : 'Land';
  return { travelMode, departurePort: resolvePortForModeSwitch(rawPort ?? '', travelMode), destination: (destination ?? '').trim(), travelDate: travelDate ?? '' };
}

export function emptyDraftPassenger(id = `tp-${Date.now()}`): DraftPassengerInput {
  return { id, passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false };
}

export function buildConfirmedPassenger(draft: DraftPassengerInput, editingId: string | null, cleanPassport: string): ConfirmedPassenger {
  return {
    id: editingId ?? draft.id, passportType: draft.passportType, passportNumber: cleanPassport, passportMasked: maskPassport(cleanPassport),
    passengerName: draft.passengerName.trim(), dob: draft.dob, nationality: draft.passportType === 'Foreign' ? draft.nationality : undefined, needsRevalidation: false,
  };
}

export function resolveTravelRouteSeed(params: {
  routeState: TravelRouteState | null; draftIdParam?: string | null; reuseRefParam?: string | null;
  activeScope: string; isAuthenticated: boolean; drafts: readonly PaymentDraft[]; transactions: readonly PaymentTransaction[]; lang?: TravelLang;
}): TravelSeedResolution {
  const { routeState, draftIdParam, reuseRefParam, activeScope, isAuthenticated, drafts, transactions, lang = 'en' } = params;
  const emptyDetails: TravelDetailsInput = { travelMode: 'Land', departurePort: '', destination: '', travelDate: '' };
  const msg = getTravelTaxMsg(lang);
  if (routeState?.resumeDraft !== undefined || routeState?.reuseTx !== undefined) {
    return { passengers: [], details: emptyDetails, receiptMobile: '', initialStage: 1, hasRouteIntent: true, rejected: true, error: msg.routeStateRejected };
  }
  const targetDraftId = routeState?.draftId || draftIdParam || '';
  const targetReuseRef = routeState?.reuseTxRef || reuseRefParam || '';
  if (!targetDraftId && !targetReuseRef) return { passengers: [], details: emptyDetails, receiptMobile: '', initialStage: 1, hasRouteIntent: false, rejected: false };

  if (targetDraftId) {
    const storedDraft = isAuthenticated ? drafts.find((item) => item.id === targetDraftId && item.category === 'travel_tax') : undefined;
    if (!storedDraft || !storedDraft.travelDraft?.passengers?.length) {
      return { passengers: [], details: emptyDetails, receiptMobile: '', initialStage: 1, hasRouteIntent: true, rejected: true, error: msg.routeStateRejected };
    }
    const completedTx = findCompletedTravelDraftTransaction({ activeDraftId: storedDraft.id, activeScope, drafts, transactions });
    const mapped = mapStoredDraftToTravelSeed(storedDraft);
    return completedTx ? { ...mapped, completedTransaction: completedTx } : mapped;
  }

  const storedTx = transactions.find(
    (item) => (item.transactionRef === targetReuseRef || item.id === targetReuseRef) && item.category === 'travel_tax' && (!item.ownerScope || item.ownerScope === activeScope)
  );
  if (!storedTx || storedTx.status !== 'Completed' || !storedTx.travelDetails?.passengers?.length) {
    return { passengers: [], details: emptyDetails, receiptMobile: '', initialStage: 1, hasRouteIntent: true, rejected: true, error: msg.routeStateRejected };
  }
  return {
    passengers: storedTx.travelDetails.passengers.map((p) => ({
      id: p.id, passportType: p.passportType, passportNumber: '', passportMasked: normalizeMaskedDisplay(p.passportMasked),
      passengerName: p.passengerName, dob: p.dob, nationality: p.nationality, needsRevalidation: true,
    })),
    details: normalizeRecoveredDetails(storedTx.travelDetails.travelMode, storedTx.travelDetails.departurePort, storedTx.travelDetails.destination, ''),
    receiptMobile: storedTx.travelDetails.contactMobile ?? '',
    initialStage: 1, hasRouteIntent: true, rejected: false,
  };
}

export function mapStoredDraftToTravelSeed(storedDraft: PaymentDraft): TravelSeedResolution {
  const td = storedDraft.travelDraft;
  return {
    activeDraftId: storedDraft.id,
    activeDraftRevision: storedDraft.revision ?? 1,
    passengers: (td?.passengers ?? []).map((p) => ({
      id: p.id, passportType: p.passportType, passportNumber: '', passportMasked: normalizeMaskedDisplay(p.passportMasked),
      passengerName: p.passengerName, dob: p.dob, nationality: p.nationality, needsRevalidation: true,
    })),
    details: normalizeRecoveredDetails(td?.travelMode, td?.departurePort, td?.destination, td?.travelDate),
    receiptMobile: td?.contactMobile ?? '',
    initialStage: 1, hasRouteIntent: true, rejected: false,
  };
}

export function buildTravelDraftPayload(params: {
  passengers: readonly ConfirmedPassenger[]; details: TravelDetailsInput; receiptMobile: string; stage?: TravelStage;
}) {
  const cleanPort = params.details.departurePort.trim();
  const cleanDest = params.details.destination.trim();
  return {
    title: `Travel Tax (${params.details.travelMode} - ${cleanDest || 'Draft'})`,
    category: 'travel_tax' as const,
    items: [],
    travelDraft: {
      passengers: params.passengers.map((p) => {
        const age = calcAgeOnDate(p.dob, params.details.travelDate);
        return {
          id: p.id, passengerName: p.passengerName, passportType: p.passportType, passportMasked: p.passportMasked,
          dob: p.dob, nationality: p.nationality, ageOnTravelDate: age ?? 0,
          amount: age !== null ? calculatePassengerTaxForAge(age) : 0, confirmed: true,
        };
      }),
      travelMode: params.details.travelMode, departurePort: cleanPort, destination: cleanDest,
      travelDate: params.details.travelDate, contactMobile: params.receiptMobile || undefined, stage: params.stage ?? 1,
    },
  };
}

export function buildTravelTransactionPayload(params: {
  breakdownItems: ReadonlyArray<ConfirmedPassenger & { ageOnTravelDate: number; amount: number }>;
  totalAmount: number; details: TravelDetailsInput; channelMode?: PaymentChannelMode; channel: ActivePaymentChannel | 'Zero-Tax';
  mobileNormalized: string; isAuthenticated: boolean; userTin: string; userName: string; activeScope: string;
  idempotencyKey?: string; walkInSessionId?: string;
}): Omit<PaymentTransaction, 'id' | 'createdAt' | 'transactionRef' | 'challanNumber' | 'bankRef'> {
  const { breakdownItems, totalAmount, details, channelMode, channel, mobileNormalized, isAuthenticated, userTin, userName, activeScope, idempotencyKey, walkInSessionId } = params;
  const cleanPort = details.departurePort.trim();
  const cleanDestination = details.destination.trim();
  return {
    ...(idempotencyKey ? { idempotencyKey } : {}),
    ...(walkInSessionId ? { walkInSessionId } : {}),
    taxpayerTin: isAuthenticated ? userTin : '',
    taxpayerName: isAuthenticated ? userName : (breakdownItems[0]?.passengerName || 'Walk-in Passenger'),
    ownerScope: activeScope,
    originMode: isAuthenticated ? 'signed_in' : 'walk_in',
    category: 'travel_tax',
    travelDetails: {
      passengerName: breakdownItems[0]?.passengerName, passportMasked: breakdownItems[0]?.passportMasked,
      travelMode: details.travelMode, departurePort: cleanPort, destination: cleanDestination,
      travelDate: details.travelDate, contactMobile: mobileNormalized || undefined,
      passengers: breakdownItems.map((p) => ({
        id: p.id, passengerName: p.passengerName, passportType: p.passportType, passportMasked: p.passportMasked,
        dob: p.dob, nationality: p.nationality, ageOnTravelDate: p.ageOnTravelDate, amount: p.amount, confirmed: true,
      })),
    },
    items: breakdownItems.map((p) => {
      const natTag = p.passportType === 'BD' ? 'Bangladeshi' : (p.nationality || 'Foreign');
      return {
        headId: 'h5', headCode: TRAVEL_TAX_ECONOMIC_CODE, economicCode: TRAVEL_TAX_ECONOMIC_CODE, codeProvenance: 'economic-code', passengerId: p.id,
        headNameEn: `Travel Tax - ${details.travelMode} (${p.passengerName} · ${p.passportMasked})`,
        headNameBn: `ভ্রমণ কর - ${details.travelMode} (${p.passengerName} · ${p.passportMasked})`,
        assessmentYear: TRAVEL_TAX_YEAR, amount: p.amount,
        remarks: `${cleanPort} -> ${cleanDestination} on ${details.travelDate} (Age ${p.ageOnTravelDate}, ${natTag})`,
      };
    }),
    totalAmount,
    paymentChannelMode: totalAmount === 0 ? undefined : channelMode,
    paymentChannel: totalAmount === 0 ? 'Zero-Tax' : channel,
    status: resolveSubmittedTxStatus(totalAmount, channelMode, channel),
  };
}

export function reconcileTravelRecoveryDraft(params: {
  activeDraftId?: string; activeDraftRevision?: number; drafts: readonly PaymentDraft[]; fallbackError?: string; lang: TravelLang;
}) {
  const liveDraft = params.activeDraftId ? params.drafts.find((d) => d.id === params.activeDraftId && d.category === 'travel_tax') ?? null : null;
  const missing = Boolean(params.activeDraftId && !liveDraft);
  const error = missing
    ? (params.lang === 'bn' ? 'পূর্বের সংরক্ষিত ভ্রমণ কর খসড়াটি আর নেই; সংরক্ষণ করলে নতুন খসড়া তৈরি হবে।' : 'The previously active Travel Tax draft was removed; saving will create a new draft.')
    : params.fallbackError;
  return {
    activeDraftId: liveDraft?.id,
    activeDraftRevision: liveDraft ? (params.activeDraftRevision ?? liveDraft.revision ?? 1) : undefined,
    error,
  };
}
