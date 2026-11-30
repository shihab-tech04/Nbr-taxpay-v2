import { readPublicBackendConfig, type PublicBackendConfig } from '../../../config/publicBackend';
import type { BannerEnvConfig } from './bannerService';
import { noteBrandingResponse } from './brandingCmsHealth';

export interface BrandLogoConfig {
  source: 'cms' | 'fallback';
  nbrLogoUrl: string;
  sohojkorLogoUrl: string | null;
  wordmarkBn: string;
  taglineBn: string;
}

export interface CmsBrandLogoRow {
  id?: string;
  sohojkor_logo_path?: string | null;
  sohojkor_logo_url?: string | null;
  nbr_logo_path?: string | null;
  wordmark_bn?: string | null;
  tagline_bn?: string | null;
}

function toBackendConfig(config?: BannerEnvConfig): PublicBackendConfig {
  if (!config) return readPublicBackendConfig();
  return readPublicBackendConfig({
    VITE_SUPABASE_URL: config.supabaseUrl ?? '',
    VITE_SUPABASE_PUBLISHABLE_KEY: config.supabasePublishableKey ?? '',
    VITE_SUPABASE_ANON_KEY: config.supabaseAnonKey ?? '',
    VITE_SUPABASE_DISABLED: config.supabaseDisabled ? 'true' : 'false',
    BASE_URL: config.baseUrl ?? '/',
    DEV: config.isDev === true,
  });
}

export function isLogoCmsConfigured(config?: BannerEnvConfig): boolean {
  return toBackendConfig(config).configured;
}

export function resolveSafeLogoUrl(rawPath: string | null | undefined, config?: BannerEnvConfig): string | null {
  const clean = typeof rawPath === 'string' ? rawPath.trim() : '';
  if (!clean) return null;
  if (/^https:\/\//i.test(clean)) return clean;
  const resolved = toBackendConfig(config);
  const baseUrl = resolved.baseUrl || '/';
  if (clean.startsWith('branding/')) return `${baseUrl}${clean}`;
  if (!resolved.url || clean.includes('..')) return null;
  const root = resolved.url.replace(/\/+$/, '');
  return `${root}/storage/v1/object/public/taxpay-banners/${clean.replace(/^\/+/, '')}`;
}

export function buildFallbackBrandLogos(config?: BannerEnvConfig): BrandLogoConfig {
  const baseUrl = toBackendConfig(config).baseUrl || '/';
  return {
    source: 'fallback',
    nbrLogoUrl: `${baseUrl}branding/nbr-logo.svg`,
    sohojkorLogoUrl: null,
    wordmarkBn: 'সহজকর',
    taglineBn: 'আমার করেই গড়ব স্বদেশ',
  };
}

export function parseCmsBrandLogoRows(payload: unknown): CmsBrandLogoRow | null {
  if (!Array.isArray(payload)) throw new Error('Brand logo CMS payload must be an array.');
  if (payload.length === 0) return null;
  const first = payload[0];
  if (!first || typeof first !== 'object' || Array.isArray(first)) {
    throw new Error('Brand logo CMS row must be an object.');
  }
  return first as CmsBrandLogoRow;
}

export async function fetchPublishedBrandLogos(options?: {
  config?: BannerEnvConfig;
  fetcher?: typeof fetch;
  signal?: AbortSignal;
}): Promise<BrandLogoConfig> {
  const fallback = buildFallbackBrandLogos(options?.config);
  const resolved = toBackendConfig(options?.config);
  if (!resolved.configured) return fallback;

  const fetcher = options?.fetcher ?? fetch;
  const root = resolved.url.replace(/\/+$/, '');
  const url = `${root}/rest/v1/taxpay_site_branding?select=*&published=eq.true&limit=1`;

  const response = await fetcher(url, {
    method: 'GET',
    signal: options?.signal,
    headers: {
      apikey: resolved.publishableKey,
      Authorization: `Bearer ${resolved.publishableKey}`,
      Accept: 'application/json',
    },
  });

  noteBrandingResponse(response.status, !response.ok);
  if (!response.ok) return fallback;

  const row = parseCmsBrandLogoRows(await response.json());
  if (!row) return fallback;

  const sohojkorLogoUrl = resolveSafeLogoUrl(row.sohojkor_logo_url || row.sohojkor_logo_path, options?.config);
  const nbrOverride = resolveSafeLogoUrl(row.nbr_logo_path, options?.config);
  return {
    source: sohojkorLogoUrl ? 'cms' : 'fallback',
    nbrLogoUrl: nbrOverride ?? fallback.nbrLogoUrl,
    sohojkorLogoUrl,
    wordmarkBn: typeof row.wordmark_bn === 'string' && row.wordmark_bn.trim() ? row.wordmark_bn.trim() : fallback.wordmarkBn,
    taglineBn: typeof row.tagline_bn === 'string' && row.tagline_bn.trim() ? row.tagline_bn.trim() : fallback.taglineBn,
  };
}
