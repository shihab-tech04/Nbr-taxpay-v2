import { useEffect, useState } from 'react';
import { brandingReadsAllowed, noteBrandingResponse } from '../services/brandingCmsHealth';
import type { BannerEnvConfig } from '../services/bannerService';
import {
  consumeMissedCmsPublication,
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

interface LogoReadOptions {
  explicit?: boolean;
  config?: BannerEnvConfig;
  fetcher?: typeof fetch;
  signal?: AbortSignal;
}

let logoSnapshot: BrandLogoConfig | null = null;
let initialLogoAttempted = false;
let activeLogoRead: Promise<BrandLogoConfig> | null = null;
let queuedLogoRefresh: Omit<LogoReadOptions, 'explicit'> | null = null;
let queuedLogoPromise: Promise<BrandLogoConfig> | null = null;
let resolveQueuedLogo: ((snap: BrandLogoConfig) => void) | null = null;
let unsubscribeLogoPub: (() => void) | null = null;
let logoRequestSeq = 0;
let appliedLogoSeq = 0;
const logoConsumers = new Set<(next: BrandLogoConfig) => void>();

function notifyLogoConsumers(next: BrandLogoConfig): void {
  for (const listener of [...logoConsumers]) listener(next);
}

function attachSharedLogoSubscription(): void {
  if (unsubscribeLogoPub) return;
  unsubscribeLogoPub = subscribeCmsPublicationEvent('logos', () => {
    void readPublishedBrandLogosSnapshot({ explicit: true });
  });
}

function detachSharedLogoSubscriptionIfUnused(): void {
  if (logoConsumers.size > 0 || !unsubscribeLogoPub) return;
  unsubscribeLogoPub();
  unsubscribeLogoPub = null;
}

export function resetBrandLogosSnapshotForTest(): void {
  logoSnapshot = null;
  initialLogoAttempted = false;
  activeLogoRead = null;
  queuedLogoRefresh = null;
  queuedLogoPromise = null;
  resolveQueuedLogo = null;
  logoRequestSeq = 0;
  appliedLogoSeq = 0;
  logoConsumers.clear();
  if (unsubscribeLogoPub) {
    unsubscribeLogoPub();
    unsubscribeLogoPub = null;
  }
}

export function registerLogoConsumerForTest(listener: (next: BrandLogoConfig) => void): () => void {
  logoConsumers.add(listener);
  attachSharedLogoSubscription();
  return () => {
    logoConsumers.delete(listener);
    detachSharedLogoSubscriptionIfUnused();
  };
}

export async function readPublishedBrandLogosSnapshot(options?: LogoReadOptions): Promise<BrandLogoConfig> {
  const explicit = options?.explicit === true;
  const fallback = buildFallbackBrandLogos(options?.config);
  if (!isLogoCmsConfigured(options?.config)) {
    logoSnapshot = fallback;
    initialLogoAttempted = true;
    notifyLogoConsumers(fallback);
    return fallback;
  }
  if (!explicit && initialLogoAttempted && logoSnapshot) return logoSnapshot;
  if (!brandingReadsAllowed()) {
    const cached = logoSnapshot ?? fallback;
    logoSnapshot = cached;
    initialLogoAttempted = true;
    return cached;
  }
  if (activeLogoRead) {
    if (!explicit) return activeLogoRead;
    queuedLogoRefresh = { config: options?.config, fetcher: options?.fetcher, signal: options?.signal };
    if (!queuedLogoPromise) {
      queuedLogoPromise = new Promise<BrandLogoConfig>((resolve) => { resolveQueuedLogo = resolve; });
    }
    return queuedLogoPromise;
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
      if (!(err instanceof DOMException && err.name === 'AbortError')) noteBrandingResponse(undefined, true);
      const resolved = logoSnapshot ?? fallback;
      if (reqSeq >= appliedLogoSeq) {
        appliedLogoSeq = reqSeq;
        logoSnapshot = resolved;
        notifyLogoConsumers(resolved);
      }
      return logoSnapshot ?? resolved;
    })
    .finally(() => {
      if (activeLogoRead === pending) activeLogoRead = null;
      if (queuedLogoRefresh) {
        const trailing = queuedLogoRefresh;
        const resolveTrailing = resolveQueuedLogo;
        queuedLogoRefresh = null;
        queuedLogoPromise = null;
        resolveQueuedLogo = null;
        void readPublishedBrandLogosSnapshot({ explicit: true, ...trailing }).then((snap) => resolveTrailing?.(snap));
      }
    });

  activeLogoRead = pending;
  return pending;
}

export async function handleLogoPublicationEvent(
  rawEvent: unknown,
  options?: Omit<LogoReadOptions, 'explicit'>
): Promise<BrandLogoConfig | null> {
  const event = normalizeCmsPublicationEvent(rawEvent);
  if (!event || event.resource !== 'logos' || !shouldAcceptCmsPublicationEvent(event)) return null;
  return readPublishedBrandLogosSnapshot({ explicit: true, ...options });
}

export function useBrandLogos(): BrandLogoConfig {
  const [logos, setLogos] = useState<BrandLogoConfig>(() => logoSnapshot ?? buildFallbackBrandLogos());

  useEffect(() => {
    if (!isLogoCmsConfigured()) return;
    let active = true;
    const onSnapshot = (next: BrandLogoConfig) => { if (active) setLogos(next); };
    logoConsumers.add(onSnapshot);
    attachSharedLogoSubscription();
    if (consumeMissedCmsPublication('logos')) void readPublishedBrandLogosSnapshot({ explicit: true });
    else if (initialLogoAttempted && logoSnapshot) setLogos(logoSnapshot);
    else void readPublishedBrandLogosSnapshot({ explicit: false });
    return () => {
      active = false;
      logoConsumers.delete(onSnapshot);
      detachSharedLogoSubscriptionIfUnused();
    };
  }, []);

  return logos;
}
