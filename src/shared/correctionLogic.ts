import type { CorrectionRequest, Language, PaymentTransaction } from '../types/tax';
import { ALL_TAX_CATALOGUE } from './allTaxCatalogue';
import { lookupTinIdentity } from './accountSession';
import { TAX_HEADS } from './mockData';

export const CORRECTION_ASSESSMENT_YEARS = ['2024-2025', '2025-2026', '2026-2027'] as const;
const INQUIRY_REFERENCE_REGEX = /^[A-Za-z0-9][A-Za-z0-9._/-]{5,79}$/;
const ACTIVE_CORRECTION_STATUSES = new Set<CorrectionRequest['status']>(['Submitted', 'Under Review']);

export function isTransactionCorrectionEligible(
  tx: PaymentTransaction | null | undefined,
  activeScope: string,
  isAuthenticated: boolean
): boolean {
  if (!isAuthenticated || !activeScope || activeScope === 'walkin' || !tx) return false;
  if (tx.status !== 'Completed' || !Array.isArray(tx.items) || tx.items.length === 0) return false;
  if (!tx.challanNumber?.trim() || tx.totalAmount <= 0) return false;
  if (tx.ownerScope === 'walkin' || (tx.originMode === 'walk_in' && !tx.claimedByTin)) return false;
  if (tx.ownerScope && tx.ownerScope !== activeScope) return false;
  return true;
}

export function deriveActualCurrentCircle(params: {
  transaction: PaymentTransaction | null | undefined;
  allocationIndex?: number | null;
  userCircle?: string;
  userTin?: string;
}): string {
  const { transaction, allocationIndex, userCircle, userTin } = params;
  if (!transaction) return '';
  const idx = allocationIndex !== null && allocationIndex !== undefined && Number.isInteger(allocationIndex) ? allocationIndex : 0;
  const item = transaction.items[idx];
  const clean = (val?: string | null) => { const trimmed = (val ?? '').trim(); return trimmed && trimmed !== '—' ? trimmed : ''; };
  const direct = clean(item?.circle) || clean(transaction.circle);
  if (direct) return direct;
  const targetTin = clean(item?.taxpayerTin) || clean(transaction.taxpayerTin);
  if (targetTin && userTin && targetTin === userTin.trim()) {
    const ownCircle = clean(userCircle);
    if (ownCircle) return ownCircle;
  }
  const dirCircle = targetTin ? clean(lookupTinIdentity(targetTin)?.profile.circle) : '';
  if (dirCircle) return dirCircle;
  return userTin && clean(transaction.taxpayerTin) === userTin.trim() ? clean(userCircle) : '';
}

export interface VerifiedCorrectionInput {
  transaction: PaymentTransaction | null | undefined;
  trustedTransactions?: readonly PaymentTransaction[];
  allocationIndex: number | null | undefined;
  currentCircle: string;
  proposedAssessmentYear: string;
  proposedCircle: string;
  proposedHeadId: string;
  reason: string;
  activeScope: string;
  isAuthenticated: boolean;
  existingCorrections: readonly CorrectionRequest[];
  lang?: Language;
}

export type VerifiedCorrectionResult =
  | { ok: true; payload: Omit<CorrectionRequest, 'id' | 'createdAt' | 'status'> }
  | { ok: false; error: string; code: 'unauthorized' | 'invalid_allocation' | 'invalid_head' | 'no_change' | 'reason_length' | 'duplicate' };

export function validateVerifiedCorrection(input: VerifiedCorrectionInput): VerifiedCorrectionResult {
  const isBn = input.lang === 'bn';
  const candidateTx = input.transaction;
  const tx = input.trustedTransactions && candidateTx
    ? input.trustedTransactions.find((t) => t.id === candidateTx.id || t.transactionRef === candidateTx.transactionRef) ?? null
    : candidateTx ?? null;
  if (!isTransactionCorrectionEligible(tx, input.activeScope, input.isAuthenticated) || !tx) {
    return { ok: false, code: 'unauthorized', error: isBn ? 'শুধুমাত্র আপনার নিজের সম্পন্ন লেনদেনের জন্য সংশোধনের আবেদন করা যাবে।' : 'Only signed-in, completed transactions belonging to your account are eligible for correction.' };
  }
  if (tx.items.length > 1 && (input.allocationIndex === null || input.allocationIndex === undefined || !Number.isInteger(input.allocationIndex))) {
    return { ok: false, code: 'invalid_allocation', error: isBn ? 'সমন্বিত পেমেন্ট থেকে একটি নির্দিষ্ট বরাদ্দ নির্বাচন করুন।' : 'Please select a specific combined payment allocation item.' };
  }
  const resolvedIndex = input.allocationIndex ?? 0;
  const item = Number.isInteger(resolvedIndex) ? tx.items[resolvedIndex] : undefined;
  if (!item) {
    return { ok: false, code: 'invalid_allocation', error: isBn ? 'একটি বৈধ কর খাত বরাদ্দ নির্বাচন করুন।' : 'Please select a valid payment allocation item.' };
  }
  const catalogHead = ALL_TAX_CATALOGUE.find((h) => h.id === input.proposedHeadId || h.code === input.proposedHeadId);
  if (catalogHead?.blocked) {
    return { ok: false, code: 'invalid_head', error: isBn ? 'নির্বাচিত কর খাতটি বর্তমানে সংশোধনের জন্য অনুমোদিত নয়।' : 'The selected payment head is not eligible for correction.' };
  }
  const matchedHead = TAX_HEADS.find((h) => h.id === input.proposedHeadId) ?? (catalogHead && !catalogHead.blocked ? catalogHead : undefined);
  const proposedHead = matchedHead ?? (!input.proposedHeadId || input.proposedHeadId === item.headId
    ? { code: item.headCode, nameEn: item.headNameEn, nameBn: item.headNameBn }
    : undefined);
  if (!proposedHead) {
    return { ok: false, code: 'invalid_head', error: isBn ? 'একটি বৈধ প্রস্তাবিত কর খাত নির্বাচন করুন।' : 'Please select a valid proposed payment head.' };
  }
  const cleanCurrentCircle = input.currentCircle.trim() === '—' ? '' : input.currentCircle.trim();
  const rawProposedCircle = input.proposedCircle.trim() === '—' ? '' : input.proposedCircle.trim();
  const cleanProposedAy = input.proposedAssessmentYear.trim() || item.assessmentYear;
  const ayChanged = cleanProposedAy !== item.assessmentYear;
  const circleChanged = Boolean(rawProposedCircle) && rawProposedCircle !== cleanCurrentCircle;
  const headChanged = proposedHead.code !== item.headCode;

  if (!ayChanged && !circleChanged && !headChanged) {
    return { ok: false, code: 'no_change', error: isBn ? 'অন্তত একটি ক্ষেত্র (কর বর্ষ, সার্কেল বা কর খাত) পরিবর্তন করুন।' : 'Change at least one field (Assessment Year, Tax Circle, or Payment Head) before submitting.' };
  }
  const cleanReason = input.reason.replace(/\r\n/g, '\n').trim();
  if (cleanReason.length < 10 || cleanReason.length > 1000) {
    return { ok: false, code: 'reason_length', error: isBn ? 'সংশোধনের কারণ কমপক্ষে ১০ অক্ষরের (সর্বোচ্চ ১,০০০) হতে হবে।' : 'Reason for correction must be between 10 and 1,000 characters.' };
  }
  const duplicate = input.existingCorrections.some((c) =>
    ACTIVE_CORRECTION_STATUSES.has(c.status) &&
    ((Boolean(tx.challanNumber) && c.challanNumber === tx.challanNumber) || c.transactionId === tx.id) &&
    (c.allocationIndex ?? 0) === resolvedIndex &&
    (!c.ownerScope || c.ownerScope === input.activeScope)
  );
  if (duplicate) {
    return { ok: false, code: 'duplicate', error: isBn ? 'এই চালান ও বরাদ্দের জন্য একটি সক্রিয় সংশোধন আবেদন ইতিমধ্যেই জমা রয়েছে।' : 'An active correction request is already pending for this challan and allocation.' };
  }

  const cleanProposedCircle = rawProposedCircle || cleanCurrentCircle;
  const changes: string[] = [];
  if (ayChanged) changes.push(`AY ${item.assessmentYear} -> ${cleanProposedAy}`);
  if (circleChanged) changes.push(`Circle ${cleanCurrentCircle || 'Unassigned'} -> ${cleanProposedCircle}`);
  if (headChanged) changes.push(`Head ${item.headCode} -> ${proposedHead.code}`);

  return {
    ok: true,
    payload: {
      ownerScope: input.activeScope,
      transactionId: tx.id,
      transactionRef: tx.transactionRef,
      challanNumber: tx.challanNumber,
      allocationIndex: resolvedIndex,
      taxpayerTin: item.taxpayerTin || tx.taxpayerTin,
      currentAssessmentYear: item.assessmentYear,
      currentCircle: cleanCurrentCircle || undefined,
      currentHeadCode: item.headCode,
      currentHeadName: isBn ? item.headNameBn : item.headNameEn,
      proposedAssessmentYear: cleanProposedAy,
      proposedCircle: cleanProposedCircle || undefined,
      proposedHeadCode: proposedHead.code,
      proposedHeadName: isBn ? proposedHead.nameBn : proposedHead.nameEn,
      reason: changes.join(' · '),
      description: cleanReason,
    },
  };
}

export interface UnverifiedInquiryValidationErrors {
  originalReference?: string;
  reason?: string;
  requestedOutcome?: string;
  evidenceNote?: string;
}

export function validateUnverifiedInquiry(input: {
  originalReference: string;
  reason: string;
  requestedOutcome: string;
  evidenceNote: string;
  lang?: Language;
}): { ok: true; normalized: { originalReference: string; reason: string; requestedOutcome: string; evidenceNote: string } } | { ok: false; errors: UnverifiedInquiryValidationErrors } {
  const isBn = input.lang === 'bn';
  const originalReference = input.originalReference.trim();
  const reason = input.reason.replace(/\r\n/g, '\n').trim();
  const requestedOutcome = input.requestedOutcome.replace(/\r\n/g, '\n').trim();
  const evidenceNote = input.evidenceNote.replace(/\r\n/g, '\n').trim();
  const errors: UnverifiedInquiryValidationErrors = {};

  if (!INQUIRY_REFERENCE_REGEX.test(originalReference)) {
    errors.originalReference = isBn
      ? 'মূল রেফারেন্স ৬–৮০ অক্ষরের হতে হবে, বর্ণ বা সংখ্যা দিয়ে শুরু হতে হবে এবং কেবল বর্ণ, সংখ্যা, ., _, /, বা - ব্যবহার করা যাবে।'
      : 'Original reference must be 6–80 characters, start with a letter or digit, and use only letters, digits, ., _, /, or -.';
  }
  if (reason.length < 10 || reason.length > 1000) {
    errors.reason = isBn ? 'অনুসন্ধানের কারণ ১০ থেকে ১,০০০ অক্ষরের মধ্যে হতে হবে।' : 'Reason must be between 10 and 1,000 characters.';
  }
  if (requestedOutcome.length < 10 || requestedOutcome.length > 600) {
    errors.requestedOutcome = isBn ? 'প্রত্যাশিত ফলাফল ১০ থেকে ৬০০ অক্ষরের মধ্যে হতে হবে।' : 'Requested outcome must be between 10 and 600 characters.';
  }
  if (evidenceNote.length > 2000) {
    errors.evidenceNote = isBn ? 'প্রমাণ নোট সর্বোচ্চ ২,০০০ অক্ষরের মধ্যে হতে হবে।' : 'Optional evidence note cannot exceed 2,000 characters.';
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, normalized: { originalReference, reason, requestedOutcome, evidenceNote } };
}

export function formatCorrectionChanges(c: CorrectionRequest, isBn = false): string {
  const parts: string[] = [];
  if (c.currentAssessmentYear && c.proposedAssessmentYear && c.currentAssessmentYear !== c.proposedAssessmentYear) {
    parts.push(`${isBn ? 'কর বর্ষ' : 'AY'}: ${c.currentAssessmentYear} → ${c.proposedAssessmentYear}`);
  }
  if (c.proposedCircle && c.currentCircle !== c.proposedCircle) {
    parts.push(`${isBn ? 'সার্কেল' : 'Circle'}: ${c.currentCircle || (isBn ? 'অনির্ধারিত' : 'Not recorded')} → ${c.proposedCircle}`);
  }
  if (c.currentHeadCode && c.proposedHeadCode && c.currentHeadCode !== c.proposedHeadCode) {
    parts.push(`${isBn ? 'খাত' : 'Head'}: ${c.currentHeadCode} → ${c.proposedHeadCode}`);
  }
  return parts.length > 0 ? parts.join(' | ') : c.reason;
}
