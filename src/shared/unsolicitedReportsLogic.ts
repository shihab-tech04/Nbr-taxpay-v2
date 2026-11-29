import type {
  Language,
  UnsolicitedPaymentReport,
  UnsolicitedReportReason,
  UnsolicitedReportStatus,
} from '../types/tax';
import type { ReceivedPaymentEntry } from './receivedPaymentsLogic';
import { buildUnsolicitedReportNotification, prependScopedNotification } from './domainNotifications';
import { createExperimentalUnsolicitedReport } from './mockLedgerAdapter';
import type { ScopedDomainData } from './scopedDomainSeeds';

export const UNSOLICITED_REPORT_REASONS: readonly {
  value: UnsolicitedReportReason;
  labelEn: string;
  labelBn: string;
}[] = [
  {
    value: 'unauthorized_tin_use',
    labelEn: 'Unauthorized use of my TIN',
    labelBn: 'আমার টিআইএন-এর অননুমোদিত ব্যবহার',
  },
  {
    value: 'unknown_payer',
    labelEn: 'Unrecognized or unknown payer',
    labelBn: 'অপরিচিত বা অজানা প্রদানকারী',
  },
  {
    value: 'wrong_allocation_amount',
    labelEn: 'Incorrect allocation amount or tax head',
    labelBn: 'ভুল বরাদ্দকৃত অর্থ বা কর খাত',
  },
  {
    value: 'unrecognized_purpose',
    labelEn: 'Unrecognized transaction or tax purpose',
    labelBn: 'অপরিচিত লেনদেন বা করের উদ্দেশ্য',
  },
];

export const ACTIVE_UNSOLICITED_STATUSES: readonly UnsolicitedReportStatus[] = [
  'Reported',
  'Under Review',
];

export function isActiveUnsolicitedReport(report: UnsolicitedPaymentReport): boolean {
  return ACTIVE_UNSOLICITED_STATUSES.includes(report.status);
}

export function getUnsolicitedReasonLabel(
  reason: UnsolicitedReportReason,
  lang: Language | boolean
): string {
  const isBn = lang === true || lang === 'bn';
  const match = UNSOLICITED_REPORT_REASONS.find((item) => item.value === reason);
  if (!match) return reason;
  return isBn ? match.labelBn : match.labelEn;
}

export function getUnsolicitedStatusLabel(
  status: UnsolicitedReportStatus,
  lang: Language | boolean
): string {
  const isBn = lang === true || lang === 'bn';
  if (!isBn) return status;
  if (status === 'Reported') return 'প্রতিবেদিত (Reported)';
  if (status === 'Under Review') return 'পর্যালোচনাধীন';
  return 'নিষ্পত্তিকৃত';
}

export function findActiveReportForRef(
  reports: readonly UnsolicitedPaymentReport[],
  recipientScope: string,
  originalTransactionRef: string
): UnsolicitedPaymentReport | undefined {
  const cleanRef = originalTransactionRef.trim();
  return reports.find(
    (r) =>
      r.recipientScope === recipientScope &&
      r.originalTransactionRef === cleanRef &&
      isActiveUnsolicitedReport(r)
  );
}

export interface UnsolicitedReportValidationInput {
  originalTransactionRef: string;
  reason: UnsolicitedReportReason | '';
  details: string;
}

export interface UnsolicitedReportFieldErrors {
  reason?: string;
  details?: string;
  banner?: string;
}

export function validateUnsolicitedReportForm(
  input: UnsolicitedReportValidationInput,
  existingReports: readonly UnsolicitedPaymentReport[],
  recipientScope: string,
  lang: Language | boolean = 'en'
): UnsolicitedReportFieldErrors {
  const isBn = lang === true || lang === 'bn';
  const errors: UnsolicitedReportFieldErrors = {};

  if (!input.reason || !UNSOLICITED_REPORT_REASONS.some((r) => r.value === input.reason)) {
    errors.reason = isBn ? 'অনুগ্রহ করে প্রতিবেদন করার কারণ নির্বাচন করুন।' : 'Please select a reason for reporting this payment.';
  }

  const len = input.details.trim().length;
  if (len < 10 || len > 500) {
    errors.details = isBn
      ? 'বিস্তারিত বিবরণ ১০ থেকে ৫০০ অক্ষরের মধ্যে হতে হবে।'
      : 'Please provide details between 10 and 500 characters.';
  }

  if (findActiveReportForRef(existingReports, recipientScope, input.originalTransactionRef)) {
    errors.banner = isBn
      ? 'এই লেনদেনের বিপরীতে ইতিমধ্যেই একটি সক্রিয় প্রতিবেদন জমা আছে।'
      : 'An active unsolicited payment report already exists for this transaction reference.';
  }

  return errors;
}

export function appendUnsolicitedReportSafely(
  curr: ScopedDomainData,
  entries: readonly ReceivedPaymentEntry[],
  input: {
    originalTransactionRef: string;
    reason: UnsolicitedReportReason;
    details: string;
  },
  activeScope: string,
  isAuthenticated: boolean,
  userTin: string,
  prebuilt?: UnsolicitedPaymentReport
): {
  created: UnsolicitedPaymentReport | null;
  errorCode?: 'unauthorized' | 'not_found' | 'invalid_input' | 'duplicate';
  next: ScopedDomainData;
} {
  if (!isAuthenticated || !activeScope || activeScope === 'walkin' || !/^\d{12}$/.test(userTin.trim())) {
    return { created: null, errorCode: 'unauthorized', next: curr };
  }

  const cleanRef = input.originalTransactionRef.trim();
  const matchedEntry = entries.find((e) => e.originalTransactionRef === cleanRef);
  if (!matchedEntry) {
    return { created: null, errorCode: 'not_found', next: curr };
  }

  const existing = curr.unsolicitedReports ?? [];
  if (findActiveReportForRef(existing, activeScope, cleanRef)) {
    return { created: null, errorCode: 'duplicate', next: curr };
  }

  const fieldErrors = validateUnsolicitedReportForm(input, existing, activeScope, 'en');
  if (fieldErrors.reason || fieldErrors.details || fieldErrors.banner) {
    return { created: null, errorCode: 'invalid_input', next: curr };
  }

  const created =
    prebuilt ??
    createExperimentalUnsolicitedReport({
      recipientScope: activeScope,
      recipientTin: userTin.trim(),
      originalTransactionRef: matchedEntry.originalTransactionRef,
      challanNumber: matchedEntry.challanNumber,
      payerTin: matchedEntry.payerTin,
      payerName: matchedEntry.payerName,
      allocatedAmount: matchedEntry.allocatedAmount,
      reason: input.reason,
      details: input.details.trim(),
    });

  return {
    created,
    next: {
      ...curr,
      unsolicitedReports: [created, ...existing],
      notifications: prependScopedNotification(
        curr.notifications,
        buildUnsolicitedReportNotification(activeScope, created)
      ),
    },
  };
}
