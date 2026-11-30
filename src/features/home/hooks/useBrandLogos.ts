import { useEffect, useState } from 'react';
import { brandingReadsAllowed, noteBrandingResponse } from '../services/brandingCmsHealth';
import { buildFallbackBrandLogos, fetchPublishedBrandLogos, isLogoCmsConfigured, type BrandLogoConfig } from '../services/logoService';

export function useBrandLogos(): BrandLogoConfig {
  const [logos, setLogos] = useState<BrandLogoConfig>(() => buildFallbackBrandLogos());

  useEffect(() => {
    if (!isLogoCmsConfigured() || !brandingReadsAllowed()) return;
    let active = true;
    const controller = new AbortController();
    void fetchPublishedBrandLogos({ signal: controller.signal })
      .then((next) => {
        if (active && !controller.signal.aborted) setLogos(next);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        noteBrandingResponse(undefined, true);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return logos;
}
