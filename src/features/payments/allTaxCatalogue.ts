import type { TaxHeadCategory, TaxHeadItem } from '../../types/tax';
import { isV11HeadReviewBlocked, V11_SOURCE_HEADS, type V11Head } from './v11SourceHeads';

export interface AllTaxCategorySpec {
  id: TaxHeadCategory;
  code: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  allowsCombinedWithSameTaxpayerReturn: boolean;
}

export const ALL_TAX_CATEGORIES: readonly AllTaxCategorySpec[] = [
  { id: 'tax_with_return', code: '01', titleEn: 'Tax with Return', titleBn: 'রিটার্নসহ কর', descriptionEn: 'Annual income tax return submission (single Assessment Year per taxpayer).', descriptionBn: 'বার্ষিক আয়কর রিটার্ন দাখিলের কর (প্রতি করদাতার জন্য একটি কর বর্ষ)।', allowsCombinedWithSameTaxpayerReturn: false },
  { id: 'advance_tax', code: '02', titleEn: 'Advance Tax', titleBn: 'অগ্রিম কর', descriptionEn: 'Quarterly installment or statutory advance income tax payments.', descriptionBn: 'ত্রৈমাসিক কিস্তিভিত্তিক বা বিধিবদ্ধ অগ্রিম আয়কর পরিশোধ।', allowsCombinedWithSameTaxpayerReturn: true },
  { id: 'assessed_demand', code: '03', titleEn: 'Tax against Demand', titleBn: 'দাবি অনুযায়ী কর', descriptionEn: 'Payments settled against an assessed NBR demand notice.', descriptionBn: 'নির্ধারিত এনবিআর দাবি নোটিশের বিপরীতে কর পরিশোধ।', allowsCombinedWithSameTaxpayerReturn: true },
  { id: 'penalty', code: '04', titleEn: 'Penalty', titleBn: 'জরিমানা', descriptionEn: 'Statutory delay interest, penalty, or surcharge obligations.', descriptionBn: 'বিলম্ব সুদ, জরিমানা বা অতিরিক্ত সারচার্জ পরিশোধ।', allowsCombinedWithSameTaxpayerReturn: true },
  { id: 'appellate_tribunal', code: '05', titleEn: 'Appellate Tribunal', titleBn: 'আপিল ট্রাইব্যুনাল', descriptionEn: 'Taxes Appellate Tribunal & Appeals filing fees and disputed deposits.', descriptionBn: 'ট্যাক্সেস আপিলাত ট্রাইব্যুনাল ও আপিল ফি এবং জমা।', allowsCombinedWithSameTaxpayerReturn: true },
  { id: 'other_tax', code: '06', titleEn: 'Others', titleBn: 'অন্যান্য কর', descriptionEn: 'Capital gains, property transfer, surcharges, and residual NBR heads.', descriptionBn: 'মূলধনী মুনাফা, সম্পত্তি হস্তান্তর, সারচার্জ ও অন্যান্য এনবিআর কর খাত।', allowsCombinedWithSameTaxpayerReturn: true },
  { id: 'source_tax', code: '07', titleEn: 'Source Tax', titleBn: 'উৎসে কর', descriptionEn: 'Withholding and Tax Deducted at Source (TDS) deposits.', descriptionBn: 'উৎসে কর কর্তন (টিডিএস) ও সংগৃহীত কর জমা।', allowsCombinedWithSameTaxpayerReturn: true },
];

export const ALL_TAX_CATEGORY_SET = new Set<TaxHeadCategory>(ALL_TAX_CATEGORIES.map((c) => c.id));

const PURPOSE_TO_CATEGORY: Record<string, TaxHeadCategory> = {
  return: 'tax_with_return',
  advance: 'advance_tax',
  demand: 'assessed_demand',
  penalty: 'penalty',
  deduction: 'source_tax',
  tribunal: 'appellate_tribunal',
  other_head: 'other_tax',
};

const LEGACY_HEAD_ALIAS: Record<string, string> = {
  h1: '125',
  h2: '121',
  h3: '145',
  h4: '118',
  h7: '8',
  h8: '147',
  h9: '1',
};

export interface AllTaxCatalogueHead extends TaxHeadItem {
  codeBn: string;
}

function toCatalogueHead(v11: V11Head): AllTaxCatalogueHead {
  const blocked = isV11HeadReviewBlocked(v11);
  const category = PURPOSE_TO_CATEGORY[v11.purpose] ?? 'other_tax';
  return {
    id: String(v11.id),
    code: v11.codeEn,
    codeBn: v11.code,
    nameEn: v11.en,
    nameBn: v11.bn ?? v11.en,
    category,
    isWithholding: v11.journey === 'WITHHOLDING',
    descriptionEn: v11.id === 125 ? 'Section 173 · Income tax paid with return' : undefined,
    descriptionBn: v11.id === 125 ? 'ধারা ১৭৩ · রিটার্নের সাথে পরিশোধিত আয়কর' : undefined,
    blocked,
    blockedReasonEn: v11.id === 5
      ? 'Historical section 19AAAAA was omitted in 2022; not available for new payments.'
      : blocked
        ? 'Unavailable pending verification'
        : undefined,
    blockedReasonBn: v11.id === 5
      ? 'ঐতিহাসিক ধারা ১৯এএএএএ ২০২২ সালে বিলুপ্ত হয়েছে; নতুন পরিশোধের জন্য প্রযোজ্য নয়।'
      : blocked
        ? 'যাচাই না হওয়া পর্যন্ত নির্বাচন করা যাবে না'
        : undefined,
  };
}

export const ALL_TAX_CATALOGUE: readonly AllTaxCatalogueHead[] = Object.freeze(V11_SOURCE_HEADS.map(toCatalogueHead));
const HEAD_BY_ID = new Map<string, AllTaxCatalogueHead>(ALL_TAX_CATALOGUE.map((h) => [h.id, h]));

export const ALL_TAX_ACTIVE_HEAD_COUNT = ALL_TAX_CATALOGUE.filter((h) => !h.blocked).length;

export function getAllTaxCategorySpec(category: TaxHeadCategory): AllTaxCategorySpec {
  return ALL_TAX_CATEGORIES.find((c) => c.id === category) ?? ALL_TAX_CATEGORIES[0];
}

export function getAllTaxCatalogueHeads(): readonly AllTaxCatalogueHead[] {
  return ALL_TAX_CATALOGUE;
}

export function getAllEligibleTaxHeads(): AllTaxCatalogueHead[] {
  return ALL_TAX_CATALOGUE.filter((h) => !h.blocked);
}

export function getHeadsForCategory(category: TaxHeadCategory, includeBlocked = true): AllTaxCatalogueHead[] {
  return ALL_TAX_CATALOGUE.filter((h) => h.category === category && (includeBlocked || !h.blocked));
}

export function findEligibleAllTaxHead(headId: string): AllTaxCatalogueHead | undefined {
  const canonicalId = LEGACY_HEAD_ALIAS[headId] ?? headId;
  const found = HEAD_BY_ID.get(canonicalId);
  return found && !found.blocked ? found : undefined;
}

export interface GroupedTaxHeadList {
  group: AllTaxCategorySpec;
  heads: AllTaxCatalogueHead[];
}

export function filterTaxHeadGroups(query: string): GroupedTaxHeadList[] {
  const q = query.trim().toLowerCase();
  const grouped = ALL_TAX_CATEGORIES.map((group) => {
    const heads = getHeadsForCategory(group.id, true).filter((h) => {
      if (!q) return true;
      return (
        h.id === q ||
        h.code.toLowerCase().includes(q) ||
        h.codeBn.toLowerCase().includes(q) ||
        h.nameEn.toLowerCase().includes(q) ||
        h.nameBn.toLowerCase().includes(q) ||
        group.titleEn.toLowerCase().includes(q) ||
        group.titleBn.toLowerCase().includes(q)
      );
    });
    return { group, heads };
  });
  return q ? grouped.filter((entry) => entry.heads.length > 0) : grouped;
}
