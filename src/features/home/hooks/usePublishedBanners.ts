import { useCallback, useEffect, useState } from 'react';
import { readPublicBackendConfig } from '../../../config/publicBackend';
import { buildPublishedBackupSlides } from '../model/home.slides';
import type { BannerCmsConnectionState, BannerLoadStatus, BannerSlide } from '../model/home.types';
import {
  fetchPublishedBanners,
  isBannerCmsConfigured,
  type BannerEnvConfig,
} from '../services/bannerService';
import { brandingReadsAllowed, noteBrandingResponse } from '../services/brandingCmsHealth';
import {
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

let bannerSnapshot: PublishedBannerSnapshot | null = null;
let initialBannerAttempted = false;
let activeBannerRead: Promise<PublishedBannerSnapshot> | null = null;
let bannerRequestSeq = 0;
let appliedBannerSeq = 0;
const bannerConsumers = new Set<(next: PublishedBannerSnapshot) => void>();

function notifyBannerConsumers(next: PublishedBannerSnapshot): void {
  for (const listener of [...bannerConsumers]) {
    listener(next);
  }
}

function buildDefaultBannerSnapshot(config?: BannerEnvConfig): PublishedBannerSnapshot {
  const baseUrl = readPublicBackendConfig().baseUrl;
  const backupSlides = buildPublishedBackupSlides(baseUrl);
  const configured = isBannerCmsConfigured(config);
  return {
    slides: backupSlides,
    bannerStatus: 'ready',
    cmsState: configured ? 'loading' : 'unconfigured',
    isLiveCmsConnected: false,
  };
}

export function resetPublishedBannersSnapshotForTest(): void {
  bannerSnapshot = null;
  initialBannerAttempted = false;
  activeBannerRead = null;
  bannerRequestSeq = 0;
  appliedBannerSeq = 0;
  bannerConsumers.clear();
}

export async function readPublishedBannersSnapshot(options?: {
  explicit?: boolean;
  config?: BannerEnvConfig;
  fetcher?: typeof fetch;
  signal?: AbortSignal;
}): Promise<PublishedBannerSnapshot> {
  const explicit = options?.explicit === true;
  const baseUrl = options?.config?.baseUrl ?? readPublicBackendConfig().baseUrl;
  const backupSlides = buildPublishedBackupSlides(baseUrl);
  const configured = isBannerCmsConfigured(options?.config);

  if (!configured) {
    const unconfigured: PublishedBannerSnapshot = {
      slides: backupSlides,
      bannerStatus: 'ready',
      cmsState: 'unconfigured',
      isLiveCmsConnected: false,
    };
    bannerSnapshot = unconfigured;
    initialBannerAttempted = true;
    notifyBannerConsumers(unconfigured);
    return unconfigured;
  }

  if (!explicit && initialBannerAttempted && bannerSnapshot) {
    return bannerSnapshot;
  }

  if (!brandingReadsAllowed()) {
    const cooldownSnapshot: PublishedBannerSnapshot = bannerSnapshot ?? {
      slides: backupSlides,
      bannerStatus: 'ready',
      cmsState: 'unavailable',
      isLiveCmsConnected: false,
    };
    bannerSnapshot = cooldownSnapshot;
    initialBannerAttempted = true;
    return cooldownSnapshot;
  }

  if (activeBannerRead && !explicit) {
    return activeBannerRead;
  }

  initialBannerAttempted = true;
  const reqSeq = ++bannerRequestSeq;
  const pending = fetchPublishedBanners({
    config: options?.config,
    fetcher: options?.fetcher,
    signal: options?.signal,
  })
    .then((liveSlides): PublishedBannerSnapshot => {
      const next: PublishedBannerSnapshot =
        liveSlides.length > 0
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
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        noteBrandingResponse(undefined, true);
      }
      const fallback: PublishedBannerSnapshot = {
        slides: backupSlides,
        bannerStatus: 'ready',
        cmsState: 'unavailable',
        isLiveCmsConnected: false,
      };
      if (reqSeq >= appliedBannerSeq) {
        appliedBannerSeq = reqSeq;
        bannerSnapshot = fallback;
        notifyBannerConsumers(fallback);
      }
      return bannerSnapshot ?? fallback;
    })
    .finally(() => {
      if (activeBannerRead === pending) {
        activeBannerRead = null;
      }
    });

  activeBannerRead = pending;
  return pending;
}

export async function handleBannerPublicationEvent(
  rawEvent: unknown,
  options?: { config?: BannerEnvConfig; fetcher?: typeof fetch; signal?: AbortSignal }
): Promise<PublishedBannerSnapshot | null> {
  const event = normalizeCmsPublicationEvent(rawEvent);
  if (!event || event.resource !== 'banners' || !shouldAcceptCmsPublicationEvent(event)) {
    return null;
  }
  return readPublishedBannersSnapshot({ explicit: true, ...options });
}

export function usePublishedBanners() {
  const [snapshot, setSnapshot] = useState<PublishedBannerSnapshot>(
    () => bannerSnapshot ?? buildDefaultBannerSnapshot()
  );

  const retryLoad = useCallback(() => {
    void readPublishedBannersSnapshot({ explicit: true }).then((next) => {
      setSnapshot(next);
    });
  }, []);

  useEffect(() => {
    if (!isBannerCmsConfigured()) return;
    let mounted = true;
    const onSnapshot = (next: PublishedBannerSnapshot) => {
      if (mounted) setSnapshot(next);
    };
    bannerConsumers.add(onSnapshot);
    const unsubscribePub = subscribeCmsPublicationEvent('banners', () => {
      void readPublishedBannersSnapshot({ explicit: true });
    });
    if (initialBannerAttempted && bannerSnapshot) {
      setSnapshot(bannerSnapshot);
    } else {
      void readPublishedBannersSnapshot({ explicit: false });
    }
    return () => {
      mounted = false;
      bannerConsumers.delete(onSnapshot);
      unsubscribePub();
    };
  }, []);

  return {
    slides: snapshot.slides,
    bannerStatus: snapshot.bannerStatus,
    cmsState: snapshot.cmsState,
    isLiveCmsConnected: snapshot.isLiveCmsConnected,
    retryLoad,
  };
}
