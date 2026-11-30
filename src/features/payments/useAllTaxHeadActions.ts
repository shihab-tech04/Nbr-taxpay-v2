import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import type { TaxHeadCategory, TaxHeadItem } from '../../types/tax';
import { applyBatchHeadSelection, clearTaxpayerHeadSelections } from './allTaxBatchSelection';
import { filterTaxHeadGroups, getAllEligibleTaxHeads } from '../../shared/allTaxCatalogue';
import { ASSESSMENT_YEAR_OPTIONS, CURRENT_ASSESSMENT_YEAR, fitsCombinedAllocationCapacity, MAX_COMBINED_ALLOCATIONS } from './allTaxLogic';
import { createHeadRow, type AllTaxHeadRow, type HeadRowError, type SelectedTaxpayerEntry } from './allTaxRowLogic';
import { resolveInitialSuggestionAmount, resolveUpdatedAyAmount } from './paymentAmountSuggestions';

export interface FocusHeadRequest {
  headId: string;
  requestId: number;
}

interface UseAllTaxHeadActionsParams {
  isBn: boolean; isAuthenticated: boolean; userTin: string; preserveSourceAmounts: boolean;
  selectedTaxpayers: SelectedTaxpayerEntry[]; selectedTaxpayerTin: string; headRows: AllTaxHeadRow[];
  setHeadRows: Dispatch<SetStateAction<AllTaxHeadRow[]>>;
  setRowErrors: Dispatch<SetStateAction<Record<string, HeadRowError>>>;
  setFormBannerError: Dispatch<SetStateAction<string>>;
  setExpandedGroups: Dispatch<SetStateAction<TaxHeadCategory[]>>;
}

export function useAllTaxHeadActions({
  isBn, isAuthenticated, userTin, preserveSourceAmounts, selectedTaxpayers, selectedTaxpayerTin,
  headRows, setHeadRows, setRowErrors, setFormBannerError, setExpandedGroups,
}: UseAllTaxHeadActionsParams) {
  const activeTaxpayer = selectedTaxpayers.find((tp) => tp.tin === selectedTaxpayerTin) ?? selectedTaxpayers[0];
  const focusSeqRef = useRef(0);
  const [focusHeadRequest, setFocusHeadRequest] = useState<FocusHeadRequest | null>(null);
  const suggestAmountFor = (taxpayerTin: string, head: Pick<TaxHeadItem, 'id' | 'category'>, ay: string) =>
    resolveInitialSuggestionAmount({ isAuthenticated, userTin, taxpayerTin, category: head.category, assessmentYear: ay, headId: head.id, preserveSourceAmounts });

  const clearRowErr = (rowId: string, field?: 'amountError' | 'ayError') => {
    setRowErrors((prev) => {
      if (!prev[rowId]) return prev;
      const next = { ...prev };
      if (!field) { delete next[rowId]; return next; }
      const entry = { ...next[rowId], [field]: undefined };
      if (!entry.amountError && !entry.ayError) delete next[rowId];
      else next[rowId] = entry;
      return next;
    });
  };

  const handleToggleGroup = (cat: TaxHeadCategory) => {
    setExpandedGroups((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const handleToggleHead = (head: TaxHeadItem, checked: boolean) => {
    if (!isRestrictedOperationAllowed('payment_submit') || !activeTaxpayer || head.blocked) return;
    setFormBannerError('');
    if (!checked) {
      const removedIds = new Set(headRows.filter((r) => r.taxpayerTin === activeTaxpayer.tin && r.headId === head.id).map((r) => r.rowId));
      setHeadRows((prev) => prev.filter((r) => !(r.taxpayerTin === activeTaxpayer.tin && r.headId === head.id)));
      setRowErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !removedIds.has(id))));
      return;
    }

    const tpRows = headRows.filter((r) => r.taxpayerTin === activeTaxpayer.tin);
    const hasReturn = tpRows.some((r) => r.category === 'tax_with_return');
    const hasNonReturn = tpRows.some((r) => r.category !== 'tax_with_return');

    if ((hasReturn && head.category !== 'tax_with_return') || (hasNonReturn && head.category === 'tax_with_return')) {
      setFormBannerError(isBn
        ? 'একই করদাতার জন্য রিটার্নসহ কর ও অন্যান্য খাত একসাথে যোগ করা যাবে না (ভিন্ন করদাতার জন্য অনুমোদিত)।'
        : 'Cannot mix Tax with Return and non-Return heads for the same taxpayer (allowed across different taxpayers).');
      return;
    }
    if (head.category === 'tax_with_return' && hasReturn) {
      setFormBannerError(isBn
        ? 'একই করদাতার রিটার্নসহ করের জন্য কেবল ১টি খাত ও ১টি কর বর্ষ অনুমোদিত।'
        : 'Tax with Return permits only one head and one Assessment Year per taxpayer.');
      return;
    }
    if (!fitsCombinedAllocationCapacity(headRows.length + 1)) {
      setFormBannerError(isBn
        ? `এই পেমেন্টে সর্বোচ্চ ${MAX_COMBINED_ALLOCATIONS}টি করদাতা/খাত/করবর্ষ বণ্টন রাখা যাবে।`
        : `This payment supports up to ${MAX_COMBINED_ALLOCATIONS} beneficiary/head/year allocations. Remove some selections before adding more.`);
      return;
    }
    const row = createHeadRow({
      taxpayerTin: activeTaxpayer.tin, taxpayerName: activeTaxpayer.name, head,
      amountInput: suggestAmountFor(activeTaxpayer.tin, head, CURRENT_ASSESSMENT_YEAR),
    });
    setHeadRows((prev) => [...prev, row]);
    setExpandedGroups((prev) => (prev.includes(head.category) ? prev : [...prev, head.category]));
  };

  const handleActivateFrequentHead = (head: TaxHeadItem) => {
    if (head.blocked) return;
    setExpandedGroups((prev) => (prev.includes(head.category) ? prev : [...prev, head.category]));
    focusSeqRef.current += 1;
    setFocusHeadRequest({ headId: head.id, requestId: focusSeqRef.current });
  };

  const handleAddAyForHead = (head: TaxHeadItem) => {
    if (!isRestrictedOperationAllowed('payment_submit') || !activeTaxpayer || head.blocked || head.category === 'tax_with_return') return;
    const usedAys = new Set(headRows.filter((r) => r.taxpayerTin === activeTaxpayer.tin && r.headId === head.id).map((r) => r.assessmentYear));
    const nextAy = ASSESSMENT_YEAR_OPTIONS.find((ay) => !usedAys.has(ay));
    if (!nextAy) {
      setFormBannerError(isBn ? 'এই কর খাতের সকল কর বর্ষ ইতিমধ্যে যুক্ত হয়েছে।' : 'All available Assessment Years are already added for this head.');
      return;
    }
    if (!fitsCombinedAllocationCapacity(headRows.length + 1)) {
      setFormBannerError(isBn
        ? `এই পেমেন্টে সর্বোচ্চ ${MAX_COMBINED_ALLOCATIONS}টি করদাতা/খাত/করবর্ষ বণ্টন রাখা যাবে।`
        : `This payment supports up to ${MAX_COMBINED_ALLOCATIONS} beneficiary/head/year allocations. Remove some selections before adding more.`);
      return;
    }
    setFormBannerError('');
    setHeadRows((prev) => [...prev, createHeadRow({
      taxpayerTin: activeTaxpayer.tin, taxpayerName: activeTaxpayer.name, head, assessmentYear: nextAy,
      amountInput: suggestAmountFor(activeTaxpayer.tin, head, nextAy),
    })]);
  };

  const handleRemoveRow = (rowId: string) => {
    setFormBannerError('');
    clearRowErr(rowId);
    setHeadRows((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const handleUpdateRowAy = (rowId: string, ay: string) => {
    const target = headRows.find((r) => r.rowId === rowId);
    if (!target) return;
    if (headRows.some((r) => r.rowId !== rowId && r.taxpayerTin === target.taxpayerTin && r.headId === target.headId && r.assessmentYear === ay)) {
      setFormBannerError(isBn ? 'একই করদাতা, খাত ও কর বর্ষ ইতিমধ্যে যুক্ত আছে।' : 'This taxpayer, tax head, and Assessment Year is already added.');
      return;
    }
    setFormBannerError('');
    clearRowErr(rowId, 'ayError');
    setHeadRows((prev) =>
      prev.map((r) => (r.rowId !== rowId ? r : {
        ...r, assessmentYear: ay, ayConfirmed: ay === CURRENT_ASSESSMENT_YEAR, requiresAyConfirmation: false,
        amountInput: resolveUpdatedAyAmount({
          isAuthenticated, userTin, taxpayerTin: r.taxpayerTin, headId: r.headId, category: r.category,
          assessmentYear: ay, currentAmount: r.amountInput, preserveAmount: preserveSourceAmounts || r.preserveAmount,
        }),
      }))
    );
  };

  const handleToggleRowAyConfirmed = (rowId: string, checked: boolean) => {
    clearRowErr(rowId, 'ayError');
    setFormBannerError('');
    setHeadRows((prev) =>
      prev.map((r) => (r.rowId === rowId ? { ...r, ayConfirmed: checked, requiresAyConfirmation: checked ? false : r.requiresAyConfirmation } : r))
    );
  };

  const handleUpdateRowAmount = (rowId: string, amountInput: string) => {
    clearRowErr(rowId, 'amountError');
    setFormBannerError('');
    setHeadRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, amountInput } : r)));
  };

  const handleBatchHeads = (candidateHeads: readonly TaxHeadItem[]) => {
    if (!isRestrictedOperationAllowed('payment_submit') || !activeTaxpayer) return;
    const res = applyBatchHeadSelection({
      headRows, taxpayer: activeTaxpayer, candidateHeads, isBn,
      resolveInitialAmount: (head) => suggestAmountFor(activeTaxpayer.tin, head, CURRENT_ASSESSMENT_YEAR),
    });
    if (res.addedCount > 0) {
      setHeadRows(res.nextRows);
      const cats = Array.from(new Set(res.nextRows.filter((r) => r.taxpayerTin === activeTaxpayer.tin).map((r) => r.category)));
      setExpandedGroups((prev) => Array.from(new Set([...prev, ...cats])));
    }
    setFormBannerError(res.bannerMessage);
  };

  const handleSelectAllHeads = () => handleBatchHeads(getAllEligibleTaxHeads());
  const handleSelectAllMatchingHeads = (query: string) => {
    handleBatchHeads(filterTaxHeadGroups(query).flatMap((g) => g.heads));
  };
  const handleClearTaxpayerHeads = () => {
    if (!activeTaxpayer) return;
    const { nextRows, removedIds } = clearTaxpayerHeadSelections(headRows, activeTaxpayer.tin);
    setHeadRows(nextRows);
    setRowErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !removedIds.has(id))));
    setExpandedGroups(Array.from(new Set<TaxHeadCategory>(['tax_with_return', ...nextRows.map((r) => r.category)])));
    setFormBannerError('');
  };

  return {
    focusHeadRequest,
    triggerFocusHead: (headId: string) => { focusSeqRef.current += 1; setFocusHeadRequest({ headId, requestId: focusSeqRef.current }); },
    clearFocusHeadRequest: () => setFocusHeadRequest(null),
    handleToggleGroup, handleToggleHead, handleActivateFrequentHead, handleAddAyForHead,
    handleRemoveRow, handleUpdateRowAy, handleToggleRowAyConfirmed, handleUpdateRowAmount,
    handleSelectAllHeads, handleSelectAllMatchingHeads, handleClearTaxpayerHeads,
  };
}
