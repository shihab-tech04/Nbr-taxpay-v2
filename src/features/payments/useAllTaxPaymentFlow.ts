import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { rotateWalkInSessionId } from '../../shared/accountSession';
import { useApp } from '../../shared/AppContext';
import { clearGuestAllTaxRecovery, writeGuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import type { PaymentDraft, TaxHeadCategory } from '../../types/tax';
import { buildTaxpayersFromSeed, resolveInitialAllTaxState, type AllTaxRouteState, type AllTaxStep } from './allTaxFlowUtils';
import { deriveAutomaticPaymentScope, deriveParentCategory, rankFrequentTaxHeads } from './allTaxLogic';
import {
  draftItemsToHeadRows, extractValidItemsFromRows, groupItemsByTaxpayer, parseRowValidatedAmount,
  validatePayerContactFields, type AllTaxHeadRow, type HeadRowError, type PayerContactErrors, type SelectedTaxpayerEntry,
} from './allTaxRowLogic';
import { validateHeadRowsForProceed } from './allTaxRowValidation';
import { calculateItemsTotal, reconcileItemsWithTaxpayers, resolveAllTaxPayerAndRecipients, stripDraftItemFlags, validateResumedOrReusedSeed } from './allTaxSeedLogic';
import { useAllTaxChannelSubmit } from './useAllTaxChannelSubmit';
import { useAllTaxHeadActions } from './useAllTaxHeadActions';

export interface PendingTaxpayerRemoval { tin: string; name: string; rowCount: number; subtotal: number }

export function useAllTaxPaymentFlow() {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, activeScope, beneficiaries, addBeneficiary, drafts, transactions, addTransaction, saveDraft } = useApp();

  const [init] = useState(() =>
    resolveInitialAllTaxState({
      routeState: (location.state ?? null) as AllTaxRouteState | null,
      draftIdParam: searchParams.get('draftId'), reuseRefParam: searchParams.get('reuseRef'), beneficiaryIdParam: searchParams.get('beneficiaryId'),
      drafts, transactions, beneficiaries, activeScope, isAuthenticated, userTin: user.tin, userName: user.name, isBn,
    })
  );

  const [step, setStep] = useState<AllTaxStep>(init.initialStep);
  const [activeDraftId, setActiveDraftId] = useState<string | undefined>(init.activeDraftId);
  const [selectedTaxpayers, setSelectedTaxpayersState] = useState<SelectedTaxpayerEntry[]>(init.initialTaxpayers);
  const [selectedTaxpayerTin, setSelectedTaxpayerTin] = useState<string>(init.initialSelectedTaxpayerTin);
  const [pendingRemoveTaxpayer, setPendingRemoveTaxpayer] = useState<PendingTaxpayerRemoval | null>(null);
  const [searchQuery, setSearchQuery] = useState(init.initialSearchQuery);
  const [headRows, setHeadRows] = useState<AllTaxHeadRow[]>(init.initialRows);
  const [expandedGroups, setExpandedGroups] = useState<TaxHeadCategory[]>(() => {
    const seededCats = Array.from(new Set(init.initialRows.map((r) => r.category)));
    return seededCats.length > 0 ? seededCats : ['tax_with_return'];
  });
  const [rowErrors, setRowErrors] = useState<Record<string, HeadRowError>>({});
  const [formBannerError, setFormBannerError] = useState(init.initialBanner);
  const [payerName, setPayerName] = useState(init.initialPayerName);
  const [payerPhone, setPayerPhone] = useState(init.initialPayerPhone || (isAuthenticated ? user.phone : ''));
  const [payerEmail, setPayerEmail] = useState(init.initialPayerEmail || (isAuthenticated ? user.email : ''));
  const [payerContactErrors, setPayerContactErrors] = useState<PayerContactErrors>({});

  const automaticScope = useMemo(() => deriveAutomaticPaymentScope({ isAuthenticated, userTin: user.tin, selectedTaxpayers }), [isAuthenticated, selectedTaxpayers, user.tin]);
  const ownedAllTaxDrafts = useMemo(() => (isAuthenticated ? drafts.filter((d) => d.category !== 'travel_tax' && d.category !== 'gift_tax') : []), [drafts, isAuthenticated]);
  const frequentHeads = useMemo(() => rankFrequentTaxHeads(transactions, isAuthenticated, 5), [transactions, isAuthenticated]);
  const validItems = useMemo(() => extractValidItemsFromRows(headRows), [headRows]);
  const rowValidation = useMemo(() => validateHeadRowsForProceed(headRows, isBn), [headRows, isBn]);
  const totalAmount = calculateItemsTotal(validItems);
  const hasValidatedTotal = Boolean(headRows.length > 0 && rowValidation.valid && reconcileItemsWithTaxpayers(validItems, selectedTaxpayers).removedCount === 0);
  const groupedBreakdown = useMemo(() => groupItemsByTaxpayer(validItems, selectedTaxpayers), [validItems, selectedTaxpayers]);
  const payerAndRecipients = useMemo(
    () => resolveAllTaxPayerAndRecipients({ isAuthenticated, userTin: user.tin, userName: user.name, selectedTaxpayers, items: validItems, payerNameOverride: payerName }),
    [isAuthenticated, payerName, selectedTaxpayers, user.name, user.tin, validItems]
  );

  const channel = useAllTaxChannelSubmit({
    isBn, activeScope, isAuthenticated, initialChannelMode: init.initialChannelMode, initialPaymentChannel: init.initialPaymentChannel,
    headRows, payerAndRecipients, addTransaction, setStep, setRowErrors, setFormBannerError,
  });

  useEffect(() => {
    if (isAuthenticated || activeScope !== 'walkin') return;
    if (step === 'success' || (headRows.length === 0 && selectedTaxpayers.length === 0 && !searchQuery && !payerName && !payerPhone && !payerEmail && step === 'taxpayer')) {
      clearGuestAllTaxRecovery();
      return;
    }
    writeGuestAllTaxRecovery(activeScope, {
      step: step === 'entry' ? 'taxpayer' : step, selectedTaxpayers, selectedTaxpayerTin, searchQuery, rows: headRows,
      payerName, payerPhone, payerEmail, channelMode: channel.channelMode, paymentChannel: channel.paymentChannel,
    });
  }, [activeScope, channel.channelMode, channel.paymentChannel, headRows, isAuthenticated, payerEmail, payerName, payerPhone, searchQuery, selectedTaxpayerTin, selectedTaxpayers, step]);

  const headActions = useAllTaxHeadActions({
    isBn, selectedTaxpayers, selectedTaxpayerTin, headRows, setHeadRows, setRowErrors, setFormBannerError, setExpandedGroups,
  });

  const applyTaxpayerUpdate = (nextTaxpayers: SelectedTaxpayerEntry[]) => {
    setSelectedTaxpayersState(nextTaxpayers);
    if (nextTaxpayers.length > 0 && !nextTaxpayers.some((tp) => tp.tin === selectedTaxpayerTin)) setSelectedTaxpayerTin(nextTaxpayers[0].tin);
    else if (nextTaxpayers.length === 0) setSelectedTaxpayerTin('');
    const rec = reconcileItemsWithTaxpayers(headRows, nextTaxpayers);
    if (rec.removedCount > 0) {
      setHeadRows(rec.validItems);
      setFormBannerError(isBn ? `করদাতা সরানোর ফলে ${rec.removedCount}টি সংশ্লিষ্ট খাত বাদ দেওয়া হয়েছে।` : `Removed ${rec.removedCount} head allocation(s) for removed taxpayer.`);
    }
  };

  const requestRemoveTaxpayer = (tin: string) => {
    const target = selectedTaxpayers.find((tp) => tp.tin === tin);
    if (!target) return;
    const matchingRows = headRows.filter((r) => r.taxpayerTin === tin);
    if (matchingRows.length > 0) {
      const subtotal = matchingRows.reduce((s, r) => s + (parseRowValidatedAmount(r) ?? 0), 0);
      setPendingRemoveTaxpayer({ tin, name: target.name, rowCount: matchingRows.length, subtotal });
      return;
    }
    applyTaxpayerUpdate(selectedTaxpayers.filter((tp) => tp.tin !== tin));
  };

  const startNewPayment = () => {
    const baseTps = isAuthenticated && user.tin ? [{ tin: user.tin, name: user.name, source: 'self' as const }] : [];
    setActiveDraftId(undefined); setHeadRows([]); setRowErrors({}); setFormBannerError('');
    setSelectedTaxpayersState(baseTps); setSelectedTaxpayerTin(baseTps[0]?.tin ?? '');
    setExpandedGroups(['tax_with_return']); setStep('taxpayer');
  };

  const resumeOwnedDraft = (draft: PaymentDraft) => {
    const seed = validateResumedOrReusedSeed({ draft, activeScope, isAuthenticated, userTin: user.tin });
    const draftTps = buildTaxpayersFromSeed(isAuthenticated, user.tin, user.name, { resolvedDraft: draft, beneficiaries });
    const rec = reconcileItemsWithTaxpayers(seed.items, draftTps);
    const nextRows = draftItemsToHeadRows(rec.validItems, draftTps);
    setActiveDraftId(draft.id); setSelectedTaxpayersState(draftTps); setSelectedTaxpayerTin(draftTps[0]?.tin ?? '');
    setHeadRows(nextRows); setExpandedGroups(Array.from(new Set(nextRows.map((r) => r.category))));
    setRowErrors({}); setFormBannerError(seed.warning ? (isBn ? 'অকার্যকর খাত সমন্বয় করে বাদ দেওয়া হয়েছে।' : 'Incompatible draft lines were pruned.') : '');
    setStep('heads');
  };

  const handleProceedToHeads = () => {
    if (selectedTaxpayers.length === 0) return;
    if (!selectedTaxpayers.some((tp) => tp.tin === selectedTaxpayerTin)) setSelectedTaxpayerTin(selectedTaxpayers[0].tin);
    setFormBannerError(''); setStep('heads');
  };

  const handleProceedToPreview = () => {
    if (!isRestrictedOperationAllowed('payment_submit')) return;
    const check = validateHeadRowsForProceed(headRows, isBn);
    setRowErrors(check.rowErrors);
    if (!check.valid) {
      setFormBannerError(check.bannerError);
      const firstErrRow = headRows.find((r) => check.rowErrors[r.rowId]);
      if (firstErrRow) {
        setSelectedTaxpayerTin(firstErrRow.taxpayerTin);
        setExpandedGroups((prev) => (prev.includes(firstErrRow.category) ? prev : [...prev, firstErrRow.category]));
      }
      return;
    }
    setFormBannerError(''); setPayerContactErrors({}); channel.resetChannelFeedback(); setStep('preview');
  };

  const handleProceedToChannel = () => {
    const contactErrs = validatePayerContactFields({ phone: payerPhone, email: payerEmail, isBn });
    if (contactErrs.phone || contactErrs.email) { setPayerContactErrors(contactErrs); return; }
    setPayerContactErrors({}); channel.resetChannelFeedback(); setStep('channel');
  };

  const handleSaveDraft = () => {
    if (!isRestrictedOperationAllowed('draft_write') || !isAuthenticated) return;
    const cleanItems = stripDraftItemFlags(validItems);
    if (cleanItems.length === 0) {
      setFormBannerError(isBn ? 'খসড়া সংরক্ষণ করতে অন্তত একটি খাতে বৈধ পরিমাণ (ন্যূনতম ১০০ টাকা) লিখুন।' : 'Enter at least one checked tax head with valid amount (min ৳100) before saving a draft.');
      return;
    }
    const parentCategory = deriveParentCategory(cleanItems);
    saveDraft({
      title: `${parentCategory.replace(/_/g, ' ')} - AY ${cleanItems[0]?.assessmentYear ?? '2026-2027'}`,
      category: parentCategory, beneficiaryTin: payerAndRecipients.beneficiaryTin, remarks: cleanItems.find((i) => i.remarks)?.remarks, items: cleanItems,
    }, activeDraftId);
    navigate('/drafts');
  };

  return {
    user, isAuthenticated, beneficiaries, addBeneficiary, ownedAllTaxDrafts, frequentHeads, automaticScope, step, setStep,
    selectedTaxpayers, setSelectedTaxpayers: applyTaxpayerUpdate, selectedTaxpayerTin, setSelectedTaxpayerTin,
    pendingRemoveTaxpayer, requestRemoveTaxpayer,
    confirmRemoveTaxpayer: () => { if (!pendingRemoveTaxpayer) return; applyTaxpayerUpdate(selectedTaxpayers.filter((tp) => tp.tin !== pendingRemoveTaxpayer.tin)); setPendingRemoveTaxpayer(null); },
    cancelRemoveTaxpayer: () => setPendingRemoveTaxpayer(null),
    searchQuery, setSearchQuery, headRows, expandedGroups, rowErrors, formBannerError, setFormBannerError,
    payerName, setPayerName, payerPhone, setPayerPhone, payerEmail, setPayerEmail, payerContactErrors, setPayerContactErrors,
    validItems, groupedBreakdown, totalAmount, hasValidatedTotal: Boolean(channel.completedTx || hasValidatedTotal), payerAndRecipients,
    startNewPayment, resumeOwnedDraft, handleProceedToHeads, handleProceedToPreview, handleProceedToChannel, handleSaveDraft,
    ...headActions, ...channel,
    goDashboard: () => { if (!isAuthenticated) clearGuestAllTaxRecovery(); navigate(isAuthenticated ? '/dashboard' : '/'); },
    goManageBeneficiaries: () => navigate('/beneficiaries'),
    resetWalkIn: () => {
      clearGuestAllTaxRecovery(); rotateWalkInSessionId(); channel.resetChannel();
      setSelectedTaxpayersState([]); setSelectedTaxpayerTin(''); setHeadRows([]); setRowErrors({}); setFormBannerError(''); setSearchQuery(''); setStep('taxpayer');
    },
  };
}
