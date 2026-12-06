import React from 'react';

export interface AppPageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  backAction?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  tabs?: React.ReactNode;
  divider?: boolean;
  className?: string;
  testId?: string;
}

/**
 * Shared inner-page header enforcing consistent title hierarchy, back-action
 * placement, right-aligned action cluster, optional tabs, and 4px-grid spacing.
 */
export const AppPageHeader: React.FC<AppPageHeaderProps> = ({
  title,
  subtitle,
  icon,
  backAction,
  badge,
  actions,
  tabs,
  divider = true,
  className = '',
  testId = 'app-page-header',
}) => (
  <header data-testid={testId} className={`space-y-4 ${divider ? 'border-b border-citizen-border pb-4' : ''} ${className}`.trim()}>
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
        {backAction && <div className="shrink-0">{backAction}</div>}
        <div className="min-w-0 space-y-1">
          <h1 className="taxpay-type-h1 text-citizen-text flex flex-wrap items-center gap-2 min-w-0 break-words m-0">
            {icon && <span className="text-citizen-primary shrink-0 inline-flex items-center">{icon}</span>}
            <span className="min-w-0">{title}</span>
            {badge}
          </h1>
          {subtitle && (
            <p className="text-sm font-normal text-citizen-muted leading-relaxed m-0">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
    {tabs && <div>{tabs}</div>}
  </header>
);
