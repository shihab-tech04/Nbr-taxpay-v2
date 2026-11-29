import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { isChannelMethodCompatible, type ActivePaymentChannel, type PaymentChannelMode } from '../../components/payments/paymentChannels';
import { executePaymentAttempt } from '../../components/payments/paymentSubmission';
import { resolveSubmittedTxStatus } from '../../components/payments/transactionDisplayUtils';
import { rotateWalkInSessionId } from '../../shared/accountSession';
import { useApp } from '../../shared/AppContext';
import { clearGuestAllTaxRecovery, writeGuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import type { PaymentTransaction, TaxHeadCategory } from '../../types/tax';
import { getHeadsForCategory } from './allTaxCatalogue';
import { resolveInitialAllTaxState, type AllTaxRouteState } from './allTaxFlowUtils';
import {
  calculateItemsTotal, CURRENT_ASSESSMENT_YEAR, rankFrequentPaymentCategories, reconcileItemsWithTaxpayers,
  resolveAllTaxPayerAndRecipients, stripDraftItemFlags, validateAndBuildTaxItem, validateCombinedLineAddition,
  type AllTaxDraftItem,
} from './allTaxLogic';
import type { SelectedTaxpayerEntry } from './components/AllTaxTaxpayerStep';

export function useAllTaxPaymentFlow() {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const routeState = (location.state ?? null) as AllTaxRouteState | null;
  const { user, isAuthenticated, activeScope, beneficiaries, addBeneficiary, drafts, transactions, addTransaction, saveDraft } = useApp();

  const [init] = useState(() =>
    resolveInitialAllTaxState({
      routeState, draftIdParam: searchParams.get('draftId'), reuseRefParam: searchParams.get('reuseRef'),
      beneficiaryIdParam: searchParams.get('beneficiaryId'), drafts, transactions, beneficiaries,
      activeScope, isAuthenticated, userTin: user.tin, userName: user.name, isBn,
    })
  );

  const [step, setStep] = useState<'chooser' | 'taxpayer' | 'form' | 'preview' | 'channel' | 'success'>(init.initialStep);
  const [selectedCategory, setSelectedCategory] = useState<TaxHeadCategory>(init.initialCategory);
  const [liabilityMode, setLiabilityModeState] = useState<'own' | 'facilitation'>(init.initialMode);
  const [selectedTaxpayers, setSelectedTaxpayersState] = useState<SelectedTaxpayerEntry[]>(init.initialTaxpayers);
  const [selectedTaxpayerTin, setSelectedTaxpayerTin] = useState<string>(init.initialSelectedTaxpayerTin);
  const [assessmentYear, setAssessmentYearState] = useState(init.initialAssessmentYear);
  const [ayConfirmed, setAyConfirmed] = useState(init.initialAssessmentYear === CURRENT_ASSESSMENT_YEAR);
  const [ayError, setAyError] = useState('');
  const [selectedHeadId, setSelectedHeadId] = useState(init.initialHeadId);
  const [amountInput, setAmountInput] = useState(init.initialAmountInput);
  const [amountError, setAmountError] = useState('');
  const [beneficiaryError, setBeneficiaryError] = useState('');
  const [formBannerError, setFormBannerError] = useState(init.initialBanner);
  const [submitError, setSubmitError] = useState('');
  const [remarks, setRemarks] = useState(init.initialRemarks);
  const [isForBeneficiary, setIsForBeneficiary] = useState(init.initialIsForBeneficiary);
  const [beneficiaryTin, setBeneficiaryTin] = useState(init.initialBeneficiaryTin);
  const [channelMode, setChannelModeState] = useState<PaymentChannelMode | ''>(init.initialChannelMode);
  const [paymentChannel, setPaymentChannelState] = useState<ActivePaymentChannel | ''>(init.initialPaymentChannel);
  const [channelError, setChannelError] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [ackError, setAckError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [items, setItems] = useState<AllTaxDraftItem[]>(init.initialReconciled.validItems);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [completedTx, setCompletedTx] = useState<PaymentTransaction | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated || activeScope !== 'walkin') return;
    if (step === 'success') { clearGuestAllTaxRecovery(); return; }
    if (items.length === 0 && !amountInput && !remarks && selectedTaxpayers.length === 0 && step === 'chooser') return;
    writeGuestAllTaxRecovery(activeScope, { step, selectedCategory, liabilityMode, selectedTaxpayers, selectedTaxpayerTin, assessmentYear, selectedHeadId, amountInput, remarks, isForBeneficiary, beneficiaryTin, items, channelMode, paymentChannel });
  }, [activeScope, amountInput, assessmentYear, beneficiaryTin, channelMode, isAuthenticated, isForBeneficiary, items, liabilityMode, paymentChannel, remarks, selectedCategory, selectedHeadId, selectedTaxpayerTin, selectedTaxpayers, step]);

  const frequentCategories = useMemo(() => rankFrequentPaymentCategories(transactions, isAuthenticated, 5), [transactions, isAuthenticated]);
  const totalAmount = calculateItemsTotal(items);
  const hasValidatedTotal = Boolean(completedTx || (items.length > 0 && editingIndex === null && reconcileItemsWithTaxpayers(items, selectedTaxpayers, liabilityMode).removedCount === 0));
  const payerAndRecipients = useMemo(() => resolveAllTaxPayerAndRecipients({
    isAuthenticated, userTin: user.tin, userName: user.name, selectedTaxpayers, items,
    legacyBeneficiaryTin: isForBeneficiary ? beneficiaryTin : undefined,
    legacyBeneficiaryName: isForBeneficiary ? beneficiaries.find((b) => b.tin === beneficiaryTin)?.name : undefined,
  }), [beneficiaries, beneficiaryTin, isAuthenticated, isForBeneficiary, items, selectedTaxpayers, user.name, user.tin]);

  const setAssessmentYear = (ay: string) => { setAssessmentYearState(ay); setAyConfirmed(ay === CURRENT_ASSESSMENT_YEAR); setAyError(''); };
  const setChannelMode = (mode: PaymentChannelMode) => { setChannelModeState(mode); if (!isChannelMethodCompatible(mode, paymentChannel)) setPaymentChannelState(''); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); };
  const setPaymentChannel = (ch: ActivePaymentChannel) => { setPaymentChannelState(ch); setAcknowledged(false); setAckError(''); setChannelError(''); setSubmitError(''); };
  const handleCancelEdit = () => { setEditingIndex(null); setAssessmentYear(CURRENT_ASSESSMENT_YEAR); setAmountInput(''); setRemarks(''); setAmountError(''); setFormBannerError(''); };

  const applyTaxpayerReconciliation = (nextTaxpayers: SelectedTaxpayerEntry[], nextMode: 'own' | 'facilitation') => {
    const rec = reconcileItemsWithTaxpayers(items, nextTaxpayers, nextMode);
    if (rec.removedCount > 0) { setItems(rec.validItems); handleCancelEdit(); setFormBannerError(isBn ? `করদাতা পরিবর্তনের ফলে ${rec.removedCount}টি অসঙ্গত খাত বাদ দেওয়া হয়েছে।` : `Removed ${rec.removedCount} allocation(s) belonging to deselected taxpayers.`); }
  };

  const setLiabilityMode = (mode: 'own' | 'facilitation') => {
    setLiabilityModeState(mode);
    const nextTaxpayers = mode === 'own' && isAuthenticated && user.tin ? [{ tin: user.tin, name: user.name, source: 'self' as const }] : mode === 'own' ? selectedTaxpayers.slice(0, 1) : selectedTaxpayers;
    setSelectedTaxpayersState(nextTaxpayers);
    if (nextTaxpayers.length > 0 && !nextTaxpayers.some((tp) => tp.tin === selectedTaxpayerTin)) setSelectedTaxpayerTin(nextTaxpayers[0].tin);
    applyTaxpayerReconciliation(nextTaxpayers, mode);
  };

  const setSelectedTaxpayers = (next: SelectedTaxpayerEntry[]) => {
    setSelectedTaxpayersState(next);
    if (next.length > 0 && !next.some((tp) => tp.tin === selectedTaxpayerTin)) setSelectedTaxpayerTin(next[0].tin);
    applyTaxpayerReconciliation(next, liabilityMode);
  };

  const handleSelectCategory = (cat: TaxHeadCategory) => {
    setSelectedCategory(cat);
    const firstHead = getHeadsForCategory(cat)[0];
    if (firstHead) setSelectedHeadId(firstHead.id);
    if (selectedTaxpayers.length === 0 && isAuthenticated && user.tin) { setSelectedTaxpayersState([{ tin: user.tin, name: user.name, source: 'self' }]); setSelectedTaxpayerTin(user.tin); }
    setStep('taxpayer');
  };

  const handleAddOrUpdateItem = () => {
    if (!isRestrictedOperationAllowed('payment_submit')) return;
    const activeTp = selectedTaxpayers.find((tp) => tp.tin === selectedTaxpayerTin) ?? selectedTaxpayers[0];
    const result = validateAndBuildTaxItem({ selectedHeadId, amountInput, assessmentYear, remarks, taxpayerTin: activeTp?.tin, taxpayerName: activeTp?.name, ayConfirmed });
    if (!result.ok) {
      if (result.reason === 'missing_taxpayer') setFormBannerError(isBn ? 'অনুগ্রহ করে বৈধ করদাতা নির্বাচন করুন।' : 'Select a valid taxpayer before adding an allocation.');
      else if (result.reason === 'unconfirmed_ay') setAyError(isBn ? `বর্তমান কর বর্ষ (${CURRENT_ASSESSMENT_YEAR}) ব্যতীত অন্য বর্ষ ${assessmentYear} যোগ করতে অনুগ্রহ করে নিশ্চিতকরণ টিক দিন।` : `Confirm non-current Assessment Year ${assessmentYear} before adding this head.`);
      else if (result.reason !== 'missing_head') setAmountError(result.reason === 'min' ? t('amountMinError', { amount: '100' }) : t('amountInvalidError'));
      return;
    }
    const baseItems = editingIndex !== null ? items.filter((_, idx) => idx !== editingIndex) : items;
    const ruleCheck = validateCombinedLineAddition(baseItems, result.item, activeTp?.tin || user.tin || 'WALKIN');
    if (!ruleCheck.ok) {
      setFormBannerError(ruleCheck.reason === 'duplicate_line' ? (isBn ? 'একই করদাতা, কর খাত ও কর বর্ষ ইতিমধ্যে যুক্ত আছে।' : 'This taxpayer, tax head, and assessment year is already in your challan.') : ruleCheck.reason === 'return_single_ay_per_taxpayer' ? (isBn ? 'একই করদাতার রিটার্নসহ করের জন্য কেবল ১টি কর বর্ষ অনুমোদিত।' : 'Tax with Return permits only one Assessment Year per taxpayer.') : (isBn ? 'একই করদাতার জন্য রিটার্নসহ কর ও অন্যান্য খাত একসাথে যোগ করা যাবে না।' : 'Cannot mix Tax with Return and non-Return heads for the same taxpayer (allowed across different taxpayers).'));
      return;
    }
    setAmountError(''); setAyError(''); setFormBannerError('');
    setItems(editingIndex !== null ? items.map((existing, idx) => (idx === editingIndex ? result.item : existing)) : [...items, result.item]);
    setEditingIndex(null); setAssessmentYear(CURRENT_ASSESSMENT_YEAR); setAmountInput(''); setRemarks('');
  };

  const handleEditItem = (idx: number) => {
    const target = items[idx]; if (!target) return;
    setEditingIndex(idx); if (target.taxpayerTin) setSelectedTaxpayerTin(target.taxpayerTin);
    setSelectedHeadId(target.headId); setAssessmentYearState(target.assessmentYear);
    setAyConfirmed(target.assessmentYear === CURRENT_ASSESSMENT_YEAR || !target.requiresAyConfirmation);
    setAyError(''); setAmountInput(String(target.amount)); setRemarks(target.remarks ?? ''); setAmountError(''); setFormBannerError('');
  };

  const handleConfirmItemAy = (idx: number) => { setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, requiresAyConfirmation: false } : it))); setFormBannerError(''); };
  const handleRemoveItem = (idx: number) => { setItems((prev) => prev.filter((_, i) => i !== idx)); if (editingIndex === idx) handleCancelEdit(); else if (editingIndex !== null && idx < editingIndex) setEditingIndex(editingIndex - 1); };

  const handleProceedToPreview = () => {
    if (!isRestrictedOperationAllowed('payment_submit')) return;
    const rec = reconcileItemsWithTaxpayers(items, selectedTaxpayers, liabilityMode);
    if (rec.removedCount > 0) { setItems(rec.validItems); setFormBannerError(isBn ? 'অসঙ্গত করদাতার খাত বাদ দেওয়া হয়েছে।' : 'Orphan taxpayer allocations were removed.'); return; }
    if (rec.validItems.length === 0) { setFormBannerError(t('noItemsError')); return; }
    if (rec.validItems.some((it) => it.requiresAyConfirmation)) { setFormBannerError(isBn ? `বর্তমান কর বর্ষ (${CURRENT_ASSESSMENT_YEAR}) ব্যতীত ক্লোন করা খাতসমূহ চালিয়ে যেতে "কর বর্ষ নিশ্চিত করুন" বাটনে ক্লিক করুন।` : `Please explicitly confirm cloned non-current Assessment Year line(s) (configured current AY is ${CURRENT_ASSESSMENT_YEAR}) before continuing.`); return; }
    setBeneficiaryError(''); setFormBannerError(''); setSubmitError(''); setStep('preview');
  };

  const handleProceedToChannel = () => { setAcknowledged(false); setChannelError(''); setAckError(''); setSubmitError(''); setStep('channel'); };

  const handleConfirmPayment = () => {
    if (!isRestrictedOperationAllowed('payment_submit') || submitLockRef.current) return;
    const rec = reconcileItemsWithTaxpayers(items, selectedTaxpayers, liabilityMode);
    if (rec.removedCount > 0 || rec.validItems.length === 0 || rec.validItems.some((it) => it.requiresAyConfirmation)) { setItems(rec.validItems); setStep('form'); setFormBannerError(isBn ? 'জমা দেওয়ার আগে সকল কর খাত ও কর বর্ষ নিশ্চিত করুন।' : 'Confirm all allocations and Assessment Years before submitting.'); return; }
    if (!isChannelMethodCompatible(channelMode, paymentChannel)) { setChannelError(isBn ? 'অনুগ্রহ করে Pay Now বা OTC চ্যানেল এবং প্রযোজ্য পেমেন্ট মাধ্যম নির্বাচন করুন।' : 'Select both a payment channel (Pay Now or OTC) and a compatible payment method.'); return; }
    if (!acknowledged) { setAckError(isBn ? 'নিশ্চিত করার আগে ঘোষণাটি অনুমোদন করুন।' : 'Please check the explicit acknowledgement box before confirming.'); return; }
    const cleanItems = stripDraftItemFlags(rec.validItems);
    const nextTotal = calculateItemsTotal(cleanItems);
    setChannelError(''); setAckError(''); setSubmitError(''); setIsSubmitting(true);
    executePaymentAttempt({
      lockRef: submitLockRef, fallbackError: isBn ? 'পেমেন্ট জমা ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Payment submission failed. Please try again.',
      run: () => addTransaction({
        taxpayerTin: payerAndRecipients.payerTin, taxpayerName: payerAndRecipients.payerName, ownerScope: activeScope,
        originMode: isAuthenticated ? 'signed_in' : 'walk_in', beneficiaryTin: payerAndRecipients.beneficiaryTin, beneficiaryName: payerAndRecipients.beneficiaryName,
        category: selectedCategory, items: cleanItems, totalAmount: nextTotal, paymentChannelMode: channelMode as PaymentChannelMode, paymentChannel: paymentChannel as ActivePaymentChannel,
        status: resolveSubmittedTxStatus(nextTotal, channelMode as PaymentChannelMode, paymentChannel as ActivePaymentChannel),
      }),
      onSuccess: (tx) => { clearGuestAllTaxRecovery(); setIsSubmitting(false); setCompletedTx(tx); setShowReceipt(isAuthenticated && tx.status === 'Completed'); setStep('success'); },
      onError: (msg) => { setIsSubmitting(false); setSubmitError(msg); },
    });
  };
  const handleSaveDraft = () => {
    if (!isRestrictedOperationAllowed('draft_write') || !isAuthenticated) return;
    const cleanItems = stripDraftItemFlags(items);
    saveDraft({ title: `${selectedCategory.replace(/_/g, ' ')} - AY ${cleanItems[0]?.assessmentYear ?? assessmentYear}`, category: selectedCategory, beneficiaryTin: payerAndRecipients.beneficiaryTin, remarks: remarks || undefined, items: cleanItems });
    navigate('/drafts');
  };
  const stepNumber = step === 'chooser' || step === 'taxpayer' ? 1 : step === 'form' ? 2 : step === 'preview' ? 3 : step === 'channel' ? 4 : 5;
  return {
    user, isAuthenticated, beneficiaries, addBeneficiary, frequentCategories, step, stepNumber, setStep, selectedCategory, handleSelectCategory,
    liabilityMode, setLiabilityMode, selectedTaxpayers, setSelectedTaxpayers, selectedTaxpayerTin, setSelectedTaxpayerTin, assessmentYear, setAssessmentYear,
    ayConfirmed, setAyConfirmed: (c: boolean) => { setAyConfirmed(c); if (c) setAyError(''); }, ayError, selectedHeadId, setSelectedHeadId,
    amountInput, setAmountInput, amountError, setAmountError, beneficiaryError, setBeneficiaryError, formBannerError, submitError, remarks, setRemarks,
    isForBeneficiary, setIsForBeneficiary, beneficiaryTin, setBeneficiaryTin, channelMode, setChannelMode, paymentChannel, setPaymentChannel, channelError,
    acknowledged, setAcknowledged: (c: boolean) => { setAcknowledged(c); if (c) setAckError(''); }, ackError, isSubmitting, items, editingIndex, totalAmount, hasValidatedTotal,
    payerAndRecipients, completedTx, showReceipt, setShowReceipt, handleAddItem: handleAddOrUpdateItem, handleEditItem, handleConfirmItemAy,
    handleCancelEdit, handleRemoveItem, handleProceedToPreview, handleProceedToChannel, handleConfirmPayment, handleSaveDraft,
    goDashboard: () => { if (!isAuthenticated) clearGuestAllTaxRecovery(); navigate(isAuthenticated ? '/dashboard' : '/'); },
    resetWalkIn: () => { clearGuestAllTaxRecovery(); rotateWalkInSessionId(); submitLockRef.current = false; setIsSubmitting(false); setCompletedTx(null); setShowReceipt(false); setChannelModeState(''); setPaymentChannelState(''); setChannelError(''); setAcknowledged(false); setAckError(''); setSubmitError(''); setItems([]); setAssessmentYear(CURRENT_ASSESSMENT_YEAR); setAmountInput(''); setRemarks(''); setEditingIndex(null); setStep('chooser'); },
  };
}
