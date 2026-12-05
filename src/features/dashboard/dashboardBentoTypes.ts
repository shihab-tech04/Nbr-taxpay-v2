export type BentoServiceKey = 'income_tax' | 'source_tax' | 'travel_tax' | 'gift_tax' | 'other';
export type BentoRelationshipTag = 'own' | 'family' | 'friends' | 'clients' | 'others' | 'unassigned';

export interface BentoServiceTotal {
  key: BentoServiceKey;
  labelEn: string;
  labelBn: string;
  amountMinor: number;
  amount: number;
  paymentCount: number;
  sharePercent: number;
}

export interface BentoTagTotal {
  tag: BentoRelationshipTag;
  labelEn: string;
  labelBn: string;
  amountMinor: number;
  amount: number;
  paymentCount: number;
  allocationCount: number;
  sharePercent: number;
}

export interface BentoBeneficiaryTotal {
  tin: string;
  maskedTin: string;
  displayName: string;
  savedBeneficiaryId: string | null;
  tag: BentoRelationshipTag;
  relationshipLabel: string;
  amountMinor: number;
  amount: number;
  paymentCount: number;
  relativePercent: number;
}

export interface BentoUnclassifiedSummary {
  recipientKnownMinor: number;
  recipientMissingMinor: number;
  untaggedRecipientCount: number;
  missingRecipientPaymentCount: number;
}

export interface BentoAnalyticsProjection {
  totalMinor: number;
  totalAmount: number;
  paymentCount: number;
  selfMinor: number;
  forOthersMinor: number;
  unknownRecipientMinor: number;
  byService: BentoServiceTotal[];
  byTag: BentoTagTotal[];
  byBeneficiary: BentoBeneficiaryTotal[];
  unclassified: BentoUnclassifiedSummary;
  omittedRecords: number;
}

export const BENTO_SERVICE_LABELS: Record<BentoServiceKey, { en: string; bn: string; color: string }> = {
  income_tax: { en: 'Income Tax', bn: 'আয়কর', color: '#76a9de' },
  source_tax: { en: 'Source Tax (TDS)', bn: 'উৎসে কর (টিডিএস)', color: '#4ed1c1' },
  travel_tax: { en: 'Travel Tax', bn: 'ভ্রমণ কর', color: '#a5d7f4' },
  gift_tax: { en: 'Gift Tax', bn: 'দানকর', color: '#c4b5fd' },
  other: { en: 'Other Tax', bn: 'অন্যান্য কর', color: '#cbd5e1' },
};

export const BENTO_TAG_LABELS: Record<BentoRelationshipTag, { en: string; bn: string }> = {
  own: { en: 'For myself', bn: 'নিজের জন্য' },
  family: { en: 'Family', bn: 'পরিবার' },
  friends: { en: 'Friends', bn: 'বন্ধু' },
  clients: { en: 'Clients', bn: 'ক্লায়েন্ট' },
  others: { en: 'Others', bn: 'অন্যান্য' },
  unassigned: { en: 'Unclassified', bn: 'অশ্রেণিবদ্ধ' },
};
