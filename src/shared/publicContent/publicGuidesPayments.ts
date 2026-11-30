import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from './publicContentMeta';
import type { UserGuideRecord } from './publicContentTypes';

export const PAYMENT_USER_GUIDES: readonly UserGuideRecord[] = [
  {
    id: 'all-tax-payments',
    category: 'payments',
    title: { en: 'All Tax Payments (3-Stage NBR Challan Flow)', bn: 'সকল কর প্রদান (৩ ধাপের এনবিআর চালান প্রক্রিয়া)' },
    summary: {
      en: 'Select one or more taxpayers, configure any of 168 active NBR heads across 7 groups, review totals in words, and pay via Pay Now or OTC.',
      bn: 'এক বা একাধিক করদাতা নির্বাচন করে ৭টি গ্রুপের ১৬৮টি সক্রিয় এনবিআর খাত যুক্ত করুন এবং চূড়ান্ত প্রিভিউ দেখে পরিশোধ করুন।',
    },
    routePath: '/all-taxes',
    routeLabel: { en: 'Open All Tax Payments', bn: 'সকল কর প্রদান শুরু করুন' },
    prerequisites: [
      { en: 'Works in both Guest (Walk-In) mode and signed-in accounts without manual scope toggles.', bn: 'অতিথি (ওয়াক-ইন) এবং সাইন-ইন অ্যাকাউন্ট—উভয় ক্ষেত্রে স্বয়ংক্রিয় পরিধি নির্ধারণসহ ব্যবহারযোগ্য।' },
      { en: 'Have 12-digit taxpayer TIN(s) ready, plus an 11-digit mobile number for receipt notifications.', bn: 'বৈধ ১২-অঙ্কের করদাতা টিআইএন এবং রসিদের জন্য ১১-অঙ্কের মোবাইল নম্বর প্রস্তুত রাখুন।' },
    ],
    fields: [
      { en: 'Stage 1: Unselected own profile checkbox, saved beneficiaries, Manage Beneficiary roundtrip, 12-digit TIN lookup. Stage 2: 7 groups (168 active heads, up to 256 lines), AY, Amount, suggested amounts, and one optional Payment Remarks / Invoice Reference (up to 4,000 Unicode chars / 16,000 UTF-8 bytes). Stage 3: Payer name, confirmed/receipt mobile, conditional email & optional NBR notice reference, optional confirmed guest payer TIN.', bn: 'ধাপ ১: নিজ প্রোফাইল (আগে নির্বাচিত নয়), সংরক্ষিত বেনিফিশিয়ারি ও টিআইএন অনুসন্ধান। ধাপ ২: ৭টি গ্রুপের ১৬৮টি খাত (সর্বোচ্চ ২৫৬ বণ্টন), কর বর্ষ, পরিমাণ এবং একটি ঐচ্ছিক পেমেন্ট মন্তব্য / চালান রেফারেন্স (সর্বোচ্চ ৪,০০০ অক্ষর / ১৬,০০০ বাইট)। ধাপ ৩: প্রদানকারীর নাম, নিশ্চিতকৃত/রসিদের মোবাইল, ঐচ্ছিক ইমেইল ও এনবিআর নোটিশ রেফারেন্স এবং অতিথি টিআইএন।' },
    ],
    validations: [
      { en: 'Signed-in new payments start unselected; Tax with Return [74] allows one AY per taxpayer and cannot mix with non-Return heads for that same taxpayer (mixing Return & Advance across different taxpayers is allowed).', bn: 'নতুন সাইন-ইন পেমেন্টে কোনো করদাতা আগে থেকে নির্বাচিত থাকে না; একই করদাতার জন্য রিটার্ন কর [৭৪] কেবল একটি কর বর্ষে নেওয়া যায় (তবে ভিন্ন করদাতার জন্য একসাথে করা যায়)।' },
      { en: 'Minimum line amount is ৳100 (up to 2 decimals); non-current AYs require confirmation, and optional NBR notice references (including Tax against Demand [135]) are validated when supplied. Clearing a confirmed guest payer TIN also clears auto-filled payer name.', bn: 'প্রতি খাতে সর্বনিম্ন ৳১০০ (সর্বোচ্চ ২ দশমিক); পূর্ববর্তী কর বর্ষে নিশ্চিতকরণ আবশ্যক এবং ঐচ্ছিক এনবিআর নোটিশ রেফারেন্স (দাবি অনুযায়ী কর [১৩৫]-সহ) দিলে তা যাচাই করা হয়।' },
    ],
    steps: [
      { en: 'Stage 1 — Taxpayer Information: Start fresh or resume a draft, explicitly select your own profile, saved beneficiaries, or look up 12-digit TINs (removing configured taxpayers asks confirmation).', bn: 'ধাপ ১ — করদাতার তথ্য: নতুন পেমেন্ট বা খসড়া থেকে শুরু করে নিজের প্রোফাইল, বেনিফিশিয়ারি বা ১২-অঙ্কের টিআইএন যোগ করুন (বরাদ্দ থাকলে সরানোর আগে নিশ্চিতকরণ চায়)।' },
      { en: 'Stage 2 — Payment Head: Switch taxpayer tabs, search or jump from Frequently Used shortcuts (accounts with 2+ completed payments) to focus a head without auto-checking, then enter AY, amount, and remarks.', bn: 'ধাপ ২ — পেমেন্ট খাত: করদাতা ট্যাবে গিয়ে ঘনঘন ব্যবহৃত খাত (স্বয়ংক্রিয় নির্বাচন ছাড়াই ফোকাস করে) বা গ্রুপ থেকে কর বর্ষ, পরিমাণ ও মন্তব্য লিখুন।' },
      { en: 'Stage 3 — Final Preview & Channel: Verify confirmed mobile (or guest receipt mobile), optional guest payer TIN, separate payer/recipient summary and Taka in-words total, then select Pay Now or OTC.', bn: 'ধাপ ৩ — চূড়ান্ত প্রিভিউ ও মাধ্যম: রসিদের মোবাইল, পৃথক পরিশোধকারী/প্রাপক তথ্য, প্রযোজ্য রেফারেন্স এবং কথায় লেখা মোট পরিমাণ যাচাই করে Pay Now বা OTC বেছে নিন।' },
    ],
    expectedResults: [
      { en: 'Generates a sample transaction ref, receipt, and Combined Payment Certificate (Completed) or Pending OTC Deposit Slip with separate payer and recipient attribution.', bn: 'পৃথক পরিশোধকারী ও প্রাপক তথ্যসহ নমুনা লেনদেন নম্বর, রসিদ এবং সম্পন্ন হলে সম্মিলিত পেমেন্ট সনদ অথবা বকেয়া OTC স্লিপ তৈরি হয়।' },
    ],
    recovery: [
      { en: 'Manage Beneficiary preserves selections and allocations on return (including edited TIN/name reconciliation); guests recover active Stage 1–3 state in-session, and signed-in accounts can Save Draft or Pay Again.', bn: 'বেনিফিশিয়ারি পরিচালনা থেকে ফিরলে নির্বাচিত তথ্য ও খাত (হালনাগাদ টিআইএন/নামসহ) সংরক্ষিত থাকে; অতিথিরা সেশনে পুনরুদ্ধার এবং অ্যাকাউন্টধারীরা খসড়া বা Pay Again ব্যবহার করতে পারেন।' },
    ],
    keywords: ['all tax', '74', '64', '135', '50', 'return', 'advance', 'ait', 'source tax', 'challan', 'remarks', 'taka in words', 'payer tin', 'সকল কর', 'রিটার্ন'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'travel-tax',
    category: 'payments',
    title: { en: 'Travel Tax (Land & Water Routes)', bn: 'ভ্রমণ কর (স্থল ও নৌ পথ)' },
    summary: {
      en: 'Dedicated 3-stage Travel Tax flow for Bangladeshi and foreign passengers with age calculation on travel date and receipt mobile contact.',
      bn: 'বাংলাদেশি ও বিদেশি যাত্রীদের জন্য ভ্রমণের তারিখের ভিত্তিতে বয়স হিসাবসহ ৩ ধাপের ভ্রমণ কর প্রদান প্রক্রিয়া।',
    },
    routePath: '/travel-tax',
    routeLabel: { en: 'Open Travel Tax', bn: 'ভ্রমণ কর ফর্ম খুলুন' },
    prerequisites: [
      { en: 'Available to both guests and signed-in taxpayers (no email address required).', bn: 'অতিথি ও সাইন-ইন করা করদাতা সবার জন্য উন্মুক্ত (ইমেইল বাধ্যতামূলক নয়)।' },
      { en: 'Passport details, date of birth, departure port, destination, travel date, and contact mobile number.', bn: 'পাসপোর্ট তথ্য, জন্মতারিখ, প্রস্থান বন্দর, গন্তব্য, ভ্রমণের তারিখ ও যোগাযোগের মোবাইল নম্বর।' },
    ],
    fields: [
      { en: 'Stage 1: Passenger name, BD/Foreign passport, DOB, nationality (if foreign), medical note toggle. Stage 2: Land/Water mode, port, destination, travel date. Stage 3: Per-passenger check & mobile number.', bn: 'ধাপ ১: যাত্রীর নাম, পাসপোর্ট, জন্মতারিখ। ধাপ ২: স্থল/নৌ পথ, বন্দর, গন্তব্য ও তারিখ। ধাপ ৩: নিশ্চিতকরণ ও মোবাইল।' },
    ],
    validations: [
      { en: 'Blocks duplicate passports across passengers; water mode rejects land-only ports; foreign nationality cannot be Bangladesh.', bn: 'একই পাসপোর্ট দুইবার যোগ করা যাবে না; নৌ পথে স্থল বন্দর গ্রহণযোগ্য নয়; বিদেশি যাত্রীতে বাংলাদেশ নির্বাচন করা যাবে না।' },
      { en: 'Age 0–5 on travel date produces a Zero-Tax Assessment without issuing a paid NBR-CHL challan; medical checkbox gives port-handling notice only.', bn: 'ভ্রমণের তারিখে ০–৫ বছর হলে শূন্য-কর মূল্যায়ন দেখায়; চিকিৎসা অব্যাহতি বন্দর পর্যায়ে যাচাইয়ের নির্দেশনা দেয়।' },
    ],
    steps: [
      { en: 'Enter and confirm each passenger in Stage 1, then click Next to Travel Details.', bn: 'ধাপ ১-এ প্রতিটি যাত্রী যোগ ও নিশ্চিত করে ভ্রমণের তথ্যে যান।' },
      { en: 'Select Land (from 16 listed ports) or Water mode, enter port/destination/travel date, and review illustrative passenger fares.', bn: 'স্থল বা নৌ পথ, বন্দর, গন্তব্য ও ভ্রমণের তারিখ দিয়ে উদাহরণমূলক কর হিসাব দেখুন।' },
      { en: 'Verify every passenger checkbox, enter contact mobile number, select Pay Now or OTC, and confirm.', bn: 'প্রতিটি যাত্রী নিশ্চিত করে মোবাইল নম্বর ও পেমেন্ট মাধ্যম নির্বাচন করে সম্পন্ন করুন।' },
    ],
    expectedResults: [
      { en: 'Produces one combined Travel Tax transaction receipt and certificate (Completed) or zero-tax assessment summary.', bn: 'সকল যাত্রীর জন্য একটি সম্মিলিত রসিদ ও সনদ (অথবা শূন্য-কর সারসংক্ষেপ) তৈরি হয়।' },
    ],
    recovery: [
      { en: 'Draft or Pay Again flows mask prior passport numbers and require explicit passport re-entry before submission.', bn: 'খসড়া বা Pay Again থেকে এলে সুরক্ষার জন্য পুনরায় পূর্ণ পাসপোর্ট নম্বর লিখে নিশ্চিত করতে হবে।' },
    ],
    keywords: ['travel', 'passport', 'port', 'benapole', 'land', 'water', 'age', 'medical', 'zero tax', 'ভ্রমণ কর', 'পাসপোর্ট'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'gift-tax',
    category: 'payments',
    title: { en: 'Gift Tax (দানকর)', bn: 'দানকর (Gift Tax)' },
    summary: {
      en: 'Guided 3-stage Gift Tax filing separating Donor credit attribution (On Behalf Of) and Donee recipient (Through).',
      bn: 'দাতা (কর ক্রেডিট প্রাপক) ও গ্রহীতা (মাধ্যমে) পৃথক টিআইএন যাচাইসহ ৩ ধাপের দানকর প্রদান প্রক্রিয়া।',
    },
    routePath: '/gift-tax',
    routeLabel: { en: 'Open Gift Tax', bn: 'দানকর ফর্ম খুলুন' },
    prerequisites: [
      { en: 'Distinct 12-digit TINs for Donor and Donee plus valid relationship selection.', bn: 'দাতা ও গ্রহীতার আলাদা ১২ ডিজিটের টিআইএন এবং বৈধ সম্পর্ক নির্বাচন।' },
    ],
    fields: [
      { en: 'Stage 1: Donor TIN, Donee TIN, Relationship (or 1–80 char custom label for Others). Stage 2: Gift Value, Gift Date, Optional Remarks (up to 4,000 chars), Declared Role (Donor/Facilitator), opt-in Claim Exemption & matching confirmation, and gift-date Sample AY. Stage 3: Actual Payer fields, Acknowledgement & Channel.', bn: 'ধাপ ১: দাতা ও গ্রহীতার টিআইএন ও সম্পর্ক। ধাপ ২: দানের মূল্য, তারিখ, ঐচ্ছিক মন্তব্য, ঘোষিত ভূমিকা, ঐচ্ছিক অব্যাহতি দাবি ও নিশ্চিতকরণ এবং তারিখ-ভিত্তিক নমুনা কর বর্ষ। ধাপ ৩: প্রকৃত পেমেন্টকারীর তথ্য, সম্মতি ও মাধ্যম।' },
    ],
    validations: [
      { en: 'Donor and Donee TINs must differ; Gift Date cannot exceed Dhaka today; minimum gift value is ৳1 (illustrative ৳20,000 basic allowance). Close-family exemption is opt-in, never automatic, and requires matching confirmation (plus full-sibling declaration for Siblings).', bn: 'দাতা ও গ্রহীতার টিআইএন ভিন্ন হতে হবে; দানের তারিখ ঢাকার আজকের তারিখের বেশি হতে পারবে না; উদাহরণমূলক মৌলিক ছাড় ৳২০,০০০। নিকট-পরিবার অব্যাহতি স্বয়ংক্রিয় নয়—নিজে সক্রিয় করে মিলিয়ে নিশ্চিত করতে হয়।' },
    ],
    steps: [
      { en: 'Look up and confirm Donor and Donee separately and select the relationship.', bn: 'পৃথকভাবে দাতা ও গ্রহীতার টিআইএন খুঁজে যোগ করুন এবং সম্পর্ক নির্বাচন করুন।' },
      { en: 'Enter gift value, gift date (projects Sample AY), optional remarks, Declared Role, and optional Claim Exemption confirmation.', bn: 'দানের মূল্য, তারিখ (নমুনা করবর্ষ নির্ধারণ করে), ঐচ্ছিক মন্তব্য, ঘোষিত ভূমিকা এবং প্রযোজ্য ক্ষেত্রে অব্যাহতি নিশ্চিতকরণ দিন।' },
      { en: 'Verify Donor Zone/Circle (verified or Not verified), Actual Payer fields, and Donor credit attribution on Preview, choose Pay Now or OTC, and submit.', bn: 'প্রিভিউতে দাতার অঞ্চল/সার্কেল, প্রকৃত পরিশোধকারী ও ক্রেডিট সংক্রান্ত সম্মতি নিশ্চিত করে পেমেন্ট সম্পন্ন করুন।' },
    ],
    expectedResults: [
      { en: 'Saves one Gift Tax sample record retaining giftDate, remarks, declaredRole, exemption metadata, and Donor/Donee attribution.', bn: 'দানের তারিখ, মন্তব্য, ঘোষিত ভূমিকা, অব্যাহতি তথ্য ও দাতা-গ্রহীতা তথ্যসহ একটি দানকর রেকর্ড সংরক্ষিত হয়।' },
    ],
    recovery: [
      { en: 'If a confirmed party is removed accidentally in Stage 1, use Undo Removal before switching TINs.', bn: 'ভুলবশত দাতা বা গ্রহীতা সরানো হলে Undo চেপে তাৎক্ষণিক ফিরিয়ে আনুন।' },
    ],
    keywords: ['gift', 'donor', 'donee', 'relationship', 'giftdate', 'allowance', 'দানকর', 'দাতা', 'গ্রহীতা'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
];
