import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from './publicContentMeta';
import type { FaqCategoryId, GlossaryTermRecord } from './publicContentTypes';

export const PUBLIC_GLOSSARY_TERMS: readonly GlossaryTermRecord[] = [
  {
    id: 'term-tin',
    category: 'account',
    term: { en: 'Taxpayer Identification Number', bn: 'করদাতা শনাক্তকরণ নম্বর' },
    abbr: 'TIN',
    definition: {
      en: 'A 12-digit numeric taxpayer registration identifier used to attribute income tax payments, recipients, beneficiaries, and receipts.',
      bn: 'আয়কর পরিশোধ, প্রাপক, বেনিফিশিয়ারি ও রসিদ নির্ধারণে ব্যবহৃত ১২ ডিজিটের করদাতা নিবন্ধন নম্বর।',
    },
    exampleNote: { en: 'Demo logins accept sample 12-digit TINs or User IDs; masked in shared views by default.', bn: 'প্রদর্শনী পোর্টালে নমুনা ১২ ডিজিট টিআইএন ব্যবহৃত হয় এবং সাধারণভাবে আংশিক গোপন থাকে।' },
    relatedPath: '/login',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-ay',
    category: 'payments',
    term: { en: 'Assessment Year', bn: 'কর বর্ষ' },
    abbr: 'AY',
    definition: {
      en: 'The fiscal assessment cycle (such as 2026-2027) to which a tax payment applies. Non-current years require explicit user confirmation before adding.',
      bn: 'যে নির্ধারিত কর বছরের বিপরীতে কর পরিশোধ করা হয় (যেমন ২০২৬-২০২৭)। বর্তমান বছর ভিন্ন হলে পৃথক সম্মতি লাগে।',
    },
    relatedPath: '/all-taxes',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-payment-heads',
    category: 'payments',
    term: { en: 'Payment Heads & Economic Codes', bn: 'কর খাত ও অর্থনৈতিক কোড' },
    definition: {
      en: 'Structured NBR categories defining the legal nature of a payment—such as 0111 (Tax with Return), 0112 (Advance Tax), 0124 (Travel Tax), or 0130 (Gift Tax).',
      bn: 'কর প্রদানের ধরন নির্দেশকারী নির্ধারিত খাত ও কোড—যেমন ০১১১ (রিটার্ন কর), ০১১২ (অগ্রিম কর), ০১২৪ (ভ্রমণ কর), ০১৩০ (দানকর)।',
    },
    relatedPath: '/all-taxes',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-challan',
    category: 'records',
    term: { en: 'Challan / E-Challan', bn: 'চালান / ই-চালান' },
    definition: {
      en: 'The tax deposit voucher number identifying a tax remittance record. In this prototype, NBR-CHL-* identifiers are illustrative examples.',
      bn: 'কর জমার প্রমাণপত্র নম্বর। এই প্রোটোটাইপে NBR-CHL-* নম্বরসমূহ কেবল প্রদর্শনীমূলক নমুনা।',
    },
    relatedPath: '/history',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-pay-now',
    category: 'payments',
    term: { en: 'Pay Now (Digital Payment)', bn: 'Pay Now (তাৎক্ষণিক ডিজিটাল পেমেন্ট)' },
    definition: {
      en: 'Immediate electronic checkout channel supporting mobile wallets (bKash, Nagad, Rocket) and bank cards/transfers in the portal preview.',
      bn: 'মোবাইল ফিন্যান্সিয়াল সার্ভিস (বিকাশ, নগদ, রকেট) এবং কার্ড/অনলাইন ব্যাংকের মাধ্যমে তাৎক্ষণিক পরিশোধ মাধ্যম।',
    },
    relatedPath: '/all-taxes',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-otc',
    category: 'payments',
    term: { en: 'Over-the-Counter (OTC)', bn: 'ওটিসি (ব্যাংক কাউন্টার জমা)' },
    abbr: 'OTC',
    definition: {
      en: 'A bank branch deposit workflow that issues a Pending Deposit Slip. Payment status remains Pending until bank settlement confirmation.',
      bn: 'ব্যাংক শাখায় সরাসরি নগদ/চেক জমার জন্য বকেয়া জমা স্লিপ তৈরির পদ্ধতি; ব্যাংক নিশ্চিত না হওয়া পর্যন্ত অবস্থা Pending থাকে।',
    },
    relatedPath: '/history',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-payer',
    category: 'account',
    term: { en: 'Payer (Self / On Behalf Of / Donor)', bn: 'পরিশোধকারী (নিজ / পক্ষে / দাতা)' },
    definition: {
      en: 'The user initiating or funding the tax payment. In Gift Tax, the Donor receives tax credit attribution while paying Through the Donee.',
      bn: 'যিনি কর পরিশোধ প্রক্রিয়া সম্পন্ন করেন। দানকরে দাতা কর ক্রেডিট প্রাপক হিসেবে গণ্য হন।',
    },
    relatedPath: '/gift-tax',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-recipient',
    category: 'account',
    term: { en: 'Recipient / Beneficiary / Donee', bn: 'প্রাপক / বেনিফিশিয়ারি / গ্রহীতা' },
    definition: {
      en: 'The taxpayer TIN toward whose liability an allocation line is credited. Recipients view only their own line in Received Payments.',
      bn: 'যে করদাতার টিআইএনের অনুকূলে কর জমা বরাদ্দ করা হয়। প্রাপক প্রাপ্ত পেমেন্টে কেবল নিজস্ব অংশ দেখেন।',
    },
    relatedPath: '/beneficiaries',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-reconciliation',
    category: 'safety',
    term: { en: 'Reconciliation', bn: 'সমন্বয় (Reconciliation)' },
    definition: {
      en: 'Cross-checking submitted payment references, bank OTC deposit confirmations, combined batch allocations, and correction decisions against official treasury records.',
      bn: 'জমাকৃত লেনদেন রেফারেন্স, ব্যাংকের ওটিসি নিশ্চিতকরণ ও সংশোধনের তথ্য সরকারি কোষাগারের নথির সাথে মিলিয়ে দেখা।',
    },
    relatedPath: '/corrections',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-certificates',
    category: 'records',
    term: { en: 'Payment Certificate vs Tax Credit Certificate', bn: 'পেমেন্ট সনদ বনাম কর রেয়াত সনদ' },
    definition: {
      en: 'Payment Certificates summarize one completed transaction batch (CERT-*). Tax Credit Certificates attest statutory return credit after live NBR verification.',
      bn: 'পেমেন্ট সনদ লেনদেনের সম্মিলিত রসিদমূলক সনদ (CERT-*), আর কর রেয়াত সনদ হলো লাইভ এনবিআর যাচাইকৃত আয়কর ক্রেডিট প্রমাণপত্র।',
    },
    relatedPath: '/certificates',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
  {
    id: 'term-unsolicited',
    category: 'safety',
    term: { en: 'Unsolicited Payment Report', bn: 'অযাচিত পেমেন্ট রিপোর্ট' },
    definition: {
      en: 'A formal recipient notice flagging an unrecognized payment made to their TIN without modifying the original payer transaction.',
      bn: 'মূল লেনদেন অপরিবর্তিত রেখে প্রাপকের টিআইএনে আসা অপরিচিত কর জমা সম্পর্কে দাখিলকৃত রিপোর্ট।',
    },
    relatedPath: '/history?tab=received',
    version: CONTENT_VERSION,
    lastUpdated: CONTENT_LAST_UPDATED,
  },
];

export function filterGlossaryTerms(query: string, category: FaqCategoryId): GlossaryTermRecord[] {
  const normalized = query.trim().toLocaleLowerCase();
  return PUBLIC_GLOSSARY_TERMS.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!normalized) return true;
    const haystack = [
      item.term.en,
      item.term.bn,
      item.abbr ?? '',
      item.definition.en,
      item.definition.bn,
      item.exampleNote?.en ?? '',
      item.exampleNote?.bn ?? '',
    ]
      .join(' ')
      .toLocaleLowerCase();
    return haystack.includes(normalized);
  });
}
