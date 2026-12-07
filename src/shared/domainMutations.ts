import type { BeneficiaryList, CorrectionRequest, PaymentDraft } from '../types/tax';
import { ALL_TAX_CATALOGUE } from './allTaxCatalogue';
import { countTrimmedUnicodeChars, MAX_BENEFICIARY_LABEL_CHARS } from './beneficiaryUtils';
import { deriveActualCurrentCircle, validateVerifiedCorrection } from './correctionLogic';
import { buildCorrectionNotification, prependScopedNotification } from './domainNotifications';
import { saveDraftWithConcurrency, type SaveDraftOptions, type SaveDraftResult } from './draftConflictLogic';
import { TAX_HEADS } from './mockData';
import { createExperimentalBeneficiaryList, createExperimentalCorrection } from './mockLedgerAdapter';
import type { ScopedDomainData } from './scopedDomainSeeds';

export { findTransactionByIdempotencyKey, recordTransactionIdempotently } from './domainIdempotency';
export type { SaveDraftOptions, SaveDraftResult };
export const MAX_BENEFICIARY_LISTS = 5;

export function createListInDomain(
  curr: ScopedDomainData,
  rawName: string,
  prepared?: BeneficiaryList
): { next: ScopedDomainData; created: BeneficiaryList | null } {
  const clean = rawName.trim();
  if (!clean || countTrimmedUnicodeChars(clean) > MAX_BENEFICIARY_LABEL_CHARS || curr.beneficiaryLists.length >= MAX_BENEFICIARY_LISTS) {
    return { next: curr, created: null };
  }
  if (curr.beneficiaryLists.some((l) => l.name.trim().toLowerCase() === clean.toLowerCase())) {
    return { next: curr, created: null };
  }
  const created = prepared ?? createExperimentalBeneficiaryList(clean);
  return {
    created,
    next: {
      ...curr,
      beneficiaryLists: [...curr.beneficiaryLists, created],
    },
  };
}

export function renameListInDomain(
  curr: ScopedDomainData,
  listId: string,
  rawName: string
): { next: ScopedDomainData; renamed: boolean } {
  const clean = rawName.trim();
  if (!clean || countTrimmedUnicodeChars(clean) > MAX_BENEFICIARY_LABEL_CHARS) {
    return { next: curr, renamed: false };
  }
  if (!curr.beneficiaryLists.some((l) => l.id === listId)) {
    return { next: curr, renamed: false };
  }
  if (curr.beneficiaryLists.some((l) => l.id !== listId && l.name.trim().toLowerCase() === clean.toLowerCase())) {
    return { next: curr, renamed: false };
  }
  return {
    renamed: true,
    next: {
      ...curr,
      beneficiaryLists: curr.beneficiaryLists.map((l) => (l.id === listId ? { ...l, name: clean } : l)),
    },
  };
}

export function deleteListFromDomain(
  curr: ScopedDomainData,
  listId: string,
  transferToListId?: string
): { next: ScopedDomainData; deleted: boolean } {
  const members = curr.beneficiaries.filter((b) => b.listId === listId);
  if (
    members.length > 0 &&
    (!transferToListId ||
      transferToListId === listId ||
      !curr.beneficiaryLists.some((l) => l.id === transferToListId))
  ) {
    return { next: curr, deleted: false };
  }
  return {
    deleted: true,
    next: {
      ...curr,
      beneficiaryLists: curr.beneficiaryLists.filter((l) => l.id !== listId),
      beneficiaries:
        members.length > 0
          ? curr.beneficiaries.map((b) => (b.listId === listId ? { ...b, listId: transferToListId } : b))
          : curr.beneficiaries,
    },
  };
}

export function bulkMoveBeneficiariesInDomain(
  curr: ScopedDomainData,
  ids: readonly string[],
  targetListId?: string
): { next: ScopedDomainData; movedCount: number } {
  const validList = !targetListId || curr.beneficiaryLists.some((l) => l.id === targetListId);
  if (!validList || ids.length === 0) return { next: curr, movedCount: 0 };
  const idSet = new Set(ids);
  let movedCount = 0;
  const beneficiaries = curr.beneficiaries.map((b) => {
    if (!idSet.has(b.id)) return b;
    movedCount += 1;
    return { ...b, listId: targetListId || undefined };
  });
  return { next: { ...curr, beneficiaries }, movedCount };
}

export function bulkDeleteBeneficiariesInDomain(
  curr: ScopedDomainData,
  ids: readonly string[]
): { next: ScopedDomainData; removedCount: number } {
  if (ids.length === 0) return { next: curr, removedCount: 0 };
  const idSet = new Set(ids);
  let removedCount = 0;
  const beneficiaries = curr.beneficiaries.filter((b) => {
    if (idSet.has(b.id)) {
      removedCount += 1;
      return false;
    }
    return true;
  });
  return { next: { ...curr, beneficiaries }, removedCount };
}

export function appendVerifiedCorrectionSafely(
  curr: ScopedDomainData,
  cData: Omit<CorrectionRequest, 'id' | 'createdAt' | 'status'>,
  activeScope: string,
  isAuthenticated: boolean,
  prepared?: CorrectionRequest
): { next: ScopedDomainData; created: CorrectionRequest | null } {
  const tx = curr.transactions.find(
    (item) => item.id === cData.transactionId || (Boolean(cData.challanNumber) && item.challanNumber === cData.challanNumber)
  );
  const idx = cData.allocationIndex ?? (tx && tx.items.length === 1 ? 0 : null);
  const currentItem = tx && idx !== null && Number.isInteger(idx) ? tx.items[idx] : undefined;
  const matchedHeadId =
    !cData.proposedHeadCode || (currentItem && cData.proposedHeadCode === currentItem.headCode)
      ? (currentItem?.headId ?? '')
      : TAX_HEADS.find((h) => h.code === cData.proposedHeadCode)?.id ??
        ALL_TAX_CATALOGUE.find((h) => !h.blocked && h.code === cData.proposedHeadCode)?.id ??
        '__invalid_head__';
  const check = validateVerifiedCorrection({
    transaction: tx,
    trustedTransactions: curr.transactions,
    allocationIndex: idx,
    currentCircle: deriveActualCurrentCircle({ transaction: tx, allocationIndex: idx }),
    proposedAssessmentYear: cData.proposedAssessmentYear ?? '',
    proposedCircle: cData.proposedCircle ?? '',
    proposedHeadId: matchedHeadId,
    reason: (cData.description ?? cData.reason ?? '').trim(),
    activeScope,
    isAuthenticated,
    existingCorrections: curr.corrections,
  });
  if (!check.ok) {
    return { next: curr, created: null };
  }
  const created = prepared
    ? { ...prepared, ...check.payload }
    : createExperimentalCorrection(check.payload);
  return {
    created,
    next: {
      ...curr,
      corrections: [created, ...curr.corrections],
      notifications:
        activeScope !== 'walkin'
          ? prependScopedNotification(curr.notifications, buildCorrectionNotification(activeScope, created))
          : curr.notifications,
    },
  };
}

export function saveDraftInDomain(
  curr: ScopedDomainData,
  draftData: Omit<PaymentDraft, 'id' | 'updatedAt'>,
  activeScope: string,
  existingDraftId?: string,
  options?: SaveDraftOptions
) {
  return saveDraftWithConcurrency(curr, draftData, activeScope, existingDraftId, options);
}

