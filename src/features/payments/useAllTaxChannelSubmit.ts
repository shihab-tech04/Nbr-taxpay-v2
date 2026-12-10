import { useEffect, useRef, useState } from 'react';
import { isChannelMethodCompatible, type ActivePaymentChannel, type PaymentChannelMode } from '../../components/payments/paymentChannels';
import { executePaymentAttempt } from '../../components/payments/paymentSubmission';
import { resolveSubmittedTxStatus } from '../../components/payments/transactionDisplayUtils';
import { getActiveWalkInSessionId } from '../../shared/accountSession';
import type { DomainStateContextValue } from '../../shared/domainContextTypes';
import { clearGuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import type { PaymentDraft, PaymentTransaction } from '../../types/tax';
import type { AllTaxStep } from './allTaxFlowUtils';
import { deriveParentCategory, validatePaymentRemarks } from './allTaxLogic';
import type { AllTaxHeadRow, HeadRowError } from './allTaxRowLogic';
import { validateHeadRowsForProceed } from './allTaxRowValidation';
import { calculateItemsTotal, stripDraftItemFlags } from './allTaxSeedLogic';
import {
  buildAllTaxPostCommitErrorMessage, clearAllTaxSubmissionRecord, createAllTaxIdempotencyKey,
  findCommittedAllTaxTransaction, tryCompleteAllTaxPostCommitCleanup, writeAllTaxSubmissionRecord,
} from './allTaxSubmissionStorage';

interface UseAllTaxChannelSubmitParams {
  isBn: boolean; activeScope: string; isAuthenticated: boolean;
  initialChannelMode: PaymentChannelMode | ''; initialPaymentChannel: ActivePaymentChannel | '';
  initialCompletedTx?: PaymentTransaction | null; initialSubmissionKey?: string;
  initialPendingCleanup?: boolean; initialAcknowledged?: boolean; initialSubmitError?: string;
  headRows: readonly AllTaxHeadRow[];
  payerAndRecipients: { payerTin: string; payerName: string; beneficiaryTin?: string; beneficiaryName?: string };
  receiptMobile: string; receiptEmail: string; nbrNoticeRef: string; remarks: string;
  activeDraftId?: string; drafts?: readonly PaymentDraft[]; transactions?: readonly PaymentTransaction[];
  addTransaction: DomainStateContextValue['addTransaction']; deleteDraft?: DomainStateContextValue['deleteDraft'];
  setStep: (step: AllTaxStep) => void; setRowErrors: (errors: Record<string, HeadRowError>) => void; setFormBannerError: (msg: string) => void;
}

export function useAllTaxChannelSubmit(params: UseAllTaxChannelSubmitParams) {
  const {
    isBn, activeScope, isAuthenticated, headRows, payerAndRecipients,
    receiptMobile, receiptEmail, nbrNoticeRef, remarks, activeDraftId, drafts, transactions, addTransaction, deleteDraft, setStep, setRowErrors, setFormBannerError,
  } = params;
  const [channelMode, setChannelModeState] = useState<PaymentChannelMode | ''>(params.initialChannelMode);
  const [paymentChannel, setPaymentChannelState] = useState<ActivePaymentChannel | ''>(params.initialPaymentChannel);
  const [channelError, setChannelError] = useState('');
  const [acknowledged, setAcknowledged] = useState(Boolean(params.initialAcknowledged));
  const [ackError, setAckError] = useState('');
  const [submitError, setSubmitError] = useState(params.initialSubmitError ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(params.initialCompletedTx ?? null);
  const [showReceipt, setShowReceipt] = useState(false);
  const submitLockRef = useRef(false);
  const attemptEpochRef = useRef(0);

  const payloadSignature = JSON.stringify({
    activeScope, isAuthenticated, activeDraftId: activeDraftId ?? '',
    payerTin: payerAndRecipients.payerTin, beneficiaryTin: payerAndRecipients.beneficiaryTin ?? '',
    receiptMobile, receiptEmail, nbrNoticeRef, remarks, channelMode, paymentChannel,
    rows: headRows.map((r) => [r.taxpayerTin, r.headId, r.assessmentYear, r.amountInput]),
  });
  const initWalkInSid = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
  const submissionKeyMetaRef = useRef<{ key: string; ownerScope: string; walkInSessionId?: string; payloadSignature: string } | null>(
    params.initialSubmissionKey ? { key: params.initialSubmissionKey, ownerScope: activeScope, walkInSessionId: initWalkInSid, payloadSignature } : null
  );
  const committedAttemptRef = useRef<{ key: string; ownerScope: string; walkInSessionId?: string; payloadSignature: string; tx: PaymentTransaction } | null>(
    params.initialPendingCleanup && params.initialCompletedTx
      ? { key: params.initialSubmissionKey ?? params.initialCompletedTx.idempotencyKey ?? createAllTaxIdempotencyKey(activeDraftId), ownerScope: activeScope, walkInSessionId: initWalkInSid, payloadSignature, tx: params.initialCompletedTx }
      : null
  );
  const prevPayloadSigRef = useRef(payloadSignature);
  useEffect(() => {
    if (prevPayloadSigRef.current === payloadSignature) return;
    prevPayloadSigRef.current = payloadSignature;
    if (committedAttemptRef.current) return;
    attemptEpochRef.current += 1; submissionKeyMetaRef.current = null;
  }, [payloadSignature]);

  const resetChannel = () => {
    attemptEpochRef.current += 1; submitLockRef.current = false;
    submissionKeyMetaRef.current = null; committedAttemptRef.current = null;
    clearAllTaxSubmissionRecord(activeScope);
    setIsSubmitting(false); setCompletedTx(null); setShowReceipt(false);
    setChannelModeState(''); setPaymentChannelState(''); setChannelError('');
    setAcknowledged(false); setAckError(''); setSubmitError('');
  };

  const resetChannelFeedback = (options?: { clearKey?: boolean }) => {
    if (committedAttemptRef.current) {
      setAcknowledged(true); setAckError(''); setChannelError('');
      setSubmitError(buildAllTaxPostCommitErrorMessage(committedAttemptRef.current.tx.transactionRef, isBn));
      return;
    }
    if (options?.clearKey) { attemptEpochRef.current += 1; submissionKeyMetaRef.current = null; }
    setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError('');
  };

  const reconcilePendingCommit = (tx: PaymentTransaction, targetDraftId?: string): boolean => {
    const walkInSessionId = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
    const key = tx.idempotencyKey || createAllTaxIdempotencyKey(targetDraftId);
    const cleanup = tryCompleteAllTaxPostCommitCleanup({ activeScope, activeDraftId: targetDraftId, deleteDraft: isAuthenticated ? deleteDraft : undefined });
    setChannelModeState((tx.paymentChannelMode ?? 'NOW') as PaymentChannelMode);
    setPaymentChannelState((tx.paymentChannel ?? 'bKash') as ActivePaymentChannel);
    setChannelError(''); setAckError(''); setIsSubmitting(false); setCompletedTx(tx);
    if (cleanup.ok) {
      submissionKeyMetaRef.current = null; committedAttemptRef.current = null; submitLockRef.current = false;
      setAcknowledged(true); setSubmitError(''); setShowReceipt(isAuthenticated && tx.status === 'Completed'); setStep('success');
      return true;
    }
    submissionKeyMetaRef.current = { key, ownerScope: activeScope, walkInSessionId, payloadSignature };
    committedAttemptRef.current = { key, ownerScope: activeScope, walkInSessionId, payloadSignature, tx };
    writeAllTaxSubmissionRecord(activeScope, { idempotencyKey: key, walkInSessionId, activeDraftId: targetDraftId, payloadSignature, status: 'cleanup_pending', txRef: tx.transactionRef });
    setAcknowledged(true); setSubmitError(buildAllTaxPostCommitErrorMessage(tx.transactionRef, isBn)); setStep('channel');
    return false;
  };

  const handleConfirmPayment = () => {
    if (!isRestrictedOperationAllowed('payment_submit') || submitLockRef.current) return;
    const walkInSessionId = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
    const matchesContext = (meta: { ownerScope: string; walkInSessionId?: string; payloadSignature: string } | null) =>
      Boolean(meta && meta.ownerScope === activeScope && meta.walkInSessionId === walkInSessionId && meta.payloadSignature === payloadSignature);
    const existingCommitted = committedAttemptRef.current?.tx ?? findCommittedAllTaxTransaction({
      activeScope, walkInSessionId, idempotencyKey: submissionKeyMetaRef.current?.key, activeDraftId, drafts, transactions: transactions ?? [],
    });
    const remarksCheck = validatePaymentRemarks(remarks, isBn);
    if (!existingCommitted && !remarksCheck.valid && remarksCheck.error) { setFormBannerError(remarksCheck.error); setStep('heads'); return; }
    const check = validateHeadRowsForProceed(headRows, isBn);
    if (!existingCommitted && !check.valid) { setRowErrors(check.rowErrors); setFormBannerError(check.bannerError); setStep('heads'); return; }
    if (!isChannelMethodCompatible(channelMode, paymentChannel)) {
      setChannelError(isBn ? 'অনুগ্রহ করে Pay Now বা OTC চ্যানেল এবং প্রযোজ্য পেমেন্ট মাধ্যম নির্বাচন করুন।' : 'Select both a payment channel (Pay Now or OTC) and a compatible payment method.');
      return;
    }
    if (!acknowledged) { setAckError(isBn ? 'নিশ্চিত করার আগে ঘোষণাটি অনুমোদন করুন।' : 'Please check the explicit acknowledgement box before confirming.'); return; }
    if (existingCommitted) {
      const key = existingCommitted.idempotencyKey || submissionKeyMetaRef.current?.key || createAllTaxIdempotencyKey(activeDraftId);
      submissionKeyMetaRef.current = { key, ownerScope: activeScope, walkInSessionId, payloadSignature };
      committedAttemptRef.current = { key, ownerScope: activeScope, walkInSessionId, payloadSignature, tx: existingCommitted };
    } else {
      if (!matchesContext(committedAttemptRef.current)) committedAttemptRef.current = null;
      if (!matchesContext(submissionKeyMetaRef.current)) {
        attemptEpochRef.current += 1;
        submissionKeyMetaRef.current = { key: createAllTaxIdempotencyKey(activeDraftId), ownerScope: activeScope, walkInSessionId, payloadSignature };
      }
    }
    const cleanItems = stripDraftItemFlags(check.items, { clearRemarks: true });
    const nextTotal = calculateItemsTotal(cleanItems);
    const parentCategory = deriveParentCategory(cleanItems);
    const startedEpoch = attemptEpochRef.current;
    const idempotencyKey = submissionKeyMetaRef.current!.key;
    setChannelError(''); setAckError(''); setSubmitError(''); setIsSubmitting(true);
    executePaymentAttempt({
      lockRef: submitLockRef,
      fallbackError: isBn ? 'পেমেন্ট জমা ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Payment submission failed. Please try again.',
      fallbackPostCommitError: isBn ? 'পেমেন্ট সংরক্ষিত হয়েছে, তবে পরবর্তী পরিষ্কার সম্পন্ন হয়নি।' : 'Your payment was recorded, but post-payment cleanup failed.',
      run: () => {
        if (committedAttemptRef.current && committedAttemptRef.current.ownerScope === activeScope && committedAttemptRef.current.walkInSessionId === walkInSessionId) return committedAttemptRef.current.tx;
        writeAllTaxSubmissionRecord(activeScope, { idempotencyKey, walkInSessionId, activeDraftId, payloadSignature, status: 'in_flight' });
        const tx = addTransaction({
          idempotencyKey, ...(walkInSessionId ? { walkInSessionId } : {}),
          taxpayerTin: payerAndRecipients.payerTin, taxpayerName: payerAndRecipients.payerName, ownerScope: activeScope, originMode: isAuthenticated ? 'signed_in' : 'walk_in',
          beneficiaryTin: payerAndRecipients.beneficiaryTin, beneficiaryName: payerAndRecipients.beneficiaryName,
          receiptMobile: receiptMobile.trim() || undefined, receiptEmail: receiptEmail.trim() || undefined,
          nbrNoticeReference: nbrNoticeRef.trim() || undefined, remarks: remarks.length > 0 ? remarks : undefined,
          category: parentCategory, items: cleanItems, totalAmount: nextTotal,
          paymentChannelMode: channelMode as PaymentChannelMode, paymentChannel: paymentChannel as ActivePaymentChannel,
          status: resolveSubmittedTxStatus(nextTotal, channelMode as PaymentChannelMode, paymentChannel as ActivePaymentChannel),
        });
        committedAttemptRef.current = { key: idempotencyKey, ownerScope: activeScope, walkInSessionId, payloadSignature, tx };
        return tx;
      },
      onSuccess: (tx) => {
        if (activeDraftId && deleteDraft) deleteDraft(activeDraftId);
        clearGuestAllTaxRecovery(); clearAllTaxSubmissionRecord(activeScope);
        if (attemptEpochRef.current !== startedEpoch) return;
        submissionKeyMetaRef.current = null; committedAttemptRef.current = null; submitLockRef.current = false;
        setIsSubmitting(false); setCompletedTx(tx); setShowReceipt(isAuthenticated && tx.status === 'Completed'); setStep('success');
      },
      onPostCommitError: (tx) => {
        writeAllTaxSubmissionRecord(activeScope, { idempotencyKey, walkInSessionId, activeDraftId, payloadSignature, status: 'cleanup_pending', txRef: tx.transactionRef });
        if (attemptEpochRef.current !== startedEpoch) return;
        setIsSubmitting(false); setCompletedTx(tx); setSubmitError(buildAllTaxPostCommitErrorMessage(tx.transactionRef, isBn));
      },
      onError: (msg) => {
        clearAllTaxSubmissionRecord(activeScope);
        if (attemptEpochRef.current !== startedEpoch) return;
        setIsSubmitting(false); setSubmitError(msg);
      },
    });
  };

  return {
    channelMode, paymentChannel, channelError, acknowledged, ackError, submitError, isSubmitting, completedTx, showReceipt, setShowReceipt,
    activeSubmissionKey: committedAttemptRef.current?.key ?? submissionKeyMetaRef.current?.key,
    reconcilePendingCommit,
    setChannelMode: (m: PaymentChannelMode) => { setChannelModeState(m); if (!isChannelMethodCompatible(m, paymentChannel)) setPaymentChannelState(''); resetChannelFeedback({ clearKey: true }); },
    setPaymentChannel: (ch: ActivePaymentChannel) => { setPaymentChannelState(ch); resetChannelFeedback({ clearKey: true }); },
    setAcknowledged: (c: boolean) => { setAcknowledged(c); if (c) setAckError(''); },
    resetChannelFeedback: () => resetChannelFeedback(), resetChannel, handleConfirmPayment,
  };
}
