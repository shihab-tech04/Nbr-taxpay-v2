import { getActiveWalkInSessionId } from '../../shared/accountSession';
import { patchGuestAllTaxRecoverySubmission, readGuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import { readDurableScopedDomainData } from '../../shared/scopedDomainStorage';
import type { PaymentDraft, PaymentTransaction } from '../../types/tax';
import {
  clearAllTaxSubmissionRecord,
  findCommittedAllTaxTransaction,
  readAllTaxSubmissionRecord,
  type AllTaxStaleSubmissionCleanupIntent,
} from './allTaxSubmissionStorage';

export type { AllTaxStaleSubmissionCleanupIntent };

export function executeStaleAllTaxSubmissionCleanup(
  intent: AllTaxStaleSubmissionCleanupIntent,
  context: {
    activeScope: string;
    drafts: readonly PaymentDraft[];
    transactions: readonly PaymentTransaction[];
    transactionSourceAvailable?: boolean;
  }
): boolean {
  const { activeScope, drafts, transactions, transactionSourceAvailable = true } = context;
  if (!activeScope || intent.activeScope !== activeScope || !transactionSourceAvailable) return false;

  const durable = readDurableScopedDomainData(activeScope);
  if (durable.corrupt) return false;

  if (activeScope === 'walkin') {
    const activeSid = getActiveWalkInSessionId();
    if (!activeSid || (intent.walkInSessionId && intent.walkInSessionId !== activeSid)) return false;
    const committed = intent.idempotencyKey
      ? findCommittedAllTaxTransaction({
          activeScope,
          walkInSessionId: activeSid,
          idempotencyKey: intent.idempotencyKey,
          drafts,
          transactions,
        })
      : null;
    if (committed) return false;

    let didClear = false;
    if (intent.idempotencyKey) {
      const current = readAllTaxSubmissionRecord(activeScope, { requireNoDraft: true, readOnly: true });
      if (
        current &&
        current.idempotencyKey === intent.idempotencyKey &&
        (!intent.updatedAt || current.updatedAt === intent.updatedAt) &&
        (!intent.walkInSessionId || current.walkInSessionId === intent.walkInSessionId)
      ) {
        clearAllTaxSubmissionRecord(activeScope, { idempotencyKey: current.idempotencyKey });
        didClear = true;
      }
    }
    if (intent.clearGuestSubmissionFields) {
      const currentGuest = readGuestAllTaxRecovery(activeScope);
      if (
        currentGuest &&
        (!intent.walkInSessionId || currentGuest.walkInSessionId === intent.walkInSessionId) &&
        currentGuest.submissionKey === intent.guestSubmissionKey &&
        currentGuest.completedTransactionRef === intent.guestCompletedTransactionRef
      ) {
        patchGuestAllTaxRecoverySubmission(activeScope, {
          submissionKey: undefined,
          completedTransactionRef: undefined,
          cleanupPending: false,
        });
        didClear = true;
      }
    }
    return didClear;
  }

  if (!intent.activeDraftId) return false;
  const current = readAllTaxSubmissionRecord(activeScope, { activeDraftId: intent.activeDraftId, readOnly: true });
  if (!current) return false;
  if (current.activeDraftId !== intent.activeDraftId) return false;
  if (intent.idempotencyKey && current.idempotencyKey !== intent.idempotencyKey) return false;
  if (intent.updatedAt && current.updatedAt !== intent.updatedAt) return false;

  const draftStillExists = drafts.some(
    (d) => d.id === intent.activeDraftId && d.category !== 'travel_tax' && d.category !== 'gift_tax'
  );
  const committed = findCommittedAllTaxTransaction({
    activeScope,
    idempotencyKey: current.idempotencyKey,
    activeDraftId: intent.activeDraftId,
    expectedTxRef: current.txRef,
    drafts,
    transactions,
  });
  if (draftStillExists && committed) return false;

  clearAllTaxSubmissionRecord(activeScope, {
    activeDraftId: current.activeDraftId,
    idempotencyKey: current.idempotencyKey,
  });
  return true;
}
