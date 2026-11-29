import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from './publicContentMeta';
import type { BoundaryComparisonRow, LegalDocumentRecord, LegalPageSlug } from './publicContentTypes';

export const PROTOTYPE_BOUNDARY_ROWS: readonly BoundaryComparisonRow[] = [
  {
    topic: { en: 'Payment Settlement & Banking', bn: 'পেমেন্ট নিষ্পত্তি ও ব্যাংকিং' },
    prototypeBehavior: {
      en: 'Simulates Pay Now / OTC selections in browser storage to demonstrate citizen UI steps and sample deposit slips.',
      bn: 'ইউআই ধাপ ও নমুনা জমা স্লিপ দেখাতে ব্রাউজার স্টোরেজে প্রদর্শনী লেনদেন সংরক্ষণ করে।',
    },
    officialBoundary: {
      en: 'No real money movement, card charging, bKash/Nagad/Rocket settlement, or treasury credit occurs.',
      bn: 'কোনো প্রকৃত অর্থ স্থানান্তর, বিকাশ/নগদ/রকেট চার্জ বা সরকারি কোষাগারে জমা সম্পন্ন হয় না।',
    },
  },
  {
    topic: { en: 'Challan & Certificates', bn: 'চালান ও কর সনদ' },
    prototypeBehavior: {
      en: 'Generates deterministic sample NBR-CHL-* vouchers and CERT-* Combined Payment Certificates for review and PDF testing.',
      bn: 'পর্যালোচনা ও পিডিএফ যাচাইয়ের জন্য নমুনা চালান ও সম্মিলিত পেমেন্ট সনদ (CERT-*) তৈরি করে।',
    },
    officialBoundary: {
      en: 'Not statutory tax clearance or official Tax Credit Certificates (which depend on deferred live NBR server verification).',
      bn: 'আইনগত কর পরিশোধ বা সরকারি কর রেয়াত সনদ হিসেবে প্রযোজ্য নয়।',
    },
  },
  {
    topic: { en: 'Taxpayer Identity & Calculation', bn: 'করদাতা পরিচয় ও কর হিসাব' },
    prototypeBehavior: {
      en: 'Uses fixed sample TIN/passport directories and illustrative Gift/Travel Tax rates clearly labeled as examples.',
      bn: 'নির্ধারিত নমুনা টিআইএন/পাসপোর্ট তালিকা এবং উদাহরণমূলক দানকর ও ভ্রমণ কর হার ব্যবহার করে।',
    },
    officialBoundary: {
      en: 'Does not connect to live NBR e-TIN, passport, immigration, or statutory assessment engines.',
      bn: 'সরাসরি এনবিআর ই-টিআইএন, পাসপোর্ট বা অভিবাসন সার্ভারের সাথে সংযুক্ত নয়।',
    },
  },
];

export const LEGAL_DOCUMENTS: Record<LegalPageSlug, LegalDocumentRecord> = {
  privacy: {
    slug: 'privacy',
    title: { en: 'Privacy Policy & Data Handling Notice', bn: 'গোপনীয়তা নীতি ও তথ্য সুরক্ষা বিবরণী' },
    summary: {
      en: 'How Sohojkor Citizen Cleanroom separates local browser prototype sessions and masks sensitive sample identifiers.',
      bn: 'সহজকর সিটিজেন পোর্টাল কীভাবে স্থানীয় ব্রাউজার সেশন পৃথক রাখে এবং সংবেদনশীল তথ্য আড়াল করে।',
    },
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
    clauses: [
      {
        heading: { en: '1. Local Prototype Storage Only', bn: '১. শুধুমাত্র স্থানীয় প্রোটোটাইপ সংরক্ষণ' },
        body: {
          en: 'All transactions, drafts, beneficiaries, and support tickets in this citizen prototype stay inside isolated browser storage keys (walkin vs acct_<tin>) and are never transmitted as live tax filings.',
          bn: 'এই প্রোটোটাইপের লেনদেন, খসড়া, বেনিফিশিয়ারি ও সহায়তা টিকেট কেবল আপনার ব্রাউজারের পৃথক স্টোরেজে সংরক্ষিত থাকে এবং সরকারি সার্ভারে প্রেরিত হয় না।',
        },
      },
      {
        heading: { en: '2. Privacy Masking & Cross-Recipient Isolation', bn: '২. তথ্য আড়াল ও প্রাপক-ভিত্তিক গোপনীয়তা' },
        body: {
          en: 'TIN, phone, email, and passport numbers default to masked formats. Combined batch receipts shown in Received Payments display only the authenticated recipient allocation and never reveal unrelated co-recipients.',
          bn: 'টিআইএন, ফোন, ইমেইল ও পাসপোর্ট নম্বর সাধারণভাবে আংশিক গোপন থাকে। প্রাপ্ত পেমেন্ট রসিদে কেবল প্রাপকের নিজস্ব অংশ দেখা যায়।',
        },
      },
      {
        heading: { en: '3. Public Guidance Privacy', bn: '৩. পাবলিক নির্দেশিকার ক্ষেত্রে গোপনীয়তা' },
        body: {
          en: 'Browsing User Guides, FAQ, Glossary, Official Resources, and Legal pages requires zero sign-in and writes zero personal records to your account.',
          bn: 'ব্যবহার নির্দেশিকা, প্রশ্নোত্তর, শব্দকোষ ও আইনি পাতা পড়তে কোনো সাইন ইন লাগে না এবং কোনো ব্যক্তিগত তথ্য লেখা হয় না।',
        },
      },
    ],
  },
  terms: {
    slug: 'terms',
    title: { en: 'Terms of Use (Demonstration & Review Scope)', bn: 'ব্যবহারের শর্তাবলি (প্রদর্শনী ও পর্যালোচনা পরিধি)' },
    summary: {
      en: 'Permitted review usage, citizen navigation guarantees, and strict prohibition against treating prototype outputs as official filings.',
      bn: 'অনুমোদিত পর্যালোচনা ব্যবহার ও প্রোটোটাইপ আউটপুটকে সরকারি দলিল হিসেবে গণ্য না করার শর্তসমূহ।',
    },
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
    clauses: [
      {
        heading: { en: '1. Non-Transactional UI Prototype', bn: '১. অ-আর্থিক ইউআই প্রোটোটাইপ' },
        body: {
          en: 'By using Sohojkor Citizen Cleanroom, you acknowledge that all screens demonstrate citizen tax workflows using sample fixtures and illustrative rates.',
          bn: 'এই পোর্টাল ব্যবহারের মাধ্যমে আপনি স্বীকার করছেন যে এটি শুধুমাত্র নমুনা তথ্য ও উদাহরণমূলক কর হারভিত্তিক ইউআই প্রদর্শনী।',
        },
      },
      {
        heading: { en: '2. Read-Only Public Preview Guarantees', bn: '২. রিড-অবলি পাবলিক প্রিভিউ সুরক্ষা' },
        body: {
          en: 'In static public preview builds, account authentication and write actions are intentionally locked, while public guidance, FAQ, glossary, official links, and legal disclosures remain readable.',
          bn: 'পাবলিক প্রিভিউ সংস্করণে সাইন ইন ও তথ্য পরিবর্তন স্বয়ংক্রিয়ভাবে বন্ধ থাকে, তবে নির্দেশিকা, প্রশ্নোত্তর ও আইনি তথ্য সর্বদা উন্মুক্ত।',
        },
      },
      {
        heading: { en: '3. Official Tax Obligations', bn: '৩. প্রকৃত কর পরিশোধের দায়িত্ব' },
        body: {
          en: 'For binding tax calculation, e-Return filing, or statutory challan deposit, citizens must always consult official National Board of Revenue (https://nbr.gov.bd/) channels or authorized treasury banks.',
          bn: 'প্রকৃত কর হিসাব, রিটার্ন দাখিল বা সরকারি চালান জমার জন্য সর্বদা জাতীয় রাজস্ব বোর্ডের সরকারি মাধ্যম (https://nbr.gov.bd/) ও অনুমোদিত ব্যাংক ব্যবহার করুন।',
        },
      },
    ],
  },
  security: {
    slug: 'security',
    title: { en: 'Security, Data Protection & Prototype Safeguards', bn: 'নিরাপত্তা, তথ্য সুরক্ষা ও প্রোটোটাইপ সুরক্ষাবিধি' },
    summary: {
      en: 'How sensitive sample taxpayer identifiers remain masked, isolated across sessions, and separated from official NBR servers.',
      bn: 'সংবেদনশীল করদাতার তথ্য কীভাবে আংশিক গোপন ও পৃথক রাখা হয় এবং সরকারি এনবিআর সার্ভার থেকে আলাদা থাকে।',
    },
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
    clauses: [
      {
        heading: { en: '1. Identity & Receipt Masking by Default', bn: '১. তথ্য ও রসিদ ডিফল্ট আড়াল নীতি' },
        body: {
          en: 'TIN, mobile number, email address, and passport identifiers remain masked by default. Explicit Reveal toggles reset automatically on navigation or account switches.',
          bn: 'টিআইএন, মোবাইল নম্বর, ইমেইল ও পাসপোর্ট নম্বর সাধারণভাবে আংশিক গোপন থাকে এবং অন্য পাতায় গেলে বা অ্যাকাউন্ট বদলালে পুনরায় লুকানো অবস্থায় ফিরে আসে।',
        },
      },
      {
        heading: { en: '2. Fail-Closed Session & Account Isolation', bn: '২. ফেল-ক্লোজড সেশন ও অ্যাকাউন্ট পৃথকীকরণ' },
        body: {
          en: 'Unknown credentials fail closed without exposing sample user contacts. Signed-in, guest walk-in, and third-party recipient records remain strictly separated.',
          bn: 'অজানা টিআইএন বা ভুল পাসওয়ার্ডে কোনো নমুনা যোগাযোগ তথ্য প্রদর্শিত হয় না। গেস্ট ও সাইন-ইন করা অ্যাকাউন্টের তথ্য সম্পূর্ণ পৃথক থাকে।',
        },
      },
      {
        heading: { en: '3. Verifying Official .gov.bd Channels', bn: '৩. সরকারি .gov.bd মাধ্যম যাচাই' },
        body: {
          en: 'Never share OTP codes or banking PINs anywhere. Always confirm official tax rules and real challan payments exclusively via https://nbr.gov.bd/ or Helpline 16555.',
          bn: 'কখনোই ওটিপি বা ব্যাংক পিন কারো সাথে শেয়ার করবেন না। প্রকৃত কর তথ্য ও সরকারি চালানের জন্য শুধুমাত্র https://nbr.gov.bd/ অথবা ১৬৫৫৫ হেল্পলাইন যাচাই করুন।',
        },
      },
    ],
  },
  legal: {
    slug: 'legal',
    title: { en: 'Legal Information & Prototype System Boundaries', bn: 'আইনি তথ্য ও বর্তমান প্রদর্শনী ব্যবস্থার সীমাবদ্ধতা' },
    summary: {
      en: 'Explicit comparison between example demonstration behavior in this frontend and authorized official tax settlement.',
      bn: 'এই ফ্রন্টএন্ড প্রদর্শনীর নমুনা আচরণ এবং প্রকৃত সরকারি কর পরিশোধের মধ্যকার স্পষ্ট পার্থক্য।',
    },
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
    clauses: [
      {
        heading: { en: '1. No Implied Government Certification', bn: '১. সরকারি সনদ বা অনুমোদনের দাবি নেই' },
        body: {
          en: 'Nothing in this application constitutes official NBR authorization, live treasury reconciliation, or statutory tax clearance. All example challans and CERT-* receipts carry explicit prototype disclaimers.',
          bn: 'এই অ্যাপ্লিকেশনের কোনো রসিদ বা সনদ এনবিআরের সরকারি অনুমোদন বা চূড়ান্ত কর নিষ্পত্তি প্রমাণ করে না।',
        },
      },
      {
        heading: { en: '2. Editorial & Content Governance', bn: '২. নির্দেশিকা হালনাগাদ ও প্রকাশনা নীতি' },
        body: {
          en: 'Public guides, FAQs, glossary entries, and policy notices are maintained centrally with stable identifiers, semantic versions, and fixed verification dates.',
          bn: 'সকল পাবলিক নির্দেশিকা, প্রশ্নোত্তর ও নীতিমালা নির্দিষ্ট আইডি, সংস্করণ নম্বর এবং হালনাগাদ তারিখসহ কেন্দ্রীভূতভাবে সংরক্ষিত।',
        },
      },
    ],
    boundaryRows: PROTOTYPE_BOUNDARY_ROWS,
  },
};
