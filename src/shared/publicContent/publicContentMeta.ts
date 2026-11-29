import type { LocalizedText } from './publicContentTypes';

export const CONTENT_VERSION = '2026.11-r1';
export const CONTENT_LAST_UPDATED = '2026-11-29';

export const VERIFIED_NBR_HELPLINE = '16555';
export const VERIFIED_NBR_PORTAL_URL = 'https://nbr.gov.bd/';

export const SUPPORTED_INTERNAL_ROUTES = new Set<string>([
  '/',
  '/all-taxes',
  '/travel-tax',
  '/gift-tax',
  '/login',
  '/dashboard',
  '/profile',
  '/beneficiaries',
  '/history',
  '/history?tab=received',
  '/drafts',
  '/corrections',
  '/certificates',
  '/notifications',
  '/support',
  '/support?contract=incident',
  '/guides',
  '/faq',
  '/resources',
  '/legal',
  '/privacy',
  '/terms',
  '/security',
]);

export function pickText(text: LocalizedText, isBn: boolean): string {
  return isBn ? text.bn : text.en;
}
