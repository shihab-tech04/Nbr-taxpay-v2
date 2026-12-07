import type { GiftPartyRecord } from '../types/giftTax';
import type { Beneficiary } from '../types/tax';
import { isValidSimulationTin } from '../design-system/forms/tinInputUtils';
import { lookupTinIdentity } from './accountSession';
import { PUBLIC_PREVIEW } from './previewMode';

const SAMPLE_TAXPAYER_RECORDS: readonly GiftPartyRecord[] = [
  { tin: '992384102938', name: 'Mrs. Fatema Begum', classification: 'Individual' },
  { tin: '773492019283', name: 'Tanvir Islam', classification: 'Individual' },
  { tin: '112938475601', name: 'GreenCorp Ltd.', classification: 'Company' },
  { tin: '445566778899', name: 'Karim Chowdhury', classification: 'Individual' },
  { tin: '556677889900', name: 'Farhana Rahman', classification: 'Individual' },
];

export const DIRECTORY_SUGGESTED_TINS: readonly string[] = [
  '882349102384',
  '112233445566',
  ...SAMPLE_TAXPAYER_RECORDS.map((r) => r.tin),
  ...Array.from({ length: 23 }, (_, idx) => String(882349102403 + idx)),
];

export function buildSuggestedTinList(beneficiaries: readonly Beneficiary[] = []): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const b of beneficiaries) {
    const clean = b.tin.trim();
    if (isValidSimulationTin(clean, true) && !seen.has(clean)) {
      seen.add(clean);
      ordered.push(clean);
    }
  }
  for (const tin of DIRECTORY_SUGGESTED_TINS) {
    if (!seen.has(tin)) {
      seen.add(tin);
      ordered.push(tin);
    }
  }
  return ordered;
}

export function lookupTaxpayerDirectoryRecord(
  rawTin: string,
  beneficiaries: readonly Beneficiary[] = []
): GiftPartyRecord | null {
  const cleanTin = rawTin.trim();
  if (!isValidSimulationTin(cleanTin, true)) return null;
  const acct = lookupTinIdentity(cleanTin);
  const sample = SAMPLE_TAXPAYER_RECORDS.find((p) => p.tin === cleanTin);

  const ben = beneficiaries.find((b) => b.tin.trim() === cleanTin);
  if (ben) {
    const relTag =
      ben.relationship === 'Others' && ben.relationshipNote?.trim()
        ? ben.relationshipNote.trim()
        : ben.relationship;
    return {
      tin: cleanTin,
      name: ben.name.trim() || acct?.profile.name || sample?.name || relTag,
      classification: 'Saved Beneficiary',
      relationship: ben.relationship,
      relationshipTag: relTag,
    };
  }

  if (acct) {
    return {
      tin: acct.tin,
      name: acct.profile.name,
      classification: acct.profile.taxpayerType,
    };
  }

  return sample ? { ...sample } : null;
}

export type TinDirectoryLookupResolution =
  | { status: 'invalid'; errorMessage: string }
  | { status: 'not_found'; errorMessage: string }
  | { status: 'unavailable'; errorMessage: string }
  | { status: 'found'; record: GiftPartyRecord };

export const SIM_TIN_LOOKUP_FAIL_ONCE_KEY = '__sohojkor_sim_tin_lookup_fail_once';

function consumeControlledLookupFailure(): boolean {
  if (PUBLIC_PREVIEW || typeof window === 'undefined') return false;
  try {
    if (window.sessionStorage?.getItem(SIM_TIN_LOOKUP_FAIL_ONCE_KEY) === '1') {
      window.sessionStorage.removeItem(SIM_TIN_LOOKUP_FAIL_ONCE_KEY);
      return true;
    }
  } catch {
    // Ignore storage restriction
  }
  return false;
}

export function resolveTinDirectoryLookup(options: {
  rawTin: string;
  isAuthenticated: boolean;
  beneficiaries: readonly Beneficiary[];
  lang: 'en' | 'bn';
  fallbackLookup?: (cleanTin: string) => GiftPartyRecord | null;
  invalidMessage?: string;
  notFoundMessage?: string;
  unavailableMessage?: string;
}): TinDirectoryLookupResolution {
  const cleanTin = options.rawTin.trim();
  const isBn = options.lang === 'bn';
  if (!isValidSimulationTin(cleanTin, true)) {
    return {
      status: 'invalid',
      errorMessage:
        options.invalidMessage ??
        (isBn ? 'অনুগ্রহ করে ১২ ডিজিটের সঠিক টিআইএন লিখুন।' : 'Please enter a valid 12-digit numeric TIN.'),
    };
  }
  const unavailableFallback =
    options.unavailableMessage ??
    (isBn
      ? 'টিআইএন যাচাইকরণে সময় শেষ হয়েছে বা সেবাটি সাময়িকভাবে অনুপলব্ধ। অনুগ্রহ করে আবার চেষ্টা করুন।'
      : 'TIN lookup timed out or is temporarily unavailable. Please retry.');
  if (consumeControlledLookupFailure()) {
    return { status: 'unavailable', errorMessage: unavailableFallback };
  }
  const scopedBeneficiaries = options.isAuthenticated ? options.beneficiaries : [];
  let found = lookupTaxpayerDirectoryRecord(cleanTin, scopedBeneficiaries);
  if (!found && options.fallbackLookup) {
    try {
      found = options.fallbackLookup(cleanTin);
    } catch {
      return { status: 'unavailable', errorMessage: unavailableFallback };
    }
  }
  if (!found) {
    return {
      status: 'not_found',
      errorMessage:
        options.notFoundMessage ??
        (isBn
          ? 'এই ১২ ডিজিটের টিআইএন-এর জন্য কোনো করদাতার তথ্য পাওয়া যায়নি।'
          : 'Taxpayer record unavailable for this 12-digit TIN.'),
    };
  }
  return { status: 'found', record: found };
}
