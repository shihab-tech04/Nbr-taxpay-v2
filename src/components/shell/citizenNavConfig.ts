type CitizenPrimaryLinkId = 'overview' | 'activity' | 'ledger';

interface CitizenNavOption {
  id: CitizenPrimaryLinkId;
  path: string;
  en: string;
  bn: string;
}

export const CITIZEN_SIGNED_IN_PRIMARY_LINKS: readonly CitizenNavOption[] = [
  { id: 'overview', path: '/dashboard', en: 'Overview', bn: 'সংক্ষিপ্ত বিবরণ' },
  { id: 'activity', path: '/history', en: 'Activity', bn: 'লেনদেন' },
  { id: 'ledger', path: '/ledger', en: 'Tax Ledger', bn: 'কর লেজার' },
] as const;

export const CITIZEN_PAY_MENU_OPTIONS = [
  { id: 'income-tax', path: '/all-taxes', en: 'Pay Income Tax', bn: 'আয়কর পরিশোধ করুন' },
  { id: 'travel-tax', path: '/travel-tax', en: 'Travel Tax', bn: 'ভ্রমণ কর' },
  { id: 'gift-tax', path: '/gift-tax', en: 'Gift Tax', bn: 'দানকর' },
] as const;

export function isCitizenPrimaryLinkActive(
  id: CitizenPrimaryLinkId,
  pathname: string,
  search = ''
): boolean {
  const params = new URLSearchParams(search);
  const tab = params.get('tab') || params.get('activityView');
  const isLedgerTab = tab === 'ledger' || tab === 'financial-ledger';

  if (id === 'overview') {
    return pathname === '/dashboard';
  }
  if (id === 'ledger') {
    return pathname === '/ledger' || (pathname === '/history' && isLedgerTab);
  }
  return pathname === '/history' && !isLedgerTab;
}

const HONORIFIC_RE = /^(?:md\.?|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?|eng\.?)$/i;

export function formatAccountShortName(rawName: string): string {
  const parts = rawName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Account';
  const primary = parts.find((part) => !HONORIFIC_RE.test(part)) ?? parts[0];
  return primary.slice(0, 18);
}
