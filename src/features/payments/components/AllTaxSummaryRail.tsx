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
        className="min-h-[104px] p-4 rounded-xl bg-[#fafbfc] dark:bg-slate-900 border border-dashed border-[#d7dfe8] dark:border-slate-700 flex flex-col items-center justify-center gap-1.5 text-center text-sm text-[#61728c] dark:text-slate-300"
      >
        <Users size={18} className="text-[#6d90bd]" aria-hidden="true" />
        <span>{isBn ? 'এখনও কোনো করদাতা নির্বাচিত হয়নি।' : 'No taxpayers selected yet.'}</span>
      </div>
    );
  }

  return (
    <div data-testid="alltax-rail-taxpayers" className="space-y-2.5 pt-2 border-t border-[#dfe7f1] dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-sm font-semibold text-[#22354d] dark:text-slate-200">
        <span className="inline-flex items-center gap-1.5">
          <Users size={15} className="text-[#2d5eac]" />
          {isBn ? `নির্বাচিত করদাতা (${selectedTaxpayers.length})` : `Selected Taxpayers (${selectedTaxpayers.length})`}
        </span>
        <span className="font-mono text-sm px-2.5 py-0.5 rounded-full bg-[#eef1f4] dark:bg-slate-800 text-[#4b596b] dark:text-slate-300">
          {automaticScope === 'facilitation' ? (isBn ? 'একাধিক/সহায়তা' : 'Multi / Facilitation') : (isBn ? 'একক করদাতা' : 'Single')}
        </span>
      </div>

      <div data-testid="selected-taxpayers-list" className="space-y-2">
        {selectedTaxpayers.map((tp) => {
          const rows = headRows.filter((r) => r.taxpayerTin === tp.tin);
          const subtotal = rows.reduce((sum, r) => sum + (parseRowValidatedAmount(r) ?? 0), 0);
          return (
            <div
              key={tp.tin}
              data-testid={`alltax-rail-tp-${tp.tin}`}
              className="p-3 rounded-[10px] bg-white dark:bg-slate-900 border border-[#dbe3ef] dark:border-slate-700 flex items-start justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-sm font-bold text-[#17243c] dark:text-white break-words">{tp.name}</div>
                <div className="text-sm font-mono text-[#68788e] dark:text-slate-300">
                  {maskTinForDisplay(tp.tin)}
                </div>
                {rows.length > 0 && (
                  <div className="text-sm font-mono font-semibold text-[#285a9f] dark:text-blue-300 pt-0.5">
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
                  sx={{ width: 33, height: 33, borderRadius: '8px', border: '1px solid #dbe3ef' }}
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
