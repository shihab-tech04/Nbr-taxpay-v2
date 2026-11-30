import type { TaxpayerType } from '../types/tax';

export interface V1FixtureAccountSeed {
  n: number;
  v1CrosswalkTin: string;
  v1Role: 'WITHHOLDING_AGENT' | 'TAXPAYER_INDIVIDUAL' | 'TAXPAYER_CORPORATE';
  taxCircle: string;
  name: string;
  nameBn: string;
  taxpayerType: TaxpayerType;
  zone: string;
  email: string;
}

export const V1_PRIMARY_NAMES_BN: Record<string, string> = {
  user1: 'মো. রফিকুল ইসলাম',
  user2: 'তাসনিম চৌধুরী',
};

export const V1_PRIMARY_CROSSWALKS: Record<string, { v1Tin: string; v1NameEn: string; v1NameBn: string; v1Role: string; taxCircle: string }> = {
  user1: { v1Tin: '1111111111111', v1NameEn: 'Md. Arif Rahman', v1NameBn: 'মো. আরিফ রহমান', v1Role: 'TAXPAYER_INDIVIDUAL', taxCircle: 'circle-1' },
  user2: { v1Tin: '2222222222222', v1NameEn: 'Meghna Trading Ltd.', v1NameBn: 'মেঘনা ট্রেডিং লিমিটেড', v1Role: 'TAXPAYER_CORPORATE', taxCircle: 'circle-2' },
};

const NAMED_V1_SEEDS: readonly V1FixtureAccountSeed[] = [
  { n: 3, v1CrosswalkTin: '3333333333333', v1Role: 'WITHHOLDING_AGENT', taxCircle: 'circle-3', name: 'Rupali Textiles Ltd.', nameBn: 'রূপালী টেক্সটাইলস লিমিটেড', taxpayerType: 'Company', zone: 'Tax Zone-05, Dhaka', email: 'user3@taxpay-demo.org.bd' },
  { n: 4, v1CrosswalkTin: '4444444444444', v1Role: 'TAXPAYER_INDIVIDUAL', taxCircle: 'circle-4', name: 'Nusrat Jahan', nameBn: 'নুসরাত জাহান', taxpayerType: 'Individual', zone: 'Tax Zone-01, Dhaka', email: 'user4@taxpay-demo.org.bd' },
  { n: 5, v1CrosswalkTin: '5555555555555', v1Role: 'TAXPAYER_INDIVIDUAL', taxCircle: 'circle-5', name: 'Mahmud Hasan', nameBn: 'মাহমুদ হাসান', taxpayerType: 'Individual', zone: 'Tax Zone-02, Chattogram', email: 'user5@taxpay-demo.org.bd' },
  { n: 6, v1CrosswalkTin: '6666666666666', v1Role: 'TAXPAYER_INDIVIDUAL', taxCircle: 'circle-6', name: 'Farzana Akter', nameBn: 'ফারজানা আক্তার', taxpayerType: 'Individual', zone: 'Tax Zone-03, Chattogram', email: 'user6@taxpay-demo.org.bd' },
  { n: 7, v1CrosswalkTin: '7777777777777', v1Role: 'TAXPAYER_INDIVIDUAL', taxCircle: 'circle-7', name: 'Sadia Islam', nameBn: 'সাদিয়া ইসলাম', taxpayerType: 'Individual', zone: 'Tax Zone-04, Dhaka', email: 'user7@taxpay-demo.org.bd' },
  { n: 8, v1CrosswalkTin: '8888888888888', v1Role: 'TAXPAYER_INDIVIDUAL', taxCircle: 'circle-8', name: 'Tanvir Ahmed', nameBn: 'তানভীর আহমেদ', taxpayerType: 'Individual', zone: 'Tax Zone-01, Dhaka', email: 'user8@taxpay-demo.org.bd' },
  { n: 9, v1CrosswalkTin: '9999999999999', v1Role: 'TAXPAYER_INDIVIDUAL', taxCircle: 'circle-9', name: 'Imran Hossain', nameBn: 'ইমরান হোসেন', taxpayerType: 'Individual', zone: 'Tax Zone-02, Chattogram', email: 'user9@taxpay-demo.org.bd' },
  { n: 10, v1CrosswalkTin: '1010101010101', v1Role: 'TAXPAYER_INDIVIDUAL', taxCircle: 'circle-10', name: 'Shaila Parvin', nameBn: 'শায়লা পারভীন', taxpayerType: 'Individual', zone: 'Tax Zone-03, Chattogram', email: 'user10@taxpay-demo.org.bd' },
];

const WITHHOLDING_AGENT_NUMS = new Set([14, 21, 28]);
const CORPORATE_NUMS = new Set([15, 20, 25, 30]);
const ZONES = ['Tax Zone-01, Dhaka', 'Tax Zone-02, Chattogram', 'Tax Zone-03, Chattogram', 'Tax Zone-04, Dhaka', 'Tax Zone-05, Dhaka'] as const;

const GENERATED_V1_SEEDS: readonly V1FixtureAccountSeed[] = Array.from({ length: 20 }, (_, idx) => {
  const n = idx + 11;
  const v1Role: V1FixtureAccountSeed['v1Role'] = WITHHOLDING_AGENT_NUMS.has(n)
    ? 'WITHHOLDING_AGENT'
    : CORPORATE_NUMS.has(n)
      ? 'TAXPAYER_CORPORATE'
      : 'TAXPAYER_INDIVIDUAL';
  return {
    n,
    v1CrosswalkTin: `90000000000${n}`,
    v1Role,
    taxCircle: `circle-${n}`,
    name: `Taxpayer Account ${n}`,
    nameBn: `করদাতা অ্যাকাউন্ট ${n}`,
    taxpayerType: v1Role === 'TAXPAYER_INDIVIDUAL' ? 'Individual' : 'Company',
    zone: ZONES[(n - 1) % ZONES.length],
    email: `user${n}@taxpay-demo.org.bd`,
  };
});

export const V1_FIXTURE_ACCOUNT_SEEDS: readonly V1FixtureAccountSeed[] = [
  ...NAMED_V1_SEEDS,
  ...GENERATED_V1_SEEDS,
];
