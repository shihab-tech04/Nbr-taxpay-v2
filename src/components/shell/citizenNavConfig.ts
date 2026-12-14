export type CitizenPrimaryLinkId = 'overview' | 'activity' | 'ledger';

export type MobileDockSlotId = 'overview' | 'activity' | 'pay' | 'beneficiaries' | 'more';

export type TaxpayerRailLinkId =
  | 'overview'
  | 'beneficiaries'
  | 'activity'
  | 'ledger'
  | 'certificates'
  | 'notifications';

export interface CitizenNavOption {
  id: CitizenPrimaryLinkId;
  path: string;
  en: string;
  bn: string;
}

export interface MobileDockSlotOption {
  id: MobileDockSlotId;
  kind: 'route' | 'pay' | 'more';
  path?: string;
  en: string;
  bn: string;
}

export interface TaxpayerRailNavOption {
  id: TaxpayerRailLinkId;
  path: string;
  en: string;
  bn: string;
}

export interface MobileMenuNavOption {
  id: string;
  path: string;
  en: string;
  bn: string;
  desktopOnly?: boolean;
}

/** Exact V1 5-slot mobile bottom dock for signed-in taxpayers (N01-N06). */
export const MOBILE_TAXPAYER_DOCK_SLOTS: readonly MobileDockSlotOption[] = [
  { id: 'overview', kind: 'route', path: '/dashboard', en: 'Overview', bn: 'সংক্ষিপ্ত বিবরণ' },
  { id: 'activity', kind: 'route', path: '/history', en: 'Activity', bn: 'লেনদেন' },
  { id: 'pay', kind: 'pay', en: 'Pay tax', bn: 'কর পরিশোধ' },
  { id: 'beneficiaries', kind: 'route', path: '/beneficiaries', en: 'Beneficiaries', bn: 'উপকারভোগী' },
  { id: 'more', kind: 'more', en: 'More', bn: 'আরও' },
] as const;

/** Core 3 taxpayer primary links used in desktop/drawer routing helpers. */
export const CITIZEN_SIGNED_IN_PRIMARY_LINKS: readonly CitizenNavOption[] = [
  { id: 'overview', path: '/dashboard', en: 'Overview', bn: 'সংক্ষিপ্ত বিবরণ' },
  { id: 'activity', path: '/history', en: 'Activity', bn: 'লেনদেন' },
  { id: 'ledger', path: '/ledger', en: 'Tax ledger', bn: 'কর লেজার' },
] as const;

/** Exact V1 6 primary desktop left-rail navigation links in authoritative order. */
export const TAXPAYER_RAIL_PRIMARY_LINKS: readonly TaxpayerRailNavOption[] = [
  { id: 'overview', path: '/dashboard', en: 'Overview', bn: 'সংক্ষিপ্ত বিবরণ' },
  { id: 'beneficiaries', path: '/beneficiaries', en: 'Beneficiaries', bn: 'উপকারভোগী' },
  { id: 'activity', path: '/history', en: 'Activity', bn: 'লেনদেন' },
  { id: 'ledger', path: '/ledger', en: 'Tax ledger', bn: 'কর লেজার' },
  { id: 'certificates', path: '/certificates', en: 'Tax credit certificates', bn: 'কর ক্রেডিট সনদপত্র' },
  { id: 'notifications', path: '/notifications', en: 'Notifications', bn: 'বিজ্ঞপ্তি' },
] as const;

/** Exact V1 Pay tax anchored menu options (N14: exact sentence case). */
export const CITIZEN_PAY_MENU_OPTIONS = [
  { id: 'income-tax', path: '/all-taxes', en: 'Pay income tax', bn: 'আয়কর পরিশোধ করুন' },
  { id: 'travel-tax', path: '/travel-tax', en: 'Travel tax', bn: 'ভ্রমণ কর' },
  { id: 'gift-tax', path: '/gift-tax', en: 'Gift tax', bn: 'দানকর' },
] as const;

/** Exact V1 Services & menu dialog navigation section for signed-in taxpayers. */
export const MOBILE_TAXPAYER_MENU_NAV_LINKS: readonly MobileMenuNavOption[] = [
  { id: 'overview', path: '/dashboard', en: 'Overview', bn: 'সংক্ষিপ্ত বিবরণ' },
  { id: 'activity', path: '/history', en: 'Activity', bn: 'লেনদেন' },
  { id: 'ledger', path: '/ledger', en: 'Tax ledger', bn: 'কর লেজার' },
  { id: 'certificates', path: '/certificates', en: 'Tax credit certificates', bn: 'কর ক্রেডিট সনদপত্র' },
  { id: 'notifications', path: '/notifications', en: 'Notifications', bn: 'বিজ্ঞপ্তি' },
] as const;

/** Exact V1 Services section in signed-in drawer (N17). */
export const MOBILE_TAXPAYER_MENU_SERVICE_LINKS: readonly MobileMenuNavOption[] = [
  { id: 'services', path: '/services', en: 'Payment services', bn: 'কর পরিশোধ সেবা' },
  { id: 'journey', path: '/journey', en: 'Tax journey', bn: 'কর যাত্রা' },
] as const;

/** Exact V1 Account section in signed-in drawer. */
export const MOBILE_TAXPAYER_MENU_ACCOUNT_LINKS: readonly MobileMenuNavOption[] = [
  { id: 'beneficiaries', path: '/beneficiaries', en: 'Beneficiaries', bn: 'উপকারভোগী' },
  { id: 'profile', path: '/profile', en: 'Profile', bn: 'প্রোফাইল' },
  { id: 'settings', path: '/account-settings', en: 'Profile settings', bn: 'প্রোফাইল সেটিংস' },
] as const;

/** Exact V1 Guest public mobile menu sections (N15-N16). */
export const MOBILE_GUEST_MENU_NAV_LINKS: readonly MobileMenuNavOption[] = [
  { id: 'home', path: '/', en: 'Home', bn: 'মূল পাতা' },
  { id: 'verify', path: '/verify', en: 'Payment status', bn: 'পেমেন্টের অবস্থা' },
  { id: 'help', path: '/guides?category=security', en: 'Help', bn: 'সহায়তা' },
] as const;

export const MOBILE_GUEST_MENU_SERVICE_LINKS: readonly MobileMenuNavOption[] = [
  { id: 'incident', path: '/report', en: 'Security reporting', bn: 'নিরাপত্তা অভিযোগ' },
  { id: 'head-catalogue', path: '/head-catalogue', en: 'Payment head catalogue', bn: 'কর খাতের তালিকা' },
] as const;

const DESKTOP_ACTIVITY_PATHS = new Set(['/history', '/journey', '/corrections', '/verify']);
const MOBILE_OVERVIEW_PATHS = new Set(['/dashboard', '/taxpayer_home']);
const MOBILE_ACTIVITY_PATHS = new Set(['/history', '/journey', '/corrections', '/certificates', '/verify']);
const MOBILE_BENEFICIARIES_PATHS = new Set(['/beneficiaries']);
const MOBILE_MORE_PATHS = new Set([
  '/ledger',
  '/profile',
  '/account-settings',
  '/notifications',
  '/services',
  '/manage-authorization',
  '/secure-workspace',
]);

export function isCitizenPrimaryLinkActive(
  id: CitizenPrimaryLinkId,
  pathname: string,
  search = ''
): boolean {
  const params = new URLSearchParams(search);
  const tab = params.get('tab') || params.get('activityView');
  const isLedgerTab = tab === 'ledger' || tab === 'financial-ledger';

  if (id === 'overview') return MOBILE_OVERVIEW_PATHS.has(pathname);
  if (id === 'ledger') {
    return pathname === '/ledger' || (pathname === '/history' && isLedgerTab);
  }
  return DESKTOP_ACTIVITY_PATHS.has(pathname) && !(pathname === '/history' && isLedgerTab);
}

/**
 * Exact V1 mobile 5-slot dock active matcher (N07-N09).
 * Pay is never active, and Overview / Activity / Beneficiaries / More are mutually exclusive.
 */
export function isMobileDockSlotActive(
  slotId: MobileDockSlotId,
  pathname: string,
  search = ''
): boolean {
  const params = new URLSearchParams(search);
  const tab = params.get('tab') || params.get('activityView');
  const isLedgerTab = pathname === '/history' && (tab === 'ledger' || tab === 'financial-ledger');

  switch (slotId) {
    case 'overview':
      return MOBILE_OVERVIEW_PATHS.has(pathname);
    case 'activity':
      return MOBILE_ACTIVITY_PATHS.has(pathname) && !isLedgerTab;
    case 'pay':
      return false;
    case 'beneficiaries':
      return MOBILE_BENEFICIARIES_PATHS.has(pathname);
    case 'more':
      return MOBILE_MORE_PATHS.has(pathname) || isLedgerTab;
  }
}

export function isRailLinkActive(
  id: TaxpayerRailLinkId | 'profile' | 'settings',
  pathname: string,
  search = ''
): boolean {
  if (id === 'overview' || id === 'activity' || id === 'ledger') {
    return isCitizenPrimaryLinkActive(id, pathname, search);
  }
  if (id === 'beneficiaries') return pathname === '/beneficiaries';
  if (id === 'certificates') return pathname === '/certificates';
  if (id === 'notifications') return pathname === '/notifications';
  const section = new URLSearchParams(search).get('section');
  if (id === 'settings') {
    return pathname === '/account-settings' || (pathname === '/profile' && section === 'settings');
  }
  return pathname === '/profile' && section !== 'settings';
}

const HONORIFIC_RE = /^(?:md\.?|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?|eng\.?)$/i;

export function formatAccountShortName(rawName: string): string {
  const parts = rawName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Account';
  const primary = parts.find((part) => !HONORIFIC_RE.test(part)) ?? parts[0];
  return primary.slice(0, 18);
}
