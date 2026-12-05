import React from 'react';
import { ChevronDown } from 'lucide-react';

interface ProgressiveMobileDisclosureProps {
  disclosureKey?: string;
  title: string;
  totalText: string;
  totalValidated?: boolean;
  children: React.ReactNode;
}

export const ProgressiveMobileDisclosure: React.FC<ProgressiveMobileDisclosureProps> = ({
  disclosureKey,
  title,
  totalText,
  totalValidated = true,
  children,
}) => (
  <div
    data-testid="progressive-modal-mobile-footer"
    className="lg:hidden sticky bottom-0 z-10 border-t border-citizen-border bg-citizen-surface-subtle dark:bg-slate-900 shadow-[0_-6px_18px_rgba(15,23,42,0.08)]"
  >
    <details key={disclosureKey} data-testid="mobile-summary-disclosure" className="group">
      <summary
        data-testid="mobile-summary-toggle"
        className="list-none cursor-pointer select-none min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-sm font-bold text-citizen-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-citizen-primary [&::-webkit-details-marker]:hidden"
      >
        <span className="min-w-0 truncate">{title}</span>
        <span className="inline-flex items-center gap-2 shrink-0">
          <span
            data-testid="progressive-mobile-summary-total"
            className={`font-mono font-bold ${
              totalValidated ? 'text-base text-citizen-primary-dark dark:text-blue-300' : 'text-sm text-citizen-muted'
            }`}
          >
            {totalText}
          </span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className="text-citizen-muted transition-transform duration-150 group-open:rotate-180"
          />
        </span>
      </summary>
      <div
        data-testid="progressive-mobile-summary-expanded"
        className="max-h-[42dvh] overflow-y-auto overscroll-contain border-t border-citizen-border bg-citizen-surface dark:bg-slate-900"
      >
        {children}
      </div>
    </details>
  </div>
);
