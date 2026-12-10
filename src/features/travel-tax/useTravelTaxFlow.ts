import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getDhakaTodayYmd } from '../../design-system/dates/dateUtils';
import { sanitizePassport } from '../../design-system/forms';
import { useApp } from '../../shared/AppContext';
import { getActiveWalkInSessionId, normalizeBdMobile, rotateWalkInSessionId } from '../../shared/accountSession';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { executePaymentAttempt } from '../../components/payments/paymentSubmission';
import { isChannelMethodCompatible, type ActivePaymentChannel, type PaymentChannelMode } from '../../components/payments/paymentChannels';
import { useDraftSaveState } from '../../components/payments/useDraftSaveState';
import { usePaymentEntryController } from '../../components/payments/usePaymentEntryController';
import { resolveContextualReturnPath } from '../../components/shell/citizenShellMode';
import type { PaymentTransaction } from '../../types/tax';
import { calculateTravelBreakdown, lookupBdPassport, maxPassportLength, validateBdPassportFormat, validatePassengerDraft, validateTravelDetails } from './travelTaxLogic';
import { areAllPassengersConfirmed, validateReceiptMobile, validateTravelSubmission } from './travelTaxValidation';
import { getTravelTaxMsg } from './travelTaxMessages';
import { buildConfirmedPassenger, buildTravelDraftPayload, buildTravelTransactionPayload, emptyDraftPassenger, mapStoredDraftToTravelSeed, reconcileTravelRecoveryDraft, resolveTravelRouteSeed, type TravelRouteState } from './travelTaxFlowUtils';
import { clearTravelRecovery, createTravelIdempotencyKey, findCompletedTravelDraftTransaction, getDraftIdFromTravelIdempotencyKey, readTravelRecovery, writeCompletedTravelRecovery, writeTravelRecovery } from './travelTaxRecovery';
import type { ConfirmedPassenger, DraftPassengerInput, TravelDetailsErrors, TravelDetailsInput, TravelPassengerErrors, TravelStage } from './travelTaxTypes';

export function useTravelTaxFlow() {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const msg = getTravelTaxMsg(lang);
  const navigate = useNavigate(); const location = useLocation(); const [searchParams] = useSearchParams();
  const routeState = (location.state ?? null) as TravelRouteState | null;
  const { user, isAuthenticated, activeScope, drafts, transactions, addTransaction, saveDraft, deleteDraft } = useApp();

  const [initState] = useState(() => {
    const seed = resolveTravelRouteSeed({ routeState, draftIdParam: searchParams.get('draftId'), reuseRefParam: searchParams.get('reuseRef'), activeScope, isAuthenticated, drafts, transactions, lang });
    if (seed.completedTransaction) return { seed, step: 'success' as const, completedTx: seed.completedTransaction, hasRecovery: true, hasValidSeed: true, hasSeedError: false, hasSeedLock: true };
    const recovered = !seed.hasRouteIntent ? readTravelRecovery(activeScope, transactions) : null;
    if (recovered?.step === 'success') return { seed, step: 'success' as const, completedTx: recovered.completedTransaction, hasRecovery: true, hasValidSeed: false, hasSeedError: false, hasSeedLock: true };
    if (recovered) {
      const completedDraftTx = findCompletedTravelDraftTransaction({ activeDraftId: recovered.activeDraftId, activeScope, drafts, transactions });
      if (completedDraftTx) return { seed: { ...seed, activeDraftId: recovered.activeDraftId }, step: 'success' as const, completedTx: completedDraftTx, hasRecovery: true, hasValidSeed: false, hasSeedError: false, hasSeedLock: true };
      const recDraft = reconcileTravelRecoveryDraft({ activeDraftId: recovered.activeDraftId, activeDraftRevision: recovered.activeDraftRevision, drafts, fallbackError: seed.error, lang });
      return {
        seed: { ...seed, ...recDraft, passengers: recovered.passengers, details: recovered.details, receiptMobile: recovered.receiptMobile, initialStage: recovered.stage },
        step: recovered.step, completedTx: null as PaymentTransaction | null, hasRecovery: true, hasValidSeed: false, hasSeedError: false, hasSeedLock: false,
      };
    }
    const seedErr = seed.rejected || Boolean(seed.error);
    return { seed, step: 'stages' as const, completedTx: null as PaymentTransaction | null, hasRecovery: false, hasValidSeed: seed.hasRouteIntent && !seed.rejected, hasSeedError: seedErr, hasSeedLock: seed.hasRouteIntent || seedErr };
  });

  const draftState = useDraftSaveState(initState.seed.activeDraftId, initState.seed.activeDraftRevision);
  const [routeSeedError, setRouteSeedError] = useState<string>(initState.seed.error ?? '');
  const [stage, setStage] = useState<TravelStage>(initState.seed.initialStage); const [step, setStep] = useState<'stages' | 'channel' | 'success'>(initState.step);
  const entry = usePaymentEntryController({
    service: 'travel_tax', isAuthenticated, isStage1: step === 'stages' && stage === 1,
    hasValidSeed: initState.hasValidSeed, hasSeedError: initState.hasSeedError, hasRecovery: initState.hasRecovery, hasSeedLock: initState.hasSeedLock,
  });
  const [confirmedPassengers, setConfirmedPassengers] = useState<ConfirmedPassenger[]>(initState.seed.passengers); const confirmedRef = useRef<ConfirmedPassenger[]>(initState.seed.passengers);
  const updateConfirmed = (updater: (prev: ConfirmedPassenger[]) => ConfirmedPassenger[]) => { const next = updater(confirmedRef.current); confirmedRef.current = next; setConfirmedPassengers(next); return next; };
  const [entryOpen, setEntryOpen] = useState(initState.seed.passengers.length === 0); const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftPassengerInput>(() => emptyDraftPassenger()); const [passengerErrors, setPassengerErrors] = useState<TravelPassengerErrors>({});
  const [details, setDetailsState] = useState<TravelDetailsInput>(initState.seed.details); const [detailsErrors, setDetailsErrors] = useState<TravelDetailsErrors>({});
  const [passengerConfirmations, setPassengerConfirmations] = useState<Record<string, boolean>>({});
  const [receiptMobile, setReceiptMobile] = useState(() => initState.seed.receiptMobile || (isAuthenticated ? normalizeBdMobile(user.phone) : ''));
  const [mobileError, setMobileError] = useState(''); const [submitError, setSubmitError] = useState('');
  const [channelMode, setChannelModeState] = useState<PaymentChannelMode | ''>(''); const [paymentChannel, setPaymentChannelState] = useState<ActivePaymentChannel | ''>('');
  const [channelError, setChannelError] = useState(''); const [acknowledged, setAcknowledged] = useState(false); const [ackError, setAckError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false); const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(initState.completedTx); const [showReceipt, setShowReceipt] = useState(false);
  const submitLockRef = useRef(initState.step === 'success' && Boolean(initState.completedTx));
  const submissionKeyRef = useRef<string>('');

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const txDraftId = getDraftIdFromTravelIdempotencyKey(initState.completedTx?.idempotencyKey); if (initState.step === 'success' && initState.completedTx && txDraftId && txDraftId === initState.seed.activeDraftId) { try { deleteDraft(txDraftId); } catch { /* retain recovery */ } } }, []);
  useEffect(() => {
    if (step === 'success' && completedTx) { writeCompletedTravelRecovery(activeScope, completedTx.transactionRef); return; }
    writeTravelRecovery(activeScope, { activeDraftId: draftState.activeDraftId, activeDraftRevision: draftState.activeDraftRevision, stage, passengers: confirmedPassengers, details, receiptMobile });
  }, [activeScope, completedTx, confirmedPassengers, details, draftState.activeDraftId, draftState.activeDraftRevision, receiptMobile, stage, step]);

  const breakdown = calculateTravelBreakdown(confirmedPassengers, details.travelDate);
  const detailsErrorsCurrent = validateTravelDetails(details, confirmedPassengers, getDhakaTodayYmd(), lang);
  const hasValidatedTotal = Boolean(completedTx || (breakdown.valid && (stage >= 2 || step !== 'stages') && Object.keys(detailsErrorsCurrent).length === 0));
  const setDetails = (next: TravelDetailsInput) => {
    const changed = next.travelMode !== details.travelMode || next.departurePort !== details.departurePort || next.destination !== details.destination || next.travelDate !== details.travelDate;
    setDetailsState(next); if (changed) setPassengerConfirmations({});
  };
  const setChannelMode = (mode: PaymentChannelMode) => { setChannelModeState(mode); if (!isChannelMethodCompatible(mode, paymentChannel)) setPaymentChannelState(''); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); };
  const handleCheckBdPassport = () => {
    const clean = sanitizePassport(draft.passportNumber, 12);
    if (!clean) return;
    if (!validateBdPassportFormat(clean)) { setDraft((prev) => ({ ...prev, passengerName: '', dob: '', bdChecked: false })); setPassengerErrors({ passport: msg.invalidBdPassport }); return; }
    const sample = lookupBdPassport(clean);
    if (!sample) { setDraft((prev) => ({ ...prev, passengerName: '', dob: '', bdChecked: false })); setPassengerErrors({ lookupUnavailable: true, passport: msg.lookupUnavailable }); return; }
    setDraft((prev) => ({ ...prev, passportNumber: sample.passportNumber, passengerName: sample.passengerName, dob: sample.dob, bdChecked: true })); setPassengerErrors({});
  };
  const handleConfirmPassenger = () => {
    if (!isRestrictedOperationAllowed('payment_submit')) return;
    const errs = validatePassengerDraft(draft, confirmedRef.current, editingId, getDhakaTodayYmd(), lang);
    if (Object.keys(errs).length > 0) { setPassengerErrors(errs); return; }
    const confirmed = buildConfirmedPassenger(draft, editingId, sanitizePassport(draft.passportNumber, maxPassportLength(draft.passportType)));
    updateConfirmed((prev) => (editingId ? prev.map((p) => (p.id === editingId ? confirmed : p)) : [...prev, confirmed]));
    if (editingId) setPassengerConfirmations((prev) => ({ ...prev, [editingId]: false }));
    setEditingId(null); setDraft(emptyDraftPassenger()); setPassengerErrors({}); setEntryOpen(false);
  };
  const handleEditConfirmed = (id: string) => {
    const target = confirmedRef.current.find((p) => p.id === id);
    if (!target) return;
    setEditingId(id);
    setDraft({
      id: target.id, passportType: target.passportType, passportNumber: target.needsRevalidation ? '' : target.passportNumber,
      passengerName: target.passengerName, dob: target.dob, nationality: target.nationality ?? '',
      bdChecked: target.passportType === 'BD' && !target.needsRevalidation && Boolean(lookupBdPassport(target.passportNumber)), medicalAssessment: false,
    });
    setPassengerErrors({}); setEntryOpen(true);
  };
  const handleProceedFromDetails = () => {
    if (!isRestrictedOperationAllowed('payment_submit')) return;
    const errs = validateTravelDetails(details, confirmedRef.current, getDhakaTodayYmd(), lang);
    if (Object.keys(errs).length > 0) { setDetailsErrors(errs); return; }
    setDetailsErrors({}); setStage(3);
  };
  const runFinalSubmission = (channel: ActivePaymentChannel | 'Zero-Tax') => {
    if (!isRestrictedOperationAllowed('payment_submit')) return;
    if (submitLockRef.current || step === 'success' || Boolean(completedTx)) { const txDraftId = getDraftIdFromTravelIdempotencyKey(completedTx?.idempotencyKey); if (txDraftId && txDraftId === draftState.activeDraftId && drafts.some((d) => d.id === txDraftId)) { try { deleteDraft(txDraftId); } catch { /* retain recovery */ } } return; }
    const check = validateTravelSubmission({ passengers: confirmedRef.current, details, receiptMobile, passengerConfirmations, todayYmd: getDhakaTodayYmd(), lang });
    if (!check.ok || !check.breakdown.valid) { setSubmitError(check.error ?? msg.preSubmitFailed); return; }
    const isZero = check.breakdown.totalAmount === 0;
    if (!isZero) {
      if (channel === 'Zero-Tax' || !isChannelMethodCompatible(channelMode, channel)) { setChannelError(msg.channelRequired); return; }
      if (!acknowledged) { setAckError(msg.ackRequired); return; }
    }
    const idempotencyKey = submissionKeyRef.current || createTravelIdempotencyKey(draftState.activeDraftId);
    submissionKeyRef.current = idempotencyKey;
    const walkInSessionId = activeScope === 'walkin' ? getActiveWalkInSessionId() : undefined;
    setChannelError(''); setAckError(''); setSubmitError(''); setIsSubmitting(true);
    executePaymentAttempt({
      lockRef: submitLockRef,
      run: () => findCompletedTravelDraftTransaction({ activeDraftId: draftState.activeDraftId, activeScope, drafts, transactions }) ?? addTransaction(buildTravelTransactionPayload({
        breakdownItems: check.breakdown.items, totalAmount: check.breakdown.totalAmount, details,
        channelMode: isZero ? undefined : (channelMode as PaymentChannelMode), channel: isZero ? 'Zero-Tax' : channel,
        mobileNormalized: check.normalizedMobile, isAuthenticated, userTin: user.tin, userName: user.name, activeScope, idempotencyKey, walkInSessionId,
      })),
      onSuccess: (tx) => { submissionKeyRef.current = ''; const txDraftId = getDraftIdFromTravelIdempotencyKey(tx.idempotencyKey ?? idempotencyKey); if (txDraftId && txDraftId === draftState.activeDraftId) deleteDraft(txDraftId); writeCompletedTravelRecovery(activeScope, tx.transactionRef); setIsSubmitting(false); setCompletedTx(tx); setShowReceipt(isAuthenticated && tx.status === 'Completed'); setStep('success'); },
      onPostCommitError: (tx) => { submissionKeyRef.current = ''; writeCompletedTravelRecovery(activeScope, tx.transactionRef); setIsSubmitting(false); setCompletedTx(tx); setShowReceipt(isAuthenticated && tx.status === 'Completed'); setStep('success'); },
      onError: (errMsg) => { submissionKeyRef.current = ''; setIsSubmitting(false); setSubmitError(errMsg); },
      fallbackError: msg.preSubmitFailed,
    });
  };
  const handleProceedFromPreview = () => {
    if (submitLockRef.current || step === 'success' || Boolean(completedTx)) { runFinalSubmission('Zero-Tax'); return; }
    const mob = validateReceiptMobile(receiptMobile, breakdown.totalAmount, lang);
    if (!mob.valid) { setMobileError(mob.error ?? msg.mobileInvalid); return; }
    setMobileError('');
    if (!areAllPassengersConfirmed(confirmedRef.current, passengerConfirmations)) { setSubmitError(msg.individualConfirmRequired); return; }
    const check = validateTravelSubmission({ passengers: confirmedRef.current, details, receiptMobile, passengerConfirmations, todayYmd: getDhakaTodayYmd(), lang });
    if (!check.ok) { setSubmitError(check.error ?? msg.preSubmitFailed); return; }
    setSubmitError(''); setChannelError(''); setAckError('');
    if (check.breakdown.totalAmount === 0) runFinalSubmission('Zero-Tax'); else { setAcknowledged(false); setStep('channel'); }
  };
  const handleSaveDraft = (forceOverwrite = false) => {
    if (!isRestrictedOperationAllowed('draft_write') || !isAuthenticated) return;
    const res = draftState.runSaveDraft(saveDraft, buildTravelDraftPayload({ passengers: confirmedRef.current, details, receiptMobile, stage }), forceOverwrite);
    if (res.ok) { clearTravelRecovery(activeScope); navigate('/drafts'); }
  };
  const reloadLatestConflictDraft = () => {
    if (!draftState.draftConflict) return;
    const completedDraftTx = findCompletedTravelDraftTransaction({ activeDraftId: draftState.draftConflict.id, activeScope, drafts, transactions });
    if (completedDraftTx) { try { deleteDraft(draftState.draftConflict.id); } catch { /* ignore */ } writeCompletedTravelRecovery(activeScope, completedDraftTx.transactionRef); setCompletedTx(completedDraftTx); setShowReceipt(isAuthenticated && completedDraftTx.status === 'Completed'); setStep('success'); return; }
    const seed = mapStoredDraftToTravelSeed(draftState.draftConflict);
    draftState.bindDraft(draftState.draftConflict); updateConfirmed(() => seed.passengers); setEntryOpen(seed.passengers.length === 0); setEditingId(null); setDetailsState(seed.details); setReceiptMobile(seed.receiptMobile); setPassengerConfirmations({}); setStage(1); setStep('stages');
  };
  const goDashboard = () => { clearTravelRecovery(activeScope); navigate(resolveContextualReturnPath(location.state, isAuthenticated ? '/dashboard' : '/')); };
  const resetWalkIn = () => {
    clearTravelRecovery(activeScope); rotateWalkInSessionId(); submissionKeyRef.current = ''; submitLockRef.current = false; setIsSubmitting(false); setCompletedTx(null); setShowReceipt(false);
    updateConfirmed(() => []); setPassengerConfirmations({}); setEntryOpen(true); setEditingId(null); setDraft(emptyDraftPassenger());
    setDetailsState({ travelMode: 'Land', departurePort: '', destination: '', travelDate: '' }); setReceiptMobile(isAuthenticated ? normalizeBdMobile(user.phone) : ''); setChannelModeState(''); setPaymentChannelState('');
    setChannelError(''); setAcknowledged(false); setAckError(''); setRouteSeedError(''); setSubmitError(''); setStage(1); setStep('stages'); entry.enterFlowDirectly();
  };
  const isDirty = confirmedPassengers.length > 0 || Boolean(draft.passportNumber || draft.passengerName || draft.dob || draft.nationality || details.departurePort || details.destination || details.travelDate || receiptMobile.trim());
  return {
    user, isAuthenticated, isDirty, entry, routeSeedError, stage, setStage, step, setStep, confirmedPassengers, entryOpen, editingId,
    draft, setDraft, passengerErrors, setPassengerErrors, details, setDetails, detailsErrors, setDetailsErrors,
    passengerConfirmations, togglePassengerConfirmation: (id: string, checked: boolean) => { setPassengerConfirmations((prev) => ({ ...prev, [id]: checked })); if (checked) setSubmitError(''); },
    receiptMobile, setReceiptMobile, mobileError, setMobileError, submitError,
    channelMode, setChannelMode, paymentChannel, setPaymentChannel: (ch: ActivePaymentChannel) => { setPaymentChannelState(ch); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); },
    channelError, acknowledged, setAcknowledged: (c: boolean) => { setAcknowledged(c); if (c) setAckError(''); }, ackError, isSubmitting,
    completedTx, showReceipt, setShowReceipt, breakdown, hasValidatedTotal, handleCheckBdPassport,
    handleConfirmPassenger, handleEditConfirmed, handleProceedFromDetails, handleProceedFromPreview,
    handleConfirmChannelPayment: () => runFinalSubmission(paymentChannel || 'Zero-Tax'),
    handleOpenAddAnother: () => { setEditingId(null); setDraft(emptyDraftPassenger()); setPassengerErrors({}); setEntryOpen(true); },
    handleCancelEntry: () => { setEditingId(null); setDraft(emptyDraftPassenger()); setPassengerErrors({}); setEntryOpen(false); },
    handleRemoveConfirmed: (id: string) => {
      const next = updateConfirmed((prev) => prev.filter((p) => p.id !== id)); setPassengerConfirmations((prev) => { const copy = { ...prev }; delete copy[id]; return copy; });
      if (editingId === id) { setEditingId(null); setDraft(emptyDraftPassenger()); setPassengerErrors({}); setEntryOpen(next.length === 0); } else if (next.length === 0) setEntryOpen(true);
    },
    handleProceedFromPassengers: () => {
      if (confirmedRef.current.length === 0) { setPassengerErrors({ passport: msg.noConfirmedPassengers }); return; }
      if (confirmedRef.current.some((p) => p.needsRevalidation)) { setPassengerErrors({ passport: msg.revalidateBeforeContinue }); return; }
      setStage(2);
    },
    handleSaveDraft: () => handleSaveDraft(false), draftConflict: draftState.draftConflict, draftDeletedConflict: draftState.draftDeletedConflict, dismissDraftConflict: draftState.dismissDraftConflict, reloadLatestConflictDraft, overwriteConflictDraft: () => handleSaveDraft(true), resetWalkIn, goDashboard,
  };
}
