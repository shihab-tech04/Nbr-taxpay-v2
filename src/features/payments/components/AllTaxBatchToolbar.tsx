import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckSquare, Eraser, Filter } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { ALL_TAX_ACTIVE_HEAD_COUNT } from '../allTaxCatalogue';
import { MAX_COMBINED_ALLOCATIONS } from '../allTaxLogic';

interface AllTaxBatchToolbarProps {
  totalAllocations: number;
  activeTaxpayerRowCount: number;
  distinctSelectedHeadCount: number;
  hasSearch: boolean;
  matchingEligibleCount: number;
  onSelectAll: () => void;
  onSelectAllMatching: () => void;
  onClearSelection: () => void;
}

export const AllTaxBatchToolbar: React.FC<AllTaxBatchToolbarProps> = ({
  totalAllocations,
  activeTaxpayerRowCount,
  distinctSelectedHeadCount,
  hasSearch,
  matchingEligibleCount,
  onSelectAll,
  onSelectAllMatching,
  onClearSelection,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const atLimit = totalAllocations >= MAX_COMBINED_ALLOCATIONS;

  return (
    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p data-testid="alltax-head-catalogue-status" role="status" className="text-sm font-medium text-slate-600 dark:text-slate-300 m-0">
          {isBn
            ? `${distinctSelectedHeadCount}টি খাত · ${activeTaxpayerRowCount}টি করবর্ষ · ${ALL_TAX_ACTIVE_HEAD_COUNT}টি করের খাত উপলব্ধ`
            : `${distinctSelectedHeadCount} heads · ${activeTaxpayerRowCount} years · ${ALL_TAX_ACTIVE_HEAD_COUNT} available payment heads`}
        </p>
        <span
          data-testid="alltax-allocation-limit"
          className={`px-2.5 py-1 rounded-md text-sm font-mono font-semibold border ${
            atLimit
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          {isBn
            ? `বণ্টন সীমা: ${totalAllocations} / ${MAX_COMBINED_ALLOCATIONS}`
            : `Allocations: ${totalAllocations} / ${MAX_COMBINED_ALLOCATIONS}`}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <AppButton
          data-testid="alltax-select-all-btn"
          actionType="secondary"
          surface="outlined"
          size="medium"
          previewRestricted
          startIcon={<CheckSquare size={15} />}
          onClick={onSelectAll}
          sx={{ minHeight: 38, px: 1.5, py: 0.5 }}
        >
          {isBn ? 'সব নির্বাচন করুন' : 'Select All'}
        </AppButton>

        {hasSearch && (
          <AppButton
            data-testid="alltax-select-all-matching-btn"
            actionType="secondary"
            surface="soft"
            size="medium"
            previewRestricted
            disabled={matchingEligibleCount === 0}
            startIcon={<Filter size={15} />}
            onClick={onSelectAllMatching}
            sx={{ minHeight: 38, px: 1.5, py: 0.5 }}
          >
            {isBn ? `মিল থাকা সব নির্বাচন (${matchingEligibleCount})` : `Select All Matching (${matchingEligibleCount})`}
          </AppButton>
        )}

        <AppButton
          data-testid="alltax-clear-selection-btn"
          actionType="secondary"
          surface="ghost"
          size="medium"
          intent="destructive"
          disabled={activeTaxpayerRowCount === 0}
          startIcon={<Eraser size={15} />}
          onClick={onClearSelection}
          sx={{ minHeight: 38, px: 1.5, py: 0.5 }}
        >
          {isBn ? 'নির্বাচন মুছুন' : 'Clear selection'}
        </AppButton>
      </div>
    </div>
  );
};
