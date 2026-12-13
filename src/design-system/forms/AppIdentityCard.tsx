import React from 'react';

export type AppIdentityCardTone = 'neutral' | 'primary' | 'gift' | 'success';
export type AppIdentityCardAccent = 'none' | 'primary' | 'gift';
export type AppIdentityCardDomain = 'all-tax' | 'gift-tax' | 'travel-tax' | 'guest-payer';

export interface AppIdentityCardProps {
  title: React.ReactNode;
  titleTestId?: string;
  titleIcon?: React.ReactNode;
  identifierTag?: React.ReactNode;
  metaLines?: readonly React.ReactNode[];
  warningText?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  tone?: AppIdentityCardTone;
  accentBorder?: AppIdentityCardAccent;
  identityDomain?: AppIdentityCardDomain;
  role?: React.AriaRole;
  testId?: string;
  className?: string;
}

const TONE_CLASS: Record<AppIdentityCardTone, string> = {
  neutral: 'p-3 rounded-[10px] bg-citizen-surface border border-citizen-border',
  primary: 'p-3.5 rounded-xl bg-citizen-primary-light border border-citizen-border',
  gift: 'p-3.5 rounded-xl bg-citizen-gift-light border border-citizen-gift-border',
  success: 'p-3 rounded-lg bg-citizen-status-success-bg border border-citizen-border',
};

const ACCENT_CLASS: Record<AppIdentityCardAccent, string> = {
  none: '',
  primary: 'border-l-[3px] border-l-citizen-primary',
  gift: 'border-l-[3px] border-l-citizen-gift',
};

export const AppIdentityCard: React.FC<AppIdentityCardProps> = ({
  title,
  titleTestId,
  titleIcon,
  identifierTag,
  metaLines,
  warningText,
  actions,
  footer,
  tone = 'neutral',
  accentBorder = 'none',
  identityDomain,
  role,
  testId,
  className = '',
}) => {
  const isSuccess = tone === 'success';
  const validMeta = (metaLines ?? []).filter((line) => line !== null && line !== undefined && line !== false);

  return (
    <div
      data-testid={testId}
      data-identity-card="canonical"
      data-identity-domain={identityDomain}
      role={role}
      className={`${TONE_CLASS[tone]} ${ACCENT_CLASS[accentBorder]} text-sm ${className}`.trim()}
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div
            className={`font-normal break-words ${
              isSuccess
                ? 'flex items-center gap-1.5 text-base text-citizen-status-success'
                : `${titleIcon ? 'flex items-center gap-1.5 ' : ''}text-sm text-citizen-text`
            }`}
            data-testid={titleTestId}
          >
            {titleIcon}
            {titleIcon ? <span>{title}</span> : title}
          </div>
          {identifierTag !== undefined && identifierTag !== null && identifierTag !== false && (
            <div className="text-sm font-mono tabular-nums text-citizen-muted break-words">
              {identifierTag}
            </div>
          )}
          {validMeta.map((line, index) => (
            <div
              key={`${typeof line === 'string' || typeof line === 'number' ? line : 'meta'}-${index}`}
              className="text-sm font-normal text-citizen-muted break-words"
            >
              {line}
            </div>
          ))}
          {warningText && (
            <div className="text-sm font-normal text-citizen-status-warning break-words">
              {warningText}
            </div>
          )}
        </div>
        {actions && <div className="flex items-center gap-1 shrink-0">{actions}</div>}
      </div>
      {footer && <div className="mt-2 pt-2 border-t border-citizen-border">{footer}</div>}
    </div>
  );
};
