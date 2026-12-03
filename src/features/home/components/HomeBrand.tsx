import React, { type ReactNode } from 'react';

export function HomeTile({
  className = '',
  children,
  delay = 0,
  testId,
}: {
  className?: string;
  children: ReactNode;
  delay?: number;
  testId?: string;
}) {
  return (
    <div data-testid={testId} className={`home2-rise ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

