import React from 'react';

export interface AppTableToolbarProps {
  title?: React.ReactNode;
  titleHeadingLevel?: 'h2' | 'h3';
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  filters?: React.ReactNode;
  className?: string;
  dataTestId?: string;
}

export const AppTableToolbar: React.FC<AppTableToolbarProps> = ({
  title,
  titleHeadingLevel = 'h2',
  subtitle,
  actions,
  filters,
  className = '',
  dataTestId = 'app-table-toolbar',
}) => {
  if (!title && !subtitle && !actions && !filters) return null;
  const HeadingTag = titleHeadingLevel;

  return (
    <div
      data-testid={dataTestId}
      className={`border-b border-citizen-border bg-citizen-surface px-4 py-3.5 space-y-3 ${className}`}
    >
      {(title || subtitle || actions) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {(title || subtitle) && (
            <div className="min-w-0 space-y-0.5">
              {title && (
                <HeadingTag className="text-base font-semibold text-citizen-text m-0">
                  {title}
                </HeadingTag>
              )}
              {subtitle && (
                <div className="text-sm font-normal text-citizen-muted">
                  {subtitle}
                </div>
              )}
            </div>
          )}
          {actions && (
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              {actions}
            </div>
          )}
        </div>
      )}
      {filters && <div className="min-w-0">{filters}</div>}
    </div>
  );
};
