import type { Language } from '../../types/tax';

type CanonicalTaxType =
  | 'TAX_WITH_RETURN'
  | 'ADVANCE_TAX'
  | 'ASSESSED_DEMAND'
  | 'PENALTY'
  | 'SOURCE_TAX_DEPOSIT'
  | 'APPELLATE_TRIBUNAL'
  | 'TRAVEL_TAX'
  | 'GIFT_TAX';

const CANONICAL_TAX_TYPES: Readonly<Record<CanonicalTaxType, { en: string; bn: string }>> = {
  TAX_WITH_RETURN: { en: 'Tax with return', bn: 'রিটার্নের সাথে কর' },
  ADVANCE_TAX: { en: 'Advance tax', bn: 'অগ্রিম কর' },
  ASSESSED_DEMAND: { en: 'Assessed tax', bn: 'নির্ধারিত কর' },
  PENALTY: { en: 'Penalty', bn: 'জরিমানা' },
  SOURCE_TAX_DEPOSIT: { en: 'Source tax / TDS', bn: 'উৎসে কর / টিডিএস' },
  APPELLATE_TRIBUNAL: { en: 'Appellate tribunal', bn: 'আপিল ট্রাইব্যুনাল' },
  TRAVEL_TAX: { en: 'Travel tax', bn: 'ভ্রমণ কর' },
  GIFT_TAX: { en: 'Gift tax', bn: 'দানকর' },
};

const CATEGORY_TO_CANONICAL: Readonly<Record<string, CanonicalTaxType>> = {
  tax_with_return: 'TAX_WITH_RETURN',
  TAX_WITH_RETURN: 'TAX_WITH_RETURN',
  advance_tax: 'ADVANCE_TAX',
  ADVANCE_TAX: 'ADVANCE_TAX',
  assessed_demand: 'ASSESSED_DEMAND',
  ASSESSED_DEMAND: 'ASSESSED_DEMAND',
  penalty: 'PENALTY',
  PENALTY: 'PENALTY',
  source_tax: 'SOURCE_TAX_DEPOSIT',
  SOURCE_TAX_DEPOSIT: 'SOURCE_TAX_DEPOSIT',
  appellate_tribunal: 'APPELLATE_TRIBUNAL',
  APPELLATE_TRIBUNAL: 'APPELLATE_TRIBUNAL',
  travel_tax: 'TRAVEL_TAX',
  TRAVEL_TAX: 'TRAVEL_TAX',
  gift_tax: 'GIFT_TAX',
  GIFT_TAX: 'GIFT_TAX',
};

export function taxTypeFromRecordedCategory(
  category: string | undefined,
  language: Language
): string | undefined {
  if (!category) return undefined;
  const canonical = CATEGORY_TO_CANONICAL[category.trim()];
  if (!canonical) return undefined;
  const entry = CANONICAL_TAX_TYPES[canonical];
  return language === 'bn' ? entry.bn : entry.en;
}

export function taxTypeFromExplicitServiceLabel(
  label: string | undefined,
  language: Language
): string | undefined {
  if (!label) return undefined;
  const normalized = label.trim().toLowerCase();
  if (!normalized || /other tax|combined|অন্যান্য কর|সম্মিলিত/.test(normalized)) return undefined;
  if (/^(tax with return|রিটার্নের সাথে পরিশোধিত কর|রিটার্নের সাথে কর)/.test(normalized)) {
    return taxTypeFromRecordedCategory('TAX_WITH_RETURN', language);
  }
  if (/^(advance tax|অগ্রিম আয়কর|অগ্রিম কর)/.test(normalized)) {
    return taxTypeFromRecordedCategory('ADVANCE_TAX', language);
  }
  if (/^(tax on notice of demand|assessed tax|নোটিশের ভিত্তিতে|নির্ধারিত কর)/.test(normalized)) {
    return taxTypeFromRecordedCategory('ASSESSED_DEMAND', language);
  }
  if (/^(penalty|জরিমানা)/.test(normalized)) {
    return taxTypeFromRecordedCategory('PENALTY', language);
  }
  if (/^(source tax|tds|deduction from|উৎসে কর|টিডিএস)/.test(normalized)) {
    return taxTypeFromRecordedCategory('SOURCE_TAX_DEPOSIT', language);
  }
  if (/^(appellate tribunal|আপিল ট্রাইব্যুনাল|আপীলাত ট্রাইবুন্যালে)/.test(normalized)) {
    return taxTypeFromRecordedCategory('APPELLATE_TRIBUNAL', language);
  }
  if (/^(travel tax|ভ্রমণ কর)/.test(normalized)) {
    return taxTypeFromRecordedCategory('TRAVEL_TAX', language);
  }
  if (/^(gift tax|দানকর)/.test(normalized)) {
    return taxTypeFromRecordedCategory('GIFT_TAX', language);
  }
  return undefined;
}

export function resolveTransactionRecordedTaxType(
  items: readonly { category?: string }[],
  parentCategory: string | undefined,
  language: Language
): string | undefined {
  const itemTypes = items
    .map((item) => taxTypeFromRecordedCategory(item.category, language))
    .filter((v): v is string => Boolean(v));
  const unique = [...new Set(itemTypes)];
  if (unique.length === 1 && items.every((i) => !i.category || taxTypeFromRecordedCategory(i.category, language) === unique[0])) {
    return unique[0];
  }
  if (items.some((i) => i.category && i.category !== parentCategory)) {
    return undefined;
  }
  return taxTypeFromRecordedCategory(parentCategory, language);
}
