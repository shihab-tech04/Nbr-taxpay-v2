import type { GiftPartyRecord } from '../../types/giftTax';
import type { Language } from '../../types/tax';
import type { GiftRelationship } from './giftTaxTypes';

export type GiftDeclaredRole = 'donor' | 'facilitator';

const EXEMPT_RELATIONSHIP_SET = new Set<GiftRelationship>([
  'Spouse',
  'Father',
  'Mother',
  'Son',
  'Daughter',
  'Siblings',
]);

export interface GiftRelationshipExemptionEligibility {
  eligible: boolean;
  requiresFullSiblingDeclaration: boolean;
  reasonEn: string;
  reasonBn: string;
}

export function getGiftRelationshipExemptionEligibility(
  relationship: GiftRelationship | '',
  _lang?: Language
): GiftRelationshipExemptionEligibility {
  if (!relationship) {
    return {
      eligible: false,
      requiresFullSiblingDeclaration: false,
      reasonEn: 'Select a Donor–Donee relationship in Stage 1 to evaluate illustrative exemption eligibility.',
      reasonBn: 'উদাহরণমূলক কর অব্যাহতি যোগ্যতা যাচাইয়ের জন্য ধাপ ১-এ দাতা ও গ্রহীতার সম্পর্ক নির্বাচন করুন।',
    };
  }
  if (relationship === 'Siblings') {
    return {
      eligible: true,
      requiresFullSiblingDeclaration: true,
      reasonEn: 'Siblings may qualify only when full-blood siblings (same father and mother) are explicitly confirmed.',
      reasonBn: 'কেবল সহোদর ভাই/বোন (একই মাতা-পিতা) হওয়ার স্পষ্ট ঘোষণা নিশ্চিত করলে অব্যাহতি দাবি প্রযোজ্য হতে পারে।',
    };
  }
  if (EXEMPT_RELATIONSHIP_SET.has(relationship)) {
    return {
      eligible: true,
      requiresFullSiblingDeclaration: false,
      reasonEn: `${relationship} falls within the close-family exemption list when explicitly claimed and confirmed (never automatic).`,
      reasonBn: `${relationship} নিকট-পরিবার অব্যাহতির তালিকাভুক্ত, তবে স্বয়ংক্রিয় নয়—স্পষ্ট দাবি ও নিশ্চিতকরণ প্রয়োজন।`,
    };
  }
  return {
    eligible: false,
    requiresFullSiblingDeclaration: false,
    reasonEn: `${relationship} is not eligible for close-family Gift Tax exemption; only the ৳ 20,000 basic allowance limit applies.`,
    reasonBn: `${relationship} নিকট-পরিবার দানকর অব্যাহতির যোগ্য নয়; শুধুমাত্র ২০,০০০ টাকার মৌলিক ছাড় সীমা প্রযোজ্য।`,
  };
}

export function buildGiftExemptionConfirmationKey(params: {
  donorTin?: string;
  doneeTin?: string;
  relationship?: GiftRelationship | '';
  relationshipTag?: string;
  declaredRole?: GiftDeclaredRole;
  fullSiblingConfirmed?: boolean;
}): string {
  const donorTin = (params.donorTin ?? '').trim();
  const doneeTin = (params.doneeTin ?? '').trim();
  const rel = params.relationship ?? '';
  if (!donorTin || !doneeTin || !rel) return '';
  const tag = rel === 'Others' ? (params.relationshipTag ?? '').trim() : rel;
  const role = params.declaredRole ?? 'donor';
  const siblingPart = rel === 'Siblings' ? (params.fullSiblingConfirmed ? '1' : '0') : '0';
  return `${donorTin}|${doneeTin}|${rel}|${tag}|${role}|${siblingPart}`;
}

export interface EvaluatedGiftExemptionState {
  eligible: boolean;
  requiresFullSiblingDeclaration: boolean;
  claimRequested: boolean;
  fullSiblingConfirmed: boolean;
  expectedConfirmationKey: string;
  confirmationMatches: boolean;
  staleConfirmation: boolean;
  exemptionApplied: boolean;
  reasonEn: string;
  reasonBn: string;
}

export function evaluateGiftExemptionState(params: {
  donorTin?: string;
  doneeTin?: string;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  declaredRole: GiftDeclaredRole;
  claimExemption: boolean;
  fullSiblingConfirmed: boolean;
  exemptionConfirmationKey: string;
}): EvaluatedGiftExemptionState {
  const elig = getGiftRelationshipExemptionEligibility(params.relationship);
  const expectedKey = buildGiftExemptionConfirmationKey({
    donorTin: params.donorTin,
    doneeTin: params.doneeTin,
    relationship: params.relationship,
    relationshipTag: params.relationshipTag,
    declaredRole: params.declaredRole,
    fullSiblingConfirmed: params.fullSiblingConfirmed,
  });
  const storedKey = params.exemptionConfirmationKey.trim();
  const siblingOk = !elig.requiresFullSiblingDeclaration || params.fullSiblingConfirmed;
  const confirmationMatches = Boolean(
    params.claimExemption &&
    elig.eligible &&
    siblingOk &&
    expectedKey &&
    storedKey === expectedKey
  );
  const staleConfirmation = Boolean(storedKey && storedKey !== expectedKey);

  return {
    eligible: elig.eligible,
    requiresFullSiblingDeclaration: elig.requiresFullSiblingDeclaration,
    claimRequested: params.claimExemption,
    fullSiblingConfirmed: params.fullSiblingConfirmed,
    expectedConfirmationKey: expectedKey,
    confirmationMatches,
    staleConfirmation,
    exemptionApplied: confirmationMatches,
    reasonEn: elig.reasonEn,
    reasonBn: elig.reasonBn,
  };
}

export function getGiftDeclaredRoleLabel(role: GiftDeclaredRole, isBn: boolean): string {
  if (role === 'facilitator') {
    return isBn ? 'সহায়তাকারী (ফ্যাসিলিটেটর)' : 'Facilitator';
  }
  return isBn ? 'দাতা (স্বয়ং)' : 'Donor';
}

export function resolveDonorZoneCircleDisplay(
  donor: Pick<GiftPartyRecord, 'zone' | 'circle'> | null | undefined,
  isBn: boolean
): {
  zoneText: string;
  zoneVerified: boolean;
  circleText: string;
  circleVerified: boolean;
} {
  const zone = donor?.zone?.trim() ?? '';
  const circle = donor?.circle?.trim() ?? '';
  const notVerified = isBn ? 'যাচাইকৃত নয়' : 'Not verified';
  return {
    zoneText: zone || notVerified,
    zoneVerified: Boolean(zone),
    circleText: circle || notVerified,
    circleVerified: Boolean(circle),
  };
}

export const GIFT_RELATIONSHIP_LAW_URL = 'https://bdlaws.minlaw.gov.bd/act-print-743/section-print-30416.html';

export function getGiftExemptionStatusDisplay(claimRequested: boolean, exemptionApplied: boolean, isBn: boolean): string {
  if (exemptionApplied) {
    return isBn ? 'শুধু নমুনার জন্য নিশ্চিত' : 'Confirmed for sample only';
  }
  if (claimRequested) {
    return isBn ? 'দাবি করা হয়েছে — প্রয়োগ হয়নি' : 'Requested — not applied';
  }
  return isBn ? 'দাবি করা হয়নি' : 'Not claimed';
}

