import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { rotateWalkInSessionId } from '../../shared/accountSession';
import { useApp } from '../../shared/AppContext';
import { clearGuestAllTaxRecovery, writeGuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { useDraftSaveState } from '../../components/payments/useDraftSaveState';
import { usePaymentEntryController } from '../../components/payments/usePaymentEntryController';
import { resolveContextualReturnPath } from '../../components/shell/citizenShellMode';
import type { PaymentDraft, TaxHeadCategory } from '../../types/tax';
import { clearAllTaxRoundtripSnapshot, writeAllTaxRoundtripSnapshot } from '../../shared/allTaxBeneficiaryRoundtrip';
import { resolveDisconnectedFrequentTaxHeadsForUser } from '../../shared/disconnectedFrequentTaxHeads';
import { buildTaxpayersFromSeed, resolveInitialAllTaxState, type AllTaxRouteState, type AllTaxStep } from './allTaxFlowUtils';
import { deriveAutomaticPaymentScope, deriveParentCategory, rankFrequentTaxHeads, validatePaymentRemarks } from './allTaxLogic';
import { shouldShowPreviewEmailField, validateStage3PayerDetails } from './allTaxPreviewValidation';
import { draftItemsToHeadRows, extractValidItemsFromRows, groupItemsByTaxpayer, type AllTaxHeadRow, type HeadRowError, type SelectedTaxpayerEntry } from './allTaxRowLogic';
import { buildPendingTaxpayerRemoval, validateHeadRowsForProceed, type PendingTaxpayerRemoval } from './allTaxRowValidation';
import { calculateItemsTotal, reconcileItemsWithTaxpayers, resolveAllTaxPayerAndRecipients, stripDraftItemFlags, validateResumedOrReusedSeed } from './allTaxSeedLogic';
import { resolveInitialAllTaxPendingCommit } from './allTaxSubmissionStorage';
import { executeStaleAllTaxSubmissionCleanup } from './allTaxStaleCleanup';
import { useAllTaxChannelSubmit } from './useAllTaxChannelSubmit';
import { useAllTaxHeadActions } from './useAllTaxHeadActions';
import { useAllTaxPayerState } from './useAllTaxPayerState';

export function useAllTaxPaymentFlow() {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate(); const location = useLocation(); const [searchParams] = useSearchParams();
  const { user, isAuthenticated, activeScope, beneficiaries, beneficiaryLists, addBeneficiary, drafts, transactions, addTransaction, saveDraft, deleteDraft, notificationsError } = useApp();

  const [init] = useState(() => resolveInitialAllTaxState({
    routeState: (location.state ?? null) as AllTaxRouteState | null, draftIdParam: searchParams.get('draftId'), reuseRefParam: searchParams.get('reuseRef'), beneficiaryIdParam: searchParams.get('beneficiaryId'),
    drafts, transactions, beneficiaries, activeScope, isAuthenticated, userTin: user.tin, userName: user.name, isBn, consumeRoundtrip: false,
  }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (init.fromRoundtripSnapshot) clearAllTaxRoundtripSnapshot(); init.staleSubmissionCleanups.forEach((intent) => executeStaleAllTaxSubmissionCleanup(intent, { activeScope, drafts, transactions, transactionSourceAvailable: !notificationsError })); }, []);

  const [step, setStep] = useState<AllTaxStep>(init.initialStep);
  const entry = usePaymentEntryController({
    service: 'all_taxes', isAuthenticated, isStage1: step === 'taxpayer',
    hasValidSeed: init.hasValidSeed, hasSeedError: init.hasSeedError, hasRecovery: init.hasRecovery,
    fromRoundtripSnapshot: init.fromRoundtripSnapshot, hasSeedLock: init.hasValidSeed || init.hasSeedError || init.fromRoundtripSnapshot,
  });
  const draftState = useDraftSaveState(init.activeDraftId, init.activeDraftRevision);
  const [selectedTaxpayers, setSelectedTaxpayersState] = useState<SelectedTaxpayerEntry[]>(init.initialTaxpayers);
  const [selectedTaxpayerTin, setSelectedTaxpayerTin] = useState<string>(init.initialSelectedTaxpayerTin);
  const [pendingRemoveTaxpayer, setPendingRemoveTaxpayer] = useState<PendingTaxpayerRemoval | null>(null);
  const [searchQuery, setSearchQuery] = useState(init.initialSearchQuery);
  const [headRows, setHeadRows] = useState<AllTaxHeadRow[]>(init.initialRows);
  const [remarks, setRemarks] = useState<string>(init.initialRemarks);
  const [expandedGroups, setExpandedGroups] = useState<TaxHeadCategory[]>(() => init.initialExpandedGroups.length > 0 ? init.initialExpandedGroups : ['tax_with_return']);
  const [rowErrors, setRowErrors] = useState<Record<string, HeadRowError>>({});
  const [formBannerError, setFormBannerError] = useState(init.initialBanner);
  const payerState = useAllTaxPayerState({
    isAuthenticated, userPhone: user.phone, userEmail: user.email,
    initialPayerName: init.initialPayerName, initialPayerPhone: init.initialPayerPhone, initialPayerEmail: init.initialPayerEmail,
    initialNbrNoticeRef: init.initialNbrNoticeRef, initialGuestPayerTin: init.initialGuestPayerTin, initialConfirmedGuestPayer: init.initialConfirmedGuestPayer,
  });

  const automaticScope = useMemo(() => deriveAutomaticPaymentScope({ isAuthenticated, userTin: user.tin, selectedTaxpayers }), [isAuthenticated, selectedTaxpayers, user.tin]);
  const ownedAllTaxDrafts = useMemo(() => (isAuthenticated ? drafts.filter((d) => d.category !== 'travel_tax' && d.category !== 'gift_tax') : []), [drafts, isAuthenticated]);
  const frequentHeads = useMemo(() => resolveDisconnectedFrequentTaxHeadsForUser(user.tin, isAuthenticated, 5) ?? rankFrequentTaxHeads(transactions, isAuthenticated, 5, activeScope), [activeScope, transactions, isAuthenticated, user.tin]);
  const validItems = useMemo(() => extractValidItemsFromRows(headRows), [headRows]);
  const rowValidation = useMemo(() => validateHeadRowsForProceed(headRows, isBn), [headRows, isBn]);
  const totalAmount = calculateItemsTotal(validItems);
  const hasValidatedTotal = Boolean(headRows.length > 0 && rowValidation.valid && reconcileItemsWithTaxpayers(validItems, selectedTaxpayers).removedCount === 0);
  const groupedBreakdown = useMemo(() => groupItemsByTaxpayer(validItems, selectedTaxpayers), [validItems, selectedTaxpayers]);
  const payerAndRecipients = useMemo(
    () => resolveAllTaxPayerAndRecipients({
      isAuthenticated, userTin: user.tin, userName: user.name, selectedTaxpayers, items: validItems,
      payerNameOverride: payerState.payerName, confirmedGuestPayer: payerState.confirmedGuestPayer,
    }),
    [isAuthenticated, payerState.confirmedGuestPayer, payerState.payerName, selectedTaxpayers, user.name, user.tin, validItems]
  );
  const remarksStatus = useMemo(() => validatePaymentRemarks(remarks, isBn), [remarks, isBn]);
  const showPreviewEmail = shouldShowPreviewEmailField({ isAuthenticated, isFacilitation: automaticScope === 'facilitation', items: validItems });
  const channel = useAllTaxChannelSubmit({
    isBn, activeScope, isAuthenticated, initialChannelMode: init.initialChannelMode, initialPaymentChannel: init.initialPaymentChannel,
    initialCompletedTx: init.initialCompletedTx, initialSubmissionKey: init.initialSubmissionKey,
    initialPendingCleanup: init.initialPendingCleanup, initialAcknowledged: init.initialAcknowledged, initialSubmitError: init.initialSubmitError,
    headRows, payerAndRecipients, receiptMobile: payerState.payerPhone, receiptEmail: showPreviewEmail ? payerState.payerEmail : '',
    nbrNoticeRef: '', remarks, activeDraftId: draftState.activeDraftId, drafts, transactions, addTransaction, deleteDraft, setStep, setRowErrors, setFormBannerError,
  });
  const mountReconciledRef = useRef(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!mountReconciledRef.current && init.initialPendingCleanup && init.initialCompletedTx) { mountReconciledRef.current = true; channel.reconcilePendingCommit(init.initialCompletedTx, init.cleanupDraftId); } }, []);

  useEffect(() => {
    if (isAuthenticated || activeScope !== 'walkin') return;
    const isEmptyTaxpayer = step === 'taxpayer' && headRows.length === 0 && selectedTaxpayers.length === 0 && !searchQuery && !remarks && !payerState.payerName && !payerState.payerPhone && !payerState.payerEmail && !payerState.nbrNoticeRef && !payerState.guestPayerTin;
    if (step === 'success' || isEmptyTaxpayer) { try { clearGuestAllTaxRecovery(); } catch { /* handled during explicit submit cleanup */ } return; }
    writeGuestAllTaxRecovery(activeScope, {
      step: step === 'entry' ? 'taxpayer' : step, selectedTaxpayers, selectedTaxpayerTin, searchQuery, rows: headRows,
      payerName: payerState.payerName, payerPhone: payerState.payerPhone, payerEmail: payerState.payerEmail,
      nbrNoticeRef: payerState.nbrNoticeRef, guestPayerTin: payerState.guestPayerTin, confirmedGuestPayer: payerState.confirmedGuestPayer,
      remarks, channelMode: channel.channelMode, paymentChannel: channel.paymentChannel,
      ...(channel.activeSubmissionKey ? { submissionKey: channel.activeSubmissionKey } : {}),
      ...(channel.completedTx ? { completedTransactionRef: channel.completedTx.transactionRef, cleanupPending: true } : {}),
    });
  }, [activeScope, channel.activeSubmissionKey, channel.channelMode, channel.completedTx, channel.paymentChannel, headRows, isAuthenticated, payerState.confirmedGuestPayer, payerState.guestPayerTin, payerState.nbrNoticeRef, payerState.payerEmail, payerState.payerName, payerState.payerPhone, remarks, searchQuery, selectedTaxpayerTin, selectedTaxpayers, step]);

  const headActions = useAllTaxHeadActions({ isBn, isAuthenticated, userTin: user.tin, preserveSourceAmounts: init.isPayAgain, selectedTaxpayers, selectedTaxpayerTin, headRows, setHeadRows, setRowErrors, setFormBannerError, setExpandedGroups });

  const applyTaxpayerUpdate = (nextTaxpayers: SelectedTaxpayerEntry[]) => {
    setSelectedTaxpayersState(nextTaxpayers);
    setSelectedTaxpayerTin(nextTaxpayers.length === 0 ? '' : nextTaxpayers.some((tp) => tp.tin === selectedTaxpayerTin) ? selectedTaxpayerTin : nextTaxpayers[0].tin);
    const rec = reconcileItemsWithTaxpayers(headRows, nextTaxpayers);
    if (rec.removedCount > 0) {
      setHeadRows(rec.validItems);
      setFormBannerError(isBn ? `করদাতা সরানোর ফলে ${rec.removedCount}টি সংশ্লিষ্ট খাত বাদ দেওয়া হয়েছে।` : `Removed ${rec.removedCount} head allocation(s) for removed taxpayer.`);
    }
  };
  const requestRemoveTaxpayers = (tins: string[]) => {
    const removal = buildPendingTaxpayerRemoval(tins, selectedTaxpayers, headRows);
    if (removal) { setPendingRemoveTaxpayer(removal); return; }
    const removeSet = new Set(tins);
    applyTaxpayerUpdate(selectedTaxpayers.filter((tp) => !removeSet.has(tp.tin)));
  };
  const resetCoreFlow = () => {
    clearAllTaxRoundtripSnapshot(); channel.resetChannel({ preserveCleanupPending: true }); payerState.resetPayerState();
    draftState.resetDraftState(); setHeadRows([]); setRemarks(''); setRowErrors({}); setFormBannerError(''); setSearchQuery('');
    setSelectedTaxpayersState([]); setSelectedTaxpayerTin(''); setExpandedGroups(['tax_with_return']); setStep('taxpayer');
  };

  const resumeOwnedDraft = (draft: PaymentDraft) => {
    const pending = resolveInitialAllTaxPendingCommit({ activeScope, isAuthenticated, resolvedDraft: draft, explicitDraftRequest: true, guestRecovered: null, drafts, transactions, isBn });
    if (pending.staleCleanup) executeStaleAllTaxSubmissionCleanup(pending.staleCleanup, { activeScope, drafts, transactions, transactionSourceAvailable: !notificationsError });
    clearAllTaxRoundtripSnapshot(); channel.resetChannel({ preserveCleanupPending: true }); payerState.resetPayerState();
    if (draft.receiptEmail) payerState.setPayerEmail(draft.receiptEmail);
    const seed = validateResumedOrReusedSeed({ draft, activeScope, isAuthenticated, userTin: user.tin });
    const draftTps = buildTaxpayersFromSeed(isAuthenticated, user.tin, user.name, { resolvedDraft: draft, beneficiaries });
    const nextRows = draftItemsToHeadRows(reconcileItemsWithTaxpayers(seed.items, draftTps).validItems, draftTps, { preserveAmounts: Boolean(pending.completedTx) });
    draftState.bindDraft(draft); setSelectedTaxpayersState(draftTps); setSelectedTaxpayerTin(draftTps[0]?.tin ?? '');
    setHeadRows(nextRows); setRemarks(draft.remarks ?? draft.items.find((i) => Boolean(i.remarks))?.remarks ?? '');
    setExpandedGroups(nextRows.length > 0 ? Array.from(new Set(nextRows.map((r) => r.category))) : ['tax_with_return']);
    setRowErrors({}); setFormBannerError(seed.warning ? (isBn ? 'অকার্যকর খাত সমন্বয় করে বাদ দেওয়া হয়েছে।' : 'Incompatible draft lines were pruned.') : '');
    entry.enterFlowDirectly();
    if (pending.pendingCleanup && pending.completedTx && pending.cleanupDraftId === draft.id) { channel.reconcilePendingCommit(pending.completedTx, pending.cleanupDraftId); return; }
    setStep(draftTps.length > 0 ? 'heads' : 'taxpayer');
  };
  const handleProceedToPreview = () => {
    if (!isRestrictedOperationAllowed('payment_submit')) return;
    if (!remarksStatus.valid && remarksStatus.error) { setFormBannerError(remarksStatus.error); return; }
    const check = validateHeadRowsForProceed(headRows, isBn);
    setRowErrors(check.rowErrors);
    if (!check.valid) {
      setFormBannerError(check.bannerError);
      const firstErr = headRows.find((r) => check.rowErrors[r.rowId]);
      if (firstErr) { setSelectedTaxpayerTin(firstErr.taxpayerTin); setExpandedGroups((p) => (p.includes(firstErr.category) ? p : [...p, firstErr.category])); }
      return;
    }
    setFormBannerError(''); payerState.setPayerContactErrors({}); channel.resetChannelFeedback(); setStep('preview');
  };
  const handleProceedToChannel = () => {
    if (!remarksStatus.valid && remarksStatus.error) { setFormBannerError(remarksStatus.error); setStep('heads'); return; }
    const errs = validateStage3PayerDetails({
      isAuthenticated, hasConfirmedAccountMobile: payerState.hasConfirmedAccountMobile, payerName: payerState.payerName,
      payerPhone: payerState.payerPhone, payerEmail: payerState.payerEmail, nbrNoticeRef: payerState.nbrNoticeRef,
      guestPayerTin: payerState.guestPayerTin, hasConfirmedGuestPayer: Boolean(payerState.confirmedGuestPayer),
      isFacilitation: automaticScope === 'facilitation', taxpayerTins: selectedTaxpayers.map((tp) => tp.tin), items: validItems, isBn,
    });
    if (Object.values(errs).some(Boolean)) { payerState.setPayerContactErrors(errs); return; }
    payerState.setPayerContactErrors({}); channel.resetChannelFeedback(); setStep('channel');
  };
  const handleSaveDraft = (forceOverwrite = false) => {
    if (!isRestrictedOperationAllowed('draft_write') || !isAuthenticated) return;
    if (!remarksStatus.valid && remarksStatus.error) { setFormBannerError(remarksStatus.error); return; }
    const cleanItems = stripDraftItemFlags(validItems, { clearRemarks: true });
    if (cleanItems.length === 0) { setFormBannerError(isBn ? 'খসড়া সংরক্ষণ করতে অন্তত একটি খাতে বৈধ পরিমাণ (ন্যূনতম ১০০ টাকা) লিখুন।' : 'Enter at least one checked tax head with valid amount (min ৳100) before saving a draft.'); return; }
    const parentCategory = deriveParentCategory(cleanItems);
    const res = draftState.runSaveDraft(saveDraft, { title: `${parentCategory.replace(/_/g, ' ')} - AY ${cleanItems[0]?.assessmentYear ?? '2026-2027'}`, category: parentCategory, beneficiaryTin: payerAndRecipients.beneficiaryTin, receiptEmail: payerState.payerEmail.trim() || undefined, remarks: remarks.length > 0 ? remarks : undefined, items: cleanItems }, forceOverwrite);
    if (!res.ok) return;
    clearAllTaxRoundtripSnapshot(); navigate('/drafts');
  };

  return {
    user, isAuthenticated, beneficiaries, beneficiaryLists, addBeneficiary, ownedAllTaxDrafts, frequentHeads, automaticScope, entry, step, setStep,
    selectedTaxpayers, setSelectedTaxpayers: applyTaxpayerUpdate, selectedTaxpayerTin, setSelectedTaxpayerTin, pendingRemoveTaxpayer,
    requestRemoveTaxpayer: (tin: string) => requestRemoveTaxpayers([tin]), requestRemoveTaxpayers,
    confirmRemoveTaxpayer: () => { if (!pendingRemoveTaxpayer) return; const s = new Set(pendingRemoveTaxpayer.tins); applyTaxpayerUpdate(selectedTaxpayers.filter((tp) => !s.has(tp.tin))); setPendingRemoveTaxpayer(null); },
    cancelRemoveTaxpayer: () => setPendingRemoveTaxpayer(null),
    searchQuery, setSearchQuery, headRows, remarks, setRemarks, remarksStatus, expandedGroups, rowErrors, formBannerError, setFormBannerError,
    ...payerState, validItems, groupedBreakdown, totalAmount, hasValidatedTotal: Boolean(channel.completedTx || hasValidatedTotal), payerAndRecipients,
    startNewPayment: () => { resetCoreFlow(); entry.enterFlowDirectly(); }, resumeOwnedDraft,
    draftConflict: draftState.draftConflict, draftDeletedConflict: draftState.draftDeletedConflict, dismissDraftConflict: draftState.dismissDraftConflict,
    reloadLatestConflictDraft: () => draftState.draftConflict && resumeOwnedDraft(draftState.draftConflict),
    overwriteConflictDraft: () => handleSaveDraft(true),
    handleProceedToHeads: () => { if (selectedTaxpayers.length === 0) { setFormBannerError(isBn ? 'অনুগ্রহ করে অন্তত একজন করদাতা যুক্ত করুন।' : 'Add or select at least one taxpayer TIN before continuing.'); return; } if (!selectedTaxpayers.some((tp) => tp.tin === selectedTaxpayerTin)) setSelectedTaxpayerTin(selectedTaxpayers[0].tin); setFormBannerError(''); setStep('heads'); },
    handleProceedToPreview, handleProceedToChannel, handleSaveDraft: () => handleSaveDraft(false), ...headActions, ...channel,
    focusFirstErrorRow: () => { const f = headRows.find((r) => rowErrors[r.rowId]); if (!f) return; setSelectedTaxpayerTin(f.taxpayerTin); setExpandedGroups((p) => (p.includes(f.category) ? p : [...p, f.category])); headActions.triggerFocusHead(f.headId); },
    goDashboard: () => { clearAllTaxRoundtripSnapshot(); if (!isAuthenticated) { try { clearGuestAllTaxRecovery(); } catch { /* ignore */ } } navigate(resolveContextualReturnPath(location.state, isAuthenticated ? '/dashboard' : '/')); },
    goManageBeneficiaries: () => {
      writeAllTaxRoundtripSnapshot({ ownerScope: activeScope, activeDraftId: draftState.activeDraftId, activeDraftRevision: draftState.activeDraftRevision, step, selectedTaxpayers, selectedTaxpayerTin, searchQuery, headRows, expandedGroups, payerName: payerState.payerName, payerPhone: payerState.payerPhone, payerEmail: payerState.payerEmail, nbrNoticeRef: payerState.nbrNoticeRef, guestPayerTin: payerState.guestPayerTin, confirmedGuestPayer: payerState.confirmedGuestPayer, remarks, channelMode: channel.channelMode, paymentChannel: channel.paymentChannel });
      navigate('/beneficiaries', { state: { fromAllTax: true } });
    },
    resetWalkIn: () => { try { clearGuestAllTaxRecovery(); } catch { /* ignore */ } rotateWalkInSessionId(); resetCoreFlow(); entry.enterFlowDirectly(); },
  };
}
