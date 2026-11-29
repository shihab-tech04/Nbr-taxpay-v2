import React from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, Users } from 'lucide-react';
import { AppIconButton } from '../../../design-system/buttons';
import { maskTinForDisplay } from '../../../design-system/forms';
import type { AllTaxHeadRow, SelectedTaxpayerEntry } from '../allTaxRowLogic';
import { parseRowValidatedAmount } from '../allTaxRowLogic';

interface AllTaxSummaryRailProps {
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  headRows: readonly AllTaxHeadRow[];
  automaticScope: 'own' | 'facilitation';
  canRemoveTaxpayer: boolean;
  onRequestRemoveTaxpayer: (tin: string) => void;
}

export const AllTaxSummaryRail: React.FC<AllTaxSummaryRailProps> = ({
  selectedTaxpayers,
  headRows,
  automaticScope,
  canRemoveTaxpayer,
  onRequestRemoveTaxpayer,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  if (selectedTaxpayers.length === 0) {
    return (
      <div
        data-testid="alltax-rail-taxpayers"
        className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300"
      >
        {isBn ? 'এখনও কোনো করদাতা নির্বাচিত হয়নি।' : 'No taxpayers selected yet.'}
      </div>
    );
  }

  return (
    <div data-testid="alltax-rail-taxpayers" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-sm font-semibold text-teal-800 dark:text-teal-200">
        <span className="inline-flex items-center gap-1.5">
          <Users size={15} />
          {isBn ? `নির্বাচিত করদাতা (${selectedTaxpayers.length})` : `Selected Taxpayers (${selectedTaxpayers.length})`}
        </span>
        <span className="font-mono text-sm px-2 py-0.5 rounded bg-teal-100/70 dark:bg-teal-900/50">
          {automaticScope === 'facilitation' ? (isBn ? 'একাধিক/সহায়তা' : 'Multi / Facilitation') : (isBn ? 'একক করদাতা' : 'Single')}
        </span>
      </div>

      <div className="space-y-1.5">
        {selectedTaxpayers.map((tp) => {
          const rows = headRows.filter((r) => r.taxpayerTin === tp.tin);
          const subtotal = rows.reduce((sum, r) => sum + (parseRowValidatedAmount(r) ?? 0), 0);
          return (
            <div
              key={tp.tin}
              data-testid={`alltax-rail-tp-${tp.tin}`}
              className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-base font-semibold text-slate-900 dark:text-white truncate">{tp.name}</div>
                <div className="text-sm font-mono text-slate-600 dark:text-slate-300">
                  {maskTinForDisplay(tp.tin)}
                </div>
                {rows.length > 0 && (
                  <div className="text-sm font-mono text-teal-700 dark:text-teal-300 mt-0.5">
                    {rows.length} {isBn ? 'টি খাত' : 'head(s)'} · ৳ {subtotal.toLocaleString()}
                  </div>
                )}
              </div>
              {canRemoveTaxpayer && (
                <AppIconButton
                  size="small"
                  intent="destructive"
                  aria-label={isBn ? `${tp.name} সরান` : `Remove ${tp.name}`}
                  data-testid={`alltax-rail-remove-${tp.tin}`}
                  onClick={() => onRequestRemoveTaxpayer(tp.tin)}
                >
                  <Trash2 size={15} />
                </AppIconButton>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
