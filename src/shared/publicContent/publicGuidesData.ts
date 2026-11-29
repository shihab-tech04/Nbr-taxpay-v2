import { ACCOUNT_USER_GUIDES } from './publicGuidesAccounts';
import { PAYMENT_USER_GUIDES } from './publicGuidesPayments';
import { RECORD_USER_GUIDES } from './publicGuidesRecords';
import { RESOLUTION_USER_GUIDES } from './publicGuidesResolution';
import type { GuideCategoryId, LocalizedText, UserGuideId, UserGuideRecord } from './publicContentTypes';

export const USER_GUIDES: readonly UserGuideRecord[] = [
  ...PAYMENT_USER_GUIDES,
  ...ACCOUNT_USER_GUIDES,
  ...RECORD_USER_GUIDES,
  ...RESOLUTION_USER_GUIDES,
];

export const GUIDE_CATEGORY_LABELS: ReadonlyArray<{ id: GuideCategoryId; label: LocalizedText }> = [
  { id: 'all', label: { en: 'All Guides (11)', bn: 'সকল নির্দেশিকা (১১)' } },
  { id: 'payments', label: { en: 'Tax Payments', bn: 'কর পরিশোধ' } },
  { id: 'accounts', label: { en: 'Accounts & Planning', bn: 'অ্যাকাউন্ট ও পরিকল্পনা' } },
  { id: 'records', label: { en: 'Receipts & Certificates', bn: 'রসিদ ও সনদ' } },
  { id: 'support', label: { en: 'Corrections & Reports', bn: 'সংশোধন ও রিপোর্ট' } },
];

export function filterUserGuides(query: string, category: GuideCategoryId): UserGuideRecord[] {
  const normalized = query.trim().toLocaleLowerCase();
  return USER_GUIDES.filter((guide) => {
    if (category !== 'all' && guide.category !== category) return false;
    if (!normalized) return true;
    const haystack = [
      guide.title.en,
      guide.title.bn,
      guide.summary.en,
      guide.summary.bn,
      ...guide.keywords,
    ]
      .join(' ')
      .toLocaleLowerCase();
    return haystack.includes(normalized);
  });
}

export function isInvalidGuideParam(guideParam: string | null): boolean {
  return Boolean(guideParam && !USER_GUIDES.some((g) => g.id === guideParam));
}

export function resolveInitialGuideId(guideParam: string | null, categoryParam: string | null): UserGuideId {
  if (guideParam && USER_GUIDES.some((g) => g.id === guideParam)) {
    return guideParam as UserGuideId;
  }
  if (categoryParam === 'records' || categoryParam === 'status') return 'receipts';
  if (categoryParam === 'security') return 'guest-signed-in';
  if (categoryParam === 'travel' || categoryParam === 'travel-gift') return 'travel-tax';
  if (categoryParam === 'gift') return 'gift-tax';
  if (categoryParam === 'payments' || categoryParam === 'withholding') return 'all-tax-payments';
  return 'all-tax-payments';
}
