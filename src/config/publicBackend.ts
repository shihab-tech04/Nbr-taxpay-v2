/**
 * Public browser configuration matching the original approved backend contract.
 * No hosted endpoint or key is embedded by default.
 * NEVER place Supabase secret/service-role keys in this module or Vite output.
 */

export const ORIGINAL_CMS_URL = 'https://eyqhoavnitkrajvyqvxn.supabase.co';
export const BUSINESS_BACKEND_URL = 'https://gmuhitmaynfhipcvbvkh.supabase.co';

export interface PublicBackendEnvInput {
  VITE_SUPABASE_URL?: unknown;
  VITE_SUPABASE_PUBLISHABLE_KEY?: unknown;
  VITE_SUPABASE_ANON_KEY?: unknown;
  VITE_SUPABASE_DISABLED?: unknown;
  VITE_CMS_REALTIME_ENABLED?: unknown;
  VITE_CMS_PUBLICATION_NOTICES?: unknown;
  VITE_TAXPAY_CMS_SUPABASE_URL?: unknown;
  VITE_TAXPAY_CMS_SUPABASE_PUBLISHABLE_KEY?: unknown;
  BASE_URL?: unknown;
  DEV?: unknown;
}

export interface PublicBackendConfig {
  readonly url: string;
  readonly publishableKey: string;
  readonly disabled: boolean;
  readonly isDev: boolean;
  readonly baseUrl: string;
  readonly configured: boolean;
  readonly cmsRealtimeEnabled: boolean;
  readonly keySource: 'publishable' | 'anon_fallback' | 'none';
  readonly databasePurpose: string;
}

export interface PublicCmsConfig extends PublicBackendConfig {
  readonly authority: 'original_cms' | 'isolated_fixture' | 'unconfigured';
}

const SECRET_KEY_PREFIXES = ['sb_secret_', 'service_role'];
const PUBLISHABLE_KEY_RE = /^sb_publishable_[A-Za-z0-9_-]+$/;
const ISOLATED_FIXTURE_URL_RE =
  /^(https?:\/\/)([^/]+\.(?:invalid|local)|localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?)(?:\/.*)?$/i;

function cleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeOriginUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

export function isBusinessBackendUrl(rawUrl: string): boolean {
  const normalized = normalizeOriginUrl(rawUrl).toLowerCase();
  return normalized === BUSINESS_BACKEND_URL || normalized.startsWith(`${BUSINESS_BACKEND_URL}/`);
}

function isRejectedSecretKey(key: string): boolean {
  if (!key) return false;
  if (SECRET_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) return true;
  if (key.split('.').length === 3) {
    try {
      const base64 = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const decoded = typeof atob === 'function' ? atob(base64) : Buffer.from(base64, 'base64').toString('utf8');
      if (/"role"\s*:\s*"service_role"/i.test(decoded)) return true;
    } catch {
      // Malformed JWT payload; keep standard publishable key check
    }
  }
  return false;
}

function resolveEnvPair(overrideEnv?: PublicBackendEnvInput) {
  const viteEnv: PublicBackendEnvInput =
    overrideEnv ?? (typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env as PublicBackendEnvInput) : {});
  const processEnv: PublicBackendEnvInput =
    !overrideEnv && typeof process !== 'undefined' && process.env ? (process.env as PublicBackendEnvInput) : {};
  return { viteEnv, processEnv };
}

function readEnvValue(pair: { viteEnv: PublicBackendEnvInput; processEnv: PublicBackendEnvInput }, key: keyof PublicBackendEnvInput): string {
  return cleanString(pair.viteEnv[key]) || cleanString(pair.processEnv[key]);
}

function isRealtimeEnabled(pair: { viteEnv: PublicBackendEnvInput; processEnv: PublicBackendEnvInput }): boolean {
  return (
    readEnvValue(pair, 'VITE_CMS_REALTIME_ENABLED').toLowerCase() === 'true' ||
    readEnvValue(pair, 'VITE_CMS_PUBLICATION_NOTICES').toLowerCase() === 'true'
  );
}

export function readPublicBackendConfig(overrideEnv?: PublicBackendEnvInput): PublicBackendConfig {
  const pair = resolveEnvPair(overrideEnv);
  const rawUrl = readEnvValue(pair, 'VITE_SUPABASE_URL');
  const rawPublishable = readEnvValue(pair, 'VITE_SUPABASE_PUBLISHABLE_KEY');
  const rawAnon = readEnvValue(pair, 'VITE_SUPABASE_ANON_KEY');
  const disabled = readEnvValue(pair, 'VITE_SUPABASE_DISABLED').toLowerCase() === 'true';
  const safePublishable = isRejectedSecretKey(rawPublishable) ? '' : rawPublishable;
  const safeAnon = isRejectedSecretKey(rawAnon) ? '' : rawAnon;
  const keySource: PublicBackendConfig['keySource'] = safePublishable ? 'publishable' : safeAnon ? 'anon_fallback' : 'none';
  const url = disabled ? '' : rawUrl;
  const publishableKey = disabled ? '' : (safePublishable || safeAnon);
  const configured = !disabled && Boolean(url && publishableKey);

  return Object.freeze({
    url,
    publishableKey,
    disabled,
    isDev: pair.viteEnv.DEV === true,
    baseUrl: cleanString(pair.viteEnv.BASE_URL) || '/',
    configured,
    cmsRealtimeEnabled: configured && isRealtimeEnabled(pair),
    keySource: disabled ? 'none' : keySource,
    databasePurpose: 'Private payment planning drafts; not ACS/eLedger/payment settlement',
  });
}

/**
 * Isolated public CMS authority configuration (V1 PR #1241).
 * Production CMS reads and realtime notices MUST target Original Supabase
 * (`eyqhoavnitkrajvyqvxn`) and NEVER fall through to the business database
 * (`gmuhitmaynfhipcvbvkh`). Isolated local dev fixtures may reuse a non-hosted
 * test endpoint when explicit CMS vars are omitted.
 */
export function readPublicCmsConfig(overrideEnv?: PublicBackendEnvInput): PublicCmsConfig {
  const pair = resolveEnvPair(overrideEnv);
  const business = readPublicBackendConfig(overrideEnv);
  const configuredCmsUrl = normalizeOriginUrl(readEnvValue(pair, 'VITE_TAXPAY_CMS_SUPABASE_URL'));
  const configuredCmsKey = readEnvValue(pair, 'VITE_TAXPAY_CMS_SUPABASE_PUBLISHABLE_KEY');
  const safeCmsKey = !isRejectedSecretKey(configuredCmsKey) && PUBLISHABLE_KEY_RE.test(configuredCmsKey) ? configuredCmsKey : '';
  const hasApprovedOriginalCms = !business.disabled && configuredCmsUrl === ORIGINAL_CMS_URL && Boolean(safeCmsKey);
  const isIsolatedDevFixture =
    !business.disabled &&
    business.isDev &&
    !configuredCmsUrl &&
    !configuredCmsKey &&
    business.configured &&
    !isBusinessBackendUrl(business.url) &&
    ISOLATED_FIXTURE_URL_RE.test(business.url);

  const url = hasApprovedOriginalCms ? configuredCmsUrl : isIsolatedDevFixture ? normalizeOriginUrl(business.url) : '';
  const publishableKey = hasApprovedOriginalCms ? safeCmsKey : isIsolatedDevFixture ? business.publishableKey : '';
  const configured = Boolean(url && publishableKey);
  const authority: PublicCmsConfig['authority'] = hasApprovedOriginalCms
    ? 'original_cms'
    : isIsolatedDevFixture
      ? 'isolated_fixture'
      : 'unconfigured';

  return Object.freeze({
    url,
    publishableKey,
    disabled: business.disabled,
    isDev: business.isDev,
    baseUrl: business.baseUrl,
    configured,
    cmsRealtimeEnabled: configured && isRealtimeEnabled(pair),
    keySource: hasApprovedOriginalCms ? 'publishable' : isIsolatedDevFixture ? business.keySource : 'none',
    databasePurpose: 'Original public CMS authority for published logos, banners, and publication notices',
    authority,
  });
}
