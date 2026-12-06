import React from 'react';
import { useTranslation } from 'react-i18next';
import { MaskedProfileValue } from './MaskedProfileValue';
import type { ProfileFieldMeta } from '../profileTypes';

interface ProfileFieldItemProps {
  meta: ProfileFieldMeta;
  value: string;
  identityKey: string;
  canReveal?: boolean;
  profileContext?: boolean;
  hiddenUnavailable?: boolean;
  twoColumnDesktop?: boolean;
  onCopySuccess?: (label: string) => void;
}

export const ProfileFieldItem: React.FC<ProfileFieldItemProps> = ({
  meta,
  value,
  identityKey,
  canReveal = false,
  profileContext = true,
  hiddenUnavailable = false,
  twoColumnDesktop = false,
  onCopySuccess,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const label = isBn ? meta.labelBn : meta.labelEn;
  const isBlank = value.trim() === '—' || !value.trim();
  const displayRaw = isBlank ? (isBn ? 'পাওয়া যায়নি' : 'Not available') : value;
  const twoColBorderClass = twoColumnDesktop ? 'lg:[&:nth-last-child(-n+2)]:border-b-0' : '';

  return (
    <div
      data-testid={`profile-field-${meta.key}`}
      data-source={meta.source}
      className={hiddenUnavailable ? 'hidden' : `grid min-w-0 gap-1 py-3 border-b border-citizen-border last:border-b-0 ${twoColBorderClass} sm:grid-cols-[minmax(135px,43%)_minmax(0,1fr)] sm:gap-4 items-start`}
    >
      <dt className="text-sm font-normal text-citizen-muted">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-normal text-citizen-text">
        <MaskedProfileValue
          meta={meta}
          value={displayRaw}
          identityKey={identityKey}
          canReveal={canReveal}
          profileContext={profileContext}
          onCopySuccess={onCopySuccess}
        />
      </dd>
    </div>
  );
};
