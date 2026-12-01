import React, { useState, type ReactNode } from 'react';
import { useBrandLogos } from '../hooks/useBrandLogos';

export function HomeSohojkorLogo({
  className = 'block h-9 w-[78px] shrink-0 object-contain object-left min-[960px]:h-12 min-[960px]:w-[128px]',
  testId = 'home2-sohojkor-logo',
}: {
  className?: string;
  testId?: string;
}) {
  const brand = useBrandLogos();
  const [imgFailed, setImgFailed] = useState(false);
  const src = imgFailed ? brand.sohojkorFallbackUrl : brand.sohojkorLogoUrl;

  return (
    <img
      src={src}
      alt="সহজকর — আমার করেই গড়ব স্বদেশ"
      data-testid={testId}
      onError={() => {
        if (!imgFailed) setImgFailed(true);
      }}
      className={className}
    />
  );
}

export function HomeLogo({
  size = 'md',
  isBn = false,
}: {
  size?: 'md' | 'lg';
  isBn?: boolean;
}) {
  const brand = useBrandLogos();
  const alt = isBn
    ? 'জাতীয় রাজস্ব বোর্ড, বাংলাদেশ — National Board of Revenue, Bangladesh'
    : 'National Board of Revenue, Bangladesh — জাতীয় রাজস্ব বোর্ড, বাংলাদেশ';

  return (
    <div
      className={
        size === 'lg'
          ? 'flex min-w-0 max-w-full shrink-0 items-center gap-2 min-[960px]:gap-3'
          : 'flex min-w-0 max-w-full shrink-0 items-center gap-2'
      }
      data-testid="home2-dual-logo"
      data-logo-source={brand.source}
    >
      <img
        src={brand.nbrLogoUrl}
        alt={alt}
        width={793}
        height={157}
        data-testid="home2-nbr-logo"
        className="block h-auto w-[150px] shrink-0 object-contain min-[960px]:w-[202px]"
      />
      <span
        data-testid="home2-brand-divider"
        aria-hidden="true"
        className="h-8 w-px shrink-0 bg-[#dfe5ee] min-[960px]:h-10"
      />
      <HomeSohojkorLogo />
    </div>
  );
}

export function MobileHeaderBrand({ isBn = false }: { isBn?: boolean }) {
  const brand = useBrandLogos();
  const alt = isBn
    ? 'জাতীয় রাজস্ব বোর্ড, বাংলাদেশ — National Board of Revenue, Bangladesh'
    : 'National Board of Revenue, Bangladesh — জাতীয় রাজস্ব বোর্ড, বাংলাদেশ';

  return (
    <div
      className="flex min-w-0 max-w-full shrink-0 items-center gap-[9px] max-[350px]:gap-[6px]"
      data-testid="home2-dual-logo"
      data-mobile-emblem="true"
      data-logo-source={brand.source}
    >
      <img
        src={brand.nbrLogoUrl}
        alt={alt}
        width={793}
        height={157}
        data-testid="home2-nbr-logo"
        className="block size-[34px] max-[350px]:size-[29px] shrink-0 object-cover object-left"
      />
      <span
        data-testid="home2-brand-divider"
        aria-hidden="true"
        className="h-[29px] w-px shrink-0 bg-[#dfe5ee]"
      />
      <HomeSohojkorLogo className="block h-9 w-[90px] max-[350px]:w-[79px] shrink-0 object-contain object-left" />
    </div>
  );
}

export function HomeTile({
  className = '',
  children,
  delay = 0,
}: {
  className?: string;
  children: ReactNode;
  delay?: number;
}) {
  return (
    <div className={`home2-rise ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}
