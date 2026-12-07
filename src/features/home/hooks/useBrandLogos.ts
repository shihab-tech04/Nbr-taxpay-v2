import { useEffect, useState } from 'react';
import { brandingReadsAllowed, noteBrandingResponse } from '../services/brandingCmsHealth';
import type { BannerEnvConfig } from '../services/bannerService';
import {
  normalizeCmsPublicationEvent,
  shouldAcceptCmsPublicationEvent,
  subscribeCmsPublicationEvent,
} from '../services/cmsPublicationEvents';
import {
  buildFallbackBrandLogos,
  fetchPublishedBrandLogos,
  isLogoCmsConfigured,
  type BrandLogoConfig,
} from '../services/logoService';

let logoSnapshot: BrandLogoConfig | null = null;
let initialLogoAttempted = false;
let activeLogoRead: Promise<BrandLogoConfig> | null = null;
let logoRequestSeq = 0;
let appliedLogoSeq = 0;
const logoConsumers = new Set<(next: BrandLogoConfig) => void>();

function notifyLogoConsumers(next: BrandLogoConfig): void {
  for (const listener of [...logoConsumers]) {
    listener(next);
  }
}

export function resetBrandLogosSnapshotForTest(): void {
  logoSnapshot = null;
  initialLogoAttempted = false;
  activeLogoRead = null;
  logoRequestSeq = 0;
  appliedLogoSeq = 0;
  logoConsumers.clear();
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
    notifyLogoConsumers(fallback);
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
  const reqSeq = ++logoRequestSeq;
  const pending = fetchPublishedBrandLogos({
    config: options?.config,
    fetcher: options?.fetcher,
    signal: options?.signal,
  })
    .then((next) => {
      if (reqSeq >= appliedLogoSeq) {
        appliedLogoSeq = reqSeq;
        logoSnapshot = next;
        notifyLogoConsumers(next);
      }
      return logoSnapshot ?? next;
    })
    .catch((err: unknown) => {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        noteBrandingResponse(undefined, true);
      }
      const resolved = logoSnapshot ?? fallback;
      if (reqSeq >= appliedLogoSeq) {
        appliedLogoSeq = reqSeq;
        logoSnapshot = resolved;
        notifyLogoConsumers(resolved);
      }
      return logoSnapshot ?? resolved;
    })
    .finally(() => {
      if (activeLogoRead === pending) {
        activeLogoRead = null;
      }
    });

  activeLogoRead = pending;
  return pending;
}

export async function handleLogoPublicationEvent(
  rawEvent: unknown,
  options?: { config?: BannerEnvConfig; fetcher?: typeof fetch; signal?: AbortSignal }
): Promise<BrandLogoConfig | null> {
  const event = normalizeCmsPublicationEvent(rawEvent);
  if (!event || event.resource !== 'logos' || !shouldAcceptCmsPublicationEvent(event)) {
    return null;
  }
  return readPublishedBrandLogosSnapshot({ explicit: true, ...options });
}

export function useBrandLogos(): BrandLogoConfig {
  const [logos, setLogos] = useState<BrandLogoConfig>(
    () => logoSnapshot ?? buildFallbackBrandLogos()
  );

  useEffect(() => {
    if (!isLogoCmsConfigured()) return;
    let active = true;
    const onSnapshot = (next: BrandLogoConfig) => {
      if (active) setLogos(next);
    };
    logoConsumers.add(onSnapshot);
    const unsubscribePub = subscribeCmsPublicationEvent('logos', () => {
      void readPublishedBrandLogosSnapshot({ explicit: true });
    });
    if (initialLogoAttempted && logoSnapshot) {
      setLogos(logoSnapshot);
    } else {
      void readPublishedBrandLogosSnapshot({ explicit: false });
    }
    return () => {
      active = false;
      logoConsumers.delete(onSnapshot);
      unsubscribePub();
    };
  }, []);

  return logos;
}
