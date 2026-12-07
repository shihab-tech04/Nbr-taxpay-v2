import { validateBangladeshPhone, validateTin } from '../design-system/forms';
import type { Beneficiary, PaymentLineItem, PaymentTransaction } from '../types/tax';

export const MAX_BENEFICIARY_LABEL_CHARS = 80;
export const countTrimmedUnicodeChars = (value: string): number => [...value.trim()].length;
export const APPROVED_RELATIONSHIPS: readonly Beneficiary['relationship'][] = [
  'Father', 'Mother', 'Siblings', 'Son', 'Daughter', 'Spouse', 'Friends', 'Clients', 'Others',
] as const;

export const RELATIONSHIP_I18N: Record<Beneficiary['relationship'], string> = {
  Father: 'father', Mother: 'mother', Siblings: 'siblings',
  Son: 'son', Daughter: 'daughter', Spouse: 'spouse',
  Friends: 'friends', Clients: 'clients', Others: 'others',
};

export function formatBeneficiaryDisplayTag(
  b: Pick<Beneficiary, 'relationship' | 'relationshipNote'>,
  t: (key: string) => string
): string {
  if (b.relationship === 'Others' && b.relationshipNote?.trim()) {
    return b.relationshipNote.trim();
  }
  return t(RELATIONSHIP_I18N[b.relationship] ?? 'others');
}

export function resolveBeneficiaryTagKey(
  b: Pick<Beneficiary, 'relationship' | 'relationshipNote'>
): string {
  if (b.relationship === 'Others' && b.relationshipNote?.trim()) {
    return `custom:${b.relationshipNote.trim()}`;
  }
  return `rel:${b.relationship}`;
}

export function formatBeneficiaryDisplayName(
  b: Pick<Beneficiary, 'name' | 'tin' | 'relationship' | 'relationshipNote'>,
  t: (key: string) => string
): string {
  const cleanName = b.name.trim();
  if (cleanName) return cleanName;
  return `${formatBeneficiaryDisplayTag(b, t)} (${b.tin})`;
}

export interface BeneficiaryInputPayload {
  name: string;
  tin: string;
  relationship: Beneficiary['relationship'] | '';
  relationshipNote?: string;
  listId?: string;
  phone?: string;
}

export interface BeneficiaryFormErrors {
  name?: string;
  tin?: string;
  relationship?: string;
  relationshipNote?: string;
  phone?: string;
}

export function validateBeneficiaryInput(
  input: BeneficiaryInputPayload,
  existing: readonly Beneficiary[],
  editingId?: string,
  lang: 'en' | 'bn' = 'en'
): BeneficiaryFormErrors {
  const isBn = lang === 'bn';
  const errors: BeneficiaryFormErrors = {};
  const cleanTin = input.tin.trim();
  const cleanPhone = (input.phone ?? '').trim();
  const cleanNote = (input.relationshipNote ?? '').trim();

  if (!validateTin(cleanTin).valid) {
    errors.tin = isBn
      ? 'অনুগ্রহ করে ১২ ডিজিটের সঠিক টিআইএন লিখুন।'
      : 'Please enter a valid 12-digit numeric TIN.';
  } else if (existing.some((b) => b.id !== editingId && b.tin === cleanTin)) {
    errors.tin = isBn
      ? 'এই ১২ ডিজিটের টিআইএনসহ একজন প্রাপক ইতিমধ্যে সংরক্ষিত আছে।'
      : 'A beneficiary with this 12-digit TIN already exists.';
  }

  if (!input.relationship || !APPROVED_RELATIONSHIPS.includes(input.relationship)) {
    errors.relationship = isBn
      ? 'সম্পর্ক নির্বাচন আবশ্যক।'
      : 'Relationship selection is required.';
  }

  if (input.relationship === 'Others') {
    const noteLength = countTrimmedUnicodeChars(cleanNote);
    if (noteLength < 1 || noteLength > MAX_BENEFICIARY_LABEL_CHARS) {
      errors.relationshipNote = isBn
        ? 'কাস্টম সম্পর্কের বিবরণ ১–৮০ অক্ষরের মধ্যে হতে হবে।'
        : 'Custom relationship label must be between 1 and 80 characters.';
    } else if (APPROVED_RELATIONSHIPS.some((rel) => rel.toLowerCase() === cleanNote.toLowerCase())) {
      errors.relationshipNote = isBn
        ? 'মানক সম্পর্কগুলোর পুনরাবৃত্তি না করে ড্রপডাউন থেকে নির্বাচন করুন।'
        : 'Use the matching dropdown option instead of duplicating a standard label.';
    }
  }

  if (cleanPhone && !validateBangladeshPhone(cleanPhone)) {
    errors.phone = isBn
      ? 'সঠিক বাংলাদেশী মোবাইল নম্বর লিখুন (01XXXXXXXXX)।'
      : 'Enter a valid Bangladesh mobile number (01XXXXXXXXX).';
  }

  return errors;
}

export interface EligibleTxPayeeCandidate {
  tin: string;
  name: string;
  alreadySaved: boolean;
}

export function extractEligibleTxPayees(
  tx: PaymentTransaction,
  payerTin: string,
  beneficiaries: readonly Beneficiary[]
): EligibleTxPayeeCandidate[] {
  const cleanPayerTin = payerTin.trim();
  const savedTins = new Set(beneficiaries.map((b) => b.tin.trim()));
  const byTin = new Map<string, string>();
  const register = (rawTin?: string, rawName?: string) => {
    const clean = (rawTin ?? '').trim();
    if (!/^\d{12,13}$/.test(clean) || clean === cleanPayerTin || byTin.has(clean)) return;
    byTin.set(clean, (rawName ?? '').trim());
  };
  if (tx.category === 'gift_tax' && tx.giftDetails?.doneeTin) register(tx.giftDetails.doneeTin, tx.giftDetails.doneeName);
  for (const item of tx.items) register(item.taxpayerTin, item.taxpayerName);
  if (tx.beneficiaryTin && /^\d{12,13}$/.test(tx.beneficiaryTin.trim())) register(tx.beneficiaryTin, tx.beneficiaryName);
  return [...byTin.entries()].map(([tin, name]) => ({ tin, name, alreadySaved: savedTins.has(tin) }));
}

export interface RecipientAllocationResolution {
  items: PaymentLineItem[];
  allocatedAmount: number;
  isCombinedBatch: boolean;
}

export function resolveRecipientAllocation(
  tx: PaymentTransaction,
  recipientTin: string
): RecipientAllocationResolution | null {
  const cleanTin = recipientTin.trim();
  if (!/^\d{12,13}$/.test(cleanTin) || !tx.items.length || !Number.isFinite(tx.totalAmount)) return null;
  const itemsSum = tx.items.reduce((sum, item) => sum + item.amount, 0);
  if (Math.round(itemsSum * 100) !== Math.round(tx.totalAmount * 100)) return null;

  const matchingItems = tx.items.filter((item) => item.taxpayerTin?.trim() === cleanTin);
  if (matchingItems.length > 0) {
    return {
      items: matchingItems,
      allocatedAmount: matchingItems.reduce((sum, item) => sum + item.amount, 0),
      isCombinedBatch: tx.items.length > matchingItems.length,
    };
  }

  const payerTin = tx.taxpayerTin.trim();
  if (tx.category === 'gift_tax') {
    const isSingleDonee = tx.giftDetails?.doneeTin?.trim() === cleanTin || (!tx.giftDetails && tx.beneficiaryTin?.trim() === cleanTin);
    const onlyItemTin = tx.items[0].taxpayerTin?.trim();
    if (isSingleDonee && payerTin !== cleanTin && tx.items.length === 1 && (!onlyItemTin || onlyItemTin === cleanTin || (payerTin !== '' && onlyItemTin === payerTin))) {
      return { items: [tx.items[0]], allocatedAmount: tx.items[0].amount, isCombinedBatch: false };
    }
    return null;
  }

  if (
    tx.category !== 'travel_tax' && !tx.giftDetails && tx.beneficiaryTin?.trim() === cleanTin &&
    payerTin !== cleanTin && tx.items.every((item) => { const tTin = item.taxpayerTin?.trim(); return !tTin || tTin === cleanTin; })
  ) {
    return { items: [...tx.items], allocatedAmount: tx.items.reduce((sum, item) => sum + item.amount, 0), isCombinedBatch: false };
  }
  return null;
}

export function filterBeneficiariesByCriteria(
  beneficiaries: readonly Beneficiary[],
  options: { search: string; listId?: string; tagKey?: string; listNameById: ReadonlyMap<string, string>; t: (key: string) => string; formatMaskedTin: (tin: string) => string }
): Beneficiary[] {
  const q = options.search.trim().toLowerCase();
  const listId = options.listId ?? 'all';
  const tagKey = options.tagKey ?? 'all';
  return beneficiaries.filter((b) => {
    if (listId !== 'all' && (b.listId ?? '') !== listId) return false;
    if (tagKey !== 'all' && resolveBeneficiaryTagKey(b) !== tagKey) return false;
    if (!q) return true;
    const listLabel = (b.listId ? options.listNameById.get(b.listId) ?? '' : '').toLowerCase();
    const localizedTag = formatBeneficiaryDisplayTag(b, options.t).toLowerCase();
    return b.name.toLowerCase().includes(q) || b.tin.includes(q) || options.formatMaskedTin(b.tin).toLowerCase().includes(q) || localizedTag.includes(q) || b.relationship.toLowerCase().includes(q) || (b.relationshipNote?.toLowerCase().includes(q) ?? false) || listLabel.includes(q);
  });
}
