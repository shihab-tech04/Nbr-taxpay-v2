import {
  Beneficiary,
  BeneficiaryList,
  CorrectionRequest,
  PaymentDraft,
  PaymentTransaction,
  SupportTicket,
  UnsolicitedPaymentReport,
  UnverifiedCorrectionInquiry,
} from '../types/tax';
import { isValidYmd } from '../design-system/dates/dateUtils';
import { getActiveWalkInSessionId } from './accountSession';

// Explicitly isolated experimental mock adapters for offline prototype state.
// These helpers do NOT connect to official NBR/Sonali/bank verification APIs.

let mockAdapterSeq = 0;
function nextAdapterSeq(): string {
  mockAdapterSeq = (mockAdapterSeq + 1) % 1000000;
  return mockAdapterSeq.toString(36).padStart(4, '0');
}

export function createExperimentalBeneficiaryList(name: string): BeneficiaryList {
  return {
    id: `list-${Date.now()}-${nextAdapterSeq()}-${Math.random().toString(36).slice(2, 5)}`,
    name: name.trim(),
    createdAt: new Date().toISOString().split('T')[0],
  };
}

export function createExperimentalBeneficiary(
  input: Omit<Beneficiary, 'id' | 'createdAt'>
): Beneficiary {
  return {
    ...input,
    id: `b-${Date.now()}-${nextAdapterSeq()}`,
    createdAt: new Date().toISOString().split('T')[0],
  };
}

// Keep the approved five-digit simulated reference format, but never select a known occupied reference.
export function allocateExperimentalPaymentReference(reserved: ReadonlySet<string>): string {
  const start = Math.floor(Math.random() * 90000);
  for (let offset = 0; offset < 90000; offset += 1) {
    const candidate = `SOHO-2026-${10000 + (start + offset) % 90000}`;
    if (!reserved.has(candidate)) return candidate;
  }
  throw new Error('No available experimental payment reference.');
}

export function createExperimentalTransaction(
  txData: Omit<
    PaymentTransaction,
    'id' | 'createdAt' | 'transactionRef' | 'challanNumber' | 'bankRef'
  >,
  reservedReferences: ReadonlySet<string> = new Set()
): PaymentTransaction {
  if (txData.giftDate !== undefined && !isValidYmd(txData.giftDate)) {
    throw new Error(`Invalid giftDate "${String(txData.giftDate)}"; expected valid YYYY-MM-DD.`);
  }
  const isWalkIn = txData.originMode === 'walk_in' || txData.ownerScope === 'walkin';
  const safeTravelDetails = txData.travelDetails
    ? {
        ...txData.travelDetails,
        passportNumber: isWalkIn ? undefined : txData.travelDetails.passportNumber,
      }
    : undefined;
  const isZeroTax = txData.category === 'travel_tax' && txData.totalAmount === 0;
  const isPending = !isZeroTax && txData.status === 'Pending';
  const resolvedChannel = isZeroTax ? 'Zero-Tax' : txData.paymentChannel;
  return {
    ...txData,
    paymentChannel: resolvedChannel,
    paymentChannelMode: isZeroTax ? undefined : txData.paymentChannelMode,
    travelDetails: safeTravelDetails,
    walkInSessionId: isWalkIn ? txData.walkInSessionId ?? getActiveWalkInSessionId() : txData.walkInSessionId,
    id: `tx-${Date.now()}-${nextAdapterSeq()}`,
    transactionRef: allocateExperimentalPaymentReference(reservedReferences),
    challanNumber: isZeroTax || isPending ? '' : `NBR-CHL-2026-${Math.floor(100000 + Math.random() * 900000)}`,
    bankRef: isZeroTax || isPending
      ? ''
      : `${resolvedChannel.substring(0, 2).toUpperCase()}-TRX-${Math.floor(1000000 + Math.random() * 9000000)}`,
    createdAt: new Date().toISOString(),
  };
}

export function createExperimentalDraft(
  draftData: Omit<PaymentDraft, 'id' | 'updatedAt'>
): PaymentDraft {
  return {
    ...draftData,
    revision: draftData.revision ?? 1,
    id: `dr-${Date.now()}-${nextAdapterSeq()}-${Math.random().toString(36).slice(2, 6)}`,
    updatedAt: new Date().toISOString().split('T')[0],
  };
}

export function createExperimentalCorrection(
  data: Omit<CorrectionRequest, 'id' | 'createdAt' | 'status'>
): CorrectionRequest {
  return {
    ...data,
    id: `cor-${Date.now()}-${nextAdapterSeq()}`,
    ticketNumber: data.ticketNumber ?? `CORR-2026-${Math.floor(100000 + Math.random() * 900000)}`,
    status: 'Submitted',
    createdAt: new Date().toISOString(),
  };
}

export function createExperimentalUnverifiedInquiry(
  data: Omit<UnverifiedCorrectionInquiry, 'id' | 'ticketNumber' | 'createdAt' | 'status'>
): UnverifiedCorrectionInquiry {
  const isWalkIn = data.ownerScope === 'walkin';
  return {
    ...data,
    walkInSessionId: isWalkIn ? data.walkInSessionId ?? getActiveWalkInSessionId() : data.walkInSessionId,
    id: `inq-${Date.now()}-${nextAdapterSeq()}`,
    ticketNumber: `INQ-2026-${Math.floor(100000 + Math.random() * 900000)}`,
    status: 'Logged (Unverified Inquiry)',
    createdAt: new Date().toISOString().split('T')[0],
  };
}

export function createExperimentalSupportTicket(
  data: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>
): SupportTicket {
  return {
    ...data,
    id: `sup-${Date.now()}-${nextAdapterSeq()}`,
    status: 'Open',
    createdAt: new Date().toISOString().split('T')[0],
  };
}

export function createExperimentalUnsolicitedReport(
  data: Omit<UnsolicitedPaymentReport, 'id' | 'ticketNumber' | 'createdAt' | 'status'>
): UnsolicitedPaymentReport {
  return {
    ...data,
    id: `uns-${Date.now()}-${nextAdapterSeq()}-${Math.random().toString(36).slice(2, 5)}`,
    ticketNumber: `UNS-2026-${Math.floor(100000 + Math.random() * 900000)}`,
    status: 'Reported',
    createdAt: new Date().toISOString(),
  };
}
