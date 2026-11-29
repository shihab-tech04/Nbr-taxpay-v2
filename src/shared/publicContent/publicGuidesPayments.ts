import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from './publicContentMeta';
import type { UserGuideRecord } from './publicContentTypes';

export const PAYMENT_USER_GUIDES: readonly UserGuideRecord[] = [
  {
    id: 'all-tax-payments',
    category: 'payments',
    title: { en: 'All Tax Payments (Return & Non-Return Heads)', bn: 'সকল কর প্রদান (রিটার্ন সহ ও অন্যান্য খাত)' },
    summary: {
      en: 'Pay Tax with Return (0111) individually or combine non-Return heads across beneficiaries and Assessment Years in one challan.',
      bn: 'রিটার্ন সহ আয়কর (০১১১) এককভাবে অথবা অন্যান্য খাতসমূহ একাধিক কর বর্ষ ও প্রাপকের জন্য এক চালানে পরিশোধ করুন।',
    },
    routePath: '/all-taxes',
    routeLabel: { en: 'Open All Tax Payments', bn: 'সকল কর প্রদান শুরু করুন' },
    prerequisites: [
      { en: 'Works in both Guest (Walk-In) mode and signed-in accounts.', bn: 'অতিথি (ওয়াক-ইন) এবং সাইন-ইন করা অ্যাকাউন্ট—উভয় থেকেই ব্যবহারযোগ্য।' },
      { en: 'Have a valid 12-digit taxpayer TIN ready for Self or Facilitation payments.', bn: 'নিজের বা অন্যের পক্ষে কর প্রদানের জন্য বৈধ ১২ ডিজিটের টিআইএন প্রস্তুত রাখুন।' },
    ],
    fields: [
      { en: 'Category chooser (01–07), Self/Facilitation taxpayer TIN(s), Assessment Year, Tax Head, Amount (BDT), and optional multiline Remarks.', bn: 'বিভাগ নির্বাচন (০১–০৭), করদাতার টিআইএন, কর বর্ষ, কর খাত, টাকার পরিমাণ ও ঐচ্ছিক মন্তব্য।' },
    ],
    validations: [
      { en: '12-digit numeric TIN required; Tax with Return (0111) cannot mix with non-Return heads for the same taxpayer and AY.', bn: '১২ ডিজিটের টিআইএন আবশ্যক; একই করদাতা ও কর বর্ষে রিটার্ন কর (০১১১) ও অন্যান্য খাত একত্রে যুক্ত করা যায় না।' },
      { en: 'Minimum amount is ৳100 (up to 2 decimal places). Non-current AYs (other than 2026-2027) require explicit confirmation.', bn: 'সর্বনিম্ন পরিমাণ ৳১০০ (সর্বোচ্চ ২ দশমিক)। ২০২৬-২০২৭ ব্যতীত অন্য কর বর্ষে পৃথক নিশ্চিতকরণ আবশ্যক।' },
    ],
    steps: [
      { en: 'Choose a category on Step 1 (e.g., Tax with Return or Advance Income Tax).', bn: 'ধাপ ১-এ প্রযোজ্য কর বিভাগ নির্বাচন করুন।' },
      { en: 'Confirm taxpayer mode (Self, saved beneficiary, or lookup TIN) and add one or more validated lines.', bn: 'করদাতার তথ্য নিশ্চিত করে এক বা একাধিক খাত ও টাকার পরিমাণ যোগ করুন।' },
      { en: 'Inspect Preview summary, choose Pay Now or OTC Bank Counter, check acknowledgement, and confirm.', bn: 'প্রিভিউ যাচাই করে Pay Now বা OTC মাধ্যম নির্বাচন ও সম্মতি দিয়ে নিশ্চিত করুন।' },
    ],
    expectedResults: [
      { en: 'Generates a sample transaction ref, receipt, and Combined Payment Certificate (Completed) or Pending OTC Deposit Slip.', bn: 'নমুনা লেনদেন নম্বর, রসিদ এবং সম্পন্ন হলে সম্মিলিত পেমেন্ট সনদ অথবা বকেয়া OTC স্লিপ তৈরি হয়।' },
    ],
    recovery: [
      { en: 'Use the modal Back button to edit lines before paying, Save Draft when signed in, or Pay Again from History after completion.', bn: 'পরিশোধের আগে Back চেপে খাত সংশোধন করুন, খসড়া সংরক্ষণ করুন অথবা ইতিহাস থেকে Pay Again ব্যবহার করুন।' },
    ],
    keywords: ['all tax', '0111', '0112', 'return', 'advance', 'ait', 'source tax', 'challan', 'remarks', 'সকল কর', 'রিটার্ন'],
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
      { en: 'Stage 1: Donor TIN, Donee TIN, Relationship (or 1–80 char custom label for Others). Stage 2: Gift Value, Gift Date, Description (1–300), Remarks (0–300), AY. Stage 3: Acknowledgement & Channel.', bn: 'ধাপ ১: দাতা ও গ্রহীতার টিআইএন ও সম্পর্ক। ধাপ ২: দানের মূল্য, তারিখ, বিবরণ, মন্তব্য ও কর বর্ষ। ধাপ ৩: সম্মতি ও মাধ্যম।' },
    ],
    validations: [
      { en: 'Donor and Donee TINs must differ; Gift Date cannot exceed Dhaka today; minimum gift value is ৳1 (illustrative ৳20,000 exemption threshold).', bn: 'দাতা ও গ্রহীতার টিআইএন ভিন্ন হতে হবে; দানের তারিখ ঢাকার আজকের তারিখের বেশি হতে পারবে না; উদাহরণমূলক করমুক্ত সীমা ৳২০,০০০।' },
    ],
    steps: [
      { en: 'Look up and confirm Donor and Donee separately and select the relationship.', bn: 'পৃথকভাবে দাতা ও গ্রহীতার টিআইএন খুঁজে যোগ করুন এবং সম্পর্ক নির্বাচন করুন।' },
      { en: 'Enter gift value, date, description, optional remarks, and confirm AY if non-current.', bn: 'দানের মূল্য, তারিখ, বিবরণ, মন্তব্য এবং প্রযোজ্য কর বর্ষ পূরণ করুন।' },
      { en: 'Confirm Donor credit attribution acknowledgement on Preview, choose Pay Now or OTC, and submit.', bn: 'প্রিভিউতে দাতার ক্রেডিট সংক্রান্ত সম্মতি নিশ্চিত করে পেমেন্ট সম্পন্ন করুন।' },
    ],
    expectedResults: [
      { en: 'Saves one Gift Tax sample record retaining typed giftDate, description, remarks, and Donor/Donee attribution.', bn: 'দানের তারিখ, বিবরণ, মন্তব্য ও দাতা-গ্রহীতা তথ্যসহ একটি দানকর রেকর্ড সংরক্ষিত হয়।' },
    ],
    recovery: [
      { en: 'If a confirmed party is removed accidentally in Stage 1, use Undo Removal before switching TINs.', bn: 'ভুলবশত দাতা বা গ্রহীতা সরানো হলে Undo চেপে তাৎক্ষণিক ফিরিয়ে আনুন।' },
    ],
    keywords: ['gift', 'donor', 'donee', 'relationship', 'giftdate', 'allowance', 'দানকর', 'দাতা', 'গ্রহীতা'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
];
