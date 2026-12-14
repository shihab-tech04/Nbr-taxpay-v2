import { escapeCsvCell } from '../../components/payments/paymentFilterLogic';
import type { PaymentDraft, TaxHeadCategory } from '../../types/tax';

export function getDraftCategoryLabel(category: TaxHeadCategory, isBn: boolean): string {
  if (category === 'travel_tax') return isBn ? 'ভ্রমণ কর' : 'Travel Tax';
  if (category === 'gift_tax') return isBn ? 'দানকর' : 'Gift Tax';
  if (category === 'source_tax') return isBn ? 'উৎসে কর' : 'Source Tax';
  return isBn ? 'আয়কর' : 'Income Tax';
}

export function extractDraftYears(draft: PaymentDraft): string[] {
  const years = new Set<string>();
  for (const item of draft.items) {
    if (item.assessmentYear?.trim()) years.add(item.assessmentYear.trim());
  }
  return [...years].sort((a, b) => b.localeCompare(a));
}

export function estimateDraftTotalAmount(draft: PaymentDraft): number | null {
  if (draft.items.length > 0) {
    return draft.items.reduce((sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0), 0);
  }
  if (draft.travelDraft) {
    return draft.travelDraft.passengers.reduce((sum, p) => sum + (Number.isFinite(p.amount) ? p.amount : 0), 0);
  }
  if (draft.giftDraft) {
    const parsed = Number(draft.giftDraft.giftAmountInput);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

export function collectDraftAssessmentYears(drafts: readonly PaymentDraft[]): string[] {
  const years = new Set<string>();
  for (const draft of drafts) {
    for (const ay of extractDraftYears(draft)) years.add(ay);
  }
  return [...years].sort((a, b) => b.localeCompare(a));
}

export function collectDraftServices(drafts: readonly PaymentDraft[]): TaxHeadCategory[] {
  return [...new Set(drafts.map((d) => d.category))];
}

export interface DraftFilterCriteria {
  search: string;
  yearFilter: string;
  serviceFilter: string;
  isBn: boolean;
}

export function filterDrafts(drafts: readonly PaymentDraft[], criteria: DraftFilterCriteria): PaymentDraft[] {
  const needle = criteria.search.trim().toLowerCase();
  return drafts.filter((draft) => {
    const years = extractDraftYears(draft);
    if (criteria.yearFilter !== 'all' && !years.includes(criteria.yearFilter)) return false;
    if (criteria.serviceFilter !== 'all' && draft.category !== criteria.serviceFilter) return false;
    if (!needle) return true;
    const haystack = [
      draft.id,
      draft.title,
      getDraftCategoryLabel(draft.category, criteria.isBn),
      draft.category,
      draft.remarks ?? '',
      ...years,
      ...draft.items.map((item) => `${item.headCode} ${item.headNameEn} ${item.headNameBn} ${item.taxpayerTin ?? ''} ${item.taxpayerName ?? ''}`),
      draft.travelDraft ? `${draft.travelDraft.travelMode} ${draft.travelDraft.departurePort} ${draft.travelDraft.destination} ${draft.travelDraft.passengers.map((p) => p.passengerName).join(' ')}` : '',
      draft.giftDraft ? `${draft.giftDraft.donor?.name ?? ''} ${draft.giftDraft.donee?.name ?? ''}` : '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function buildDraftsCsv(drafts: readonly PaymentDraft[], isBn: boolean): string {
  const headers = [
    isBn ? 'খসড়া আইডি' : 'Draft ID',
    isBn ? 'শিরোনাম' : 'Draft Title',
    isBn ? 'সেবা' : 'Service',
    isBn ? 'পেমেন্ট খাত' : 'Payment heads',
    isBn ? 'করবর্ষ' : 'Assessment year',
    isBn ? 'সর্বশেষ সংরক্ষণ' : 'Last saved',
    isBn ? 'আনুমানিক পরিমাণ' : 'Estimated amount',
  ];
  const rows = drafts.map((draft) => {
    const amount = estimateDraftTotalAmount(draft);
    const heads = draft.items.map((item) => `[${item.headCode}] ${isBn ? item.headNameBn : item.headNameEn}`).join('; ');
    const years = extractDraftYears(draft).join('; ');
    return [
      draft.id,
      draft.title,
      getDraftCategoryLabel(draft.category, isBn),
      heads || draft.title,
      years,
      draft.updatedAt,
      amount === null ? '' : amount.toFixed(2),
    ].map(escapeCsvCell);
  });
  return [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
}
