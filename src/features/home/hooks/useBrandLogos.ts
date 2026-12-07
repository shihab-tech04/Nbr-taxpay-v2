import { useEffect, useState } from 'react';
import { brandingReadsAllowed, noteBrandingResponse } from '../services/brandingCmsHealth';
import type { BannerEnvConfig } from '../services/bannerService';
import {
  buildFallbackBrandLogos,
  fetchPublishedBrandLogos,
  isLogoCmsConfigured,
  type BrandLogoConfig,
} from '../services/logoService';

let logoSnapshot: BrandLogoConfig | null = null;
let initialLogoAttempted = false;
let activeLogoRead: Promise<BrandLogoConfig> | null = null;

export function resetBrandLogosSnapshotForTest(): void {
  logoSnapshot = null;
  initialLogoAttempted = false;
  activeLogoRead = null;
}

export async function readPublishedBrandLogosSnapshot(options?: {
  explicit?: boolean;
  config?: BannerEnvConfig;
  fetcher?: typeof fetch;
  signal?: AbortSignal;
}): Promise<BrandLogoConfig> {
  const explicit = options?.explicit === true;
  const fallback = buildFallbackBrandLogos(options?.config);
  if (!isLogoCmsConfigured(options?.config)) {
    logoSnapshot = fallback;
    initialLogoAttempted = true;
    return fallback;
  }

  if (!explicit && initialLogoAttempted && logoSnapshot) {
    return logoSnapshot;
  }

  if (!brandingReadsAllowed()) {
    const cached = logoSnapshot ?? fallback;
    logoSnapshot = cached;
    initialLogoAttempted = true;
    return cached;
  }

  if (activeLogoRead && !explicit) {
    return activeLogoRead;
  }

  initialLogoAttempted = true;
  const pending = fetchPublishedBrandLogos({
    config: options?.config,
    fetcher: options?.fetcher,
    signal: options?.signal,
  })
    .then((next) => {
      logoSnapshot = next;
      return next;
    })
    .catch((err: unknown) => {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        noteBrandingResponse(undefined, true);
      }
      const resolved = logoSnapshot ?? fallback;
      logoSnapshot = resolved;
      return resolved;
    })
    .finally(() => {
      if (activeLogoRead === pending) {
        activeLogoRead = null;
      }
    });

  activeLogoRead = pending;
  return pending;
}

export function useBrandLogos(): BrandLogoConfig {
  const [logos, setLogos] = useState<BrandLogoConfig>(
    () => logoSnapshot ?? buildFallbackBrandLogos()
  );

  useEffect(() => {
    if (!isLogoCmsConfigured()) return;
    if (initialLogoAttempted && logoSnapshot) {
      setLogos(logoSnapshot);
      return;
    }
    let active = true;
    void readPublishedBrandLogosSnapshot({ explicit: false }).then((next) => {
      if (active) setLogos(next);
    });
    return () => {
      active = false;
    };
  }, []);

  return logos;
}
