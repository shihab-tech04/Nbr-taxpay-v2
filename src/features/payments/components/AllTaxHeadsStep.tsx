import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Bookmark, Layers } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppSearchField } from '../../../design-system/forms';
import type { TaxHeadCategory, TaxHeadItem } from '../../../types/tax';
import { filterTaxHeadGroups } from '../../../shared/allTaxCatalogue';
import type { FrequentTaxHeadItem } from '../allTaxLogic';
import type { AllTaxHeadRow, HeadRowError, SelectedTaxpayerEntry } from '../allTaxRowLogic';
import type { FocusHeadRequest } from '../useAllTaxHeadActions';
import { AllTaxBatchToolbar } from './AllTaxBatchToolbar';
import { AllTaxFrequentShortcuts } from './AllTaxFrequentShortcuts';
import { AllTaxGroupedSummary } from './AllTaxGroupedSummary';
import { AllTaxHeadGroupAccordion } from './AllTaxHeadGroupAccordion';
import { AllTaxRemarksCard } from './AllTaxRemarksCard';
import { AllTaxTaxpayerChips } from './AllTaxTaxpayerChips';

interface AllTaxHeadsStepProps {
  isAuthenticated: boolean;
  userTin?: string;
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  selectedTaxpayerTin: string;
  frequentHeads: readonly FrequentTaxHeadItem[];
  searchQuery: string;
  expandedGroups: readonly TaxHeadCategory[];
  headRows: readonly AllTaxHeadRow[];
  remarks: string;
  remarksStatus: { valid: boolean; charCount: number; byteCount: number; error?: string };
  rowErrors: Record<string, HeadRowError>;
  formBannerError: string;
  totalAmount: number;
  hasValidatedTotal: boolean;
  focusHeadRequest?: FocusHeadRequest | null;
  onChangeSelectedTaxpayerTin: (tin: string) => void;
  onChangeSearchQuery: (q: string) => void;
  onChangeRemarks: (val: string) => void;
  onToggleGroup: (cat: TaxHeadCategory) => void;
  onToggleHead: (head: TaxHeadItem, checked: boolean) => void;
  onSelectAllHeads: () => void;
  onSelectAllMatchingHeads: (query: string) => void;
  onClearTaxpayerHeads: () => void;
  onActivateFrequentHead: (head: TaxHeadItem) => void;
  onAddAyForHead: (head: TaxHeadItem) => void;
  onRemoveRow: (rowId: string) => void;
  onUpdateRowAy: (rowId: string, ay: string) => void;
  onToggleRowAyConfirmed: (rowId: string, checked: boolean) => void;
  onUpdateRowAmount: (rowId: string, val: string) => void;
  onFocusFirstError?: () => void;
  onBackToTaxpayers: () => void;
  onSaveDraft: () => void;
  onProceedToPreview: () => void;
  hideInlineFooter?: boolean;
}

export const AllTaxHeadsStep: React.FC<AllTaxHeadsStepProps> = (props) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const rootRef = useRef<HTMLDivElement>(null);
  const activeTp = props.selectedTaxpayers.find((tp) => tp.tin === props.selectedTaxpayerTin) ?? props.selectedTaxpayers[0];
  const filteredGroups = filterTaxHeadGroups(props.searchQuery);
  const hasSearch = Boolean(props.searchQuery.trim());
  const activeTpRows = props.headRows.filter((r) => r.taxpayerTin === activeTp?.tin);
  const distinctSelectedHeadCount = new Set(activeTpRows.map((r) => r.headId)).size;
  const matchingEligibleCount = filteredGroups.reduce((sum, g) => sum + g.heads.filter((h) => !h.blocked).length, 0);

  useEffect(() => {
    const req = props.focusHeadRequest;
    if (!req) return;
    const focusTarget = () => {
      const rowEl = rootRef.current?.querySelector<HTMLElement>(`[data-head-row="${req.headId}"]`);
      if (!rowEl) return false;
      rowEl.scrollIntoView?.({ block: 'nearest' });
      const checkbox = rowEl.querySelector<HTMLInputElement>('input[type="checkbox"]');
      checkbox?.focus({ preventScroll: true });
      return Boolean(checkbox);
    };
    if (focusTarget()) return;
    const raf = typeof window !== 'undefined' ? window.requestAnimationFrame(() => { focusTarget(); }) : undefined;
    return () => { if (raf !== undefined && typeof window !== 'undefined') window.cancelAnimationFrame(raf); };
  }, [props.focusHeadRequest, props.expandedGroups]);

  return (
    <div ref={rootRef} data-testid="alltax-heads-step" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Layers className="text-[#2d5eac]" size={19} />
          <h3 className="text-base font-bold text-[#17345a] dark:text-white m-0">{isBn ? 'পেমেন্ট খাত নির্বাচন' : 'Payment Head Configuration'}</h3>
        </div>
        <AppButton actionType="secondary" surface="ghost" size="medium" data-testid="alltax-edit-taxpayers-btn" startIcon={<ArrowLeft size={15} />} onClick={props.onBackToTaxpayers} sx={{ minHeight: 38, px: 1.5, py: 0.5, color: '#2c5ead' }}>
          {isBn ? 'করদাতা পরিবর্তন' : 'Edit Taxpayers'}
        </AppButton>
      </div>

      <AllTaxTaxpayerChips
        selectedTaxpayers={props.selectedTaxpayers}
        activeTin={activeTp?.tin ?? ''}
        headRows={props.headRows}
        rowErrors={props.rowErrors}
        onSelectTin={props.onChangeSelectedTaxpayerTin}
      />

      {props.formBannerError && (
        <div role="alert" data-testid="other-tax-validation-summary" className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-lg text-sm text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-2">
          <span>{props.formBannerError}</span>
          {Object.keys(props.rowErrors).length > 0 && props.onFocusFirstError && (
            <AppButton actionType="secondary" size="medium" intent="destructive" data-testid="show-first-incomplete-btn" onClick={props.onFocusFirstError} sx={{ minHeight: 36, px: 1.5, py: 0.5 }}>
              {isBn ? 'প্রথম অসম্পূর্ণ পরিশোধ দেখুন' : 'Show first incomplete payment'}
            </AppButton>
          )}
        </div>
      )}

      {props.isAuthenticated && !hasSearch && (
        <AllTaxFrequentShortcuts heads={props.frequentHeads} onSelect={props.onActivateFrequentHead} />
      )}

      <AppSearchField
        id="alltax-head-search"
        label={isBn ? 'কর খাত খুঁজুন' : 'Search Tax Heads'}
        value={props.searchQuery}
        onChange={(e) => props.onChangeSearchQuery(e.target.value)}
        onClear={() => props.onChangeSearchQuery('')}
        placeholder={isBn ? 'কোড বা কর খাতের নাম লিখুন (যেমন: 74, 64, 68A)...' : 'Search name or code — e.g. 74, 64, 68A, motor car'}
        slotProps={{ htmlInput: { 'data-testid': 'alltax-head-search' } }}
      />

      <AllTaxBatchToolbar
        totalAllocations={props.headRows.length}
        activeTaxpayerRowCount={activeTpRows.length}
        distinctSelectedHeadCount={distinctSelectedHeadCount}
        hasSearch={hasSearch}
        matchingEligibleCount={matchingEligibleCount}
        onSelectAll={props.onSelectAllHeads}
        onSelectAllMatching={() => props.onSelectAllMatchingHeads(props.searchQuery)}
        onClearSelection={props.onClearTaxpayerHeads}
      />

      {filteredGroups.length === 0 ? (
        <div className="p-4 rounded-xl bg-[#fafbfc] dark:bg-slate-800/60 border border-[#e1e6ec] dark:border-slate-800 text-sm text-[#5c6d84] dark:text-slate-300">
          {isBn ? 'অনুসন্ধানের সাথে মিল থাকা কোনো কর খাত পাওয়া যায়নি।' : 'No matching NBR tax heads found for your search.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredGroups.map(({ group, heads }) => (
            <AllTaxHeadGroupAccordion
              key={group.id} group={group} heads={heads} expanded={hasSearch || props.expandedGroups.includes(group.id)}
              isAuthenticated={props.isAuthenticated} userTin={props.userTin ?? ''}
              activeTaxpayerTin={activeTp?.tin ?? ''} allRows={props.headRows} rowErrors={props.rowErrors}
              focusedHeadId={props.focusHeadRequest?.headId} onToggleGroup={props.onToggleGroup} onToggleHead={props.onToggleHead}
              onAddAyForHead={props.onAddAyForHead} onRemoveRow={props.onRemoveRow} onUpdateRowAy={props.onUpdateRowAy}
              onToggleRowAyConfirmed={props.onToggleRowAyConfirmed} onUpdateRowAmount={props.onUpdateRowAmount}
            />
          ))}
        </div>
      )}

      <AllTaxRemarksCard remarks={props.remarks} remarksStatus={props.remarksStatus} onChangeRemarks={props.onChangeRemarks} />
      <AllTaxGroupedSummary selectedTaxpayers={props.selectedTaxpayers} headRows={props.headRows} totalAmount={props.totalAmount} hasValidatedTotal={props.hasValidatedTotal} />

      {!props.hideInlineFooter && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#e0e7f1] dark:border-slate-800">
          {props.isAuthenticated && (
            <AppButton actionType="secondary" previewRestricted startIcon={<Bookmark size={16} />} onClick={props.onSaveDraft} sx={{ minHeight: 45, borderRadius: '9px' }}>
              {t('saveDraftBtn')}
            </AppButton>
          )}
          <AppButton
            data-testid="alltax-continue-preview-btn"
            actionType="primary"
            previewRestricted
            endIcon={<ArrowRight size={16} />}
            onClick={props.onProceedToPreview}
            sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 260px', bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}
          >
            {isBn ? 'চূড়ান্ত প্রিভিউয়ে এগিয়ে যান' : 'Continue to Final Preview'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
