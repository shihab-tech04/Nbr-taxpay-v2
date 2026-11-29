import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from './publicContentMeta';
import type { HomeHelpGuideEntry } from './publicContentTypes';

export const HOME_HELP_GUIDE_EXTRA: readonly HomeHelpGuideEntry[] = [
  {
    id: 'withholding',
    relatedGuideId: 'all-tax-payments',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
    en: 'Withholding tax',
    bn: 'উৎসে কর',
    description: ['Understand deductor and taxpayer records.', 'কর্তনকারী ও করদাতার রেকর্ড বুঝুন।'],
    steps: [
      {
        title: ['Select Source Tax Deposit', 'উৎসে কর জমা সেবা বাছুন'],
        web: [
          'Use the Start source tax deposit action below this guide to open the existing flow. Complete the payer choice, enter the withholding agent’s TIN and receipt contact, then choose the head, assessment year and amount breakdown. Deductee allocation is separate and requires verification.',
          'এই নির্দেশিকার নিচের উৎসে কর জমা শুরু করুন বোতামটি দিয়ে বিদ্যমান ধাপ খুলুন। পরিশোধকারীর তথ্য দিন, উৎসে কর কর্তনকারীর টিআইএন ও রসিদের যোগাযোগ লিখুন, তারপর খাত, করবর্ষ ও পরিমাণ দিন। কর্তনগ্রহীতার বরাদ্দ আলাদা এবং যাচাই প্রয়োজন।',
        ],
        mobile: [
          'Open Source Tax Deposit with the Start source tax deposit action below. Enter the withholding agent’s TIN and receipt contact, then choose the payment head, year and amount.',
          'নিচের উৎসে কর জমা শুরু করুন বোতাম দিয়ে উৎসে কর জমা খুলুন। উৎসে কর কর্তনকারীর টিআইএন ও রসিদের যোগাযোগ দিন, তারপর খাত, করবর্ষ ও পরিমাণ বেছে নিন।',
        ],
      },
      {
        title: ['Identify payer and deductee', 'পরিশোধকারী ও কর কর্তনগ্রহীতা শনাক্ত করুন'],
        web: [
          "Enter the withholding agent's TIN and receipt contact. The payment head, assessment year and amount follow in Step 2; deductee allocation is separate.",
          'উৎসে কর কর্তনকারীর টিআইএন ও রসিদের যোগাযোগ নম্বর দিন। দ্বিতীয় ধাপে খাত, করবর্ষ ও পরিমাণ দিন; কর্তনগ্রহীতার বরাদ্দ আলাদা।',
        ],
        mobile: [
          "Complete the agent's identity fields and continue to the payment head and amount; any deductee credit requires separate verification.",
          'কর্তনকারীর তথ্য দিয়ে খাত ও পরিমাণের ধাপে যান; কর্তনগ্রহীতার কর ক্রেডিট আলাদাভাবে যাচাই করতে হবে।',
        ],
      },
      {
        title: ['Choose head and review amounts', 'খাত বেছে পরিমাণ যাচাই করুন'],
        web: [
          'Select a payment head, enter the amount breakdown and review the payment summary.',
          'পেমেন্ট খাত বেছে পরিমাণের বিবরণ লিখুন এবং সারসংক্ষেপ যাচাই করুন।',
        ],
        mobile: [
          'Continue to Head & Calculation, enter amounts, then review the final summary.',
          'খাত ও হিসাব ধাপে পরিমাণ লিখে শেষ সারসংক্ষেপ যাচাই করুন।',
        ],
      },
    ],
    faqs: [
      {
        q: ['Does a withholding deposit belong to the agent as credit?', 'উৎসে কর জমা কি এজেন্টের নিজের ক্রেডিট?'],
        a: [
          'Not automatically. The deductee, period and verified ownership govern any credit.',
          'স্বয়ংক্রিয়ভাবে নয়। কর কর্তনগ্রহীতা, সময়কাল ও যাচাইকৃত মালিকানা প্রযোজ্য।',
        ],
      },
    ],
  },
  {
    id: 'records',
    relatedGuideId: 'receipts',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
    en: 'Receipts & corrections',
    bn: 'রসিদ ও সংশোধন',
    description: ['Keep evidence and handle differences.', 'প্রমাণ রাখুন এবং অমিল সমাধান করুন।'],
    steps: [
      {
        title: ['Find the payment record', 'পেমেন্ট রেকর্ড খুঁজুন'],
        web: [
          'Use Find a payment record below the Home banner and enter your reference.',
          'মূল পাতার ব্যানারের নিচে পেমেন্ট রেকর্ড খুঁজুন-এ রেফারেন্স লিখুন।',
        ],
        mobile: [
          'Use Find a payment record on Home and search using the saved challan or transaction reference.',
          'মূল পাতায় পেমেন্ট রেকর্ড খুঁজুন ব্যবহার করে সংরক্ষিত চালান বা লেনদেন রেফারেন্স দিয়ে খুঁজুন।',
        ],
      },
      {
        title: ['Compare the receipt details', 'রসিদের তথ্য মিলিয়ে দেখুন'],
        web: [
          'Open the matching receipt and compare payer, payment category, year and total.',
          'মিলে যাওয়া রসিদ খুলে করদাতা, পরিশোধের ধরন, করবর্ষ ও মোট অর্থ মিলিয়ে দেখুন।',
        ],
        mobile: [
          'Review the receipt fields on screen and keep its reference for follow-up.',
          'স্ক্রিনে রসিদের তথ্য যাচাই করুন এবং পরবর্তী কাজের জন্য রেফারেন্স রাখুন।',
        ],
      },
      {
        title: ['Handle a missing or incorrect record', 'রেকর্ড না পাওয়া গেলে বা ভুল থাকলে'],
        web: [
          'If no record matches, select Report a payment issue. Use an authorized service for actual challan corrections.',
          'রেকর্ড না পেলে পেমেন্টের সমস্যা জানান বাছুন। প্রকৃত চালান সংশোধনে অনুমোদিত সেবা ব্যবহার করুন।',
        ],
        mobile: [
          'Use Report a payment issue from the result screen; contact your provider for actual transaction issues.',
          'ফলাফল থেকে পেমেন্টের সমস্যা জানান চাপুন; প্রকৃত লেনদেনের সমস্যায় সেবাদাতার সঙ্গে যোগাযোগ করুন।',
        ],
      },
    ],
    faqs: [
      {
        q: ['Can I edit an official challan here?', 'এখানে কি সরকারি চালান সংশোধন করা যায়?'],
        a: [
          'No. Official challans require the applicable authorized correction process.',
          'না। সরকারি চালানের ক্ষেত্রে অনুমোদিত সংশোধন প্রক্রিয়া প্রয়োজন।',
        ],
      },
    ],
  },
  {
    id: 'security',
    relatedGuideId: 'guest-signed-in',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
    en: 'Security & support',
    bn: 'নিরাপত্তা ও সহায়তা',
    description: ['Recognize errors and report problems.', 'সমস্যা শনাক্ত করে অভিযোগ জানান।'],
    steps: [
      {
        title: ['Record the issue', 'সমস্যার তথ্য রাখুন'],
        web: [
          'Keep the transaction reference, amount and a note about where the problem occurred.',
          'লেনদেন রেফারেন্স, পরিমাণ এবং কোন ধাপে সমস্যা হয়েছে তা লিখে রাখুন।',
        ],
        mobile: [
          'Keep the payment reference and a short description of the issue.',
          'পেমেন্ট রেফারেন্স এবং সমস্যার সংক্ষিপ্ত বিবরণ রাখুন।',
        ],
      },
      {
        title: ['Check the payment status', 'পেমেন্টের অবস্থা যাচাই করুন'],
        web: [
          'Use Find a payment record below the Home banner. Contact your bank or provider if money was debited.',
          'মূল পাতায় পেমেন্ট রেকর্ড খুঁজুন ব্যবহার করুন। অর্থ কেটে গেলে ব্যাংক বা সেবাদাতার সঙ্গে যোগাযোগ করুন।',
        ],
        mobile: [
          'Use Find a payment record on Home, then contact your provider if the transaction is missing.',
          'মূল পাতায় পেমেন্ট রেকর্ড খুঁজুন ব্যবহার করুন। লেনদেন না পাওয়া গেলে সেবাদাতার সঙ্গে যোগাযোগ করুন।',
        ],
      },
      {
        title: ['Review the report form', 'সমস্যার ফর্ম পর্যালোচনা করুন'],
        web: [
          'Use Report a payment issue from receipt lookup, then select an issue type and describe what happened.',
          'রসিদ অনুসন্ধান থেকে পেমেন্ট সমস্যা জানান বেছে সমস্যার ধরন ও বিবরণ লিখুন।',
        ],
        mobile: [
          'From receipt lookup, choose Report a payment issue, then review the issue type and description.',
          'রসিদ অনুসন্ধানে পেমেন্ট সমস্যা জানান বেছে সমস্যার ধরন ও বিবরণ দেখুন।',
        ],
      },
    ],
    faqs: [
      {
        q: ['What if money was debited but I received no challan?', 'অর্থ কাটা গেছে কিন্তু চালান পাইনি?'],
        a: [
          'Contact the bank or gateway and verify the transaction with an official service.',
          'ব্যাংক বা গেটওয়ের সঙ্গে যোগাযোগ করে সরকারি মাধ্যমে যাচাই করুন।',
        ],
      },
    ],
  },
];
