import type { Beneficiary, PaymentTransaction } from '../../types/tax';
import { formatBeneficiaryDisplayTag } from '../../shared/beneficiaryUtils';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { DEFAULT_DASHBOARD_AY, normalizeAssessmentYear } from './dashboardMetricsLogic';
import {
  BENTO_SERVICE_LABELS, BENTO_TAG_LABELS,
  type BentoAnalyticsProjection, type BentoBeneficiaryTotal, type BentoRelationshipTag,
  type BentoServiceKey, type BentoServiceTotal, type BentoTagTotal,
} from './dashboardBentoTypes';

export { BENTO_SERVICE_LABELS, BENTO_TAG_LABELS };
export type { BentoAnalyticsProjection, BentoBeneficiaryTotal, BentoRelationshipTag, BentoServiceKey, BentoServiceTotal, BentoTagTotal };

const FAMILY_RELATIONSHIPS = new Set(['Father', 'Mother', 'Siblings', 'Son', 'Daughter', 'Spouse']);

export function classifyBentoServiceKey(category?: string): BentoServiceKey {
  if (category === 'source_tax') return 'source_tax';
  if (category === 'travel_tax') return 'travel_tax';
  if (category === 'gift_tax') return 'gift_tax';
  if (category === 'tax_with_return' || category === 'advance_tax' || category === 'assessed_demand' || category === 'penalty' || category === 'appellate_tribunal') {
    return 'income_tax';
  }
  return 'other';
}

export function bentoChartPercentage(partMinor: number, totalMinor: number): number {
  if (totalMinor <= 0 || partMinor <= 0) return 0;
  return Math.round((partMinor * 1000) / totalMinor) / 10;
}

export function canReuseDashboardTransaction(tx: PaymentTransaction): boolean {
  if (tx.status !== 'Completed' || !Array.isArray(tx.items) || tx.items.length === 0) return false;
  return tx.items.every((item) => Boolean(item.headCode?.trim()) && Boolean(item.assessmentYear?.trim()) && Number.isFinite(item.amount) && item.amount >= 0);
}

function resolveBeneficiaryTag(matches: readonly Beneficiary[]): BentoRelationshipTag {
  if (matches.length === 0) return 'unassigned';
  const tags = new Set<BentoRelationshipTag>();
  for (const b of matches) {
    if (FAMILY_RELATIONSHIPS.has(b.relationship)) tags.add('family');
    else if (b.relationship === 'Friends') tags.add('friends');
    else if (b.relationship === 'Clients') tags.add('clients');
    else tags.add('others');
  }
  return tags.size === 1 ? [...tags][0] : 'unassigned';
}

export function projectDashboardBentoAnalytics(params: {
  activeScope: string;
  userTin: string;
  selfAlias?: string | null;
  transactions: readonly PaymentTransaction[];
  beneficiaries: readonly Beneficiary[];
  selectedYear: string;
  serviceFilter?: BentoServiceKey | 'all';
  language?: 'en' | 'bn';
  t?: (key: string) => string;
}): BentoAnalyticsProjection {
  const { activeScope, userTin, selfAlias, transactions, beneficiaries, selectedYear, serviceFilter = 'all', language = 'en', t } = params;
  const cleanUserTin = userTin.trim();
  const cleanAlias = (selfAlias ?? '').trim();
  const isSelfId = (rec: string) => Boolean((cleanUserTin && rec === cleanUserTin) || (cleanAlias && rec === cleanAlias));
  const targetAy = normalizeAssessmentYear(selectedYear) || DEFAULT_DASHBOARD_AY;

  const byTin = new Map<string, Beneficiary[]>();
  for (const ben of beneficiaries) {
    const clean = ben.tin.trim();
    if (!clean) continue;
    const list = byTin.get(clean) ?? [];
    list.push(ben);
    byTin.set(clean, list);
  }

  let totalMinor = 0;
  let selfMinor = 0;
  let forOthersMinor = 0;
  let unknownRecipientMinor = 0;
  let recipientKnownMinor = 0;
  let recipientMissingMinor = 0;
  let omittedRecords = 0;

  const parentTxIds = new Set<string>();
  const untaggedTins = new Set<string>();
  const missingRecipientTxIds = new Set<string>();
  const svcMap = new Map<BentoServiceKey, { minor: number; txIds: Set<string> }>();
  const tagMap = new Map<BentoRelationshipTag, { minor: number; txIds: Set<string>; allocs: number }>();
  const recMap = new Map<string, { minor: number; txIds: Set<string>; fallbackName: string }>();

  for (const tx of transactions) {
    if (tx.ownerScope && tx.ownerScope !== activeScope) continue;
    if (tx.status !== 'Completed') continue;
    if (!Array.isArray(tx.items) || tx.items.length === 0) { omittedRecords += 1; continue; }

    for (const item of tx.items) {
      if (normalizeAssessmentYear(item.assessmentYear) !== targetAy) continue;
      if (!Number.isFinite(item.amount)) continue;
      const minor = Math.round(item.amount * 100);
      const svcKey = classifyBentoServiceKey(item.category || tx.category);
      const isZeroTravel = svcKey === 'travel_tax' && minor === 0;
      if (minor <= 0 && !isZeroTravel) continue;
      if (serviceFilter !== 'all' && svcKey !== serviceFilter) continue;

      totalMinor += minor;
      parentTxIds.add(tx.id);
      const svcAcc = svcMap.get(svcKey) ?? { minor: 0, txIds: new Set<string>() };
      svcAcc.minor += minor;
      svcAcc.txIds.add(tx.id);
      svcMap.set(svcKey, svcAcc);

      const recTin = (item.taxpayerTin || tx.beneficiaryTin || tx.taxpayerTin || '').replace(/^SAVED_TIN:/i, '').trim();
      let tag: BentoRelationshipTag = 'unassigned';

      if (!recTin) {
        unknownRecipientMinor += minor;
        recipientMissingMinor += minor;
        missingRecipientTxIds.add(tx.id);
      } else if (isSelfId(recTin)) {
        selfMinor += minor;
        tag = 'own';
      } else {
        forOthersMinor += minor;
        const matches = byTin.get(recTin) ?? [];
        tag = resolveBeneficiaryTag(matches);
        if (tag === 'unassigned') { recipientKnownMinor += minor; untaggedTins.add(recTin); }
        const cleanCand = (raw?: string) => (raw && !/^SAVED_TIN:/i.test(raw.trim()) ? raw.trim() : '');
        const recAcc = recMap.get(recTin) ?? { minor: 0, txIds: new Set<string>(), fallbackName: cleanCand(item.taxpayerName) || cleanCand(tx.beneficiaryName) };
        recAcc.minor += minor;
        recAcc.txIds.add(tx.id);
        if (!recAcc.fallbackName && cleanCand(item.taxpayerName)) recAcc.fallbackName = cleanCand(item.taxpayerName);
        recMap.set(recTin, recAcc);
      }

      const tagAcc = tagMap.get(tag) ?? { minor: 0, txIds: new Set<string>(), allocs: 0 };
      tagAcc.minor += minor;
      tagAcc.txIds.add(tx.id);
      tagAcc.allocs += 1;
      tagMap.set(tag, tagAcc);
    }
  }

  const byService: BentoServiceTotal[] = (['income_tax', 'source_tax', 'travel_tax', 'gift_tax', 'other'] as const)
    .map((key) => {
      const entry = svcMap.get(key);
      const minor = entry?.minor ?? 0;
      return { key, labelEn: BENTO_SERVICE_LABELS[key].en, labelBn: BENTO_SERVICE_LABELS[key].bn, amountMinor: minor, amount: minor / 100, paymentCount: entry?.txIds.size ?? 0, sharePercent: bentoChartPercentage(minor, totalMinor) };
    })
    .filter((row) => row.paymentCount > 0)
    .sort((a, b) => b.amountMinor - a.amountMinor || a.key.localeCompare(b.key));

  const byTag: BentoTagTotal[] = (['family', 'clients', 'friends', 'others', 'own', 'unassigned'] as const)
    .map((tag) => {
      const entry = tagMap.get(tag);
      const minor = entry?.minor ?? 0;
      return { tag, labelEn: BENTO_TAG_LABELS[tag].en, labelBn: BENTO_TAG_LABELS[tag].bn, amountMinor: minor, amount: minor / 100, paymentCount: entry?.txIds.size ?? 0, allocationCount: entry?.allocs ?? 0, sharePercent: bentoChartPercentage(minor, totalMinor) };
    })
    .filter((row) => row.amountMinor > 0)
    .sort((a, b) => b.amountMinor - a.amountMinor || a.tag.localeCompare(b.tag));

  const ranked = [...recMap.entries()].sort((a, b) => b[1].minor - a[1].minor || a[0].localeCompare(b[0]));
  const topMinor = ranked[0]?.[1].minor ?? 0;
  const byBeneficiary: BentoBeneficiaryTotal[] = ranked.map(([tin, info]) => {
    const matches = byTin.get(tin) ?? [];
    const maskedTin = maskTinForDisplay(tin);
    const saved = matches[0] ?? null;
    const displayName = matches.find((m) => m.name?.trim())?.name.trim() || info.fallbackName || (language === 'bn' ? `প্রাপক ${maskedTin}` : `Recipient ${maskedTin}`);
    const tag = resolveBeneficiaryTag(matches);
    const tagSet = new Set(matches.map((m) => (t ? formatBeneficiaryDisplayTag(m, t) : m.relationship === 'Others' && m.relationshipNote?.trim() ? m.relationshipNote.trim() : m.relationship)));
    const relationshipLabel = matches.length > 0
      ? (tagSet.size === 1 ? [...tagSet][0] : (language === 'bn' ? 'নিজের / শ্রেণিবিহীন' : 'Own / unassigned'))
      : (language === 'bn' ? 'করদাতা' : 'Taxpayer');
    return { tin, maskedTin, displayName, savedBeneficiaryId: saved ? saved.id : null, tag, relationshipLabel, amountMinor: info.minor, amount: info.minor / 100, paymentCount: info.txIds.size, relativePercent: topMinor > 0 ? Math.round((info.minor * 100) / topMinor) : 0 };
  });

  return {
    totalMinor, totalAmount: totalMinor / 100, paymentCount: parentTxIds.size, selfMinor, forOthersMinor, unknownRecipientMinor,
    byService, byTag, byBeneficiary,
    unclassified: { recipientKnownMinor, recipientMissingMinor, untaggedRecipientCount: untaggedTins.size, missingRecipientPaymentCount: missingRecipientTxIds.size },
    omittedRecords,
  };
}
