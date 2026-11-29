import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { isChannelMethodCompatible, type ActivePaymentChannel, type PaymentChannelMode } from '../../components/payments/paymentChannels';
import { executePaymentAttempt } from '../../components/payments/paymentSubmission';
import { getDhakaTodayYmd } from '../../design-system/forms';
import { getActiveWalkInSessionId, rotateWalkInSessionId } from '../../shared/accountSession';
import { useApp } from '../../shared/AppContext';
import { clearGuestGiftRecovery } from '../../shared/guestSessionRecovery';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import type { PaymentTransaction } from '../../types/tax';
import { buildGiftTransactionPayload, CURRENT_GIFT_ASSESSMENT_YEAR, resolveGiftTaxRouteSeed } from './giftTaxFlowUtils';
import { calculateGiftTaxAmount, canUndoGiftPartyRemoval, isGiftRelationshipValid, lookupGiftTaxpayer, validateGiftPartiesStep, validateGiftValuationStep } from './giftTaxLogic';
import { createInitialGiftPayer, getGiftLookupError, getGiftStage1EditErrors, validateGiftPayerDetails, type GiftActualPayerInput } from './giftTaxPayerValidation';
import { clearAcknowledgedGiftSubmission, createGiftIdempotencyKey, findPersistedGiftTransaction, hasUnresolvedGiftSubmission, syncGiftFlowRecoverySnapshot, verifyRecordedGiftTransaction, writeGiftSubmissionRecord } from './giftTaxSubmissionStorage';
import type { GiftFlowStep, GiftFormErrors, GiftPartyRecord, GiftRelationship, GiftRouteState, RemovedPartyUndoState } from './giftTaxTypes';

export function useGiftTaxFlow() {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user, activeScope, beneficiaries, transactions, addTransaction } = useApp();
  const [seed] = useState(() => resolveGiftTaxRouteSeed({ routeState: (location.state ?? null) as GiftRouteState | null, draftIdParam: searchParams.get('draftId'), reuseRefParam: searchParams.get('reuseRef'), transactions, activeScope, isAuthenticated, userTin: user.tin }));

  const [stage, setStage] = useState<1 | 2 | 3>(seed.stage);
  const [step, setStep] = useState<GiftFlowStep>(seed.step);
  const [donor, setDonor] = useState<GiftPartyRecord | null>(seed.donor);
  const [donee, setDonee] = useState<GiftPartyRecord | null>(seed.donee);
  const [editingParty, setEditingParty] = useState<{ donor: boolean; donee: boolean }>({ donor: false, donee: false });
  const [donorTinInput, setDonorTinInput] = useState(seed.donorTinInput);
  const [doneeTinInput, setDoneeTinInput] = useState(seed.doneeTinInput);
  const [donorLookupResult, setDonorLookupResult] = useState<GiftPartyRecord | null>(null);
  const [doneeLookupResult, setDoneeLookupResult] = useState<GiftPartyRecord | null>(null);
  const [donorLookupError, setDonorLookupError] = useState('');
  const [doneeLookupError, setDoneeLookupError] = useState('');
  const [relationship, setRelationship] = useState<GiftRelationship | ''>(seed.relationship);
  const [relationshipTag, setRelationshipTag] = useState(seed.relationshipTag);
  const [undoParty, setUndoParty] = useState<RemovedPartyUndoState | null>(null);
  const [giftAmountInput, setGiftAmountInput] = useState(seed.giftAmountInput);
  const [giftDate, setGiftDate] = useState(seed.giftDate);
  const [description, setDescription] = useState(seed.description);
  const [remarks, setRemarks] = useState(seed.remarks);
  const [payer, setPayer] = useState<GiftActualPayerInput>(() => seed.payer ?? createInitialGiftPayer({ isAuthenticated, user }));
  const [channelMode, setChannelModeState] = useState<PaymentChannelMode | ''>(seed.channelMode);
  const [paymentChannel, setPaymentChannelState] = useState<ActivePaymentChannel | ''>(seed.paymentChannel);
  const [channelError, setChannelError] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [ackError, setAckError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<GiftFormErrors>({});
  const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(seed.completedTx);
  const [showReceipt, setShowReceipt] = useState(false);
  const submitLockRef = useRef(false);
  const submissionKeyRef = useRef<string>(seed.idempotencyKey);
  const unresolvedRef = useRef<boolean>(seed.hasUnresolvedSubmission);
  const walkInSessionRef = useRef<string | undefined>(activeScope === 'walkin' ? (seed.walkInSessionId ?? getActiveWalkInSessionId()) : undefined);
  const recordedKeysRef = useRef<Set<string>>(new Set());

  const calculation = calculateGiftTaxAmount(giftAmountInput);
  const valuationCurrentErrors = validateGiftValuationStep({ giftAmountInput, description, giftDate, remarks }, lang, getDhakaTodayYmd());
  const hasValidatedEstimate = Boolean(completedTx || (Object.keys(valuationCurrentErrors).length === 0 && calculation.giftAmount > 0));
  const isDirty = Boolean(step !== 'success' && step !== 'SIMULATED_NO_TAX' && (donor || donee || donorTinInput || doneeTinInput || relationship || giftAmountInput || description || giftDate || remarks));

  const acknowledgeTx = (tx: PaymentTransaction, activeKey: string) => {
    recordedKeysRef.current.add(activeKey); unresolvedRef.current = false;
    writeGiftSubmissionRecord(activeScope, { stage: 3, step: 'success', donor, donee, relationship, relationshipTag, giftAmountInput, giftDate, description, remarks, payer, assessmentYear: seed.assessmentYear, channelMode, paymentChannel, idempotencyKey: activeKey, status: 'acknowledged', txRef: tx.transactionRef }, walkInSessionRef.current);
    clearGuestGiftRecovery(); setIsSubmitting(false); setCompletedTx(tx); setShowReceipt(isAuthenticated && tx.status === 'Completed'); setStep('success');
  };
  const reconcileWithLedger = (): boolean => {
    const activeKey = submissionKeyRef.current;
    if (step === 'success' || !activeKey) return false;
    const existing = findPersistedGiftTransaction(transactions, activeKey, activeScope, walkInSessionRef.current);
    if (!existing) return false;
    acknowledgeTx(existing, activeKey); return true;
  };
  useEffect(() => {
    syncGiftFlowRecoverySnapshot({ activeScope, isAuthenticated, isUnresolved: unresolvedRef.current, isSubmitting, reconcileWithLedger, stage, step, donor, donee, donorTinInput, doneeTinInput, relationship, relationshipTag, giftAmountInput, giftDate, description, remarks, payer, channelMode, paymentChannel, assessmentYear: CURRENT_GIFT_ASSESSMENT_YEAR, submissionKey: submissionKeyRef.current });
  });
  const preserveOrRotateKey = () => {
    if (reconcileWithLedger()) return;
    if (unresolvedRef.current || hasUnresolvedGiftSubmission(activeScope)) { unresolvedRef.current = true; return; }
    submissionKeyRef.current = createGiftIdempotencyKey(); clearAcknowledgedGiftSubmission(activeScope);
  };
  const updatePayerField = (field: keyof GiftActualPayerInput, val: string) => { preserveOrRotateKey(); setPayer((p) => ({ ...p, [field]: val })); if (errors[field]) setErrors((p) => ({ ...p, [field]: undefined })); setSubmitError(''); };
  const setChannelMode = (mode: PaymentChannelMode) => { preserveOrRotateKey(); setChannelModeState(mode); if (!isChannelMethodCompatible(mode, paymentChannel)) setPaymentChannelState(''); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); };
  const setPaymentChannel = (ch: ActivePaymentChannel) => { preserveOrRotateKey(); setPaymentChannelState(ch); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); };
  const runPartyLookup = (role: 'donor' | 'donee') => {
    const match = lookupGiftTaxpayer(role === 'donor' ? donorTinInput : doneeTinInput, beneficiaries); const err = match ? '' : getGiftLookupError(role, isBn);
    if (role === 'donor') { setDonorLookupResult(match); setDonorLookupError(err); } else { setDoneeLookupResult(match); setDoneeLookupError(err); }
  };
  const handleAddDonor = () => {
    if (!donorLookupResult || (donee && donorLookupResult.tin === donee.tin)) return;
    preserveOrRotateKey(); setDonor(donorLookupResult); setEditingParty((p) => ({ ...p, donor: false }));
    setDonorLookupResult(null); setDonorTinInput(''); setUndoParty(null); setAcknowledged(false); setErrors((p) => ({ ...p, donor: undefined }));
  };
  const handleAddDonee = () => {
    if (!doneeLookupResult || (donor && doneeLookupResult.tin === donor.tin)) return;
    if (!isGiftRelationshipValid(relationship, relationshipTag)) {
      setErrors((p) => ({ ...p, relationship: !relationship ? (isBn ? 'গ্রহীতার সম্পর্ক নির্বাচন করুন।' : 'Select a valid Donee relationship.') : undefined, relationshipTag: relationship === 'Others' ? (isBn ? 'অন্যান্য সম্পর্কের বিবরণ (১–৮০ অক্ষর) লিখুন।' : 'Custom relationship description (1–80 characters) is required.') : undefined })); return;
    }
    preserveOrRotateKey(); setDonee({ ...doneeLookupResult, relationship: relationship || undefined, relationshipTag: relationship === 'Others' ? relationshipTag.trim() : relationship });
    setEditingParty((p) => ({ ...p, donee: false })); setDoneeLookupResult(null); setDoneeTinInput('');
    setUndoParty(null); setAcknowledged(false); setErrors((p) => ({ ...p, donee: undefined, relationship: undefined, relationshipTag: undefined }));
  };
  const handleSelectRelationship = (nextRel: GiftRelationship) => {
    preserveOrRotateKey(); setRelationship(nextRel); const nextTag = nextRel === 'Others' ? (relationship === 'Others' ? relationshipTag : '') : nextRel;
    setRelationshipTag(nextTag); if (donee) setDonee({ ...donee, relationship: nextRel, relationshipTag: nextRel === 'Others' ? nextTag.trim() : nextRel });
    setErrors((p) => ({ ...p, relationship: undefined, relationshipTag: undefined }));
  };
  const handleChangeRelationshipTag = (nextTag: string) => {
    preserveOrRotateKey(); setRelationshipTag(nextTag);
    if (donee && relationship === 'Others') setDonee({ ...donee, relationshipTag: nextTag.trim() });
    if (errors.relationshipTag) setErrors((p) => ({ ...p, relationshipTag: undefined }));
  };
  const handleEditParty = (role: 'donor' | 'donee') => {
    if (role === 'donor' && donor) { setDonorTinInput(donor.tin); setDonorLookupResult(null); setDonorLookupError(''); setEditingParty((p) => ({ ...p, donor: true })); }
    else if (role === 'donee' && donee) { setDoneeTinInput(donee.tin); setDoneeLookupResult(null); setDoneeLookupError(''); setEditingParty((p) => ({ ...p, donee: true })); }
    setAcknowledged(false); setStep('stages'); setStage(1);
  };
  const handleCancelEditParty = (role: 'donor' | 'donee') => {
    setEditingParty((p) => ({ ...p, [role]: false }));
    if (role === 'donor') { setDonorTinInput(''); setDonorLookupResult(null); setDonorLookupError(''); }
    else { setDoneeTinInput(''); setDoneeLookupResult(null); setDoneeLookupError(''); if (donee?.relationship) { setRelationship(donee.relationship); setRelationshipTag(donee.relationshipTag ?? ''); } }
  };
  const handleRemoveParty = (role: 'donor' | 'donee') => {
    preserveOrRotateKey(); setAcknowledged(false); setEditingParty((p) => ({ ...p, [role]: false }));
    if (role === 'donor' && donor) { setUndoParty({ role: 'donor', party: donor }); setDonor(null); setDonorTinInput(''); setDonorLookupResult(null); }
    else if (role === 'donee' && donee) { setUndoParty({ role: 'donee', party: donee, relationship, relationshipTag }); setDonee(null); setDoneeTinInput(''); setDoneeLookupResult(null); setRelationship(''); setRelationshipTag(''); }
    setStep('stages'); setStage(1);
  };
  const handleUndoRemove = () => {
    if (!undoParty) return;
    const check = canUndoGiftPartyRemoval(undoParty, donor, donee);
    if (!check.ok) { if (check.reason === 'duplicate_tin') setErrors((p) => ({ ...p, [undoParty.role]: isBn ? 'পূর্বাবস্থায় ফেরানো সম্ভব নয়: দাতা ও গ্রহীতার টিআইএন একই হতে পারবে না।' : 'Cannot undo: Donor and Donee cannot share the same 12-digit TIN.' })); return; }
    preserveOrRotateKey();
    if (undoParty.role === 'donor') setDonor(undoParty.party); else { setDonee(undoParty.party); if (undoParty.relationship) setRelationship(undoParty.relationship); if (undoParty.relationshipTag !== undefined) setRelationshipTag(undoParty.relationshipTag); }
    setUndoParty(null);
  };
  const runSubmission = (channel: ActivePaymentChannel | '') => {
    if (!isRestrictedOperationAllowed('payment_submit') || submitLockRef.current || reconcileWithLedger()) return;
    if (calculation.calculatedTax === 0) { setErrors({}); setStep('SIMULATED_NO_TAX'); return; }
    if (!channel || !isChannelMethodCompatible(channelMode, channel)) { setChannelError(isBn ? 'অনুগ্রহ করে Pay Now বা OTC চ্যানেল এবং প্রযোজ্য পেমেন্ট মাধ্যম নির্বাচন করুন।' : 'Select both a payment channel (Pay Now or OTC) and a compatible payment method.'); return; }
    if (!acknowledged) { setAckError(isBn ? 'নিশ্চিত করার আগে ঘোষণাটি অনুমোদন করুন।' : 'Please check the explicit acknowledgement box before confirming.'); return; }
    const partyErrs = validateGiftPartiesStep({ donor, donee, relationship, relationshipTag }, lang);
    if (Object.keys(partyErrs).length > 0 || !donor || !donee || !relationship) { setErrors(partyErrs); setStep('stages'); setStage(1); return; }
    const valErrs = validateGiftValuationStep({ giftAmountInput, description, giftDate, remarks }, lang, getDhakaTodayYmd());
    if (Object.keys(valErrs).length > 0) { setErrors(valErrs); setStep('stages'); setStage(2); return; }
    const payerErrs = validateGiftPayerDetails(payer, { isAuthenticated, activeUserTin: user.tin, lang });
    if (Object.keys(payerErrs).length > 0) { setErrors(payerErrs); setStep('stages'); setStage(3); return; }
    const activeKey = submissionKeyRef.current;
    if (recordedKeysRef.current.has(activeKey)) return;
    const subSnap = { stage: 3 as const, step: 'channel' as const, donor, donee, relationship, relationshipTag, giftAmountInput, giftDate, description, remarks, payer, assessmentYear: seed.assessmentYear, channelMode, paymentChannel: channel };
    unresolvedRef.current = true;
    writeGiftSubmissionRecord(activeScope, { ...subSnap, idempotencyKey: activeKey, status: 'in_flight' }, walkInSessionRef.current);
    setChannelError(''); setAckError(''); setSubmitError(''); setIsSubmitting(true);
    executePaymentAttempt({
      lockRef: submitLockRef, fallbackError: isBn ? 'দানকর জমা ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' : 'Gift tax submission failed. Please review and retry.',
      run: () => { const tx = addTransaction(buildGiftTransactionPayload({ donor, donee: { ...donee, relationship, relationshipTag: relationship === 'Others' ? relationshipTag.trim() : relationship }, relationship, relationshipTag, giftValue: calculation.giftAmount, giftDate, description, remarks, calculatedTax: calculation.calculatedTax, payer, assessmentYear: seed.assessmentYear, channelMode: channelMode as PaymentChannelMode, channel, isAuthenticated, activeScope, walkInSessionId: walkInSessionRef.current, idempotencyKey: activeKey })); verifyRecordedGiftTransaction(tx, activeScope, walkInSessionRef.current); return tx; },
      onSuccess: (tx) => acknowledgeTx(tx, activeKey),
      onError: (msg) => { if (reconcileWithLedger()) return; writeGiftSubmissionRecord(activeScope, { ...subSnap, idempotencyKey: activeKey, status: 'retryable' }, walkInSessionRef.current); setIsSubmitting(false); setSubmitError(msg); },
    });
  };
  const resetWalkIn = () => {
    clearGuestGiftRecovery(); clearAcknowledgedGiftSubmission(activeScope); walkInSessionRef.current = activeScope === 'walkin' ? rotateWalkInSessionId() : undefined; submissionKeyRef.current = createGiftIdempotencyKey(); unresolvedRef.current = false; submitLockRef.current = false; setIsSubmitting(false); setCompletedTx(null); setShowReceipt(false);
    setDonor(null); setDonee(null); setEditingParty({ donor: false, donee: false }); setDonorTinInput(''); setDoneeTinInput(''); setDonorLookupResult(null); setDoneeLookupResult(null); setDonorLookupError(''); setDoneeLookupError(''); setRelationship(''); setRelationshipTag(''); setUndoParty(null); setGiftAmountInput(''); setGiftDate(''); setDescription(''); setRemarks('');
    setPayer(createInitialGiftPayer({ isAuthenticated, user })); setChannelModeState(''); setPaymentChannelState(''); setChannelError(''); setAcknowledged(false); setAckError(''); setSubmitError(''); setErrors({}); setStage(1); setStep('stages');
  };
  const handleProceedStage1 = () => { if (editingParty.donor || editingParty.donee) { setErrors((p) => ({ ...p, ...getGiftStage1EditErrors(editingParty, isBn) })); return; } const pe = validateGiftPartiesStep({ donor, donee, relationship, relationshipTag }, lang); if (Object.keys(pe).length > 0) { setErrors(pe); return; } setErrors({}); setStage(2); };
  const handleProceedStage2 = () => { const ve = validateGiftValuationStep({ giftAmountInput, description, giftDate, remarks }, lang, getDhakaTodayYmd()); if (Object.keys(ve).length > 0) { setErrors(ve); return; } setErrors({}); setAcknowledged(false); setAckError(''); setSubmitError(''); setStage(3); };
  const handleProceedFromPreview = () => {
    const ve = validateGiftValuationStep({ giftAmountInput, description, giftDate, remarks }, lang, getDhakaTodayYmd());
    if (Object.keys(ve).length > 0) { setErrors(ve); setStage(2); return; }
    if (calculation.calculatedTax === 0) { setErrors({}); setChannelError(''); setAckError(''); setSubmitError(''); setStep('SIMULATED_NO_TAX'); return; }
    const payerErrs = validateGiftPayerDetails(payer, { isAuthenticated, activeUserTin: user.tin, lang });
    if (Object.keys(payerErrs).length > 0) { setErrors(payerErrs); return; }
    setErrors({}); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); setStep('channel');
  };
  return {
    lang, isBn, isAuthenticated, beneficiaries, isDirty, seedRejected: seed.rejected, stage, setStage, step, setStep, donor, donee, editingParty, donorTinInput, setDonorTinInput, doneeTinInput, setDoneeTinInput, donorLookupResult, setDonorLookupResult, doneeLookupResult, setDoneeLookupResult, donorLookupError, setDonorLookupError, doneeLookupError, setDoneeLookupError, relationship, relationshipTag, undoParty,
    giftAmountInput, setGiftAmountInput: (v: string) => { preserveOrRotateKey(); setGiftAmountInput(v); }, giftDate, setGiftDate: (v: string) => { preserveOrRotateKey(); setGiftDate(v); }, description, setDescription: (v: string) => { preserveOrRotateKey(); setDescription(v); }, remarks, setRemarks: (v: string) => { preserveOrRotateKey(); setRemarks(v); },
    payer, updatePayerField, channelMode, setChannelMode, paymentChannel, setPaymentChannel, channelError, acknowledged, setAcknowledged, ackError, setAckError, submitError, isSubmitting, errors, setErrors, calculation, hasValidatedEstimate, completedTx, showReceipt, setShowReceipt,
    handleSearchDonor: () => runPartyLookup('donor'), handleSearchDonee: () => runPartyLookup('donee'), handleAddDonor, handleAddDonee, handleSelectRelationship, handleChangeRelationshipTag, handleEditParty, handleCancelEditParty, handleRemoveParty, handleUndoRemove,
    handleProceedStage1, handleProceedStage2, handleProceedFromPreview, handleConfirmChannelPayment: () => runSubmission(paymentChannel), resetWalkIn,
    goDashboard: () => { const hasUnresolved = unresolvedRef.current || hasUnresolvedGiftSubmission(activeScope); if (!isAuthenticated && !hasUnresolved) clearGuestGiftRecovery(); clearAcknowledgedGiftSubmission(activeScope); navigate(isAuthenticated ? '/dashboard' : '/'); },
  };
}

