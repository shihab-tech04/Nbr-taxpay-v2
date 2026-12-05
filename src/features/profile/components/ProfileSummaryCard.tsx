import React from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Printer, UserRound } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { PROFILE_24_FIELD_MANIFEST, type ProfileFieldMeta, type TaxpayerProfile24 } from '../profileTypes';
import { MaskedProfileValue } from './MaskedProfileValue';

interface ProfileSummaryCardProps {
  profile: TaxpayerProfile24;
  summaryFields: readonly ProfileFieldMeta[];
  isSampleIdentity: boolean;
  canReveal?: boolean;
  onCopySuccess?: (label: string) => void;
  onPrintCertificate: () => void;
  onDownloadProfile?: () => void;
  downloadError?: string | null;
}

const TIN_FIELD_META = PROFILE_24_FIELD_MANIFEST.find((f) => f.key === 'tin')!;

function computeInitials(name: string): string {
  const cleaned = name.replace(/^(md\.?|mr\.?|ms\.?|dr\.?)\s+/i, '').trim();
  const parts = cleaned
    .split(/\s+/)
    .map((part) => part.replace(/[^A-Za-z]/g, ''))
    .filter(Boolean);
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '';
}

export const ProfileSummaryCard: React.FC<ProfileSummaryCardProps> = ({
  profile,
  summaryFields,
  isSampleIdentity,
  canReveal = false,
  onCopySuccess,
  onPrintCertificate,
  onDownloadProfile,
  downloadError,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const initials = computeInitials(profile.taxpayerName);

  return (
    <section className="taxpay-card-flat overflow-hidden">
      <div className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:p-6">
        <div className="flex w-full min-w-0 items-start gap-4 sm:w-auto sm:flex-1">
          <div
            data-testid="user1-profile-identity-badge"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-citizen-primary-light text-lg font-semibold text-taxpay-primary"
            aria-hidden="true"
          >
            {initials || <UserRound size={20} />}
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-sm text-citizen-muted">
              {isSampleIdentity
                ? isBn ? 'নমুনা করদাতা · ই-টিআইএন প্রোফাইল' : 'Sample taxpayer · e-TIN profile'
                : isBn ? 'সক্রিয় প্রোফাইল' : 'Signed-in profile'}
            </p>
            <h2
              data-testid="profile-field-taxpayerName"
              data-source="certificate"
              className="break-words text-xl font-semibold leading-snug text-citizen-text sm:text-2xl"
            >
              {profile.taxpayerName}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {onDownloadProfile && (
            <AppButton
              actionType="secondary"
              surface="outlined"
              size="small"
              data-testid="profile-download-btn"
              startIcon={<Download size={16} />}
              onClick={onDownloadProfile}
              className="w-full sm:w-auto"
            >
              {isBn ? 'প্রোফাইল ডাউনলোড' : 'Download profile'}
            </AppButton>
          )}
          <AppButton
            actionType="primary"
            size="small"
            startIcon={<Printer size={16} />}
            onClick={onPrintCertificate}
            className="w-full sm:w-auto"
          >
            {isBn ? 'নমুনা সনদ দেখুন' : 'View Sample Certificate'}
          </AppButton>
        </div>
      </div>

      <div className="border-t border-citizen-border px-5 py-4 sm:px-6">
        <p className="text-sm text-citizen-muted">{isBn ? 'টিআইএন' : 'TIN'}</p>
        <div
          data-testid="profile-field-tin"
          data-source="certificate"
          className="mt-1 max-w-md"
        >
          <MaskedProfileValue
            meta={TIN_FIELD_META}
            value={profile.tin}
            identityKey={profile.tin}
            canReveal={canReveal}
            profileContext
            large
            onCopySuccess={onCopySuccess}
          />
        </div>
      </div>

      {downloadError && (
        <div
          role="alert"
          data-testid="profile-download-error"
          className="mx-5 mb-4 sm:mx-6 p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-sm text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3"
        >
          <span>{downloadError}</span>
          {onDownloadProfile && (
            <AppButton actionType="secondary" surface="outlined" size="small" onClick={onDownloadProfile}>
              {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
            </AppButton>
          )}
        </div>
      )}

      <div
        data-testid="profile-summary-bar"
        className="grid border-t border-citizen-border md:grid-cols-3 xl:grid-cols-6"
      >
        {summaryFields.map((field) => {
          const isMonoField = field.key === 'registeredOn' || field.key === 'lastLoginAt';
          return (
            <div
              key={field.key}
              data-testid={`profile-field-${field.key}`}
              data-source={field.source}
              className="min-w-0 border-b border-citizen-border px-5 py-3.5 last:border-b-0 md:border-r sm:px-6 md:max-xl:[&:nth-child(3n)]:border-r-0 md:[&:nth-child(n+4)]:border-b-0 xl:border-b-0 xl:last:border-r-0"
            >
              <span className="text-sm font-medium text-citizen-muted block">
                {isBn ? field.labelBn : field.labelEn}
              </span>
              <strong
                className={`text-sm font-semibold text-citizen-text mt-1 block break-words${isMonoField ? ' font-mono taxpay-type-financial' : ''}`}
              >
                {profile[field.key]}
              </strong>
            </div>
          );
        })}
      </div>
    </section>
  );
};
