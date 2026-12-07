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

export interface PublishedBannerSnapshot {
  slides: BannerSlide[];
  bannerStatus: BannerLoadStatus;
  cmsState: BannerCmsConnectionState;
  isLiveCmsConnected: boolean;
}

let bannerSnapshot: PublishedBannerSnapshot | null = null;
let initialBannerAttempted = false;
let activeBannerRead: Promise<PublishedBannerSnapshot> | null = null;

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
  const pending = fetchPublishedBanners({
    config: options?.config,
    fetcher: options?.fetcher,
    signal: options?.signal,
  })
    .then((liveSlides): PublishedBannerSnapshot => {
      const next: PublishedBannerSnapshot =
        liveSlides.length > 0
          ? {
              slides: liveSlides,
              bannerStatus: 'ready',
              cmsState: 'ready',
              isLiveCmsConnected: true,
            }
          : {
              slides: backupSlides,
              bannerStatus: 'ready',
              cmsState: 'empty',
              isLiveCmsConnected: true,
            };
      bannerSnapshot = next;
      return next;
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
      bannerSnapshot = fallback;
      return fallback;
    })
    .finally(() => {
      if (activeBannerRead === pending) {
        activeBannerRead = null;
      }
    });

  activeBannerRead = pending;
  return pending;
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
    if (!isBannerCmsConfigured()) {
      return;
    }
    if (initialBannerAttempted && bannerSnapshot) {
      setSnapshot(bannerSnapshot);
      return;
    }
    let mounted = true;
    void readPublishedBannersSnapshot({ explicit: false }).then((next) => {
      if (mounted) {
        setSnapshot(next);
      }
    });
    return () => {
      mounted = false;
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
