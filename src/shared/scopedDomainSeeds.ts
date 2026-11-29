import { INITIAL_BENEFICIARIES, INITIAL_BENEFICIARY_LISTS, INITIAL_CORRECTIONS, INITIAL_DRAFTS, INITIAL_SUPPORT, INITIAL_TRANSACTIONS } from './mockData';
import { SECONDARY_SEED, USER1_ACCOUNT_EVENTS, USER1_NOTIFICATIONS } from './scopedAccountFixtures';
import type { ScopedDomainData } from './scopedDomainTypes';

export type { ScopedDomainData };

export const EMPTY_WALKIN_DATA: ScopedDomainData = {
  beneficiaryLists: [],
  beneficiaries: [],
  transactions: [],
  drafts: [],
  corrections: [],
  unverifiedInquiries: [],
  supportTickets: [],
  notifications: [],
  unsolicitedReports: [],
  accountEvents: [],
};

const THIRD_PARTY_PAYER_SEED: ScopedDomainData = {
  ...EMPTY_WALKIN_DATA,
  transactions: [
    {
      id: 'tx-third-301', transactionRef: 'SOHO-2026-66201', taxpayerTin: '445566778899', taxpayerName: 'Karim Chowdhury',
      ownerScope: 'acct_445566778899', originMode: 'signed_in', category: 'advance_tax',
      items: [
        { headId: 'h2', headCode: '0112', headNameEn: 'Advance Income Tax (AIT)', headNameBn: 'অগ্রিম আয়কর (এআইটি)', assessmentYear: '2026-2027', amount: 8500, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', category: 'advance_tax', remarks: 'Consulting AIT allocation' },
        { headId: 'h2', headCode: '0112', headNameEn: 'Advance Income Tax (AIT)', headNameBn: 'অগ্রিম আয়কর (এআইটি)', assessmentYear: '2026-2027', amount: 6000, taxpayerTin: '112233445566', taxpayerName: 'Tasnim Chowdhury', category: 'advance_tax', remarks: 'Joint advisory AIT share' },
        { headId: 'h4', headCode: '0114', headNameEn: 'Tax Penalty & Late Surcharge', headNameBn: 'কর জরিমানা ও বিলম্ব সারচার্জ', assessmentYear: '2025-2026', amount: 4000, taxpayerTin: '556677889900', taxpayerName: 'Farhana Rahman', category: 'penalty', remarks: 'Separate third-party allocation' },
      ],
      totalAmount: 18500, paymentChannel: 'CityBank', status: 'Completed', createdAt: '2026-07-18T10:30:00Z',
      challanNumber: 'NBR-CHL-2026-662010', bankRef: 'CB-TRX-662011',
    },
    {
      id: 'tx-third-302', transactionRef: 'SOHO-2026-66202', taxpayerTin: '445566778899', taxpayerName: 'Karim Chowdhury',
      ownerScope: 'acct_445566778899', originMode: 'signed_in', category: 'advance_tax',
      items: [
        { headId: 'h2', headCode: '0112', headNameEn: 'Advance Income Tax (AIT)', headNameBn: 'অগ্রিম আয়কর (এআইটি)', assessmentYear: '2026-2027', amount: 3200, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', category: 'advance_tax', remarks: 'Pending installment' },
      ],
      totalAmount: 3200, paymentChannel: 'bKash', status: 'Pending', createdAt: '2026-07-19T10:30:00Z',
      challanNumber: 'NBR-CHL-2026-662011', bankRef: 'BK-TRX-662012',
    },
  ],
};

const MOCK_SAMPLE_SCOPES = [
  'acct_882349102384',
  'acct_112233445566',
  'acct_445566778899',
  'walkin',
] as const;

export function listMockSampleSourceScopes(excludeScope?: string): string[] {
  return MOCK_SAMPLE_SCOPES.filter((scope) => scope !== excludeScope);
}

export function getSeedForScope(scope: string, isPreview = false): ScopedDomainData {
  if (isPreview) return { ...EMPTY_WALKIN_DATA };
  if (scope === 'acct_882349102384') {
    return {
      beneficiaryLists: [...INITIAL_BENEFICIARY_LISTS],
      beneficiaries: [...INITIAL_BENEFICIARIES],
      transactions: [...INITIAL_TRANSACTIONS],
      drafts: [...INITIAL_DRAFTS],
      corrections: [...INITIAL_CORRECTIONS],
      unverifiedInquiries: [],
      supportTickets: [...INITIAL_SUPPORT],
      notifications: [...USER1_NOTIFICATIONS],
      unsolicitedReports: [],
      accountEvents: [...USER1_ACCOUNT_EVENTS],
    };
  }
  if (scope === 'acct_112233445566') {
    return {
      beneficiaryLists: [...SECONDARY_SEED.beneficiaryLists],
      beneficiaries: [...SECONDARY_SEED.beneficiaries],
      transactions: [...SECONDARY_SEED.transactions],
      drafts: [...SECONDARY_SEED.drafts],
      corrections: [...SECONDARY_SEED.corrections],
      unverifiedInquiries: [],
      supportTickets: [...SECONDARY_SEED.supportTickets],
      notifications: [...SECONDARY_SEED.notifications],
      unsolicitedReports: [],
      accountEvents: [...(SECONDARY_SEED.accountEvents ?? [])],
    };
  }
  if (scope === 'acct_445566778899') {
    return {
      ...EMPTY_WALKIN_DATA,
      transactions: [...THIRD_PARTY_PAYER_SEED.transactions],
    };
  }
  return { ...EMPTY_WALKIN_DATA };
}
