import React, { useState } from 'react';
import { useBrandLogos } from '../../features/home/hooks/useBrandLogos';

interface CertificateBrandHeaderProps {
  isBn: boolean;
  title: string;
  subtitle: string;
  assessmentYearLine: string;
  children?: React.ReactNode;
}

export const CertificateBrandHeader: React.FC<CertificateBrandHeaderProps> = ({
  isBn,
  title,
  subtitle,
  assessmentYearLine,
  children,
}) => {
  const brand = useBrandLogos();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const logoFailed = failedSrc === brand.sohojkorLogoUrl;

  return (
    <header className="space-y-3 border-b border-slate-200 pb-4" data-testid="universal-certificate-header">
      <div className="grid grid-cols-2 items-center gap-3 min-[651px]:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)] min-[651px]:items-start">
        <img
          src={brand.nbrLogoUrl}
          alt={isBn ? 'জাতীয় রাজস্ব বোর্ড, বাংলাদেশ' : 'National Board of Revenue, Bangladesh'}
          width={793}
          height={157}
          className="col-start-1 row-start-1 block w-full max-h-[52px] h-auto object-contain object-left bg-white"
        />
        <div className="col-span-2 row-start-2 min-w-0 text-center break-words min-[651px]:col-span-1 min-[651px]:col-start-2 min-[651px]:row-start-1">
          <h3 className="text-[clamp(18px,2.4vw,24px)] font-bold leading-tight m-0">{title}</h3>
          <p className="mt-1 text-sm m-0">{subtitle}</p>
          <p className="text-sm m-0">{assessmentYearLine}</p>
        </div>
        <img
          src={logoFailed ? brand.sohojkorFallbackUrl : brand.sohojkorLogoUrl}
          onError={() => {
            if (failedSrc !== brand.sohojkorLogoUrl) setFailedSrc(brand.sohojkorLogoUrl);
          }}
          alt={isBn ? 'সহজকর' : 'Sohojkor'}
          className="col-start-2 row-start-1 block w-full max-h-[52px] h-auto object-contain object-right bg-white min-[651px]:col-start-3"
        />
      </div>
      {children}
    </header>
  );
};
