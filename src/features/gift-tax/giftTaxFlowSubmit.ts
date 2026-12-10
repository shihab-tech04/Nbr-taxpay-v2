import type { MutableRefObject } from 'react';
import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { executePaymentAttempt } from '../../components/payments/paymentSubmission';
import type { PaymentTransaction } from '../../types/tax';
import { giftTaxAssessmentYear } from './giftTaxDate';
import { buildGiftAttemptSnapshot } from './giftTaxFlowStateHelpers';
import { buildGiftTransactionPayload } from './giftTaxFlowUtils';
import { calculateGiftTaxAmount } from './giftTaxLogic';
import type { GiftActualPayerInput } from './giftTaxPayerValidation';
import { evaluateGiftExemptionState, type GiftDeclaredRole } from './giftTaxRelationshipEligibility';
import {
  confirmNonRecordedAndClearRetryable,
  createGiftIdempotencyKey,
  doesFormMatchGiftSubmissionRecord,
  verifyRecordedGiftTransaction,
  writeGiftSubmissionRecord,
  type GiftSubmissionAttemptRecord,
} from './giftTaxSubmissionStorage';
import type { GiftPartyRecord, GiftRelationship } from './giftTaxTypes';

export function resolveTargetGiftSnapshot(params: {
  existing: GiftSubmissionAttemptRecord | null;
  activeScope: string;
  submissionKey: string;
  isBn: boolean;
  formState: {
    donor: GiftPartyRecord;
    donee: GiftPartyRecord;
    relationship: GiftRelationship;
    relationshipTag: string;
    declaredRole: GiftDeclaredRole;
    claimExemption: boolean;
    fullSiblingConfirmed: boolean;
    exemptionConfirmationKey: string;
    giftAmountInput: string;
    giftDate: string;
    description: string;
    remarks: string;
    payer: GiftActualPayerInput;
    channelMode: PaymentChannelMode;
    paymentChannel: ActivePaymentChannel;
    assessmentYear: string;
  };
}):
  | { kind: 'ready'; snapshot: Omit<GiftSubmissionAttemptRecord, 'ownerScope' | 'walkInSessionId' | 'updatedAt'>; clearedExisting: boolean; nextKey: string }
  | { kind: 'reconcile' }
  | { kind: 'blocked'; message: string } {
  const { existing, activeScope, submissionKey, isBn, formState } = params;
  const matchesExisting = existing ? doesFormMatchGiftSubmissionRecord(formState, existing) : false;
  let clearedExisting = false;
  let nextKey = submissionKey;
  if (existing && !matchesExisting) {
    const check = confirmNonRecordedAndClearRetryable(activeScope, existing.idempotencyKey);
    if (check.status === 'reconcile') return { kind: 'reconcile' };
    if (check.status === 'blocked') {
      return {
        kind: 'blocked',
        message: isBn
          ? 'একটি অমীমাংসিত দানকর অনুরোধ অপেক্ষমাণ। নতুন তথ্য জমার আগে মূল অনুরোধটি পুনরায় চেষ্টা বা যাচাই করুন।'
          : 'An unresolved Gift Tax submission is pending reconciliation. Retry or reconcile it before starting another payment.',
      };
    }
    clearedExisting = true;
    nextKey = createGiftIdempotencyKey();
  }
  const snapshot = existing && matchesExisting
    ? { ...existing, status: 'in_flight' as const }
    : buildGiftAttemptSnapshot({
        ...formState,
        description: clearedExisting ? '' : formState.description,
        assessmentYear: clearedExisting ? (giftTaxAssessmentYear(formState.giftDate) ?? '') : formState.assessmentYear,
        idempotencyKey: nextKey,
      });
  return { kind: 'ready', snapshot, clearedExisting, nextKey };
}

export function dispatchGiftSubmissionAttempt(params: {
  lockRef: MutableRefObject<boolean>;
  targetSnap: Omit<GiftSubmissionAttemptRecord, 'ownerScope' | 'walkInSessionId' | 'updatedAt'>;
  activeScope: string;
  walkInSessionId?: string;
  isAuthenticated: boolean;
  isBn: boolean;
  unresolvedAttemptRef: MutableRefObject<GiftSubmissionAttemptRecord | null>;
  addTransaction: (payload: ReturnType<typeof buildGiftTransactionPayload>) => PaymentTransaction;
  reconcileWithLedger: () => boolean;
  onSuccess: (tx: PaymentTransaction) => void;
  onFailure: (msg: string) => void;
}) {
  const { targetSnap, activeScope, walkInSessionId, isAuthenticated, isBn } = params;
  const snapExState = evaluateGiftExemptionState({
    donorTin: targetSnap.donor?.tin,
    doneeTin: targetSnap.donee?.tin,
    relationship: targetSnap.relationship,
    relationshipTag: targetSnap.relationshipTag,
    declaredRole: targetSnap.declaredRole ?? 'donor',
    claimExemption: Boolean(targetSnap.claimExemption),
    fullSiblingConfirmed: Boolean(targetSnap.fullSiblingConfirmed),
    exemptionConfirmationKey: targetSnap.exemptionConfirmationKey ?? '',
  });
  const calc = calculateGiftTaxAmount(targetSnap.giftAmountInput, {
    exemptionApplied: snapExState.exemptionApplied,
  });

  const previousAttempt = params.unresolvedAttemptRef.current;
  try {
    writeGiftSubmissionRecord(activeScope, targetSnap, walkInSessionId);
    params.unresolvedAttemptRef.current = {
      ...targetSnap,
      ownerScope: activeScope,
      ...(walkInSessionId ? { walkInSessionId } : {}),
      updatedAt: new Date().toISOString(),
    };
  } catch {
    params.lockRef.current = false;
    params.unresolvedAttemptRef.current = previousAttempt;
    params.onFailure(
      isBn
        ? 'পেমেন্ট সুরক্ষিতভাবে সংরক্ষণ করা যায়নি। দয়া করে আবার চেষ্টা করুন।'
        : 'Could not durably persist Gift Tax submission state before payment. Please verify browser storage and retry.'
    );
    return;
  }

  executePaymentAttempt({
    lockRef: params.lockRef,
    fallbackError: isBn
      ? 'দানকর জমা ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
      : 'Gift tax submission failed. Please review and retry.',
    run: () => {
      const tx = params.addTransaction(
        buildGiftTransactionPayload({
          donor: targetSnap.donor!,
          donee: {
            ...targetSnap.donee!,
            relationship: targetSnap.relationship as GiftRelationship,
            relationshipTag:
              targetSnap.relationship === 'Others'
                ? targetSnap.relationshipTag.trim()
                : targetSnap.relationship,
          },
          relationship: targetSnap.relationship as GiftRelationship,
          relationshipTag: targetSnap.relationshipTag,
          declaredRole: targetSnap.declaredRole ?? 'donor',
          exemptionClaimed: snapExState.claimRequested,
          exemptionEligible: snapExState.eligible,
          exemptionConfirmed: snapExState.confirmationMatches,
          fullSiblingConfirmed: snapExState.fullSiblingConfirmed,
          actualExemptedAmount: calc.actualExemptedAmount,
          taxableAmount: calc.taxableAmount,
          appliedRates: calc.appliedRates,
          giftValue: calc.giftAmount,
          giftDate: targetSnap.giftDate,
          description: targetSnap.description,
          remarks: targetSnap.remarks,
          calculatedTax: calc.calculatedTax,
          payer: targetSnap.payer,
          assessmentYear: targetSnap.assessmentYear,
          channelMode: targetSnap.channelMode as PaymentChannelMode,
          channel: targetSnap.paymentChannel as ActivePaymentChannel,
          isAuthenticated,
          activeScope,
          walkInSessionId,
          idempotencyKey: targetSnap.idempotencyKey,
        })
      );
      verifyRecordedGiftTransaction(tx, activeScope, walkInSessionId);
      return tx;
    },
    onSuccess: params.onSuccess,
    onPostCommitError: (tx) => params.onSuccess(tx),
    onError: (msg) => {
      if (params.reconcileWithLedger()) return;
      const retrySnap = { ...targetSnap, status: 'retryable' as const };
      params.unresolvedAttemptRef.current = {
        ...retrySnap,
        ownerScope: activeScope,
        ...(walkInSessionId ? { walkInSessionId } : {}),
        updatedAt: new Date().toISOString(),
      };
      try {
        writeGiftSubmissionRecord(activeScope, retrySnap, walkInSessionId);
      } catch {
        // Retry state remains held in unresolvedAttemptRef cleanly without sticking lockRef
      }
      params.onFailure(msg);
    },
  });
}
