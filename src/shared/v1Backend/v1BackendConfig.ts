/**
 * Publishable browser configuration for connecting to existing authorized V1
 * Supabase Auth & read-only RPC endpoints. Never embeds endpoints or keys,
 * and rejects any secret/service-role key material fail-closed.
 */
export interface V1BackendConfig {
  readonly url: string;
  readonly publishableKey: string;
  readonly disabled: boolean;
  readonly accountReceivedNoticesEnabled: boolean;
  readonly receivedNoticeStateEnabled: boolean;
}

const SESSION_ONLY_FLAG = 'taxpay:session-only:v1';
const FORBIDDEN_SECRET_KEY_RE = /(?:service[_-]?role|sb_secret_|postgres:\/\/)/i;

function readEnvString(key: string, envOverride?: Record<string, string | undefined>): string {
  if (envOverride) return (envOverride[key] ?? '').trim();
  const viteEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : {};
  const procEnv =
    typeof process !== 'undefined' && process.env
      ? (process.env as Record<string, string | undefined>)
      : {};
  return (viteEnv[key] ?? procEnv[key] ?? '').trim();
}

function isAllowedPublicBackendUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') return true;
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

function isPublishableApiKey(rawKey: string): boolean {
  if (!rawKey || rawKey.length < 20) return false;
  if (FORBIDDEN_SECRET_KEY_RE.test(rawKey)) return false;
  return true;
}

export function resolveV1BackendConfig(envOverride?: Record<string, string | undefined>): V1BackendConfig {
  const disabled = readEnvString('VITE_SUPABASE_DISABLED', envOverride).toLowerCase() === 'true';
  const rawUrl = disabled ? '' : readEnvString('VITE_SUPABASE_URL', envOverride).replace(/\/+$/, '');
  const rawKey = disabled
    ? ''
    : readEnvString('VITE_SUPABASE_PUBLISHABLE_KEY', envOverride) || readEnvString('VITE_SUPABASE_ANON_KEY', envOverride);
  const url = isAllowedPublicBackendUrl(rawUrl) ? rawUrl : '';
  const publishableKey = isPublishableApiKey(rawKey) ? rawKey : '';

  return Object.freeze({
    url,
    publishableKey,
    disabled,
    accountReceivedNoticesEnabled:
      readEnvString('VITE_ACCOUNT_RECEIVED_NOTICES_ENABLED', envOverride).toLowerCase() === 'true',
    receivedNoticeStateEnabled:
      readEnvString('VITE_RECEIVED_NOTICE_STATE_ENABLED', envOverride).toLowerCase() === 'true',
  });
}

export function isV1BackendConfigured(config: V1BackendConfig = resolveV1BackendConfig()): boolean {
  return !config.disabled && Boolean(config.url) && Boolean(config.publishableKey);
}

function getV1AuthStorageKey(url: string): string {
  try {
    const ref = new URL(url).hostname.split('.')[0];
    return ref ? `sb-${ref}-auth-token` : '';
  } catch {
    return '';
  }
}

export function readV1StoredAccessToken(config: V1BackendConfig = resolveV1BackendConfig()): string | null {
  if (typeof window === 'undefined' || !isV1BackendConfigured(config)) return null;
  const key = getV1AuthStorageKey(config.url);
  if (!key) return null;
  try {
    const sessionOnly = window.sessionStorage.getItem(SESSION_ONLY_FLAG) === '1';
    const raw = sessionOnly
      ? window.sessionStorage.getItem(key)
      : window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { access_token?: unknown; currentSession?: { access_token?: unknown } };
    const token =
      typeof parsed?.access_token === 'string'
        ? parsed.access_token
        : typeof parsed?.currentSession?.access_token === 'string'
          ? parsed.currentSession.access_token
          : '';
    return token.trim() || null;
  } catch {
    return null;
  }
}
