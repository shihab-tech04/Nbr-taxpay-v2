import type { PaymentTransaction } from '../types/tax';

export type LookupOutcome =
  | { kind: 'too_short'; reference: string }
  | { kind: 'invalid'; reference: string }
  | { kind: 'service_unavailable'; reference: string }
  | { kind: 'unauthorized'; reference: string }
  | { kind: 'matched_sample'; reference: string; transaction: PaymentTransaction }
  | { kind: 'not_found'; reference: string };

export interface RecordLookupContext {
  isPreviewMode: boolean;
  serviceAvailable: boolean;
  signedIn: boolean;
  receiptMobile?: string;
}

export interface RecordVerificationServiceStatus {
  available: boolean;
  mode: 'unavailable' | 'live';
  reason: 'payment_verification_unconfigured';
}

// Record verification is a dedicated payment-record capability and must NEVER be
// inferred from branding/banner CMS configuration.
export function getRecordVerificationServiceStatus(): RecordVerificationServiceStatus {
  return {
    available: false,
    mode: 'unavailable',
    reason: 'payment_verification_unconfigured',
  };
}

const VALID_REFERENCE_PATTERN = /^[A-Za-z0-9\-/_.]+$/;

export function sanitizeReferenceQuery(value: string): string {
  return value.trim();
}

const normalizeBdMobile = (raw?: string): string => (raw ?? '').replace(/\D/g, '').slice(-11);

export function evaluateRecordLookup(
  rawReference: string,
  transactions: PaymentTransaction[],
  context: RecordLookupContext
): LookupOutcome | null {
  const reference = sanitizeReferenceQuery(rawReference);
  if (!reference) return null;
  if (reference.length < 6) return { kind: 'too_short', reference };
  if (!VALID_REFERENCE_PATTERN.test(reference)) return { kind: 'invalid', reference };
  const needle = reference.toUpperCase();
  const matchesRef = (tx: PaymentTransaction) =>
    tx.transactionRef.toUpperCase() === needle || tx.challanNumber.toUpperCase() === needle || tx.bankRef.toUpperCase() === needle;
  if (!context.signedIn && !context.isPreviewMode) {
    const guestMobile = normalizeBdMobile(context.receiptMobile);
    if (/^01\d{9}$/.test(guestMobile)) {
      const guestMatch = transactions.find(
        (tx) =>
          !tx.claimedByTin &&
          !tx.claimedAt &&
          tx.originMode === 'walk_in' &&
          (!tx.ownerScope || tx.ownerScope === 'walkin') &&
          matchesRef(tx) &&
          normalizeBdMobile(tx.receiptMobile || tx.travelDetails?.contactMobile) === guestMobile
      );
      if (guestMatch) return { kind: 'matched_sample', reference, transaction: guestMatch };
    }
  }
  if (context.isPreviewMode || !context.serviceAvailable) return { kind: 'service_unavailable', reference };
  if (!context.signedIn) return { kind: 'unauthorized', reference };
  const matched = transactions.find(matchesRef);
  return matched ? { kind: 'matched_sample', reference, transaction: matched } : { kind: 'not_found', reference };
}
