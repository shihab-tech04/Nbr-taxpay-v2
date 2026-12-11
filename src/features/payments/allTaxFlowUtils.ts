import type { ActivePaymentChannel, PaymentChannelMode } from '../../components/payments/paymentChannels';
import { readGuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import type { Beneficiary, PaymentDraft, PaymentTransaction, TaxHeadCategory } from '../../types/tax';
import { consumeAllTaxRoundtripSnapshot, readAllTaxRoundtripSnapshot, reconcileRoundtripWithBeneficiaries, type AllTaxRoundtripStep } from '../../shared/allTaxBeneficiaryRoundtrip';
import { deriveAutomaticPaymentScope } from './allTaxLogic';
import { draftItemsToHeadRows, type AllTaxHeadRow, type SelectedTaxpayerEntry } from './allTaxRowLogic';
import { reconcileItemsWithTaxpayers, validateResumedOrReusedSeed } from './allTaxSeedLogic';
import { findCommittedAllTaxTransaction, readAllTaxSubmissionRecord, resolveInitialAllTaxPendingCommit, type AllTaxStaleSubmissionCleanupIntent } from './allTaxSubmissionStorage';

export interface AllTaxRouteState {
  draftId?: string; reuseTxRef?: string; beneficiaryId?: string;
  resumeFromBeneficiaries?: boolean; walkInConfirmed?: boolean;
  resumeDraft?: unknown; reuseTx?: unknown; selectedBeneficiary?: unknown;
}

export type AllTaxStep = AllTaxRoundtripStep;

export function buildTaxpayersFromSeed(
  isAuthenticated: boolean,
  userTin: string,
  _userName: string,
  seed?: {
    resolvedBeneficiary?: Beneficiary | null;
    resolvedDraft?: PaymentDraft | null;
    resolvedTx?: PaymentTransaction | null;
    beneficiaries?: readonly Beneficiary[];
  }
): SelectedTaxpayerEntry[] {
  if (seed?.resolvedBeneficiary) {
    const rb = seed.resolvedBeneficiary;
    const tag = rb.relationship === 'Others' && rb.relationshipNote?.trim() ? rb.relationshipNote.trim() : rb.relationship;
    return [{ tin: rb.tin, name: rb.name.trim() || tag, source: 'beneficiary', beneficiaryId: rb.id }];
  }
  const benByTin = new Map((seed?.beneficiaries ?? []).map((b) => [b.tin, b]));
  const fromItems = (seed?.resolvedDraft?.items ?? seed?.resolvedTx?.items ?? [])
    .filter((i) => i.taxpayerTin)
    .map((i) => {
      const ben = benByTin.get(i.taxpayerTin!);
      return {
        tin: i.taxpayerTin!,
        name: i.taxpayerName ?? i.taxpayerTin!,
        source: (isAuthenticated && i.taxpayerTin === userTin ? 'self' : ben ? 'beneficiary' : 'one_time') as SelectedTaxpayerEntry['source'],
        ...(ben ? { beneficiaryId: ben.id } : {}),
      };
    });
  if (fromItems.length > 0) {
    const unique = new Map<string, SelectedTaxpayerEntry>();
    fromItems.forEach((tp) => unique.set(tp.tin, tp));
    return [...unique.values()];
  }
  return [];
}

export function resolveInitialAllTaxState(params: {
  routeState: AllTaxRouteState | null;
  draftIdParam?: string | null;
  reuseRefParam?: string | null;
  beneficiaryIdParam?: string | null;
  drafts: readonly PaymentDraft[];
  transactions: readonly PaymentTransaction[];
  beneficiaries: readonly Beneficiary[];
  activeScope: string;
  isAuthenticated: boolean;
  userTin: string;
  userName: string;
  isBn: boolean;
  consumeRoundtrip?: boolean;
}) {
  const {
    routeState, draftIdParam, reuseRefParam, beneficiaryIdParam, drafts, transactions, beneficiaries, activeScope, isAuthenticated, userTin, userName, isBn, consumeRoundtrip = true,
  } = params;
  const hasInlinePayload = Boolean(routeState?.resumeDraft !== undefined || routeState?.reuseTx !== undefined || routeState?.selectedBeneficiary !== undefined);
  const draftId = routeState?.draftId || draftIdParam || '';
  const reuseTxRef = routeState?.reuseTxRef || reuseRefParam || '';
  const beneficiaryId = routeState?.beneficiaryId || beneficiaryIdParam || '';

  const roundtrip = !hasInlinePayload && !draftId && !reuseTxRef && !beneficiaryId && isAuthenticated && routeState?.resumeFromBeneficiaries
    ? (consumeRoundtrip ? consumeAllTaxRoundtripSnapshot(activeScope) : readAllTaxRoundtripSnapshot(activeScope))
    : null;
  if (roundtrip) {
    const reconciled = reconcileRoundtripWithBeneficiaries(roundtrip, beneficiaries);
    const hasTp = reconciled.selectedTaxpayers.length > 0;
    const restoredStep: AllTaxStep = !hasTp && (roundtrip.step === 'heads' || roundtrip.step === 'preview' || roundtrip.step === 'channel') ? 'taxpayer' : roundtrip.step === 'entry' ? 'taxpayer' : roundtrip.step;
    const liveDraft = roundtrip.activeDraftId
      ? drafts.find((d) => d.id === roundtrip.activeDraftId && d.category !== 'travel_tax' && d.category !== 'gift_tax') ?? null
      : null;
    const bannerParts: string[] = [];
    if (reconciled.removedTaxpayerCount > 0) bannerParts.push(isBn ? 'মুছে ফেলা বেনিফিশিয়ারি এবং সংশ্লিষ্ট খাতসমূহ তালিকা থেকে সমন্বয় করা হয়েছে।' : 'Deleted beneficiary selection and allocations were reconciled.');
    if (roundtrip.activeDraftId && !liveDraft) bannerParts.push(isBn ? 'পূর্বের সংরক্ষিত খসড়াটি আর নেই; সংরক্ষণ করলে নতুন খসড়া তৈরি হবে।' : 'The previously active draft was removed; saving will create a new draft.');
    return {
      activeDraftId: liveDraft?.id, cleanupDraftId: undefined as string | undefined,
      activeDraftRevision: liveDraft ? (roundtrip.activeDraftRevision ?? liveDraft.revision ?? 1) : undefined,
      initialTaxpayers: reconciled.selectedTaxpayers, initialSelectedTaxpayerTin: reconciled.selectedTaxpayerTin,
      initialRows: reconciled.headRows,
      initialExpandedGroups: roundtrip.expandedGroups.length > 0 ? roundtrip.expandedGroups : (['tax_with_return'] as TaxHeadCategory[]),
      initialSearchQuery: roundtrip.searchQuery,
      initialPayerName: roundtrip.payerName, initialPayerPhone: roundtrip.payerPhone, initialPayerEmail: roundtrip.payerEmail,
      initialNbrNoticeRef: roundtrip.nbrNoticeRef, initialGuestPayerTin: roundtrip.guestPayerTin, initialConfirmedGuestPayer: roundtrip.confirmedGuestPayer,
      initialRemarks: roundtrip.remarks ?? '',
      initialChannelMode: roundtrip.channelMode as PaymentChannelMode | '',
      initialPaymentChannel: roundtrip.paymentChannel as ActivePaymentChannel | '',
      initialBanner: bannerParts.join(' '), initialStep: restoredStep,
      initialCompletedTx: null as PaymentTransaction | null, initialSubmissionKey: undefined as string | undefined,
      initialPendingCleanup: false, initialAcknowledged: false, initialSubmitError: '',
      fromRoundtripSnapshot: true, hasValidSeed: false, hasSeedError: false, hasRecovery: false, isPayAgain: false,
      staleSubmissionCleanups: [] as AllTaxStaleSubmissionCleanupIntent[],
    };
  }

  const staleSubmissionCleanups: AllTaxStaleSubmissionCleanupIntent[] = [];
  const pendingSub = !hasInlinePayload && !draftId && !reuseTxRef && !beneficiaryId && isAuthenticated ? readAllTaxSubmissionRecord(activeScope, { readOnly: true }) : null;
  let autoRecoverDraftId = '';
  if (pendingSub?.status === 'cleanup_pending' && pendingSub.activeDraftId) {
    const hasCommitted = Boolean(
      drafts.some((d) => d.id === pendingSub.activeDraftId && d.category !== 'travel_tax' && d.category !== 'gift_tax') &&
      findCommittedAllTaxTransaction({ activeScope, idempotencyKey: pendingSub.idempotencyKey, activeDraftId: pendingSub.activeDraftId, expectedTxRef: pendingSub.txRef, drafts, transactions })
    );
    if (hasCommitted) autoRecoverDraftId = pendingSub.activeDraftId;
    else staleSubmissionCleanups.push({ activeScope, activeDraftId: pendingSub.activeDraftId, idempotencyKey: pendingSub.idempotencyKey, updatedAt: pendingSub.updatedAt });
  }
  const targetDraftId = draftId || autoRecoverDraftId;
  const resolvedDraft = !hasInlinePayload && targetDraftId && isAuthenticated ? drafts.find((d) => d.id === targetDraftId && d.category !== 'travel_tax' && d.category !== 'gift_tax') ?? null : null;
  const resolvedTx = !hasInlinePayload && reuseTxRef ? transactions.find((tx) => (tx.transactionRef === reuseTxRef || tx.id === reuseTxRef) && (!tx.ownerScope || tx.ownerScope === activeScope)) ?? null : null;
  const resolvedBeneficiary = !hasInlinePayload && beneficiaryId && isAuthenticated ? beneficiaries.find((b) => b.id === beneficiaryId) ?? null : null;
  const rejectedMissingOrForeign = hasInlinePayload || (Boolean(draftId) && !resolvedDraft) || (Boolean(reuseTxRef) && !resolvedTx) || (Boolean(beneficiaryId) && !resolvedBeneficiary);

  const guestRecovered = !isAuthenticated && activeScope === 'walkin' && !rejectedMissingOrForeign && !draftId && !reuseTxRef && !beneficiaryId ? readGuestAllTaxRecovery(activeScope) : null;
  if (guestRecovered) {
    const recRows = reconcileItemsWithTaxpayers(guestRecovered.rows as AllTaxHeadRow[], guestRecovered.selectedTaxpayers);
    const hasTaxpayers = guestRecovered.selectedTaxpayers.length > 0;
    const pendingCommit = resolveInitialAllTaxPendingCommit({ activeScope, isAuthenticated, resolvedDraft: null, guestRecovered, drafts, transactions, isBn });
    const safeStep: AllTaxStep = pendingCommit.pendingCleanup ? 'channel' : (!hasTaxpayers && guestRecovered.step !== 'taxpayer' ? 'taxpayer' : guestRecovered.step);
    return {
      activeDraftId: undefined as string | undefined, cleanupDraftId: undefined as string | undefined, activeDraftRevision: undefined as number | undefined,
      initialTaxpayers: guestRecovered.selectedTaxpayers,
      initialSelectedTaxpayerTin: guestRecovered.selectedTaxpayerTin || guestRecovered.selectedTaxpayers[0]?.tin || '',
      initialRows: recRows.validItems,
      initialExpandedGroups: Array.from(new Set(recRows.validItems.map((r) => r.category))),
      initialSearchQuery: guestRecovered.searchQuery ?? '',
      initialPayerName: guestRecovered.payerName ?? '', initialPayerPhone: guestRecovered.payerPhone ?? '',
      initialPayerEmail: guestRecovered.payerEmail ?? '', initialNbrNoticeRef: guestRecovered.nbrNoticeRef ?? '',
      initialGuestPayerTin: guestRecovered.guestPayerTin ?? '', initialConfirmedGuestPayer: guestRecovered.confirmedGuestPayer ?? null,
      initialRemarks: guestRecovered.remarks ?? '',
      initialChannelMode: (pendingCommit.channelMode ?? guestRecovered.channelMode ?? '') as PaymentChannelMode | '',
      initialPaymentChannel: (pendingCommit.paymentChannel ?? guestRecovered.paymentChannel ?? '') as ActivePaymentChannel | '',
      initialBanner: '', initialStep: safeStep,
      initialCompletedTx: pendingCommit.completedTx, initialSubmissionKey: pendingCommit.submissionKey,
      initialPendingCleanup: pendingCommit.pendingCleanup, initialAcknowledged: pendingCommit.pendingCleanup, initialSubmitError: pendingCommit.submitError,
      fromRoundtripSnapshot: false, hasValidSeed: false, hasSeedError: false, hasRecovery: true, isPayAgain: false,
      staleSubmissionCleanups: pendingCommit.staleCleanup ? [...staleSubmissionCleanups, pendingCommit.staleCleanup] : staleSubmissionCleanups,
    };
  }

  const pendingCommit = !rejectedMissingOrForeign
    ? resolveInitialAllTaxPendingCommit({
        activeScope, isAuthenticated, resolvedDraft, explicitDraftRequest: Boolean(draftId),
        hasExplicitNewSeed: Boolean(reuseTxRef || beneficiaryId || hasInlinePayload),
        guestRecovered: null, drafts, transactions, isBn,
      })
    : { completedTx: null, submissionKey: undefined, cleanupDraftId: undefined, pendingCleanup: false, channelMode: undefined, paymentChannel: undefined, submitError: '', staleCleanup: null };
  if (pendingCommit.staleCleanup) staleSubmissionCleanups.push(pendingCommit.staleCleanup);
  const seedValidation = validateResumedOrReusedSeed({ draft: resolvedDraft ?? undefined, reuseTx: resolvedTx ?? undefined, activeScope, isAuthenticated, userTin });
  const initialTaxpayers = buildTaxpayersFromSeed(isAuthenticated, userTin, userName, { resolvedBeneficiary, resolvedDraft, resolvedTx, beneficiaries });
  const initialReconciled = reconcileItemsWithTaxpayers(seedValidation.items, initialTaxpayers, deriveAutomaticPaymentScope({ isAuthenticated, userTin, selectedTaxpayers: initialTaxpayers }));

  let initialBanner = '';
  if (rejectedMissingOrForeign || seedValidation.warning === 'owner_mismatch') {
    initialBanner = isBn ? 'অনুরোধকৃত রেকর্ডটি বর্তমান অ্যাকাউন্টে উপলব্ধ বা অনুমোদিত নয়।' : 'Requested draft or transaction is unavailable or does not belong to the active account.';
  } else if (seedValidation.warning === 'non_completed') {
    initialBanner = isBn ? 'শুধুমাত্র সম্পন্ন হওয়া পেমেন্টগুলোই পুনরায় পরিশোধের জন্য ক্লোন করা যাবে।' : 'Only Completed transactions can be cloned with Pay Again.';
  } else if (seedValidation.warning === 'pruned_invalid' || initialReconciled.removedCount > 0) {
    initialBanner = isBn ? 'অকার্যকর বা অসঙ্গত খাতসমূহ সমন্বয় করে বাদ দেওয়া হয়েছে।' : 'Incompatible or invalid line items were pruned under current rules.';
  }

  const hasValidSeed = Boolean(resolvedBeneficiary || ((resolvedDraft || resolvedTx) && initialReconciled.validItems.length > 0));
  const isPayAgain = Boolean(!resolvedDraft && resolvedTx);
  const initialRows = draftItemsToHeadRows(initialReconciled.validItems, initialTaxpayers, { preserveAmounts: isPayAgain || pendingCommit.pendingCleanup });
  const seedRemarks = resolvedDraft?.remarks ?? resolvedTx?.remarks ?? resolvedDraft?.items.find((i) => Boolean(i.remarks))?.remarks ?? resolvedTx?.items.find((i) => Boolean(i.remarks))?.remarks ?? '';
  return {
    activeDraftId: resolvedDraft?.id, cleanupDraftId: pendingCommit.cleanupDraftId,
    activeDraftRevision: resolvedDraft ? (resolvedDraft.revision ?? 1) : undefined,
    initialTaxpayers, initialSelectedTaxpayerTin: initialTaxpayers[0]?.tin ?? '', initialRows,
    initialExpandedGroups: Array.from(new Set(initialRows.map((r) => r.category))), initialSearchQuery: '',
    initialPayerName: '', initialPayerPhone: '', initialPayerEmail: resolvedDraft?.receiptEmail ?? '', initialNbrNoticeRef: '', initialGuestPayerTin: '',
    initialConfirmedGuestPayer: null as { tin: string; name: string; classification?: string } | null,
    initialRemarks: seedRemarks,
    initialChannelMode: (pendingCommit.channelMode ?? '') as PaymentChannelMode | '',
    initialPaymentChannel: (pendingCommit.paymentChannel ?? '') as ActivePaymentChannel | '',
    initialBanner, initialStep: (pendingCommit.pendingCleanup ? 'channel' : hasValidSeed ? 'heads' : isAuthenticated ? 'entry' : 'taxpayer') as AllTaxStep,
    initialCompletedTx: pendingCommit.completedTx, initialSubmissionKey: pendingCommit.submissionKey,
    initialPendingCleanup: pendingCommit.pendingCleanup, initialAcknowledged: pendingCommit.pendingCleanup, initialSubmitError: pendingCommit.submitError,
    fromRoundtripSnapshot: false, hasValidSeed, hasSeedError: Boolean(initialBanner), hasRecovery: pendingCommit.pendingCleanup, isPayAgain, staleSubmissionCleanups,
  };
}
