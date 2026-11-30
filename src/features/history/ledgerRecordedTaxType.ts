import type { Language } from '../../types/tax';

// V1 bf8415f2: these are application service types, not tax-head names,
// legal applicability, official posting or settlement evidence.
const TAX_TYPES = {
  income: { en: 'Income Tax', bn: 'আয়কর' },
  travel: { en: 'Travel Tax', bn: 'ভ্রমণ কর' },
  gift: { en: 'Gift Tax', bn: 'দানকর' },
} as const;
type TaxType = keyof typeof TAX_TYPES;

// Explicit V2 persisted aliases of the V1 recorded category codes.
const INCOME_CATEGORIES = new Set([
  'TAX_WITH_RETURN', 'ADVANCE_TAX', 'ASSESSED_DEMAND', 'PENALTY',
  'SOURCE_TAX_DEPOSIT', 'APPELLATE_TRIBUNAL',
  'tax_with_return', 'advance_tax', 'assessed_demand', 'penalty',
  'source_tax', 'appellate_tribunal',
]);

export function taxTypeFromRecordedCategory(
  category: unknown,
  language: Language
): string | undefined {
  if (typeof category !== 'string') return undefined;
  const trimmed = category.trim();
  const type: TaxType | undefined =
    trimmed === 'GIFT_TAX' || trimmed === 'gift_tax' ? 'gift'
      : trimmed === 'TRAVEL_TAX' || trimmed === 'travel_tax' ? 'travel'
        : INCOME_CATEGORIES.has(trimmed) ? 'income' : undefined;
  return type ? TAX_TYPES[type][language] : undefined;
}

export function taxTypeFromExplicitServiceLabel(
  label: unknown,
  language: Language
): string | undefined {
  if (typeof label !== 'string') return undefined;
  const normalized = label.trim().normalize('NFC').toLocaleLowerCase('en');
  const type = (Object.keys(TAX_TYPES) as TaxType[]).find((key) =>
    Object.values(TAX_TYPES[key]).some((value) =>
      value.normalize('NFC').toLocaleLowerCase('en') === normalized
    )
  );
  return type ? TAX_TYPES[type][language] : undefined;
}

export function resolveTransactionRecordedTaxType(
  items: readonly { category?: string }[],
  parentCategory: string | undefined,
  language: Language
): string | undefined {
  // Preserve a dedicated recorded parent type for legacy transactions with no
  // allocation-level categories. Never apply it to mixed or unknown allocations.
  if (items.every((item) => !item.category)) {
    return taxTypeFromRecordedCategory(parentCategory, language);
  }
  const types = items.map((item) => taxTypeFromRecordedCategory(item.category, language));
  const first = types[0];
  return first && types.every((type) => type === first) ? first : undefined;
}
