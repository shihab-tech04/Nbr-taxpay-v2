import { INITIAL_HISTORY_FILTERS, type HistoryFilterState } from '../../components/payments/paymentFilterLogic';
import type { Beneficiary, PaymentTransaction } from '../../types/tax';

type DrilldownServiceKey = 'income_tax' | 'source_tax' | 'travel_tax' | 'gift_tax' | 'other';
const ALLOWED_STATUSES = new Set(['Completed', 'Pending', 'Failed']);
const ALLOWED_SERVICES = new Set<DrilldownServiceKey>(['income_tax', 'source_tax', 'travel_tax', 'gift_tax', 'other']);
const FAMILY_REL = new Set(['Father', 'Mother', 'Siblings', 'Son', 'Daughter', 'Spouse']);

function classifyServiceKey(category?: string): DrilldownServiceKey {
  if (category === 'source_tax') return 'source_tax';
  if (category === 'travel_tax') return 'travel_tax';
  if (category === 'gift_tax') return 'gift_tax';
  if (category === 'tax_with_return' || category === 'advance_tax' || category === 'assessed_demand' || category === 'penalty' || category === 'appellate_tribunal') {
    return 'income_tax';
  }
  return 'other';
}

/**
 * Builds initial History filters from explicit dashboard drilldown query params
 * (?ay=...&status=...&recipientTin=...). Direct Activity navigation without query
 * params keeps the default all-year INITIAL_HISTORY_FILTERS.
 */
export function buildInitialHistoryFiltersFromSearch(searchParams: URLSearchParams): HistoryFilterState {
  const ay = searchParams.get('ay')?.trim() ?? '';
  const status = searchParams.get('status')?.trim() ?? '';
  const recipientTin = searchParams.get('recipientTin')?.trim() ?? '';

  return {
    ...INITIAL_HISTORY_FILTERS,
    assessmentYear: /^\d{4}-\d{4}$/.test(ay) ? ay : 'all',
    status: ALLOWED_STATUSES.has(status) ? status : 'all',
    beneficiaryTin: /^\d{12,13}$/.test(recipientTin) ? recipientTin : 'all',
  };
}

export function applyDashboardDrilldownQueryFilter(
  transactions: readonly PaymentTransaction[],
  searchParams: URLSearchParams,
  beneficiaries: readonly Beneficiary[],
  userTin: string,
  selfAlias?: string | null
): PaymentTransaction[] {
  const rawService = searchParams.get('service')?.trim() ?? '';
  const rawTag = searchParams.get('tag')?.trim() ?? '';
  const serviceFilter = ALLOWED_SERVICES.has(rawService as DrilldownServiceKey) ? (rawService as DrilldownServiceKey) : null;
  if (!serviceFilter && !rawTag) return [...transactions];

  const cleanUserTin = userTin.trim();
  const cleanAlias = (selfAlias ?? '').trim();
  const isSelfTin = (val: string) => Boolean((cleanUserTin && val === cleanUserTin) || (cleanAlias && val === cleanAlias));
  const byTin = new Map<string, Beneficiary[]>();
  for (const b of beneficiaries) {
    const clean = b.tin.trim();
    if (!clean) continue;
    const list = byTin.get(clean) ?? [];
    list.push(b);
    byTin.set(clean, list);
  }

  return transactions.filter((tx) => {
    if (serviceFilter) {
      const matchesSvc = tx.items.some((item) => classifyServiceKey(item.category || tx.category) === serviceFilter);
      if (!matchesSvc) return false;
    }
    if (rawTag) {
      return tx.items.some((item) => {
        const recTin = (item.taxpayerTin || tx.beneficiaryTin || tx.taxpayerTin || '').replace(/^SAVED_TIN:/i, '').trim();
        if (rawTag === 'own') return isSelfTin(recTin);
        if (!recTin) return rawTag === 'unassigned';
        if (isSelfTin(recTin)) return false;
        const matches = byTin.get(recTin) ?? [];
        if (matches.length === 0) return rawTag === 'unassigned';
        const groups = new Set(matches.map((m) => (FAMILY_REL.has(m.relationship) ? 'family' : m.relationship === 'Friends' ? 'friends' : m.relationship === 'Clients' ? 'clients' : 'others')));
        const resolved = groups.size === 1 ? [...groups][0] : 'unassigned';
        return resolved === rawTag;
      });
    }
    return true;
  });
}
