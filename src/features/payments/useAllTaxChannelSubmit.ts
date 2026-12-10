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
  doesIdempotencyKeyMatchDraft, findCommittedAllTaxTransaction, getDraftIdFromAllTaxIdempotencyKey,
  tryCompleteAllTaxPostCommitCleanup, writeAllTaxSubmissionRecord,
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

interface SubmissionContextMeta {
  key: string; ownerScope: string; walkInSessionId?: string; activeDraftId?: string; payloadSignature: string;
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
  const initDraftId = getDraftIdFromAllTaxIdempotencyKey(params.initialSubmissionKey ?? params.initialCompletedTx?.idempotencyKey) ?? activeDraftId;
  const submissionKeyMetaRef = useRef<SubmissionContextMeta | null>(
    params.initialSubmissionKey && doesIdempotencyKeyMatchDraft(params.initialSubmissionKey, initDraftId)
      ? { key: params.initialSubmissionKey, ownerScope: activeScope, walkInSessionId: initWalkInSid, activeDraftId: initDraftId, payloadSignature }
      : null
  );
  const committedAttemptRef = useRef<(SubmissionContextMeta & { tx: PaymentTransaction }) | null>(
    params.initialPendingCleanup && params.initialCompletedTx
      ? { key: params.initialSubmissionKey ?? params.initialCompletedTx.idempotencyKey ?? createAllTaxIdempotencyKey(initDraftId), ownerScope: activeScope, walkInSessionId: initWalkInSid, activeDraftId: initDraftId, payloadSignature, tx: params.initialCompletedTx }
      : null
  );
  const matchesCurrentContext = (meta: SubmissionContextMeta | null, walkInSessionId?: string) =>
    Boolean(meta && meta.ownerScope === activeScope && meta.walkInSessionId === walkInSessionId && (meta.activeDraftId ?? undefined) === (activeDraftId ?? undefined) && meta.payloadSignature === payloadSignature && doesIdempotencyKeyMatchDraft(meta.key, activeDraftId));

  const prevPayloadSigRef = useRef(payloadSignature);
  useEffect(() => {
    if (prevPayloadSigRef.current === payloadSignature) return;
    prevPayloadSigRef.current = payloadSignature;
    const walkInSid = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
    if (committedAttemptRef.current && matchesCurrentContext(committedAttemptRef.current, walkInSid)) return;
    committedAttemptRef.current = null; attemptEpochRef.current += 1; submissionKeyMetaRef.current = null;
  });

  const resetChannel = (options?: { preserveCleanupPending?: boolean }) => {
    const prevKey = submissionKeyMetaRef.current?.key ?? committedAttemptRef.current?.key;
    const prevDraftId = committedAttemptRef.current?.activeDraftId ?? submissionKeyMetaRef.current?.activeDraftId ?? activeDraftId;
    attemptEpochRef.current += 1; submitLockRef.current = false; submissionKeyMetaRef.current = null; committedAttemptRef.current = null;
    clearAllTaxSubmissionRecord(activeScope, { activeDraftId: prevDraftId, idempotencyKey: prevKey, preserveCleanupPending: options?.preserveCleanupPending });
    setIsSubmitting(false); setCompletedTx(null); setShowReceipt(false); setChannelModeState(''); setPaymentChannelState(''); setChannelError(''); setAcknowledged(false); setAckError(''); setSubmitError('');
  };

  const resetChannelFeedback = (options?: { clearKey?: boolean }) => {
    const walkInSid = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
    if (committedAttemptRef.current && (committedAttemptRef.current.ownerScope !== activeScope || committedAttemptRef.current.walkInSessionId !== walkInSid || (committedAttemptRef.current.activeDraftId ?? undefined) !== (activeDraftId ?? undefined))) committedAttemptRef.current = null;
    if (committedAttemptRef.current) {
      setAcknowledged(true); setAckError(''); setChannelError(''); setSubmitError(buildAllTaxPostCommitErrorMessage(committedAttemptRef.current.tx.transactionRef, isBn)); return;
    }
    if (options?.clearKey) { attemptEpochRef.current += 1; submissionKeyMetaRef.current = null; }
    setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError('');
  };

  const reconcilePendingCommit = (tx: PaymentTransaction, targetDraftId?: string): boolean => {
    const walkInSessionId = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
    const txDraftId = getDraftIdFromAllTaxIdempotencyKey(tx.idempotencyKey);
    if ((isAuthenticated && targetDraftId !== undefined && txDraftId !== targetDraftId) || (!isAuthenticated && txDraftId !== undefined)) return false;
    const verifiedTx = findCommittedAllTaxTransaction({ activeScope, walkInSessionId, idempotencyKey: tx.idempotencyKey, activeDraftId: txDraftId, expectedTxRef: tx.transactionRef, drafts, transactions: transactions ?? [tx] });
    if (!verifiedTx) return false;
    const key = verifiedTx.idempotencyKey || createAllTaxIdempotencyKey(txDraftId);
    const cleanup = tryCompleteAllTaxPostCommitCleanup({ activeScope, walkInSessionId, tx: verifiedTx, activeDraftId: txDraftId, deleteDraft: isAuthenticated ? deleteDraft : undefined });
    setChannelModeState((verifiedTx.paymentChannelMode ?? 'NOW') as PaymentChannelMode);
    setPaymentChannelState((verifiedTx.paymentChannel ?? 'bKash') as ActivePaymentChannel);
    setChannelError(''); setAckError(''); setIsSubmitting(false); setCompletedTx(verifiedTx);
    if (cleanup.ok) {
      submissionKeyMetaRef.current = null; committedAttemptRef.current = null; submitLockRef.current = false;
      setAcknowledged(true); setSubmitError(''); setShowReceipt(isAuthenticated && verifiedTx.status === 'Completed'); setStep('success'); return true;
    }
    submissionKeyMetaRef.current = { key, ownerScope: activeScope, walkInSessionId, activeDraftId: txDraftId, payloadSignature };
    committedAttemptRef.current = { key, ownerScope: activeScope, walkInSessionId, activeDraftId: txDraftId, payloadSignature, tx: verifiedTx };
    writeAllTaxSubmissionRecord(activeScope, { idempotencyKey: key, walkInSessionId, activeDraftId: txDraftId, payloadSignature, status: 'cleanup_pending', txRef: verifiedTx.transactionRef });
    setAcknowledged(true); setSubmitError(buildAllTaxPostCommitErrorMessage(verifiedTx.transactionRef, isBn)); setStep('channel'); return false;
  };

  const handleConfirmPayment = () => {
    if (!isRestrictedOperationAllowed('payment_submit') || submitLockRef.current) return;
    const walkInSessionId = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
    if (!matchesCurrentContext(committedAttemptRef.current, walkInSessionId)) committedAttemptRef.current = null;
    if (!matchesCurrentContext(submissionKeyMetaRef.current, walkInSessionId)) submissionKeyMetaRef.current = null;
    const existingCommitted = committedAttemptRef.current?.tx ?? findCommittedAllTaxTransaction({ activeScope, walkInSessionId, idempotencyKey: submissionKeyMetaRef.current?.key, activeDraftId, drafts, transactions: transactions ?? [] });
    const remarksCheck = validatePaymentRemarks(remarks, isBn);
    if (!existingCommitted && !remarksCheck.valid && remarksCheck.error) { setFormBannerError(remarksCheck.error); setStep('heads'); return; }
    const check = validateHeadRowsForProceed(headRows, isBn);
    if (!existingCommitted && !check.valid) { setRowErrors(check.rowErrors); setFormBannerError(check.bannerError); setStep('heads'); return; }
    if (!isChannelMethodCompatible(channelMode, paymentChannel)) { setChannelError(isBn ? 'অনুগ্রহ করে Pay Now বা OTC চ্যানেল এবং প্রযোজ্য পেমেন্ট মাধ্যম নির্বাচন করুন।' : 'Select both a payment channel (Pay Now or OTC) and a compatible payment method.'); return; }
    if (!acknowledged) { setAckError(isBn ? 'নিশ্চিত করার আগে ঘোষণাটি অনুমোদন করুন।' : 'Please check the explicit acknowledgement box before confirming.'); return; }
    if (existingCommitted) {
      const key = existingCommitted.idempotencyKey || submissionKeyMetaRef.current?.key || createAllTaxIdempotencyKey(activeDraftId);
      const txDraftId = getDraftIdFromAllTaxIdempotencyKey(key);
      submissionKeyMetaRef.current = { key, ownerScope: activeScope, walkInSessionId, activeDraftId: txDraftId, payloadSignature };
      committedAttemptRef.current = { key, ownerScope: activeScope, walkInSessionId, activeDraftId: txDraftId, payloadSignature, tx: existingCommitted };
    } else if (!submissionKeyMetaRef.current) {
      attemptEpochRef.current += 1;
      submissionKeyMetaRef.current = { key: createAllTaxIdempotencyKey(activeDraftId), ownerScope: activeScope, walkInSessionId, activeDraftId, payloadSignature };
    }
    const cleanItems = stripDraftItemFlags(check.items, { clearRemarks: true });
    const nextTotal = calculateItemsTotal(cleanItems);
    const parentCategory = deriveParentCategory(cleanItems);
    const startedEpoch = attemptEpochRef.current;
    const idempotencyKey = submissionKeyMetaRef.current.key;
    const attemptDraftId = getDraftIdFromAllTaxIdempotencyKey(idempotencyKey);
    setChannelError(''); setAckError(''); setSubmitError(''); setIsSubmitting(true);
    executePaymentAttempt({
      lockRef: submitLockRef,
      fallbackError: isBn ? 'পেমেন্ট জমা ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Payment submission failed. Please try again.',
      fallbackPostCommitError: isBn ? 'পেমেন্ট সংরক্ষিত হয়েছে, তবে পরবর্তী পরিষ্কার সম্পন্ন হয়নি।' : 'Your payment was recorded, but post-payment cleanup failed.',
      run: () => {
        if (committedAttemptRef.current && matchesCurrentContext(committedAttemptRef.current, walkInSessionId)) return committedAttemptRef.current.tx;
        writeAllTaxSubmissionRecord(activeScope, { idempotencyKey, walkInSessionId, activeDraftId: attemptDraftId, payloadSignature, status: 'in_flight' });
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
        committedAttemptRef.current = { key: idempotencyKey, ownerScope: activeScope, walkInSessionId, activeDraftId: attemptDraftId, payloadSignature, tx };
        return tx;
      },
      onSuccess: (tx) => {
        const verifiedDraftId = getDraftIdFromAllTaxIdempotencyKey(tx.idempotencyKey ?? idempotencyKey);
        if (isAuthenticated && verifiedDraftId && verifiedDraftId === attemptDraftId && deleteDraft) deleteDraft(verifiedDraftId);
        if (!isAuthenticated && activeScope === 'walkin') clearGuestAllTaxRecovery(walkInSessionId);
        clearAllTaxSubmissionRecord(activeScope, { activeDraftId: verifiedDraftId, idempotencyKey: tx.idempotencyKey ?? idempotencyKey });
        if (attemptEpochRef.current !== startedEpoch) return;
        submissionKeyMetaRef.current = null; committedAttemptRef.current = null; submitLockRef.current = false;
        setIsSubmitting(false); setCompletedTx(tx); setShowReceipt(isAuthenticated && tx.status === 'Completed'); setStep('success');
      },
      onPostCommitError: (tx) => {
        const verifiedDraftId = getDraftIdFromAllTaxIdempotencyKey(tx.idempotencyKey ?? idempotencyKey);
        writeAllTaxSubmissionRecord(activeScope, { idempotencyKey, walkInSessionId, activeDraftId: verifiedDraftId, payloadSignature, status: 'cleanup_pending', txRef: tx.transactionRef });
        if (attemptEpochRef.current === startedEpoch) { setIsSubmitting(false); setCompletedTx(tx); setSubmitError(buildAllTaxPostCommitErrorMessage(tx.transactionRef, isBn)); }
      },
      onError: (msg) => { clearAllTaxSubmissionRecord(activeScope, { activeDraftId: attemptDraftId, idempotencyKey }); if (attemptEpochRef.current === startedEpoch) { setIsSubmitting(false); setSubmitError(msg); } },
    });
  };

  return {
    channelMode, paymentChannel, channelError, acknowledged, ackError, submitError, isSubmitting, completedTx, showReceipt, setShowReceipt,
    activeSubmissionKey: committedAttemptRef.current?.key ?? submissionKeyMetaRef.current?.key, reconcilePendingCommit,
    setChannelMode: (m: PaymentChannelMode) => { setChannelModeState(m); if (!isChannelMethodCompatible(m, paymentChannel)) setPaymentChannelState(''); resetChannelFeedback({ clearKey: true }); },
    setPaymentChannel: (ch: ActivePaymentChannel) => { setPaymentChannelState(ch); resetChannelFeedback({ clearKey: true }); },
    setAcknowledged: (c: boolean) => { setAcknowledged(c); if (c) setAckError(''); },
    resetChannelFeedback: () => resetChannelFeedback(), resetChannel, handleConfirmPayment,
  };
}
