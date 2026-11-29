import { TAX_HEADS } from '../../shared/mockData';
import type { TaxHeadCategory, TaxHeadItem } from '../../types/tax';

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
  {
    id: 'tax_with_return',
    code: '01',
    titleEn: 'Tax with Return',
    titleBn: 'রিটার্নসহ কর',
    descriptionEn: 'Annual income tax return submission (single Assessment Year per taxpayer).',
    descriptionBn: 'বার্ষিক আয়কর রিটার্ন দাখিলের কর (প্রতি করদাতার জন্য একটি কর বর্ষ)।',
    allowsCombinedWithSameTaxpayerReturn: false,
  },
  {
    id: 'advance_tax',
    code: '02',
    titleEn: 'Advance Tax',
    titleBn: 'অগ্রিম কর',
    descriptionEn: 'Quarterly installment or statutory advance income tax payments.',
    descriptionBn: 'ত্রৈমাসিক কিস্তিভিত্তিক বা বিধিবদ্ধ অগ্রিম আয়কর পরিশোধ।',
    allowsCombinedWithSameTaxpayerReturn: true,
  },
  {
    id: 'assessed_demand',
    code: '03',
    titleEn: 'Tax against Demand',
    titleBn: 'দাবি অনুযায়ী কর',
    descriptionEn: 'Payments settled against an assessed NBR demand notice.',
    descriptionBn: 'নির্ধারিত এনবিআর দাবি নোটিশের বিপরীতে কর পরিশোধ।',
    allowsCombinedWithSameTaxpayerReturn: true,
  },
  {
    id: 'penalty',
    code: '04',
    titleEn: 'Penalty',
    titleBn: 'জরিমানা',
    descriptionEn: 'Statutory delay interest, penalty, or surcharge obligations.',
    descriptionBn: 'বিলম্ব সুদ, জরিমানা বা অতিরিক্ত সারচার্জ পরিশোধ।',
    allowsCombinedWithSameTaxpayerReturn: true,
  },
  {
    id: 'source_tax',
    code: '05',
    titleEn: 'Source Tax',
    titleBn: 'উৎসে কর',
    descriptionEn: 'Withholding and Tax Deducted at Source (TDS) deposits.',
    descriptionBn: 'উৎসে কর কর্তন (টিডিএস) ও সংগৃহীত কর জমা।',
    allowsCombinedWithSameTaxpayerReturn: true,
  },
  {
    id: 'appellate_tribunal',
    code: '06',
    titleEn: 'Appellate Tribunal',
    titleBn: 'আপিল ট্রাইব্যুনাল',
    descriptionEn: 'Taxes Appellate Tribunal & Appeals filing fees and disputed deposits.',
    descriptionBn: 'ট্যাক্সেস আপিলাত ট্রাইব্যুনাল ও আপিল ফি এবং জমা।',
    allowsCombinedWithSameTaxpayerReturn: true,
  },
  {
    id: 'other_tax',
    code: '07',
    titleEn: 'Others',
    titleBn: 'অন্যান্য কর',
    descriptionEn: 'Capital gains, property transfer, surcharges, and residual NBR heads.',
    descriptionBn: 'মূলধনী মুনাফা, সম্পত্তি হস্তান্তর, সারচার্জ ও অন্যান্য এনবিআর কর খাত।',
    allowsCombinedWithSameTaxpayerReturn: true,
  },
];

export const ALL_TAX_CATEGORY_SET = new Set<TaxHeadCategory>(ALL_TAX_CATEGORIES.map((c) => c.id));

export function getAllTaxCategorySpec(category: TaxHeadCategory): AllTaxCategorySpec {
  return ALL_TAX_CATEGORIES.find((c) => c.id === category) ?? ALL_TAX_CATEGORIES[0];
}

export function getAllEligibleTaxHeads(): TaxHeadItem[] {
  return TAX_HEADS.filter((h) => ALL_TAX_CATEGORY_SET.has(h.category));
}

export function getHeadsForCategory(category: TaxHeadCategory, includeAllOther = false): TaxHeadItem[] {
  if (includeAllOther) return getAllEligibleTaxHeads();
  const exact = TAX_HEADS.filter((h) => h.category === category);
  return exact.length > 0 ? exact : getAllEligibleTaxHeads();
}

export function findEligibleAllTaxHead(headId: string): TaxHeadItem | undefined {
  return TAX_HEADS.find((h) => h.id === headId && ALL_TAX_CATEGORY_SET.has(h.category));
}

export interface GroupedTaxHeadList {
  group: AllTaxCategorySpec;
  heads: TaxHeadItem[];
}

export function filterTaxHeadGroups(query: string): GroupedTaxHeadList[] {
  const q = query.trim().toLowerCase();
  const grouped = ALL_TAX_CATEGORIES.map((group) => {
    const groupHeads = getHeadsForCategory(group.id).filter((h) => {
      if (!q) return true;
      return (
        h.code.toLowerCase().includes(q) ||
        h.nameEn.toLowerCase().includes(q) ||
        h.nameBn.toLowerCase().includes(q) ||
        (h.descriptionEn?.toLowerCase().includes(q) ?? false) ||
        group.titleEn.toLowerCase().includes(q) ||
        group.titleBn.toLowerCase().includes(q)
      );
    });
    return { group, heads: groupHeads };
  });
  return q ? grouped.filter((entry) => entry.heads.length > 0) : grouped;
}
