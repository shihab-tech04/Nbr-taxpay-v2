import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from './publicContentMeta';
import type { UserGuideRecord } from './publicContentTypes';

export const RECORD_USER_GUIDES: readonly UserGuideRecord[] = [
  {
    id: 'pay-again',
    category: 'records',
    title: { en: 'Pay Again (Repeat Completed Payments)', bn: 'পুনরায় প্রদান (Pay Again)' },
    summary: {
      en: 'Clone safe fields from any Completed payment in History into a fresh transaction without modifying the original challan or certificate.',
      bn: 'ইতিহাস থেকে সম্পন্ন কোনো লেনদেনের তথ্য ব্যবহার করে মূল চালান অপরিবর্তিত রেখে নতুন পেমেন্ট শুরু করুন।',
    },
    routePath: '/history',
    routeLabel: { en: 'Open Payment History', bn: 'পেমেন্ট ইতিহাস খুলুন' },
    prerequisites: [
      { en: 'At least one Completed transaction in your active session or account history.', bn: 'বর্তমান সেশন বা অ্যাকাউন্ট ইতিহাসে অন্তত একটি সম্পন্ন (Completed) লেনদেন থাকা।' },
    ],
    fields: [
      { en: 'Pre-filled tax heads, amounts, optional remarks, Gift parties, or Travel itinerary (excluding verified secret passport digits).', bn: 'পূর্ববর্তী কর খাত, টাকার পরিমাণ, মন্তব্য, দানকর পক্ষসমূহ অথবা ভ্রমণ তথ্য।' },
    ],
    validations: [
      { en: 'Pay Again is hidden on Pending OTC records; historical non-current AYs require fresh explicit confirmation; Travel passports must be re-entered.', bn: 'বকেয়া OTC লেনদেনে Pay Again সক্রিয় নয়; পুরনো কর বর্ষ ও ভ্রমণ পাসপোর্ট পুনরায় নিশ্চিত করতে হয়।' },
    ],
    steps: [
      { en: 'Open Payment History (/history), find a Completed row, and click Pay Again.', bn: 'পেমেন্ট ইতিহাসে গিয়ে একটি সম্পন্ন লেনদেনের পাশে Pay Again বোতামে ক্লিক করুন।' },
      { en: 'Adjust amounts, remarks, AY confirmation, or re-enter passport numbers as prompted, then proceed to payment.', bn: 'প্রয়োজন অনুযায়ী তথ্য ও মন্তব্য হালনাগাদ করে নতুন পেমেন্ট সম্পন্ন করুন।' },
    ],
    expectedResults: [
      { en: 'Generates a brand-new transaction reference, challan, receipt, and Payment Certificate while keeping the earlier record intact.', bn: 'আগের রেকর্ড অক্ষত রেখে সম্পূর্ণ নতুন লেনদেন নম্বর, রসিদ ও পেমেন্ট সনদ তৈরি হয়।' },
    ],
    recovery: [
      { en: 'Cancelling an interrupted Pay Again session leaves zero duplicate records in History.', bn: 'মাঝপথে Pay Again বাতিল করলে ইতিহাসে কোনো ডুপ্লিকেট বা অসম্পূর্ণ লেনদেন তৈরি হয় না।' },
    ],
    keywords: ['pay again', 'repeat', 'clone', 'history', 'পুনরায় প্রদান', 'ইতিহাস'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'receipts',
    category: 'records',
    title: { en: 'Receipts, Deposit Slips & Record Lookup', bn: 'রসিদ, জমা স্লিপ ও রেকর্ড অনুসন্ধান' },
    summary: {
      en: 'Inspect itemized sample receipts, print/PDF output, pending OTC deposit slips, zero-tax assessments, and CSV exports.',
      bn: 'বিস্তারিত নমুনা রসিদ, প্রিন্ট/পিডিএফ ডাউনলোড, বকেয়া OTC স্লিপ, শূন্য-কর সারসংক্ষেপ এবং CSV ডাউনলোড পরিচালনা করুন।',
    },
    routePath: '/history',
    routeLabel: { en: 'View Payment History & Receipts', bn: 'রসিদ ও ইতিহাস দেখুন' },
    prerequisites: [
      { en: 'A completed or pending session transaction reference, challan number, or bank token.', bn: 'সম্পন্ন বা বকেয়া লেনদেন রেফারেন্স, চালান নম্বর বা ব্যাংক টোকেন।' },
    ],
    fields: [
      { en: 'Receipt details: Transaction Ref, Sample Challan No, Payment Channel, Payer & Recipient TINs, Head allocations, Remarks, and Status.', bn: 'রসিদের তথ্য: লেনদেন রেফারেন্স, নমুনা চালান, মাধ্যম, দাতা-প্রাপক, কর খাত, মন্তব্য ও অবস্থা।' },
    ],
    validations: [
      { en: 'Homepage search enforces 6–60 safe reference characters and stays fail-closed without live server verification.', bn: 'হোমপেজ অনুসন্ধানে ৬–৬০ অক্ষরের বৈধ রেফারেন্স যাচাই করা হয় এবং লাইভ সার্ভার না থাকলে বন্ধ থাকে।' },
    ],
    steps: [
      { en: 'Open Receipt from a payment success screen or History table row to view itemized allocations.', bn: 'পেমেন্ট সম্পন্ন পাতা বা ইতিহাস সারণি থেকে Receipt বোতামে ক্লিক করে বিবরণ দেখুন।' },
      { en: 'Click Print or Download PDF inside the Receipt modal, or filter History by date/head/status and Export CSV.', bn: 'রসিদ মডালে প্রিন্ট/পিডিএফ ডাউনলোড করুন অথবা তারিখ/খাত ফিল্টার করে CSV এক্সপোর্ট করুন।' },
    ],
    expectedResults: [
      { en: 'Pending OTC displays Deposit Slip (Pending Bank Confirmation); Zero-Tax Travel displays Not Issued (Zero-Tax Assessment).', bn: 'বকেয়া OTC-তে ব্যাংক জমা স্লিপ এবং ০–৫ বছর ভ্রমণ করে শূন্য-কর মূল্যায়ন প্রদর্শিত হয়।' },
    ],
    recovery: [
      { en: 'If a PDF export needs another attempt or you filtered out rows, click Reset in HistoryFiltersBar to restore all records.', bn: 'ফিল্টারের কারণে রেকর্ড না দেখালে রিসেট বোতামে ক্লিক করে পূর্ণ তালিকা ফিরিয়ে আনুন।' },
    ],
    keywords: ['receipt', 'challan', 'otc', 'deposit slip', 'pdf', 'csv', 'lookup', 'records', 'রসিদ', 'চালান', 'জমা স্লিপ'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'certificates',
    category: 'records',
    title: { en: 'Payment Certificates vs Tax Credit Certificates', bn: 'পেমেন্ট সনদ বনাম কর রেয়াত সনদ' },
    summary: {
      en: 'Understand the strict separation between automatic Combined Payment Certificates and official Tax Credit Certificates.',
      bn: 'প্রতিটি সম্পন্ন লেনদেনের সম্মিলিত পেমেন্ট সনদ এবং সরকারি কর রেয়াত সনদের মধ্যকার পার্থক্য ও ব্যবহার।',
    },
    routePath: '/certificates',
    routeLabel: { en: 'Open Certificates Page', bn: 'সনদসমূহ পাতায় যান' },
    prerequisites: [
      { en: 'A Completed transaction in your active session or signed-in account.', bn: 'বর্তমান সেশন বা অ্যাকাউন্টে অন্তত একটি সম্পন্ন লেনদেন।' },
    ],
    fields: [
      { en: 'Certificate ID (CERT-<transactionRef>), Transaction Ref, Challan No, AY summary, Payer/Recipients, and Total BDT.', bn: 'সনদ আইডি, লেনদেন নম্বর, নমুনা চালান, কর বর্ষ, করদাতা-প্রাপক এবং মোট টাকা।' },
    ],
    validations: [
      { en: 'Pending OTC or failed attempts never generate a Payment Certificate; official Tax Credit Certificates remain unavailable without live NBR ledger sync.', bn: 'বকেয়া OTC লেনদেনে কোনো সনদ তৈরি হয় না এবং লাইভ এনবিআর সংযোগ ছাড়া সরকারি কর রেয়াত সনদ জারি দেখানো হয় না।' },
    ],
    steps: [
      { en: 'Open Certificates (/certificates) or click Certificate on any Completed row or success screen.', bn: 'সনদ পাতায় যান অথবা সম্পন্ন লেনদেনের পাশে থাকা Certificate বোতামে ক্লিক করুন।' },
      { en: 'Inspect one combined document per batch and use View, Print, or Download PDF (supporting full Bengali Unicode).', bn: 'প্রতিটি লেনদেনের একক সম্মিলিত সনদ দেখুন, প্রিন্ট করুন বা বাংলাসহ পিডিএফ ডাউনলোড করুন।' },
    ],
    expectedResults: [
      { en: 'Outputs a single CERT-<transactionRef>.pdf file distinct from receipts with clear prototype labeling.', bn: 'রসিদ থেকে পৃথক ও স্পষ্ট প্রোটোটাইপ তথ্যসংবলিত CERT-<transactionRef>.pdf ডাউনলোড হয়।' },
    ],
    recovery: [
      { en: 'Closing and reopening History or Certificates always retrieves the same deterministic CERT reference without creating duplicates.', bn: 'পাতা পুনরায় খুললেও কোনো ডুপ্লিকেট ছাড়াই একই সনদ রেফারেন্স পাওয়া যায়।' },
    ],
    keywords: ['certificate', 'cert', 'tax credit', 'pdf', 'unicode', 'সনদ', 'কর রেয়াত', 'পেমেন্ট সনদ'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
];
