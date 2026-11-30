import React from 'react';
import { AppButton } from '../../design-system/buttons';
import type { Language } from '../../types/tax';

interface LedgerSourceToggleProps {
  mode: 'recorded' | 'simulation';
  onChange: (next: 'recorded' | 'simulation') => void;
  language: Language;
}

export const LedgerSourceToggle: React.FC<LedgerSourceToggleProps> = ({ mode, onChange, language }) => {
  const bn = language === 'bn';
  return (
    <div
      role="group"
      aria-label={bn ? 'লেজার তথ্যের উৎস' : 'Ledger data source'}
      data-testid="ledger-source-toggle"
      className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5"
    >
      <AppButton
        size="small"
        data-testid="ledger-source-recorded"
        aria-pressed={mode === 'recorded'}
        {...(mode === 'recorded' ? { actionType: 'primary' as const } : { actionType: 'secondary' as const, surface: 'ghost' as const })}
        onClick={() => onChange('recorded')}
      >
        {bn ? 'নথিভুক্ত অ্যাকাউন্ট লেজার' : 'Recorded account ledger'}
      </AppButton>
      <AppButton
        size="small"
        data-testid="ledger-source-simulation"
        aria-pressed={mode === 'simulation'}
        {...(mode === 'simulation' ? { actionType: 'primary' as const } : { actionType: 'secondary' as const, surface: 'ghost' as const })}
        onClick={() => onChange('simulation')}
      >
        {bn ? 'শুধু সিমুলেশন' : 'Simulation only'}
      </AppButton>
    </div>
  );
};
