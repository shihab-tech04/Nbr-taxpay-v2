import type { Beneficiary, PaymentTransaction, UserProfile } from '../../types/tax';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { DEFAULT_DASHBOARD_AY, normalizeAssessmentYear } from './dashboardMetricsLogic';

type RelationshipSpendingGroupKey = 'family' | 'friends' | 'clients' | 'others' | 'unclassified';

export interface DashboardRelationshipSpendingItem {
  key: RelationshipSpendingGroupKey;
  labelEn: string;
  labelBn: string;
  amount: number;
  allocationCount: number;
  sharePercent: number;
}

const FAMILY_RELATIONSHIPS = new Set(['Father', 'Mother', 'Siblings', 'Son', 'Daughter', 'Spouse']);

const GROUP_LABELS: Record<RelationshipSpendingGroupKey, { en: string; bn: string }> = {
  family: { en: 'Family', bn: 'পরিবার' },
  friends: { en: 'Friends', bn: 'বন্ধু' },
  clients: { en: 'Clients', bn: 'ক্লায়েন্ট' },
  others: { en: 'Others', bn: 'অন্যান্য' },
  unclassified: { en: 'Unclassified', bn: 'অশ্রেণিবদ্ধ' },
};

function classifyRelationshipGroup(matches: readonly Beneficiary[]): RelationshipSpendingGroupKey {
  if (matches.length === 0) return 'unclassified';
  const groups = new Set<RelationshipSpendingGroupKey>();
  for (const ben of matches) {
    if (FAMILY_RELATIONSHIPS.has(ben.relationship)) groups.add('family');
    else if (ben.relationship === 'Friends') groups.add('friends');
    else if (ben.relationship === 'Clients') groups.add('clients');
    else groups.add('others');
  }
  return groups.size === 1 ? [...groups][0] : 'unclassified';
}

/**
 * Computes payer-owned spending sums grouped by recipient relationship tags
 * strictly from individual allocation lines (zero parent double-counting).
 */
export function computeRelationshipSpendingBreakdown(params: {
  activeScope: string;
  userTin: string;
  transactions: readonly PaymentTransaction[];
  beneficiaries: readonly Beneficiary[];
  selectedYear: string;
}): DashboardRelationshipSpendingItem[] {
  const { activeScope, userTin, transactions, beneficiaries, selectedYear } = params;
  const cleanUserTin = userTin.trim();
  const targetAy = normalizeAssessmentYear(selectedYear) || DEFAULT_DASHBOARD_AY;

  const byTin = new Map<string, Beneficiary[]>();
  for (const ben of beneficiaries) {
    const clean = ben.tin.trim();
    if (!clean) continue;
    const list = byTin.get(clean) ?? [];
    list.push(ben);
    byTin.set(clean, list);
  }

  const acc = new Map<RelationshipSpendingGroupKey, { minor: number; count: number }>();
  let totalOthersMinor = 0;

  for (const tx of transactions) {
    if (tx.ownerScope && tx.ownerScope !== activeScope) continue;
    if (tx.status !== 'Completed') continue;
    for (const item of tx.items) {
      if (normalizeAssessmentYear(item.assessmentYear) !== targetAy) continue;
      if (!Number.isFinite(item.amount) || item.amount <= 0) continue;
      const recTin = (item.taxpayerTin || tx.beneficiaryTin || tx.taxpayerTin || '')
        .replace(/^SAVED_TIN:/i, '')
        .trim();
      if (!recTin || recTin === cleanUserTin) continue;

      const minor = Math.round(item.amount * 100);
      totalOthersMinor += minor;
      const group = classifyRelationshipGroup(byTin.get(recTin) ?? []);
      const prev = acc.get(group) ?? { minor: 0, count: 0 };
      acc.set(group, { minor: prev.minor + minor, count: prev.count + 1 });
    }
  }

  if (totalOthersMinor <= 0) return [];

  return (['family', 'clients', 'friends', 'others', 'unclassified'] as const)
    .map((key) => {
      const row = acc.get(key);
      if (!row || row.minor <= 0) return null;
      return {
        key,
        labelEn: GROUP_LABELS[key].en,
        labelBn: GROUP_LABELS[key].bn,
        amount: row.minor / 100,
        allocationCount: row.count,
        sharePercent: Math.round((row.minor * 1000) / totalOthersMinor) / 10,
      };
    })
    .filter((entry): entry is DashboardRelationshipSpendingItem => entry !== null)
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Formats taxpayer metadata chips for the dashboard greeting while omitting
 * blank or placeholder ("—") optional profile fields.
 */
export function buildDashboardAccountMetadata(
  user: UserProfile,
  isBn: boolean,
  isConnectedMode = false
): { maskedTin: string | null; extraParts: string[] } {
  const cleanTin = user.tin.trim();
  const maskedTin = cleanTin ? maskTinForDisplay(cleanTin) : null;
  const cleanOptional = (val?: string) => {
    const trimmed = (val ?? '').trim();
    return trimmed && trimmed !== '—' && trimmed !== '-' ? trimmed : null;
  };
  const extraParts: string[] = [];
  const circle = cleanOptional(user.circle);
  const zone = cleanOptional(user.zone);
  if (circle) extraParts.push(circle);
  if (zone) extraParts.push(zone);
  extraParts.push(
    isConnectedMode
      ? isBn ? 'সংযুক্ত অ্যাকাউন্ট' : 'Connected account'
      : isBn ? 'নমুনা করদাতা' : 'Sample taxpayer'
  );
  return { maskedTin, extraParts };
}
