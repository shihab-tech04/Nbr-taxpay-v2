import React, { useState, type ReactNode } from 'react';
import { useBrandLogos } from '../hooks/useBrandLogos';

export function HomeLogo({
  size = 'md',
  isBn = false,
}: {
  size?: 'md' | 'lg';
  isBn?: boolean;
}) {
  const lg = size === 'lg';
  const brand = useBrandLogos();
  const [cmsImgFailed, setCmsImgFailed] = useState(false);
  const showCmsLogoImg = Boolean(brand.sohojkorLogoUrl && !cmsImgFailed);

  return (
    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0" data-testid="home2-dual-logo" data-logo-source={brand.source}>
      <img
        src={brand.nbrLogoUrl}
        alt={isBn ? 'জাতীয় রাজস্ব বোর্ড (এনবিআর)' : 'National Board of Revenue (NBR)'}
        data-testid="home2-nbr-logo"
        className={`shrink-0 object-contain ${lg ? 'size-10' : 'size-8'}`}
      />
      <span aria-hidden="true" className={`w-px bg-[#dfe5ee] shrink-0 ${lg ? 'h-8' : 'h-6'}`} />
      <div className="flex items-center gap-2 min-w-0" data-testid="home2-sohojkor-logo">
        {showCmsLogoImg ? (
          <img
            src={brand.sohojkorLogoUrl!}
            alt={brand.wordmarkBn}
            onError={() => setCmsImgFailed(true)}
            className={`shrink-0 object-contain rounded-[10px] ${lg ? 'size-10' : 'size-8'}`}
          />
        ) : (
          <div
            className={`grid place-items-center shrink-0 bg-gradient-to-br from-[#f2a516] to-[#e0761b] shadow-[0_4px_12px_-4px_rgba(224,118,27,0.6)] ${
              lg ? 'size-10 rounded-[12px]' : 'size-8 rounded-[10px]'
            }`}
          >
            <div
              className={`grid place-items-center bg-white/95 ${
                lg ? 'size-[26px] rounded-[8px]' : 'size-[22px] rounded-[6px]'
              }`}
            >
              <span
                className={`home2-font-bn leading-none font-bold text-[#1c3d70] ${
                  lg ? 'text-[15px]' : 'text-[13px]'
                }`}
              >
                ৳
              </span>
            </div>
          </div>
        )}
        <div className="leading-none min-w-0">
          <div
            className={`home2-font-bn font-bold tracking-tight text-[#0f1d34] truncate ${
              lg ? 'text-[20px]' : 'text-[17px]'
            }`}
          >
            {brand.wordmarkBn}
          </div>
          <div
            className={`home2-font-bn mt-0.5 font-medium text-[#5d697e] truncate ${
              lg ? 'text-[10.5px]' : 'hidden min-[380px]:block text-[9.5px]'
            }`}
          >
            {brand.taglineBn}
          </div>
        </div>
      </div>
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
