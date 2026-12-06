import React from 'react';
import type { Language } from '../../types/tax';
import { formatMinorBdt } from './historyLedgerTypes';

interface HistoryLedgerBalanceSummaryProps {
  language: Language;
  visibleCount: number;
  balanceMinor: number | null;
  showRecordedScenarioBalance: boolean;
  simulationPresentation?: boolean;
}

export const HistoryLedgerBalanceSummary: React.FC<HistoryLedgerBalanceSummaryProps> = ({
  language,
  visibleCount,
  balanceMinor,
  showRecordedScenarioBalance,
  simulationPresentation = false,
}) => {
  const bn = language === 'bn';
  const t = (en: string, b: string) => (bn ? b : en);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-sm font-normal text-citizen-text">
          {simulationPresentation ? t('Simulated ledger scenario', 'সিমুলেটেড লেজার দৃশ্যপট') : t('Recorded ledger activity', 'নথিভুক্ত লেজার কার্যক্রম')}
        </p>
        <p className="mt-0.5 text-sm text-citizen-muted">
          {t('A payment record alone does not confirm a tax credit.', 'শুধু পেমেন্ট রেকর্ড থাকলেই কর ক্রেডিট নিশ্চিত হয় না।')}
        </p>
      </div>
      <div className="rounded-xl border border-citizen-border bg-citizen-surface px-3.5 py-2.5 text-right">
        <p className="text-sm text-citizen-muted">
          {simulationPresentation
            ? t('Simulated balance for selected year', 'নির্বাচিত করবর্ষের সিমুলেশন ব্যালেন্স')
            : showRecordedScenarioBalance
              ? t('Calculated balance for selected year', 'নির্বাচিত করবর্ষের হিসাবকৃত ব্যালেন্স')
              : t('Balance after eligible entries', 'যোগ্য এন্ট্রির পর ব্যালেন্স')}
        </p>
        <p className="mt-0.5 text-lg font-normal tabular-nums text-citizen-text">
          {balanceMinor === null ? t('Not verified', 'যাচাই হয়নি') : formatMinorBdt(balanceMinor, language)}
        </p>
        <p className="text-sm text-citizen-muted">
          {visibleCount} {t('events', 'ঘটনা')}
        </p>
      </div>
    </div>
  );
};
