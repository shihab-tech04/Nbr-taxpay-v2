import type { UserProfile } from '../types/tax';
import { isValidSimulationTin } from '../design-system/forms/tinInputUtils';
import {
  AUTHORIZED_DIRECTORY_RECORDS,
  getAllApprovedAccounts,
  ISOLATED_SECONDARY_USER,
} from './taxpayerAccountsDirectory';

export { getAllApprovedAccounts, ISOLATED_SECONDARY_USER };

export type OtpDeliveryChannel = 'sms' | 'email';

export interface FirstLoginNotice {
  id: string;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  issuedAt: string;
}

export interface TinLookupResult {
  tin: string;
  userId: string;
  directoryMatched: true;
  maskedNameHint: string;
  maskedSms: string;
  maskedEmail: string;
  profile: UserProfile;
}

export function maskFirstThreeDigits(value: string, minDigits = 6): string {
  const digitCount = value.match(/[0-9]/g)?.length ?? 0;
  if (digitCount < minDigits) return value.trim() || '—';
  const visibleDigits = digitCount > 3 ? 3 : 0;
  let seen = 0;
  return [...value]
    .map((char) => {
      if (!/[0-9]/.test(char)) return char;
      seen += 1;
      return seen <= visibleDigits ? char : '*';
    })
    .join('');
}

export function maskHiddenEmailDomain(email: string): string {
  const trimmed = email.trim();
  if (!trimmed || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmed)) return '****';
  const at = trimmed.indexOf('@');
  const local = trimmed.slice(0, at);
  return `${local.slice(0, 2)}${'*'.repeat(Math.max(3, local.length - 2))}@****.***`;
}

export const WALKIN_GUEST_USER: UserProfile = {
  tin: '',
  name: 'Walk-In Taxpayer',
  circle: '—',
  zone: '—',
  email: '',
  phone: '',
  registeredDate: '—',
  taxpayerType: 'Individual',
};

const DIRECTORY_RECORDS = AUTHORIZED_DIRECTORY_RECORDS;

export const VALID_DEMO_OTPS = new Set(['123456', '111111']);

export function resolveAccountStorageScope(isAuthenticated: boolean, tin?: string): string {
  const cleanTin = tin?.trim() ?? '';
  if (!isAuthenticated || !isValidSimulationTin(cleanTin, true)) {
    return 'walkin';
  }
  return `acct_${cleanTin}`;
}

export function lookupTinIdentity(rawIdentifier: string): TinLookupResult | null {
  const query = rawIdentifier.trim().toLowerCase();
  if (!query) return null;
  const normalizedDigits = query.replace(/[\s-]+/g, '');
  const matched = DIRECTORY_RECORDS.find(
    (entry) =>
      entry.profile.tin === query ||
      (isValidSimulationTin(normalizedDigits, true) && entry.profile.tin === normalizedDigits) ||
      entry.userId.toLowerCase() === query
  );
  if (!matched) return null;

  return {
    tin: matched.profile.tin,
    userId: matched.userId,
    directoryMatched: true,
    maskedNameHint: `${matched.profile.name.slice(0, 2)}**** (${matched.profile.zone})`,
    maskedSms: maskFirstThreeDigits(matched.profile.phone, 6),
    maskedEmail: maskHiddenEmailDomain(matched.profile.email),
    profile: matched.profile,
  };
}

export function verifyDemoCredentials(rawIdentifier: string, password: string): TinLookupResult | null {
  const query = rawIdentifier.trim().toLowerCase();
  const matched = DIRECTORY_RECORDS.find(
    (entry) => entry.profile.tin === query || entry.userId.toLowerCase() === query
  );
  if (!matched) return null;
  if (password !== matched.password && password !== matched.profile.tin) return null;
  return lookupTinIdentity(matched.profile.tin);
}

export function getNoticesForTin(tin: string): FirstLoginNotice[] {
  const matched = DIRECTORY_RECORDS.find((entry) => entry.profile.tin === tin);
  return matched ? matched.notices : [];
}

export function verifySimulationOtp(
  otp: string
): { valid: true } | { valid: false; reason: 'format' | 'mismatch' } {
  if (!/^\d{6}$/.test(otp.trim())) {
    return { valid: false, reason: 'format' };
  }
  if (!VALID_DEMO_OTPS.has(otp.trim())) {
    return { valid: false, reason: 'mismatch' };
  }
  return { valid: true };
}

export function sanitizeReturnPath(rawReturnTo: string | null | undefined): string {
  if (!rawReturnTo) return '/dashboard';
  const trimmed = rawReturnTo.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://') || trimmed.startsWith('/login')) {
    return '/dashboard';
  }
  return trimmed;
}

export { getActiveWalkInSessionId, normalizeBdMobile, rotateWalkInSessionId } from './walkInSession';

