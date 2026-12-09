import React, { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useBrandLogos } from '../../features/home/hooks/useBrandLogos';

function buildCitizenHomeHref(): string {
  const base = import.meta.env?.BASE_URL || '/';
  return base === '/' ? '/' : `${base}#/`;
}

export function CitizenSohojkorLogo({
  className = 'block h-9 w-[78px] shrink-0 object-contain object-left min-[960px]:h-12 min-[960px]:w-[128px]',
  testId = 'home2-sohojkor-logo',
}: {
  className?: string;
  testId?: string;
}) {
  const brand = useBrandLogos();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgFailed = failedSrc === brand.sohojkorLogoUrl;
  const src = imgFailed ? brand.sohojkorFallbackUrl : brand.sohojkorLogoUrl;

  return (
    <img
      src={src}
      alt="সহজকর — আমার করেই গড়ব স্বদেশ"
      data-testid={testId}
      onError={() => {
        if (failedSrc !== brand.sohojkorLogoUrl) setFailedSrc(brand.sohojkorLogoUrl);
      }}
      className={className}
    />
  );
}

export function CitizenBrandHomeLink({
  children,
  className,
  testId,
  isBn = false,
  mobileEmblem,
  logoSource,
  useRouterLink = false,
  onNavigateHome,
}: {
  children: ReactNode;
  className: string;
  testId?: string;
  isBn?: boolean;
  mobileEmblem?: boolean;
  logoSource?: string;
  useRouterLink?: boolean;
  onNavigateHome?: () => void;
}) {
  const ariaLabel = isBn ? 'সহজকর হোম পেজ' : 'Sohojkor Home';
  const focusClass = `${className} rounded-md focus-visible:outline-2 focus-visible:outline-[#2c5ead] focus-visible:outline-offset-2`;

  if (useRouterLink) {
    return (
      <Link
        to="/"
        aria-label={ariaLabel}
        data-testid={testId}
        data-logo-source={logoSource}
        style={{ textDecoration: 'none', color: 'inherit' }}
        className={focusClass}
        onClick={() => {
          if (onNavigateHome) onNavigateHome();
          else window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      >
        {children}
      </Link>
    );
  }

  return (
    <a
      href={buildCitizenHomeHref()}
      aria-label={ariaLabel}
      data-testid={testId}
      data-mobile-emblem={mobileEmblem ? 'true' : undefined}
      data-logo-source={logoSource}
      className={focusClass}
      onClick={(event) => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (onNavigateHome) {
          event.preventDefault();
          onNavigateHome();
        }
      }}
    >
      {children}
    </a>
  );
}

export type DualBrandVariant = 'home-desktop' | 'home-mobile' | 'inner-navbar';

export function CitizenDualBrandLockup({
  variant,
  size = 'lg',
  isBn = false,
  onNavigateHome,
}: {
  variant: DualBrandVariant;
  size?: 'md' | 'lg';
  isBn?: boolean;
  onNavigateHome?: () => void;
}) {
  const brand = useBrandLogos();
  const nbrAlt =
    variant === 'inner-navbar'
      ? (isBn ? 'জাতীয় রাজস্ব বোর্ড, বাংলাদেশ' : 'National Board of Revenue, Bangladesh')
      : isBn
        ? 'জাতীয় রাজস্ব বোর্ড, বাংলাদেশ — National Board of Revenue, Bangladesh'
        : 'National Board of Revenue, Bangladesh — জাতীয় রাজস্ব বোর্ড, বাংলাদেশ';

  if (variant === 'inner-navbar') {
    return (
      <CitizenBrandHomeLink
        useRouterLink
        testId="navbar-brand-link"
        isBn={isBn}
        logoSource={brand.source}
        onNavigateHome={onNavigateHome}
        className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0"
      >
        <img
          src={brand.nbrLogoUrl}
          alt={nbrAlt}
          width={793}
          height={157}
          className="hidden min-[380px]:block size-[28px] sm:h-auto sm:w-[136px] lg:w-[116px] xl:w-[148px] shrink-0 object-cover sm:object-contain object-left"
        />
        <span aria-hidden="true" className="hidden min-[380px]:block h-7 sm:h-8 w-px shrink-0 bg-[#dfe5ee] dark:bg-citizen-border" />
        <CitizenSohojkorLogo
          testId="navbar-sohojkor-logo"
          className="block h-7 w-[72px] sm:h-10 sm:w-[96px] lg:w-[86px] xl:w-[104px] shrink-0 object-contain object-left rounded"
        />
      </CitizenBrandHomeLink>
    );
  }

  if (variant === 'home-mobile') {
    return (
      <CitizenBrandHomeLink
        className="flex min-w-0 max-w-full shrink-0 items-center gap-[9px] max-[350px]:gap-[6px]"
        testId="home2-dual-logo"
        mobileEmblem
        isBn={isBn}
        logoSource={brand.source}
        onNavigateHome={onNavigateHome}
      >
        <img
          src={brand.nbrLogoUrl}
          alt={nbrAlt}
          width={793}
          height={157}
          data-testid="home2-nbr-logo"
          className="block size-[34px] max-[350px]:size-[29px] shrink-0 object-cover object-left"
        />
        <span data-testid="home2-brand-divider" aria-hidden="true" className="h-[29px] w-px shrink-0 bg-[#dfe5ee]" />
        <CitizenSohojkorLogo className="block h-9 w-[90px] max-[350px]:w-[79px] shrink-0 object-contain object-left" />
      </CitizenBrandHomeLink>
    );
  }

  return (
    <CitizenBrandHomeLink
      className={
        size === 'lg'
          ? 'flex min-w-0 max-w-full shrink-0 items-center gap-2 min-[960px]:gap-3'
          : 'flex min-w-0 max-w-full shrink-0 items-center gap-2'
      }
      testId="home2-dual-logo"
      isBn={isBn}
      logoSource={brand.source}
      onNavigateHome={onNavigateHome}
    >
      <img
        src={brand.nbrLogoUrl}
        alt={nbrAlt}
        width={793}
        height={157}
        data-testid="home2-nbr-logo"
        className="block h-auto w-[150px] shrink-0 object-contain min-[960px]:w-[202px]"
      />
      <span data-testid="home2-brand-divider" aria-hidden="true" className="h-8 w-px shrink-0 bg-[#dfe5ee] min-[960px]:h-10" />
      <CitizenSohojkorLogo />
    </CitizenBrandHomeLink>
  );
}
