import type { UserProfile } from '../types/tax';
import { INITIAL_USER } from './mockData';
import { V1_FIXTURE_ACCOUNT_SEEDS, V1_PRIMARY_CROSSWALKS, V1_PRIMARY_NAMES_BN } from './v1AccountFixtures';

export interface FirstLoginNotice {
  id: string;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  issuedAt: string;
}

export const ISOLATED_SECONDARY_USER: UserProfile = {
  tin: '112233445566',
  name: 'Tasnim Chowdhury',
  circle: 'Circle-019',
  zone: 'Tax Zone-02, Chattogram',
  email: 'tasnim@chattogram.org',
  phone: '+8801911223344',
  registeredDate: '2024-02-11',
  taxpayerType: 'Individual',
};

export interface DirectoryRecord {
  userId: string;
  password: string;
  nameBn: string;
  v1CrosswalkTin?: string;
  v1Role?: string;
  profile: UserProfile;
  notices: FirstLoginNotice[];
}

export const AUTHORIZED_DIRECTORY_RECORDS: readonly DirectoryRecord[] = [
  {
    userId: 'user1',
    password: 'user1',
    nameBn: V1_PRIMARY_NAMES_BN.user1,
    v1CrosswalkTin: V1_PRIMARY_CROSSWALKS.user1.v1Tin,
    v1Role: V1_PRIMARY_CROSSWALKS.user1.v1Role,
    profile: INITIAL_USER,
    notices: [
      {
        id: 'notice-welcome-2026',
        titleEn: 'First-Login Account Notice',
        titleBn: 'প্রথম লগইন অ্যাকাউন্ট বিজ্ঞপ্তি',
        bodyEn: 'You are viewing the citizen frontend preview. Combined Payment Certificates are available per completed transaction; Tax Credit Certificates require live NBR backend verification.',
        bodyBn: 'আপনি নাগরিক ফ্রন্টএন্ড প্রিভিউ দেখছেন। প্রতিটি সম্পন্ন লেনদেনের জন্য সম্মিলিত পেমেন্ট সনদ উপলব্ধ; কর রেয়াত সনদের জন্য এনবিআর ব্যাকএন্ড যাচাই প্রয়োজন।',
        issuedAt: '2026-11-27',
      },
      {
        id: 'notice-ay2526-review',
        titleEn: 'Verify Assessment Year & Contacts',
        titleBn: 'কর বর্ষ ও যোগাযোগ যাচাই করুন',
        bodyEn: 'Review your masked TIN profile and confirm beneficiary details before previewing any tax challan.',
        bodyBn: 'যেকোনো কর চালান প্রিভিউ করার আগে আপনার প্রোফাইল ও প্রাপকের তথ্য যাচাই করুন।',
        issuedAt: '2026-11-27',
      },
    ],
  },
  {
    userId: 'user2',
    password: 'user2',
    nameBn: V1_PRIMARY_NAMES_BN.user2,
    v1CrosswalkTin: V1_PRIMARY_CROSSWALKS.user2.v1Tin,
    v1Role: V1_PRIMARY_CROSSWALKS.user2.v1Role,
    profile: ISOLATED_SECONDARY_USER,
    notices: [
      {
        id: 'notice-tasnim-welcome',
        titleEn: 'Chattogram Zone Notice',
        titleBn: 'চট্টগ্রাম অঞ্চল বিজ্ঞপ্তি',
        bodyEn: 'Signed in under isolated taxpayer identity Tasnim Chowdhury. No data from other sample profiles is merged.',
        bodyBn: 'পৃথক করদাতা তাসনিম চৌধুরী হিসেবে সাইন-ইন সম্পন্ন হয়েছে। অন্য কোনো প্রোফাইলের তথ্য যুক্ত হয়নি।',
        issuedAt: '2026-11-27',
      },
    ],
  },
  ...V1_FIXTURE_ACCOUNT_SEEDS.map((seed) => {
    const tinStr = String(882349102400 + seed.n).padStart(12, '0');
    return {
      userId: `user${seed.n}`,
      password: `user${seed.n}`,
      nameBn: seed.nameBn,
      v1CrosswalkTin: seed.v1CrosswalkTin,
      v1Role: seed.v1Role,
      profile: {
        tin: tinStr,
        name: seed.name,
        circle: seed.taxCircle,
        zone: seed.zone,
        email: seed.email,
        phone: `+8801711${String(seed.n).padStart(6, '0')}`,
        registeredDate: '2024-01-15',
        taxpayerType: seed.taxpayerType,
      } as UserProfile,
      notices: [
        {
          id: `notice-user${seed.n}-welcome`,
          titleEn: `${seed.name} · Account Notice`,
          titleBn: `${seed.nameBn} · অ্যাকাউন্ট বিজ্ঞপ্তি`,
          bodyEn: `Signed in under isolated demo identity ${seed.name} (user${seed.n}). No data from other sample profiles is merged.`,
          bodyBn: `পৃথক ডেমো করদাতা ${seed.nameBn} (user${seed.n}) হিসেবে সাইন-ইন সম্পন্ন হয়েছে। অন্য কোনো প্রোফাইলের তথ্য যুক্ত হয়নি।`,
          issuedAt: '2026-11-27',
        },
      ],
    };
  }),
];

function translateZoneToBn(zone: string): string {
  switch (zone) {
    case 'Tax Zone-01, Dhaka':
      return 'কর অঞ্চল-০১, ঢাকা';
    case 'Tax Zone-02, Chattogram':
      return 'কর অঞ্চল-০২, চট্টগ্রাম';
    case 'Tax Zone-03, Chattogram':
      return 'কর অঞ্চল-০৩, চট্টগ্রাম';
    case 'Tax Zone-04, Dhaka':
      return 'কর অঞ্চল-০৪, ঢাকা';
    case 'Tax Zone-05, Dhaka':
      return 'কর অঞ্চল-০৫, ঢাকা';
    default:
      return zone;
  }
}

export function getAllApprovedAccounts(isBn = false) {
  return AUTHORIZED_DIRECTORY_RECORDS.map((r) => {
    const zoneBn = translateZoneToBn(r.profile.zone);
    const localizedZone = isBn ? zoneBn : r.profile.zone;
    const displayName = isBn ? r.nameBn : r.profile.name;
    const crosswalk = r.v1CrosswalkTin ?? '';
    const v1Crosswalk = V1_PRIMARY_CROSSWALKS[r.userId];
    const extraCrosswalkKeywords = v1Crosswalk ? `${v1Crosswalk.v1NameEn} ${v1Crosswalk.v1NameBn} ${v1Crosswalk.taxCircle}` : '';
    return {
      value: r.userId,
      label: `${r.userId} — ${displayName} (${r.profile.tin})`,
      code: r.profile.tin,
      secondary: isBn ? `সার্কেল: ${r.profile.circle} · ${zoneBn}` : `${r.profile.circle} · ${r.profile.zone}`,
      group: localizedZone,
      keywords: `${r.userId} ${r.profile.name} ${r.nameBn} ${r.profile.tin} ${crosswalk} ${r.v1Role ?? ''} ${r.profile.circle} ${r.profile.zone} ${zoneBn} ${r.profile.taxpayerType} ${extraCrosswalkKeywords}`.trim(),
    };
  });
}
