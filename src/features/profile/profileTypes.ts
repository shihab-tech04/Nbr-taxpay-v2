export type ProfileFieldSource = 'certificate' | 'tin_profile' | 'account';

export interface TaxpayerProfile24 {
  // Identity
  taxpayerName: string;
  tin: string;
  // Summary (Embedded account & registration header)
  tinType: string;
  taxesCircle: string;
  registeredOn: string;
  lastLoginAt: string;
  // Personal information
  taxpayerStatus: string;
  tinSubtype: string;
  userType: string;
  localTaxpayer: string;
  // Contact and addresses
  mobileNumber: string;
  emailAddress: string;
  registeredAddress: string;
  currentAddress: string;
  // Jurisdiction
  taxesZone: string;
  taxesRange: string;
  district: string;
  country: string;
  // Certificate details (previousTin first per original layout)
  previousTin: string;
  certificateIssuedOn: string;
  certificateLastUpdatedOn: string;
  issuingOfficer: string;
  taxOfficeAddress: string;
  taxOfficePhone: string;
}

export type ProfileGroupKey =
  | 'identity'
  | 'summary'
  | 'personal'
  | 'contact'
  | 'jurisdiction'
  | 'certificate';

export interface ProfileFieldMeta {
  key: keyof TaxpayerProfile24;
  labelEn: string;
  labelBn: string;
  group: ProfileGroupKey;
  source: ProfileFieldSource;
  maskable?: boolean;
  copyable?: boolean;
}

export const PROFILE_24_FIELD_MANIFEST: readonly ProfileFieldMeta[] = [
  // Group 1: Identity Details
  { key: 'taxpayerName', labelEn: 'Name', labelBn: 'নাম', group: 'identity', source: 'certificate' },
  { key: 'tin', labelEn: 'TIN', labelBn: 'টিআইএন', group: 'identity', source: 'certificate', maskable: true, copyable: true },

  // Group 2: Summary (Embedded in ProfileSummaryCard)
  { key: 'tinType', labelEn: 'TIN type', labelBn: 'টিআইএন ধরন', group: 'summary', source: 'tin_profile' },
  { key: 'taxesCircle', labelEn: 'Taxes circle', labelBn: 'কর সার্কেল', group: 'summary', source: 'certificate' },
  { key: 'registeredOn', labelEn: 'Registered since', labelBn: 'নিবন্ধিত হওয়ার তারিখ', group: 'summary', source: 'tin_profile' },
  { key: 'lastLoginAt', labelEn: 'Last account login', labelBn: 'সর্বশেষ লগইন', group: 'summary', source: 'account' },

  // Group 3: Personal Information
  { key: 'taxpayerStatus', labelEn: 'Taxpayer status', labelBn: 'করদাতার অবস্থা', group: 'personal', source: 'certificate' },
  { key: 'tinSubtype', labelEn: 'TIN classification', labelBn: 'টিআইএন শ্রেণি', group: 'personal', source: 'tin_profile' },
  { key: 'userType', labelEn: 'User type', labelBn: 'ব্যবহারকারীর ধরন', group: 'personal', source: 'tin_profile' },
  { key: 'localTaxpayer', labelEn: 'Local taxpayer', labelBn: 'স্থানীয় করদাতা', group: 'personal', source: 'tin_profile' },

  // Group 4: Contact & Addresses (includes District & Country per V1 57a49a88 24-field display layout)
  { key: 'mobileNumber', labelEn: 'Mobile number', labelBn: 'মোবাইল নম্বর', group: 'contact', source: 'tin_profile', maskable: true, copyable: true },
  { key: 'emailAddress', labelEn: 'Email address', labelBn: 'ইমেইল ঠিকানা', group: 'contact', source: 'tin_profile', maskable: true, copyable: true },
  { key: 'registeredAddress', labelEn: 'Registered / permanent address', labelBn: 'নিবন্ধিত / স্থায়ী ঠিকানা', group: 'contact', source: 'certificate' },
  { key: 'currentAddress', labelEn: 'Current address', labelBn: 'বর্তমান ঠিকানা', group: 'contact', source: 'certificate' },
  { key: 'district', labelEn: 'District', labelBn: 'জেলা', group: 'contact', source: 'tin_profile' },
  { key: 'country', labelEn: 'Country', labelBn: 'দেশ', group: 'contact', source: 'tin_profile' },

  // Group 5: Tax Jurisdiction (surfaced in top 6-field summary bar per V1 57a49a88)
  { key: 'taxesZone', labelEn: 'Taxes zone', labelBn: 'কর অঞ্চল', group: 'jurisdiction', source: 'certificate' },
  { key: 'taxesRange', labelEn: 'Taxes range', labelBn: 'কর রেঞ্জ', group: 'jurisdiction', source: 'tin_profile' },

  // Group 6: Certificate Details (Previous TIN first)
  { key: 'previousTin', labelEn: 'Previous TIN', labelBn: 'পূর্ববর্তী টিআইএন', group: 'certificate', source: 'certificate', maskable: true, copyable: true },
  { key: 'certificateIssuedOn', labelEn: 'Certificate issue date', labelBn: 'সনদ ইস্যুর তারিখ', group: 'certificate', source: 'certificate' },
  { key: 'certificateLastUpdatedOn', labelEn: 'Certificate last updated', labelBn: 'সনদ সর্বশেষ হালনাগাদ', group: 'certificate', source: 'certificate' },
  { key: 'issuingOfficer', labelEn: 'Issuing tax officer', labelBn: 'সনদ ইস্যুকারী কর কর্মকর্তা', group: 'certificate', source: 'certificate' },
  { key: 'taxOfficeAddress', labelEn: 'Tax office address', labelBn: 'কর অফিসের ঠিকানা', group: 'certificate', source: 'certificate' },
  { key: 'taxOfficePhone', labelEn: 'Tax office phone', labelBn: 'কর অফিসের ফোন', group: 'certificate', source: 'certificate', maskable: true },
];

export const PROFILE_DISPLAY_SUMMARY_KEYS: readonly (keyof TaxpayerProfile24)[] = [
  'tinType',
  'taxesZone',
  'taxesRange',
  'taxesCircle',
  'registeredOn',
  'lastLoginAt',
];

export const PROFILE_DISPLAY_SUMMARY_FIELDS: readonly ProfileFieldMeta[] =
  PROFILE_DISPLAY_SUMMARY_KEYS.map((key) => {
    const found = PROFILE_24_FIELD_MANIFEST.find((field) => field.key === key);
    if (!found) throw new Error(`Missing profile field metadata for ${key}`);
    if (key === 'taxesZone') return { ...found, labelEn: 'Tax Zone' };
    if (key === 'taxesRange') return { ...found, labelEn: 'Tax Range' };
    return found;
  });
