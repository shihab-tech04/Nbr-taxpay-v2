export type TinSearchActionState = 'disabled' | 'search' | 'clear';

/**
 * Pure 3-state action button resolver matching V1 TaxpayerTinLookup:
 * - 'disabled': blank/incomplete TIN, or field is locked
 * - 'search': full valid TIN entered, ready to search
 * - 'clear': searched result/status is already shown (Clear replaces Search in same slot)
 */
export function resolveTinSearchActionState(params: {
  canSearch: boolean;
  locked: boolean;
  resultShown: boolean;
}): TinSearchActionState {
  if (params.locked) return 'disabled';
  if (params.resultShown) return 'clear';
  return params.canSearch ? 'search' : 'disabled';
}
