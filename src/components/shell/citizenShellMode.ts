import { sanitizeReturnPath } from '../../shared/accountSession';

export type CitizenShellMode = 'home' | 'home-modal' | 'private-workspace' | 'public-info';

export const CITIZEN_HOME_MODAL_ROUTES = new Set(['/login', '/all-taxes', '/travel-tax', '/gift-tax']);

export const PRIVATE_WORKSPACE_ROUTES = new Set([
  '/dashboard',
  '/beneficiaries',
  '/history',
  '/ledger',
  '/certificates',
  '/notifications',
  '/profile',
  '/account-settings',
  '/drafts',
  '/corrections',
  '/services',
  '/journey',
  '/manage-authorization',
  '/secure-workspace',
]);

const LEGACY_PATH_ALIAS_TO_PATH: Readonly<Record<string, string>> = {
  '/taxpayer_home': '/dashboard',
  '/account_settings': '/account-settings',
  '/head_catalogue': '/head-catalogue',
  '/manage_authorization': '/manage-authorization',
  '/secure_workspace': '/dashboard',
  '/user_guide': '/guides',
  '/guidance': '/guides',
  '/account_notifications': '/notifications',
  '/payment_notifications': '/notifications',
  '/account_profile': '/profile',
  '/guestwh': '/all-taxes',
  '/taxpayer_login': '/login',
};

const RETIRED_HOME_PATH_RE = /^\/(?:home-?1|home-?2|home-?3|landing|officer|officer_home|office|office-login|home)\/?$/i;

const ACTION_ALIAS_TO_PATH: Readonly<Record<string, string>> = {
  'home-1': '/',
  'home-2': '/',
  'home-3': '/',
  landing: '/',
  officer_home: '/',
  office_login: '/',
  taxpayer_home: '/dashboard',
  dashboard: '/dashboard',
  history: '/history',
  ledger: '/ledger',
  beneficiaries: '/beneficiaries',
  certificates: '/certificates',
  account_notifications: '/notifications',
  notifications: '/notifications',
  payment_notifications: '/notifications',
  account_profile: '/profile',
  account_settings: '/account-settings',
  drafts: '/dashboard',
  corrections: '/corrections',
  taxpayer_login: '/login',
  payment_details: '/history',
  verify: '/verify',
  journey: '/journey',
  services: '/services',
  head_catalogue: '/head-catalogue',
  manage_authorization: '/manage-authorization',
  secure_workspace: '/dashboard',
  glossary: '/glossary',
  guest: '/all-taxes',
  guestwh: '/all-taxes',
  travel: '/travel-tax',
  user_guide: '/guides',
  guidance: '/guides',
  incident: '/report',
};

export function resolveOriginShellContext(
  originPathname: string,
  isAuthenticated = false,
  isPreview = false
): Exclude<CitizenShellMode, 'home-modal'> {
  const clean = originPathname.length > 1 ? originPathname.replace(/\/+$/, '') : originPathname;
  if (!clean || clean === '/' || CITIZEN_HOME_MODAL_ROUTES.has(clean)) return 'home';
  if (PRIVATE_WORKSPACE_ROUTES.has(clean) && isAuthenticated && !isPreview) {
    return 'private-workspace';
  }
  return 'public-info';
}

export function resolveCitizenShellMode(
  pathname: string,
  isAuthenticated = false,
  isPreview = false
): CitizenShellMode {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (clean === '/') return 'home';
  if (CITIZEN_HOME_MODAL_ROUTES.has(clean)) return 'home-modal';
  if (PRIVATE_WORKSPACE_ROUTES.has(clean) && isAuthenticated && !isPreview) {
    return 'private-workspace';
  }
  return 'public-info';
}

export interface NormalizedCitizenLocation {
  pathname: string;
  search: string;
  changed: boolean;
}

/**
 * Canonicalizes retired Home1/Home3/landing/officer routes and V1 `?action=`
 * aliases without losing valid language/context params or creating redirect loops.
 */
export function normalizeLegacyCitizenLocation(
  pathname: string,
  search: string
): NormalizedCitizenLocation {
  const params = new URLSearchParams(search);
  let targetPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  let changed = false;

  if (RETIRED_HOME_PATH_RE.test(targetPath)) {
    targetPath = '/';
    changed = true;
  }

  const normalizedLegacy = targetPath.toLowerCase();
  if (normalizedLegacy in LEGACY_PATH_ALIAS_TO_PATH) {
    targetPath = LEGACY_PATH_ALIAS_TO_PATH[normalizedLegacy];
    changed = true;
  }

  if (params.has('fromHome2') || params.has('fromHome3')) {
    params.delete('fromHome2');
    params.delete('fromHome3');
    changed = true;
  }

  const rawAction = params.get('action')?.trim().toLowerCase();
  if (rawAction && rawAction in ACTION_ALIAS_TO_PATH) {
    const mapped = ACTION_ALIAS_TO_PATH[rawAction];
    params.delete('action');
    if (targetPath === '/' || targetPath === mapped) {
      targetPath = mapped;
    }
    changed = true;
  }

  const nextSearch = params.toString();
  const formattedSearch = nextSearch ? `?${nextSearch}` : '';
  if (targetPath === pathname && formattedSearch === search) {
    return { pathname, search, changed: false };
  }
  return { pathname: targetPath, search: formattedSearch, changed };
}

export function resolveContextualReturnPath(
  state: unknown,
  fallbackPath: string
): string {
  const obj = state && typeof state === 'object' ? (state as Record<string, unknown>) : null;
  const raw = typeof obj?.returnPath === 'string' ? obj.returnPath : typeof obj?.fromPath === 'string' ? obj.fromPath : '';
  const trimmed = raw.trim();
  if (!trimmed) return fallbackPath;
  if (trimmed === '/') return '/';
  const sanitized = sanitizeReturnPath(trimmed);
  if (sanitized === '/dashboard' && !trimmed.startsWith('/dashboard')) return fallbackPath;
  return sanitized;
}
