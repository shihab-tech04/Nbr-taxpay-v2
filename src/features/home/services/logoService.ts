import {
  isBusinessBackendUrl,
  readPublicBackendConfig,
  readPublicCmsConfig,
  type PublicBackendConfig,
} from '../../../config/publicBackend';
import type { BannerEnvConfig } from './bannerService';
import { noteBrandingResponse } from './brandingCmsHealth';

export interface BrandLogoConfig {
  source: 'cms' | 'fallback';
  nbrLogoUrl: string;
  sohojkorLogoUrl: string;
  sohojkorFallbackUrl: string;
  wordmarkBn: string;
  taglineBn: string;
  version?: number;
}

export interface CmsBrandLogoRow {
  id?: string;
  image_path?: string | null;
  version?: number | string | null;
  sohojkor_logo_path?: string | null;
  sohojkor_logo_url?: string | null;
  nbr_logo_path?: string | null;
  wordmark_bn?: string | null;
  tagline_bn?: string | null;
}

const V1_STATIC_MAPPED_LOGO_PATH = 'logos/04d6e79e-ab94-4303-97b7-0faa0d945362.jpg';

function toBackendConfig(config?: BannerEnvConfig): PublicBackendConfig {
  if (!config) return readPublicCmsConfig();
  const rawUrl = (config.supabaseUrl ?? '').trim();
  if (rawUrl && isBusinessBackendUrl(rawUrl)) {
    return Object.freeze({
      url: '',
      publishableKey: '',
      disabled: true,
      isDev: config.isDev === true,
      baseUrl: config.baseUrl ?? '/',
      configured: false,
      cmsRealtimeEnabled: false,
      keySource: 'none' as const,
      databasePurpose: 'Blocked business database CMS read',
    });
  }
  return readPublicBackendConfig({
    VITE_SUPABASE_URL: rawUrl,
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

function appendLogoVersion(url: string, version: number | string | null | undefined): string {
  const num = Number(version);
  if (!Number.isFinite(num)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}v=${encodeURIComponent(String(num))}`;
}

export function resolveSafeLogoUrl(rawPath: string | null | undefined, config?: BannerEnvConfig): string | null {
  const clean = typeof rawPath === 'string' ? rawPath.trim() : '';
  if (!clean) return null;
  const resolved = toBackendConfig(config);
  const baseUrl = resolved.baseUrl || '/';
  if (clean === V1_STATIC_MAPPED_LOGO_PATH) return `${baseUrl}branding/published/sohojkor-logo-v18.jpg`;
  if (/^https:\/\//i.test(clean)) return clean;
  if (clean.startsWith('branding/')) return `${baseUrl}${clean}`;
  if (!resolved.url || clean.includes('..')) return null;
  const root = resolved.url.replace(/\/+$/, '');
  return `${root}/storage/v1/object/public/taxpay-branding/${clean.replace(/^\/+/, '')}`;
}

export function buildFallbackBrandLogos(config?: BannerEnvConfig): BrandLogoConfig {
  const baseUrl = toBackendConfig(config).baseUrl || '/';
  return {
    source: 'fallback',
    nbrLogoUrl: `${baseUrl}branding/nbr-original-ws01.png`,
    sohojkorLogoUrl: `${baseUrl}branding/published/sohojkor-logo-v18.jpg`,
    sohojkorFallbackUrl: `${baseUrl}branding/korbritto-brand-locked.svg`,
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
  const url = `${root}/rest/v1/taxpay_site_logo?select=image_path,version&id=eq.primary`;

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

  const rawPath = row.image_path ?? row.sohojkor_logo_url ?? row.sohojkor_logo_path;
  const baseResolvedUrl = resolveSafeLogoUrl(rawPath, options?.config);
  const versionNum = Number(row.version);
  const versionedUrl = baseResolvedUrl ? appendLogoVersion(baseResolvedUrl, row.version) : null;
  return {
    source: versionedUrl ? 'cms' : 'fallback',
    nbrLogoUrl: fallback.nbrLogoUrl,
    sohojkorLogoUrl: versionedUrl ?? fallback.sohojkorLogoUrl,
    sohojkorFallbackUrl: fallback.sohojkorFallbackUrl,
    wordmarkBn: typeof row.wordmark_bn === 'string' && row.wordmark_bn.trim() ? row.wordmark_bn.trim() : fallback.wordmarkBn,
    taglineBn: typeof row.tagline_bn === 'string' && row.tagline_bn.trim() ? row.tagline_bn.trim() : fallback.taglineBn,
    version: Number.isFinite(versionNum) ? versionNum : undefined,
  };
}
