import type { TaxHeadCategory } from '../../types/tax';

export const USER1_TIN = '882349102384';

export type SuggestedAmountGroup =
  | 'Tax with Return'
  | 'Advance Tax'
  | 'Tax against Demand'
  | 'Penalty'
  | 'Appellate Tribunal'
  | 'Others';

export type SuggestedPaymentAmount = Readonly<{
  id: string;
  group: SuggestedAmountGroup;
  assessmentYear: string;
  headId?: number;
  amount: string;
}>;

const CATEGORY_TO_SUGGESTION_GROUP: Partial<Record<TaxHeadCategory, SuggestedAmountGroup>> = {
  tax_with_return: 'Tax with Return',
  advance_tax: 'Advance Tax',
  assessed_demand: 'Tax against Demand',
  penalty: 'Penalty',
  appellate_tribunal: 'Appellate Tribunal',
  other_tax: 'Others',
};

/**
 * Seven stable, fictional payment examples for the User1 prototype.
 * Never infer a legal liability or an NBR demand from scenario history.
 * No other user's account or walk-in guest receives these figures.
 */
export const USER1_PAYMENT_AMOUNT_EXAMPLES: readonly SuggestedPaymentAmount[] = Object.freeze([
  { id: 'U1-AMT-01', group: 'Tax with Return', assessmentYear: '2026-27', amount: '12750' },
  { id: 'U1-AMT-02', group: 'Advance Tax', assessmentYear: '2026-27', headId: 121, amount: '4500' },
  { id: 'U1-AMT-03', group: 'Advance Tax', assessmentYear: '2024-25', headId: 121, amount: '3200' },
  { id: 'U1-AMT-04', group: 'Tax against Demand', assessmentYear: '2025-26', headId: 145, amount: '7800' },
  { id: 'U1-AMT-05', group: 'Penalty', assessmentYear: '2025-26', headId: 133, amount: '850' },
  { id: 'U1-AMT-06', group: 'Appellate Tribunal', assessmentYear: '2026-27', headId: 147, amount: '5600' },
  { id: 'U1-AMT-07', group: 'Others', assessmentYear: '2026-27', headId: 1, amount: '1950' },
]);

export function normalizeSuggestionAssessmentYear(assessmentYear: string): string {
  const m = /^(20\d{2})-(20(\d{2})|\d{2})$/.exec(assessmentYear.trim());
  if (!m) return assessmentYear.trim();
  return `${m[1]}-${m[3] ?? m[2]}`;
}

export function resolveSuggestionUserId(
  isAuthenticated: boolean,
  accountUserTin: string,
  taxpayerTin: string
): 'user1' | null {
  if (!isAuthenticated) return null;
  if (accountUserTin.trim() !== USER1_TIN || taxpayerTin.trim() !== USER1_TIN) return null;
  return 'user1';
}

/** The amount is a user-editable starting value, never a verified payable. */
export function paymentAmountSuggestionFor(
  userId: string | null | undefined,
  groupOrCategory: string | null | undefined,
  assessmentYear: string,
  headId?: number | string
): SuggestedPaymentAmount | null {
  if (userId !== 'user1' || !groupOrCategory) return null;
  const group = CATEGORY_TO_SUGGESTION_GROUP[groupOrCategory as TaxHeadCategory] ?? groupOrCategory;
  const normAy = normalizeSuggestionAssessmentYear(assessmentYear);
  const numericHeadId =
    typeof headId === 'number'
      ? headId
      : typeof headId === 'string' && /^\d+$/.test(headId.trim())
        ? Number(headId.trim())
        : undefined;
  return (
    USER1_PAYMENT_AMOUNT_EXAMPLES.find(
      (item) =>
        item.group === group &&
        item.assessmentYear === normAy &&
        (item.headId === undefined || item.headId === numericHeadId)
    ) ?? null
  );
}

export function resolveInitialSuggestionAmount(params: {
  isAuthenticated: boolean;
  userTin: string;
  taxpayerTin: string;
  category: string;
  assessmentYear: string;
  headId: string;
  preserveSourceAmounts?: boolean;
}): string {
  if (params.preserveSourceAmounts) return '';
  const suggestionUserId = resolveSuggestionUserId(
    params.isAuthenticated,
    params.userTin,
    params.taxpayerTin
  );
  return (
    paymentAmountSuggestionFor(
      suggestionUserId,
      params.category,
      params.assessmentYear,
      params.headId
    )?.amount ?? ''
  );
}

export function resolveUpdatedAyAmount(params: {
  isAuthenticated: boolean;
  userTin: string;
  taxpayerTin: string;
  headId: string;
  category: string;
  assessmentYear: string;
  currentAmount: string;
  preserveAmount?: boolean;
}): string {
  if (params.preserveAmount) return params.currentAmount;
  if (resolveSuggestionUserId(params.isAuthenticated, params.userTin, params.taxpayerTin) !== 'user1') {
    return params.currentAmount;
  }
  return paymentAmountSuggestionFor('user1', params.category, params.assessmentYear, params.headId)?.amount ?? '';
}
