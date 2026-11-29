import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from './publicContentMeta';
import type { FaqCategoryId, FaqRecord, LocalizedText } from './publicContentTypes';

export const FAQ_CATEGORY_LABELS: ReadonlyArray<{ id: FaqCategoryId; label: LocalizedText }> = [
  { id: 'all', label: { en: 'All Topics', bn: 'সকল বিষয়' } },
  { id: 'payments', label: { en: 'Tax Payments', bn: 'কর পরিশোধ' } },
  { id: 'records', label: { en: 'Receipts & Certificates', bn: 'রসিদ ও সনদ' } },
  { id: 'account', label: { en: 'Guest & Accounts', bn: 'অতিথি ও অ্যাকাউন্ট' } },
  { id: 'safety', label: { en: 'Safety & Boundaries', bn: 'নিরাপত্তা ও সীমাবদ্ধতা' } },
];

export const PUBLIC_FAQS: readonly FaqRecord[] = [
  {
    id: 'faq-return-vs-other',
    category: 'payments',
    question: {
      en: 'Why cannot Tax with Return (0111) be mixed with other payment heads?',
      bn: 'রিটার্ন সহ আয়কর (০১১১) কেন অন্যান্য কর খাতের সাথে একত্রে দেওয়া যায় না?',
    },
    answer: {
      en: 'Tax with Return (0111) is isolated per taxpayer and Assessment Year. Non-Return heads (Advance Tax, Tax against Demand, Penalty, Source Tax, Tribunal, Others) can be combined in one challan.',
      bn: 'রিটার্ন সহ আয়কর (০১১১) প্রতিটি করদাতা ও কর বর্ষের জন্য স্বতন্ত্র। তবে অগ্রিম কর, বকেয়া, জরিমানা ও উৎসে করসহ অন্যান্য খাত এক চালানে যুক্ত করা যায়।',
    },
    relatedPath: '/all-taxes',
    relatedLabel: { en: 'Go to All Tax Payments', bn: 'সকল কর প্রদান পাতায় যান' },
    keywords: ['0111', 'return', 'combine', 'head', 'ay', 'রিটার্ন', 'খাত'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'faq-guest-access',
    category: 'account',
    question: {
      en: 'Can I make a tax payment without signing in first?',
      bn: 'সাইন ইন না করে কি কর পরিশোধ করা যায়?',
    },
    answer: {
      en: 'Yes. All Tax Payments, Travel Tax, and Gift Tax support Walk-In (guest) checkout. Signed-in accounts later verify ownership to claim walk-in payments in History.',
      bn: 'হ্যাঁ। সকল কর, ভ্রমণ কর এবং দানকর অতিথি (ওয়াক-ইন) হিসেবে সাইন ইন ছাড়াই পরিশোধ করা যায়। পরে সাইন ইন করে ইতিহাসে মালিকানা যাচাই সাপেক্ষে দাবি করা যায়।',
    },
    relatedPath: '/all-taxes',
    relatedLabel: { en: 'Pay as Guest', bn: 'অতিথি হিসেবে পরিশোধ করুন' },
    keywords: ['guest', 'walk-in', 'login', 'claim', 'অতিথি', 'সাইন ইন'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'faq-travel-age-port',
    category: 'payments',
    question: {
      en: 'How does Travel Tax compute passenger age and handle medical referrals?',
      bn: 'ভ্রমণ করে যাত্রীর বয়স ও চিকিৎসা অব্যাহতির বিষয়টি কীভাবে কাজ করে?',
    },
    answer: {
      en: 'Age is calculated strictly on the planned travel date. Passengers aged 0–5 produce a Zero-Tax Assessment without a paid challan. Medical referrals show port-handling notice and never auto-grant exemption.',
      bn: 'নির্ধারিত ভ্রমণের তারিখের ভিত্তিতে বয়স হিসাব হয়। ০–৫ বছর বয়সী যাত্রীতে শূন্য-কর মূল্যায়ন দেখায়। চিকিৎসা অব্যাহতি বন্দর পর্যায়ে নথি যাচাই সাপেক্ষ।',
    },
    relatedPath: '/travel-tax',
    relatedLabel: { en: 'Open Travel Tax', bn: 'ভ্রমণ কর খুলুন' },
    keywords: ['travel', 'age', 'medical', 'zero tax', 'port', 'ভ্রমণ', 'বয়স'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'faq-gift-attribution',
    category: 'payments',
    question: {
      en: 'In Gift Tax, who receives Tax Credit attribution?',
      bn: 'দানকর পরিশোধে কর ক্রেডিট কার নামে যুক্ত হয়?',
    },
    answer: {
      en: 'The Donor TIN is recorded as On Behalf Of (Tax Credit attribution), while the Donee TIN is recorded as Through alongside the mandatory Donor–Donee relationship.',
      bn: 'দাতার টিআইএন কর ক্রেডিট (On Behalf Of) হিসেবে এবং গ্রহীতার টিআইএন মাধ্যম (Through) হিসেবে সম্পর্কসহ নথিভুক্ত হয়।',
    },
    relatedPath: '/gift-tax',
    relatedLabel: { en: 'Open Gift Tax', bn: 'দানকর খুলুন' },
    keywords: ['gift', 'donor', 'donee', 'credit', 'দানকর', 'দাতা'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'faq-otc-vs-pay-now',
    category: 'payments',
    question: {
      en: 'What is the difference between Pay Now and OTC Bank Counter?',
      bn: 'Pay Now এবং OTC (ব্যাংক কাউন্টার) মাধ্যমের মধ্যে পার্থক্য কী?',
    },
    answer: {
      en: 'Pay Now records a Completed prototype payment immediately (with Payment Certificate), whereas OTC saves a Pending Deposit Slip awaiting bank confirmation before any certificate is issued.',
      bn: 'Pay Now তাৎক্ষণিক সম্পন্ন পেমেন্ট ও সনদ দেখায়; আর OTC ব্যাংক কাউন্টারে জমার জন্য বকেয়া (Pending) স্লিপ তৈরি করে এবং ব্যাংক নিশ্চিত না হওয়া পর্যন্ত সনদ দেয় না।',
    },
    relatedPath: '/history',
    relatedLabel: { en: 'Open Payment History', bn: 'পেমেন্ট ইতিহাস দেখুন' },
    keywords: ['otc', 'pay now', 'bank', 'pending', 'deposit slip', 'ব্যাংক'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'faq-payment-vs-credit-cert',
    category: 'records',
    question: {
      en: 'What is the difference between Payment Certificates and Tax Credit Certificates?',
      bn: 'পেমেন্ট সনদ এবং কর রেয়াত সনদের মধ্যে পার্থক্য কী?',
    },
    answer: {
      en: 'A Combined Payment Certificate (CERT-...) summarizes a completed portal transaction. Official Tax Credit Certificates require connected live NBR verification ledger data and remain unavailable in this prototype.',
      bn: 'পেমেন্ট সনদ (CERT-...) একটি সম্পন্ন লেনদেনের সম্মিলিত প্রমাণপত্র। সরকারি কর রেয়াত সনদের জন্য সরাসরি এনবিআর যাচাইকরণ সার্ভার প্রয়োজন যা এই প্রোটোটাইপে সক্রিয় নয়।',
    },
    relatedPath: '/certificates',
    relatedLabel: { en: 'Open Certificates', bn: 'সনদ পাতা দেখুন' },
    keywords: ['certificate', 'tax credit', 'cert', 'সনদ', 'রেয়াত'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'faq-pay-again-drafts',
    category: 'records',
    question: {
      en: 'Does Pay Again or Draft Resume change my earlier receipt?',
      bn: 'Pay Again বা খসড়া পুনরায় চালু করলে আগের রসিদ কি বদলে যায়?',
    },
    answer: {
      en: 'No. Earlier completed transactions and certificates remain immutable. Pay Again starts a separate copy and requires reconfirmation of non-current AYs and passport digits.',
      bn: 'না। পূর্বের সম্পন্ন লেনদেন ও সনদ অপরিবর্তিত থাকে। Pay Again আলাদা একটি নতুন কপি তৈরি করে এবং পুরনো কর বর্ষ বা পাসপোর্ট পুনরায় যাচাই চায়।',
    },
    relatedPath: '/drafts',
    relatedLabel: { en: 'Open Saved Drafts', bn: 'খসড়া দেখুন' },
    keywords: ['pay again', 'draft', 'immutable', 'পুনরায়', 'খসড়া'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'faq-corrections-unsolicited',
    category: 'records',
    question: {
      en: 'How do Challan Corrections differ from Unsolicited Payment Reports?',
      bn: 'চালান সংশোধন এবং অযাচিত পেমেন্ট রিপোর্টের পার্থক্য কী?',
    },
    answer: {
      en: 'Payers use Corrections (/corrections) to request TIN/AY/Head/Amount fixes on their own completed challans. Recipients use Received Payments (/history?tab=received) to report unrecognized payments sent to their TIN.',
      bn: 'পরিশোধকারী নিজস্ব সম্পন্ন চালানের ভুল সংশোধনের জন্য /corrections ব্যবহার করেন। আর প্রাপক নিজের টিআইএনে আসা অজানা পেমেন্ট রিপোর্ট করতে প্রাপ্ত পেমেন্ট ট্যাব ব্যবহার করেন।',
    },
    relatedPath: '/corrections',
    relatedLabel: { en: 'Open Corrections', bn: 'সংশোধন পাতায় যান' },
    keywords: ['correction', 'unsolicited', 'received', 'সংশোধন', 'অযাচিত'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'faq-sample-boundaries',
    category: 'safety',
    question: {
      en: 'Does this prototype process real money or official NBR challans?',
      bn: 'এই প্রোটোটাইপে কি আসল টাকা পরিশোধ বা সরকারি চালান ইস্যু হয়?',
    },
    answer: {
      en: 'No. All directory lookups, challans, receipts, and certificates in this frontend UI are illustrative demonstration records stored locally without official settlement or statutory effect.',
      bn: 'না। এই প্রদর্শনী পোর্টালের সকল টিআইএন অনুসন্ধান, চালান, রসিদ ও সনদ শুধুমাত্র প্রদর্শনীমূলক নমুনা; এখানে কোনো বাস্তব আর্থিক লেনদেন বা সরকারি অনুমোদন হয় না।',
    },
    relatedPath: '/legal',
    relatedLabel: { en: 'Read Legal & Demo Scope', bn: 'আইনি ও প্রদর্শনী সীমাবদ্ধতা পড়ুন' },
    keywords: ['prototype', 'demo', 'settlement', 'official', 'প্রদর্শনী', 'আসল'],
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
];

export function filterFaqItems(query: string, category: FaqCategoryId): FaqRecord[] {
  const normalized = query.trim().toLocaleLowerCase();
  return PUBLIC_FAQS.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!normalized) return true;
    const haystack = [
      item.question.en,
      item.question.bn,
      item.answer.en,
      item.answer.bn,
      ...item.keywords,
    ]
      .join(' ')
      .toLocaleLowerCase();
    return haystack.includes(normalized);
  });
}
