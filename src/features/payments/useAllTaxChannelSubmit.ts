import { useEffect, useRef, useState } from 'react';
import { isChannelMethodCompatible, type ActivePaymentChannel, type PaymentChannelMode } from '../../components/payments/paymentChannels';
import { executePaymentAttempt } from '../../components/payments/paymentSubmission';
import { resolveSubmittedTxStatus } from '../../components/payments/transactionDisplayUtils';
import { getActiveWalkInSessionId } from '../../shared/accountSession';
import type { DomainStateContextValue } from '../../shared/domainContextTypes';
import { clearGuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import type { PaymentTransaction } from '../../types/tax';
import type { AllTaxStep } from './allTaxFlowUtils';
import { deriveParentCategory, validatePaymentRemarks } from './allTaxLogic';
import type { AllTaxHeadRow, HeadRowError } from './allTaxRowLogic';
import { validateHeadRowsForProceed } from './allTaxRowValidation';
import { calculateItemsTotal, stripDraftItemFlags } from './allTaxSeedLogic';

function nextAllTaxIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `alltax-${crypto.randomUUID()}`;
  }
  return `alltax-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface UseAllTaxChannelSubmitParams {
  isBn: boolean;
  activeScope: string;
  isAuthenticated: boolean;
  initialChannelMode: PaymentChannelMode | '';
  initialPaymentChannel: ActivePaymentChannel | '';
  headRows: readonly AllTaxHeadRow[];
  payerAndRecipients: { payerTin: string; payerName: string; beneficiaryTin?: string; beneficiaryName?: string };
  receiptMobile: string;
  receiptEmail: string;
  nbrNoticeRef: string;
  remarks: string;
  activeDraftId?: string;
  addTransaction: DomainStateContextValue['addTransaction'];
  deleteDraft?: DomainStateContextValue['deleteDraft'];
  setStep: (step: AllTaxStep) => void;
  setRowErrors: (errors: Record<string, HeadRowError>) => void;
  setFormBannerError: (msg: string) => void;
}

export function useAllTaxChannelSubmit(params: UseAllTaxChannelSubmitParams) {
  const {
    isBn, activeScope, isAuthenticated, headRows, payerAndRecipients,
    receiptMobile, receiptEmail, nbrNoticeRef, remarks, activeDraftId, addTransaction, deleteDraft, setStep, setRowErrors, setFormBannerError,
  } = params;
  const [channelMode, setChannelModeState] = useState<PaymentChannelMode | ''>(params.initialChannelMode);
  const [paymentChannel, setPaymentChannelState] = useState<ActivePaymentChannel | ''>(params.initialPaymentChannel);
  const [channelError, setChannelError] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [ackError, setAckError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const submitLockRef = useRef(false);
  const submissionKeyRef = useRef<string | null>(null);

  const payloadSignature = JSON.stringify({
    activeScope,
    isAuthenticated,
    payerTin: payerAndRecipients.payerTin,
    beneficiaryTin: payerAndRecipients.beneficiaryTin ?? '',
    receiptMobile,
    receiptEmail,
    nbrNoticeRef,
    remarks,
    channelMode,
    paymentChannel,
    rows: headRows.map((r) => [r.taxpayerTin, r.headId, r.assessmentYear, r.amountInput]),
  });
  useEffect(() => {
    submissionKeyRef.current = null;
  }, [payloadSignature]);

  const resetChannel = () => {
    submitLockRef.current = false;
    submissionKeyRef.current = null;
    setIsSubmitting(false);
    setCompletedTx(null);
    setShowReceipt(false);
    setChannelModeState('');
    setPaymentChannelState('');
    setChannelError('');
    setAcknowledged(false);
    setAckError('');
    setSubmitError('');
  };

  const resetChannelFeedback = () => {
    submissionKeyRef.current = null;
    setAcknowledged(false);
    setAckError('');
    setChannelError('');
    setSubmitError('');
  };

  const handleConfirmPayment = () => {
    if (!isRestrictedOperationAllowed('payment_submit') || submitLockRef.current) return;
    const remarksCheck = validatePaymentRemarks(remarks, isBn);
    if (!remarksCheck.valid && remarksCheck.error) { setFormBannerError(remarksCheck.error); setStep('heads'); return; }
    const check = validateHeadRowsForProceed(headRows, isBn);
    if (!check.valid) { setRowErrors(check.rowErrors); setFormBannerError(check.bannerError); setStep('heads'); return; }
    if (!isChannelMethodCompatible(channelMode, paymentChannel)) {
      setChannelError(isBn ? 'অনুগ্রহ করে Pay Now বা OTC চ্যানেল এবং প্রযোজ্য পেমেন্ট মাধ্যম নির্বাচন করুন।' : 'Select both a payment channel (Pay Now or OTC) and a compatible payment method.');
      return;
    }
    if (!acknowledged) { setAckError(isBn ? 'নিশ্চিত করার আগে ঘোষণাটি অনুমোদন করুন।' : 'Please check the explicit acknowledgement box before confirming.'); return; }
    const cleanItems = stripDraftItemFlags(check.items, { clearRemarks: true });
    const nextTotal = calculateItemsTotal(cleanItems);
    const parentCategory = deriveParentCategory(cleanItems);
    if (!submissionKeyRef.current) submissionKeyRef.current = nextAllTaxIdempotencyKey();
    const idempotencyKey = submissionKeyRef.current;
    const walkInSessionId = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
    setChannelError(''); setAckError(''); setSubmitError(''); setIsSubmitting(true);
    executePaymentAttempt({
      lockRef: submitLockRef,
      fallbackError: isBn ? 'পেমেন্ট জমা ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Payment submission failed. Please try again.',
      run: () => addTransaction({
        idempotencyKey,
        ...(walkInSessionId ? { walkInSessionId } : {}),
        taxpayerTin: payerAndRecipients.payerTin, taxpayerName: payerAndRecipients.payerName, ownerScope: activeScope,
        originMode: isAuthenticated ? 'signed_in' : 'walk_in',
        beneficiaryTin: payerAndRecipients.beneficiaryTin, beneficiaryName: payerAndRecipients.beneficiaryName,
        receiptMobile: receiptMobile.trim() || undefined,
        receiptEmail: receiptEmail.trim() || undefined,
        nbrNoticeReference: nbrNoticeRef.trim() || undefined,
        remarks: remarks.length > 0 ? remarks : undefined,
        category: parentCategory, items: cleanItems, totalAmount: nextTotal,
        paymentChannelMode: channelMode as PaymentChannelMode, paymentChannel: paymentChannel as ActivePaymentChannel,
        status: resolveSubmittedTxStatus(nextTotal, channelMode as PaymentChannelMode, paymentChannel as ActivePaymentChannel),
      }),
      onSuccess: (tx) => { submissionKeyRef.current = null; if (activeDraftId && deleteDraft) deleteDraft(activeDraftId); clearGuestAllTaxRecovery(); setIsSubmitting(false); setCompletedTx(tx); setShowReceipt(isAuthenticated && tx.status === 'Completed'); setStep('success'); },
      onError: (msg) => { setIsSubmitting(false); setSubmitError(msg); },
    });
  };

  return {
    channelMode, paymentChannel, channelError, acknowledged, ackError, submitError, isSubmitting, completedTx, showReceipt, setShowReceipt,
    setChannelMode: (m: PaymentChannelMode) => { setChannelModeState(m); if (!isChannelMethodCompatible(m, paymentChannel)) setPaymentChannelState(''); resetChannelFeedback(); },
    setPaymentChannel: (ch: ActivePaymentChannel) => { setPaymentChannelState(ch); resetChannelFeedback(); },
    setAcknowledged: (c: boolean) => { setAcknowledged(c); if (c) setAckError(''); },
    resetChannelFeedback, resetChannel, handleConfirmPayment,
  };
}
