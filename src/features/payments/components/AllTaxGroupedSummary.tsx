import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calculator, ChevronDown, ChevronUp } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { maskTinForDisplay } from '../../../design-system/forms';
import { ALL_TAX_CATEGORIES } from '../../../shared/allTaxCatalogue';
import { formatSourceHeadSection } from '../../../shared/v11SourceHeads';
import { MAX_COMBINED_ALLOCATIONS } from '../allTaxLogic';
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
  const [showCalc, setShowCalc] = useState(false);
  const words = hasValidatedTotal && totalAmount > 0 ? amountInTakaWords(totalAmount, isBn ? 'bn' : 'en') : null;
  const catSubtotals = ALL_TAX_CATEGORIES.map((cat) => {
    const rows = headRows.filter((r) => r.category === cat.id);
    return { cat, count: rows.length, subtotal: sumAmountsInMinorUnits(rows.map((r) => parseRowValidatedAmount(r) ?? 0)) };
  }).filter((entry) => entry.count > 0);

  return (
    <div
      data-testid="alltax-stage2-grouped-summary"
      className="p-4 rounded-xl bg-[#fafbfc] dark:bg-slate-800/60 border border-[#dbe3ef] dark:border-slate-800 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfe7f1] dark:border-slate-700 pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-base font-bold text-[#17243c] dark:text-slate-100 m-0">
            {isBn ? 'সম্মিলিত পেমেন্ট সারাংশ' : 'Grouped Payment Summary'}
          </h4>
          {headRows.length > 0 && (
            <AppButton
              data-testid="alltax-toggle-calculations"
              actionType="secondary"
              surface="ghost"
              size="medium"
              startIcon={<Calculator size={15} />}
              endIcon={showCalc ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              onClick={() => setShowCalc((v) => !v)}
              sx={{ minHeight: 36, px: 1.5, py: 0.5, color: '#2c5ead' }}
            >
              {isBn ? 'বিস্তারিত হিসাব' : 'Calculations'}
            </AppButton>
          )}
        </div>
        <div className="text-right ml-auto">
          <span data-testid="alltax-stage2-grand-total" className="text-base font-mono font-bold text-[#2358a5] dark:text-blue-300">
            {hasValidatedTotal ? `৳ ${totalAmount.toLocaleString()}` : (isBn ? `৳ ${totalAmount.toLocaleString()} (যাচাই অপেক্ষমাণ)` : `৳ ${totalAmount.toLocaleString()} (Pending validation)`)}
          </span>
          {words && <div className="text-sm text-[#466487] dark:text-slate-300">{words}</div>}
        </div>
      </div>

      {showCalc && headRows.length > 0 && (
        <div data-testid="alltax-calculations-breakdown" className="p-3 rounded-lg bg-[#f2f6fc] dark:bg-blue-950/30 border border-[#cedded] dark:border-blue-800 space-y-1.5 text-sm">
          <div className="flex items-center justify-between font-semibold text-[#17345a] dark:text-blue-200">
            <span>{isBn ? 'মোট সক্রিয় বণ্টন' : 'Active Allocations'}</span>
            <span className="font-mono">{headRows.length} / {MAX_COMBINED_ALLOCATIONS}</span>
          </div>
          {catSubtotals.map(({ cat, count, subtotal }) => (
            <div key={cat.id} className="flex items-center justify-between gap-2 text-[#273b50] dark:text-slate-200">
              <span>[{cat.code}] {isBn ? cat.titleBn : cat.titleEn} ({count})</span>
              <span className="font-mono font-semibold">৳ {subtotal.toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      {headRows.length === 0 ? (
        <p className="text-sm text-[#5c6d84] dark:text-slate-300 m-0">
          {isBn ? 'উপরের ৭টি গ্রুপ থেকে অন্তত একটি কর খাত নির্বাচন করুন।' : 'Check one or more individual tax heads above to build your payment summary.'}
        </p>
      ) : (
        <div className="space-y-2.5">
          {selectedTaxpayers.map((tp) => {
            const tpRows = headRows.filter((r) => r.taxpayerTin === tp.tin);
            if (tpRows.length === 0) return null;
            const tpSubtotal = sumAmountsInMinorUnits(tpRows.map((r) => parseRowValidatedAmount(r) ?? 0));
            return (
              <div key={tp.tin} className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-[#d9e5f4] dark:border-slate-700 space-y-1.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[#18355a] dark:text-white border-b border-[#ecf0f5] dark:border-slate-800 pb-1">
                  <span>{tp.name} <span className="font-mono text-[#68788e]">({maskTinForDisplay(tp.tin)})</span></span>
                  <span className="font-mono text-[#285a9f] dark:text-blue-300">৳ {tpSubtotal.toLocaleString()}</span>
                </div>
                {tpRows.map((row) => {
                  const amt = parseRowValidatedAmount(row);
                  return (
                    <div key={row.rowId} className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-slate-700 dark:text-slate-300 truncate">
                        {formatSourceHeadSection(row.headCode)} — {isBn ? row.headNameBn : row.headNameEn} · AY {row.assessmentYear}
                      </span>
                      <span className={`font-mono font-semibold shrink-0 ${amt !== null ? 'text-slate-900 dark:text-white' : 'text-amber-700 dark:text-amber-400'}`}>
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
