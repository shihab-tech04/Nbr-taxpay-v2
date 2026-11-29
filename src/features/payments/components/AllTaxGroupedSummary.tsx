import React from 'react';
import { useTranslation } from 'react-i18next';
import { maskTinForDisplay } from '../../../design-system/forms';
import { parseRowValidatedAmount, type AllTaxHeadRow, type SelectedTaxpayerEntry } from '../allTaxRowLogic';
import { amountInTakaWords, sumAmountsInMinorUnits } from '../amountInWords';

interface AllTaxGroupedSummaryProps {
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  headRows: readonly AllTaxHeadRow[];
  totalAmount: number;
  hasValidatedTotal: boolean;
}

export const AllTaxGroupedSummary: React.FC<AllTaxGroupedSummaryProps> = ({
  selectedTaxpayers,
  headRows,
  totalAmount,
  hasValidatedTotal,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const words = hasValidatedTotal && totalAmount > 0 ? amountInTakaWords(totalAmount, isBn ? 'bn' : 'en') : null;

  return (
    <div
      data-testid="alltax-stage2-grouped-summary"
      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200 m-0">
          {isBn ? 'সম্মিলিত পেমেন্ট সারাংশ' : 'Grouped Payment Summary'}
        </h4>
        <div className="text-right">
          <span data-testid="alltax-stage2-grand-total" className="text-sm font-mono font-bold text-teal-700 dark:text-teal-300">
            {hasValidatedTotal ? `৳ ${totalAmount.toLocaleString()}` : (isBn ? `৳ ${totalAmount.toLocaleString()} (যাচাই অপেক্ষমাণ)` : `৳ ${totalAmount.toLocaleString()} (Pending validation)`)}
          </span>
          {words && <div className="text-[11px] text-slate-500 dark:text-slate-400">{words}</div>}
        </div>
      </div>

      {headRows.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
          {isBn ? 'উপরের ৭টি গ্রুপ থেকে অন্তত একটি কর খাত নির্বাচন করুন।' : 'Check one or more individual tax heads above to build your payment summary.'}
        </p>
      ) : (
        <div className="space-y-2.5">
          {selectedTaxpayers.map((tp) => {
            const tpRows = headRows.filter((r) => r.taxpayerTin === tp.tin);
            if (tpRows.length === 0) return null;
            const tpSubtotal = sumAmountsInMinorUnits(tpRows.map((r) => parseRowValidatedAmount(r) ?? 0));
            return (
              <div key={tp.tin} className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span>{tp.name} <span className="font-mono text-slate-500">({maskTinForDisplay(tp.tin)})</span></span>
                  <span className="font-mono text-teal-700 dark:text-teal-300">৳ {tpSubtotal.toLocaleString()}</span>
                </div>
                {tpRows.map((row) => {
                  const amt = parseRowValidatedAmount(row);
                  return (
                    <div key={row.rowId} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-600 dark:text-slate-300 truncate">
                        [{row.headCode}] {isBn ? row.headNameBn : row.headNameEn} · AY {row.assessmentYear}
                      </span>
                      <span className={`font-mono font-semibold shrink-0 ${amt !== null ? 'text-slate-900 dark:text-white' : 'text-amber-600 dark:text-amber-400'}`}>
                        {amt !== null ? `৳ ${amt.toLocaleString()}` : (isBn ? 'অসম্পূর্ণ' : 'Pending')}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
