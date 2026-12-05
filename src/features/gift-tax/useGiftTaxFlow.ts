import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { isChannelMethodCompatible, type ActivePaymentChannel, type PaymentChannelMode } from '../../components/payments/paymentChannels';
import { usePaymentEntryController } from '../../components/payments/usePaymentEntryController';
import { resolveContextualReturnPath } from '../../components/shell/citizenShellMode';
import { getActiveWalkInSessionId, rotateWalkInSessionId } from '../../shared/accountSession';
import { useApp } from '../../shared/AppContext';
import { clearGuestGiftRecovery } from '../../shared/guestSessionRecovery';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import type { PaymentTransaction } from '../../types/tax';
import { giftTaxAssessmentYear, resolveGiftAssessmentYear } from './giftTaxDate';
import { buildGiftAttemptSnapshot, buildOwnGiftDonor, getGiftStage2Readiness, isOwnGiftDonorLocked, validateGiftStage2Inputs, validateGiftSubmissionInputs } from './giftTaxFlowStateHelpers';
import { dispatchGiftSubmissionAttempt, resolveTargetGiftSnapshot } from './giftTaxFlowSubmit';
import { resolveGiftTaxRouteSeed } from './giftTaxFlowUtils';
import { deriveGiftTaxJourney, giftStageNumberForKey, linkedDonorRelationshipReset, resolvePreviousGiftStage } from './giftTaxJourney';
import { calculateGiftTaxAmount, canUndoGiftPartyRemoval, isGiftRelationshipValid, lookupGiftTaxpayer, validateGiftPartiesStep } from './giftTaxLogic';
import { createInitialGiftPayer, getGiftLookupError, getGiftStage1EditErrors, validateGiftPayerDetails, type GiftActualPayerInput } from './giftTaxPayerValidation';
import { doesTxMatchGiftSubmissionRecord } from './giftTaxRecoveryValidation';
import { evaluateGiftExemptionState, type GiftDeclaredRole } from './giftTaxRelationshipEligibility';
import { clearAcknowledgedGiftSubmission, createGiftIdempotencyKey, findDurablePersistedGiftTransaction, hasUnresolvedGiftSubmission, syncGuestGiftDraftSnapshot, writeGiftSubmissionRecord, type GiftSubmissionAttemptRecord } from './giftTaxSubmissionStorage';
import type { GiftFlowStep, GiftFormErrors, GiftPartyRecord, GiftRelationship, GiftRouteState, GiftStage, RemovedPartyUndoState } from './giftTaxTypes';

export function useGiftTaxFlow() {
  const { i18n } = useTranslation();
  const lang: 'en' | 'bn' = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const navigate = useNavigate(); const location = useLocation(); const [searchParams] = useSearchParams();
  const { isAuthenticated, user, activeScope, beneficiaries, transactions, addTransaction } = useApp();
  const [seed] = useState(() => resolveGiftTaxRouteSeed({ routeState: (location.state ?? null) as GiftRouteState | null, draftIdParam: searchParams.get('draftId'), reuseRefParam: searchParams.get('reuseRef'), transactions, activeScope, isAuthenticated, userTin: user.tin }));

  const [stage, setStage] = useState<GiftStage>(seed.stage);
  const [step, setStep] = useState<GiftFlowStep>(seed.step);
  const entry = usePaymentEntryController({
    service: 'gift_tax', isAuthenticated, isStage1: step === 'stages' && stage === 1,
    hasValidSeed: seed.hasValidSeed, hasSeedError: seed.hasSeedError, hasRecovery: seed.hasRecovery, hasSeedLock: seed.hasSeedLock,
  });
  const [donor, setDonor] = useState<GiftPartyRecord | null>(() => seed.donor ?? (!seed.rejected && seed.step === 'stages' && isAuthenticated && seed.declaredRole === 'donor' ? buildOwnGiftDonor(user) : null));
  const [donee, setDonee] = useState<GiftPartyRecord | null>(seed.donee);
  const [editingParty, setEditingParty] = useState<{ donor: boolean; donee: boolean }>({ donor: false, donee: false });
  const [donorTinInput, setDonorTinInput] = useState(seed.donorTinInput); const [doneeTinInput, setDoneeTinInput] = useState(seed.doneeTinInput);
  const [donorLookupResult, setDonorLookupResult] = useState<GiftPartyRecord | null>(null); const [doneeLookupResult, setDoneeLookupResult] = useState<GiftPartyRecord | null>(null);
  const [donorLookupError, setDonorLookupError] = useState(''); const [doneeLookupError, setDoneeLookupError] = useState('');
  const [relationship, setRelationship] = useState<GiftRelationship | ''>(seed.relationship); const [relationshipTag, setRelationshipTag] = useState(seed.relationshipTag);
  const [declaredRole, setDeclaredRole] = useState<GiftDeclaredRole>(seed.declaredRole); const [claimExemption, setClaimExemption] = useState<boolean>(seed.claimExemption);
  const [fullSiblingConfirmed, setFullSiblingConfirmed] = useState<boolean>(seed.fullSiblingConfirmed); const [exemptionConfirmationKey, setExemptionConfirmationKey] = useState<string>(seed.exemptionConfirmationKey);
  const [exemptionConfirmChecked, setExemptionConfirmChecked] = useState<boolean>(false); const [undoParty, setUndoParty] = useState<RemovedPartyUndoState | null>(null);
  const [giftAmountInput, setGiftAmountInput] = useState(seed.giftAmountInput); const [giftDate, setGiftDate] = useState(seed.giftDate);
  const [description, setDescription] = useState(seed.unresolvedRecord ? seed.description : ''); const [remarks, setRemarks] = useState(seed.remarks);
  const [payer, setPayer] = useState<GiftActualPayerInput>(() => seed.payer ?? createInitialGiftPayer({ isAuthenticated, user }));
  const [channelMode, setChannelModeState] = useState<PaymentChannelMode | ''>(seed.channelMode); const [paymentChannel, setPaymentChannelState] = useState<ActivePaymentChannel | ''>(seed.paymentChannel);
  const [channelError, setChannelError] = useState(''); const [acknowledged, setAcknowledged] = useState(false); const [ackError, setAckError] = useState('');
  const [submitError, setSubmitError] = useState(''); const [isSubmitting, setIsSubmitting] = useState(false); const [errors, setErrors] = useState<GiftFormErrors>({});
  const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(seed.completedTx); const [showReceipt, setShowReceipt] = useState(false);
  const submitLockRef = useRef(false); const submissionKeyRef = useRef<string>(seed.idempotencyKey);
  const unresolvedAttemptRef = useRef<GiftSubmissionAttemptRecord | null>(seed.unresolvedRecord);
  const walkInSessionRef = useRef<string | undefined>(activeScope === 'walkin' ? (seed.walkInSessionId ?? getActiveWalkInSessionId()) : undefined);
  const recordedKeysRef = useRef<Set<string>>(new Set());
  const derivedAssessmentYear = (unresolvedAttemptRef.current ? resolveGiftAssessmentYear(unresolvedAttemptRef.current.assessmentYear, giftDate) : giftTaxAssessmentYear(giftDate)) ?? '';
  const exemptionState = evaluateGiftExemptionState({ donorTin: donor?.tin, doneeTin: donee?.tin, relationship, relationshipTag, declaredRole, claimExemption, fullSiblingConfirmed, exemptionConfirmationKey });
  const calculation = calculateGiftTaxAmount(giftAmountInput, { exemptionApplied: exemptionState.exemptionApplied });
  const valuationCurrentErrors = validateGiftStage2Inputs({ giftAmountInput, giftDate, remarks: '', claimExemption, exemptionState, fullSiblingConfirmed, lang });
  const { hasValidatedEstimate } = getGiftStage2Readiness({ valuationErrors: valuationCurrentErrors, calculation, claimExemption, exemptionState, fullSiblingConfirmed, completedTx, isBn });
  const payerValid = Object.keys(validateGiftPayerDetails(payer, { isAuthenticated, activeUserTin: user.tin, lang })).length === 0;
  const journey = deriveGiftTaxJourney(calculation.giftAmount > 0 ? Math.round(calculation.calculatedTax * 100) : null, payerValid);
  const totalStages: 3 | 4 = (journey ? journey.stages.length === 4 : calculation.calculatedTax > 0 && stage >= 2) || stage === 4 ? 4 : 3;
  const ownDonorLocked = isOwnGiftDonorLocked({ isAuthenticated, declaredRole, userTin: user.tin, donor });
  const isDirty = Boolean(step !== 'success' && step !== 'SIMULATED_NO_TAX' && ((!ownDonorLocked && donor) || donee || donorTinInput || doneeTinInput || relationship || giftAmountInput || giftDate || remarks || claimExemption || declaredRole !== 'donor'));
  const invalidateExemptionConfirmation = (clearSibling = false) => { setExemptionConfirmationKey(''); setExemptionConfirmChecked(false); if (clearSibling) setFullSiblingConfirmed(false); setErrors((p) => ({ ...p, exemption: undefined })); };
  const acknowledgeTx = (tx: PaymentTransaction, snap: Omit<GiftSubmissionAttemptRecord, 'ownerScope' | 'walkInSessionId' | 'updatedAt'>) => {
    recordedKeysRef.current.add(snap.idempotencyKey); unresolvedAttemptRef.current = null;
    try { writeGiftSubmissionRecord(activeScope, { ...snap, stage: 4, step: 'success', status: 'acknowledged', txRef: tx.transactionRef }, walkInSessionRef.current); } catch { /* durable tx already confirmed */ }
    setDonor(snap.donor); setDonee(snap.donee); setRelationship(snap.relationship); setRelationshipTag(snap.relationshipTag);
    setDeclaredRole(snap.declaredRole ?? 'donor'); setClaimExemption(Boolean(snap.claimExemption)); setFullSiblingConfirmed(Boolean(snap.fullSiblingConfirmed)); setExemptionConfirmationKey(snap.exemptionConfirmationKey ?? '');
    setGiftAmountInput(snap.giftAmountInput); setGiftDate(snap.giftDate); setDescription(snap.description); setRemarks(snap.remarks); setPayer(snap.payer); setChannelModeState(snap.channelMode); setPaymentChannelState(snap.paymentChannel);
    clearGuestGiftRecovery(); setIsSubmitting(false); setCompletedTx(tx); setShowReceipt(false); setStep('success');
  };
  const reconcileWithLedger = (): boolean => {
    const rec = unresolvedAttemptRef.current; const activeKey = rec?.idempotencyKey ?? submissionKeyRef.current;
    if (step === 'success' || !activeKey) return false;
    const existing = findDurablePersistedGiftTransaction(activeKey, activeScope, walkInSessionRef.current);
    if (!existing) return false;
    if (rec && !doesTxMatchGiftSubmissionRecord(existing, rec, activeScope)) { setSubmitError(isBn ? 'সংরক্ষিত পেমেন্টের তথ্য মূল অনুরোধের সাথে মিলছে না।' : 'Recorded payment payload does not match the unresolved submission.'); return true; }
    acknowledgeTx(existing, rec ?? buildGiftAttemptSnapshot({ donor: donor!, donee: donee!, relationship: relationship as GiftRelationship, relationshipTag, declaredRole, claimExemption, fullSiblingConfirmed, exemptionConfirmationKey, giftAmountInput, giftDate, description, remarks, payer, assessmentYear: derivedAssessmentYear, channelMode: channelMode as PaymentChannelMode, paymentChannel: paymentChannel as ActivePaymentChannel, idempotencyKey: activeKey }));
    return true;
  };
  useEffect(() => { syncGuestGiftDraftSnapshot({ activeScope, isAuthenticated, stage, step, donor, donee, donorTinInput, doneeTinInput, relationship, relationshipTag, declaredRole, claimExemption, fullSiblingConfirmed, exemptionConfirmationKey, giftAmountInput, giftDate, description, remarks, payer, channelMode, paymentChannel, assessmentYear: derivedAssessmentYear }); });
  const markEditableChanged = () => { if (!unresolvedAttemptRef.current) clearAcknowledgedGiftSubmission(activeScope); };
  const updatePayerField = (field: keyof GiftActualPayerInput, val: string) => { markEditableChanged(); setPayer((p) => ({ ...p, [field]: val })); if (errors[field]) setErrors((p) => ({ ...p, [field]: undefined })); setSubmitError(''); };
  const setChannelMode = (mode: PaymentChannelMode) => { markEditableChanged(); setChannelModeState(mode); if (!isChannelMethodCompatible(mode, paymentChannel)) setPaymentChannelState(''); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); };
  const setPaymentChannel = (ch: ActivePaymentChannel) => { markEditableChanged(); setPaymentChannelState(ch); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); };
  const runPartyLookup = (role: 'donor' | 'donee') => { const m = lookupGiftTaxpayer(role === 'donor' ? donorTinInput : doneeTinInput, beneficiaries); const e = m ? '' : getGiftLookupError(role, isBn); if (role === 'donor') { setDonorLookupResult(m); setDonorLookupError(e); } else { setDoneeLookupResult(m); setDoneeLookupError(e); } };
  const handleAddDonor = () => {
    if (!donorLookupResult || (donee && donorLookupResult.tin === donee.tin)) return;
    const donorChanged = Boolean(donor && donor.tin !== donorLookupResult.tin);
    markEditableChanged(); setDonor(donorLookupResult); setEditingParty((p) => ({ ...p, donor: false })); setDonorLookupResult(null); setDonorTinInput(''); setUndoParty(null); setAcknowledged(false); invalidateExemptionConfirmation(true);
    if (donorChanged && donee) { setDonee(null); setRelationship(''); setRelationshipTag(''); setDoneeLookupResult(donee); setDoneeTinInput(donee.tin); }
    setErrors((p) => ({ ...p, donor: undefined }));
  };
  const handleAddDonee = () => {
    if (!doneeLookupResult || (donor && doneeLookupResult.tin === donor.tin)) return;
    if (!isGiftRelationshipValid(relationship, relationshipTag)) { setErrors((p) => ({ ...p, relationship: !relationship ? (isBn ? 'গ্রহীতার সম্পর্ক নির্বাচন করুন।' : 'Select a valid Donee relationship.') : undefined, relationshipTag: relationship === 'Others' ? (isBn ? 'অন্যান্য সম্পর্কের বিবরণ (১–৮০ অক্ষর) লিখুন।' : 'Custom relationship description (1–80 characters) is required.') : undefined })); return; }
    markEditableChanged(); setDonee({ ...doneeLookupResult, relationship: relationship || undefined, relationshipTag: relationship === 'Others' ? relationshipTag.trim() : relationship });
    setEditingParty((p) => ({ ...p, donee: false })); setDoneeLookupResult(null); setDoneeTinInput(''); setUndoParty(null); setAcknowledged(false); invalidateExemptionConfirmation(true); setErrors((p) => ({ ...p, donee: undefined, relationship: undefined, relationshipTag: undefined }));
  };
  const handleSelectRelationship = (nextRel: GiftRelationship) => { if (nextRel === relationship) return; markEditableChanged(); setRelationship(nextRel); setRelationshipTag(nextRel === 'Others' ? '' : nextRel); if (donee) setDonee({ ...donee, relationship: nextRel, relationshipTag: nextRel === 'Others' ? '' : nextRel }); invalidateExemptionConfirmation(true); setErrors((p) => ({ ...p, relationship: undefined, relationshipTag: undefined, exemption: undefined })); };
  const handleChangeRelationshipTag = (nextTag: string) => { if (nextTag === relationshipTag) return; markEditableChanged(); setRelationshipTag(nextTag); if (donee && relationship === 'Others') setDonee({ ...donee, relationshipTag: nextTag.trim() }); invalidateExemptionConfirmation(false); if (errors.relationshipTag) setErrors((p) => ({ ...p, relationshipTag: undefined })); };
  const handleChangeDeclaredRole = (nextRole: GiftDeclaredRole) => {
    if (nextRole === declaredRole) return;
    markEditableChanged(); setDeclaredRole(nextRole); invalidateExemptionConfirmation(true);
    if (!isAuthenticated || !user.tin) return;
    const reset = linkedDonorRelationshipReset(nextRole, user.tin, donor?.tin, donee);
    const nextOwn = nextRole === 'donor' ? buildOwnGiftDonor(user) : null;
    setDonor(nextOwn); setDonorTinInput(''); setDonorLookupResult(null); setDonorLookupError(''); setEditingParty((p) => ({ ...p, donor: false })); setUndoParty(null);
    if (reset) { setDonee(null); setRelationship(''); setRelationshipTag(''); setDoneeLookupResult(reset.candidate); setDoneeTinInput(reset.candidate?.tin ?? ''); }
    else if (nextOwn && donee?.tin === nextOwn.tin) { setDonee(null); setRelationship(''); setRelationshipTag(''); }
  };
  const handleConfirmExemption = () => {
    if (!exemptionState.eligible || (exemptionState.requiresFullSiblingDeclaration && !fullSiblingConfirmed) || !exemptionConfirmChecked || !exemptionState.expectedConfirmationKey) return;
    markEditableChanged(); setExemptionConfirmationKey(exemptionState.expectedConfirmationKey); setErrors((p) => ({ ...p, exemption: undefined }));
  };
  const handleEditParty = (role: 'donor' | 'donee') => {
    if (role === 'donor' && ownDonorLocked) return;
    if (role === 'donor' && donor) { setDonorTinInput(donor.tin); setDonorLookupResult(null); setDonorLookupError(''); setEditingParty((p) => ({ ...p, donor: true })); }
    else if (role === 'donee' && donee) { setDoneeTinInput(donee.tin); setDoneeLookupResult(null); setDoneeLookupError(''); setEditingParty((p) => ({ ...p, donee: true })); }
    setAcknowledged(false); setStep('stages'); setStage(1);
  };
  const handleCancelEditParty = (role: 'donor' | 'donee') => {
    setEditingParty((p) => ({ ...p, [role]: false }));
    if (role === 'donor') { setDonorTinInput(''); setDonorLookupResult(null); setDonorLookupError(''); return; }
    setDoneeTinInput(''); setDoneeLookupResult(null); setDoneeLookupError('');
    if (donee?.relationship) { setRelationship(donee.relationship); setRelationshipTag(donee.relationshipTag ?? ''); }
  };
  const handleRemoveParty = (role: 'donor' | 'donee') => {
    if (role === 'donor' && ownDonorLocked) return;
    markEditableChanged(); setAcknowledged(false); setEditingParty((p) => ({ ...p, [role]: false })); invalidateExemptionConfirmation(true);
    if (role === 'donor' && donor) { setUndoParty({ role: 'donor', party: donor }); setDonor(null); setDonorTinInput(''); setDonorLookupResult(null); }
    else if (role === 'donee' && donee) { setUndoParty({ role: 'donee', party: donee, relationship, relationshipTag }); setDonee(null); setDoneeTinInput(''); setDoneeLookupResult(null); setRelationship(''); setRelationshipTag(''); }
    setStep('stages'); setStage(1);
  };
  const handleUndoRemove = () => {
    const check = undoParty ? canUndoGiftPartyRemoval(undoParty, donor, donee) : null;
    if (!undoParty || !check) return;
    if (!check.ok) { if (check.reason === 'duplicate_tin') setErrors((p) => ({ ...p, [undoParty.role]: isBn ? 'পূর্বাবস্থায় ফেরানো সম্ভব নয়: দাতা ও গ্রহীতার টিআইএন একই হতে পারবে না।' : 'Cannot undo: Donor and Donee cannot share the same 12-digit TIN.' })); return; }
    markEditableChanged(); invalidateExemptionConfirmation(true);
    if (undoParty.role === 'donor') setDonor(undoParty.party); else { setDonee(undoParty.party); if (undoParty.relationship) setRelationship(undoParty.relationship); if (undoParty.relationshipTag !== undefined) setRelationshipTag(undoParty.relationshipTag); }
    setUndoParty(null);
  };
  const canEnterZeroTaxReview = (): boolean => {
    const pe = validateGiftPartiesStep({ donor, donee, relationship, relationshipTag }, lang);
    if (Object.keys(pe).length > 0 || !donor || !donee || !relationship) { setErrors(pe); setStep('stages'); setStage(1); return false; }
    const e2 = validateGiftStage2Inputs({ giftAmountInput, giftDate, remarks, claimExemption, exemptionState, fullSiblingConfirmed, lang });
    if (Object.keys(e2).length > 0) { setErrors(e2); setStep('stages'); setStage(2); return false; }
    if (reconcileWithLedger()) return false;
    if (unresolvedAttemptRef.current || hasUnresolvedGiftSubmission(activeScope)) { setSubmitError(isBn ? 'একটি অমীমাংসিত দানকর অনুরোধ অপেক্ষমাণ। শূন্য-কর পর্যালোচনার আগে মূল অনুরোধটি নিষ্পত্তি করুন।' : 'An unresolved Gift Tax submission is pending reconciliation. Reconcile or clear it before opening Simulated No-Tax Review.'); return false; }
    return true;
  };
  const runSubmission = (channel: ActivePaymentChannel | '') => {
    if (!isRestrictedOperationAllowed('payment_submit') || submitLockRef.current || reconcileWithLedger()) return;
    if (calculation.calculatedTax === 0) { if (canEnterZeroTaxReview()) { setErrors({}); setSubmitError(''); setStep('SIMULATED_NO_TAX'); } return; }
    if (!channel || !isChannelMethodCompatible(channelMode, channel)) { setChannelError(isBn ? 'অনুগ্রহ করে Pay Now বা OTC চ্যানেল এবং প্রযোজ্য পেমেন্ট মাধ্যম নির্বাচন করুন।' : 'Select both a payment channel (Pay Now or OTC) and a compatible payment method.'); return; }
    if (!acknowledged) { setAckError(isBn ? 'নিশ্চিত করার আগে ঘোষণাটি অনুমোদন করুন।' : 'Please check the explicit acknowledgement box before confirming.'); return; }
    const invalid = validateGiftSubmissionInputs({ donor, donee, relationship, relationshipTag, giftAmountInput, giftDate, remarks, payer, claimExemption, exemptionState, fullSiblingConfirmed, isAuthenticated, activeUserTin: user.tin, lang });
    if (invalid || !donor || !donee || !relationship) { if (invalid) setErrors(invalid.errors); setStep('stages'); setStage(invalid?.stage ?? 1); return; }
    const existing = unresolvedAttemptRef.current;
    const resolution = resolveTargetGiftSnapshot({ existing, activeScope, submissionKey: submissionKeyRef.current, isBn, formState: { donor, donee, relationship, relationshipTag, declaredRole, claimExemption, fullSiblingConfirmed, exemptionConfirmationKey, giftAmountInput, giftDate, description: existing ? existing.description : '', remarks, payer, channelMode: channelMode as PaymentChannelMode, paymentChannel: channel, assessmentYear: derivedAssessmentYear } });
    if (resolution.kind === 'reconcile') { reconcileWithLedger(); return; }
    if (resolution.kind === 'blocked') { setSubmitError(resolution.message); return; }
    if (resolution.clearedExisting) { unresolvedAttemptRef.current = null; submissionKeyRef.current = resolution.nextKey; setDescription(''); }
    const targetSnap = resolution.snapshot;
    if (recordedKeysRef.current.has(targetSnap.idempotencyKey)) return;
    setChannelError(''); setAckError(''); setSubmitError(''); setIsSubmitting(true);
    dispatchGiftSubmissionAttempt({ lockRef: submitLockRef, targetSnap, activeScope, walkInSessionId: walkInSessionRef.current, isAuthenticated, isBn, unresolvedAttemptRef, addTransaction, reconcileWithLedger, onSuccess: (tx) => acknowledgeTx(tx, targetSnap), onFailure: (msg) => { setIsSubmitting(false); setSubmitError(msg); } });
  };
  const resetWalkIn = () => {
    clearGuestGiftRecovery(); clearAcknowledgedGiftSubmission(activeScope); walkInSessionRef.current = activeScope === 'walkin' ? rotateWalkInSessionId() : undefined; submissionKeyRef.current = createGiftIdempotencyKey(); unresolvedAttemptRef.current = null; submitLockRef.current = false; setIsSubmitting(false); setCompletedTx(null); setShowReceipt(false);
    setDonor(isAuthenticated ? buildOwnGiftDonor(user) : null); setDonee(null); setEditingParty({ donor: false, donee: false }); setDonorTinInput(''); setDoneeTinInput(''); setDonorLookupResult(null); setDoneeLookupResult(null); setDonorLookupError(''); setDoneeLookupError(''); setRelationship(''); setRelationshipTag(''); setDeclaredRole('donor'); setClaimExemption(false); setFullSiblingConfirmed(false); setExemptionConfirmationKey(''); setExemptionConfirmChecked(false); setUndoParty(null); setGiftAmountInput(''); setGiftDate(''); setDescription(''); setRemarks('');
    setPayer(createInitialGiftPayer({ isAuthenticated, user })); setChannelModeState(''); setPaymentChannelState(''); setChannelError(''); setAcknowledged(false); setAckError(''); setSubmitError(''); setErrors({}); setStage(1); setStep('stages'); entry.enterFlowDirectly();
  };
  const handleProceedStage1 = () => { if (editingParty.donor || editingParty.donee) { setErrors((p) => ({ ...p, ...getGiftStage1EditErrors(editingParty, isBn) })); return; } const pe = validateGiftPartiesStep({ donor, donee, relationship, relationshipTag }, lang); if (Object.keys(pe).length > 0) { setErrors(pe); return; } setErrors({}); setStage(2); };
  const handleProceedStage2 = () => { const e2 = validateGiftStage2Inputs({ giftAmountInput, giftDate, remarks: '', claimExemption, exemptionState, fullSiblingConfirmed, lang }); if (Object.keys(e2).length > 0) { setErrors(e2); return; } setErrors({}); setAcknowledged(false); setAckError(''); setSubmitError(''); const isZero = calculation.calculatedTax === 0; setStage(giftStageNumberForKey(journey?.nextAfterGift ?? (isZero ? 'preview' : 'payer'), isZero)); };
  const handleProceedStage3 = () => { const pe = validateGiftPayerDetails(payer, { isAuthenticated, activeUserTin: user.tin, lang }); const re = validateGiftStage2Inputs({ giftAmountInput, giftDate, remarks, claimExemption, exemptionState, fullSiblingConfirmed, lang }); const comb = { ...pe, ...(re.remarks ? { remarks: re.remarks } : {}) }; if (Object.keys(comb).length > 0) { setErrors(comb); return; } setErrors({}); setAcknowledged(false); setAckError(''); setSubmitError(''); setStage(giftStageNumberForKey('preview', calculation.calculatedTax === 0)); };
  const handleBackStage = () => setStage((s) => resolvePreviousGiftStage(s, calculation.calculatedTax === 0));
  const handleProceedFromPreview = () => {
    if (calculation.calculatedTax === 0) { if (canEnterZeroTaxReview()) { setErrors({}); setChannelError(''); setAckError(''); setSubmitError(''); setStep('SIMULATED_NO_TAX'); } return; }
    const invalid = validateGiftSubmissionInputs({ donor, donee, relationship, relationshipTag, giftAmountInput, giftDate, remarks, payer, claimExemption, exemptionState, fullSiblingConfirmed, isAuthenticated, activeUserTin: user.tin, lang });
    if (invalid) { setErrors(invalid.errors); setStage(invalid.stage); return; }
    setErrors({}); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); setStep('channel');
  };
  return {
    lang, isBn, isAuthenticated, user, beneficiaries, isDirty, entry, seedRejected: seed.rejected, ownDonorLocked, journey, stage, setStage, totalStages, step, setStep, donor, donee, editingParty, donorTinInput, setDonorTinInput, doneeTinInput, setDoneeTinInput, donorLookupResult, setDonorLookupResult, doneeLookupResult, setDoneeLookupResult, donorLookupError, setDonorLookupError, doneeLookupError, setDoneeLookupError, relationship, relationshipTag, undoParty, declaredRole, claimExemption, fullSiblingConfirmed, exemptionConfirmChecked, setExemptionConfirmChecked, exemptionState, derivedAssessmentYear,
    giftAmountInput, setGiftAmountInput: (v: string) => { markEditableChanged(); setGiftAmountInput(v); }, giftDate, setGiftDate: (v: string) => { markEditableChanged(); setGiftDate(v); }, remarks, setRemarks: (v: string) => { markEditableChanged(); setRemarks(v); }, payer, updatePayerField, channelMode, setChannelMode, paymentChannel, setPaymentChannel, channelError, acknowledged, setAcknowledged, ackError, setAckError, submitError, isSubmitting, errors, setErrors, calculation, hasValidatedEstimate, completedTx, showReceipt, setShowReceipt,
    handleSearchDonor: () => runPartyLookup('donor'), handleSearchDonee: () => runPartyLookup('donee'), handleAddDonor, handleAddDonee, handleSelectRelationship, handleChangeRelationshipTag, handleChangeDeclaredRole, handleToggleClaimExemption: (c: boolean) => { markEditableChanged(); setClaimExemption(c); invalidateExemptionConfirmation(!c); }, handleToggleFullSibling: (c: boolean) => { markEditableChanged(); setFullSiblingConfirmed(c); invalidateExemptionConfirmation(false); }, handleConfirmExemption, handleCancelExemption: () => { markEditableChanged(); setClaimExemption(false); invalidateExemptionConfirmation(true); }, handleEditParty, handleCancelEditParty, handleRemoveParty, handleUndoRemove, handleProceedStage1, handleProceedStage2, handleProceedStage3, handleBackStage, handleProceedFromPreview, handleConfirmChannelPayment: () => runSubmission(paymentChannel), resetWalkIn,
    goDashboard: () => { const hasUnresolved = Boolean(unresolvedAttemptRef.current) || hasUnresolvedGiftSubmission(activeScope); if (!isAuthenticated && !hasUnresolved) clearGuestGiftRecovery(); clearAcknowledgedGiftSubmission(activeScope); navigate(resolveContextualReturnPath(location.state, isAuthenticated ? '/dashboard' : '/')); },
  };
}
