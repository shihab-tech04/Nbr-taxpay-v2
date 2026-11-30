export type PublicIncidentCategory = 'payment' | 'reference' | 'security';

export interface PublicIncidentSubmission {
  trackingReference: string;
  category: PublicIncidentCategory;
  details: string;
  requestKey: string;
  submittedAt: string;
  provenance: 'LOCAL_SYNTHETIC_ADAPTER';
  officialPersisted: false;
}

export type PublicIncidentSubmitResult =
  | { status: 'submitted'; record: PublicIncidentSubmission }
  | { status: 'unavailable'; message: string }
  | { status: 'retryable_error'; reason: 'timeout' | 'error'; message: string };

export const PUBLIC_INCIDENT_CATEGORIES: readonly {
  value: PublicIncidentCategory;
  labelEn: string;
  labelBn: string;
}[] = [
  { value: 'payment', labelEn: 'Payment or challan issue', labelBn: 'পেমেন্ট বা চালান সংক্রান্ত সমস্যা' },
  { value: 'reference', labelEn: 'Reference or receipt lookup', labelBn: 'রেফারেন্স বা রসিদ অনুসন্ধান সমস্যা' },
  { value: 'security', labelEn: 'Security or portal concern', labelBn: 'নিরাপত্তা বা পোর্টাল সংক্রান্ত বিষয়' },
];

export function createIncidentRequestKey(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = (Date.now() + i * 37) % 256;
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `inc-key-${hex}`;
}

export function validatePublicIncidentInput(
  input: { category: PublicIncidentCategory | ''; details: string },
  isBn: boolean
): { category?: string; details?: string } {
  const errors: { category?: string; details?: string } = {};
  if (!input.category || !PUBLIC_INCIDENT_CATEGORIES.some((c) => c.value === input.category)) {
    errors.category = isBn ? 'অনুগ্রহ করে সমস্যার ধরন নির্বাচন করুন।' : 'Select an incident category.';
  }
  const len = input.details.trim().length;
  if (len < 10) {
    errors.details = isBn
      ? 'অনুগ্রহ করে কমপক্ষে ১০ অক্ষরের বিবরণ লিখুন।'
      : 'Please provide at least 10 characters describing the issue.';
  } else if (len > 500) {
    errors.details = isBn
      ? 'বিবরণ সর্বোচ্চ ৫০০ অক্ষরের মধ্যে হতে হবে।'
      : 'Description must be 500 characters or fewer.';
  }
  return errors;
}

const isolatedIncidentStore = new Map<string, PublicIncidentSubmission>();

export function clearIsolatedIncidentStoreForTest(): void {
  isolatedIncidentStore.clear();
}

export function submitPublicIncidentReport(
  params: {
    category: PublicIncidentCategory;
    details: string;
    requestKey: string;
    isPreview: boolean;
    isBn?: boolean;
    simulateOutcome?: 'success' | 'timeout' | 'error';
  }
): PublicIncidentSubmitResult {
  const isBn = Boolean(params.isBn);
  if (params.isPreview) {
    return {
      status: 'unavailable',
      message: isBn
        ? 'পাবলিক প্রিভিউ সংস্করণে সাধারণ অভিযোগ জমা দেওয়া বন্ধ আছে। অনুগ্রহ করে ১৬৫৫৫ হেল্পলাইনে যোগাযোগ করুন।'
        : 'Public incident submission is unavailable in this hosted preview. No tracking reference was issued; call 16555 or use the verified NBR portal.',
    };
  }

  if (params.simulateOutcome === 'timeout' || params.simulateOutcome === 'error') {
    return {
      status: 'retryable_error',
      reason: params.simulateOutcome,
      message:
        params.simulateOutcome === 'timeout'
          ? isBn
            ? 'অনুরোধের সময় শেষ হয়েছে। আপনার লেখা সংরক্ষিত আছে — একই অনুরোধ পুনরায় চেষ্টা করুন।'
            : 'Request timed out. Your details remain preserved — retry the same submission.'
          : isBn
            ? 'অস্থায়ী ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'Temporary submission error. Please retry.',
    };
  }

  const existing = isolatedIncidentStore.get(params.requestKey);
  if (existing) {
    return { status: 'submitted', record: existing };
  }

  const suffix = params.requestKey.replace(/^inc-key-/, '').slice(0, 8) || 'LOCAL01';
  const created: PublicIncidentSubmission = {
    trackingReference: `INC-SIM-${suffix}`,
    category: params.category,
    details: params.details.trim(),
    requestKey: params.requestKey,
    submittedAt: new Date().toISOString(),
    provenance: 'LOCAL_SYNTHETIC_ADAPTER',
    officialPersisted: false,
  };
  isolatedIncidentStore.set(params.requestKey, created);
  return { status: 'submitted', record: created };
}
