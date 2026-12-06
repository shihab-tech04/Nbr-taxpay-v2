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
  const inlineRight = actions ?? (!actions && filters ? filters : null);
  const expandedPanel = actions && filters ? filters : null;

  return (
    <div
      data-testid={dataTestId}
      className={`border-b border-citizen-border bg-citizen-surface px-4 py-3.5 space-y-3 ${className}`.trim()}
    >
      <div
        data-testid="app-table-toolbar-primary-row"
        className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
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
        {inlineRight && (
          <div className="flex flex-wrap items-center gap-2 lg:justify-end min-w-0">
            {inlineRight}
          </div>
        )}
      </div>
      {expandedPanel && (
        <div className="min-w-0 pt-3 border-t border-citizen-border">
          {expandedPanel}
        </div>
      )}
    </div>
  );
};
