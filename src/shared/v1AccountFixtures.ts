import type { TaxpayerType } from '../types/tax';

export interface V1FixtureAccountSeed {
  n: number;
  v1CrosswalkTin: string;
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

export const V1_FIXTURE_ACCOUNT_SEEDS: readonly V1FixtureAccountSeed[] = [
  { n: 3, v1CrosswalkTin: '992384102938', name: 'Mrs. Fatema Begum', nameBn: 'মিসেস ফাতেমা বেগম', taxpayerType: 'Individual', zone: 'Tax Zone-01, Dhaka', email: 'fatema.begum@citizen-demo.org.bd' },
  { n: 4, v1CrosswalkTin: '773492019283', name: 'Tanvir Islam', nameBn: 'তানভীর ইসলাম', taxpayerType: 'Individual', zone: 'Tax Zone-03, Chattogram', email: 'tanvir.islam@citizen-demo.org.bd' },
  { n: 5, v1CrosswalkTin: '112938475601', name: 'GreenCorp Ltd.', nameBn: 'গ্রিনকর্প লিমিটেড', taxpayerType: 'Company', zone: 'Tax Zone-05, Dhaka', email: 'accounts@greencorp-demo.org.bd' },
  { n: 6, v1CrosswalkTin: '445566778899', name: 'Karim Chowdhury', nameBn: 'করিম চৌধুরী', taxpayerType: 'Individual', zone: 'Tax Zone-02, Chattogram', email: 'karim.chowdhury@citizen-demo.org.bd' },
  { n: 7, v1CrosswalkTin: '556677889900', name: 'Farhana Rahman', nameBn: 'ফারহানা রহমান', taxpayerType: 'Individual', zone: 'Tax Zone-01, Dhaka', email: 'farhana.rahman@citizen-demo.org.bd' },
  { n: 8, v1CrosswalkTin: '214365870912', name: 'Nusrat Jahan', nameBn: 'নুসরাত জাহান', taxpayerType: 'Individual', zone: 'Tax Zone-04, Dhaka', email: 'nusrat.jahan@citizen-demo.org.bd' },
  { n: 9, v1CrosswalkTin: '325476981023', name: 'BanglaTech Solutions Ltd.', nameBn: 'বাংলাটেক সলিউশনস লিমিটেড', taxpayerType: 'Company', zone: 'Tax Zone-05, Dhaka', email: 'tax@banglatech-demo.org.bd' },
  { n: 10, v1CrosswalkTin: '436587092134', name: 'Mahmudul Hasan', nameBn: 'মাহমুদুল হাসান', taxpayerType: 'Individual', zone: 'Tax Zone-01, Dhaka', email: 'mahmudul.hasan@citizen-demo.org.bd' },
  { n: 11, v1CrosswalkTin: '547698103245', name: 'Sadia Afrin', nameBn: 'সাদিয়া আফরিন', taxpayerType: 'Individual', zone: 'Tax Zone-03, Chattogram', email: 'sadia.afrin@citizen-demo.org.bd' },
  { n: 12, v1CrosswalkTin: '658709214356', name: 'Delta Textile Mills', nameBn: 'ডেল্টা টেক্সটাইল মিলস', taxpayerType: 'Company', zone: 'Tax Zone-02, Chattogram', email: 'finance@deltatex-demo.org.bd' },
  { n: 13, v1CrosswalkTin: '769810325467', name: 'Kamrul Hasan & Associates', nameBn: 'কামরুল হাসান অ্যান্ড অ্যাসোসিয়েটস', taxpayerType: 'Firm', zone: 'Tax Zone-01, Dhaka', email: 'tax@kamrul-associates.org.bd' },
  { n: 14, v1CrosswalkTin: '870921436578', name: 'Tasnim Tabassum', nameBn: 'তাসনিম তাবাসসুম', taxpayerType: 'Individual', zone: 'Tax Zone-04, Dhaka', email: 'tasnim.tabassum@citizen-demo.org.bd' },
  { n: 15, v1CrosswalkTin: '981032547689', name: 'Anisur Rahman', nameBn: 'আনিসুর রহমান', taxpayerType: 'Individual', zone: 'Tax Zone-03, Chattogram', email: 'anisur.rahman@citizen-demo.org.bd' },
  { n: 16, v1CrosswalkTin: '102938475610', name: 'Padma Agro Industries', nameBn: 'পদ্মা এগ্রো ইন্ডাস্ট্রিজ', taxpayerType: 'Company', zone: 'Tax Zone-05, Dhaka', email: 'accounts@padmaagro-demo.org.bd' },
  { n: 17, v1CrosswalkTin: '203948576121', name: 'Sharmin Akter', nameBn: 'শারমিন আক্তার', taxpayerType: 'Individual', zone: 'Tax Zone-01, Dhaka', email: 'sharmin.akter@citizen-demo.org.bd' },
  { n: 18, v1CrosswalkTin: '304958671232', name: 'Mehedi Hasan', nameBn: 'মেহেদী হাসান', taxpayerType: 'Individual', zone: 'Tax Zone-02, Chattogram', email: 'mehedi.hasan@citizen-demo.org.bd' },
  { n: 19, v1CrosswalkTin: '405968712343', name: 'Nadia Sultana', nameBn: 'নাদিয়া সুলতানা', taxpayerType: 'Individual', zone: 'Tax Zone-04, Dhaka', email: 'nadia.sultana@citizen-demo.org.bd' },
  { n: 20, v1CrosswalkTin: '506978123454', name: 'Apex Engineering Works', nameBn: 'এপেক্স ইঞ্জিনিয়ারিং ওয়ার্কস', taxpayerType: 'Firm', zone: 'Tax Zone-05, Dhaka', email: 'billing@apexeng-demo.org.bd' },
  { n: 21, v1CrosswalkTin: '607981234565', name: 'Rezaul Karim', nameBn: 'রেজাউল করিম', taxpayerType: 'Individual', zone: 'Tax Zone-03, Chattogram', email: 'rezaul.karim@citizen-demo.org.bd' },
  { n: 22, v1CrosswalkTin: '708912345676', name: 'Shamima Nasrin', nameBn: 'শামীমা নাসরিন', taxpayerType: 'Individual', zone: 'Tax Zone-01, Dhaka', email: 'shamima.nasrin@citizen-demo.org.bd' },
  { n: 23, v1CrosswalkTin: '809123456787', name: 'Dhaka Cold Storage Ltd.', nameBn: 'ঢাকা কোল্ড স্টোরেজ লিমিটেড', taxpayerType: 'Company', zone: 'Tax Zone-04, Dhaka', email: 'accounts@dhakacold-demo.org.bd' },
  { n: 24, v1CrosswalkTin: '910234567898', name: 'Tariqul Islam', nameBn: 'তারিকুল ইসলাম', taxpayerType: 'Individual', zone: 'Tax Zone-02, Chattogram', email: 'tariqul.islam@citizen-demo.org.bd' },
  { n: 25, v1CrosswalkTin: '120345678909', name: 'Nafisa Chowdhury', nameBn: 'নাফিসা চৌধুরী', taxpayerType: 'Individual', zone: 'Tax Zone-01, Dhaka', email: 'nafisa.chowdhury@citizen-demo.org.bd' },
  { n: 26, v1CrosswalkTin: '231456789010', name: 'Sohanur Rahman', nameBn: 'সোহানুর রহমান', taxpayerType: 'Individual', zone: 'Tax Zone-03, Chattogram', email: 'sohanur.rahman@citizen-demo.org.bd' },
  { n: 27, v1CrosswalkTin: '342567890121', name: 'Sundarban Logistics', nameBn: 'সুন্দরবন লজিস্টিকস', taxpayerType: 'Firm', zone: 'Tax Zone-02, Chattogram', email: 'tax@sundarbanlog-demo.org.bd' },
  { n: 28, v1CrosswalkTin: '453678901232', name: 'Sabina Yasmin', nameBn: 'সাবিনা ইয়াসমিন', taxpayerType: 'Individual', zone: 'Tax Zone-01, Dhaka', email: 'sabina.yasmin@citizen-demo.org.bd' },
  { n: 29, v1CrosswalkTin: '564789012343', name: 'Ashraful Alam', nameBn: 'আশরাফুল আলম', taxpayerType: 'Individual', zone: 'Tax Zone-04, Dhaka', email: 'ashraful.alam@citizen-demo.org.bd' },
  { n: 30, v1CrosswalkTin: '675890123454', name: 'Meghna Packaging Ltd.', nameBn: 'মেঘনা প্যাকেজিং লিমিটেড', taxpayerType: 'Company', zone: 'Tax Zone-05, Dhaka', email: 'finance@meghnapack-demo.org.bd' },
];
