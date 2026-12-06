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

import { getThemeColors } from '../../design-system/theme';

const SERVICE_CHART_COLORS = getThemeColors('light').chart.services;

export const BENTO_SERVICE_LABELS: Record<BentoServiceKey, { en: string; bn: string; color: string }> = {
  income_tax: { en: 'Income Tax', bn: 'আয়কর', color: SERVICE_CHART_COLORS.income_tax },
  source_tax: { en: 'Source Tax (TDS)', bn: 'উৎসে কর (টিডিএস)', color: SERVICE_CHART_COLORS.source_tax },
  travel_tax: { en: 'Travel Tax', bn: 'ভ্রমণ কর', color: SERVICE_CHART_COLORS.travel_tax },
  gift_tax: { en: 'Gift Tax', bn: 'দানকর', color: SERVICE_CHART_COLORS.gift_tax },
  other: { en: 'Other Tax', bn: 'অন্যান্য কর', color: SERVICE_CHART_COLORS.other },
};

export const BENTO_TAG_LABELS: Record<BentoRelationshipTag, { en: string; bn: string }> = {
  own: { en: 'For myself', bn: 'নিজের জন্য' },
  family: { en: 'Family', bn: 'পরিবার' },
  friends: { en: 'Friends', bn: 'বন্ধু' },
  clients: { en: 'Clients', bn: 'ক্লায়েন্ট' },
  others: { en: 'Others', bn: 'অন্যান্য' },
  unassigned: { en: 'Unclassified', bn: 'অশ্রেণিবদ্ধ' },
};
