import type { AccountMockEvent, AppNotification } from '../types/tax';
import type { ScopedDomainData } from './scopedDomainTypes';

export const USER1_ACCOUNT_EVENTS: AccountMockEvent[] = [
  {
    id: 'evt-user1-circle-sync',
    ownerScope: 'acct_882349102384',
    sourceRef: 'EXT-2026-11042',
    eventType: 'jurisdiction_update',
    titleEn: 'Verified Jurisdiction & Circle Sync (EXT-2026-11042)',
    titleBn: 'যাচাইকৃত এখতিয়ার ও সার্কেল হালনাগাদ (EXT-2026-11042)',
    summaryEn: 'Tax Zone-05, Dhaka · Circle-112 (Company) verified on sample e-TIN profile.',
    summaryBn: 'কর অঞ্চল-০৫, ঢাকা · সার্কেল-১১২ (কোম্পানি) নমুনা ই-টিআইএন প্রোফাইলে যাচাইকৃত হয়েছে।',
    status: 'Verified',
    createdAt: '2026-08-14T09:30:00Z',
    targetRoute: '/profile',
  },
];

export const USER1_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-user1-ext1', ownerScope: 'acct_882349102384', kind: 'system',
    titleEn: 'Verified Jurisdiction & Circle Sync (EXT-2026-11042)',
    titleBn: 'যাচাইকৃত এখতিয়ার ও সার্কেল হালনাগাদ (EXT-2026-11042)',
    bodyEn: 'Tax Zone-05, Dhaka · Circle-112 (Company) verified on your e-TIN profile.',
    bodyBn: 'আপনার ই-টিআইএন প্রোফাইলে কর অঞ্চল-০৫, ঢাকা · সার্কেল-১১২ যাচাইকৃত হয়েছে।',
    createdAt: '2026-08-14T09:30:00Z', readAt: '2026-08-14T10:00:00Z',
    targetRoute: '/profile', targetRef: 'EXT-2026-11042',
  },
  {
    id: 'notif-user1-tx102', ownerScope: 'acct_882349102384', kind: 'payment',
    titleEn: 'Sample Payment Recorded (SOHO-2026-88342)',
    titleBn: 'নমুনা পেমেন্ট সংরক্ষিত হয়েছে (SOHO-2026-88342)',
    bodyEn: 'Gift Tax (দানকর) on behalf of Mrs. Fatema Begum (AY 2025-2026) — ৳ 12,500 via Nagad.',
    bodyBn: 'বেগম ফাতেমা বেগমের পক্ষে দানকর (কর বর্ষ ২০২৫-২০২৬) — ৳ ১২,৫০০ (নগদ) নমুনা রেকর্ড হয়েছে।',
    createdAt: '2026-05-02T14:15:00Z', readAt: '2026-05-02T15:00:00Z',
    targetRoute: '/history?ref=SOHO-2026-88342', targetRef: 'SOHO-2026-88342',
    amount: 12500, headLabel: '0130 · Gift Tax (দানকর)', assessmentYear: '2025-2026',
  },
  {
    id: 'notif-user1-tx101', ownerScope: 'acct_882349102384', kind: 'payment',
    titleEn: 'Sample Payment Recorded (SOHO-2026-98124)', titleBn: 'নমুনা পেমেন্ট সংরক্ষিত হয়েছে (SOHO-2026-98124)',
    bodyEn: 'Income Tax with Return (Individual) for AY 2025-2026 — ৳ 25,000 via bKash.',
    bodyBn: 'কর বর্ষ ২০২৫-২০২৬ এর জন্য রিটার্নসহ আয়কর (৳ ২৫,০০০, বিকাশ) নমুনা রেকর্ড হয়েছে।',
    createdAt: '2026-04-10T11:30:00Z', readAt: '2026-04-10T12:00:00Z',
    targetRoute: '/history?ref=SOHO-2026-98124', targetRef: 'SOHO-2026-98124',
    amount: 25000, headLabel: '0111 · Income Tax with Return', assessmentYear: '2025-2026',
  },
  {
    id: 'notif-user1-cor1', ownerScope: 'acct_882349102384', kind: 'correction',
    titleEn: 'Challan Correction Under Review (NBR-CHL-2026-881920)', titleBn: 'চালান সংশোধন আবেদন পর্যালোচনাধীন (NBR-CHL-2026-881920)',
    bodyEn: 'Assessment Year correction request is queued for Office review.',
    bodyBn: 'কর বর্ষ সংশোধনের আবেদনটি অফিস পর্যালোচনার জন্য প্রক্রিয়াধীন রয়েছে।',
    createdAt: '2026-04-12T09:00:00Z', targetRoute: '/corrections?ticketId=cor-1', targetRef: 'NBR-CHL-2026-881920',
  },
  {
    id: 'notif-user1-draft1', ownerScope: 'acct_882349102384', kind: 'draft',
    titleEn: 'Saved Tax Draft Pending Completion', titleBn: 'সংরক্ষিত কর খসড়া অসম্পূর্ণ রয়েছে',
    bodyEn: 'Advance Income Tax Q2 (AY 2026-2027 · ৳ 15,000) can be resumed anytime.',
    bodyBn: 'অগ্রিম আয়কর Q2 (কর বর্ষ ২০২৬-২০২৭ · ৳ ১৫,০০০) যেকোনো সময় পুনরায় শুরু করা যাবে।',
    createdAt: '2026-11-20T10:00:00Z', targetRoute: '/drafts?draftId=dr-1', targetRef: 'dr-1',
    amount: 15000, assessmentYear: '2026-2027',
  },
];

export const SECONDARY_SEED: ScopedDomainData = {
  beneficiaryLists: [{ id: 'list-sec-family', name: 'Family', createdAt: '2025-04-01' }],
  beneficiaries: [{
    id: 'b-sec-1', name: 'Karim Chowdhury', tin: '445566778899', relationship: 'Father',
    listId: 'list-sec-family', phone: '+8801911002233', createdAt: '2025-04-02',
  }],
  transactions: [{
    id: 'tx-sec-201', transactionRef: 'SOHO-2026-44109', taxpayerTin: '112233445566',
    taxpayerName: 'Tasnim Chowdhury', ownerScope: 'acct_112233445566', originMode: 'signed_in', category: 'advance_tax',
    items: [{
      headId: 'h2', headCode: '0112', headNameEn: 'Advance Income Tax (AIT)', headNameBn: 'অগ্রিম আয়কর (এআইটি)',
      assessmentYear: '2026-2027', amount: 18500, taxpayerTin: '112233445566', taxpayerName: 'Tasnim Chowdhury',
      category: 'advance_tax', remarks: 'Chattogram advance installment',
    }],
    totalAmount: 18500, paymentChannel: 'Nagad', status: 'Completed', createdAt: '2026-06-14T09:20:00Z',
    challanNumber: 'NBR-CHL-2026-339104', bankRef: 'NG-TRX-8841209',
  }],
  drafts: [{
    id: 'dr-sec-1', title: 'Advance Tax - Chattogram Q3', category: 'advance_tax',
    items: [{
      headId: 'h2', headCode: '0112', headNameEn: 'Advance Income Tax (AIT)', headNameBn: 'অগ্রিম আয়কর (এআইটি)',
      assessmentYear: '2026-2027', amount: 9500, taxpayerTin: '112233445566', taxpayerName: 'Tasnim Chowdhury',
      category: 'advance_tax', remarks: 'Q3 installment draft',
    }],
    updatedAt: '2026-11-22',
  }],
  corrections: [],
  unverifiedInquiries: [],
  supportTickets: [],
  unsolicitedReports: [],
  accountEvents: [],
  notifications: [
    {
      id: 'notif-user2-tx201', ownerScope: 'acct_112233445566', kind: 'payment',
      titleEn: 'Advance Tax Preview Recorded (SOHO-2026-44109)', titleBn: 'অগ্রিম কর প্রিভিউ সংরক্ষিত হয়েছে (SOHO-2026-44109)',
      bodyEn: 'Chattogram advance installment (৳ 18,500) recorded under your isolated account.',
      bodyBn: 'আপনার পৃথক অ্যাকাউন্টে চট্টগ্রাম অগ্রিম কিস্তি (৳ ১৮,৫০০) সংরক্ষিত হয়েছে।',
      createdAt: '2026-06-14T09:20:00Z', targetRoute: '/history?ref=SOHO-2026-44109', targetRef: 'SOHO-2026-44109',
      amount: 18500, headLabel: '0112 · Advance Income Tax', assessmentYear: '2026-2027',
    },
    {
      id: 'notif-user2-draft1', ownerScope: 'acct_112233445566', kind: 'draft',
      titleEn: 'Saved Draft Ready to Resume (Chattogram Q3)', titleBn: 'সংরক্ষিত খসড়া পুনরায় শুরু করতে প্রস্তুত',
      bodyEn: 'Advance Tax - Chattogram Q3 (৳ 9,500) is saved in your drafts.',
      bodyBn: 'অগ্রিম কর - চট্টগ্রাম Q3 (৳ ৯,৫০০) আপনার খসড়ায় সংরক্ষিত রয়েছে।',
      createdAt: '2026-11-22T08:30:00Z', targetRoute: '/drafts?draftId=dr-sec-1', targetRef: 'dr-sec-1',
      amount: 9500, assessmentYear: '2026-2027',
    },
  ],
};
