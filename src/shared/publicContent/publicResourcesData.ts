import {
  CONTENT_LAST_UPDATED,
  CONTENT_VERSION,
  VERIFIED_NBR_HELPLINE,
  VERIFIED_NBR_PORTAL_URL,
} from './publicContentMeta';
import type { LocalizedText, OfficialResourceRecord, SupportContactRecord } from './publicContentTypes';

export const SUPPORT_CONTACTS: readonly SupportContactRecord[] = [
  {
    id: 'nbr-helpline-16555',
    title: {
      en: 'NBR National Call Center Helpline',
      bn: 'এনবিআর জাতীয় কল সেন্টার হেল্পলাইন',
    },
    value: VERIFIED_NBR_HELPLINE,
    description: {
      en: 'Official verified national taxpayer call center short code listed across Sohojkor.',
      bn: 'সহজকর পোর্টালে তালিকাভুক্ত যাচাইকৃত সরকারি করদাতা সহায়তা শর্ট কোড।',
    },
    verifiedOfficial: true,
  },
];

export const OFFICIAL_RESOURCES: readonly OfficialResourceRecord[] = [
  {
    id: 'nbr-official-portal',
    title: {
      en: 'National Board of Revenue (NBR) Official Portal',
      bn: 'জাতীয় রাজস্ব বোর্ড (এনবিআর) সরকারি ওয়েব পোর্টাল',
    },
    description: {
      en: 'Official Government of Bangladesh revenue authority portal for statutory circulars, SROs, tax forms, and authorized e-services.',
      bn: 'সরকারি কর আইন, প্রজ্ঞাপন, ফর্ম ও অনুমোদিত ই-সেবার জন্য জাতীয় রাজস্ব বোর্ডের একমাত্র যাচাইকৃত বহিঃস্থ লিংক।',
    },
    url: VERIFIED_NBR_PORTAL_URL,
    external: true,
    verifiedNote: {
      en: 'Verified official external destination (.gov.bd)',
      bn: 'যাচাইকৃত সরকারি বহিঃস্থ ডোমেইন (.gov.bd)',
    },
  },
  {
    id: 'inapp-user-guides',
    title: {
      en: 'Sohojkor Step-by-Step Citizen User Guides',
      bn: 'সহজকর ধাপে ধাপে নাগরিক ব্যবহার নির্দেশিকা',
    },
    description: {
      en: 'Complete bilingual walkthroughs for All Tax, Travel Tax, Gift Tax, Beneficiaries, Drafts, Pay Again, Receipts, Certificates, and Corrections.',
      bn: 'সকল কর, ভ্রমণ কর, দানকর, বেনিফিশিয়ারি, খসড়া, রসিদ, সনদ ও সংশোধনের পূর্ণাঙ্গ দ্বিভাষিক নির্দেশিকা।',
    },
    url: '/guides',
    external: false,
    verifiedNote: {
      en: `Maintained portal documentation · Updated ${CONTENT_LAST_UPDATED}`,
      bn: `রক্ষণাবেক্ষণকৃত পোর্টাল নির্দেশিকা · হালনাগাদ ${CONTENT_LAST_UPDATED}`,
    },
  },
  {
    id: 'inapp-corrections',
    title: {
      en: 'Challan Corrections & Unverified Correction Inquiry',
      bn: 'চালান সংশোধন ও অযাচাইকৃত অনুসন্ধান',
    },
    description: {
      en: 'Submit correction requests on signed-in completed payments or open an unverified inquiry for guest/unrecognized challan references.',
      bn: 'সম্পন্ন চালানের সংশোধনের আবেদন অথবা অতিথি/অচেনা রেফারেন্সের জন্য অনুসন্ধান দাখিল করুন।',
    },
    url: '/corrections',
    external: false,
    verifiedNote: {
      en: 'In-portal support workflow (prototype storage)',
      bn: 'পোর্টাল অভ্যন্তরীণ সহায়তা প্রক্রিয়া (প্রোটোটাইপ)',
    },
  },
  {
    id: 'inapp-legal-scope',
    title: {
      en: 'Legal Boundaries, Privacy & Demonstration Scope',
      bn: 'আইনি সীমাবদ্ধতা, গোপনীয়তা ও প্রদর্শনী পরিধি',
    },
    description: {
      en: 'Read full prototype boundary disclosures explaining why no real financial settlement or statutory certificate occurs here.',
      bn: 'বাস্তব আর্থিক লেনদেন বা সরকারি সনদ প্রদানের সীমাবদ্ধতা সংক্রান্ত পূর্ণাঙ্গ বিবরণ পড়ুন।',
    },
    url: '/legal',
    external: false,
    verifiedNote: {
      en: `Policy revision ${CONTENT_VERSION}`,
      bn: `নীতিমালা সংস্করণ ${CONTENT_VERSION}`,
    },
  },
];

export const RESOURCE_SECURITY_CHECKLIST: readonly LocalizedText[] = [
  {
    en: 'Never enter live bank PINs, real passwords, or sensitive production taxpayer credentials in this prototype UI.',
    bn: 'এই প্রদর্শনী পোর্টালে কখনোই প্রকৃত ব্যাংক পিন, আসল পাসওয়ার্ড বা গোপনীয় সরকারি তথ্য দেবেন না।',
  },
  {
    en: 'Official NBR websites use verified .gov.bd domains (https://nbr.gov.bd/). This portal never publishes unverified emails or third-party links.',
    bn: 'সরকারি এনবিআর সেবা শুধুমাত্র যাচাইকৃত .gov.bd ডোমেইনে (https://nbr.gov.bd/) পরিচালিত হয়; এখানে কোনো অযাচাইকৃত ইমেইল বা লিংক যুক্ত করা হয়নি।',
  },
  {
    en: 'Returning from an external NBR resource keeps your public Help and Guide navigation active without mandatory sign-in.',
    bn: 'বহিঃস্থ এনবিআর পোর্টাল থেকে ফিরে এলেও সাইন ইন ছাড়াই পাবলিক সহায়তা ও নির্দেশিকা ব্যবহার চালিয়ে যেতে পারবেন।',
  },
];
