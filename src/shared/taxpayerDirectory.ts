import type { GiftPartyRecord } from '../types/giftTax';
import type { Beneficiary } from '../types/tax';
import { lookupTinIdentity } from './accountSession';

const SAMPLE_TAXPAYER_RECORDS: readonly GiftPartyRecord[] = [
  { tin: '992384102938', name: 'Mrs. Fatema Begum', classification: 'Individual' },
  { tin: '773492019283', name: 'Tanvir Islam', classification: 'Individual' },
  { tin: '112938475601', name: 'GreenCorp Ltd.', classification: 'Company' },
  { tin: '445566778899', name: 'Karim Chowdhury', classification: 'Individual' },
  { tin: '556677889900', name: 'Farhana Rahman', classification: 'Individual' },
  { tin: '214365870912', name: 'Nusrat Jahan', classification: 'Individual' },
  { tin: '325476981023', name: 'BanglaTech Solutions Ltd.', classification: 'Company' },
  { tin: '436587092134', name: 'Mahmudul Hasan', classification: 'Individual' },
  { tin: '547698103245', name: 'Sadia Afrin', classification: 'Individual' },
  { tin: '658709214356', name: 'Delta Textile Mills', classification: 'Company' },
  { tin: '769810325467', name: 'Kamrul Hasan & Associates', classification: 'Firm' },
  { tin: '870921436578', name: 'Tasnim Tabassum', classification: 'Individual' },
  { tin: '981032547689', name: 'Anisur Rahman', classification: 'Individual' },
  { tin: '102938475610', name: 'Padma Agro Industries', classification: 'Company' },
  { tin: '203948576121', name: 'Sharmin Akter', classification: 'Individual' },
  { tin: '304958671232', name: 'Mehedi Hasan', classification: 'Individual' },
  { tin: '405968712343', name: 'Nadia Sultana', classification: 'Individual' },
  { tin: '506978123454', name: 'Apex Engineering Works', classification: 'Firm' },
  { tin: '607981234565', name: 'Rezaul Karim', classification: 'Individual' },
  { tin: '708912345676', name: 'Shamima Nasrin', classification: 'Individual' },
  { tin: '809123456787', name: 'Dhaka Cold Storage Ltd.', classification: 'Company' },
  { tin: '910234567898', name: 'Tariqul Islam', classification: 'Individual' },
  { tin: '120345678909', name: 'Nafisa Chowdhury', classification: 'Individual' },
  { tin: '231456789010', name: 'Sohanur Rahman', classification: 'Individual' },
  { tin: '342567890121', name: 'Sundarban Logistics', classification: 'Firm' },
  { tin: '453678901232', name: 'Sabina Yasmin', classification: 'Individual' },
  { tin: '564789012343', name: 'Ashraful Alam', classification: 'Individual' },
  { tin: '675890123454', name: 'Meghna Packaging Ltd.', classification: 'Company' },
];

export const DIRECTORY_SUGGESTED_TINS: readonly string[] = [
  '882349102384',
  '112233445566',
  ...SAMPLE_TAXPAYER_RECORDS.map((r) => r.tin),
];

export function buildSuggestedTinList(beneficiaries: readonly Beneficiary[] = []): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const b of beneficiaries) {
    const clean = b.tin.trim();
    if (/^\d{12}$/.test(clean) && !seen.has(clean)) {
      seen.add(clean);
      ordered.push(clean);
    }
  }
  for (const tin of DIRECTORY_SUGGESTED_TINS) {
    if (!seen.has(tin)) {
      seen.add(tin);
      ordered.push(tin);
    }
  }
  return ordered;
}

export function lookupTaxpayerDirectoryRecord(
  rawTin: string,
  beneficiaries: readonly Beneficiary[] = []
): GiftPartyRecord | null {
  const cleanTin = rawTin.trim();
  if (!/^\d{12}$/.test(cleanTin)) return null;
  const acct = lookupTinIdentity(cleanTin);
  const sample = SAMPLE_TAXPAYER_RECORDS.find((p) => p.tin === cleanTin);

  const ben = beneficiaries.find((b) => b.tin.trim() === cleanTin);
  if (ben) {
    const relTag =
      ben.relationship === 'Others' && ben.relationshipNote?.trim()
        ? ben.relationshipNote.trim()
        : ben.relationship;
    return {
      tin: cleanTin,
      name: ben.name.trim() || acct?.profile.name || sample?.name || relTag,
      classification: 'Saved Beneficiary',
      ...(acct?.profile.zone ? { zone: acct.profile.zone } : {}),
      ...(acct?.profile.circle ? { circle: acct.profile.circle } : {}),
      relationship: ben.relationship,
      relationshipTag: relTag,
    };
  }

  if (acct) {
    return {
      tin: acct.tin,
      name: acct.profile.name,
      classification: acct.profile.taxpayerType,
      ...(acct.profile.zone ? { zone: acct.profile.zone } : {}),
      ...(acct.profile.circle ? { circle: acct.profile.circle } : {}),
    };
  }

  return sample ? { ...sample } : null;
}
