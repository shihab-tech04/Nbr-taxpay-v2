import { useCallback, useEffect, useRef, useState } from 'react';
import { readPublicBackendConfig } from '../../../config/publicBackend';
import { buildPublishedBackupSlides } from '../model/home.slides';
import type { BannerCmsConnectionState, BannerLoadStatus, BannerSlide } from '../model/home.types';
import { fetchPublishedBanners, isBannerCmsConfigured, type BannerEnvConfig } from '../services/bannerService';
import { brandingReadsAllowed, noteBrandingResponse } from '../services/brandingCmsHealth';
import {
  consumeMissedCmsPublication,
  normalizeCmsPublicationEvent,
  shouldAcceptCmsPublicationEvent,
  subscribeCmsPublicationEvent,
} from '../services/cmsPublicationEvents';

export interface PublishedBannerSnapshot {
  slides: BannerSlide[];
  bannerStatus: BannerLoadStatus;
  cmsState: BannerCmsConnectionState;
  isLiveCmsConnected: boolean;
}

interface BannerReadOptions {
  explicit?: boolean;
  config?: BannerEnvConfig;
  fetcher?: typeof fetch;
  signal?: AbortSignal;
}

let bannerSnapshot: PublishedBannerSnapshot | null = null;
let initialBannerAttempted = false;
let activeBannerRead: Promise<PublishedBannerSnapshot> | null = null;
let queuedBannerRefresh: Omit<BannerReadOptions, 'explicit'> | null = null;
let queuedBannerPromise: Promise<PublishedBannerSnapshot> | null = null;
let resolveQueuedBanner: ((snap: PublishedBannerSnapshot) => void) | null = null;
let unsubscribeBannerPub: (() => void) | null = null;
let bannerRequestSeq = 0;
let appliedBannerSeq = 0;
const bannerConsumers = new Set<(next: PublishedBannerSnapshot) => void>();

function notifyBannerConsumers(next: PublishedBannerSnapshot): void {
  for (const listener of [...bannerConsumers]) listener(next);
}

function buildDefaultBannerSnapshot(config?: BannerEnvConfig): PublishedBannerSnapshot {
  return {
    slides: buildPublishedBackupSlides(readPublicBackendConfig().baseUrl),
    bannerStatus: 'ready',
    cmsState: isBannerCmsConfigured(config) ? 'loading' : 'unconfigured',
    isLiveCmsConnected: false,
  };
}

function attachSharedBannerSubscription(): void {
  if (unsubscribeBannerPub) return;
  unsubscribeBannerPub = subscribeCmsPublicationEvent('banners', () => { void readPublishedBannersSnapshot({ explicit: true }); });
}

function detachSharedBannerSubscriptionIfUnused(): void {
  if (bannerConsumers.size > 0 || !unsubscribeBannerPub) return;
  unsubscribeBannerPub();
  unsubscribeBannerPub = null;
}

export function resetPublishedBannersSnapshotForTest(): void {
  bannerSnapshot = null;
  initialBannerAttempted = false;
  activeBannerRead = null;
  queuedBannerRefresh = null;
  queuedBannerPromise = null;
  resolveQueuedBanner = null;
  bannerRequestSeq = 0;
  appliedBannerSeq = 0;
  bannerConsumers.clear();
  if (unsubscribeBannerPub) { unsubscribeBannerPub(); unsubscribeBannerPub = null; }
}

export function registerBannerConsumerForTest(listener: (next: PublishedBannerSnapshot) => void): () => void {
  bannerConsumers.add(listener);
  attachSharedBannerSubscription();
  return () => { bannerConsumers.delete(listener); detachSharedBannerSubscriptionIfUnused(); };
}

export async function readPublishedBannersSnapshot(options?: BannerReadOptions): Promise<PublishedBannerSnapshot> {
  const explicit = options?.explicit === true;
  const baseUrl = options?.config?.baseUrl ?? readPublicBackendConfig().baseUrl;
  const backupSlides = buildPublishedBackupSlides(baseUrl);
  if (!isBannerCmsConfigured(options?.config)) {
    const unconfigured: PublishedBannerSnapshot = {
      slides: backupSlides, bannerStatus: 'ready', cmsState: 'unconfigured', isLiveCmsConnected: false,
    };
    bannerSnapshot = unconfigured;
    initialBannerAttempted = true;
    notifyBannerConsumers(unconfigured);
    return unconfigured;
  }
  if (!explicit && initialBannerAttempted && bannerSnapshot) return bannerSnapshot;
  if (!brandingReadsAllowed()) {
    const cached: PublishedBannerSnapshot = bannerSnapshot ?? {
      slides: backupSlides, bannerStatus: 'ready', cmsState: 'unavailable', isLiveCmsConnected: false,
    };
    bannerSnapshot = cached;
    initialBannerAttempted = true;
    return cached;
  }
  if (activeBannerRead) {
    if (!explicit) return activeBannerRead;
    queuedBannerRefresh = { config: options?.config, fetcher: options?.fetcher, signal: options?.signal };
    if (!queuedBannerPromise) {
      queuedBannerPromise = new Promise<PublishedBannerSnapshot>((resolve) => { resolveQueuedBanner = resolve; });
    }
    return queuedBannerPromise;
  }

  initialBannerAttempted = true;
  const reqSeq = ++bannerRequestSeq;
  const pending = fetchPublishedBanners({
    config: options?.config,
    fetcher: options?.fetcher,
    signal: options?.signal,
  })
    .then((liveSlides): PublishedBannerSnapshot => {
      const next: PublishedBannerSnapshot = liveSlides.length > 0
        ? { slides: liveSlides, bannerStatus: 'ready', cmsState: 'ready', isLiveCmsConnected: true }
        : { slides: backupSlides, bannerStatus: 'ready', cmsState: 'empty', isLiveCmsConnected: true };
      if (reqSeq >= appliedBannerSeq) {
        appliedBannerSeq = reqSeq;
        bannerSnapshot = next;
        notifyBannerConsumers(next);
      }
      return bannerSnapshot ?? next;
    })
    .catch((err: unknown): PublishedBannerSnapshot => {
      if (!(err instanceof DOMException && err.name === 'AbortError')) noteBrandingResponse(undefined, true);
      const fallback: PublishedBannerSnapshot = {
        slides: backupSlides, bannerStatus: 'ready', cmsState: 'unavailable', isLiveCmsConnected: false,
      };
      if (reqSeq >= appliedBannerSeq) {
        appliedBannerSeq = reqSeq;
        bannerSnapshot = fallback;
        notifyBannerConsumers(fallback);
      }
      return bannerSnapshot ?? fallback;
    })
    .finally(() => {
      if (activeBannerRead === pending) activeBannerRead = null;
      if (queuedBannerRefresh) {
        const trailing = queuedBannerRefresh;
        const resolveTrailing = resolveQueuedBanner;
        queuedBannerRefresh = null;
        queuedBannerPromise = null;
        resolveQueuedBanner = null;
        void readPublishedBannersSnapshot({ explicit: true, ...trailing }).then((snap) => resolveTrailing?.(snap));
      }
    });

  activeBannerRead = pending;
  return pending;
}

export async function handleBannerPublicationEvent(
  rawEvent: unknown,
  options?: Omit<BannerReadOptions, 'explicit'>
): Promise<PublishedBannerSnapshot | null> {
  const event = normalizeCmsPublicationEvent(rawEvent);
  if (!event || event.resource !== 'banners' || !shouldAcceptCmsPublicationEvent(event)) return null;
  return readPublishedBannersSnapshot({ explicit: true, ...options });
}

export function usePublishedBanners() {
  const [snapshot, setSnapshot] = useState<PublishedBannerSnapshot>(
    () => bannerSnapshot ?? buildDefaultBannerSnapshot()
  );
  const mountedRef = useRef(true);

  const retryLoad = useCallback(() => {
    void readPublishedBannersSnapshot({ explicit: true }).then((next) => {
      if (mountedRef.current) setSnapshot(next);
    });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (!isBannerCmsConfigured()) return () => { mountedRef.current = false; };
    const onSnapshot = (next: PublishedBannerSnapshot) => { if (mountedRef.current) setSnapshot(next); };
    bannerConsumers.add(onSnapshot);
    attachSharedBannerSubscription();
    if (consumeMissedCmsPublication('banners')) void readPublishedBannersSnapshot({ explicit: true });
    else if (initialBannerAttempted && bannerSnapshot) setSnapshot(bannerSnapshot);
    else void readPublishedBannersSnapshot({ explicit: false });
    return () => {
      mountedRef.current = false;
      bannerConsumers.delete(onSnapshot);
      detachSharedBannerSubscriptionIfUnused();
    };
  }, []);

  return { ...snapshot, retryLoad };
}
