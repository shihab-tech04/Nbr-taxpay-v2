import type { Beneficiary, PaymentTransaction, UserProfile } from '../../types/tax';
import { formatBeneficiaryDisplayTag } from '../../shared/beneficiaryUtils';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { DEFAULT_DASHBOARD_AY, normalizeAssessmentYear } from './dashboardMetricsLogic';
import { classifyBentoServiceKey, type BentoServiceKey } from './dashboardBentoProjection';

export type DashboardServiceKey = BentoServiceKey;

export interface DashboardServiceBreakdownItem {
  key: DashboardServiceKey;
  labelEn: string;
  labelBn: string;
  amount: number;
  count: number;
  sharePercent: number;
}

export interface DashboardTopBeneficiary {
  tin: string;
  displayName: string;
  maskedTin: string;
  relationshipLabel: string;
  totalAmount: number;
  paymentCount: number;
  relativePercent: number;
}

export interface DashboardJourneyItem {
  id: string;
  transaction: PaymentTransaction;
  createdAt: string;
  amount: number;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
}

export interface DashboardOverviewProjections {
  serviceBreakdown: DashboardServiceBreakdownItem[];
  largestServiceShare: number;
  topBeneficiaries: DashboardTopBeneficiary[];
  journeyItems: DashboardJourneyItem[];
  latestPayment: { amount: number; createdAt: string } | null;
}

const SERVICE_META: Record<DashboardServiceKey, { en: string; bn: string }> = {
  income_tax: { en: 'Income Tax', bn: 'আয়কর' },
  source_tax: { en: 'Source Tax (TDS)', bn: 'উৎসে কর (টিডিএস)' },
  travel_tax: { en: 'Travel Tax', bn: 'ভ্রমণ কর' },
  gift_tax: { en: 'Gift Tax', bn: 'দানকর' },
  other: { en: 'Other Tax', bn: 'অন্যান্য কর' },
};

/**
 * Determines returning vs first-login greeting strictly from account lifecycle
 * metadata (prior login timestamp), never from whether transactions exist.
 */
export function isReturningAccountLifecycle(user: Partial<Pick<UserProfile, 'lastLoginAt'>>): boolean {
  const raw = (user.lastLoginAt ?? '').trim();
  return Boolean(raw && raw !== '—' && raw !== '-');
}

export function formatTaxpayerGreeting(
  language: 'en' | 'bn',
  hour: number,
  name: string | null | undefined,
  returning = true
): { salutation: string; welcome: string } {
  const safeHour = Number.isFinite(hour) ? Math.max(0, Math.min(23, Math.floor(hour))) : 12;
  const salutation = language === 'bn'
    ? safeHour < 12 ? 'সুপ্রভাত' : safeHour < 17 ? 'শুভ অপরাহ্ণ' : 'শুভ সন্ধ্যা'
    : safeHour < 12 ? 'Good morning' : safeHour < 17 ? 'Good afternoon' : 'Good evening';
  const trimmed = (name ?? '').trim();
  const opening = language === 'bn' ? (returning ? 'আবারও স্বাগতম' : 'স্বাগতম') : (returning ? 'Welcome back' : 'Welcome');
  return { salutation, welcome: trimmed ? `${opening}${language === 'bn' ? ' ' : ', '}${trimmed}` : opening };
}

export function computeDashboardOverviewProjections(params: {
  activeScope: string;
  userTin: string;
  selfAlias?: string | null;
  transactions: readonly PaymentTransaction[];
  beneficiaries: readonly Beneficiary[];
  selectedYear: string;
  language?: 'en' | 'bn';
  t?: (key: string) => string;
}): DashboardOverviewProjections {
  const { activeScope, userTin, selfAlias, transactions, beneficiaries, selectedYear, language = 'en', t } = params;
  const cleanUserTin = userTin.trim();
  const cleanSelfAlias = (selfAlias ?? '').trim();
  const targetAy = normalizeAssessmentYear(selectedYear) || DEFAULT_DASHBOARD_AY;
  const beneficiariesByTin = new Map<string, Beneficiary[]>();
  for (const ben of beneficiaries) {
    const clean = ben.tin.trim();
    if (!clean) continue;
    const list = beneficiariesByTin.get(clean) ?? [];
    list.push(ben);
    beneficiariesByTin.set(clean, list);
  }

  const serviceTotals = new Map<DashboardServiceKey, { minor: number; txIds: Set<string> }>();
  const recipientTotals = new Map<string, { minor: number; txIds: Set<string>; fallbackName: string }>();
  const journeyItems: DashboardJourneyItem[] = [];
  let grandTotalMinor = 0;

  const scopedCompleted = transactions
    .filter((tx) => (!tx.ownerScope || tx.ownerScope === activeScope) && tx.status === 'Completed')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  for (const tx of scopedCompleted) {
    let txAyMinor = 0;
    const matchedItems = [];
    for (const item of tx.items) {
      if (normalizeAssessmentYear(item.assessmentYear) !== targetAy) continue;
      if (!Number.isFinite(item.amount)) continue;
      const minor = Math.round(item.amount * 100);
      const svcKey = classifyBentoServiceKey(item.category || tx.category);
      const isZeroTravel = svcKey === 'travel_tax' && minor === 0;
      if (minor <= 0 && !isZeroTravel) continue;

      matchedItems.push(item);
      txAyMinor += minor;
      grandTotalMinor += minor;

      const svcAcc = serviceTotals.get(svcKey) ?? { minor: 0, txIds: new Set<string>() };
      svcAcc.minor += minor;
      svcAcc.txIds.add(tx.id);
      serviceTotals.set(svcKey, svcAcc);

      const recTin = (item.taxpayerTin || tx.beneficiaryTin || tx.taxpayerTin || '')
        .replace(/^SAVED_TIN:/i, '')
        .trim();
      const isSelf = Boolean((cleanUserTin && recTin === cleanUserTin) || (cleanSelfAlias && recTin === cleanSelfAlias));
      if (recTin && !isSelf) {
        const cleanCandidate = (raw?: string) => (raw && !/^SAVED_TIN:/i.test(raw.trim()) ? raw.trim() : '');
        const recAcc = recipientTotals.get(recTin) ?? {
          minor: 0,
          txIds: new Set<string>(),
          fallbackName: cleanCandidate(item.taxpayerName) || cleanCandidate(tx.beneficiaryName),
        };
        recAcc.minor += minor;
        recAcc.txIds.add(tx.id);
        if (!recAcc.fallbackName && cleanCandidate(item.taxpayerName)) recAcc.fallbackName = cleanCandidate(item.taxpayerName);
        recipientTotals.set(recTin, recAcc);
      }
    }

    if (matchedItems.length > 0) {
      const primaryItem = matchedItems[0];
      const extraCount = matchedItems.length - 1;
      journeyItems.push({
        id: tx.id,
        transaction: tx,
        createdAt: tx.createdAt,
        amount: txAyMinor / 100,
        titleEn: extraCount > 0 ? `${primaryItem.headNameEn} (+${extraCount} more)` : primaryItem.headNameEn,
        titleBn: extraCount > 0 ? `${primaryItem.headNameBn} (+আরও ${extraCount}টি)` : primaryItem.headNameBn,
        subtitleEn: `${tx.transactionRef} · ${tx.paymentChannel || 'Recorded payment'}`,
        subtitleBn: `${tx.transactionRef} · ${tx.paymentChannel || 'নথিভুক্ত পেমেন্ট'}`,
      });
    }
  }

  const serviceBreakdown: DashboardServiceBreakdownItem[] = (['income_tax', 'source_tax', 'travel_tax', 'gift_tax', 'other'] as const)
    .map((key) => {
      const entry = serviceTotals.get(key);
      const minor = entry?.minor ?? 0;
      const sharePercent = grandTotalMinor > 0 ? Math.round((minor * 10000) / grandTotalMinor) / 100 : 0;
      return { key, labelEn: SERVICE_META[key].en, labelBn: SERVICE_META[key].bn, amount: minor / 100, count: entry?.txIds.size ?? 0, sharePercent };
    })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.amount - a.amount || b.count - a.count);

  const rankedRecipients = [...recipientTotals.entries()].sort((a, b) => b[1].minor - a[1].minor);
  const topMinor = rankedRecipients[0]?.[1].minor ?? 0;
  const topBeneficiaries: DashboardTopBeneficiary[] = rankedRecipients.slice(0, 5).map(([tin, info]) => {
    const matches = beneficiariesByTin.get(tin) ?? [];
    const maskedTin = maskTinForDisplay(tin);
    const displayName = matches.find((m) => m.name?.trim())?.name.trim() || info.fallbackName || maskedTin;
    const tagSet = new Set(matches.map((m) => (t ? formatBeneficiaryDisplayTag(m, t) : m.relationship === 'Others' && m.relationshipNote?.trim() ? m.relationshipNote.trim() : m.relationship)));
    const relationshipLabel = matches.length > 0
      ? (tagSet.size === 1 ? [...tagSet][0] : (language === 'bn' ? 'নিজের / শ্রেণিবিহীন' : 'Own / unassigned'))
      : (language === 'bn' ? 'করদাতা' : 'Taxpayer');
    return { tin, displayName, maskedTin, relationshipLabel, totalAmount: info.minor / 100, paymentCount: info.txIds.size, relativePercent: topMinor > 0 ? Math.round((info.minor * 100) / topMinor) : 0 };
  });

  return {
    serviceBreakdown,
    largestServiceShare: serviceBreakdown[0]?.sharePercent ?? 0,
    topBeneficiaries,
    journeyItems: journeyItems.slice(0, 5),
    latestPayment: journeyItems[0] ? { amount: journeyItems[0].amount, createdAt: journeyItems[0].createdAt } : null,
  };
}
