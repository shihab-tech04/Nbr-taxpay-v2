import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from './publicContentMeta';
import type { UserGuideRecord } from './publicContentTypes';

export const RESOLUTION_USER_GUIDES: readonly UserGuideRecord[] = [
  {
    id: 'corrections',
    category: 'support',
    title: { en: 'Challan Corrections & Unverified Inquiries', bn: 'চালান সংশোধন ও অযাচাইকৃত অনুসন্ধান' },
    summary: {
      en: 'Submit TIN, Assessment Year, Tax Head, or Amount correction requests on eligible challans, or file an inquiry when unverified.',
      bn: 'যোগ্য চালানের টিআইএন, কর বর্ষ, খাত বা টাকার পরিমাণ সংশোধনের আবেদন অথবা অযাচাইকৃত অনুসন্ধান জমা দিন।',
    },
    routePath: '/corrections',
    routeLabel: { en: 'Open Corrections & Inquiries', bn: 'সংশোধন পাতায় যান' },
    prerequisites: [
      { en: 'Verified Challan Correction Requests require signed-in ownership of a Completed payment.', bn: 'যাচাইকৃত সংশোধনের জন্য সম্পন্ন পেমেন্টের মালিকানাসহ সাইন ইন প্রয়োজন।' },
      { en: 'Guests or unrecognized references should use Unverified Correction Inquiry on the same page.', bn: 'অতিথি বা অচেনা রেফারেন্সের ক্ষেত্রে একই পাতার অযাচাইকৃত অনুসন্ধান ব্যবহার করুন।' },
    ],
    fields: [
      { en: 'Eligible transaction selector, target allocation line (for combined payments), requested new TIN/AY/Head/Amount, and justification description.', bn: 'লেনদেন নির্বাচন, সমন্বিত চালানের নির্দিষ্ট লাইন, নতুন টিআইএন/কর বর্ষ/খাত/পরিমাণ ও কারণ।' },
    ],
    validations: [
      { en: 'Original transaction remains strictly immutable; pending OTC payments cannot initiate verified challan corrections.', bn: 'মূল লেনদেন সর্বদা অপরিবর্তিত থাকে; বকেয়া OTC লেনদেনে যাচাইকৃত সংশোধন চালু করা যায় না।' },
    ],
    steps: [
      { en: 'Sign in and open /corrections (or click Apply for Correction from History).', bn: 'সাইন ইন করে /corrections খুলুন অথবা ইতিহাস থেকে সংশোধনের আবেদন বোতামে ক্লিক করুন।' },
      { en: 'Choose the allocation line, provide proposed corrected values and detailed explanation, then submit.', bn: 'সংশ্লিষ্ট বরাদ্দ লাইন, প্রস্তাবিত নতুন মান ও কারণ উল্লেখ করে জমা দিন।' },
      { en: 'Track Submitted / Under Review status on /corrections, Dashboard follow-ups, and Unified Activity.', bn: 'সংশোধন পাতা, ড্যাশবোর্ড ও সমন্বিত কার্যক্রমে আবেদনের অবস্থা পর্যবেক্ষণ করুন।' },
    ],
    expectedResults: [
      { en: 'Creates a trackable correction ticket (e.g., COR-...) linked to the original transaction without editing past receipts.', bn: 'মূল রসিদ অপরিবর্তিত রেখে অনুসরণযোগ্য সংশোধন টিকিট (যেমন COR-...) তৈরি হয়।' },
    ],
    recovery: [
      { en: 'If a signed-in user paid as Walk-In earlier, claim that payment in History first so it becomes eligible for correction.', bn: 'পূর্বে ওয়াক-ইন হিসেবে পরিশোধ করে থাকলে আগে ইতিহাসে দাবি করে নিন, তারপর সংশোধন আবেদন করুন।' },
    ],
    keywords: ['correction', 'challan', 'unverified', 'inquiry', 'ticket', 'সংশোধন', 'চালান', 'অনুসন্ধান'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'unsolicited-reports',
    category: 'support',
    title: { en: 'Received Payments & Unsolicited Payment Reports', bn: 'প্রাপ্ত পেমেন্ট ও অযাচিত পেমেন্ট রিপোর্ট' },
    summary: {
      en: 'Inspect payments made by others for your TIN using a redacted Recipient Allocation Receipt and report unknown payments.',
      bn: 'অন্য কারো দ্বারা আপনার টিআইএনে করা পরিশোধ গোপনীয়তা-সুরক্ষিত রসিদে দেখুন এবং অপরিচিত পেমেন্ট রিপোর্ট করুন।',
    },
    routePath: '/history?tab=received',
    routeLabel: { en: 'Open Received Payments Tab', bn: 'প্রাপ্ত পেমেন্ট ট্যাবে যান' },
    prerequisites: [
      { en: 'Signed-in taxpayer session matching the target recipient TIN.', bn: 'প্রাপক টিআইএনের সাথে মিল থাকা সাইন-ইন অ্যাকাউন্ট প্রয়োজন।' },
    ],
    fields: [
      { en: 'Recipient Allocation Receipt (own line only), Report Unsolicited Payment reason category, and optional additional details (up to 500 characters).', bn: 'প্রাপকের নিজস্ব বরাদ্দ রসিদ, অযাচিত পেমেন্টের কারণ ও ঐচ্ছিক অতিরিক্ত বিবরণ (সর্বোচ্চ ৫০০ অক্ষর)।' },
    ],
    validations: [
      { en: 'Never exposes unrelated recipients in a combined batch; optional details allow up to 500 chars and preserve original payer ledger.', bn: 'সম্মিলিত পেমেন্টের অন্য প্রাপকদের তথ্য গোপন থাকে; অতিরিক্ত বিবরণ ঐচ্ছিক (সর্বোচ্চ ৫০০ অক্ষর) ও মূল লেনদেন অপরিবর্তিত থাকে।' },
    ],
    steps: [
      { en: 'Open Payment History (/history) and switch to Received Payments.', bn: 'পেমেন্ট ইতিহাসে গিয়ে প্রাপ্ত পেমেন্ট (Received Payments) ট্যাবে যান।' },
      { en: 'View your Recipient Allocation Receipt or click Report Unsolicited Payment on any unexpected line.', bn: 'নিজস্ব বরাদ্দ রসিদ দেখুন অথবা অপরিচিত হলে Report Unsolicited Payment বোতামে ক্লিক করুন।' },
      { en: 'Select a reason, optionally add details (up to 500 characters), submit, and monitor status in Unified Activity.', bn: 'কারণ নির্বাচন করে প্রয়োজনীয় তথ্য (ঐচ্ছিক, সর্বোচ্চ ৫০০ অক্ষর) সহ জমা দিন ও সমন্বিত কার্যক্রমে অবস্থা দেখুন।' },
    ],
    expectedResults: [
      { en: 'Logs an unsolicited report case and surfaces it in Dashboard and Notifications without altering the payer receipt.', bn: 'দাতার মূল রসিদ পরিবর্তন না করেই অযাচিত পেমেন্ট রিপোর্ট নথিভুক্ত হয়।' },
    ],
    recovery: [
      { en: 'Use Received Payments search/date filters to narrow large batches, or clear filters via Reset.', bn: 'সার্চ ও তারিখ ফিল্টার ব্যবহার করে নির্দিষ্ট রেকর্ড খুঁজুন অথবা Reset চেপে তালিকা পুনরুদ্ধার করুন।' },
    ],
    keywords: ['unsolicited', 'received', 'recipient', 'allocation', 'redacted', 'report', 'অযাচিত', 'প্রাপ্ত পেমেন্ট'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
];
