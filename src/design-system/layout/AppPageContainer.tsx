import React from 'react';

export interface AppPageContainerProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  minHeightClassName?: string;
  testId?: string;
}

/**
 * Shared responsive page container for all workspace and public inner pages.
 * Aligns outer canvas padding, background/text tokens, horizontal measure (1300px),
 * and 4px-grid vertical spacing while preserving documented Home2 and modal exceptions.
 */
export const AppPageContainer: React.FC<AppPageContainerProps> = ({
  children,
  className = '',
  innerClassName = '',
  minHeightClassName = 'min-h-screen',
  testId = 'app-page-container',
}) => (
  <div
    data-testid={testId}
    className={`${minHeightClassName} bg-citizen-bg text-citizen-text py-6 sm:py-8 px-4 sm:px-6 lg:px-8 ${className}`.trim()}
  >
    <div
      data-testid="app-page-container-inner"
      className={`taxpay-workspace-inner w-full max-w-[1300px] mx-auto space-y-6 pb-8 ${innerClassName}`.trim()}
    >
      {children}
    </div>
  </div>
);
