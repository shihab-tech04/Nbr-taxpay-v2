import React from 'react';
import { useTranslation } from 'react-i18next';
import { ProfileFieldItem } from './ProfileFieldItem';
import type { ProfileFieldMeta, ProfileGroupKey, TaxpayerProfile24 } from '../profileTypes';

interface ProfileGroupCardProps {
  groupKey?: ProfileGroupKey;
  titleEn: string;
  titleBn: string;
  icon: React.ReactNode;
  fields: readonly ProfileFieldMeta[];
  profile: TaxpayerProfile24;
  canReveal?: boolean;
  profileContext?: boolean;
  hideUnavailableRegistration?: boolean;
  twoColumnDesktop?: boolean;
  onCopySuccess?: (label: string) => void;
  className?: string;
}

export const ProfileGroupCard: React.FC<ProfileGroupCardProps> = ({
  groupKey,
  titleEn,
  titleBn,
  icon,
  fields,
  profile,
  canReveal = false,
  profileContext = true,
  hideUnavailableRegistration = false,
  twoColumnDesktop = false,
  onCopySuccess,
  className = '',
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const hasVisible = fields.some((f) => {
    const raw = profile[f.key]?.trim();
    return Boolean(raw && raw !== '—');
  });

  return (
    <section
      data-testid={groupKey ? `profile-group-${groupKey}` : undefined}
      className={`taxpay-card-flat flex h-full min-w-0 flex-col p-5 sm:p-6 ${className}`}
    >
      <h3 className="text-base font-semibold text-citizen-text mb-4 pb-3 border-b border-citizen-border flex items-center gap-2">
        <span className="text-taxpay-primary shrink-0" aria-hidden="true">{icon}</span>
        <span>{isBn ? titleBn : titleEn}</span>
      </h3>

      {hideUnavailableRegistration && !hasVisible && (
        <p className="py-2 text-sm text-citizen-muted">
          {isBn ? 'যাচাইকৃত নিবন্ধনের তথ্য সংযুক্ত নেই।' : 'No verified registration details linked.'}
        </p>
      )}

      <dl className={twoColumnDesktop ? 'grid grid-cols-1 lg:grid-cols-2 gap-x-8' : 'grid grid-cols-1'}>
        {fields.map((field) => {
          const val = profile[field.key];
          const isUnavailable = !val.trim() || val.trim() === '—';
          return (
            <ProfileFieldItem
              key={`${profile.tin}-${field.key}`}
              meta={field}
              value={val}
              identityKey={profile.tin}
              canReveal={canReveal}
              profileContext={profileContext}
              hiddenUnavailable={hideUnavailableRegistration && isUnavailable}
              twoColumnDesktop={twoColumnDesktop}
              onCopySuccess={onCopySuccess}
            />
          );
        })}
      </dl>
    </section>
  );
};
