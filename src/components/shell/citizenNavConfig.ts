export type CitizenPrimaryLinkId = 'overview' | 'activity' | 'ledger';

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

/** Mobile bottom dock primary links (exact V1 3 routes + 4th Pay action). */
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

/** Exact V1 Pay tax anchored menu options. */
export const CITIZEN_PAY_MENU_OPTIONS = [
  { id: 'income-tax', path: '/all-taxes', en: 'Pay Income Tax', bn: 'আয়কর পরিশোধ করুন' },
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

/** Exact V1 Services section (desktop-only hidden on mobile). */
export const MOBILE_TAXPAYER_MENU_SERVICE_LINKS: readonly MobileMenuNavOption[] = [
  { id: 'drafts', path: '/drafts', en: 'Saved drafts', bn: 'সংরক্ষিত খসড়া', desktopOnly: true },
  { id: 'corrections', path: '/corrections', en: 'Correction requests', bn: 'সংশোধনের আবেদন', desktopOnly: true },
] as const;

/** Exact V1 Account section (Beneficiaries, Profile, desktop-only Profile settings). */
export const MOBILE_TAXPAYER_MENU_ACCOUNT_LINKS: readonly MobileMenuNavOption[] = [
  { id: 'beneficiaries', path: '/beneficiaries', en: 'Beneficiaries', bn: 'উপকারভোগী' },
  { id: 'profile', path: '/profile', en: 'Profile', bn: 'প্রোফাইল' },
  { id: 'settings', path: '/profile?section=settings', en: 'Profile settings', bn: 'প্রোফাইল সেটিংস', desktopOnly: true },
] as const;

/** Exact V1 Guest public mobile menu sections. */
export const MOBILE_GUEST_MENU_NAV_LINKS: readonly MobileMenuNavOption[] = [
  { id: 'home', path: '/', en: 'Home', bn: 'মূল পাতা' },
  { id: 'guides', path: '/guides', en: 'User guide', bn: 'ব্যবহার নির্দেশিকা' },
  { id: 'faq', path: '/faq', en: 'FAQ & Glossary', bn: 'প্রশ্নোত্তর' },
] as const;

export const MOBILE_GUEST_MENU_SERVICE_LINKS: readonly MobileMenuNavOption[] = [
  { id: 'incident', path: '/support?contract=incident', en: 'Security reporting', bn: 'নিরাপত্তা অভিযোগ' },
  { id: 'resources', path: '/resources', en: 'Official resources', bn: 'সরকারি লিংক' },
] as const;

export function isCitizenPrimaryLinkActive(
  id: CitizenPrimaryLinkId,
  pathname: string,
  search = ''
): boolean {
  const params = new URLSearchParams(search);
  const tab = params.get('tab') || params.get('activityView');
  const isLedgerTab = tab === 'ledger' || tab === 'financial-ledger';

  if (id === 'overview') return pathname === '/dashboard';
  if (id === 'ledger') {
    return pathname === '/ledger' || (pathname === '/history' && isLedgerTab);
  }
  return pathname === '/history' && !isLedgerTab;
}

export function isRailLinkActive(
  id: TaxpayerRailLinkId | 'profile',
  pathname: string,
  search = ''
): boolean {
  if (id === 'overview' || id === 'activity' || id === 'ledger') {
    return isCitizenPrimaryLinkActive(id, pathname, search);
  }
  if (id === 'beneficiaries') return pathname === '/beneficiaries';
  if (id === 'certificates') return pathname === '/certificates';
  if (id === 'notifications') return pathname === '/notifications';
  return pathname === '/profile';
}

const HONORIFIC_RE = /^(?:md\.?|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?|eng\.?)$/i;

export function formatAccountShortName(rawName: string): string {
  const parts = rawName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Account';
  const primary = parts.find((part) => !HONORIFIC_RE.test(part)) ?? parts[0];
  return primary.slice(0, 18);
}
