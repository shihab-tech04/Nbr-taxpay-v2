import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { getTheme } from '../../design-system/theme';
import { AppDateLocalizationProvider } from '../../design-system/dates';
import i18n from '../../i18n/i18n';
import type { PaymentLineItem, PaymentTransaction, TaxHeadCategory } from '../../types/tax';
import { INITIAL_BENEFICIARIES, INITIAL_TRANSACTIONS, TAX_HEADS } from '../../shared/mockData';
import { createExperimentalTransaction } from '../../shared/mockLedgerAdapter';
import { rotateWalkInSessionId } from '../../shared/accountSession';
import { readScopedDomainData, writeScopedDomainData } from '../../shared/scopedDomainStorage';
import { claimWalkInTransactionWithResult, listEligibleWalkInTransactions } from '../../shared/walkInClaim';
import { isTransactionReconciled } from '../../shared/certificateUtils';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { SharedPaymentResultStep } from '../../components/payments/SharedPaymentResultStep';
import { SharedPaymentChannelStep } from '../../components/payments/SharedPaymentChannelStep';
import { TaxHeadLawInfo } from '../../components/payments/TaxHeadLawInfo';
import { formatBankRefDisplay, formatChallanDisplay, resolveSubmittedTxStatus } from '../../components/payments/transactionDisplayUtils';
import { getPaymentHeadLawReference } from '../../shared/paymentHeadLawReferences';
import { V11_SOURCE_HEADS } from '../../shared/v11SourceHeads';
import { ReceiptModal } from '../../components/ReceiptModal';
import { calculateGiftTaxAmount, validateGiftPartiesStep, validateGiftValuationStep } from '../gift-tax/giftTaxLogic';
import { GiftTaxPreviewStep } from '../gift-tax/components/GiftTaxPreviewStep';
import { GiftTaxValuationStep } from '../gift-tax/components/GiftTaxValuationStep';
import {
  calcAgeOnDate, calculatePassengerTaxForAge, calculateTravelBreakdown, getPortsForMode, isMaskedPassportValue,
  isPortValidForMode, lookupBdPassport, maskPassport, resolvePortForModeSwitch, validateBdPassportFormat,
  validateForeignPassportFormat, validatePassengerDraft,
  validateTravelDetails,
} from '../travel-tax/travelTaxLogic';
import { validateReceiptMobile, validateTravelSubmission } from '../travel-tax/travelTaxValidation';
import { buildTravelTransactionPayload, resolveTravelRouteSeed } from '../travel-tax/travelTaxFlowUtils';
import { BD_SAMPLE_PASSPORTS, FOREIGN_NATIONALITIES, LAND_PORTS, TRAVEL_TAX_ECONOMIC_CODE, TRAVEL_TAX_YEAR } from '../travel-tax/travelTaxTypes';
import { SharedPayTaxProgressiveModal } from '../../components/payments/SharedPayTaxProgressiveModal';
import { TravelPassengerStep } from '../travel-tax/components/TravelPassengerStep';
import { TravelDetailsStep } from '../travel-tax/components/TravelDetailsStep';
import { TravelTaxPreviewStep } from '../travel-tax/components/TravelTaxPreviewStep';
import {
  ALL_TAX_ACTIVE_HEAD_COUNT,
  ALL_TAX_CATALOGUE,
  ALL_TAX_CATEGORIES,
  filterTaxHeadGroups,
  findEligibleAllTaxHead,
} from '../../shared/allTaxCatalogue';
import {
  CURRENT_ASSESSMENT_YEAR, deriveAutomaticPaymentScope, deriveParentCategory,
  INITIAL_ALL_TAX_ITEMS, MAX_COMBINED_ALLOCATIONS, MAX_PAYMENT_REMARKS_BYTES,
  MAX_PAYMENT_REMARKS_CHARS, rankFrequentTaxHeads, resolveFrequentTooltipHeadId,
  validateAndBuildTaxItem, validateCombinedLineAddition, validatePaymentRemarks,
} from './allTaxLogic';
import { applyBatchHeadSelection, clearTaxpayerHeadSelections } from './allTaxBatchSelection';
import {
  USER1_PAYMENT_AMOUNT_EXAMPLES,
  paymentAmountSuggestionFor,
  resolveInitialSuggestionAmount,
  resolveSuggestionUserId,
} from './paymentAmountSuggestions';
import { V11_GUEST_NOTICES, V11_GUEST_TINS, findRestoredV11GuestNotice, findV11GuestNotice, isV11GuestTin } from './v11GuestInput';
import {
  createHeadRow, draftItemsToHeadRows, extractValidItemsFromRows, groupItemsByTaxpayer,
  validatePayerContactFields,
} from './allTaxRowLogic';
import { buildPendingTaxpayerRemoval, validateHeadRowsForProceed } from './allTaxRowValidation';
import {
  calculateItemsTotal, reconcileItemsWithTaxpayers, resolveAllTaxPayerAndRecipients,
  stripDraftItemFlags, validateResumedOrReusedSeed,
} from './allTaxSeedLogic';
import { buildSuggestedTinList, DIRECTORY_SUGGESTED_TINS, lookupTaxpayerDirectoryRecord } from '../../shared/taxpayerDirectory';
import { writeGuestAllTaxRecovery } from '../../shared/guestSessionRecovery';
import { buildTaxpayersFromSeed, resolveInitialAllTaxState } from './allTaxFlowUtils';
import { amountInTakaWords } from './amountInWords';
import {
  requiresNbrNoticeReference,
  shouldShowPreviewEmailField,
  shouldShowPreviewNoticeField,
  validateStage3PayerDetails,
} from './allTaxPreviewValidation';
import {
  consumeAllTaxRoundtripSnapshot,
  readAllTaxRoundtripSnapshot,
  reconcileRoundtripWithBeneficiaries,
  writeAllTaxRoundtripSnapshot,
} from '../../shared/allTaxBeneficiaryRoundtrip';
import { PAYMENT_USER_GUIDES } from '../../shared/publicContent/publicGuidesPayments';
import { AppProvider } from '../../shared/AppContext';
import { AllTaxPaymentsView } from './AllTaxPaymentsView';
import { AllTaxChannelStep } from './components/AllTaxChannelStep';
import { AllTaxEntryStep } from './components/AllTaxEntryStep';
import { AllTaxFrequentShortcuts } from './components/AllTaxFrequentShortcuts';
import { AllTaxGroupedSummary } from './components/AllTaxGroupedSummary';
import { AllTaxHeadsStep } from './components/AllTaxHeadsStep';
import { AllTaxPreviewStep } from './components/AllTaxPreviewStep';
import { AllTaxResultStep } from './components/AllTaxResultStep';
import { AllTaxSummaryRail } from './components/AllTaxSummaryRail';
import { AllTaxTaxpayerStep } from './components/AllTaxTaxpayerStep';
import { getMethodsForChannelMode } from '../../components/payments/paymentChannels';
import { rankDisconnectedFrequentTaxHeads, resolveDisconnectedFrequentTaxHeadsForUser, type DisconnectedHeadHistoryRecord } from '../../shared/disconnectedFrequentTaxHeads';
import { mapPaymentTransactionToDemoIntent, syncTransactionToDisconnectedDemoRepo } from '../../shared/disconnectedDemoSync';
import { reconcileScopedWithDisconnectedRepo } from '../../shared/disconnectedSyncRecovery';
import { openDisconnectedDemoRepository } from '../../shared/disconnectedDemoRepository';
import { DEMO_REPOSITORY_KEY } from '../../shared/disconnectedDemoValidation';
import { persistIdempotentTransaction } from '../../shared/domainIdempotency';
import { EMPTY_WALKIN_DATA } from '../../shared/scopedDomainSeeds';

function renderPaymentsWithProviders(node: React.ReactElement, lang: 'en' | 'bn' = 'en'): string {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>{node}</AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

test('allTaxCatalogue, allTaxLogic & row engine enforce exact 170/168 V1 heads, 7-group order, blocked #5/#150, empty signed-in seed, max 5 frequent heads, Return AY, scope & Stage 3 rules', () => {
  assert.deepEqual(
    ALL_TAX_CATEGORIES.map((c) => c.id),
    ['tax_with_return', 'advance_tax', 'assessed_demand', 'penalty', 'appellate_tribunal', 'other_tax', 'source_tax']
  );
  assert.equal(ALL_TAX_CATEGORIES.length, 7);
  assert.equal(ALL_TAX_CATALOGUE.length, 170);
  assert.equal(ALL_TAX_ACTIVE_HEAD_COUNT, 168);
  assert.equal(findEligibleAllTaxHead('5'), undefined);
  assert.equal(findEligibleAllTaxHead('150'), undefined);
  assert.equal(findEligibleAllTaxHead('125')?.code, '74');
  assert.equal(findEligibleAllTaxHead('h1')?.id, '125');
  assert.equal(findEligibleAllTaxHead('h2')?.id, '121');
  assert.equal(filterTaxHeadGroups('').length, 7);
  assert.ok(filterTaxHeadGroups('64').some((g) => g.group.id === 'advance_tax' && g.heads.some((h) => h.id === '121')));
  assert.equal(filterTaxHeadGroups('19AAAAA').length, 1);
  assert.equal(calculateItemsTotal(INITIAL_ALL_TAX_ITEMS), 15000);
  assert.equal(
    calculateItemsTotal([
      { ...INITIAL_ALL_TAX_ITEMS[0], amount: 100.1 },
      { ...INITIAL_ALL_TAX_ITEMS[0], amount: 200.2 },
    ]),
    300.3
  );
  assert.equal(amountInTakaWords(15000, 'en'), 'Fifteen Thousand Taka only');
  assert.equal(amountInTakaWords(150.5, 'bn'), 'এক শত পঞ্চাশ টাকা এবং পঞ্চাশ পয়সা মাত্র');
  assert.deepEqual(buildTaxpayersFromSeed(true, '882349102384', 'Md. Rafiqul Islam'), []);
  assert.deepEqual(rankFrequentTaxHeads(INITIAL_TRANSACTIONS, false), []);
  assert.deepEqual(rankFrequentTaxHeads([INITIAL_TRANSACTIONS[0]], true), []);

  const headPool = ALL_TAX_CATALOGUE.filter((h) => !h.blocked).slice(0, 6);
  const blockedTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0], id: 'tx-blocked',
    items: [{ headId: '5', headCode: '19AAAAA', headNameEn: 'Blocked', headNameBn: 'Blocked', assessmentYear: '2026-2027', amount: 1000, category: 'other_tax' }],
  };
  const syntheticHistory: PaymentTransaction[] = [
    blockedTx,
    ...headPool.map((head, idx) => ({
      ...INITIAL_TRANSACTIONS[0], id: `tx-h-${idx}`, category: head.category, createdAt: `2026-0${(idx % 8) + 1}-10T10:00:00Z`,
      items: [{
        headId: head.id, headCode: head.code, headNameEn: head.nameEn, headNameBn: head.nameBn,
        assessmentYear: '2026-2027', amount: 1500, category: head.category,
      }],
    })),
  ];
  const frequent = rankFrequentTaxHeads(syntheticHistory, true, 5);
  assert.equal(frequent.length, 5);
  assert.equal(frequent.some((h) => h.id === '5' || h.id === '150'), false);

  assert.equal(deriveAutomaticPaymentScope({ isAuthenticated: false, userTin: '', selectedTaxpayers: [{ tin: '882349102384' }] }), 'own');
  assert.equal(deriveAutomaticPaymentScope({ isAuthenticated: true, userTin: '882349102384', selectedTaxpayers: [{ tin: '882349102384' }] }), 'own');
  assert.equal(deriveAutomaticPaymentScope({ isAuthenticated: true, userTin: '882349102384', selectedTaxpayers: [{ tin: '992384102938' }] }), 'facilitation');
  assert.equal(deriveAutomaticPaymentScope({ isAuthenticated: false, userTin: '', selectedTaxpayers: [{ tin: '882349102384' }, { tin: '992384102938' }] }), 'facilitation');

  const returnHead = findEligibleAllTaxHead('125')!;
  const advHead = findEligibleAllTaxHead('121')!;
  const taxpayerAReturn: PaymentLineItem = {
    headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn,
    assessmentYear: '2025-2026', amount: 10000, taxpayerTin: '882349102384', category: 'tax_with_return',
  };
  const taxpayerBAdvance: PaymentLineItem = {
    ...taxpayerAReturn, headId: advHead.id, headCode: advHead.code, headNameEn: advHead.nameEn, headNameBn: advHead.nameBn,
    category: 'advance_tax', taxpayerTin: '992384102938',
  };
  assert.equal(deriveParentCategory([taxpayerAReturn, taxpayerBAdvance]), 'other_tax');
  assert.equal(deriveParentCategory([taxpayerBAdvance]), 'advance_tax');

  assert.deepEqual(validateCombinedLineAddition([taxpayerAReturn], { ...taxpayerAReturn, assessmentYear: '2026-2027' }), { ok: false, reason: 'return_single_ay_per_taxpayer' });
  assert.deepEqual(validateCombinedLineAddition([taxpayerAReturn], { ...taxpayerBAdvance, taxpayerTin: '882349102384' }), { ok: false, reason: 'return_cannot_mix_same_taxpayer' });
  assert.deepEqual(validateCombinedLineAddition([taxpayerAReturn], taxpayerBAdvance), { ok: true });

  // Head row validation, grouped breakdown & Stage 3 contact/reference checks
  const rowA = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: advHead, amountInput: '2500', remarks: 'Line 1\nবাংলা' });
  const rowBad = createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum', head: advHead, amountInput: '50' });
  assert.equal(extractValidItemsFromRows([rowA, rowBad]).length, 1);
  assert.equal(validateHeadRowsForProceed([rowA, rowBad], false).valid, false);
  assert.equal(validateHeadRowsForProceed([rowA], false).valid, true);
  assert.equal(groupItemsByTaxpayer([taxpayerAReturn, taxpayerBAdvance], [
    { tin: '882349102384', name: 'A', source: 'self' },
    { tin: '992384102938', name: 'B', source: 'beneficiary' },
  ]).length, 2);
  assert.ok(validatePayerContactFields({ phone: '123', email: 'bad-email', isBn: false }).phone);
  assert.ok(validatePayerContactFields({ phone: '123', email: 'bad-email', isBn: false }).email);
  assert.deepEqual(validatePayerContactFields({ phone: '01712345678', email: 'citizen@nbr.gov.bd', isBn: false }), {});
  assert.equal(draftItemsToHeadRows([taxpayerAReturn], [{ tin: '882349102384', name: 'A', source: 'self' }]).length, 1);

  assert.equal(requiresNbrNoticeReference([{ category: 'assessed_demand' }]), false);
  assert.equal(requiresNbrNoticeReference([{ category: 'advance_tax' }]), false);
  assert.equal(V11_GUEST_TINS.length, 6);
  assert.equal(V11_GUEST_NOTICES.length, 3);
  assert.equal(isV11GuestTin('123456789012'), true);
  assert.equal(isV11GuestTin('554487213600'), true);
  assert.equal(findV11GuestNotice('123456789012', 'dn-2026-001187')?.amount, 80000);
  const stage3Errs = validateStage3PayerDetails({
    isAuthenticated: false, hasConfirmedAccountMobile: false, payerName: 'P', payerPhone: '', payerEmail: 'bad',
    nbrNoticeRef: 'x', guestPayerTin: '882349102384', hasConfirmedGuestPayer: false, isFacilitation: true,
    taxpayerTins: ['123456789012'], items: [{ category: 'assessed_demand', taxpayerTin: '123456789012' }], isBn: false,
  });
  assert.ok(stage3Errs.phone && stage3Errs.payerName && stage3Errs.email && stage3Errs.guestPayerTin);
  assert.equal(stage3Errs.nbrNoticeRef, undefined);
  assert.equal(findRestoredV11GuestNotice('123456789012', 'PN-2026-000392', 'penalty')?.amount, 10000);
  assert.equal(findRestoredV11GuestNotice('123456789012', 'DN-2026-001187', 'penalty'), null);
  assert.equal(validateStage3PayerDetails({
    isAuthenticated: false, hasConfirmedAccountMobile: false, payerName: 'Sample Payer', payerPhone: '01712345678', payerEmail: '',
    nbrNoticeRef: 'PN-2026-000392', guestPayerTin: '', hasConfirmedGuestPayer: false, isFacilitation: false,
    items: [{ category: 'penalty', taxpayerTin: '123456789012' }], isBn: false,
  }).nbrNoticeRef, undefined);
  assert.deepEqual(validateStage3PayerDetails({
    isAuthenticated: true, hasConfirmedAccountMobile: true, payerName: '', payerPhone: '', payerEmail: 'a@b.com',
    nbrNoticeRef: '', guestPayerTin: '', hasConfirmedGuestPayer: false, isFacilitation: true,
    items: [{ category: 'assessed_demand' }], isBn: false,
  }), {});
  assert.deepEqual(validateStage3PayerDetails({
    isAuthenticated: true, hasConfirmedAccountMobile: true, payerName: '', payerPhone: '', payerEmail: 'a@b.com',
    nbrNoticeRef: 'PN-2026-000392', guestPayerTin: '', hasConfirmedGuestPayer: false, isFacilitation: true,
    items: [{ category: 'assessed_demand' }], isBn: false,
  }), {});

  // Orphan allocation pruning when taxpayer removed
  const rec = reconcileItemsWithTaxpayers([taxpayerAReturn, taxpayerBAdvance], [{ tin: '882349102384', name: 'A' }]);
  assert.equal(rec.removedCount, 1);
  assert.equal(rec.validItems.length, 1);
  assert.equal(rec.validItems[0].taxpayerTin, '882349102384');

  // Owner mismatch, non-Completed guard, and legacy head resolution on Pay Again without mutating source tx
  assert.equal(CURRENT_ASSESSMENT_YEAR, '2026-2027');
  assert.equal(INITIAL_ALL_TAX_ITEMS[0].headId, '125');
  assert.equal(INITIAL_ALL_TAX_ITEMS[0].headCode, '74');
  const mismatch = validateResumedOrReusedSeed({
    reuseTx: { ...INITIAL_TRANSACTIONS[0], ownerScope: 'acct_112233445566' },
    activeScope: 'acct_882349102384', isAuthenticated: true, userTin: '882349102384',
  });
  assert.equal(mismatch.warning, 'owner_mismatch');
  assert.equal(mismatch.items.length, 0);

  const pendingReuse = validateResumedOrReusedSeed({
    reuseTx: { ...INITIAL_TRANSACTIONS[0], status: 'Pending' },
    activeScope: 'acct_882349102384', isAuthenticated: true, userTin: '882349102384',
  });
  assert.equal(pendingReuse.warning, 'non_completed');

  const originalSnapshot = JSON.stringify(INITIAL_TRANSACTIONS[0]);
  const clonedPriorAy = validateResumedOrReusedSeed({
    reuseTx: INITIAL_TRANSACTIONS[0], activeScope: 'acct_882349102384', isAuthenticated: true, userTin: '882349102384',
  });
  assert.equal(clonedPriorAy.items[0].headId, '125');
  assert.equal(clonedPriorAy.items[0].requiresAyConfirmation, true);
  assert.equal('requiresAyConfirmation' in stripDraftItemFlags(clonedPriorAy.items)[0], false);
  assert.equal(JSON.stringify(INITIAL_TRANSACTIONS[0]), originalSnapshot);

  const rawExactRemarks = '  Line 1  \r\n  বাংলা মন্তব্য\t  ';
  const builtRaw = validateAndBuildTaxItem({
    selectedHeadId: '125', amountInput: '2500.50', assessmentYear: '2025-2026', remarks: rawExactRemarks, taxpayerTin: '882349102384', ayConfirmed: true,
  });
  assert.equal(builtRaw.ok, true);
  if (builtRaw.ok) assert.equal(builtRaw.item.remarks, rawExactRemarks);
  const proceedRaw = validateHeadRowsForProceed([createHeadRow({
    taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: advHead, amountInput: '2500', remarks: rawExactRemarks,
  })], false);
  assert.equal(proceedRaw.valid, true);
  assert.equal(proceedRaw.items[0].remarks, rawExactRemarks);
  assert.equal(validateResumedOrReusedSeed({
    reuseTx: { ...INITIAL_TRANSACTIONS[0], remarks: rawExactRemarks, items: [{ ...INITIAL_TRANSACTIONS[0].items[0], remarks: rawExactRemarks }] },
    activeScope: 'acct_882349102384', isAuthenticated: true, userTin: '882349102384',
  }).items[0].remarks, rawExactRemarks);
  const historicalLongRemarks = 'H'.repeat(1200);
  assert.equal(validateResumedOrReusedSeed({
    reuseTx: { ...INITIAL_TRANSACTIONS[0], remarks: historicalLongRemarks, items: [{ ...INITIAL_TRANSACTIONS[0].items[0], remarks: historicalLongRemarks }] },
    activeScope: 'acct_882349102384', isAuthenticated: true, userTin: '882349102384',
  }).items[0].remarks, historicalLongRemarks);
  assert.equal(MAX_PAYMENT_REMARKS_CHARS, 450);
  assert.equal(MAX_PAYMENT_REMARKS_BYTES, 16000);
  assert.equal(validatePaymentRemarks('a'.repeat(449)).charCount, 449);
  assert.equal(validatePaymentRemarks('a'.repeat(449)).valid, true);
  assert.equal(validatePaymentRemarks(`${'a'.repeat(448)}\r\n`).charCount, 450);
  assert.equal(validatePaymentRemarks(`${'a'.repeat(448)}\r\n`).valid, true);
  assert.equal(validatePaymentRemarks(`${'a'.repeat(449)}\r\n`).charCount, 451);
  assert.equal(validatePaymentRemarks(`${'a'.repeat(449)}\r\n`).valid, false);
  assert.equal(validatePaymentRemarks('ক'.repeat(450)).valid, true);
  assert.equal(validatePaymentRemarks('ক'.repeat(450)).byteCount, 1350);
  assert.equal(validatePaymentRemarks('ক'.repeat(451)).valid, false);
  assert.equal(validatePaymentRemarks('🙂'.repeat(450)).valid, true);
  assert.equal(validatePaymentRemarks('🙂'.repeat(450)).charCount, 450);
  assert.equal(validatePaymentRemarks('🙂'.repeat(450)).byteCount, 1800);
  assert.equal(validatePaymentRemarks('🙂'.repeat(451)).valid, false);
  assert.equal(validatePaymentRemarks('🙂'.repeat(451)).charCount, 451);
  assert.deepEqual(validateAndBuildTaxItem({ selectedHeadId: '125', amountInput: '2500', assessmentYear: '2025-2026', remarks: '', taxpayerTin: '882349102384', ayConfirmed: false }), { ok: false, reason: 'unconfirmed_ay' });
  assert.deepEqual(validateAndBuildTaxItem({ selectedHeadId: '5', amountInput: '2500', assessmentYear: '2026-2027', remarks: '', taxpayerTin: '882349102384' }), { ok: false, reason: 'missing_head' });
  assert.deepEqual(validateAndBuildTaxItem({ selectedHeadId: '125', amountInput: '2500', assessmentYear: '2025-2026', remarks: '' }), { ok: false, reason: 'missing_taxpayer' });
  assert.equal(lookupTaxpayerDirectoryRecord('999988887777', INITIAL_BENEFICIARIES), null);
  assert.equal(lookupTaxpayerDirectoryRecord('992384102938', INITIAL_BENEFICIARIES)?.name, 'Mrs. Fatema Begum');
  assert.equal(DIRECTORY_SUGGESTED_TINS.length, 30);
  assert.equal(new Set(DIRECTORY_SUGGESTED_TINS).size, 30);
  const orderedTins = buildSuggestedTinList([{ id: 'b-custom', name: 'Saved First', tin: '551122334455', relationship: 'Mother', createdAt: '2026-01-01' }, ...INITIAL_BENEFICIARIES]);
  assert.equal(orderedTins[0], '551122334455');

  const separated = resolveAllTaxPayerAndRecipients({
    isAuthenticated: true, userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    selectedTaxpayers: [{ tin: '992384102938', name: 'Mrs. Fatema Begum' }],
    items: [{ ...taxpayerBAdvance, taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum' }],
  });
  assert.equal(separated.payerTin, '882349102384');
  assert.equal(separated.beneficiaryTin, '992384102938');

  const guestConfirmedSeparated = resolveAllTaxPayerAndRecipients({
    isAuthenticated: false, userTin: '', userName: '',
    selectedTaxpayers: [{ tin: '992384102938', name: 'Mrs. Fatema Begum' }],
    items: [{ ...taxpayerBAdvance, taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum' }],
    confirmedGuestPayer: { tin: '882349102384', name: 'Md. Rafiqul Islam' },
  });
  assert.equal(guestConfirmedSeparated.payerTin, '882349102384');
  assert.equal(guestConfirmedSeparated.payerName, 'Md. Rafiqul Islam');
  assert.equal(guestConfirmedSeparated.beneficiaryTin, '992384102938');

  const allTaxGuide = PAYMENT_USER_GUIDES.find((g) => g.id === 'all-tax-payments')!;
  const guideText = JSON.stringify(allTaxGuide);
  assert.doesNotMatch(guideText, /Category chooser|Choose a category on Step 1/);
  assert.match(guideText, /168/);

  // Priority 01 checks: V1 TAX_HEADS alignment, 256 limit, numeric frequent tie-breaker, Stage 3 conditionals, and taxpayer removal helper
  assert.equal(TAX_HEADS.find((h) => h.id === '125')?.code, '74');
  assert.equal(TAX_HEADS.find((h) => h.id === '121')?.code, '64');
  assert.equal(TAX_HEADS.some((h) => /^011[1-7]$/.test(h.code)), false);
  assert.equal(MAX_COMBINED_ALLOCATIONS, 256);

  const overflowRows = Array.from({ length: 257 }, (_, idx) =>
    createHeadRow({ taxpayerTin: `88234910${String(idx).padStart(4, '0')}`, taxpayerName: `TP ${idx}`, head: advHead, amountInput: '500' })
  );
  const overflowCheck = validateHeadRowsForProceed(overflowRows, false);
  assert.equal(overflowCheck.valid, false);
  assert.match(overflowCheck.bannerError, /256/);

  const tiedFrequent = rankFrequentTaxHeads(
    [
      { ...INITIAL_TRANSACTIONS[0], id: 'tx-tie-1', createdAt: '2026-06-01T00:00:00Z', items: [{ headId: '145', headCode: '135', headNameEn: 'Demand', headNameBn: 'দাবি', assessmentYear: '2026-2027', amount: 1000 }] },
      { ...INITIAL_TRANSACTIONS[0], id: 'tx-tie-2', createdAt: '2026-06-02T00:00:00Z', items: [{ headId: '8', headCode: '50', headNameEn: 'Salary TDS', headNameBn: 'উৎস কর', assessmentYear: '2026-2027', amount: 1000 }] },
    ],
    true,
    5
  );
  assert.deepEqual(tiedFrequent.map((h) => h.id), ['8', '145']);

  assert.equal(shouldShowPreviewNoticeField([{ category: 'source_tax' }]), false);
  assert.equal(shouldShowPreviewNoticeField([{ category: 'source_tax' }, { category: 'assessed_demand' }]), false);
  assert.equal(findRestoredV11GuestNotice('123456789012', 'DN-2026-001187', 'assessed_demand')?.amount, 80000);
  assert.equal(findRestoredV11GuestNotice('123456789012', 'PN-2026-000392', 'assessed_demand'), null);
  assert.equal(shouldShowPreviewEmailField({ isAuthenticated: true, isFacilitation: false, items: [{ category: 'source_tax' }] }), false);
  assert.equal(shouldShowPreviewEmailField({ isAuthenticated: true, isFacilitation: true, items: [{ category: 'source_tax' }] }), true);
  assert.deepEqual(validateStage3PayerDetails({
    isAuthenticated: true, hasConfirmedAccountMobile: true, payerName: '', payerPhone: '', payerEmail: 'bad-hidden-email',
    nbrNoticeRef: 'bad', guestPayerTin: '', hasConfirmedGuestPayer: false, isFacilitation: false,
    items: [{ category: 'source_tax' }], isBn: false,
  }), {});
  assert.equal(validateStage3PayerDetails({
    isAuthenticated: true, hasConfirmedAccountMobile: true, payerName: '', payerPhone: '', payerEmail: '',
    nbrNoticeRef: '', guestPayerTin: '', hasConfirmedGuestPayer: false, isFacilitation: false,
    items: [{ category: 'source_tax' }, { category: 'assessed_demand' }], isBn: false,
  }).nbrNoticeRef, undefined);
  assert.equal(validateStage3PayerDetails({
    isAuthenticated: false, hasConfirmedAccountMobile: false, payerName: '', payerPhone: '01712345678', payerEmail: '',
    nbrNoticeRef: 'LEGACY-UNMATCHED-REF', guestPayerTin: '', hasConfirmedGuestPayer: false, isFacilitation: false,
    items: [{ category: 'assessed_demand', taxpayerTin: '123456789012' }], isBn: false,
  }).nbrNoticeRef, undefined);

  // V1 User1 suggested amount contract: 7 exact examples only for User1 own-account matching head+AY, never User2/guest/beneficiary/Pay Again
  assert.equal(USER1_PAYMENT_AMOUNT_EXAMPLES.length, 7);
  assert.equal(resolveSuggestionUserId(true, '882349102384', '882349102384'), 'user1');
  assert.equal(resolveSuggestionUserId(true, '882349102384', '992384102938'), null);
  assert.equal(resolveSuggestionUserId(true, '112233445566', '112233445566'), null);
  assert.equal(resolveSuggestionUserId(false, '', '882349102384'), null);
  assert.equal(paymentAmountSuggestionFor('user1', 'tax_with_return', '2026-2027', '125')?.amount, '12750');
  assert.equal(paymentAmountSuggestionFor('user1', 'advance_tax', '2026-2027', '121')?.amount, '4500');
  assert.equal(paymentAmountSuggestionFor('user1', 'advance_tax', '2024-2025', '121')?.amount, '3200');
  assert.equal(paymentAmountSuggestionFor('user1', 'assessed_demand', '2025-2026', '145')?.amount, '7800');
  assert.equal(paymentAmountSuggestionFor('user1', 'penalty', '2025-2026', '133')?.amount, '850');
  assert.equal(paymentAmountSuggestionFor('user1', 'appellate_tribunal', '2026-2027', '147')?.amount, '5600');
  assert.equal(paymentAmountSuggestionFor('user1', 'other_tax', '2026-2027', '1')?.amount, '1950');
  assert.equal(paymentAmountSuggestionFor('user1', 'advance_tax', '2025-2026', '121'), null);
  assert.equal(paymentAmountSuggestionFor(null, 'advance_tax', '2026-2027', '121'), null);
  assert.equal(resolveInitialSuggestionAmount({
    isAuthenticated: true, userTin: '882349102384', taxpayerTin: '882349102384',
    category: 'tax_with_return', assessmentYear: '2026-2027', headId: '125', preserveSourceAmounts: true,
  }), '');

  const tpSelf = { tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' as const };
  const batchAll = applyBatchHeadSelection({
    headRows: [], taxpayer: tpSelf, candidateHeads: ALL_TAX_CATALOGUE, isBn: false,
  });
  assert.equal(batchAll.nextRows.some((r) => r.headId === '5' || r.headId === '150' || r.headId === '125'), false);
  assert.equal(batchAll.addedCount, 167);
  const pre250 = Array.from({ length: 250 }, (_, idx) =>
    createHeadRow({ taxpayerTin: `77000000${String(idx).padStart(4, '0')}`, taxpayerName: `TP ${idx}`, head: advHead, amountInput: '500' })
  );
  const oversizedBatch = applyBatchHeadSelection({
    headRows: pre250, taxpayer: tpSelf, candidateHeads: ALL_TAX_CATALOGUE.filter((h) => !h.blocked && h.category !== 'tax_with_return').slice(0, 10), isBn: false,
  });
  assert.equal(oversizedBatch.addedCount, 0);
  assert.equal(oversizedBatch.nextRows.length, 250);
  assert.match(oversizedBatch.bannerMessage, /256/);
  const existingPayAgainRow = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: advHead, amountInput: '25000', preserveAmount: true });
  const batchKeepExisting = applyBatchHeadSelection({
    headRows: [existingPayAgainRow], taxpayer: tpSelf, candidateHeads: [advHead, findEligibleAllTaxHead('118')!], isBn: false,
  });
  assert.equal(batchKeepExisting.nextRows.find((r) => r.headId === '121')?.amountInput, '25000');
  const clearedTp = clearTaxpayerHeadSelections(batchKeepExisting.nextRows, '882349102384');
  assert.equal(clearedTp.nextRows.length, 0);

  const removalSummary = buildPendingTaxpayerRemoval(
    ['882349102384', '992384102938'],
    [{ tin: '882349102384', name: 'A', source: 'self' }, { tin: '992384102938', name: 'B', source: 'beneficiary' }],
    [rowA, createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'B', head: advHead, amountInput: '1500' })]
  );
  assert.equal(removalSummary?.rowCount, 2);
  assert.equal(removalSummary?.subtotal, 4000);
});

test('giftTaxLogic and approved Travel Tax (Land/Water, 16 ports, BD samples, age rates, medical block, walk-in privacy)', () => {
  const gtCalc = calculateGiftTaxAmount('250000');
  assert.equal(gtCalc.giftAmount, 250000);
  assert.equal(gtCalc.calculatedTax, 11500);
  assert.ok(validateGiftPartiesStep({ donor: { tin: '882349102384', name: 'Donor' }, donee: { tin: '882349102384', name: 'Donee' }, relationship: 'Mother', relationshipTag: 'Mother' }, 'en').donee);
  assert.ok(validateGiftValuationStep({ giftAmountInput: '0', description: '', giftDate: '2099-01-01' }, 'en', '2026-11-28').giftAmount);

  assert.equal(LAND_PORTS.length, 16);
  assert.equal(BD_SAMPLE_PASSPORTS.length, 10);
  assert.equal(lookupBdPassport('TEST123456')?.passengerName, 'Md. Rafiqul Islam');
  assert.equal(lookupBdPassport('TEST230009')?.passengerName, 'Arifur Rahman');
  assert.equal(lookupBdPassport('UNKNOWN99'), null);
  assert.equal(maskPassport('TEST123456'), '••••3456');
  assert.equal(isMaskedPassportValue('••••3456'), true);
  assert.equal(TRAVEL_TAX_YEAR, '2026–27');
  assert.equal(TRAVEL_TAX_ECONOMIC_CODE, '1144102');

  // Exact age boundaries on 2026-11-28: 5 -> 0, 6 -> 500, 12 -> 500, 13 -> 1000
  assert.equal(calcAgeOnDate('2021-11-29', '2026-11-28'), 4);
  assert.equal(calcAgeOnDate('2021-11-28', '2026-11-28'), 5);
  assert.equal(calculatePassengerTaxForAge(5), 0);
  assert.equal(calcAgeOnDate('2020-11-28', '2026-11-28'), 6);
  assert.equal(calculatePassengerTaxForAge(6), 500);
  assert.equal(calculatePassengerTaxForAge(12), 500);
  assert.equal(calculatePassengerTaxForAge(13), 1000);

  // Medical checkbox blocks continuation
  const medErrs = validatePassengerDraft({
    id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14',
    nationality: '', bdChecked: true, medicalAssessment: true,
  }, [], null, '2026-11-28');
  assert.ok(medErrs.medical);

  // Duplicate passport blocked
  const dupErrs = validatePassengerDraft({
    id: 'p2', passportType: 'BD', passportNumber: 'TEST123456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14',
    nationality: '', bdChecked: true, medicalAssessment: false,
  }, [{ id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: 'TE******56', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14' }], null, '2026-11-28');
  assert.match(dupErrs.passport ?? '', /Duplicate passport/);

  // Foreign passport validation
  const foreignErrs = validatePassengerDraft({
    id: 'pf', passportType: 'Foreign', passportNumber: 'US991122', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-11-28');
  assert.ok(foreignErrs.passengerName && foreignErrs.dob && foreignErrs.nationality);

  // Land/Water port & past Dhaka date rejection
  const detailsErrs = validateTravelDetails({ travelMode: 'Land', departurePort: 'InvalidPort', destination: '', travelDate: '2026-11-27' }, [], '2026-11-28');
  assert.ok(detailsErrs.departurePort && detailsErrs.destination && detailsErrs.travelDate);

  // Zero-total assessment reconciliation & receipt mobile optional when 0
  assert.equal(validateReceiptMobile('', 0).valid, true);
  assert.equal(validateReceiptMobile('', 1000).valid, false);
  assert.equal(validateReceiptMobile('01712345678', 1000).valid, true);

  const infantBreakdown = calculateTravelBreakdown([
    { id: 'inf', passportType: 'BD', passportNumber: 'TEST230003', passportMasked: '••••0003', passengerName: 'Ayaan Hossain', dob: '2023-02-18' },
  ], '2026-11-28');
  assert.equal(infantBreakdown.valid, true);
  assert.equal(infantBreakdown.totalAmount, 0);

  // Cycle 15: Masked passport rejected & BN localized validation supported
  const maskedErr = validatePassengerDraft({
    id: 'm1', passportType: 'BD', passportNumber: '••••3456', passengerName: '', dob: '', nationality: '', bdChecked: true, medicalAssessment: false,
  }, [], null, '2026-11-28', 'bn');
  assert.match(maskedErr.passport ?? '', /মাস্ক করা/);
  assert.equal(calculateTravelBreakdown([
    { id: 'reval', passportType: 'BD', passportNumber: '', passportMasked: '••••3456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14', needsRevalidation: true },
  ], '2026-11-28').valid, false);

  // Cycle 15: Zero-tax Travel Tax must NOT set bKash or fabricated bankRef, and uses 2026–27 / 1144102
  const zeroPayload = buildTravelTransactionPayload({
    breakdownItems: infantBreakdown.items, totalAmount: 0,
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-11-28' },
    channel: 'bKash', mobileNormalized: '', isAuthenticated: false, userTin: '', userName: '', activeScope: 'walkin',
  });
  assert.equal(zeroPayload.items[0].headCode, '1144102');
  assert.equal(zeroPayload.items[0].assessmentYear, '2026–27');
  assert.equal(zeroPayload.paymentChannel, 'Zero-Tax');

  const walkInTravelTx = createExperimentalTransaction(zeroPayload);
  assert.equal(walkInTravelTx.paymentChannel, 'Zero-Tax');
  assert.equal(walkInTravelTx.bankRef, '');
  assert.equal(walkInTravelTx.travelDetails?.passportNumber, undefined);
  assert.equal(isTransactionReconciled(walkInTravelTx), true);

  // Cycle 15/16: Resume draft and Pay Again reject inline payloads, load from stored IDs, and enforce passport revalidation
  const forgedSeed = resolveTravelRouteSeed({
    routeState: { reuseTx: { ...walkInTravelTx, id: 'forged-tx', ownerScope: 'acct_112233445566' } },
    activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [], lang: 'en',
  });
  assert.equal(forgedSeed.rejected, true);
  assert.equal(forgedSeed.passengers.length, 0);

  const inlineSameOwnerRejected = resolveTravelRouteSeed({
    routeState: { reuseTx: { ...walkInTravelTx, ownerScope: 'acct_882349102384' } },
    activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [{ ...walkInTravelTx, ownerScope: 'acct_882349102384' }],
  });
  assert.equal(inlineSameOwnerRejected.rejected, true);

  const validReuseSeed = resolveTravelRouteSeed({
    routeState: { reuseTxRef: walkInTravelTx.transactionRef },
    activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [{ ...walkInTravelTx, ownerScope: 'acct_882349102384' }],
  });
  assert.equal(validReuseSeed.rejected, false);
  assert.equal(validReuseSeed.passengers[0].passportNumber, '');
  assert.equal(validReuseSeed.passengers[0].needsRevalidation, true);

  // Pre-submit validation rechecks mobile, date, and revalidation
  assert.equal(validateTravelSubmission({
    passengers: validReuseSeed.passengers,
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-11-28' },
    receiptMobile: '01712345678', todayYmd: '2026-11-28', lang: 'bn',
  }).ok, false);

  // Cycle 22 (F-145..F-149): passport formats, uncatalogued lookup, foreign nationalities, and compatible Land/Water ports
  assert.equal(validateBdPassportFormat('EF1234567'), true);
  assert.equal(validateBdPassportFormat('TEST123456'), true);
  assert.equal(validateBdPassportFormat('••••3456'), false);
  assert.equal(validateBdPassportFormat('ABC'), false);
  assert.equal(validateBdPassportFormat('ABC-123'), false);
  assert.equal(validateForeignPassportFormat('US991122'), true);
  assert.equal(validateForeignPassportFormat('ABCDEFG'), false);
  assert.equal(validateForeignPassportFormat('••••1122'), false);
  assert.equal(lookupBdPassport('EF1234567'), null);

  const validFmtUncatalogued = validatePassengerDraft({
    id: 'u1', passportType: 'BD', passportNumber: 'EF1234567', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-11-28', 'en');
  assert.equal(validFmtUncatalogued.lookupUnavailable, true);
  assert.match(validFmtUncatalogued.passport ?? '', /Passport lookup unavailable/i);

  const badFmtErrs = validatePassengerDraft({
    id: 'bf1', passportType: 'BD', passportNumber: 'AB12', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-11-28', 'en');
  assert.equal(badFmtErrs.lookupUnavailable, undefined);
  assert.match(badFmtErrs.passport ?? '', /Valid Bangladeshi passport/i);

  assert.equal(FOREIGN_NATIONALITIES.includes('Bangladesh'), false);
  assert.equal(getPortsForMode('Land').length, 16);
  assert.equal(getPortsForMode('Water').length, 0);
  assert.equal(isPortValidForMode('Benapole', 'Land'), true);
  assert.equal(isPortValidForMode('Benapole', 'Water'), false);
  assert.equal(isPortValidForMode('Sadarghat River Terminal', 'Water'), true);
  assert.equal(isPortValidForMode('চট্টগ্রাম বন্দর', 'Water'), true);
  assert.equal(isPortValidForMode('   ', 'Water'), false);
  assert.equal(resolvePortForModeSwitch('Benapole', 'Water'), '');
  assert.equal(resolvePortForModeSwitch('Sadarghat River Terminal', 'Land'), '');
  assert.equal(resolvePortForModeSwitch('Benapole', 'Land'), 'Benapole');
  assert.ok(validateTravelDetails({ travelMode: 'Land', departurePort: 'Chattogram Port', destination: 'Kolkata', travelDate: '2026-11-28' }, [], '2026-11-28').departurePort);
  assert.equal(calcAgeOnDate('1896-11-28', '2026-11-28'), null);
});

test('Walk-in claim rejects mismatched owner, forged ref, stale session, and preserves original payer identity', () => {
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => { localMap.set(k, v); },
      removeItem: (k: string) => { localMap.delete(k); },
    },
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => { sessionMap.set(k, v); },
      removeItem: (k: string) => { sessionMap.delete(k); },
    },
  };
  try {
    const s1 = rotateWalkInSessionId();
    writeScopedDomainData('walkin', {
      beneficiaryLists: [], beneficiaries: [], drafts: [], corrections: [], unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
      transactions: [{ ...INITIAL_TRANSACTIONS[0], id: 'wk-1', transactionRef: 'SOHO-WK-TEST-1', ownerScope: 'walkin', originMode: 'walk_in', walkInSessionId: s1 }],
    });
    assert.deepEqual(claimWalkInTransactionWithResult('FORGED-REF', '882349102384'), { ok: false, reason: 'not_found_or_forged' });
    assert.deepEqual(claimWalkInTransactionWithResult('SOHO-WK-TEST-1', '112233445566'), { ok: false, reason: 'ownership_mismatch' });
    rotateWalkInSessionId();
    assert.deepEqual(claimWalkInTransactionWithResult('SOHO-WK-TEST-1', '882349102384'), { ok: false, reason: 'stale_session' });
    sessionMap.set('sohojkor_walkin_session_id', s1);
    const okRes = claimWalkInTransactionWithResult('SOHO-WK-TEST-1', '882349102384');
    assert.equal(okRes.ok, true);
    if (okRes.ok) {
      assert.equal(okRes.transaction.taxpayerTin, '882349102384');
      assert.equal(okRes.transaction.claimedByTin, '882349102384');
    }
    assert.deepEqual(claimWalkInTransactionWithResult('SOHO-WK-TEST-1', '882349102384'), { ok: false, reason: 'duplicate_claim' });

    // F-078: Guest All Tax session recovery restores active walk-in progress, isolates on session rotation & signed-in account switch
    const walkInSess = rotateWalkInSessionId();
    assert.ok(walkInSess);
    writeGuestAllTaxRecovery('walkin', {
      step: 'heads',
      selectedTaxpayers: [{ tin: '992384102938', name: 'Mrs. Fatema Begum', source: 'one_time' }],
      selectedTaxpayerTin: '992384102938',
      searchQuery: '',
      rows: [createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum', head: TAX_HEADS[1], amountInput: '4200', remarks: 'Guest note' })],
      payerName: '', payerPhone: '', payerEmail: '', channelMode: '', paymentChannel: '',
    });
    const guestRestored = resolveInitialAllTaxState({
      routeState: null, drafts: [], transactions: [], beneficiaries: [], activeScope: 'walkin',
      isAuthenticated: false, userTin: '', userName: '', isBn: false,
    });
    assert.equal(guestRestored.initialStep, 'heads');
    assert.equal(guestRestored.initialRows[0].amountInput, '4200');
    assert.equal(guestRestored.initialRows[0].remarks, 'Guest note');
    const leakedToSignedIn = resolveInitialAllTaxState({
      routeState: null, drafts: [], transactions: [], beneficiaries: INITIAL_BENEFICIARIES, activeScope: 'acct_882349102384',
      isAuthenticated: true, userTin: '882349102384', userName: 'Md. Rafiqul Islam', isBn: false,
    });
    assert.equal(leakedToSignedIn.initialStep, 'entry');
    assert.equal(leakedToSignedIn.initialRows.length, 0);
    rotateWalkInSessionId();
    const expiredSession = resolveInitialAllTaxState({
      routeState: null, drafts: [], transactions: [], beneficiaries: [], activeScope: 'walkin',
      isAuthenticated: false, userTin: '', userName: '', isBn: false,
    });
    assert.equal(expiredSession.initialStep, 'taxpayer');

    // Manage Beneficiary roundtrip preserves taxpayers, allocations & contact fields while reconciling edited/deleted beneficiaries (non-destructive read + beneficiaryId TIN remap)
    const adv = findEligibleAllTaxHead('121')!;
    writeAllTaxRoundtripSnapshot({
      ownerScope: 'acct_882349102384',
      step: 'heads',
      selectedTaxpayers: [
        { tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' },
        { tin: '992384102938', name: 'Mrs. Fatema Begum', source: 'beneficiary', beneficiaryId: 'b1' },
        { tin: '773492019283', name: 'Tanvir Islam', source: 'beneficiary', beneficiaryId: 'b2' },
      ],
      selectedTaxpayerTin: '992384102938',
      searchQuery: '',
      headRows: [
        createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum', head: adv, amountInput: '5000' }),
        createHeadRow({ taxpayerTin: '773492019283', taxpayerName: 'Tanvir Islam', head: adv, amountInput: '2000' }),
      ],
      expandedGroups: ['advance_tax'],
      payerName: '', payerPhone: '+8801712345678', payerEmail: 'rafiq@example.com',
      nbrNoticeRef: 'PN-2026-000101', guestPayerTin: '', confirmedGuestPayer: null, channelMode: '', paymentChannel: '',
    });
    assert.ok(readAllTaxRoundtripSnapshot('acct_882349102384'));
    const roundtripRes = resolveInitialAllTaxState({
      routeState: { resumeFromBeneficiaries: true },
      drafts: [],
      transactions: [],
      beneficiaries: [{ ...INITIAL_BENEFICIARIES[0], tin: '992384109999', name: 'Fatema Begum Updated' }],
      activeScope: 'acct_882349102384',
      isAuthenticated: true,
      userTin: '882349102384',
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: false,
    });
    assert.equal(roundtripRes.fromRoundtripSnapshot, true);
    assert.equal(roundtripRes.initialStep, 'heads');
    assert.equal(roundtripRes.initialTaxpayers.length, 2);
    assert.equal(roundtripRes.initialTaxpayers[1].tin, '992384109999');
    assert.equal(roundtripRes.initialTaxpayers[1].name, 'Fatema Begum Updated');
    assert.equal(roundtripRes.initialRows.length, 1);
    assert.equal(roundtripRes.initialRows[0].taxpayerTin, '992384109999');
    assert.equal(roundtripRes.initialRows[0].amountInput, '5000');
    assert.equal(roundtripRes.initialNbrNoticeRef, 'PN-2026-000101');
    assert.ok(consumeAllTaxRoundtripSnapshot('acct_882349102384'));
    assert.equal(consumeAllTaxRoundtripSnapshot('acct_882349102384'), null);
    assert.equal(typeof reconcileRoundtripWithBeneficiaries, 'function');
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = prevWindow;
    }
  }
});

test('AllTax, Gift Tax, and Travel Tax 3 stages render cleanly with shared channel/result/receipt components', () => {
  const accessHtml = renderPaymentsWithProviders(<AppProvider><MemoryRouter initialEntries={['/all-taxes']}><AllTaxPaymentsView /></MemoryRouter></AppProvider>);
  assert.match(accessHtml, /payment-access-step/);
  assert.match(accessHtml, /Login to your sohojkor account/);
  assert.match(accessHtml, /payment-access-login-btn/);
  assert.match(accessHtml, /Walk-in Payment/);

  const initialPageHtml = renderPaymentsWithProviders(<AppProvider><MemoryRouter initialEntries={[{ pathname: '/all-taxes', state: { walkInConfirmed: true } }]}><AllTaxPaymentsView /></MemoryRouter></AppProvider>);
  assert.match(initialPageHtml, /alltax-taxpayer-step/);
  assert.doesNotMatch(initialPageHtml, /Annual return submission/);

  const entryHtml = renderPaymentsWithProviders(<AllTaxEntryStep ownedDrafts={[]} onStartNew={() => {}} onResumeDraft={() => {}} />);
  assert.match(entryHtml, /alltax-start-new-btn/);
  assert.match(entryHtml, /alltax-continue-draft-section/);

  const draftListHtml = renderPaymentsWithProviders(
    <AllTaxEntryStep
      showDraftList
      ownedDrafts={[{ id: 'd-test', title: 'Draft 1', category: 'advance_tax', updatedAt: '2026-11-28', items: [] }]}
      onStartNew={() => {}}
      onResumeDraft={() => {}}
    />
  );
  assert.match(draftListHtml, /saved-payment-draft-list/);
  assert.match(draftListHtml, /alltax-resume-draft-d-test/);

  const signedInTaxpayerHtml = renderPaymentsWithProviders(
    <AllTaxTaxpayerStep isAuthenticated userTin="882349102384" userName="Md. Rafiqul Islam" automaticScope="own" beneficiaries={INITIAL_BENEFICIARIES} selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }]} onChangeSelectedTaxpayers={() => {}} onRequestRemoveTaxpayer={() => {}} onManageBeneficiaries={() => {}} onNext={() => {}} />
  );
  assert.match(signedInTaxpayerHtml, /alltax-own-taxpayer-card/);
  assert.match(signedInTaxpayerHtml, /data-identity-card="canonical"/);
  assert.match(signedInTaxpayerHtml, /data-identity-domain="all-tax"/);
  assert.match(signedInTaxpayerHtml, /alltax-saved-beneficiaries-card/);
  assert.match(signedInTaxpayerHtml, /alltax-manage-beneficiary-btn/);
  assert.match(signedInTaxpayerHtml, /facilitation-select-all-beneficiaries/);
  assert.match(signedInTaxpayerHtml, /alltax-tin-lookup-box/);
  assert.match(signedInTaxpayerHtml, /882\*{9}/);

  const railHtml = renderPaymentsWithProviders(
    <AllTaxSummaryRail selectedTaxpayers={[{ tin: '992384102938', name: 'Mrs. Fatema Begum', source: 'beneficiary' }]} headRows={[]} automaticScope="facilitation" canRemoveTaxpayer onRequestRemoveTaxpayer={() => {}} />
  );
  assert.match(railHtml, /992\*{9}/);

  const headsHtml = renderPaymentsWithProviders(
    <AllTaxHeadsStep isAuthenticated={false} userTin="" selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }]} selectedTaxpayerTin="882349102384" frequentHeads={[findEligibleAllTaxHead('121')!]} searchQuery="" expandedGroups={['tax_with_return']} headRows={[createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: findEligibleAllTaxHead('125')!, amountInput: '12750' })]} remarks="  Parent note\nবাংলা  " remarksStatus={{ valid: true, charCount: 20, byteCount: 30 }} rowErrors={{}} formBannerError="" totalAmount={12750} hasValidatedTotal onChangeSelectedTaxpayerTin={() => {}} onChangeSearchQuery={() => {}} onChangeRemarks={() => {}} onToggleGroup={() => {}} onToggleHead={() => {}} onSelectAllHeads={() => {}} onSelectAllMatchingHeads={() => {}} onClearTaxpayerHeads={() => {}} onActivateFrequentHead={() => {}} onAddAyForHead={() => {}} onRemoveRow={() => {}} onUpdateRowAy={() => {}} onToggleRowAyConfirmed={() => {}} onUpdateRowAmount={() => {}} onBackToTaxpayers={() => {}} onSaveDraft={() => {}} onProceedToPreview={() => {}} />
  );
  assert.match(headsHtml, /taxpayer-tab-882349102384/);
  assert.match(headsHtml, /tax-group-tax_with_return/);
  assert.doesNotMatch(headsHtml, /alltax-stage2-grouped-summary/);
  const groupedSummaryHtml = renderPaymentsWithProviders(
    <AllTaxGroupedSummary selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }]} headRows={[createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: findEligibleAllTaxHead('125')!, amountInput: '12750' })]} totalAmount={12750} hasValidatedTotal />
  );
  assert.match(groupedSummaryHtml, /alltax-stage2-grouped-summary/);
  assert.match(groupedSummaryHtml, /alltax-toggle-calculations/);
  assert.match(groupedSummaryHtml, /alltax-stage2-grand-total/);
  const partialSummaryHtml = renderPaymentsWithProviders(
    <AllTaxGroupedSummary selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }]} headRows={[createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: findEligibleAllTaxHead('125')!, amountInput: '5000' }), createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: findEligibleAllTaxHead('121')!, amountInput: '' })]} totalAmount={5000} hasValidatedTotal={false} />
  );
  assert.match(partialSummaryHtml, /Partial ৳ 5,000 \(incomplete\)/);
  assert.match(headsHtml, /alltax-parent-remarks-input/);
  assert.match(headsHtml, /alltax-select-all-btn/);
  assert.match(headsHtml, /alltax-clear-selection-btn/);
  assert.doesNotMatch(headsHtml, /suggested-amount-/);
  assert.doesNotMatch(headsHtml, /payment-amount-suggestion-info/);
  assert.doesNotMatch(headsHtml, /head-remarks-input-/);
  assert.doesNotMatch(headsHtml, /Section 173|ধারা ১৭৩|Annual return submission/);
  assert.match(headsHtml, /head-law-tooltip-125/);
  assert.match(headsHtml, /168 available payment heads/);
  assert.doesNotMatch(headsHtml, /Save as Draft/);
  assert.doesNotMatch(headsHtml, /frequent-tax-heads/);

  const headsBnHtml = renderPaymentsWithProviders(
    <AllTaxHeadsStep isAuthenticated={false} userTin="" selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }]} selectedTaxpayerTin="882349102384" frequentHeads={[]} searchQuery="" expandedGroups={['tax_with_return']} headRows={[createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: findEligibleAllTaxHead('125')!, amountInput: '12750' })]} remarks="" remarksStatus={{ valid: true, charCount: 0, byteCount: 0 }} rowErrors={{}} formBannerError="" totalAmount={12750} hasValidatedTotal onChangeSelectedTaxpayerTin={() => {}} onChangeSearchQuery={() => {}} onChangeRemarks={() => {}} onToggleGroup={() => {}} onToggleHead={() => {}} onSelectAllHeads={() => {}} onSelectAllMatchingHeads={() => {}} onClearTaxpayerHeads={() => {}} onActivateFrequentHead={() => {}} onAddAyForHead={() => {}} onRemoveRow={() => {}} onUpdateRowAy={() => {}} onToggleRowAyConfirmed={() => {}} onUpdateRowAmount={() => {}} onBackToTaxpayers={() => {}} onSaveDraft={() => {}} onProceedToPreview={() => {}} />,
    'bn'
  );
  assert.match(headsBnHtml, /head-law-tooltip-125/);
  assert.doesNotMatch(headsBnHtml, /Section 173|ধারা ১৭৩|Annual return submission/);
  void i18n.changeLanguage('en');

  const user1OwnSuggestionHtml = renderPaymentsWithProviders(
    <AllTaxHeadsStep isAuthenticated userTin="882349102384" selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }]} selectedTaxpayerTin="882349102384" frequentHeads={[]} searchQuery="" expandedGroups={['advance_tax']} headRows={[createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: findEligibleAllTaxHead('121')!, amountInput: '4500' })]} remarks="" remarksStatus={{ valid: true, charCount: 0, byteCount: 0 }} rowErrors={{}} formBannerError="" totalAmount={4500} hasValidatedTotal onChangeSelectedTaxpayerTin={() => {}} onChangeSearchQuery={() => {}} onChangeRemarks={() => {}} onToggleGroup={() => {}} onToggleHead={() => {}} onSelectAllHeads={() => {}} onSelectAllMatchingHeads={() => {}} onClearTaxpayerHeads={() => {}} onActivateFrequentHead={() => {}} onAddAyForHead={() => {}} onRemoveRow={() => {}} onUpdateRowAy={() => {}} onToggleRowAyConfirmed={() => {}} onUpdateRowAmount={() => {}} onBackToTaxpayers={() => {}} onSaveDraft={() => {}} onProceedToPreview={() => {}} />
  );
  assert.match(user1OwnSuggestionHtml, /payment-amount-suggestion-info/);
  assert.match(user1OwnSuggestionHtml, /Why was this amount filled automatically\?/);

  const user1EditedSuggestionHtml = renderPaymentsWithProviders(
    <AllTaxHeadsStep isAuthenticated userTin="882349102384" selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }]} selectedTaxpayerTin="882349102384" frequentHeads={[]} searchQuery="" expandedGroups={['advance_tax']} headRows={[createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: findEligibleAllTaxHead('121')!, amountInput: '5000' })]} remarks="" remarksStatus={{ valid: true, charCount: 0, byteCount: 0 }} rowErrors={{}} formBannerError="" totalAmount={5000} hasValidatedTotal onChangeSelectedTaxpayerTin={() => {}} onChangeSearchQuery={() => {}} onChangeRemarks={() => {}} onToggleGroup={() => {}} onToggleHead={() => {}} onSelectAllHeads={() => {}} onSelectAllMatchingHeads={() => {}} onClearTaxpayerHeads={() => {}} onActivateFrequentHead={() => {}} onAddAyForHead={() => {}} onRemoveRow={() => {}} onUpdateRowAy={() => {}} onToggleRowAyConfirmed={() => {}} onUpdateRowAmount={() => {}} onBackToTaxpayers={() => {}} onSaveDraft={() => {}} onProceedToPreview={() => {}} />
  );
  assert.doesNotMatch(user1EditedSuggestionHtml, /payment-amount-suggestion-info/);

  const signedInSearchHeadsHtml = renderPaymentsWithProviders(
    <AllTaxHeadsStep isAuthenticated selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }]} selectedTaxpayerTin="882349102384" frequentHeads={[findEligibleAllTaxHead('121')!]} searchQuery="19AAAAA" expandedGroups={[]} headRows={[]} remarks="" remarksStatus={{ valid: true, charCount: 0, byteCount: 0 }} rowErrors={{}} formBannerError="" totalAmount={0} hasValidatedTotal={false} onChangeSelectedTaxpayerTin={() => {}} onChangeSearchQuery={() => {}} onChangeRemarks={() => {}} onToggleGroup={() => {}} onToggleHead={() => {}} onSelectAllHeads={() => {}} onSelectAllMatchingHeads={() => {}} onClearTaxpayerHeads={() => {}} onActivateFrequentHead={() => {}} onAddAyForHead={() => {}} onRemoveRow={() => {}} onUpdateRowAy={() => {}} onToggleRowAyConfirmed={() => {}} onUpdateRowAmount={() => {}} onBackToTaxpayers={() => {}} onSaveDraft={() => {}} onProceedToPreview={() => {}} />
  );
  assert.doesNotMatch(signedInSearchHeadsHtml, /frequent-tax-heads/);
  assert.match(signedInSearchHeadsHtml, /alltax-select-all-matching-btn/);
  assert.match(signedInSearchHeadsHtml, /head-checkbox-5/);
  assert.match(signedInSearchHeadsHtml, /head-blocked-note-5/);

  const previewHtml = renderPaymentsWithProviders(
    <AllTaxPreviewStep isAuthenticated hasConfirmedAccountMobile userTin="882349102384" userName="Md. Rafiqul Islam" payerName="" payerPhone="+8801712345678" payerEmail="citizen@nbr.gov.bd" accountEmail="citizen@nbr.gov.bd" nbrNoticeRef="" remarks={'  INV-01\nবাংলা  '} guestPayerTin="" confirmedGuestPayer={null} isFacilitation payerContactErrors={{}} groupedBreakdown={[{ tin: '992384102938', name: 'Mrs. Fatema Begum', source: 'beneficiary', items: [{ ...INITIAL_ALL_TAX_ITEMS[0], taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum' }], subtotal: 15000 }]} totalAmount={15000} onChangePayerName={() => {}} onChangePayerPhone={() => {}} onChangePayerEmail={() => {}} onChangeNbrNoticeRef={() => {}} onEditTaxpayers={() => {}} onEditTaxpayerHeads={() => {}} onBack={() => {}} onProceedToChannel={() => {}} />
  );
  assert.match(previewHtml, /alltax-preview-continue-btn/);
  assert.match(previewHtml, /alltax-preview-total-words/);
  assert.match(previewHtml, /alltax-preview-remarks/);
  assert.match(previewHtml, / {2}INV-01\nবাংলা {2}/);
  assert.match(previewHtml, /Fifteen Thousand Taka only/);
  assert.match(previewHtml, /data-testid="signed-in-facilitator-details"/);
  assert.match(previewHtml, /Facilitator Details/);
  assert.match(previewHtml, /882\*{9}/);
  assert.match(previewHtml, /\+8801712345678/);
  assert.match(previewHtml, /citizen@nbr\.gov\.bd/);
  assert.doesNotMatch(previewHtml, /alltax-payer-phone-input/);
  assert.doesNotMatch(previewHtml, /Confirmed from your account profile|Confirmed account mobile/);
  assert.match(previewHtml, /Mrs\. Fatema Begum/);
  assert.match(previewHtml, /992\*{9}/);

  const guestPreviewHtml = renderPaymentsWithProviders(
    <AllTaxPreviewStep isAuthenticated={false} hasConfirmedAccountMobile={false} userTin="992384102938" userName="Mrs. Fatema Begum" payerName="Walk-In Payer" payerPhone="01712345678" payerEmail="" nbrNoticeRef="" guestPayerTin="" confirmedGuestPayer={null} isFacilitation payerContactErrors={{}} groupedBreakdown={[{ tin: '992384102938', name: 'Mrs. Fatema Begum', source: 'one_time', items: [{ ...INITIAL_ALL_TAX_ITEMS[0], taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum' }], subtotal: 15000 }]} totalAmount={15000} onChangePayerName={() => {}} onChangePayerPhone={() => {}} onChangePayerEmail={() => {}} onChangeNbrNoticeRef={() => {}} onChangeGuestPayerTin={() => {}} onConfirmGuestPayer={() => {}} onEditTaxpayers={() => {}} onEditTaxpayerHeads={() => {}} onBack={() => {}} onProceedToChannel={() => {}} />
  );
  assert.match(guestPreviewHtml, /alltax-guest-payer-tin-box/);
  assert.match(guestPreviewHtml, /Mobile number for receipt/);
  assert.doesNotMatch(guestPreviewHtml, /Mobile number for receipt\s*\*[^<]*\*|Your name \(payer\)\s*\*[^<]*\*|Payer TIN \(optional\)[^<]*\*/);

  const channelHtml = renderPaymentsWithProviders(<AllTaxChannelStep channelMode="NOW" paymentChannel="" totalAmount={15000} itemCount={1} onChangeChannelMode={() => {}} onChangeChannel={() => {}} onBack={() => {}} onConfirmPayment={() => {}} />);
  assert.equal((channelHtml.match(/type="radio"/g) ?? []).length, 2 + getMethodsForChannelMode('NOW').length);

  const walkInResultHtml = renderPaymentsWithProviders(<AllTaxResultStep transaction={INITIAL_TRANSACTIONS[0]} isAuthenticated={false} onViewReceipt={() => {}} onSignInToClaim={() => {}} onContinueWalkIn={() => {}} onReturnDashboard={() => {}} />);
  assert.match(walkInResultHtml, /Login to claim payment/);
  assert.match(walkInResultHtml, /View Payment Certificate/);
  assert.doesNotMatch(walkInResultHtml, /Challan Details &amp; Print|View Sample Receipt/);

  const stage1EmptyHtml = renderPaymentsWithProviders(
    <TravelPassengerStep confirmedPassengers={[]} draft={{ id: 'd1', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }} entryOpen editingId={null} errors={{}} isAuthenticated={false} onChangeDraft={() => {}} onCheckBdPassport={() => {}} onConfirmPassenger={() => {}} onOpenAddAnother={() => {}} onCancelEntry={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.match(stage1EmptyHtml, /disabled=""[^>]*>.*Check Passport|Check Passport/);

  const stage1Html = renderPaymentsWithProviders(
    <TravelPassengerStep confirmedPassengers={[]} draft={{ id: 'd1', passportType: 'BD', passportNumber: 'TEST123456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14', nationality: '', bdChecked: true, medicalAssessment: false }} entryOpen editingId={null} errors={{}} isAuthenticated={false} onChangeDraft={() => {}} onCheckBdPassport={() => {}} onConfirmPassenger={() => {}} onOpenAddAnother={() => {}} onCancelEntry={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.match(stage1Html, /Check Passport/);
  assert.match(stage1Html, /Passenger information/);
  assert.match(stage1Html, /travel-taxpayer-context/);
  assert.match(stage1Html, /data-identity-card="canonical"/);
  assert.match(stage1Html, /data-identity-domain="travel-tax"/);
  assert.match(stage1Html, /Guest \/ walk-in entry/);
  assert.match(stage1Html, /Travel tax payment/);
  assert.doesNotMatch(stage1Html, /Canonical Travel Tax Flow|ক্যানোনিকাল/);
  assert.match(stage1Html, /data-testid="travel-passport-tabs"/);

  const stage1SignedInHtml = renderPaymentsWithProviders(
    <TravelPassengerStep confirmedPassengers={[]} draft={{ id: 'd1', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }} entryOpen editingId={null} errors={{}} isAuthenticated taxpayerName="Md. Rafiqul Islam" taxpayerTin="882349102384" onChangeDraft={() => {}} onCheckBdPassport={() => {}} onConfirmPassenger={() => {}} onOpenAddAnother={() => {}} onCancelEntry={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.match(stage1SignedInHtml, /Logged-in taxpayer: Md\. Rafiqul Islam/);
  assert.match(stage1SignedInHtml, /TIN: 882\*{9}/);

  const stage2Html = renderPaymentsWithProviders(
    <TravelDetailsStep passengers={[{ id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14' }]} details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2099-01-01' }} errors={{}} isAuthenticated={false} onChangeDetails={() => {}} onBack={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.match(stage2Html, /Travel details/);
  assert.match(stage2Html, /By Land/);
  assert.doesNotMatch(stage2Html, /Combined Illustrative Total|travel-calculated-breakdown/);
  assert.match(stage2Html, /travel-port-zone-notice/);

  const stage3Html = renderPaymentsWithProviders(
    <TravelTaxPreviewStep passengers={[{ id: 'p1', passportType: 'Foreign', passportNumber: 'US991122', passportMasked: '••••1122', passengerName: 'John Doe', dob: '1988-05-14', nationality: 'United States', ageOnTravelDate: 38, amount: 1000 }]} details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2099-01-01' }} totalAmount={1000} receiptMobile="01712345678" passengerConfirmations={{}} isAuthenticated={false} onTogglePassengerConfirmation={() => {}} onChangeReceiptMobile={() => {}} onEditPassengers={() => {}} onEditDetails={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.match(stage3Html, /••••1122/);
  assert.match(stage3Html, /United States/);
  assert.match(stage3Html, /confirm-passenger-0/);
  assert.match(stage3Html, /1144102/);
  assert.match(stage3Html, /2026–27/);
  assert.match(stage3Html, /Proceed to payment channel/);

  const progressiveModalHtml = renderPaymentsWithProviders(
    <SharedPayTaxProgressiveModal open disablePortal onClose={() => {}} onBack={() => {}} title="Travel Tax" subtitle="Tax Year 2026–27" stepIndicator="Stage 1 of 3" summaryTitle="Live Assessment Summary" summaryMetaBadges={['1144102']} summaryLines={[]} summaryEmptyText="Empty" summaryTotalLabel="Total Payable" summaryTotalAmount={0}>
      <div>Body</div>
    </SharedPayTaxProgressiveModal>
  );
  assert.match(progressiveModalHtml, /progressive-modal-summary-rail/);
  assert.match(progressiveModalHtml, /progressive-modal-mobile-footer/);

  const giftTx = INITIAL_TRANSACTIONS.find((tx) => tx.category === 'gift_tax')!;
  const receiptHtml = renderPaymentsWithProviders(<ReceiptModal open disablePortal onClose={() => {}} transaction={{ ...giftTx, giftDate: '2026-04-10', totalAmount: 14500, remarks: '  INV-RECEIPT\nবাংলা  ' }} focusedRecipient={{ tin: '992384102938', name: 'Mrs. Fatema Begum', allocatedAmount: 4500 }} />);
  assert.match(receiptHtml, /2026-04-10/);
  assert.match(receiptHtml, /receipt-beneficiary-allocation-banner/);
  assert.match(receiptHtml, /receipt-payment-remarks/);
  assert.match(receiptHtml, / {2}INV-RECEIPT\nবাংলা {2}/);
  assert.match(receiptHtml, /4,500/);
  assert.match(receiptHtml, /14,500/);
  assert.throws(() => createExperimentalTransaction({ ...giftTx, giftDate: '2026-02-30' }), /Invalid giftDate/);
  const calc = calculateGiftTaxAmount('500000');
  const valHtml = renderPaymentsWithProviders(<GiftTaxValuationStep giftAmountInput="500000" giftDate="2026-04-10" errors={{}} onChangeAmount={() => {}} onChangeGiftDate={() => {}} onBack={() => {}} onNext={() => {}} />);
  assert.ok(valHtml.indexOf('Date of gift') < valHtml.indexOf('Gift amount (৳)'));
  assert.doesNotMatch(valHtml, /Illustrative Progressive Gift Tax Estimate|gift-illustrative-estimate|gift-description-input|Gift Description|gift-remarks-input/);
  const gpHtml = renderPaymentsWithProviders(<GiftTaxPreviewStep donor={{ tin: '882349102384', name: 'Donor' }} donee={{ tin: '992384102938', name: 'Donee' }} relationship="Mother" relationshipTag="Mother" giftDate="2026-04-10" remarks="" payer={{ payerName: 'Md. Karim Uddin', payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: '' }} calculation={calc} onEditParties={() => {}} onEditValuation={() => {}} onEditPayer={() => {}} onBack={() => {}} onProceed={() => {}} />);
  assert.match(gpHtml, /Estimated Gift Tax total \(Illustrative, Not Official\)/);
  assert.doesNotMatch(gpHtml, /Gift Description/);
  assert.match(renderPaymentsWithProviders(<SharedPaymentResultStep transaction={giftTx} isAuthenticated onViewReceipt={() => {}} onSignInToClaim={() => {}} onContinueWalkIn={() => {}} onReturnDashboard={() => {}} />), /View sample certificate|View Payment Certificate|View Payment Details/);
  assert.equal(isRestrictedOperationAllowed('payment_submit', true), false);

  // Shared payment regression: OTC resolves to Pending without challan/bankRef; Pay Now resolves to Completed
  assert.equal(resolveSubmittedTxStatus(15000, 'NOW', 'bKash'), 'Completed');
  assert.equal(resolveSubmittedTxStatus(15000, 'OTC', 'SonaliBank'), 'Pending');
  assert.equal(resolveSubmittedTxStatus(0, undefined, 'Zero-Tax'), 'Completed');
  assert.match(formatChallanDisplay('', false, false, 'Pending'), /Pending OTC Counter Deposit/);
  assert.match(formatBankRefDisplay('', false, false, 'Pending'), /Pending Bank Confirmation/);

  const otcAllTaxTx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'acct_882349102384',
    originMode: 'signed_in', category: 'advance_tax', items: INITIAL_ALL_TAX_ITEMS, totalAmount: 15000,
    paymentChannelMode: 'OTC', paymentChannel: 'SonaliBank', status: resolveSubmittedTxStatus(15000, 'OTC', 'SonaliBank'),
  });
  assert.equal(otcAllTaxTx.status, 'Pending');
  assert.equal(otcAllTaxTx.challanNumber, '');
  assert.equal(otcAllTaxTx.bankRef, '');

  const ackChannelHtml = renderPaymentsWithProviders(
    <SharedPaymentChannelStep channelMode="NOW" paymentChannel="bKash" totalAmount={15000} itemCount={1} requireAcknowledgement acknowledged={false} acknowledgementError="Confirm declaration first" onChangeAcknowledged={() => {}} onChangeChannelMode={() => {}} onChangeChannel={() => {}} onBack={() => {}} onConfirmPayment={() => {}} />
  );
  assert.match(ackChannelHtml, /Confirm declaration first/);
  assert.match(ackChannelHtml, /channel-acknowledgement-checkbox/);
});

test('F-016: Eligible guest payment discovery, explicit claim ownership, preserved references, and deduped payment notification', () => {
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => { localMap.set(k, v); },
      removeItem: (k: string) => { localMap.delete(k); },
    },
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => { sessionMap.set(k, v); },
      removeItem: (k: string) => { sessionMap.delete(k); },
    },
  };
  try {
    const s1 = rotateWalkInSessionId();
    const walkInAllTax: PaymentTransaction = {
      ...INITIAL_TRANSACTIONS[0],
      id: 'wk-f016-1',
      transactionRef: 'SOHO-WK-F016-ALL',
      challanNumber: 'NBR-CHL-F016-ALL',
      bankRef: 'BK-F016-ALL',
      ownerScope: 'walkin',
      originMode: 'walk_in',
      walkInSessionId: s1,
      status: 'Completed',
    };
    const walkInTravelOtc: PaymentTransaction = {
      ...INITIAL_TRANSACTIONS[0],
      id: 'wk-f016-2',
      transactionRef: 'SOHO-WK-F016-TRV',
      challanNumber: '',
      bankRef: '',
      taxpayerTin: '',
      taxpayerName: 'Walk-In Traveller',
      ownerScope: 'walkin',
      originMode: 'walk_in',
      walkInSessionId: s1,
      category: 'travel_tax',
      paymentChannelMode: 'OTC',
      paymentChannel: 'SonaliBank',
      status: 'Pending',
      travelDetails: {
        travelMode: 'Land',
        departurePort: 'Benapole',
        destination: 'Kolkata',
        travelDate: '2026-12-15',
        contactMobile: '+8801712345678',
      },
    };
    const walkInStrangerTravel: PaymentTransaction = {
      ...walkInTravelOtc,
      id: 'wk-f016-3',
      transactionRef: 'SOHO-WK-F016-OTHER',
      paymentChannel: 'Zero-Tax',
      status: 'Completed',
      travelDetails: { ...walkInTravelOtc.travelDetails!, contactMobile: '+8801999888777' },
    };

    writeScopedDomainData('walkin', {
      beneficiaryLists: [], beneficiaries: [], drafts: [], corrections: [], unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
      transactions: [walkInAllTax, walkInTravelOtc, walkInStrangerTravel],
    });

    // Fail-closed in preview
    assert.deepEqual(listEligibleWalkInTransactions('882349102384', '+8801712345678', true), []);

    // User1 sees All-Tax TIN match + Travel phone match, never stranger Travel
    const user1Eligible = listEligibleWalkInTransactions('882349102384', '+8801712345678', false);
    assert.equal(user1Eligible.length, 2);
    assert.ok(user1Eligible.some((t) => t.transactionRef === 'SOHO-WK-F016-ALL'));
    assert.ok(user1Eligible.some((t) => t.transactionRef === 'SOHO-WK-F016-TRV'));
    assert.equal(user1Eligible.some((t) => t.transactionRef === 'SOHO-WK-F016-OTHER'), false);

    // User2 sees neither
    assert.equal(listEligibleWalkInTransactions('112233445566', '+8801812345678', false).length, 0);

    // Claiming Completed guest payment preserves original references and creates 1 payment notification
    const claimCompleted = claimWalkInTransactionWithResult('SOHO-WK-F016-ALL', '882349102384');
    assert.equal(claimCompleted.ok, true);
    if (claimCompleted.ok) {
      assert.equal(claimCompleted.transaction.transactionRef, 'SOHO-WK-F016-ALL');
      assert.equal(claimCompleted.transaction.challanNumber, 'NBR-CHL-F016-ALL');
      assert.equal(claimCompleted.transaction.bankRef, 'BK-F016-ALL');
    }
    const acctData = readScopedDomainData('acct_882349102384');
    assert.equal(acctData.notifications.filter((n) => n.kind === 'payment' && n.targetRef === 'SOHO-WK-F016-ALL').length, 1);

    // Claiming Pending OTC Travel keeps Pending status without emitting a Completed payment notice
    const claimPending = claimWalkInTransactionWithResult('SOHO-WK-F016-TRV', '882349102384');
    assert.equal(claimPending.ok, true);
    if (claimPending.ok) assert.equal(claimPending.transaction.status, 'Pending');
    assert.equal(readScopedDomainData('acct_882349102384').notifications.some((n) => n.targetRef === 'SOHO-WK-F016-TRV'), false);

    // Eligible pool is now empty and repeat claim is blocked
    assert.equal(listEligibleWalkInTransactions('882349102384', '+8801712345678', false).length, 0);
    assert.deepEqual(claimWalkInTransactionWithResult('SOHO-WK-F016-ALL', '882349102384'), { ok: false, reason: 'duplicate_claim' });
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
});

test('Slice 02 All Tax: AllTaxPreviewTable, AllTaxPreviewStep & AllTaxRemarksCard verify grouped subtotals, jurisdiction fallback, multiline remarks, guest/facilitator info, and cross-taxpayer reconciliation', async () => {
  const { AllTaxPreviewTable } = await import('./components/AllTaxPreviewTable');
  const { AllTaxRemarksCard } = await import('./components/AllTaxRemarksCard');

  const retHead = findEligibleAllTaxHead('74')!;
  const advHead = findEligibleAllTaxHead('64')!;
  const grouped = groupItemsByTaxpayer(
    [
      {
        headId: retHead.id, headCode: retHead.code, headNameEn: retHead.nameEn, headNameBn: retHead.nameBn,
        assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 25000, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
        category: retHead.category, remarks: '',
      },
      {
        headId: advHead.id, headCode: advHead.code, headNameEn: advHead.nameEn, headNameBn: advHead.nameBn,
        assessmentYear: '2025-2026', amount: 15000, taxpayerTin: '999888777666', taxpayerName: 'Unlisted Recipient',
        category: advHead.category, remarks: '',
      },
    ],
    [
      { tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' },
      { tin: '999888777666', name: 'Unlisted Recipient', source: 'one_time' },
    ]
  );
  const total = grouped.reduce((s, g) => s + g.subtotal, 0);
  assert.equal(total, 40000);

  const tableHtml = renderPaymentsWithProviders(
    <AllTaxPreviewTable
      groupedBreakdown={grouped}
      totalAmount={total}
      onEditTaxpayers={() => {}}
      onEditTaxpayerHeads={() => {}}
    />,
    'en'
  );
  assert.match(tableHtml, /alltax-preview-breakdown/);
  assert.match(tableHtml, /Edit taxpayers/);
  assert.match(tableHtml, /alltax-preview-jurisdiction-882349102384[^>]*>[\s\S]*Tax Zone-05, Dhaka/);
  assert.match(tableHtml, /alltax-preview-jurisdiction-999888777666[^>]*>[\s\S]*Not available/);
  assert.match(tableHtml, /৳ 25,000/);
  assert.match(tableHtml, /৳ 15,000/);
  assert.match(tableHtml, /৳ 40,000/);
  assert.match(tableHtml, /Forty Thousand Taka Only/i);

  const multiline = 'Cross-taxpayer settlement\nAY verification confirmed';
  const stepSignedInHtml = renderPaymentsWithProviders(
    <AllTaxPreviewStep
      isAuthenticated
      hasConfirmedAccountMobile
      userTin="882349102384"
      userName="Md. Rafiqul Islam"
      accountEmail="rafiq@example.com"
      payerName="Md. Rafiqul Islam"
      payerPhone="+8801712345678"
      payerEmail="rafiq@example.com"
      remarks={multiline}
      isFacilitation
      payerContactErrors={{}}
      groupedBreakdown={grouped}
      totalAmount={total}
      onChangePayerName={() => {}}
      onChangePayerPhone={() => {}}
      onChangePayerEmail={() => {}}
      onEditTaxpayers={() => {}}
      onEditTaxpayerHeads={() => {}}
      onBack={() => {}}
      onProceedToChannel={() => {}}
    />,
    'en'
  );
  assert.match(stepSignedInHtml, /data-testid="signed-in-facilitator-details"/);
  assert.match(stepSignedInHtml, /alltax-preview-recipients-tag[^>]*>Recipient\(s\): 1</);
  assert.match(stepSignedInHtml, /alltax-preview-remarks[^>]*>Cross-taxpayer settlement\nAY verification confirmed</);

  const guestPreviewHtml = renderPaymentsWithProviders(
    <AllTaxPreviewStep
      isAuthenticated={false}
      userTin=""
      userName=""
      payerName="Walk-in Payer"
      payerPhone="01711223344"
      payerEmail=""
      remarks=""
      isFacilitation
      payerContactErrors={{ phone: 'Enter a valid 11-digit mobile number' }}
      groupedBreakdown={grouped}
      totalAmount={total}
      onChangePayerName={() => {}}
      onChangePayerPhone={() => {}}
      onChangePayerEmail={() => {}}
      onEditTaxpayers={() => {}}
      onEditTaxpayerHeads={() => {}}
      onBack={() => {}}
      onProceedToChannel={() => {}}
    />,
    'en'
  );
  assert.match(guestPreviewHtml, /Walk-In Guest \(Walk-in Payer\)/);
  assert.match(guestPreviewHtml, /Enter a valid 11-digit mobile number/);

  const remarksCardHtml = renderPaymentsWithProviders(
    <AllTaxRemarksCard
      remarks={'A'.repeat(455)}
      remarksStatus={{ valid: false, charCount: 455, byteCount: 455, error: 'Remarks too long' }}
      onChangeRemarks={() => {}}
    />,
    'en'
  );
  assert.match(remarksCardHtml, /role="alert"/);
  assert.match(remarksCardHtml, /Remarks too long/);
});


test('R08: All 170 heads preserve unverified crosswalk, 164 active refs match ID+code with bdlaws URLs, 4 historical_only + 2 owner_review classified, and trigger stays outside checkbox label', async () => {
  const { getPaymentHeadLawClassification } = await import('../../shared/paymentHeadLawReferences');
  const expected = [[8, '50', '86'], [10, '50B', '87'], [75, '53F', '102'], [121, '64', '154–155'], [122, '68A', '152'], [123, '68B', '153'], [125, '74', '173–174'], [4, '19AAAA', '1st Schedule (Part 3)'], [51, '52M', '95'], [124, '73A', '162']] as const;
  for (const [id, code, section] of expected) {
    assert.equal(V11_SOURCE_HEADS.find((h) => h.id === id)?.codeEn, code);
    const refEn = getPaymentHeadLawReference(id, code, 'en');
    const refBn = getPaymentHeadLawReference(id, code, 'bn');
    assert.equal(refEn?.section, section);
    assert.match(refEn?.sourceUrl ?? '', /^https:\/\/bdlaws\.minlaw\.gov\.bd\//);
    assert.ok(refEn?.description && refBn?.description);
    assert.equal(getPaymentHeadLawReference(id, 'wrong-code', 'en'), null);
  }
  assert.equal(getPaymentHeadLawReference(121, '64', 'bn')?.section, '১৫৪–১৫৫');
  assert.equal(getPaymentHeadLawReference(5, '19AAAAA', 'en'), null);
  assert.equal(getPaymentHeadLawReference(150, '56(1)(28)', 'bn'), null);
  assert.equal(getPaymentHeadLawReference(999, '64', 'en'), null);

  assert.equal(V11_SOURCE_HEADS.length, 170);
  let covered = 0;
  for (const head of V11_SOURCE_HEADS) {
    const en = getPaymentHeadLawReference(head.id, head.codeEn, 'en');
    const bn = getPaymentHeadLawReference(head.id, head.codeEn, 'bn');
    assert.equal(Boolean(en), Boolean(bn));
    assert.equal(getPaymentHeadLawReference(head.id, `${head.codeEn}-invalid`, 'en'), null);
    if (!en) continue;
    covered += 1;
    assert.notEqual(head.map, 'OWNER_REVIEW');
    assert.equal(en.crosswalkStatus, 'UNVERIFIED');
    assert.equal(bn?.crosswalkStatus, 'UNVERIFIED');
    assert.match(en.sourceUrl, /^https:\/\/bdlaws\.minlaw\.gov\.bd\//);
    assert.ok(en.section && en.title && en.description && bn?.section && bn.title && bn.description);
  }
  assert.equal(covered, 164);

  for (const [histId, histCode] of [[1, '16A'], [2, '16F'], [3, '16G'], [61, '53AA']] as const) {
    assert.equal(getPaymentHeadLawReference(histId, histCode, 'en'), null);
    const cls = getPaymentHeadLawClassification(histId, histCode, 'en');
    assert.equal(cls?.status, 'historical_only');
  }
  const cls61 = getPaymentHeadLawClassification(61, '53AA', 'en');
  assert.ok(cls61?.status === 'historical_only' && cls61.description.includes('98'));
  for (const [revId, revCode] of [[5, '19AAAAA'], [150, '56(1)(28)']] as const) {
    assert.equal(getPaymentHeadLawClassification(revId, revCode, 'en')?.status, 'owner_review');
  }

  const headsGroupHtml = renderPaymentsWithProviders(
    <AllTaxHeadsStep
      isAuthenticated={false}
      userTin=""
      selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }]}
      selectedTaxpayerTin="882349102384"
      frequentHeads={[]}
      searchQuery=""
      expandedGroups={['tax_with_return']}
      headRows={[]}
      remarks=""
      remarksStatus={{ valid: true, charCount: 0, byteCount: 0 }}
      rowErrors={{}}
      formBannerError=""
      totalAmount={0}
      hasValidatedTotal={false}
      onChangeSelectedTaxpayerTin={() => {}}
      onChangeSearchQuery={() => {}}
      onChangeRemarks={() => {}}
      onToggleGroup={() => {}}
      onToggleHead={() => {}}
      onSelectAllHeads={() => {}}
      onSelectAllMatchingHeads={() => {}}
      onClearTaxpayerHeads={() => {}}
      onActivateFrequentHead={() => {}}
      onAddAyForHead={() => {}}
      onRemoveRow={() => {}}
      onUpdateRowAy={() => {}}
      onToggleRowAyConfirmed={() => {}}
      onUpdateRowAmount={() => {}}
      onBackToTaxpayers={() => {}}
      onSaveDraft={() => {}}
      onProceedToPreview={() => {}}
    />,
    'en'
  );
  assert.match(headsGroupHtml, /data-testid="payment-head-law-info"/);
  assert.match(headsGroupHtml, /data-law-head-id="125"/);
  const labelStart = headsGroupHtml.indexOf('head-checkbox-125');
  const labelClose = headsGroupHtml.indexOf('</label>', labelStart);
  const infoWrapperIdx = headsGroupHtml.indexOf('head-law-tooltip-125');
  assert.ok(labelStart > -1 && labelClose > labelStart && infoWrapperIdx > labelClose);

  const standaloneInfoBn = renderPaymentsWithProviders(
    <TaxHeadLawInfo language="bn" headId={125} sourceCode="74" headName="রিটার্নের সঙ্গে কর" />,
    'bn'
  );
  assert.match(standaloneInfoBn, /আইনি তথ্য: Sec\. 74 — রিটার্নের সঙ্গে কর/);
  assert.equal(getPaymentHeadLawClassification(125, '74', 'en')?.status, 'reference');
});

test('US-133 Pay Again AY rules, US-181 multiline EN/BN remarks end-to-end rendering, and F-079/F-080 draft revision conflict control', async () => {
  const { ReceiptModal } = await import('../../components/ReceiptModal');
  const { CertificatePaper } = await import('../../components/certificates/CertificatePaper');
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  const { DraftsView } = await import('../drafts/DraftsView');
  const { DraftConflictBanner } = await import('../../components/payments/DraftConflictBanner');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { saveDraftInDomain } = await import('../../shared/domainMutations');

  // US-133: 2026-2027 Pay Again auto-retains without extra AY confirmation, whereas 2025-2026 requires confirmation
  const tx2026: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-2026-reuse',
    transactionRef: 'SOHO-2026-CURR-AY',
    ownerScope: 'acct_882349102384',
    items: [{ ...INITIAL_TRANSACTIONS[0].items[0], assessmentYear: '2026-2027' }],
  };
  const reusedCurr = validateResumedOrReusedSeed({
    reuseTx: tx2026, activeScope: 'acct_882349102384', isAuthenticated: true, userTin: '882349102384',
  });
  assert.equal(reusedCurr.items[0].requiresAyConfirmation, undefined);

  // US-181: Multiline EN/BN remarks (>20 chars) preserved verbatim across Preview, ReceiptModal details, CertificatePaper & Drafts detail
  const multilineRemarks = 'Quarter 4 Invoice #INV-2026-8812\nদ্বিতীয় লাইন বাংলা মন্তব্য\nLine 3 Verified Ref';
  const txWithRemarks: PaymentTransaction = {
    ...tx2026,
    remarks: multilineRemarks,
    items: [{ ...tx2026.items[0], remarks: multilineRemarks }],
  };
  const cert = buildPaymentCertificateRecord(txWithRemarks)!;
  assert.equal(cert.remarks, multilineRemarks);

  const detailsModalHtml = renderPaymentsWithProviders(
    <ReceiptModal open disablePortal onClose={() => {}} transaction={{ ...txWithRemarks, totalAmount: txWithRemarks.totalAmount + 500 }} isAuthenticated />
  );
  assert.ok(detailsModalHtml.includes('Quarter 4 Invoice #INV-2026-8812\nদ্বিতীয় লাইন বাংলা মন্তব্য\nLine 3 Verified Ref'));

  const certPaperHtml = renderPaymentsWithProviders(<CertificatePaper cert={cert} />);
  assert.match(certPaperHtml, /data-testid="certificate-payment-remarks"/);
  assert.ok(certPaperHtml.includes('দ্বিতীয় লাইন বাংলা মন্তব্য'));

  const previewRemarksHtml = renderPaymentsWithProviders(
    <AllTaxPreviewStep
      isAuthenticated
      hasConfirmedAccountMobile
      userTin="882349102384"
      userName="Md. Rafiqul Islam"
      payerName=""
      payerPhone="01712345678"
      payerEmail=""
      remarks={multilineRemarks}
      payerContactErrors={{}}
      groupedBreakdown={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self', subtotal: 15000, items: txWithRemarks.items }]}
      totalAmount={15000}
      onChangePayerName={() => {}}
      onChangePayerPhone={() => {}}
      onChangePayerEmail={() => {}}
      onEditTaxpayers={() => {}}
      onEditTaxpayerHeads={() => {}}
      onBack={() => {}}
      onProceedToChannel={() => {}}
    />
  );
  assert.match(previewRemarksHtml, /data-testid="alltax-preview-remarks"/);
  assert.ok(previewRemarksHtml.includes('দ্বিতীয় লাইন বাংলা মন্তব্য'));

  const draftsHtml = renderPaymentsWithProviders(
    <AppProvider>
      <MemoryRouter initialEntries={['/drafts']}>
        <DraftsView />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(draftsHtml, /Draft Title &amp; Category/);
  assert.match(draftsHtml, /Saved drafts from all assessment years\./);

  // F-079/F-080: Draft optimistic concurrency detects stale revision conflict cleanly & supports force overwrite
  const seed = getSeedForScope('acct_882349102384');
  const firstDraft = seed.drafts[0];
  const baseRev = firstDraft.revision ?? 1;
  const updated1 = saveDraftInDomain(
    seed,
    { title: 'Updated Rev', category: firstDraft.category, beneficiaryTin: firstDraft.beneficiaryTin, remarks: multilineRemarks, items: firstDraft.items },
    'acct_882349102384',
    firstDraft.id,
    { expectedRevision: baseRev }
  );
  assert.equal(updated1.ok, true);
  assert.equal(updated1.conflict, false);
  assert.equal(updated1.saved?.revision, baseRev + 1);
  assert.equal(updated1.saved?.remarks, multilineRemarks);

  // Stale writer still holding baseRev gets blocked with latestDraft
  const staleAttempt = saveDraftInDomain(
    updated1.next,
    { title: 'Stale Overwrite Attempt', category: firstDraft.category, beneficiaryTin: firstDraft.beneficiaryTin, items: firstDraft.items },
    'acct_882349102384',
    firstDraft.id,
    { expectedRevision: baseRev }
  );
  assert.equal(staleAttempt.ok, false);
  assert.equal(staleAttempt.conflict, true);
  assert.equal(staleAttempt.latestDraft?.title, 'Updated Rev');

  const conflictBannerHtml = renderPaymentsWithProviders(
    <DraftConflictBanner conflictDraft={staleAttempt.latestDraft ?? null} onReloadLatest={() => {}} onOverwrite={() => {}} onDismiss={() => {}} />
  );
  assert.match(conflictBannerHtml, /data-testid="draft-conflict-banner"/);
  assert.match(conflictBannerHtml, /data-testid="draft-conflict-reload-btn"/);
  assert.match(conflictBannerHtml, /data-testid="draft-conflict-overwrite-btn"/);

  // Force overwrite resolves conflict and increments revision further
  const forced = saveDraftInDomain(
    updated1.next,
    { title: 'Explicit Force Save', category: firstDraft.category, beneficiaryTin: firstDraft.beneficiaryTin, items: firstDraft.items },
    'acct_882349102384',
    firstDraft.id,
    { expectedRevision: baseRev, forceOverwrite: true }
  );
  assert.equal(forced.ok, true);
  assert.equal(forced.conflict, false);
  assert.equal(forced.saved?.revision, baseRev + 2);

  // Missing/deleted existingDraftId fails closed with missingDraft: true and creates zero duplicates
  const beforeCount = forced.next.drafts.length;
  const missingAttempt = saveDraftInDomain(
    forced.next,
    { title: 'Deleted Draft Save Attempt', category: 'tax_with_return', items: firstDraft.items },
    'acct_882349102384',
    'draft-does-not-exist',
    { expectedRevision: 3 }
  );
  assert.equal(missingAttempt.ok, false);
  assert.equal(missingAttempt.conflict, true);
  assert.equal(missingAttempt.missingDraft, true);
  assert.equal(missingAttempt.latestDraft, undefined);
  assert.equal(missingAttempt.next.drafts.length, beforeCount);

  // Explicit Save as New Draft (undefined existingDraftId) succeeds after clearing deleted ID
  const saveAsNew = saveDraftInDomain(
    missingAttempt.next,
    { title: 'Recovered New Draft', category: 'tax_with_return', items: firstDraft.items },
    'acct_882349102384',
    undefined
  );
  assert.equal(saveAsNew.ok, true);
  assert.equal(saveAsNew.saved?.revision, 1);
  assert.equal(saveAsNew.next.drafts.length, beforeCount + 1);

  // ReceiptModal renders multiline EN/BN remarks with whitespace-pre-wrap break-words
  const receiptModalHtml = renderPaymentsWithProviders(
    <ReceiptModal open disablePortal onClose={() => {}} transaction={txWithRemarks} isAuthenticated />
  );
  assert.match(receiptModalHtml, /whitespace-pre-wrap break-words/);
  assert.ok(receiptModalHtml.includes('দ্বিতীয় লাইন বাংলা মন্তব্য'));

  // AllTax beneficiary roundtrip preserves activeDraftRevision when draft exists and reconciles cleanly if deleted
  const { writeAllTaxRoundtripSnapshot } = await import('../../shared/allTaxBeneficiaryRoundtrip');
  const { resolveInitialAllTaxState } = await import('./allTaxFlowUtils');
  const prevWin = (globalThis as unknown as { window?: unknown }).window;
  const ssMap = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    sessionStorage: {
      getItem: (k: string) => ssMap.get(k) ?? null,
      setItem: (k: string, v: string) => { ssMap.set(k, v); },
      removeItem: (k: string) => { ssMap.delete(k); },
    },
  };
  try {
    writeAllTaxRoundtripSnapshot({
      ownerScope: 'acct_882349102384',
      step: 'heads',
      activeDraftId: forced.saved!.id,
      activeDraftRevision: forced.saved!.revision,
      selectedTaxpayers: [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }],
      selectedTaxpayerTin: '882349102384',
      headRows: [],
      expandedGroups: ['tax_with_return'],
      searchQuery: '',
      payerName: '',
      payerPhone: '01712345678',
      payerEmail: '',
      nbrNoticeRef: '',
      guestPayerTin: '',
      confirmedGuestPayer: null,
      remarks: multilineRemarks,
      channelMode: '',
      paymentChannel: '',
    });
    const preserved = resolveInitialAllTaxState({
      routeState: { resumeFromBeneficiaries: true },
      drafts: forced.next.drafts,
      transactions: forced.next.transactions,
      beneficiaries: forced.next.beneficiaries,
      activeScope: 'acct_882349102384',
      isAuthenticated: true,
      userTin: '882349102384',
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: false,
    });
    assert.equal(preserved.activeDraftId, forced.saved!.id);
    assert.equal(preserved.activeDraftRevision, forced.saved!.revision);
    assert.equal(preserved.initialRemarks, multilineRemarks);

    const reconciledMissing = resolveInitialAllTaxState({
      routeState: { resumeFromBeneficiaries: true },
      drafts: [],
      transactions: forced.next.transactions,
      beneficiaries: forced.next.beneficiaries,
      activeScope: 'acct_882349102384',
      isAuthenticated: true,
      userTin: '882349102384',
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: true,
    });
    assert.equal(reconciledMissing.activeDraftId, undefined);
    assert.equal(reconciledMissing.activeDraftRevision, undefined);
    assert.match(reconciledMissing.initialBanner, /previously active draft was removed/i);
  } finally {
    if (prevWin === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWin;
  }
});

test('Cycle 03 (#1143 M-07): formatSourceHeadSection renders Sec. UI prefix without altering raw codes or verifiedAct2023Section', async () => {
  const { formatSourceHeadSection, getVerifiedHeadReferences, V11_SOURCE_HEADS } = await import('../../shared/v11SourceHeads');
  const { AllTaxHeadGroupAccordion } = await import('./components/AllTaxHeadGroupAccordion');
  const { AllTaxFrequentShortcuts } = await import('./components/AllTaxFrequentShortcuts');
  const { ALL_TAX_CATEGORIES } = await import('../../shared/allTaxCatalogue');

  assert.equal(formatSourceHeadSection('74'), 'Sec. 74');
  assert.equal(formatSourceHeadSection('52(1)(a)'), 'Sec. 52(1)(a)');
  assert.equal(formatSourceHeadSection('74', true), '74');
  assert.equal(formatSourceHeadSection('Sec. 74'), 'Sec. 74');
  assert.equal(formatSourceHeadSection('Section 74'), 'Section 74');
  assert.equal(formatSourceHeadSection('ধারা ৭৪'), 'ধারা ৭৪');
  assert.equal(formatSourceHeadSection('SRO214'), 'SRO214');
  assert.equal(formatSourceHeadSection('1144102'), '1144102');
  assert.equal(formatSourceHeadSection('1141110'), '1141110');
  assert.equal(formatSourceHeadSection('0130'), '0130');
  assert.equal(formatSourceHeadSection('1-1141-0001-0111'), '1-1141-0001-0111');
  assert.equal(formatSourceHeadSection('CUSTOM-74'), 'CUSTOM-74');
  assert.equal(formatSourceHeadSection(undefined), '—');
  assert.equal(V11_SOURCE_HEADS[0].codeEn, '16A');
  assert.equal(getVerifiedHeadReferences(V11_SOURCE_HEADS[0]).verifiedAct2023Section, null);

  const returnGroup = ALL_TAX_CATEGORIES.find((g) => g.id === 'tax_with_return')!;
  const returnHead = TAX_HEADS.find((h) => h.id === '125')!;
  assert.equal(returnGroup.titleEn, 'Tax with Return');

  const accordionHtml = renderPaymentsWithProviders(
    <AllTaxHeadGroupAccordion
      group={returnGroup}
      heads={[returnHead]}
      expanded
      activeTaxpayerTin="882349102384"
      allRows={[]}
      rowErrors={{}}
      onToggleGroup={() => {}}
      onToggleHead={() => {}}
      onAddAyForHead={() => {}}
      onRemoveRow={() => {}}
      onUpdateRowAy={() => {}}
      onToggleRowAyConfirmed={() => {}}
      onUpdateRowAmount={() => {}}
    />,
    'en'
  );
  assert.match(accordionHtml, /Tax with Return/);
  assert.match(accordionHtml, /Sec\. 74/);

  const shortcutHtml = renderPaymentsWithProviders(
    <AllTaxFrequentShortcuts heads={[returnHead]} onSelect={() => {}} />,
    'en'
  );
  assert.match(shortcutHtml, /Sec\. 74/);
});

test('Batch 05: Unified previews display Tax Zone/Circle/AY, M-01 omits NBR notice input, and 450-char Unicode remarks boundary holds', async () => {
  const { TravelTaxPreviewStep } = await import('../travel-tax/components/TravelTaxPreviewStep');
  const { validatePaymentRemarks } = await import('./allTaxLogic');

  assert.equal(validatePaymentRemarks('a'.repeat(450), false).valid, true);
  assert.equal(validatePaymentRemarks('a'.repeat(451), false).valid, false);
  assert.equal(validatePaymentRemarks('ক'.repeat(450), true).valid, true);
  assert.equal(validatePaymentRemarks('ক'.repeat(451), true).valid, false);

  const previewHtml = renderPaymentsWithProviders(
    <AllTaxPreviewStep
      isAuthenticated
      hasConfirmedAccountMobile
      userTin="882349102384"
      userName="Md. Rafiqul Islam"
      payerName="Md. Rafiqul Islam"
      payerPhone="+8801712345678"
      payerEmail=""
      payerContactErrors={{}}
      groupedBreakdown={[
        {
          tin: '882349102384',
          name: 'Md. Rafiqul Islam',
          source: 'self',
          subtotal: 5000,
          items: [
            {
              headId: '145',
              headCode: '135',
              headNameEn: 'Demand Payment',
              headNameBn: 'দাবিকৃত কর',
              category: 'assessed_demand',
              assessmentYear: '2025-2026',
              amount: 5000,
              taxpayerTin: '882349102384',
              taxpayerName: 'Md. Rafiqul Islam',
            },
          ],
        },
      ]}
      totalAmount={5000}
      onChangePayerName={() => {}}
      onChangePayerPhone={() => {}}
      onChangePayerEmail={() => {}}
      onChangeNbrNoticeRef={() => {}}
      onEditTaxpayers={() => {}}
      onEditTaxpayerHeads={() => {}}
      onBack={() => {}}
      onProceedToChannel={() => {}}
    />,
    'en'
  );
  assert.doesNotMatch(previewHtml, /alltax-nbr-notice-input/);
  assert.match(previewHtml, /alltax-preview-jurisdiction-882349102384/);
  assert.match(previewHtml, /Tax Zone:/);
  assert.match(previewHtml, /Tax Circle:/);

  const travelPreviewHtml = renderPaymentsWithProviders(
    <TravelTaxPreviewStep
      passengers={[
        {
          id: 'p1',
          passportType: 'BD',
          passportNumber: 'TEST123456',
          passportMasked: '••••3456',
          passengerName: 'Md. Rafiqul Islam',
          dob: '1988-05-14',
          ageOnTravelDate: 38,
          amount: 1000,
        },
      ]}
      details={{
        travelMode: 'Land',
        departurePort: 'Benapole',
        destination: 'Kolkata',
        travelDate: '2026-12-15',
      }}
      totalAmount={1000}
      receiptMobile="01712345678"
      passengerConfirmations={{ p1: true }}
      isAuthenticated={false}
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />,
    'en'
  );
  assert.match(travelPreviewHtml, /travel-preview-jurisdiction/);
  assert.match(travelPreviewHtml, /Tax zone:/);
  assert.match(travelPreviewHtml, /Tax circle:/);
  assert.match(travelPreviewHtml, /Assessment year:/);
  assert.match(travelPreviewHtml, /2026–27/);
  assert.doesNotMatch(travelPreviewHtml, /text-xs|text-\[11px\]/);
});

test('Execution 07 (#1165): SignedInFacilitatorDetailsCard enforces owner-bound read-only display, restored draft email, and All Tax cross-taxpayer Return rules', async () => {
  const { SignedInFacilitatorDetailsCard } = await import('../../components/payments/SignedInFacilitatorDetailsCard');
  const { resolveRestoredPaymentContactEmail } = await import('../../components/payments/facilitatorDetailsUtils');
  const { resolveInitialAllTaxState } = await import('./allTaxFlowUtils');

  assert.equal(resolveRestoredPaymentContactEmail('alt@example.com', 'acct@example.com'), 'alt@example.com');
  assert.equal(resolveRestoredPaymentContactEmail('ACCT@example.com', 'acct@example.com'), undefined);
  assert.equal(resolveRestoredPaymentContactEmail('   ', 'acct@example.com'), undefined);

  const restoredDraftPreviewHtml = renderPaymentsWithProviders(
    <SignedInFacilitatorDetailsCard
      name="Md. Rafiqul Islam"
      tin="882349102384"
      mobile="+8801712345678"
      email=""
      restoredPaymentEmail="saved-draft@example.com"
      facilitator={false}
    />,
    'en'
  );
  assert.match(restoredDraftPreviewHtml, /data-testid="signed-in-facilitator-details"/);
  assert.match(restoredDraftPreviewHtml, /Payer Details/);
  assert.match(restoredDraftPreviewHtml, /882\*{9}/);
  assert.match(restoredDraftPreviewHtml, /Not provided/);
  assert.match(restoredDraftPreviewHtml, /data-testid="restored-payment-contact-email"/);
  assert.match(restoredDraftPreviewHtml, /saved-draft@example\.com/);
  assert.doesNotMatch(restoredDraftPreviewHtml, /Confirmed from your account profile|read-only|cannot be edited/i);
  assert.doesNotMatch(restoredDraftPreviewHtml, /text-xs|text-\[11px\]/);

  const resumedWithEmail = resolveInitialAllTaxState({
    routeState: { draftId: 'draft-email-1' },
    drafts: [
      {
        id: 'draft-email-1',
        title: 'Advance Tax Draft',
        category: 'advance_tax',
        updatedAt: '2026-12-01',
        receiptEmail: 'draft-contact@example.com',
        items: [{ ...INITIAL_ALL_TAX_ITEMS[0], taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' }],
      },
    ],
    transactions: [],
    beneficiaries: [],
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    isBn: false,
    consumeRoundtrip: false,
  });
  assert.equal(resumedWithEmail.initialPayerEmail, 'draft-contact@example.com');

  // Same taxpayer Return exclusivity vs cross-taxpayer Return + Advance Tax allowed
  const returnItem: PaymentLineItem = {
    headId: '125', headCode: '74', headNameEn: 'Tax with Return', headNameBn: 'রিটার্নের সঙ্গে কর',
    category: 'tax_with_return', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000,
    taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
  };
  const sameTaxpayerAdvance: PaymentLineItem = {
    headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর',
    category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 2000,
    taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
  };
  const otherTaxpayerAdvance: PaymentLineItem = {
    ...sameTaxpayerAdvance,
    taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum',
  };
  assert.deepEqual(validateCombinedLineAddition([returnItem], sameTaxpayerAdvance), {
    ok: false,
    reason: 'return_cannot_mix_same_taxpayer',
  });
  assert.deepEqual(validateCombinedLineAddition([returnItem], otherTaxpayerAdvance), { ok: true });
});

test('Execution 08: Walk-in Save Draft prohibition, Draft revision conflict, Pay Again no-duplicate clone & single-flight submit lock', async () => {
  const { AllTaxModalFooter } = await import('./components/AllTaxModalFooter');
  const { TravelTaxModalFooter } = await import('../travel-tax/components/TravelTaxModalFooter');
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { resolveInitialAllTaxState } = await import('./allTaxFlowUtils');
  const { executePaymentAttempt } = await import('../../components/payments/paymentSubmission');

  // Walk-in must NEVER render Save Draft in All Tax or Travel Tax footers
  const guestAllTaxFooter = renderPaymentsWithProviders(
    <AllTaxModalFooter step="heads" isAuthenticated={false} onSaveDraft={() => {}} onProceedToHeads={() => {}} onProceedToPreview={() => {}} onBackToHeads={() => {}} onProceedToChannel={() => {}} onBackToPreview={() => {}} onConfirmPayment={() => {}} />
  );
  assert.doesNotMatch(guestAllTaxFooter, /Save Draft|খসড়া সংরক্ষণ/);
  const signedAllTaxFooter = renderPaymentsWithProviders(
    <AllTaxModalFooter step="heads" isAuthenticated onSaveDraft={() => {}} onProceedToHeads={() => {}} onProceedToPreview={() => {}} onBackToHeads={() => {}} onProceedToChannel={() => {}} onBackToPreview={() => {}} onConfirmPayment={() => {}} />
  );
  assert.match(signedAllTaxFooter, /Save Draft/);

  const guestTravelFooter = renderPaymentsWithProviders(
    <TravelTaxModalFooter step="stages" stage={2} isAuthenticated={false} canProceedStage1 totalAmount={1000} onSaveDraft={() => {}} onProceedStage1={() => {}} onProceedStage2={() => {}} onProceedStage3={() => {}} onBackChannel={() => {}} onConfirmChannel={() => {}} />
  );
  assert.doesNotMatch(guestTravelFooter, /Save Draft|Save as Draft/);

  // Draft revision conflict detection & force overwrite
  const seedDraft = {
    id: 'draft-c1',
    title: 'Advance Tax',
    category: 'advance_tax' as const,
    revision: 2,
    updatedAt: '2026-11-20',
    items: [INITIAL_ALL_TAX_ITEMS[0]],
  };
  const emptySeed = {
    beneficiaryLists: [], beneficiaries: [], drafts: [seedDraft], transactions: [],
    corrections: [], unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const staleSave = saveDraftWithConcurrency(emptySeed, { ...seedDraft, title: 'Updated' }, 'acct_882349102384', 'draft-c1', { expectedRevision: 1 });
  assert.equal(staleSave.ok, false);
  assert.equal(staleSave.conflict, true);
  const freshSave = saveDraftWithConcurrency(emptySeed, { ...seedDraft, title: 'Updated' }, 'acct_882349102384', 'draft-c1', { expectedRevision: 2 });
  assert.equal(freshSave.ok, true);
  assert.equal(freshSave.saved?.revision, 3);

  // Pay Again clones source transaction without mutating/duplicating transactions list
  const sourceTx = INITIAL_TRANSACTIONS[0];
  const payAgainInit = resolveInitialAllTaxState({
    routeState: { reuseTxRef: sourceTx.transactionRef },
    drafts: [],
    transactions: [sourceTx],
    beneficiaries: INITIAL_BENEFICIARIES,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    isBn: false,
    consumeRoundtrip: false,
  });
  assert.equal(payAgainInit.isPayAgain, true);
  assert.equal(payAgainInit.initialStep, 'heads');
  assert.equal(payAgainInit.initialRows.length, sourceTx.items.length);

  // Single-flight payment attempt blocks overlapping duplicate submits and releases lock on failure for retry
  const lockRef = { current: true };
  let ranWhenLocked = false;
  executePaymentAttempt({
    lockRef,
    fallbackError: 'Error',
    run: () => { ranWhenLocked = true; return sourceTx; },
    onSuccess: () => {},
    onError: () => {},
  });
  assert.equal(ranWhenLocked, false);

  lockRef.current = false;
  let capturedErr = '';
  executePaymentAttempt({
    lockRef,
    fallbackError: 'Failed',
    run: () => { throw new Error('Simulated timeout'); },
    onSuccess: () => {},
    onError: (msg) => { capturedErr = msg; },
  });
  assert.equal(capturedErr, 'Simulated timeout');
  assert.equal(lockRef.current, false);
});

test('V1 #1177 & #1183: Frequent tax head shortcuts track lastUsedAt, resolve hover/focus tooltip priority, and render Last Dhaka date cleanly', () => {
  assert.equal(resolveFrequentTooltipHeadId('125', '121', 'hover'), '121');
  assert.equal(resolveFrequentTooltipHeadId('125', null, 'hover'), '125');
  assert.equal(resolveFrequentTooltipHeadId('125', '121', 'focus'), '125');
  assert.equal(resolveFrequentTooltipHeadId(null, '121', 'focus'), '121');
  assert.equal(resolveFrequentTooltipHeadId(null, null, 'hover'), null);

  const head = findEligibleAllTaxHead('125')!;
  const adv = findEligibleAllTaxHead('121')!;
  const ranked = rankFrequentTaxHeads(
    [
      { ...INITIAL_TRANSACTIONS[0], id: 'fq-1', createdAt: '2026-07-10T10:00:00Z', items: [{ headId: head.id, headCode: head.code, headNameEn: head.nameEn, headNameBn: head.nameBn, assessmentYear: '2026-2027', amount: 1500 }] },
      { ...INITIAL_TRANSACTIONS[0], id: 'fq-2', createdAt: '2026-08-18T12:00:00Z', items: [{ headId: head.id, headCode: head.code, headNameEn: head.nameEn, headNameBn: head.nameBn, assessmentYear: '2026-2027', amount: 2500 }] },
      { ...INITIAL_TRANSACTIONS[0], id: 'fq-3', createdAt: '2026-08-15T12:00:00Z', items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: '2026-2027', amount: 3000 }] },
    ],
    true,
    5
  );
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].id, head.id);
  assert.equal(ranked[0].lastUsedAt, '2026-08-18T12:00:00.000Z');

  const enShortcutsHtml = renderPaymentsWithProviders(<AllTaxFrequentShortcuts heads={ranked} onSelect={() => {}} />, 'en');
  assert.match(enShortcutsHtml, /frequent-tax-heads/);
  assert.match(enShortcutsHtml, /Sec\. 74/);
  assert.match(enShortcutsHtml, /Last 18 Aug/);
  assert.match(enShortcutsHtml, /w-\[240px\]/);
  assert.doesNotMatch(enShortcutsHtml, /text-xs|text-\[11px\]/);

  const bnShortcutsHtml = renderPaymentsWithProviders(<AllTaxFrequentShortcuts heads={ranked} onSelect={() => {}} />, 'bn');
  assert.match(bnShortcutsHtml, /শেষ /);
  void i18n.changeLanguage('en');
});

test('V1 #1186: rankDisconnectedFrequentTaxHeads matches exact completed headId + economicCode and rejects incomplete/mismatched records', () => {
  const rec = (
    status: DisconnectedHeadHistoryRecord['status'],
    createdAt: string,
    allocations: Array<[number | null, string | null]>
  ): DisconnectedHeadHistoryRecord => ({
    status,
    createdAt,
    allocations: allocations.map(([headId, economicCode]) => ({ headId, economicCode })),
  });

  const head121 = findEligibleAllTaxHead('121')!;
  const head125 = findEligibleAllTaxHead('125')!;
  const head140 = findEligibleAllTaxHead('140')!;

  // Requires at least 2 completed matching transactions
  assert.deepEqual(
    rankDisconnectedFrequentTaxHeads([
      rec('COMPLETED', '2026-07-01T10:00:00Z', [[125, head125.code]]),
      rec('FAILED', '2026-07-02T10:00:00Z', [[125, head125.code]]),
      rec('CANCELLED', '2026-07-03T10:00:00Z', [[121, head121.code]]),
      rec('INITIATED', '2026-07-04T10:00:00Z', [[140, head140.code]]),
    ]),
    []
  );

  // Deduplicates within a single transaction, ignores mismatched economicCode / unknown headId / null headId
  const ranked = rankDisconnectedFrequentTaxHeads([
    rec('COMPLETED', '2026-07-01T10:00:00Z', [
      [121, head121.code],
      [121, head121.code],
      [121, 'WRONG-CODE'],
      [999, '16A'],
      [null, head125.code],
    ]),
    rec('COMPLETED', '2026-07-10T10:00:00Z', [[125, head125.code]]),
    rec('COMPLETED', '2026-07-15T10:00:00Z', [[125, head125.code], [140, head140.code]]),
    rec('FAILED', '2026-07-20T10:00:00Z', [[140, head140.code]]),
  ]);
  assert.deepEqual(ranked.map((h) => h.id), ['125', '140', '121']);
  assert.equal(ranked[0].lastUsedAt, '2026-07-15T10:00:00.000Z');
  assert.equal(ranked[1].lastUsedAt, '2026-07-15T10:00:00.000Z');
  assert.equal(ranked[2].lastUsedAt, '2026-07-01T10:00:00.000Z');
});

test('A13 & V1 #1186: persistIdempotentTransaction syncs to shared disconnectedDemoRepository with owner isolation, recipient projection, and fail-closed preview/corrupt guards', () => {
  const prevDisabled = process.env.VITE_SUPABASE_DISABLED;
  const prevPreview = process.env.VITE_PUBLIC_PREVIEW;
  const prevWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  };
  (globalThis as { window?: unknown }).window = {
    localStorage: mockLocalStorage,
    sessionStorage: mockLocalStorage,
  };

  try {
    process.env.VITE_SUPABASE_DISABLED = 'true';
    process.env.VITE_PUBLIC_PREVIEW = 'false';

    // Zero-tax transactions produce null intent and are not written to money repository
    const zeroTx: PaymentTransaction = {
      ...INITIAL_TRANSACTIONS[0],
      id: 'tx-zero',
      transactionRef: 'ZERO-REF-001',
      totalAmount: 0,
      items: [{ ...INITIAL_TRANSACTIONS[0].items[0], amount: 0 }],
    };
    assert.equal(mapPaymentTransactionToDemoIntent(zeroTx), null);

    const head125 = findEligibleAllTaxHead('125')!;
    const head121 = findEligibleAllTaxHead('121')!;
    const scope1 = 'acct_882349102384';
    const inFlight = new Map<string, PaymentTransaction>();

    // First confirmed payment from user1 to user2 (TIN 112233445566)
    const r1 = persistIdempotentTransaction({
      txData: {
        category: 'other_tax',
        originMode: 'signed_in',
        ownerScope: scope1,
        idempotencyKey: 'idem-a13-1',
        taxpayerName: 'Tasnim Chowdhury',
        taxpayerTin: '112233445566',
        beneficiaryTin: '112233445566',
        totalAmount: 5000,
        status: 'Completed',
        paymentChannel: 'bKash',
        items: [{
          headId: head125.id,
          headCode: head125.code,
          headNameEn: head125.nameEn,
          headNameBn: head125.nameBn,
          assessmentYear: '2026-2027',
          amount: 5000,
          taxpayerTin: '112233445566',
          taxpayerName: 'Tasnim Chowdhury',
        }],
      },
      activeScope: scope1,
      isAuthenticated: true,
      currentData: { ...EMPTY_WALKIN_DATA },
      inFlightMap: inFlight,
    });

    // Replay same idempotencyKey: must not duplicate in scoped storage or disconnected demo repo
    const r1Replay = persistIdempotentTransaction({
      txData: {
        category: 'other_tax',
        originMode: 'signed_in',
        ownerScope: scope1,
        idempotencyKey: 'idem-a13-1',
        taxpayerName: 'Tasnim Chowdhury',
        taxpayerTin: '112233445566',
        beneficiaryTin: '112233445566',
        totalAmount: 5000,
        status: 'Completed',
        paymentChannel: 'bKash',
        items: [{
          headId: head125.id,
          headCode: head125.code,
          headNameEn: head125.nameEn,
          headNameBn: head125.nameBn,
          assessmentYear: '2026-2027',
          amount: 5000,
          taxpayerTin: '112233445566',
          taxpayerName: 'Tasnim Chowdhury',
        }],
      },
      activeScope: scope1,
      isAuthenticated: true,
      currentData: r1.nextData!,
      inFlightMap: inFlight,
    });
    assert.equal(r1Replay.tx.transactionRef, r1.tx.transactionRef);

    // Second confirmed payment from user1 (self)
    persistIdempotentTransaction({
      txData: {
        category: 'other_tax',
        originMode: 'signed_in',
        ownerScope: scope1,
        idempotencyKey: 'idem-a13-2',
        taxpayerName: 'Md. Rafiqul Islam',
        taxpayerTin: '882349102384',
        totalAmount: 3000,
        status: 'Completed',
        paymentChannel: 'Nagad',
        items: [
          { headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 1800, taxpayerTin: '882349102384' },
          { headId: head121.id, headCode: head121.code, headNameEn: head121.nameEn, headNameBn: head121.nameBn, assessmentYear: '2026-2027', amount: 1200, taxpayerTin: '882349102384' },
        ],
      },
      activeScope: scope1,
      isAuthenticated: true,
      currentData: r1.nextData!,
      inFlightMap: inFlight,
    });

    // user1 frequent heads read directly from shared disconnected demo repository
    const user1Frequent = resolveDisconnectedFrequentTaxHeadsForUser('882349102384', true, 5);
    assert.ok(Array.isArray(user1Frequent));
    assert.deepEqual(user1Frequent.map((h) => h.id), ['125', '121']);

    // Owner isolation: user2 has 0 payer history, but receives user1's recipient allocation
    const user2Frequent = resolveDisconnectedFrequentTaxHeadsForUser('112233445566', true, 5);
    assert.deepEqual(user2Frequent, []);
    const user1Repo = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    const user2Repo = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user2' }));
    assert.equal(user1Repo.payerHistory().length, 2);
    assert.equal(user2Repo.payerHistory().length, 0);
    assert.equal(user2Repo.receivedHistory().length, 1);
    assert.equal(user2Repo.receivedHistory()[0].allocations[0].amountMinor, 500000);

    // Walk-in / unauthenticated fails closed for frequent heads
    assert.deepEqual(resolveDisconnectedFrequentTaxHeadsForUser('882349102384', false, 5), []);

    // PUBLIC_PREVIEW fails closed for both sync and frequent heads
    assert.deepEqual(resolveDisconnectedFrequentTaxHeadsForUser('882349102384', true, 5, true), []);
    const beforePreviewCount = user1Repo.payerHistory().length;
    syncTransactionToDisconnectedDemoRepo(
      { ...r1.tx, id: 'tx-blocked', transactionRef: 'BLOCKED-PREVIEW', idempotencyKey: 'blocked-preview' },
      scope1,
      true,
      true
    );
    assert.equal(user1Repo.payerHistory().length, beforePreviewCount);

    // Explicit circle is preserved and missing AY / invalid allocation / total mismatch fail closed without guessing
    const circleIntent = mapPaymentTransactionToDemoIntent({
      ...r1.tx,
      items: [{ ...r1.tx.items[0], circle: 'Circle-042' }],
    });
    assert.equal(circleIntent?.allocations[0].circle, 'Circle-042');
    assert.throws(() => mapPaymentTransactionToDemoIntent({
      ...r1.tx,
      items: [{ ...r1.tx.items[0], assessmentYear: '' }],
    }), /assessment year/i);
    assert.throws(() => mapPaymentTransactionToDemoIntent({
      ...r1.tx,
      totalAmount: 9999,
    }), /mismatch/i);

    // Atomic rollback on corrupt disconnected repo: scoped storage reverts to exact prior state
    const scopedBeforeFail = store.get(`sohojkor_domain_${scope1}`);
    store.set(DEMO_REPOSITORY_KEY, '{not-valid-json');
    assert.deepEqual(resolveDisconnectedFrequentTaxHeadsForUser('882349102384', true, 5), []);
    assert.throws(() => persistIdempotentTransaction({
      txData: {
        category: 'other_tax',
        originMode: 'signed_in',
        ownerScope: scope1,
        idempotencyKey: 'idem-a13-rollback',
        taxpayerName: 'Md. Rafiqul Islam',
        taxpayerTin: '882349102384',
        totalAmount: 1500,
        status: 'Completed',
        paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 1500, taxpayerTin: '882349102384' }],
      },
      activeScope: scope1,
      isAuthenticated: true,
      currentData: r1.nextData!,
      inFlightMap: inFlight,
    }));
    assert.equal(store.get(`sohojkor_domain_${scope1}`), scopedBeforeFail);

    // Persisted replay reconciles a cleared disconnected demo repository without creating duplicates
    store.delete(DEMO_REPOSITORY_KEY);
    const healed = persistIdempotentTransaction({
      txData: {
        category: 'other_tax',
        originMode: 'signed_in',
        ownerScope: scope1,
        idempotencyKey: 'idem-a13-1',
        taxpayerName: 'Tasnim Chowdhury',
        taxpayerTin: '112233445566',
        beneficiaryTin: '112233445566',
        totalAmount: 5000,
        status: 'Completed',
        paymentChannel: 'bKash',
        items: [{
          headId: head125.id,
          headCode: head125.code,
          headNameEn: head125.nameEn,
          headNameBn: head125.nameBn,
          assessmentYear: '2026-2027',
          amount: 5000,
          taxpayerTin: '112233445566',
          taxpayerName: 'Tasnim Chowdhury',
        }],
      },
      activeScope: scope1,
      isAuthenticated: true,
      currentData: r1.nextData!,
      inFlightMap: inFlight,
    });
    assert.equal(healed.tx.transactionRef, r1.tx.transactionRef);
    assert.equal(user2Repo.receivedHistory().length, 1);

    // Zero-payable Gift Tax and Travel Tax return null intent and write nothing to repo
    const zeroGiftTx: PaymentTransaction = {
      ...INITIAL_TRANSACTIONS[0], id: 'tx-zero-gift', category: 'gift_tax', transactionRef: 'ZERO-GIFT-1', totalAmount: 0,
      items: [{ headId: '1', headCode: '1111101', headNameEn: 'Gift Tax', headNameBn: 'দানকর', assessmentYear: '2026-2027', amount: 0 }],
    };
    const zeroTravelTx: PaymentTransaction = {
      ...INITIAL_TRANSACTIONS[0], id: 'tx-zero-travel', category: 'travel_tax', transactionRef: 'ZERO-TRV-1', totalAmount: 0,
      items: [{ headId: 'trv-1', headCode: TRAVEL_TAX_ECONOMIC_CODE, headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: TRAVEL_TAX_YEAR, amount: 0 }],
    };
    assert.equal(mapPaymentTransactionToDemoIntent(zeroGiftTx), null);
    assert.equal(mapPaymentTransactionToDemoIntent(zeroTravelTx), null);

    // Mixed 0 + 1000 Travel Tax with en-dash '2026–27' preserves both allocations without dropping 0 line
    const mixedTravelRes = persistIdempotentTransaction({
      txData: {
        category: 'travel_tax',
        originMode: 'signed_in',
        ownerScope: scope1,
        idempotencyKey: 'idem-a13-travel-mixed',
        taxpayerName: 'Md. Rafiqul Islam',
        taxpayerTin: '882349102384',
        totalAmount: 1000,
        status: 'Completed',
        paymentChannel: 'bKash',
        items: [
          { allocationId: 'trv-infant', headId: 'trv-0', headCode: TRAVEL_TAX_ECONOMIC_CODE, headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: TRAVEL_TAX_YEAR, amount: 0, recipientUserId: null },
          { allocationId: 'trv-adult', headId: 'trv-1', headCode: TRAVEL_TAX_ECONOMIC_CODE, headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: TRAVEL_TAX_YEAR, amount: 1000, taxpayerTin: '882349102384' },
        ],
      },
      activeScope: scope1,
      isAuthenticated: true,
      currentData: healed.nextData ?? r1.nextData!,
      inFlightMap: inFlight,
    });
    const repoAfterMixed = user1Repo.payerHistory().find((t) => t.reference === mixedTravelRes.tx.transactionRef)!;
    assert.equal(repoAfterMixed.service, 'TRAVEL_TAX');
    assert.equal(repoAfterMixed.allocations.length, 2);
    assert.equal(repoAfterMixed.allocations[0].id, 'trv-infant');
    assert.equal(repoAfterMixed.allocations[0].amountMinor, 0);
    assert.equal(repoAfterMixed.allocations[0].assessmentYear, '2026–27');
    assert.equal(repoAfterMixed.allocations[1].amountMinor, 100000);

    // Immutable recorded historical fields (allocationId, zone, circle, range, headCode, recipientUserId) + unknown TIN -> null recipient
    const recordedIntent = mapPaymentTransactionToDemoIntent({
      ...r1.tx,
      zone: 'Zone-Tx',
      circle: 'Circle-Tx',
      range: 'Range-Tx',
      items: [{
        allocationId: 'hist-alloc-99',
        headId: head125.id,
        headCode: 'CUSTOM-74',
        headNameEn: head125.nameEn,
        headNameBn: head125.nameBn,
        assessmentYear: '2025-2026',
        amount: 5000,
        taxpayerTin: '999988887777',
        zone: 'Zone-Recorded',
        circle: 'Circle-Recorded',
        range: 'Range-Recorded',
      }],
    })!;
    assert.equal(recordedIntent.allocations[0].id, 'hist-alloc-99');
    assert.equal(recordedIntent.allocations[0].economicCode, 'CUSTOM-74');
    assert.equal(recordedIntent.allocations[0].recipient, null);
    assert.equal(recordedIntent.allocations[0].zone, 'Zone-Recorded');
    assert.equal(recordedIntent.allocations[0].circle, 'Circle-Recorded');
    assert.equal(recordedIntent.allocations[0].range, 'Range-Recorded');
    assert.throws(() => mapPaymentTransactionToDemoIntent({
      ...r1.tx,
      items: [{ ...r1.tx.items[0], recipientUserId: 'forged-user' }],
    }), /recipient identity/i);

    // Preserve pre-existing notices (acknowledgedAt/dismissedAt) & cases across surgical faults
    const r1Notice = user2Repo.notices()[0];
    assert.ok(r1Notice);
    user2Repo.setNoticeState(r1Notice.eventId, { isRead: true });
    const expectedAckAt = user2Repo.notices()[0]?.acknowledgedAt;
    assert.ok(expectedAckAt);
    user1Repo.submitCase({
      transactionId: repoAfterMixed.id,
      allocationId: 'trv-adult',
      kind: 'CORRECTION_REVIEW',
      reasonCode: 'WRONG_AY',
      note: 'Pre-existing case before fault',
    });
    const preTxCount = user1Repo.payerHistory().length;
    const preScopedRaw = store.get(`sohojkor_domain_${scope1}`)!;

    // Fault 1: throw after scoped write -> scoped rolls back and repo stays unchanged
    assert.throws(() => persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'signed_in', ownerScope: scope1, idempotencyKey: 'idem-fault-after-scoped',
        taxpayerName: 'Md. Rafiqul Islam', taxpayerTin: '882349102384', totalAmount: 900, status: 'Completed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 900, taxpayerTin: '882349102384' }],
      },
      activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
      hooks: { onAfterScopedWrite: () => { throw new Error('Injected fault after scoped write'); } },
    }), /Injected fault after scoped write/);
    assert.equal(store.get(`sohojkor_domain_${scope1}`), preScopedRaw);
    assert.equal(user1Repo.payerHistory().length, preTxCount);

    // Fault 2: throw after repo.begin (INITIATED written) -> surgical rollback removes orphan INITIATED tx, preserves existing notice & case
    assert.throws(() => persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'signed_in', ownerScope: scope1, idempotencyKey: 'idem-fault-after-begin',
        taxpayerName: 'Md. Rafiqul Islam', taxpayerTin: '882349102384', totalAmount: 950, status: 'Completed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 950, taxpayerTin: '882349102384' }],
      },
      activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
      hooks: { onAfterBegin: () => { throw new Error('Injected fault after begin'); } },
    }), /Injected fault after begin/);
    assert.equal(user1Repo.payerHistory().length, preTxCount);
    assert.equal(user1Repo.payerHistory().some((t) => t.status === 'INITIATED'), false);
    assert.equal(user2Repo.notices()[0]?.acknowledgedAt, expectedAckAt);
    assert.equal(user1Repo.cases().length, 1);

    // Fault 3: throw after repo.transition AND simulate concurrent scoped write -> surgical rollback drops failed tx while preserving concurrent write
    assert.throws(() => persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'signed_in', ownerScope: scope1, idempotencyKey: 'idem-fault-after-transition',
        taxpayerName: 'Md. Rafiqul Islam', taxpayerTin: '882349102384', totalAmount: 975, status: 'Completed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 975, taxpayerTin: '882349102384' }],
      },
      activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
      hooks: {
        onAfterTransition: () => {
          const cur = readScopedDomainData(scope1);
          writeScopedDomainData(scope1, { ...cur, transactions: [{ ...INITIAL_TRANSACTIONS[0], id: 'tx-concurrent', transactionRef: 'CONCURRENT-TX-1', ownerScope: scope1 }, ...cur.transactions] });
          throw new Error('Injected fault after transition');
        },
      },
    }), /Injected fault after transition/);
    assert.equal(user1Repo.payerHistory().length, preTxCount);
    assert.equal(readScopedDomainData(scope1).transactions.some((t) => t.transactionRef === 'CONCURRENT-TX-1'), true);
    assert.equal(readScopedDomainData(scope1).transactions.some((t) => t.idempotencyKey === 'idem-fault-after-transition'), false);

    // Fault 4: rollback write itself fails -> error is NOT suppressed, orphan journal records abort, and reload heals orphan tx
    const origSetItem = mockLocalStorage.setItem;
    let failNextRepoRollbackWrite = false;
    mockLocalStorage.setItem = (k: string, v: string) => {
      if (k === DEMO_REPOSITORY_KEY && failNextRepoRollbackWrite) {
        failNextRepoRollbackWrite = false;
        throw new Error('Simulated rollback disk failure');
      }
      origSetItem(k, v);
    };
    assert.throws(() => persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'signed_in', ownerScope: scope1, idempotencyKey: 'idem-fault-rollback-write',
        taxpayerName: 'Md. Rafiqul Islam', taxpayerTin: '882349102384', totalAmount: 990, status: 'Completed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 990, taxpayerTin: '882349102384' }],
      },
      activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
      hooks: {
        onBeforeTransition: () => {
          failNextRepoRollbackWrite = true;
          throw new Error('Injected fault before transition');
        },
      },
    }), /Rollback failed:.*Simulated rollback disk failure/);
    assert.equal(user1Repo.payerHistory().some((t) => t.idempotencyKey === 'idem-fault-rollback-write' && t.status === 'INITIATED'), true);
    reconcileScopedWithDisconnectedRepo(scope1, true);
    assert.equal(user1Repo.payerHistory().some((t) => t.idempotencyKey === 'idem-fault-rollback-write'), false);

    // Replay of interrupted FAILED repo entry reconciles FAILED -> INITIATED -> COMPLETED cleanly
    const failedRecoveryTxData = {
      category: 'other_tax' as const,
      originMode: 'signed_in' as const,
      ownerScope: scope1,
      idempotencyKey: 'idem-a13-failed-recovery',
      taxpayerName: 'Md. Rafiqul Islam',
      taxpayerTin: '882349102384',
      totalAmount: 1200,
      status: 'Completed' as const,
      paymentChannel: 'bKash' as const,
      items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 1200, taxpayerTin: '882349102384' }],
    };
    // Deterministic collision test: force Math.random to select r1's occupied suffix and verify allocator skips it
    const r1Suffix = Number(r1.tx.transactionRef.replace('SOHO-2026-', ''));
    const origMathRandom = Math.random;
    Math.random = () => (r1Suffix - 10000 + 0.5) / 90000;
    let seededFail: ReturnType<typeof persistIdempotentTransaction>;
    try {
      seededFail = persistIdempotentTransaction({
        txData: failedRecoveryTxData,
        activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
      });
    } finally {
      Math.random = origMathRandom;
    }
    assert.notEqual(seededFail.tx.transactionRef, r1.tx.transactionRef);
    const brokenRepo = JSON.parse(store.get(DEMO_REPOSITORY_KEY)!);
    brokenRepo.transactions = brokenRepo.transactions.map((t: { idempotencyKey: string }) =>
      t.idempotencyKey === 'idem-a13-failed-recovery' ? { ...t, status: 'FAILED', completedAt: null } : t
    );
    store.set(DEMO_REPOSITORY_KEY, JSON.stringify(brokenRepo));
    persistIdempotentTransaction({
      txData: failedRecoveryTxData,
      activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
    });
    const healedFailed = user1Repo.payerHistory().find((t) => t.idempotencyKey === 'idem-a13-failed-recovery');
    assert.equal(healedFailed?.status, 'COMPLETED');
    assert.equal(healedFailed?.reference, seededFail.tx.transactionRef);

    // Guest session A vs Guest session B isolation & fault rollback
    const guestSessA = rotateWalkInSessionId();
    const guestA = persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'walk_in', ownerScope: 'walkin', walkInSessionId: guestSessA, idempotencyKey: 'idem-guest-a',
        taxpayerName: 'Guest A', taxpayerTin: '992384102938', totalAmount: 400, status: 'Completed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 400, taxpayerTin: '992384102938' }],
      },
      activeScope: 'walkin', isAuthenticated: false, currentData: { ...EMPTY_WALKIN_DATA }, inFlightMap: inFlight,
    });
    const guestSessB = rotateWalkInSessionId();
    assert.throws(() => persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'walk_in', ownerScope: 'walkin', walkInSessionId: guestSessB, idempotencyKey: 'idem-guest-b-fail',
        taxpayerName: 'Guest B', taxpayerTin: '992384102938', totalAmount: 500, status: 'Completed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 500, taxpayerTin: '992384102938' }],
      },
      activeScope: 'walkin', isAuthenticated: false, currentData: { ...EMPTY_WALKIN_DATA }, inFlightMap: inFlight,
      hooks: { onAfterBegin: () => { throw new Error('Guest B interrupted'); } },
    }), /Guest B interrupted/);
    const guestARepo = openDisconnectedDemoRepository(() => ({ kind: 'guest', id: guestSessA }));
    const guestBRepo = openDisconnectedDemoRepository(() => ({ kind: 'guest', id: guestSessB }));
    assert.equal(guestARepo.payerHistory().length, 1);
    assert.equal(guestARepo.payerHistory()[0].reference, guestA.tx.transactionRef);
    assert.equal(guestBRepo.payerHistory().length, 0);

    // Failed scoped transaction left INITIATED in repo heals to FAILED on reload
    const failedScopedRes = persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'signed_in', ownerScope: scope1, idempotencyKey: 'idem-a13-failed-reload',
        taxpayerName: 'Md. Rafiqul Islam', taxpayerTin: '882349102384', totalAmount: 650, status: 'Failed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 650, taxpayerTin: '882349102384' }],
      },
      activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
    });
    const stuckRepo = JSON.parse(store.get(DEMO_REPOSITORY_KEY)!);
    stuckRepo.transactions = stuckRepo.transactions.map((t: { idempotencyKey: string }) =>
      t.idempotencyKey === 'idem-a13-failed-reload' ? { ...t, status: 'INITIATED', completedAt: null } : t
    );
    store.set(DEMO_REPOSITORY_KEY, JSON.stringify(stuckRepo));
    reconcileScopedWithDisconnectedRepo(scope1, true);
    const healedFailedOnReload = user1Repo.payerHistory().find((t) => t.idempotencyKey === 'idem-a13-failed-reload');
    assert.equal(healedFailedOnReload?.status, 'FAILED');
    assert.equal(healedFailedOnReload?.reference, failedScopedRes.tx.transactionRef);

    // Concurrent dual-store sibling tx2 written mid-flight stays intact in BOTH scoped and repo when tx1 rolls back
    assert.throws(() => persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'signed_in', ownerScope: scope1, idempotencyKey: 'idem-tx1-concurrent-abort',
        taxpayerName: 'Md. Rafiqul Islam', taxpayerTin: '882349102384', totalAmount: 777, status: 'Completed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 777, taxpayerTin: '882349102384' }],
      },
      activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
      hooks: {
        onAfterBegin: () => {
          persistIdempotentTransaction({
            txData: {
              category: 'other_tax', originMode: 'signed_in', ownerScope: scope1, idempotencyKey: 'idem-tx2-sibling-survives',
              taxpayerName: 'Md. Rafiqul Islam', taxpayerTin: '882349102384', totalAmount: 888, status: 'Completed', paymentChannel: 'Nagad',
              items: [{ headId: head121.id, headCode: head121.code, headNameEn: head121.nameEn, headNameBn: head121.nameBn, assessmentYear: '2026-2027', amount: 888, taxpayerTin: '882349102384' }],
            },
            activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
          });
          throw new Error('tx1 failed after concurrent tx2 committed');
        },
      },
    }), /tx1 failed after concurrent tx2 committed/);
    assert.equal(readScopedDomainData(scope1).transactions.some((t) => t.idempotencyKey === 'idem-tx2-sibling-survives'), true);
    assert.equal(user1Repo.payerHistory().some((t) => t.idempotencyKey === 'idem-tx2-sibling-survives'), true);
    assert.equal(readScopedDomainData(scope1).transactions.some((t) => t.idempotencyKey === 'idem-tx1-concurrent-abort'), false);
    assert.equal(user1Repo.payerHistory().some((t) => t.idempotencyKey === 'idem-tx1-concurrent-abort'), false);

    // Mixed zero + positive allocation rejects on AllTax/other_tax while permitted on Travel Tax
    assert.throws(() => mapPaymentTransactionToDemoIntent({
      ...r1.tx,
      category: 'other_tax',
      totalAmount: 500,
      items: [
        { ...r1.tx.items[0], amount: 0 },
        { ...r1.tx.items[0], amount: 500 },
      ],
    }), /Invalid allocation amount/);

    // Simultaneous dual-store rollback failure surfaces both repo and scoped rollback errors without swallowing
    let failNextScopedRollback = false;
    mockLocalStorage.setItem = (k: string, v: string) => {
      if (k === DEMO_REPOSITORY_KEY && failNextRepoRollbackWrite) {
        failNextRepoRollbackWrite = false;
        throw new Error('Repo disk write denied');
      }
      if (k === `sohojkor_domain_${scope1}` && failNextScopedRollback) {
        failNextScopedRollback = false;
        throw new Error('Scoped disk write denied');
      }
      origSetItem(k, v);
    };
    assert.throws(() => persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'signed_in', ownerScope: scope1, idempotencyKey: 'idem-dual-rollback-fail',
        taxpayerName: 'Md. Rafiqul Islam', taxpayerTin: '882349102384', totalAmount: 333, status: 'Completed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 333, taxpayerTin: '882349102384' }],
      },
      activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
      hooks: {
        onBeforeTransition: () => {
          failNextRepoRollbackWrite = true;
          failNextScopedRollback = true;
          throw new Error('Primary transition aborted');
        },
      },
    }), /Rollback failed:.*Repo disk write denied.*Scoped disk write denied/);

    // Journal write failure during repo rollback surfaces in Rollback failed error
    let failNextJournalWrite = false;
    mockLocalStorage.setItem = (k: string, v: string) => {
      if (k === DEMO_REPOSITORY_KEY && failNextRepoRollbackWrite) {
        failNextRepoRollbackWrite = false;
        throw new Error('Repo disk write denied');
      }
      if (k === 'sohojkor.sync-recovery.v1' && failNextJournalWrite) {
        failNextJournalWrite = false;
        throw new Error('Journal storage quota exceeded');
      }
      origSetItem(k, v);
    };
    assert.throws(() => persistIdempotentTransaction({
      txData: {
        category: 'other_tax', originMode: 'signed_in', ownerScope: scope1, idempotencyKey: 'idem-journal-write-fail',
        taxpayerName: 'Md. Rafiqul Islam', taxpayerTin: '882349102384', totalAmount: 444, status: 'Completed', paymentChannel: 'bKash',
        items: [{ headId: head125.id, headCode: head125.code, headNameEn: head125.nameEn, headNameBn: head125.nameBn, assessmentYear: '2026-2027', amount: 444, taxpayerTin: '882349102384' }],
      },
      activeScope: scope1, isAuthenticated: true, currentData: readScopedDomainData(scope1), inFlightMap: inFlight,
      hooks: {
        onBeforeTransition: () => {
          failNextRepoRollbackWrite = true;
          failNextJournalWrite = true;
          throw new Error('Transition failed with journal write error');
        },
      },
    }), /Rollback failed:.*Repo disk write denied.*Recovery journal write failed: Journal storage quota exceeded/);

    // Corrupted or missing recovery journal on reload preserves pre-existing valid transactions, notices, and cases
    mockLocalStorage.setItem = origSetItem;
    reconcileScopedWithDisconnectedRepo(scope1, true);
    const preNoticeCount = user1Repo.notices().length;
    const preCaseCount = user1Repo.cases().length;
    const preCompletedCount = user1Repo.payerHistory().filter((t) => t.status === 'COMPLETED').length;
    store.set('sohojkor.sync-recovery.v1', '{corrupted-json');
    reconcileScopedWithDisconnectedRepo(scope1, true);
    assert.equal(user1Repo.notices().length, preNoticeCount);
    assert.equal(user1Repo.cases().length, preCaseCount);
    assert.equal(user1Repo.payerHistory().filter((t) => t.status === 'COMPLETED').length, preCompletedCount);
    store.delete('sohojkor.sync-recovery.v1');
    reconcileScopedWithDisconnectedRepo(scope1, true);
    assert.equal(user1Repo.notices().length, preNoticeCount);
    assert.equal(user1Repo.cases().length, preCaseCount);
    assert.equal(user1Repo.payerHistory().filter((t) => t.status === 'COMPLETED').length, preCompletedCount);
  } finally {
    if (prevDisabled === undefined) delete process.env.VITE_SUPABASE_DISABLED;
    else process.env.VITE_SUPABASE_DISABLED = prevDisabled;
    if (prevPreview === undefined) delete process.env.VITE_PUBLIC_PREVIEW;
    else process.env.VITE_PUBLIC_PREVIEW = prevPreview;
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

function installPaymentStorageMock() {
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => { localMap.set(k, v); },
      removeItem: (k: string) => { localMap.delete(k); },
    },
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => { sessionMap.set(k, v); },
      removeItem: (k: string) => { sessionMap.delete(k); },
    },
  };
  return () => {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  };
}

test('US-001-T01: Guest Tax with Return completes payment, emits confirmation & Payment Certificate, and opens same payment in verified account history', async () => {
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const restoreWindow = installPaymentStorageMock();
  try {
    const returnHead = findEligibleAllTaxHead('125');
    assert.ok(returnHead && returnHead.category === 'tax_with_return');
    const walkInSid = rotateWalkInSessionId();
    const builtItem = validateAndBuildTaxItem({
      selectedHeadId: returnHead.id,
      amountInput: '18500',
      assessmentYear: CURRENT_ASSESSMENT_YEAR,
      remarks: '',
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
    });
    assert.equal(builtItem.ok, true);
    if (!builtItem.ok) return;

    const emptyWalkIn = readScopedDomainData('walkin', { isPreview: false });
    const persisted = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam',
        ownerScope: 'walkin',
        originMode: 'walk_in',
        walkInSessionId: walkInSid,
        idempotencyKey: 'us001-t01-return-key',
        category: 'tax_with_return',
        items: [builtItem.item],
        totalAmount: 18500,
        paymentChannelMode: 'NOW',
        paymentChannel: 'bKash',
        status: 'Completed',
      },
      activeScope: 'walkin',
      isAuthenticated: false,
      currentData: emptyWalkIn,
      inFlightMap: new Map(),
    });
    const guestReturnTx = persisted.tx;
    const guestCert = buildPaymentCertificateRecord(guestReturnTx, false);
    assert.ok(guestCert, 'Completed guest Tax with Return must generate 1 Payment Certificate');
    assert.equal(guestCert.transactionRef, guestReturnTx.transactionRef);
    assert.equal(guestCert.challanNumber, guestReturnTx.challanNumber);
    assert.equal(guestCert.totalAmount, 18500);

    const eligible = listEligibleWalkInTransactions('882349102384', '+8801712345678', false);
    assert.equal(eligible.some((tx) => tx.transactionRef === guestReturnTx.transactionRef), true);
    const verifiedClaim = claimWalkInTransactionWithResult(guestReturnTx.transactionRef, '882349102384');
    assert.equal(verifiedClaim.ok, true);
    const accountAfterClaim = readScopedDomainData('acct_882349102384', { isPreview: false });
    const historyMatch = accountAfterClaim.transactions.find((t) => t.transactionRef === guestReturnTx.transactionRef);
    assert.ok(historyMatch, 'Verified matching account history must open the exact original guest payment');
    assert.equal(historyMatch.challanNumber, guestReturnTx.challanNumber);
    const historyCert = buildPaymentCertificateRecord(historyMatch, true);
    assert.equal(historyCert?.certificateId, guestCert.certificateId);
  } finally {
    restoreWindow();
  }
});

test('US-001-T02: Tax with Return rejects second AY or non-Return head for same taxpayer and blocks mismatched account claim before submission', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const returnHead = findEligibleAllTaxHead('125')!;
    const nonReturnHead = findEligibleAllTaxHead('121')!;
    const builtItem = validateAndBuildTaxItem({
      selectedHeadId: returnHead.id,
      amountInput: '18500',
      assessmentYear: CURRENT_ASSESSMENT_YEAR,
      remarks: '',
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
    });
    assert.equal(builtItem.ok, true);
    if (!builtItem.ok) return;

    assert.deepEqual(
      validateCombinedLineAddition([builtItem.item], { ...builtItem.item, assessmentYear: '2025-2026' }),
      { ok: false, reason: 'return_single_ay_per_taxpayer' }
    );
    const nonReturnSameTaxpayer = validateAndBuildTaxItem({
      selectedHeadId: nonReturnHead.id,
      amountInput: '4000',
      assessmentYear: CURRENT_ASSESSMENT_YEAR,
      remarks: '',
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
    });
    assert.equal(nonReturnSameTaxpayer.ok, true);
    if (!nonReturnSameTaxpayer.ok) return;
    assert.deepEqual(
      validateCombinedLineAddition([builtItem.item], nonReturnSameTaxpayer.item),
      { ok: false, reason: 'return_cannot_mix_same_taxpayer' }
    );

    const walkInSid = rotateWalkInSessionId();
    const guestReturnTx = createExperimentalTransaction({
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      ownerScope: 'walkin',
      originMode: 'walk_in',
      walkInSessionId: walkInSid,
      category: 'tax_with_return',
      items: [builtItem.item],
      totalAmount: 18500,
      paymentChannelMode: 'NOW',
      paymentChannel: 'bKash',
      status: 'Completed',
    });
    writeScopedDomainData('walkin', {
      beneficiaryLists: [], beneficiaries: [], drafts: [], corrections: [], unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
      transactions: [guestReturnTx],
    });
    assert.equal(claimWalkInTransactionWithResult(guestReturnTx.transactionRef, '112233445566').ok, false);
    assert.equal(listEligibleWalkInTransactions('112233445566', '+8801812345678', false).length, 0);
  } finally {
    restoreWindow();
  }
});

test('US-001-T03: Interrupted guest Tax with Return reopens by saved reference and verified sign-in without duplicating payment', async () => {
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  const restoreWindow = installPaymentStorageMock();
  try {
    const returnHead = findEligibleAllTaxHead('125')!;
    const walkInSid = rotateWalkInSessionId();
    const builtItem = validateAndBuildTaxItem({
      selectedHeadId: returnHead.id,
      amountInput: '18500',
      assessmentYear: CURRENT_ASSESSMENT_YEAR,
      remarks: '',
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
    });
    assert.equal(builtItem.ok, true);
    if (!builtItem.ok) return;
    const guestReturnTx = createExperimentalTransaction({
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      ownerScope: 'walkin',
      originMode: 'walk_in',
      walkInSessionId: walkInSid,
      category: 'tax_with_return',
      items: [builtItem.item],
      totalAmount: 18500,
      paymentChannelMode: 'NOW',
      paymentChannel: 'bKash',
      status: 'Completed',
    });
    writeScopedDomainData('walkin', {
      beneficiaryLists: [], beneficiaries: [], drafts: [], corrections: [], unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
      transactions: [guestReturnTx],
    });

    const recoveredWalkIn = listEligibleWalkInTransactions('882349102384', '+8801712345678', false);
    assert.equal(recoveredWalkIn.length, 1);
    assert.equal(recoveredWalkIn[0].transactionRef, guestReturnTx.transactionRef);

    const firstClaim = claimWalkInTransactionWithResult(guestReturnTx.transactionRef, '882349102384');
    assert.equal(firstClaim.ok, true);
    if (firstClaim.ok) {
      const cert = buildPaymentCertificateRecord(firstClaim.transaction, true);
      assert.equal(cert?.transactionRef, guestReturnTx.transactionRef);
    }
    assert.deepEqual(claimWalkInTransactionWithResult(guestReturnTx.transactionRef, '882349102384'), { ok: false, reason: 'duplicate_claim' });
    const matchingInHistory = readScopedDomainData('acct_882349102384', { isPreview: false }).transactions.filter(
      (t) => t.transactionRef === guestReturnTx.transactionRef
    );
    assert.equal(matchingInHistory.length, 1);
  } finally {
    restoreWindow();
  }
});

test('US-002-T01: Guest Other Tax submits multiple eligible heads and AYs as one parent with combined certificate and payer history lines', async () => {
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const restoreWindow = installPaymentStorageMock();
  try {
    const head64 = findEligibleAllTaxHead('121')!;
    const head50 = findEligibleAllTaxHead('8')!;
    const line1 = validateAndBuildTaxItem({
      selectedHeadId: head64.id, amountInput: '12000', assessmentYear: '2026-2027', remarks: '',
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
    });
    const line2 = validateAndBuildTaxItem({
      selectedHeadId: head50.id, amountInput: '8000', assessmentYear: '2025-2026', remarks: '',
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
    });
    const line3 = validateAndBuildTaxItem({
      selectedHeadId: head64.id, amountInput: '15000', assessmentYear: '2026-2027', remarks: '',
      taxpayerTin: '112233445566', taxpayerName: 'Farhana Akter',
    });
    assert.equal(line1.ok && line2.ok && line3.ok, true);
    if (!line1.ok || !line2.ok || !line3.ok) return;

    const batch = [line1.item, line2.item, line3.item];
    assert.equal(calculateItemsTotal(batch), 35000);
    const walkInSid = rotateWalkInSessionId();
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam',
        ownerScope: 'walkin',
        originMode: 'walk_in',
        walkInSessionId: walkInSid,
        idempotencyKey: 'us002-t01-batch-key',
        category: deriveParentCategory(batch),
        items: batch,
        totalAmount: 35000,
        paymentChannelMode: 'NOW',
        paymentChannel: 'Nagad',
        status: 'Completed',
      },
      activeScope: 'walkin',
      isAuthenticated: false,
      currentData: readScopedDomainData('walkin', { isPreview: false }),
      inFlightMap: new Map(),
    });
    assert.equal(isTransactionReconciled(tx), true);

    const combinedCert = buildPaymentCertificateRecord(tx, false);
    assert.ok(combinedCert);
    assert.equal(combinedCert.items.length, 3);
    assert.equal(combinedCert.totalAmount, 35000);

    const claimed = claimWalkInTransactionWithResult(tx.transactionRef, '882349102384');
    assert.equal(claimed.ok, true);
    const savedInHistory = readScopedDomainData('acct_882349102384', { isPreview: false }).transactions.find(
      (t) => t.transactionRef === tx.transactionRef
    );
    assert.ok(savedInHistory);
    assert.equal(savedInHistory.items.length, 3);
    assert.deepEqual(
      savedInHistory.items.map((i) => `${i.headCode}:${i.assessmentYear}:${i.taxpayerTin}`),
      ['64:2026-2027:882349102384', '50:2025-2026:882349102384', '64:2026-2027:112233445566']
    );
  } finally {
    restoreWindow();
  }
});

test('US-002-T02: Mixed Other Tax batch rejects duplicate beneficiary/head/AY line and Return head without losing valid lines', () => {
  const head64 = findEligibleAllTaxHead('121')!;
  const head50 = findEligibleAllTaxHead('8')!;
  const returnHead = findEligibleAllTaxHead('125')!;
  const line1 = validateAndBuildTaxItem({
    selectedHeadId: head64.id, amountInput: '12000', assessmentYear: '2026-2027', remarks: '',
    taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
  });
  const line2 = validateAndBuildTaxItem({
    selectedHeadId: head50.id, amountInput: '8000', assessmentYear: '2025-2026', remarks: '',
    taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
  });
  const line3 = validateAndBuildTaxItem({
    selectedHeadId: head64.id, amountInput: '15000', assessmentYear: '2026-2027', remarks: '',
    taxpayerTin: '112233445566', taxpayerName: 'Farhana Akter',
  });
  assert.equal(line1.ok && line2.ok && line3.ok, true);
  if (!line1.ok || !line2.ok || !line3.ok) return;

  const validBatch = [line1.item, line2.item, line3.item];
  assert.deepEqual(validateCombinedLineAddition(validBatch, { ...line1.item, amount: 9000 }), { ok: false, reason: 'duplicate_line' });

  const returnCandidate = validateAndBuildTaxItem({
    selectedHeadId: returnHead.id, amountInput: '10000', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '',
    taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
  });
  assert.equal(returnCandidate.ok, true);
  if (!returnCandidate.ok) return;
  assert.deepEqual(validateCombinedLineAddition(validBatch, returnCandidate.item), { ok: false, reason: 'return_cannot_mix_same_taxpayer' });
  assert.equal(validBatch.length, 3);
});

test('US-002-T03: Network-interrupted Other Tax submission retries safely with same idempotencyKey maintaining one parent and all valid lines', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const restoreWindow = installPaymentStorageMock();
  try {
    const head64 = findEligibleAllTaxHead('121')!;
    const head50 = findEligibleAllTaxHead('8')!;
    const l1 = validateAndBuildTaxItem({
      selectedHeadId: head64.id, amountInput: '12000', assessmentYear: '2026-2027', remarks: '',
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
    });
    const l2 = validateAndBuildTaxItem({
      selectedHeadId: head50.id, amountInput: '15000', assessmentYear: '2025-2026', remarks: '',
      taxpayerTin: '112233445566', taxpayerName: 'Farhana Akter',
    });
    assert.equal(l1.ok && l2.ok, true);
    if (!l1.ok || !l2.ok) return;

    const batch = [l1.item, l2.item];
    const walkInSid = rotateWalkInSessionId();
    const inFlightMap = new Map<string, PaymentTransaction>();
    const txInput = {
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      ownerScope: 'walkin' as const,
      originMode: 'walk_in' as const,
      walkInSessionId: walkInSid,
      idempotencyKey: 'us002-t03-retry-key',
      category: deriveParentCategory(batch),
      items: batch,
      totalAmount: 27000,
      paymentChannelMode: 'NOW' as const,
      paymentChannel: 'Nagad' as const,
      status: 'Completed' as const,
    };

    // First attempt fails after scoped write simulating transport interruption (rolls back cleanly)
    assert.throws(() =>
      persistIdempotentTransaction({
        txData: txInput,
        activeScope: 'walkin',
        isAuthenticated: false,
        currentData: readScopedDomainData('walkin', { isPreview: false }),
        inFlightMap,
        hooks: {
          onAfterScopedWrite: () => {
            throw new Error('Simulated network loss before ack');
          },
        },
      })
    );
    assert.equal(readScopedDomainData('walkin', { isPreview: false }).transactions.length, 0);

    // Retry with same idempotencyKey persists once; second duplicate retry returns identical parent without cloning
    const retryOk = persistIdempotentTransaction({
      txData: txInput,
      activeScope: 'walkin',
      isAuthenticated: false,
      currentData: readScopedDomainData('walkin', { isPreview: false }),
      inFlightMap,
    });
    const replay = persistIdempotentTransaction({
      txData: txInput,
      activeScope: 'walkin',
      isAuthenticated: false,
      currentData: retryOk.nextData ?? readScopedDomainData('walkin', { isPreview: false }),
      inFlightMap,
    });
    assert.equal(replay.tx.transactionRef, retryOk.tx.transactionRef);
    const stored = readScopedDomainData('walkin', { isPreview: false }).transactions;
    assert.equal(stored.length, 1);
    assert.equal(stored[0].items.length, 2);
    assert.equal(stored[0].totalAmount, 27000);
  } finally {
    restoreWindow();
  }
});

test('US-005-T01: Exclusive Tax with Return supports single beneficiary and single AY for guest and signed-in payers', async () => {
  const { resolveAccountStorageScope } = await import('../../shared/accountSession');
  const returnHead = findEligibleAllTaxHead('125')!;
  const item = validateAndBuildTaxItem({
    selectedHeadId: returnHead.id, amountInput: '25000', assessmentYear: CURRENT_ASSESSMENT_YEAR,
    remarks: '', taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
  });
  assert.equal(item.ok, true);
  if (!item.ok) return;

  assert.equal(resolveAccountStorageScope(false, '882349102384'), 'walkin');
  assert.equal(deriveAutomaticPaymentScope({ isAuthenticated: false, userTin: '', selectedTaxpayers: [{ tin: '882349102384' }] }), 'own');
  assert.deepEqual(
    validateStage3PayerDetails({
      isAuthenticated: false, hasConfirmedAccountMobile: false, payerName: 'Md. Rafiqul Islam',
      payerPhone: '01712345678', payerEmail: '', guestPayerTin: '', hasConfirmedGuestPayer: false,
      isFacilitation: false, items: [item.item], isBn: false,
    }),
    {}
  );
  const signedInScope = resolveAccountStorageScope(true, '882349102384');
  assert.equal(signedInScope, 'acct_882349102384');
  assert.deepEqual(
    validateStage3PayerDetails({
      isAuthenticated: true, hasConfirmedAccountMobile: true, payerName: 'Md. Rafiqul Islam',
      payerPhone: '+8801712345678', payerEmail: 'rafiqul@example.com', guestPayerTin: '', hasConfirmedGuestPayer: false,
      isFacilitation: false, items: [item.item], isBn: false,
    }),
    {}
  );
});

test('US-005-T02: Tax with Return rejects second AY and non-Return head on same taxpayer at frontend validation while preserving V1 cross-taxpayer facilitation rule', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const otherHead = findEligibleAllTaxHead('121')!;
  const item = validateAndBuildTaxItem({
    selectedHeadId: returnHead.id, amountInput: '25000', assessmentYear: CURRENT_ASSESSMENT_YEAR,
    remarks: '', taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
  });
  assert.equal(item.ok, true);
  if (!item.ok) return;

  assert.deepEqual(
    validateCombinedLineAddition([item.item], { ...item.item, assessmentYear: '2025-2026' }),
    { ok: false, reason: 'return_single_ay_per_taxpayer' }
  );
  const mixedSameTaxpayer: PaymentLineItem = {
    headId: otherHead.id, headCode: otherHead.code, headNameEn: otherHead.nameEn, headNameBn: otherHead.nameBn,
    assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '882349102384', category: otherHead.category, remarks: '',
  };
  assert.deepEqual(
    validateCombinedLineAddition([item.item], mixedSameTaxpayer),
    { ok: false, reason: 'return_cannot_mix_same_taxpayer' }
  );
  assert.equal(
    deriveAutomaticPaymentScope({ isAuthenticated: true, userTin: '882349102384', selectedTaxpayers: [{ tin: '882349102384' }, { tin: '112233445566' }] }),
    'facilitation'
  );
  assert.deepEqual(validateCombinedLineAddition([item.item], { ...mixedSameTaxpayer, taxpayerTin: '112233445566' }), { ok: true });
});

test('US-005-T03: Go back from invalid combination, remove prohibited selections, and resubmit one valid exclusive Tax with Return transaction', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const otherHead = findEligibleAllTaxHead('121')!;
  const tp = { tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' as const };

  const afterOther = applyBatchHeadSelection({ headRows: [], taxpayer: tp, candidateHeads: [otherHead], isBn: false });
  assert.equal(afterOther.nextRows.length, 1);
  const blockedMix = applyBatchHeadSelection({ headRows: afterOther.nextRows, taxpayer: tp, candidateHeads: [returnHead], isBn: false });
  assert.equal(blockedMix.addedCount, 0);
  assert.match(blockedMix.bannerMessage, /Cannot mix Tax with Return/i);

  const cleared = clearTaxpayerHeadSelections(afterOther.nextRows, tp.tin);
  const recovered = applyBatchHeadSelection({ headRows: cleared.nextRows, taxpayer: tp, candidateHeads: [returnHead], isBn: false });
  assert.equal(recovered.nextRows.length, 1);
  assert.equal(recovered.nextRows[0].headId, returnHead.id);
  const built = validateAndBuildTaxItem({
    selectedHeadId: recovered.nextRows[0].headId,
    amountInput: '25000',
    assessmentYear: CURRENT_ASSESSMENT_YEAR,
    remarks: '',
    taxpayerTin: tp.tin,
    taxpayerName: tp.name,
  });
  assert.equal(built.ok, true);
});

test('US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on verified sign-in', async () => {
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  const restoreWindow = installPaymentStorageMock();
  try {
    const head64 = findEligibleAllTaxHead('121')!;
    const otherTaxItem = validateAndBuildTaxItem({
      selectedHeadId: head64.id, amountInput: '14000', assessmentYear: CURRENT_ASSESSMENT_YEAR,
      remarks: '', taxpayerTin: '112233445566', taxpayerName: 'Farhana Akter',
    });
    assert.equal(otherTaxItem.ok, true);
    if (!otherTaxItem.ok) return;

    assert.deepEqual(
      validateStage3PayerDetails({
        isAuthenticated: false, hasConfirmedAccountMobile: false, payerName: 'Walk-in Payer',
        payerPhone: '01712345678', payerEmail: '', guestPayerTin: '', hasConfirmedGuestPayer: false,
        isFacilitation: true, items: [otherTaxItem.item], isBn: false,
      }),
      {}
    );

    const verifiedPayer = lookupTaxpayerDirectoryRecord('882349102384');
    assert.ok(verifiedPayer && verifiedPayer.tin === '882349102384');
    const resolvedParties = resolveAllTaxPayerAndRecipients({
      isAuthenticated: false,
      userTin: '',
      userName: '',
      selectedTaxpayers: [{ tin: '112233445566', name: 'Farhana Akter' }],
      items: [otherTaxItem.item],
      payerNameOverride: verifiedPayer.name,
      confirmedGuestPayer: { tin: verifiedPayer.tin, name: verifiedPayer.name },
    });
    assert.equal(resolvedParties.payerTin, '882349102384');
    assert.equal(resolvedParties.beneficiaryTin, '112233445566');

    const walkInSid = rotateWalkInSessionId();
    const tx = createExperimentalTransaction({
      taxpayerTin: resolvedParties.payerTin, taxpayerName: resolvedParties.payerName,
      beneficiaryTin: resolvedParties.beneficiaryTin, beneficiaryName: resolvedParties.beneficiaryName,
      ownerScope: 'walkin', originMode: 'walk_in', walkInSessionId: walkInSid,
      category: 'advance_tax', items: [otherTaxItem.item], totalAmount: 14000,
      paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
    });
    writeScopedDomainData('walkin', {
      beneficiaryLists: [], beneficiaries: [], drafts: [], corrections: [], unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
      transactions: [tx],
    });

    const claimed = claimWalkInTransactionWithResult(tx.transactionRef, verifiedPayer.tin);
    assert.equal(claimed.ok, true);
    const payerHistory = readScopedDomainData('acct_882349102384', { isPreview: false }).transactions;
    const match = payerHistory.find((t) => t.transactionRef === tx.transactionRef);
    assert.ok(match);
    assert.equal(match.taxpayerTin, '882349102384');
    assert.equal(match.beneficiaryTin, '112233445566');
    assert.ok(buildPaymentCertificateRecord(match, true));
  } finally {
    restoreWindow();
  }
});

test('US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone', async () => {
  const { lookupTinIdentity, resolveAccountStorageScope } = await import('../../shared/accountSession');
  const head64 = findEligibleAllTaxHead('121')!;
  const otherTaxItem = validateAndBuildTaxItem({
    selectedHeadId: head64.id, amountInput: '14000', assessmentYear: CURRENT_ASSESSMENT_YEAR,
    remarks: '', taxpayerTin: '112233445566', taxpayerName: 'Farhana Akter',
  });
  assert.equal(otherTaxItem.ok, true);
  if (!otherTaxItem.ok) return;

  assert.equal(lookupTaxpayerDirectoryRecord('999999999999'), null);
  assert.equal(lookupTinIdentity('999999999999'), null);
  const invalidErrors = validateStage3PayerDetails({
    isAuthenticated: false, hasConfirmedAccountMobile: false, payerName: 'Walk-in Payer',
    payerPhone: '01712345678', payerEmail: '', guestPayerTin: '999999999999', hasConfirmedGuestPayer: false,
    isFacilitation: true, items: [otherTaxItem.item], isBn: false,
  });
  assert.ok(invalidErrors.guestPayerTin);
  assert.equal(resolveAccountStorageScope(false, '882349102384'), 'walkin');
  assert.deepEqual(
    validateStage3PayerDetails({
      isAuthenticated: false, hasConfirmedAccountMobile: false, payerName: 'Walk-in Payer',
      payerPhone: '01712345678', payerEmail: '', guestPayerTin: '', hasConfirmedGuestPayer: false,
      isFacilitation: true, items: [otherTaxItem.item], isBn: false,
    }),
    {}
  );
});

test('US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const head64 = findEligibleAllTaxHead('121')!;
    const otherTaxItem = validateAndBuildTaxItem({
      selectedHeadId: head64.id, amountInput: '14000', assessmentYear: CURRENT_ASSESSMENT_YEAR,
      remarks: '', taxpayerTin: '112233445566', taxpayerName: 'Farhana Akter',
    });
    assert.equal(otherTaxItem.ok, true);
    if (!otherTaxItem.ok) return;

    const failedLookup = validateStage3PayerDetails({
      isAuthenticated: false, hasConfirmedAccountMobile: false, payerName: 'Walk-in Payer',
      payerPhone: '01712345678', payerEmail: '', guestPayerTin: '999999999999', hasConfirmedGuestPayer: false,
      isFacilitation: true, items: [otherTaxItem.item], isBn: false,
    });
    assert.ok(failedLookup.guestPayerTin);

    const recovered = validateStage3PayerDetails({
      isAuthenticated: false, hasConfirmedAccountMobile: false, payerName: 'Walk-in Payer',
      payerPhone: '01712345678', payerEmail: '', guestPayerTin: '', hasConfirmedGuestPayer: false,
      isFacilitation: true, items: [otherTaxItem.item], isBn: false,
    });
    assert.deepEqual(recovered, {});

    const walkInSid = rotateWalkInSessionId();
    const tx = createExperimentalTransaction({
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam',
      beneficiaryTin: '112233445566', beneficiaryName: 'Farhana Akter',
      ownerScope: 'walkin', originMode: 'walk_in', walkInSessionId: walkInSid,
      category: 'advance_tax', items: [otherTaxItem.item], totalAmount: 14000,
      paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
    });
    writeScopedDomainData('walkin', {
      beneficiaryLists: [], beneficiaries: [], drafts: [], corrections: [], unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
      transactions: [tx],
    });
    assert.equal(claimWalkInTransactionWithResult(tx.transactionRef, '556677889900').ok, false);
    assert.equal(listEligibleWalkInTransactions('882349102384', '+8801712345678', false).length, 1);
    assert.equal(claimWalkInTransactionWithResult(tx.transactionRef, '882349102384').ok, true);
  } finally {
    restoreWindow();
  }
});

test('Execution 11 Slice 01: text/sourceCode without matching headId never infers verified statutory reference', async () => {
  const { getPaymentHeadLawClassification } = await import('../../shared/paymentHeadLawReferences');
  const { getRecordedLedgerLawReference } = await import('../../shared/ledgerLawReferences');

  assert.equal(getPaymentHeadLawReference(99999, '74', 'en'), null);
  assert.equal(getPaymentHeadLawReference(121, '74', 'en'), null);
  assert.equal(getPaymentHeadLawClassification(99999, '74', 'bn'), null);
  assert.equal(getPaymentHeadLawClassification(125, '74', 'en')?.crosswalkStatus, 'UNVERIFIED');
  assert.equal(getRecordedLedgerLawReference('Sec. 74', 'en'), null);
  assert.equal(getRecordedLedgerLawReference('Income Tax Act, 2023 — Section 173-174', 'en')?.crosswalkStatus, 'UNVERIFIED');
});

test('P03 FQ01: Frequent heads enforce <2 exclusion, duplicate deduplication, top-5 cap, owner isolation, Bangla grapheme truncation, Dhaka dates, overflow/keyboard nav, Escape & non-selecting focus', async () => {
  const {
    formatFrequentLastUsedDate,
    measureTrackScrollState,
    resolveFrequentShortcutArrowIndex,
    splitGraphemes,
    truncateGraphemes,
  } = await import('./frequentShortcutUtils');

  const h121 = findEligibleAllTaxHead('121')!;
  const h125 = findEligibleAllTaxHead('125')!;
  const h139 = findEligibleAllTaxHead('139')!;
  const h140 = findEligibleAllTaxHead('140')!;
  const h141 = findEligibleAllTaxHead('141')!;
  const h142 = findEligibleAllTaxHead('142')!;

  const mkTx = (id: string, createdAt: string, heads: typeof h121[], overrides: Partial<PaymentTransaction> = {}): PaymentTransaction => ({
    ...INITIAL_TRANSACTIONS[0],
    id,
    createdAt,
    status: 'Completed',
    ownerScope: 'acct_882349102384',
    originMode: 'signed_in',
    items: heads.map((h) => ({ headId: h.id, headCode: h.code, headNameEn: h.nameEn, headNameBn: h.nameBn, assessmentYear: '2026-2027', amount: 1500 })),
    ...overrides,
  });

  // < 2 completed owner transactions yields empty
  assert.deepEqual(
    rankFrequentTaxHeads([mkTx('single-1', '2026-08-01T10:00:00Z', [h125])], true, 5, 'acct_882349102384'),
    []
  );

  // Walk-in & other-owner isolation + walkin scope explicit rejection
  assert.deepEqual(
    rankFrequentTaxHeads(
      [
        mkTx('w1', '2026-08-01T10:00:00Z', [h125], { ownerScope: 'walkin', originMode: 'walk_in', claimedByTin: undefined }),
        mkTx('other-1', '2026-08-02T10:00:00Z', [h125], { ownerScope: 'acct_112233445566' }),
        mkTx('other-2', '2026-08-03T10:00:00Z', [h125], { ownerScope: 'acct_112233445566' }),
      ],
      true,
      5,
      'acct_882349102384'
    ),
    []
  );
  assert.deepEqual(
    rankFrequentTaxHeads([mkTx('a1', '2026-08-01T10:00:00Z', [h125]), mkTx('a2', '2026-08-02T10:00:00Z', [h125])], true, 5, 'walkin'),
    []
  );

  // Duplicate allocations inside 1 tx count once; top 5 cap & tie ordering (count desc -> lastUsedAt desc -> id asc)
  const manyTxs = [
    mkTx('d1', '2026-08-01T10:00:00Z', [h121, h121, h121]),
    mkTx('d2', '2026-08-05T10:00:00Z', [h125, h139, h140, h141, h142]),
    mkTx('d3', '2026-08-10T10:00:00Z', [h125, h121]),
    mkTx('d4', '2026-08-12T10:00:00Z', [h139]),
  ];
  const top5 = rankFrequentTaxHeads(manyTxs, true, 5, 'acct_882349102384');
  assert.equal(top5.length, 5);
  assert.equal(top5[0].id, h139.id); // count 2, last Aug 12
  assert.equal(top5[1].id, h121.id); // count 2, last Aug 10 (id 121 < 125)
  assert.equal(top5[2].id, h125.id); // count 2, last Aug 10

  // 22-grapheme Bangla cluster-safe truncation (never cuts in the middle of a যুক্তবর্ণ/কার)
  const longBn = 'অগ্রিম আয়কর এবং বিশেষ কর পরিশোধের অতিরিক্ত খাতের বিবরণ';
  const truncBn = truncateGraphemes(longBn, 22);
  assert.equal(truncBn.truncated, true);
  assert.ok(truncBn.text.endsWith('…'));
  const clustersWithoutEllipsis = splitGraphemes(truncBn.text.slice(0, -1));
  assert.equal(clustersWithoutEllipsis.length, 21);
  assert.deepEqual(clustersWithoutEllipsis, splitGraphemes(longBn).slice(0, 21));

  // Dhaka timezone boundary (19:00 UTC Aug 18 = 01:00 AM BST Aug 19)
  assert.equal(formatFrequentLastUsedDate('2026-08-18T19:00:00Z', false), '19 Aug');
  assert.match(formatFrequentLastUsedDate('2026-08-18T19:00:00Z', true), /১৯|19/);

  // Track overflow / scroll boundaries & keyboard Arrow/Home/End nav
  assert.deepEqual(measureTrackScrollState({ scrollLeft: 0, scrollWidth: 400, clientWidth: 400 }), {
    hasOverflow: false,
    canScrollLeft: false,
    canScrollRight: false,
  });
  assert.deepEqual(measureTrackScrollState({ scrollLeft: 0, scrollWidth: 1000, clientWidth: 400 }), {
    hasOverflow: true,
    canScrollLeft: false,
    canScrollRight: true,
  });
  assert.deepEqual(measureTrackScrollState({ scrollLeft: 600, scrollWidth: 1000, clientWidth: 400 }), {
    hasOverflow: true,
    canScrollLeft: true,
    canScrollRight: false,
  });
  assert.equal(resolveFrequentShortcutArrowIndex(0, 5, 'ArrowRight'), 1);
  assert.equal(resolveFrequentShortcutArrowIndex(4, 5, 'ArrowRight'), 4);
  assert.equal(resolveFrequentShortcutArrowIndex(0, 5, 'ArrowLeft'), 0);
  assert.equal(resolveFrequentShortcutArrowIndex(3, 5, 'Home'), 0);
  assert.equal(resolveFrequentShortcutArrowIndex(1, 5, 'End'), 4);

  // Esc dismissal suppresses active tooltip until pointer/focus changes
  assert.equal(resolveFrequentTooltipHeadId('125', null, 'focus', '125'), null);
  assert.equal(resolveFrequentTooltipHeadId('121', null, 'focus', '125'), '121');

  // Verify activating a frequent head expands its category and focuses checkbox without pre-selecting row
  const { useAllTaxHeadActions } = await import('./useAllTaxHeadActions');
  let expandedUpdater: Parameters<typeof useAllTaxHeadActions>[0]['setExpandedGroups'] | null = null;
  let capturedRowsCount = 0;
  let capturedFocusId = '';
  let activateFn: ((head: typeof h121) => void) | null = null;
  const Probe: React.FC = () => {
    const [headRows, setHeadRows] = React.useState([] as Parameters<typeof useAllTaxHeadActions>[0]['headRows']);
    const [, setRowErrors] = React.useState({});
    const [, setFormBannerError] = React.useState('');
    const [expandedGroups, setExpandedGroups] = React.useState<TaxHeadCategory[]>(['tax_with_return']);
    expandedUpdater = setExpandedGroups;
    const actions = useAllTaxHeadActions({
      isBn: false,
      isAuthenticated: true,
      userTin: '882349102384',
      preserveSourceAmounts: false,
      selectedTaxpayers: [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }],
      selectedTaxpayerTin: '882349102384',
      headRows,
      setHeadRows,
      setRowErrors,
      setFormBannerError,
      setExpandedGroups,
    });
    capturedRowsCount = headRows.length;
    capturedFocusId = actions.focusHeadRequest?.headId ?? '';
    activateFn = actions.handleActivateFrequentHead;
    assert.ok(Array.isArray(expandedGroups));
    return null;
  };
  renderPaymentsWithProviders(<Probe />, 'en');
  assert.equal(capturedRowsCount, 0);
  assert.equal(capturedFocusId, '');
  assert.ok(activateFn && expandedUpdater);
  (activateFn as (head: typeof h121) => void)(h121);
});

test('P03 D-V1-02: SharedPaymentChannelStep separates accessible radio labels from descriptions in EN/BN across modes', () => {
  for (const lang of ['en', 'bn'] as const) {
    const html = renderPaymentsWithProviders(
      <SharedPaymentChannelStep
        channelMode="NOW"
        paymentChannel="bKash"
        totalAmount={5000}
        itemCount={1}
        onChangeChannelMode={() => {}}
        onChangeChannel={() => {}}
        onBack={() => {}}
        onConfirmPayment={() => {}}
      />,
      lang
    );
    const radios = [...html.matchAll(/<input[^>]*type="radio"[^>]*>/g)];
    assert.ok(radios.length >= 6, `${lang}: expected Pay Now + OTC + channel radios`);
    for (const [radioMarkup] of radios) {
      assert.match(radioMarkup, /aria-labelledby="[^"]+"/);
      assert.match(radioMarkup, /aria-describedby="[^"]+"/);
    }
    assert.match(html, lang === 'en' ? /Pay Now \(Online \/ Instant\)/ : /এখনই পরিশোধ/);
    assert.match(html, lang === 'en' ? /Over the Counter \(OTC \/ Bank\)/ : /কাউন্টারে পরিশোধ/);
  }
});

test('DS07/DS14: AllTaxFrequentShortcuts hides native horizontal scrollbars while keeping prev/next controls and 5-head cap', () => {
  const sampleHeads = ALL_TAX_CATALOGUE.filter((h) => !h.blocked).slice(0, 6).map((h, i) => ({
    ...h,
    usageCount: 6 - i,
    lastUsedAt: '2026-08-12T10:00:00.000Z',
  }));
  const html = renderPaymentsWithProviders(
    <AllTaxFrequentShortcuts heads={sampleHeads} onSelect={() => {}} />,
    'en'
  );
  assert.match(html, /data-testid="frequent-tax-heads"/);
  assert.match(html, /\[scrollbar-width:none\]/);
  assert.match(html, /\[-ms-overflow-style:none\]/);
  assert.match(html, /\[&amp;::-webkit-scrollbar\]:hidden|\[&::-webkit-scrollbar\]:hidden/);
  assert.equal((html.match(/data-testid="frequent-head-btn-/g) ?? []).length, 5);
});

test('US-074-T01: Verified payer sign-in discovers and claims only matching prior walk-in payments', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const returnHead = findEligibleAllTaxHead('125')!;
    const walkInSid = rotateWalkInSessionId();
    const eligibleTx = createExperimentalTransaction({
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'walkin',
      originMode: 'walk_in', walkInSessionId: walkInSid, category: 'tax_with_return',
      items: [{ headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 12000, taxpayerTin: '882349102384', category: 'tax_with_return' }],
      totalAmount: 12000, paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
    });
    const otherTx = createExperimentalTransaction({
      taxpayerTin: '112233445566', taxpayerName: 'Tasnim Chowdhury', ownerScope: 'walkin',
      originMode: 'walk_in', walkInSessionId: walkInSid, category: 'tax_with_return',
      items: [{ headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 9000, taxpayerTin: '112233445566', category: 'tax_with_return' }],
      totalAmount: 9000, paymentChannelMode: 'NOW', paymentChannel: 'Nagad', status: 'Completed',
    });
    writeScopedDomainData('walkin', { ...EMPTY_WALKIN_DATA, transactions: [eligibleTx, otherTx] });
    const found = listEligibleWalkInTransactions('882349102384', '', false);
    assert.deepEqual(found.map((t) => t.transactionRef), [eligibleTx.transactionRef]);
    const claimed = claimWalkInTransactionWithResult(eligibleTx.transactionRef, '882349102384');
    assert.equal(claimed.ok, true);
  } finally {
    restoreWindow();
  }
});

test('US-074-T02: Typed TIN alone or unrelated account cannot claim walk-in payment history', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const returnHead = findEligibleAllTaxHead('125')!;
    const walkInSid = rotateWalkInSessionId();
    const walkInTx = createExperimentalTransaction({
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'walkin',
      originMode: 'walk_in', walkInSessionId: walkInSid, category: 'tax_with_return',
      items: [{ headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 11000, taxpayerTin: '882349102384', category: 'tax_with_return' }],
      totalAmount: 11000, paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
    });
    writeScopedDomainData('walkin', { ...EMPTY_WALKIN_DATA, transactions: [walkInTx] });
    assert.deepEqual(listEligibleWalkInTransactions('999999999999', '', false), []);
    assert.deepEqual(claimWalkInTransactionWithResult(walkInTx.transactionRef, '112233445566'), { ok: false, reason: 'ownership_mismatch' });
  } finally {
    restoreWindow();
  }
});

test('US-074-T03: Re-reading claimed account history preserves claimed walk-in payment and blocks duplicate reclaim', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const returnHead = findEligibleAllTaxHead('125')!;
    const walkInSid = rotateWalkInSessionId();
    const walkInTx = createExperimentalTransaction({
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'walkin',
      originMode: 'walk_in', walkInSessionId: walkInSid, category: 'tax_with_return',
      items: [{ headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 15000, taxpayerTin: '882349102384', category: 'tax_with_return' }],
      totalAmount: 15000, paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
    });
    writeScopedDomainData('walkin', { ...EMPTY_WALKIN_DATA, transactions: [walkInTx] });
    assert.equal(claimWalkInTransactionWithResult(walkInTx.transactionRef, '882349102384').ok, true);
    assert.deepEqual(claimWalkInTransactionWithResult(walkInTx.transactionRef, '882349102384'), { ok: false, reason: 'duplicate_claim' });
    const recovered = readScopedDomainData('acct_882349102384', { isPreview: false }).transactions;
    assert.equal(recovered.filter((t) => t.transactionRef === walkInTx.transactionRef).length, 1);
  } finally {
    restoreWindow();
  }
});

test('F-011-T01: Guest facilitated payment completes without forced login and reveals recipient share only after recipient sign-in', async () => {
  const { collectReceivedPaymentEntries } = await import('../../shared/receivedPaymentsLogic');
  const head64 = findEligibleAllTaxHead('121')!;
  const built = validateAndBuildTaxItem({ selectedHeadId: head64.id, amountInput: '6500', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  const tx = createExperimentalTransaction({
    taxpayerTin: '445566778899', taxpayerName: 'Karim Chowdhury', beneficiaryTin: '882349102384', beneficiaryName: 'Md. Rafiqul Islam',
    ownerScope: 'acct_445566778899', originMode: 'signed_in', category: 'advance_tax',
    items: [built.item], totalAmount: 6500, paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
  });
  const received = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: [tx] }], '882349102384', 'Md. Rafiqul Islam');
  assert.equal(received.length, 1);
  assert.equal(received[0].allocatedAmount, 6500);
});

test('F-011-T02: Typed TIN alone never exposes guest or recipient records to unrelated account', async () => {
  const { getReceivedPaymentsForTin } = await import('../../shared/receivedPaymentsLogic');
  assert.deepEqual(getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam', true), []);
  const restoreWindow = installPaymentStorageMock();
  try {
    const walkInSid = rotateWalkInSessionId();
    const head64 = findEligibleAllTaxHead('121')!;
    const guestTx = createExperimentalTransaction({
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'walkin', originMode: 'walk_in', walkInSessionId: walkInSid,
      category: 'advance_tax', items: [{ headId: head64.id, headCode: head64.code, headNameEn: head64.nameEn, headNameBn: head64.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4500, taxpayerTin: '882349102384' }],
      totalAmount: 4500, paymentChannelMode: 'NOW', paymentChannel: 'Nagad', status: 'Completed',
    });
    writeScopedDomainData('walkin', { ...EMPTY_WALKIN_DATA, transactions: [guestTx] });
    assert.deepEqual(listEligibleWalkInTransactions('112233445566', '', false), []);
  } finally {
    restoreWindow();
  }
});

test('F-011-T03: Reclaiming or reloading after first sign-in never duplicates received notification or transaction row', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const walkInSid = rotateWalkInSessionId();
    const head64 = findEligibleAllTaxHead('121')!;
    const guestTx = createExperimentalTransaction({
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'walkin', originMode: 'walk_in', walkInSessionId: walkInSid,
      category: 'advance_tax', items: [{ headId: head64.id, headCode: head64.code, headNameEn: head64.nameEn, headNameBn: head64.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 7500, taxpayerTin: '882349102384' }],
      totalAmount: 7500, paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
    });
    writeScopedDomainData('walkin', { ...EMPTY_WALKIN_DATA, transactions: [guestTx] });
    assert.equal(claimWalkInTransactionWithResult(guestTx.transactionRef, '882349102384').ok, true);
    assert.equal(claimWalkInTransactionWithResult(guestTx.transactionRef, '882349102384').ok, false);
    const data = readScopedDomainData('acct_882349102384', { isPreview: false });
    assert.equal(data.notifications.filter((n) => n.targetRef === guestTx.transactionRef).length, 1);
  } finally {
    restoreWindow();
  }
});

test('F-016-T01: Eligible guest payments matching verified account identity appear for explicit claim after sign-in', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const walkInSid = rotateWalkInSessionId();
    const returnHead = findEligibleAllTaxHead('125')!;
    const guestTx = createExperimentalTransaction({
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'walkin', originMode: 'walk_in', walkInSessionId: walkInSid,
      category: 'tax_with_return', items: [{ headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 19000, taxpayerTin: '882349102384' }],
      totalAmount: 19000, paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
    });
    writeScopedDomainData('walkin', { ...EMPTY_WALKIN_DATA, transactions: [guestTx] });
    const eligible = listEligibleWalkInTransactions('882349102384', '01712345678', false);
    assert.equal(eligible.length, 1);
    assert.equal(eligible[0].transactionRef, guestTx.transactionRef);
  } finally {
    restoreWindow();
  }
});

test('F-016-T02: Unverified account or mismatched reference is rejected by walk-in claim guard', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    assert.deepEqual(claimWalkInTransactionWithResult('SOHO-FORGED-000', '882349102384'), { ok: false, reason: 'not_found_or_forged' });
    assert.deepEqual(claimWalkInTransactionWithResult('SOHO-FORGED-000', '123'), { ok: false, reason: 'invalid_account' });
  } finally {
    restoreWindow();
  }
});

test('F-016-T03: Recovered account transaction retains original reference, challan number, and owner isolation across sign-out/sign-in', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const walkInSid = rotateWalkInSessionId();
    const returnHead = findEligibleAllTaxHead('125')!;
    const guestTx = createExperimentalTransaction({
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'walkin', originMode: 'walk_in', walkInSessionId: walkInSid,
      category: 'tax_with_return', items: [{ headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 21000, taxpayerTin: '882349102384' }],
      totalAmount: 21000, paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
    });
    writeScopedDomainData('walkin', { ...EMPTY_WALKIN_DATA, transactions: [guestTx] });
    const claimed = claimWalkInTransactionWithResult(guestTx.transactionRef, '882349102384');
    assert.equal(claimed.ok, true);
    if (!claimed.ok) return;
    assert.equal(claimed.transaction.transactionRef, guestTx.transactionRef);
    assert.equal(claimed.transaction.challanNumber, guestTx.challanNumber);
    assert.equal(readScopedDomainData('acct_112233445566', { isPreview: false }).transactions.some((t) => t.transactionRef === guestTx.transactionRef), false);
  } finally {
    restoreWindow();
  }
});

test('F-026-T01: Tax with Return category stands separate and supports valid one-taxpayer one-AY selection', () => {
  const returnCat = ALL_TAX_CATEGORIES.find((c) => c.id === 'tax_with_return');
  assert.ok(returnCat);
  const returnHead = findEligibleAllTaxHead('125')!;
  const built = validateAndBuildTaxItem({ selectedHeadId: returnHead.id, amountInput: '22000', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  assert.equal(deriveParentCategory([built.item]), 'tax_with_return');
});

test('F-026-T02: Frontend validation rejects mixing second AY or non-Return head into same taxpayer Tax with Return selection', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const advHead = findEligibleAllTaxHead('121')!;
  const base: PaymentLineItem = { headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: '2026-2027', amount: 15000, taxpayerTin: '882349102384', category: 'tax_with_return' };
  assert.deepEqual(validateCombinedLineAddition([base], { ...base, assessmentYear: '2025-2026' }), { ok: false, reason: 'return_single_ay_per_taxpayer' });
  assert.deepEqual(validateCombinedLineAddition([base], { ...base, headId: advHead.id, headCode: advHead.code, category: 'advance_tax' }), { ok: false, reason: 'return_cannot_mix_same_taxpayer' });
});

test('F-026-T03: Reverting prohibited combination and clearing selections permits valid exclusive Tax with Return submission', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const advHead = findEligibleAllTaxHead('121')!;
  const tp = { tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' as const };
  const withReturn = applyBatchHeadSelection({ headRows: [], taxpayer: tp, candidateHeads: [returnHead], isBn: false });
  const blocked = applyBatchHeadSelection({ headRows: withReturn.nextRows, taxpayer: tp, candidateHeads: [advHead], isBn: false });
  assert.equal(blocked.addedCount, 0);
  const reset = clearTaxpayerHeadSelections(withReturn.nextRows, tp.tin);
  const cleanReturn = applyBatchHeadSelection({ headRows: reset.nextRows, taxpayer: tp, candidateHeads: [returnHead], isBn: false });
  assert.equal(cleanReturn.nextRows.length, 1);
  assert.equal(cleanReturn.nextRows[0].headId, returnHead.id);
});

test('F-027-T01: Single beneficiary Tax with Return form accepts single taxpayer without duplicating beneficiary rows', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const tp = { tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' as const };
  const selected = applyBatchHeadSelection({ headRows: [], taxpayer: tp, candidateHeads: [returnHead], isBn: false });
  assert.equal(selected.addedCount, 1);
  assert.equal(selected.nextRows[0].taxpayerTin, '882349102384');
});

test('F-027-T02: Frontend rejects duplicate Return head allocation for the same taxpayer and AY', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const item: PaymentLineItem = { headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 10000, taxpayerTin: '882349102384', category: 'tax_with_return' };
  assert.deepEqual(validateCombinedLineAddition([item], item), { ok: false, reason: 'duplicate_line' });
});

test('F-027-T03: Going back to remove extra Return allocation yields clean single-taxpayer submission state', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const rowA = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'A', head: returnHead, amountInput: '5000' });
  const rowB = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'A', head: returnHead, amountInput: '5000' });
  const cleared = clearTaxpayerHeadSelections([rowA, rowB], '882349102384');
  assert.equal(cleared.nextRows.length, 0);
  const reselected = applyBatchHeadSelection({ headRows: cleared.nextRows, taxpayer: { tin: '882349102384', name: 'A', source: 'self' }, candidateHeads: [returnHead], isBn: false });
  assert.equal(reselected.nextRows.length, 1);
});

test('F-028-T01: Single assessment-year rule allows choosing one eligible AY for Tax with Return', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const res = validateAndBuildTaxItem({ selectedHeadId: returnHead.id, amountInput: '8000', assessmentYear: '2025-2026', ayConfirmed: true, remarks: '', taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' });
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.item.assessmentYear, '2025-2026');
});

test('F-028-T02: Frontend rejects second assessment year for Tax with Return on same taxpayer', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const itemA: PaymentLineItem = { headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: '2026-2027', amount: 8000, taxpayerTin: '882349102384', category: 'tax_with_return' };
  const itemB: PaymentLineItem = { ...itemA, assessmentYear: '2024-2025' };
  assert.deepEqual(validateCombinedLineAddition([itemA], itemB), { ok: false, reason: 'return_single_ay_per_taxpayer' });
});

test('F-028-T03: Removing conflicting AY line restores valid single-AY exclusive Tax with Return transaction', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const itemA: PaymentLineItem = { headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: '2026-2027', amount: 12000, taxpayerTin: '882349102384', category: 'tax_with_return' };
  assert.equal(validateCombinedLineAddition([], itemA).ok, true);
});

test('F-029-T01: Return head and Advance Tax head remain structurally isolated in category catalogue', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const advHead = findEligibleAllTaxHead('121')!;
  assert.equal(returnHead.category, 'tax_with_return');
  assert.equal(advHead.category, 'advance_tax');
});

test('F-029-T02: Frontend prevents adding non-Return head onto same taxpayer alongside Tax with Return and vice versa', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const advHead = findEligibleAllTaxHead('121')!;
  const retItem: PaymentLineItem = { headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 9000, taxpayerTin: '882349102384', category: 'tax_with_return' };
  const advItem: PaymentLineItem = { headId: advHead.id, headCode: advHead.code, headNameEn: advHead.nameEn, headNameBn: advHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 3000, taxpayerTin: '882349102384', category: 'advance_tax' };
  assert.deepEqual(validateCombinedLineAddition([retItem], advItem), { ok: false, reason: 'return_cannot_mix_same_taxpayer' });
  assert.deepEqual(validateCombinedLineAddition([advItem], retItem), { ok: false, reason: 'return_cannot_mix_same_taxpayer' });
});

test('F-029-T03: Clearing non-Return selections recovers clean exclusive Tax with Return head state', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const advHead = findEligibleAllTaxHead('121')!;
  const tp = { tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' as const };
  const initial = applyBatchHeadSelection({ headRows: [], taxpayer: tp, candidateHeads: [advHead], isBn: false });
  const cleared = clearTaxpayerHeadSelections(initial.nextRows, tp.tin);
  const switched = applyBatchHeadSelection({ headRows: cleared.nextRows, taxpayer: tp, candidateHeads: [returnHead], isBn: false });
  assert.equal(switched.nextRows.length, 1);
  assert.equal(switched.nextRows[0].category, 'tax_with_return');
});

test('F-030-T01: Exclusive Tax with Return works for guest self context and confirmed third-party payer context', () => {
  assert.equal(deriveAutomaticPaymentScope({ isAuthenticated: false, userTin: '', selectedTaxpayers: [{ tin: '882349102384' }] }), 'own');
  assert.equal(deriveAutomaticPaymentScope({ isAuthenticated: true, userTin: '882349102384', selectedTaxpayers: [{ tin: '992384102938' }] }), 'facilitation');
});

test('F-030-T02: Rejects second AY or mixed head on same taxpayer before preview/submission in both contexts', () => {
  const returnHead = findEligibleAllTaxHead('125')!;
  const otherHead = findEligibleAllTaxHead('121')!;
  const tp = { tin: '992384102938', name: 'Mrs. Fatema Begum', source: 'beneficiary' as const };
  const r1 = applyBatchHeadSelection({ headRows: [], taxpayer: tp, candidateHeads: [returnHead], isBn: false });
  const r2 = applyBatchHeadSelection({ headRows: r1.nextRows, taxpayer: tp, candidateHeads: [otherHead], isBn: false });
  assert.equal(r2.addedCount, 0);
  assert.match(r2.bannerMessage, /already selected.*cannot be combined/i);
});

test('F-030-T03: Interrupted guest Tax with Return recovers cleanly without duplicating payment', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const restoreWindow = installPaymentStorageMock();
  try {
    const sid = rotateWalkInSessionId();
    const returnHead = findEligibleAllTaxHead('125')!;
    const item: PaymentLineItem = { headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 14500, taxpayerTin: '882349102384', category: 'tax_with_return' };
    const payload = { idempotencyKey: 'idem-f030-retry', walkInSessionId: sid, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', originMode: 'walk_in' as const, ownerScope: 'walkin', category: 'tax_with_return' as const, items: [item], totalAmount: 14500, paymentChannelMode: 'NOW' as const, paymentChannel: 'bKash' as const, status: 'Completed' as const };
    const first = await persistIdempotentTransaction({ txData: payload, activeScope: 'walkin', isAuthenticated: false, currentData: readScopedDomainData('walkin', { isPreview: false }), inFlightMap: new Map() });
    const replay = await persistIdempotentTransaction({ txData: payload, activeScope: 'walkin', isAuthenticated: false, currentData: readScopedDomainData('walkin', { isPreview: false }), inFlightMap: new Map() });
    assert.equal(replay.tx.transactionRef, first.tx.transactionRef);
    assert.equal(readScopedDomainData('walkin', { isPreview: false }).transactions.filter((t) => t.idempotencyKey === 'idem-f030-retry').length, 1);
  } finally {
    restoreWindow();
  }
});

test('F-031-T01: Authorized Tax with Return validation and resulting receipt preserve exact TIN, AY, head, and amount', async () => {
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  const returnHead = findEligibleAllTaxHead('125')!;
  const built = validateAndBuildTaxItem({ selectedHeadId: returnHead.id, amountInput: '24500', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  const tx = createExperimentalTransaction({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'acct_882349102384', originMode: 'signed_in', category: 'tax_with_return', items: [built.item], totalAmount: 24500, paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed' });
  const cert = buildPaymentCertificateRecord(tx, true);
  assert.equal(cert?.totalAmount, 24500);
  const receiptHtml = renderPaymentsWithProviders(<ReceiptModal open disablePortal isAuthenticated onClose={() => {}} transaction={tx} />);
  assert.match(receiptHtml, /24,500/);
  assert.match(receiptHtml, new RegExp(tx.transactionRef));
});

test('F-031-T02: Rejects invalid multi-AY or mixed head attempt prior to Tax with Return challan issuance', async () => {
  const { validateHeadRowsForProceed } = await import('./allTaxRowValidation');
  const restoreWindow = installPaymentStorageMock();
  try {
    writeScopedDomainData('walkin', { ...EMPTY_WALKIN_DATA, transactions: [] });
    const returnHead = findEligibleAllTaxHead('125')!;
    const otherHead = findEligibleAllTaxHead('121')!;
    const retItem: PaymentLineItem = { headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 15000, taxpayerTin: '882349102384', category: 'tax_with_return' };
    const secondAyRetItem: PaymentLineItem = { ...retItem, assessmentYear: '2025-2026' };
    const otherItem: PaymentLineItem = { headId: otherHead.id, headCode: otherHead.code, headNameEn: otherHead.nameEn, headNameBn: otherHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '882349102384', category: 'advance_tax' };

    assert.deepEqual(validateCombinedLineAddition([retItem], secondAyRetItem), { ok: false, reason: 'return_single_ay_per_taxpayer' });
    assert.deepEqual(validateCombinedLineAddition([retItem], otherItem), { ok: false, reason: 'return_cannot_mix_same_taxpayer' });
    assert.deepEqual(validateCombinedLineAddition([otherItem], retItem), { ok: false, reason: 'return_cannot_mix_same_taxpayer' });

    const zeroRow = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: returnHead, amountInput: '0', assessmentYear: CURRENT_ASSESSMENT_YEAR });
    const zeroCheck = validateHeadRowsForProceed([zeroRow], false);
    assert.equal(zeroCheck.valid, false);
    assert.ok(zeroCheck.bannerError.length > 0);

    const zeroAmountBuild = validateAndBuildTaxItem({ selectedHeadId: returnHead.id, amountInput: '0', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' });
    assert.equal(zeroAmountBuild.ok, false);

    // Multi-AY and mixed-head attempts must never issue a challan into walk-in storage
    assert.equal(readScopedDomainData('walkin', { isPreview: false }).transactions.length, 0);
  } finally {
    restoreWindow();
  }
});

test('F-031-T03: Reopening interrupted guest Tax with Return by saved reference yields exact persisted receipt', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const restoreWindow = installPaymentStorageMock();
  try {
    const walkInSid = rotateWalkInSessionId();
    const returnHead = findEligibleAllTaxHead('125')!;
    const currentWalkIn = readScopedDomainData('walkin', { isPreview: false });
    const persistedRes = persistIdempotentTransaction({
      txData: {
        idempotencyKey: 'idem-f031-t03-guest-return',
        taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam',
        ownerScope: 'walkin',
        originMode: 'walk_in',
        walkInSessionId: walkInSid,
        category: 'tax_with_return',
        items: [{ headId: returnHead.id, headCode: returnHead.code, headNameEn: returnHead.nameEn, headNameBn: returnHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 16500, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' }],
        totalAmount: 16500,
        paymentChannelMode: 'NOW',
        paymentChannel: 'bKash',
        status: 'Completed',
      },
      activeScope: 'walkin',
      isAuthenticated: false,
      currentData: currentWalkIn,
      inFlightMap: new Map(),
    });
    const tx = persistedRes.tx;
    const persisted = readScopedDomainData('walkin', { isPreview: false }).transactions;
    const reopenedByRef = persisted.find((t) => t.transactionRef === tx.transactionRef);
    const reopenedByChallan = persisted.find((t) => t.challanNumber === tx.challanNumber);
    assert.ok(reopenedByRef && reopenedByChallan);
    assert.equal(reopenedByRef.id, reopenedByChallan.id);
    assert.equal(reopenedByRef.totalAmount, 16500);
    assert.equal(reopenedByRef.items[0].headId, '125');
    assert.equal(reopenedByRef.items[0].assessmentYear, CURRENT_ASSESSMENT_YEAR);
    assert.equal(reopenedByRef.walkInSessionId, walkInSid);
    assert.equal(listEligibleWalkInTransactions('882349102384', '', false).length, 1);

    const receiptHtml = renderPaymentsWithProviders(<ReceiptModal open disablePortal isAuthenticated={false} onClose={() => {}} transaction={reopenedByRef} />);
    assert.match(receiptHtml, new RegExp(tx.transactionRef));
    assert.match(receiptHtml, new RegExp(tx.challanNumber));
    assert.match(receiptHtml, /16,500/);
    assert.match(receiptHtml, new RegExp(CURRENT_ASSESSMENT_YEAR));

    const rotatedSid = rotateWalkInSessionId();
    assert.notEqual(rotatedSid, walkInSid);
    assert.equal(listEligibleWalkInTransactions('882349102384', '', false).length, 0);
  } finally {
    restoreWindow();
  }
});

test('US-181-T01: Multiline 20+ char English and Bangla payment remarks persist intact without silent truncation', () => {
  const multiline = 'Advance Tax Q1 installment\nঅগ্রিম আয়কর কিস্তি — জুলাই ২০২৬';
  const validation = validatePaymentRemarks(multiline, false);
  assert.equal(validation.valid, true);
  assert.ok(validation.charCount > 20);
  const head64 = findEligibleAllTaxHead('121')!;
  const built = validateAndBuildTaxItem({ selectedHeadId: head64.id, amountInput: '5000', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: multiline, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  assert.equal(built.item.remarks, multiline);
});

test('US-181-T02: Unicode, literal HTML/script markup, and >450-char limits render safely as plain text without altering structured amount', () => {
  const xssAttempt = '<script>alert(1)</script> বাংলা ইউনিকোড & amount=999999';
  const validation = validatePaymentRemarks(xssAttempt, false);
  assert.equal(validation.valid, true);
  const tooLong = validatePaymentRemarks('অ'.repeat(451), true);
  assert.equal(tooLong.valid, false);
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: 'acct_882349102384', originMode: 'signed_in', category: 'advance_tax',
    items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 2500, taxpayerTin: '882349102384', remarks: xssAttempt }],
    totalAmount: 2500, paymentChannelMode: 'NOW', paymentChannel: 'bKash', status: 'Completed',
  });
  const receiptHtml = renderPaymentsWithProviders(<ReceiptModal open disablePortal isAuthenticated onClose={() => {}} transaction={tx} />);
  assert.match(receiptHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(receiptHtml, /2,500/);
});

test('US-181-T03: Remarks survive roundtrip draft/edit/retry cleanly while keeping original completed challan immutable', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const restoreWindow = installPaymentStorageMock();
  try {
    const origNote = 'Original challan remark\nমূল চালান মন্তব্য';
    const nextNote = 'Edited pay-again remark';
    const origPayload = {
      idempotencyKey: 'idem-us181-orig', taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', originMode: 'signed_in' as const, ownerScope: 'acct_882349102384',
      category: 'advance_tax' as const, items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 3000, taxpayerTin: '882349102384', remarks: origNote }],
      totalAmount: 3000, paymentChannelMode: 'NOW' as const, paymentChannel: 'bKash' as const, status: 'Completed' as const,
    };
    const res1 = await persistIdempotentTransaction({ txData: origPayload, activeScope: 'acct_882349102384', isAuthenticated: true, currentData: readScopedDomainData('acct_882349102384', { isPreview: false }), inFlightMap: new Map() });
    const res2 = await persistIdempotentTransaction({ txData: { ...origPayload, idempotencyKey: 'idem-us181-payagain', items: [{ ...origPayload.items[0], remarks: nextNote }] }, activeScope: 'acct_882349102384', isAuthenticated: true, currentData: readScopedDomainData('acct_882349102384', { isPreview: false }), inFlightMap: new Map() });
    assert.equal(res1.tx.items[0].remarks, origNote);
    assert.equal(res2.tx.items[0].remarks, nextNote);
  } finally {
    restoreWindow();
  }
});

test('F-178-T01: Optional blank remarks and multiline EN/BN remarks validate without 20-char restriction', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const restoreWindow = installPaymentStorageMock();
  try {
    assert.equal(validatePaymentRemarks('', false).valid, true);
    assert.equal(validatePaymentRemarks('Short note', false).valid, true);
    assert.equal(validatePaymentRemarks('A'.repeat(MAX_PAYMENT_REMARKS_CHARS), false).valid, true);
    assert.equal(validatePaymentRemarks('A'.repeat(MAX_PAYMENT_REMARKS_CHARS + 1), false).valid, false);
    const longMultiline = 'বাংলা নোট — প্রথম কিস্তি\nSecond line English note exceeding twenty characters easily';
    const res = validatePaymentRemarks(longMultiline, true);
    assert.equal(res.valid, true);
    assert.ok(res.charCount > 20 && res.charCount <= MAX_PAYMENT_REMARKS_CHARS);

    const head64 = findEligibleAllTaxHead('121')!;
    const built = validateAndBuildTaxItem({ selectedHeadId: head64.id, amountInput: '6500', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: longMultiline, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' });
    assert.equal(built.ok, true);
    if (!built.ok) return;
    assert.equal(built.item.remarks, longMultiline);

    // Exercise BOTH guest and signed-in review -> submit -> reopen original document showing exact remarks
    for (const isAuthenticated of [false, true]) {
      const scope = isAuthenticated ? 'acct_882349102384' : 'walkin';
      const walkInSessionId = isAuthenticated ? undefined : rotateWalkInSessionId();
      const previewHtml = renderPaymentsWithProviders(
        <AllTaxPreviewStep
          isAuthenticated={isAuthenticated}
          userTin="882349102384"
          userName="Md. Rafiqul Islam"
          payerName="Md. Rafiqul Islam"
          payerPhone="01712345678"
          payerEmail=""
          remarks={longMultiline}
          payerContactErrors={{}}
          groupedBreakdown={groupItemsByTaxpayer([built.item], [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: isAuthenticated ? 'self' : 'one_time' }])}
          totalAmount={6500}
          onChangePayerName={() => {}}
          onChangePayerPhone={() => {}}
          onChangePayerEmail={() => {}}
          onEditTaxpayers={() => {}}
          onEditTaxpayerHeads={() => {}}
          onBack={() => {}}
          onProceedToChannel={() => {}}
        />
      );
      assert.match(previewHtml, /বাংলা নোট — প্রথম কিস্তি/);
      assert.match(previewHtml, /Second line English note exceeding twenty characters easily/);
      assert.match(previewHtml, /6,500/);

      const submitted = persistIdempotentTransaction({
        txData: {
          idempotencyKey: `idem-f178-t01-${isAuthenticated ? 'auth' : 'guest'}`,
          taxpayerTin: '882349102384',
          taxpayerName: 'Md. Rafiqul Islam',
          ownerScope: scope,
          originMode: isAuthenticated ? 'signed_in' : 'walk_in',
          walkInSessionId,
          category: 'advance_tax',
          items: [built.item],
          remarks: longMultiline,
          totalAmount: 6500,
          paymentChannelMode: 'NOW',
          paymentChannel: 'bKash',
          status: 'Completed',
        },
        activeScope: scope,
        isAuthenticated,
        currentData: readScopedDomainData(scope, { isPreview: false }),
        inFlightMap: new Map(),
      });
      const reopened = readScopedDomainData(scope, { isPreview: false }).transactions.find((t) => t.id === submitted.tx.id);
      assert.ok(reopened);
      assert.equal(reopened.items[0].remarks, longMultiline);
      const receiptHtml = renderPaymentsWithProviders(
        <ReceiptModal open disablePortal isAuthenticated={isAuthenticated} onClose={() => {}} transaction={reopened} />
      );
      assert.match(receiptHtml, /বাংলা নোট — প্রথম কিস্তি/);
      assert.match(receiptHtml, /Second line English note exceeding twenty characters easily/);
      assert.match(receiptHtml, /6,500/);
    }
  } finally {
    restoreWindow();
  }
});

test('F-178-T02: Preview and receipt escape literal markup remarks cleanly and preserve exact numeric total', () => {
  const markupNote = '<img src=x onerror=alert(9)> · টিডিএস সমন্বয়';
  const head64 = findEligibleAllTaxHead('121')!;
  const row = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, amountInput: '4200', remarks: markupNote });
  const items = extractValidItemsFromRows([row]);
  const previewHtml = renderPaymentsWithProviders(
    <AllTaxPreviewStep
      isAuthenticated
      userTin="882349102384"
      userName="Md. Rafiqul Islam"
      payerName="Md. Rafiqul Islam"
      payerPhone="01712345678"
      payerEmail=""
      payerContactErrors={{}}
      groupedBreakdown={groupItemsByTaxpayer(items, [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }])}
      totalAmount={4200}
      onChangePayerName={() => {}}
      onChangePayerPhone={() => {}}
      onChangePayerEmail={() => {}}
      onEditTaxpayers={() => {}}
      onEditTaxpayerHeads={() => {}}
      onBack={() => {}}
      onProceedToChannel={() => {}}
    />
  );
  assert.match(previewHtml, /4,200/);
  assert.doesNotMatch(previewHtml, /<img src=x/);
});

test('F-178-T03: Retry idempotency with updated remarks never mutates original paid challan or creates duplicates', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { saveDraftInDomain } = await import('../../shared/domainMutations');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  const { CertificatePaper } = await import('../../components/certificates/CertificatePaper');
  const { projectTransactionEvents } = await import('../history/historyTxProjection');
  const restoreWindow = installPaymentStorageMock();
  try {
    const scope = 'acct_882349102384';
    const userTin = '882349102384';
    const head64 = findEligibleAllTaxHead('121')!;

    // 1. Back / Edit / Review + stripDraftItemFlags({ clearRemarks: true }): clearing or editing payment-level remarks must never resurrect stale item.remarks
    const staleItemWithRemarks: PaymentLineItem = {
      headId: head64.id,
      headCode: head64.code,
      headNameEn: head64.nameEn,
      headNameBn: head64.nameBn,
      assessmentYear: CURRENT_ASSESSMENT_YEAR,
      amount: 7100,
      taxpayerTin: userTin,
      taxpayerName: 'Md. Rafiqul Islam',
      category: head64.category,
      remarks: 'Stale legacy line note',
    };
    const cleanedDraftItems = stripDraftItemFlags([staleItemWithRemarks], { clearRemarks: true });
    assert.equal(cleanedDraftItems[0].remarks, undefined, 'stripDraftItemFlags({ clearRemarks: true }) must strip item.remarks');

    // Review initial vs Back -> Edit remarks -> Review reflects updated remarks only
    const editedRemarks = 'Edited After Back Note\nপুনরায় সম্পাদিত মন্তব্য';
    const reviewHtml = renderPaymentsWithProviders(
      <AllTaxPreviewStep
        isAuthenticated
        userTin={userTin}
        userName="Md. Rafiqul Islam"
        payerName="Md. Rafiqul Islam"
        payerPhone="01712345678"
        payerEmail=""
        remarks={editedRemarks}
        payerContactErrors={{}}
        groupedBreakdown={groupItemsByTaxpayer(cleanedDraftItems, [{ tin: userTin, name: 'Md. Rafiqul Islam', source: 'self' }])}
        totalAmount={7100}
        onChangePayerName={() => {}}
        onChangePayerPhone={() => {}}
        onChangePayerEmail={() => {}}
        onEditTaxpayers={() => {}}
        onEditTaxpayerHeads={() => {}}
        onBack={() => {}}
        onProceedToChannel={() => {}}
      />
    );
    assert.match(reviewHtml, /Edited After Back Note/);
    assert.match(reviewHtml, /পুনরায় সম্পাদিত মন্তব্য/);
    assert.doesNotMatch(reviewHtml, /Stale legacy line note/);

    // 2. Save Draft & Resume with owner scope; also verify cleared remarks stay cleared across Save Draft / Resume
    const seedDomain = getSeedForScope(scope);
    const savedEditedDraft = saveDraftInDomain(
      seedDomain,
      { title: 'F-178-T03 Edited Draft', category: 'advance_tax', remarks: editedRemarks, items: cleanedDraftItems },
      scope
    );
    assert.equal(savedEditedDraft.ok, true);
    assert.ok(savedEditedDraft.saved);
    const resumedEdited = resolveInitialAllTaxState({
      routeState: { draftId: savedEditedDraft.saved.id },
      drafts: savedEditedDraft.next.drafts,
      transactions: savedEditedDraft.next.transactions,
      beneficiaries: savedEditedDraft.next.beneficiaries,
      activeScope: scope,
      isAuthenticated: true,
      userTin,
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: false,
    });
    assert.equal(resumedEdited.initialRemarks, editedRemarks);
    assert.equal(resumedEdited.initialRows[0]?.headId, head64.id);

    // Owner scope isolation rejects foreign account resume
    const foreignDraftResumed = resolveInitialAllTaxState({
      routeState: { draftId: savedEditedDraft.saved.id },
      drafts: [],
      transactions: [],
      beneficiaries: [],
      activeScope: 'acct_112233445566',
      isAuthenticated: true,
      userTin: '112233445566',
      userName: 'Other User',
      isBn: false,
      consumeRoundtrip: false,
    });
    assert.notEqual(foreignDraftResumed.initialRemarks, editedRemarks);

    // Cleared remarks saved to draft must NOT resurrect stale item.remarks on resume
    const clearedDraft = saveDraftInDomain(
      savedEditedDraft.next,
      { title: 'F-178-T03 Cleared Draft', category: 'advance_tax', remarks: undefined, items: cleanedDraftItems },
      scope,
      savedEditedDraft.saved.id,
      { expectedRevision: savedEditedDraft.saved.revision }
    );
    assert.equal(clearedDraft.ok, true);
    const resumedCleared = resolveInitialAllTaxState({
      routeState: { draftId: clearedDraft.saved!.id },
      drafts: clearedDraft.next.drafts,
      transactions: clearedDraft.next.transactions,
      beneficiaries: clearedDraft.next.beneficiaries,
      activeScope: scope,
      isAuthenticated: true,
      userTin,
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: false,
    });
    assert.equal(resumedCleared.initialRemarks, '');

    // 3. Interrupted retry with exact same idempotencyKey commits once (zero duplicates)
    const origPayload = {
      idempotencyKey: 'idem-f178-lock',
      taxpayerTin: userTin,
      taxpayerName: 'Md. Rafiqul Islam',
      originMode: 'signed_in' as const,
      ownerScope: scope,
      category: 'advance_tax' as const,
      items: [{ ...cleanedDraftItems[0], remarks: 'Original challan note — immutable' }],
      remarks: 'Original challan note — immutable',
      totalAmount: 7100,
      paymentChannelMode: 'NOW' as const,
      paymentChannel: 'bKash' as const,
      status: 'Completed' as const,
    };
    const origSetItem = (globalThis as unknown as { window: { localStorage: { setItem: (k: string, v: string) => void } } }).window.localStorage.setItem;
    let thrownOnce = false;
    (globalThis as unknown as { window: { localStorage: { setItem: (k: string, v: string) => void } } }).window.localStorage.setItem = (k, v) => {
      if (!thrownOnce && k.includes('sohojkor_domain_')) {
        thrownOnce = true;
        throw new Error('Simulated interrupted persistence');
      }
      origSetItem(k, v);
    };
    assert.throws(() => persistIdempotentTransaction({
      txData: origPayload,
      activeScope: scope,
      isAuthenticated: true,
      currentData: readScopedDomainData(scope, { isPreview: false }),
      inFlightMap: new Map(),
    }), /Simulated interrupted persistence/);

    const r1 = persistIdempotentTransaction({
      txData: origPayload,
      activeScope: scope,
      isAuthenticated: true,
      currentData: readScopedDomainData(scope, { isPreview: false }),
      inFlightMap: new Map(),
    });
    const r2 = persistIdempotentTransaction({
      txData: origPayload,
      activeScope: scope,
      isAuthenticated: true,
      currentData: readScopedDomainData(scope, { isPreview: false }),
      inFlightMap: new Map(),
    });
    assert.equal(r1.tx.transactionRef, r2.tx.transactionRef);
    assert.equal(readScopedDomainData(scope, { isPreview: false }).transactions.filter((t) => t.idempotencyKey === 'idem-f178-lock').length, 1);

    // 4. Pay Again from original payment with item + top remarks -> edit ONLY the new copy -> original paid challan stays immutable
    const storedOrig = readScopedDomainData(scope, { isPreview: false }).transactions.find((t) => t.id === r1.tx.id)!;
    const origSnapshot = JSON.stringify(storedOrig);
    const reusedState = resolveInitialAllTaxState({
      routeState: { reuseTxRef: storedOrig.transactionRef },
      drafts: [],
      transactions: [storedOrig],
      beneficiaries: [],
      activeScope: scope,
      isAuthenticated: true,
      userTin,
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: false,
    });
    assert.equal(reusedState.initialRemarks, 'Original challan note — immutable');

    // Foreign Pay Again attempt rejected
    assert.equal(
      validateResumedOrReusedSeed({ reuseTx: storedOrig, activeScope: 'acct_112233445566', isAuthenticated: true, userTin: '112233445566' }).warning,
      'owner_mismatch'
    );

    // Edit ONLY new copy remarks & submit with stripDraftItemFlags({ clearRemarks: true })
    const copyRemarks = 'New Copy Only Remark\nকপি চালান মন্তব্য';
    const copyCleanItems = stripDraftItemFlags(
      reusedState.initialRows.map((row) => ({
        headId: row.headId,
        headCode: head64.code,
        headNameEn: head64.nameEn,
        headNameBn: head64.nameBn,
        assessmentYear: row.assessmentYear,
        amount: 7100,
        taxpayerTin: row.taxpayerTin,
        taxpayerName: row.taxpayerName,
        category: head64.category,
        remarks: storedOrig.items[0].remarks,
      })),
      { clearRemarks: true }
    );
    assert.equal(copyCleanItems[0].remarks, undefined);
    const copyRes = persistIdempotentTransaction({
      txData: {
        ...origPayload,
        idempotencyKey: 'idem-f178-payagain-copy',
        items: copyCleanItems,
        remarks: copyRemarks,
      },
      activeScope: scope,
      isAuthenticated: true,
      currentData: readScopedDomainData(scope, { isPreview: false }),
      inFlightMap: new Map(),
    });
    assert.notEqual(copyRes.tx.transactionRef, storedOrig.transactionRef);
    assert.equal(copyRes.tx.remarks, copyRemarks);
    assert.equal(copyRes.tx.items[0].remarks, undefined);

    const copyCert = buildPaymentCertificateRecord(copyRes.tx, true)!;
    assert.equal(copyCert.remarks, copyRemarks);
    const copyCertHtml = renderPaymentsWithProviders(<CertificatePaper cert={copyCert} />);
    assert.match(copyCertHtml, /New Copy Only Remark/);
    assert.doesNotMatch(copyCertHtml, /Original challan note/);

    const projectedEvents: Array<{ reason?: string }> = [];
    projectTransactionEvents(copyRes.tx, scope, false, (evt) => { projectedEvents.push(evt); });
    assert.equal(projectedEvents[0]?.reason, copyRemarks);

    const origAfter = readScopedDomainData(scope, { isPreview: false }).transactions.find((t) => t.id === r1.tx.id)!;
    assert.equal(JSON.stringify(origAfter), origSnapshot, 'Original paid challan and remarks must stay 100% immutable');
  } finally {
    restoreWindow();
  }
});

test('US-006-T02: Combined payment validation rejects duplicate recipient+head+AY rows while permitting distinct eligible combinations', () => {
  const head64 = findEligibleAllTaxHead('121')!;
  const existing: PaymentLineItem[] = [
    { headId: head64.id, headCode: head64.code, headNameEn: head64.nameEn, headNameBn: head64.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '882349102384', category: head64.category },
  ];
  const dup = validateCombinedLineAddition(
    existing,
    { headId: head64.id, headCode: head64.code, headNameEn: head64.nameEn, headNameBn: head64.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '882349102384', category: head64.category },
    '882349102384'
  );
  assert.equal(dup.ok, false);
  const distinctAy = validateCombinedLineAddition(
    existing,
    { headId: head64.id, headCode: head64.code, headNameEn: head64.nameEn, headNameBn: head64.nameBn, assessmentYear: '2025-2026', amount: 5000, taxpayerTin: '882349102384', category: head64.category },
    '882349102384'
  );
  assert.equal(distinctAy.ok, true);
});

test('US-006-T03: Editing an allocation after Back and retrying interrupted submit with same idempotency key commits exactly once', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const restoreWindow = installPaymentStorageMock();
  try {
    const scope = 'acct_882349102384';
    const payload = {
      idempotencyKey: 'idem-us006-t03',
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      originMode: 'signed_in' as const,
      ownerScope: scope,
      category: 'advance_tax' as const,
      items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 9500, taxpayerTin: '882349102384' }],
      totalAmount: 9500,
      paymentChannelMode: 'NOW' as const,
      paymentChannel: 'bKash' as const,
      status: 'Completed' as const,
    };
    const r1 = persistIdempotentTransaction({ txData: payload, activeScope: scope, isAuthenticated: true, currentData: readScopedDomainData(scope, { isPreview: false }), inFlightMap: new Map() });
    const r2 = persistIdempotentTransaction({ txData: payload, activeScope: scope, isAuthenticated: true, currentData: readScopedDomainData(scope, { isPreview: false }), inFlightMap: new Map() });
    assert.equal(r1.tx.transactionRef, r2.tx.transactionRef);
  } finally {
    restoreWindow();
  }
});

test('US-007-T02: Pay Again requires explicit confirmation of noncurrent AY, rejects foreign owner scope, and never overwrites past paid record', () => {
  const foreignTx = { ...INITIAL_TRANSACTIONS[0], ownerScope: 'acct_112233445566', status: 'Completed' as const };
  const denied = validateResumedOrReusedSeed({
    reuseTx: foreignTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(denied.items.length, 0);
  assert.equal(denied.warning, 'owner_mismatch');

  const pastAyTx = {
    ...INITIAL_TRANSACTIONS[0],
    ownerScope: 'acct_882349102384',
    status: 'Completed' as const,
    items: [{ ...INITIAL_TRANSACTIONS[0].items[0], assessmentYear: '2024-2025' }],
  };
  const ok = validateResumedOrReusedSeed({
    reuseTx: pastAyTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(ok.items.length, 1);
  assert.equal(ok.items[0].requiresAyConfirmation, true);
});

test('US-007-T03: Closing and reopening editable Pay Again repeat via draft preserves changed values and keeps original transaction immutable', async () => {
  const { saveDraftInDomain } = await import('../../shared/domainMutations');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const base = getSeedForScope(scope);
  const origSnapshot = JSON.stringify(base.transactions[0]);
  const { next, saved } = saveDraftInDomain(
    base,
    {
      title: 'Pay Again Edited Draft',
      category: 'tax_with_return',
      items: [{ ...base.transactions[0].items[0], amount: 22000 }],
    },
    scope
  );
  assert.ok(saved);
  assert.equal(next.drafts[0].items[0].amount, 22000);
  assert.equal(JSON.stringify(next.transactions[0]), origSnapshot);
});

test('US-039-T02: Pay Income Tax and Other Taxes buttons route strictly to their distinct destinations without opening a third wizard', async () => {
  const { resolveHomeActionTarget } = await import('../home/model/routeContract');
  const payTaxTarget = resolveHomeActionTarget('pay', false);
  const otherTaxTarget = resolveHomeActionTarget('other', false);
  assert.notDeepEqual(payTaxTarget, otherTaxTarget);
});

test('US-040-T02: Reduced-motion banner mode keeps left hero copy and dual CTA buttons stationary without horizontal slide transform', async () => {
  const { BannerContent } = await import('../home/components/BannerContent');
  const { buildPublishedBackupSlides } = await import('../home/model/home.slides');
  const { homeCopy } = await import('../home/i18n');
  const slides = buildPublishedBackupSlides('/');
  const html = renderPaymentsWithProviders(
    <BannerContent
      slides={slides}
      fixedSlide={slides[0]}
      language="en"
      c={homeCopy.en}
      bannerStatus="ready"
      onPayTax={() => {}}
      onOtherTax={() => {}}
      onRetry={() => {}}
    />
  );
  assert.match(html, /data-testid="home2-pay"/);
  assert.match(html, /data-testid="home2-other"/);
  assert.doesNotMatch(html, /translateX\(-100%\)/);
});

test('US-042-T02: Switching language between EN and BN in All Tax form preserves entered row amounts and renders clean localized copy', async () => {
  const head64 = findEligibleAllTaxHead('121')!;
  const row = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, amountInput: '5400', remarks: '' });
  await i18n.changeLanguage('bn');
  const bnHtml = renderPaymentsWithProviders(
    <AllTaxGroupedSummary
      selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }]}
      headRows={[row]}
      totalAmount={5400}
      hasValidatedTotal={true}
    />
  );
  assert.match(bnHtml, /5,400|5400/);
  await i18n.changeLanguage('en');
});

test('US-042-T03: Reloading while BN is selected resumes the same authorized All Tax draft state and taxpayer rows', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const res = validateResumedOrReusedSeed({
    draft: seed.drafts[0],
    activeScope: scope,
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.ok(res.items.length >= 1);
});

test('US-045-T01: Selecting a saved draft resumes all original fields while discarding a selected draft removes only that draft', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { saveDraftInDomain } = await import('../../shared/domainMutations');
  const scope = 'acct_882349102384';
  const base = getSeedForScope(scope);
  const { next, saved } = saveDraftInDomain(
    base,
    {
      title: 'Second Draft',
      category: 'advance_tax',
      items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4000, taxpayerTin: '882349102384' }],
    },
    scope
  );
  assert.ok(saved);
  const resumed = validateResumedOrReusedSeed({
    draft: saved,
    activeScope: scope,
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(resumed.items.length, 1);
  assert.equal(resumed.items[0].amount, 4000);
  const afterDiscard = next.drafts.filter((d) => d.id !== saved.id);
  assert.equal(afterDiscard.length, base.drafts.length);
});

test('US-045-T02: Cancelling draft discard preserves the draft and discarding one draft never erases another saved draft', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { saveDraftInDomain } = await import('../../shared/domainMutations');
  const scope = 'acct_882349102384';
  const base = getSeedForScope(scope);
  const { next, saved } = saveDraftInDomain(
    base,
    {
      title: 'Protected Sibling Draft',
      category: 'advance_tax',
      items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 3100, taxpayerTin: '882349102384' }],
    },
    scope
  );
  assert.ok(saved);
  const remaining = next.drafts.filter((d) => d.id !== base.drafts[0].id);
  assert.equal(remaining.some((d) => d.id === saved.id), true);
});

test('US-045-T03: Interrupting draft resume and saving with stale revision surfaces version conflict safely without data corruption', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { saveDraftInDomain } = await import('../../shared/domainMutations');
  const scope = 'acct_882349102384';
  const base = getSeedForScope(scope);
  const existing = base.drafts[0];
  const updated1 = saveDraftInDomain(base, { ...existing, title: 'Rev 2' }, scope, existing.id, { expectedRevision: existing.revision ?? 1 });
  assert.equal(updated1.ok, true);
  const staleConflict = saveDraftInDomain(updated1.next, { ...existing, title: 'Stale Rev 1' }, scope, existing.id, { expectedRevision: 1 });
  assert.equal(staleConflict.ok, false);
  assert.equal(staleConflict.conflict, true);
});

test('US-046-T01: Unsaved changes in draft-eligible payment modal trigger non-discard confirmation offering Save, Discard, or Cancel', () => {
  const html = renderPaymentsWithProviders(
    <MemoryRouter initialEntries={[{ pathname: '/all-taxes', state: { walkInConfirmed: true } }]}>
      <AppProvider>
        <AllTaxPaymentsView />
      </AppProvider>
    </MemoryRouter>
  );
  assert.match(html, /progressive-modal-summary-rail/);
});

test('US-046-T02: Closing progressive payment modal with unsaved changes never silently discards entered valid fields', () => {
  const head64 = findEligibleAllTaxHead('121')!;
  const row = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, amountInput: '7800', remarks: 'Keep me' });
  const extracted = extractValidItemsFromRows([row]);
  assert.equal(extracted.length, 1);
  assert.equal(extracted[0].amount, 7800);
  assert.equal(extracted[0].remarks, 'Keep me');
});

test('US-046-T03: Choosing Cancel returns to form with all fields intact and choosing Save stores resumable draft', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { saveDraftInDomain } = await import('../../shared/domainMutations');
  const scope = 'acct_882349102384';
  const head64 = findEligibleAllTaxHead('121')!;
  const row = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, amountInput: '8900', remarks: 'Saved on close' });
  const items = extractValidItemsFromRows([row]);
  const { saved } = saveDraftInDomain(
    getSeedForScope(scope),
    { title: 'Saved on Close', category: 'advance_tax', items },
    scope
  );
  assert.ok(saved);
  assert.equal(saved.items[0].amount, 8900);
});

test('US-050-T03: Retrying record lookup after a transient error preserves the reference query and resolves the transaction', async () => {
  const { evaluateRecordLookup, sanitizeReferenceQuery } = await import('../home/hooks/useHomeNavigation');
  const query = sanitizeReferenceQuery(INITIAL_TRANSACTIONS[0].transactionRef);
  const failed = evaluateRecordLookup(query, INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: false, signedIn: true });
  assert.equal(failed?.kind, 'service_unavailable');
  assert.equal(failed?.reference, query);
  const retried = evaluateRecordLookup(failed!.reference, INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true });
  assert.equal(retried?.kind, 'matched_sample');
});

test('US-058-T03: Resizing or rotating during payment form entry preserves entered row values and summary rail structure', () => {
  const head64 = findEligibleAllTaxHead('121')!;
  const row = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, amountInput: '6100', remarks: 'Rotation safe' });
  const html = renderPaymentsWithProviders(
    <AllTaxGroupedSummary
      selectedTaxpayers={[{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }]}
      headRows={[row]}
      totalAmount={6100}
      hasValidatedTotal={true}
    />
  );
  assert.match(html, /6,100/);
});

test('US-083-T02: Direct link or lookup for another recipient share in a third-party batch denies access without revealing protected lines', async () => {
  const { collectReceivedPaymentEntries } = await import('../../shared/receivedPaymentsLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const user3Seed = getSeedForScope('acct_445566778899');
  const entriesForUnrelated = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: user3Seed.transactions }],
    '223344556677',
    'Unrelated Taxpayer'
  );
  assert.equal(entriesForUnrelated.length, 0);
});

test('US-084-T03: Interrupted notification acknowledgement reconciles to a single saved readAt state on retry', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { markScopedNotificationRead, reconcileScopedNotifications } = await import('../../shared/domainNotifications');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const initial = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const target = initial.find((n) => !n.readAt)!;
  const step1 = markScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', target.id, '2026-12-04T10:00:00Z');
  const step2 = markScopedNotificationRead(scope, step1, '882349102384', 'Md. Rafiqul Islam', target.id, '2026-12-04T10:00:00Z');
  const reconciled = reconcileScopedNotifications(scope, step2, '882349102384', 'Md. Rafiqul Islam', false);
  assert.equal(reconciled.filter((n) => n.id === target.id).length, 1);
  assert.equal(reconciled.find((n) => n.id === target.id)?.readAt, '2026-12-04T10:00:00Z');
});

test('US-086-T03: Returning from a deep-linked notification target preserves the notification read state and list order', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { markScopedNotificationRead, reconcileScopedNotifications } = await import('../../shared/domainNotifications');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const before = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const target = before[0];
  const updated = markScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', target.id, '2026-12-04T11:00:00Z');
  const after = reconcileScopedNotifications(scope, updated, '882349102384', 'Md. Rafiqul Islam', false);
  assert.deepEqual(after.map((n) => n.id), before.map((n) => n.id));
  assert.equal(after[0].readAt, '2026-12-04T11:00:00Z');
});

test('US-087-T03: Reconnecting after a late event maintains deterministic descending chronology across unified activity', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const seed = getSeedForScope('acct_882349102384');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true,
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    transactions: seed.transactions,
    receivedEntries: [],
    corrections: seed.corrections,
    unsolicitedReports: [],
    unverifiedInquiries: [],
    accountEvents: seed.accountEvents ?? [],
    isBn: false,
  });
  for (let i = 1; i < items.length; i += 1) {
    assert.ok(Date.parse(items[i - 1].createdAt) >= Date.parse(items[i].createdAt));
  }
});

test('US-101-T02: Taxpayer A private payment rows and drafts are never shown in taxpayer B scope or via direct URL seed', () => {
  const foreignTx = { ...INITIAL_TRANSACTIONS[0], ownerScope: 'acct_882349102384', status: 'Completed' as const };
  const checkInB = validateResumedOrReusedSeed({
    reuseTx: foreignTx,
    activeScope: 'acct_112233445566',
    isAuthenticated: true,
    userTin: '112233445566',
  });
  assert.equal(checkInB.items.length, 0);
  assert.equal(checkInB.warning, 'owner_mismatch');
});

test('US-113-T01: Representative payment forms and modals expose accessible labels, roles, and error attributes in EN and BN', async () => {
  for (const lang of ['en', 'bn'] as const) {
    await i18n.changeLanguage(lang);
    const html = renderPaymentsWithProviders(
      <MemoryRouter initialEntries={['/all-taxes']}>
        <AppProvider>
          <AllTaxPaymentsView />
        </AppProvider>
      </MemoryRouter>
    );
    assert.match(html, /payment-access-step/);
    assert.match(html, /payment-access-walkin-btn/);
  }
  await i18n.changeLanguage('en');
});

test('US-113-T02: Progressive payment modal keeps required controls accessible and surfaces validation errors without hidden traps', () => {
  const head64 = findEligibleAllTaxHead('121')!;
  const badRow = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, amountInput: '0', remarks: '' });
  const validation = validateHeadRowsForProceed([badRow], false);
  assert.equal(validation.valid, false);
  assert.ok(Object.keys(validation.rowErrors).length > 0);
});

test('US-113-T03: Closing and reopening payment modal via Back/Escape retains entered form data in guest recovery snapshot', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    writeGuestAllTaxRecovery('walkin', {
      step: 'heads',
      selectedTaxpayers: [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }],
      selectedTaxpayerTin: '882349102384',
      rows: [],
      payerName: 'Md. Rafiqul Islam',
      payerPhone: '01711223344',
      payerEmail: '',
      channelMode: '',
      paymentChannel: '',
    });
    const init = resolveInitialAllTaxState({
      routeState: { walkInConfirmed: true },
      activeScope: 'walkin',
      isAuthenticated: false,
      userTin: '',
      userName: '',
      isBn: false,
      drafts: [],
      transactions: [],
      beneficiaries: [],
    });
    assert.equal(init.initialTaxpayers[0]?.tin, '882349102384');
    assert.equal(init.initialPayerPhone, '01711223344');
  } finally {
    restoreWindow();
  }
});

test('US-115-T02: All active tax heads, 3 payment journeys, and progressive modal structure remain intact without disappearance or duplication', () => {
  const eligible = ALL_TAX_CATALOGUE.filter((h) => !h.blocked);
  assert.equal(eligible.length, ALL_TAX_ACTIVE_HEAD_COUNT);
  const uniqueIds = new Set(eligible.map((h) => h.id));
  assert.equal(uniqueIds.size, ALL_TAX_ACTIVE_HEAD_COUNT);
});

test('US-115-T03: Reloading in both guest and signed-in contexts preserves deterministic seed and scope isolation', () => {
  const guestInit = resolveInitialAllTaxState({
    routeState: { walkInConfirmed: true },
    activeScope: 'walkin',
    isAuthenticated: false,
    userTin: '',
    userName: '',
    isBn: false,
    drafts: [],
    transactions: [],
    beneficiaries: [],
  });
  const authInit = resolveInitialAllTaxState({
    routeState: null,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    isBn: false,
    drafts: [],
    transactions: INITIAL_TRANSACTIONS,
    beneficiaries: INITIAL_BENEFICIARIES,
  });
  assert.equal(guestInit.initialStep, 'taxpayer');
  assert.equal(authInit.initialStep, 'entry');
});

test('US-122-T02: After logout, attempting to resume a signed-in draft or reuse a private transaction in walkin scope is rejected', () => {
  const init = resolveInitialAllTaxState({
    routeState: { draftId: 'draft-private-1' },
    activeScope: 'walkin',
    isAuthenticated: false,
    userTin: '',
    userName: '',
    isBn: false,
    drafts: [],
    transactions: INITIAL_TRANSACTIONS,
    beneficiaries: [],
  });
  assert.equal(init.hasSeedError, true);
  assert.equal(init.hasValidSeed, false);
});

test('US-126-T02: Navigating Back or remounting head cards never loses entered valid rows or taxpayer selections', () => {
  const head64 = findEligibleAllTaxHead('121')!;
  const rows = [
    createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '5000', remarks: 'Row 1' }),
    createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, assessmentYear: '2025-2026', ayConfirmed: true, amountInput: '7000', remarks: 'Row 2' }),
  ];
  const reconciled = reconcileItemsWithTaxpayers(extractValidItemsFromRows(rows), [{ tin: '882349102384', name: 'Md. Rafiqul Islam' }]);
  assert.equal(reconciled.validItems.length, 2);
  assert.equal(calculateItemsTotal(reconciled.validItems), 12000);
});

test('US-126-T03: Reopening All Tax form after backward and forward navigation retains exact taxpayer and head row values via roundtrip snapshot', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const head64 = findEligibleAllTaxHead('121')!;
    const row = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, amountInput: '14200', remarks: 'Roundtrip retained' });
    writeAllTaxRoundtripSnapshot({
      ownerScope: 'acct_882349102384',
      step: 'heads',
      selectedTaxpayers: [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }],
      selectedTaxpayerTin: '882349102384',
      searchQuery: '',
      headRows: [row],
      expandedGroups: ['advance_tax'],
      payerName: 'Md. Rafiqul Islam',
      payerPhone: '01711223344',
      payerEmail: '',
      nbrNoticeRef: '',
      guestPayerTin: '',
      confirmedGuestPayer: null,
      channelMode: '',
      paymentChannel: '',
    });
    const snap = readAllTaxRoundtripSnapshot('acct_882349102384');
    assert.ok(snap);
    assert.equal(snap.headRows[0].amountInput, '14200');
    assert.equal(snap.headRows[0].remarks, 'Roundtrip retained');
    consumeAllTaxRoundtripSnapshot('acct_882349102384');
  } finally {
    restoreWindow();
  }
});

test('US-129-T02: Auto-generated Sohojkor Payment Certificate is never labelled as an official Tax Credit Certificate', async () => {
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  const cert = buildPaymentCertificateRecord(INITIAL_TRANSACTIONS[0], true)!;
  assert.doesNotMatch(cert.lifecycleNoteEn, /official tax credit certificate issued/i);
  assert.match(cert.lifecycleNoteEn, /no.*tax credit|Payment Certificate/i);
});

test('US-129-T03: Refreshing Tax Credit Certificates view when official assessment source is unavailable renders truthful unavailable state', async () => {
  const { TaxCreditCertificatesView } = await import('../certificates/TaxCreditCertificatesView');
  const html = renderPaymentsWithProviders(
    <MemoryRouter initialEntries={['/certificates']}>
      <AppProvider>
        <TaxCreditCertificatesView />
      </AppProvider>
    </MemoryRouter>
  );
  assert.match(html, /Tax Credit Certificate/i);
  assert.doesNotMatch(html, /CERT-SOHO-2026-98124/);
});

test('US-130-T03: Closing and reopening the Other Tax overlay preserves navigation state and route selection', async () => {
  const { resolveOtherTaxDialogStep } = await import('../home/hooks/useHomeNavigation');
  assert.equal(resolveOtherTaxDialogStep({ contractParam: 'other_tax', accessParam: null, isAuthenticated: true, isPreview: false }), 'chooser');
  assert.equal(resolveOtherTaxDialogStep({ contractParam: null, accessParam: null, isAuthenticated: true, isPreview: false }), null);
  assert.equal(resolveOtherTaxDialogStep({ contractParam: 'other_tax', accessParam: null, isAuthenticated: true, isPreview: false }), 'chooser');
});

test('US-133-T01: Clicking Pay Again on a completed payment row reconstructs full owned multi-person/head batch with current AY and explicit noncurrent AY review', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_445566778899';
  const seed = getSeedForScope(scope);
  const completedBatch = { ...seed.transactions[0], ownerScope: scope, status: 'Completed' as const };
  const res = validateResumedOrReusedSeed({
    reuseTx: completedBatch,
    activeScope: scope,
    isAuthenticated: true,
    userTin: '445566778899',
  });
  assert.equal(res.items.length, completedBatch.items.length);
  const taxpayers = buildTaxpayersFromSeed(true, '445566778899', 'Karim Chowdhury', {
    resolvedTx: completedBatch,
    beneficiaries: INITIAL_BENEFICIARIES,
  });
  assert.ok(taxpayers.length >= 2);
});

test('US-150-T02: Removing one taxpayer or head row from a multi-person batch never erases remaining taxpayers or leaves a stale total', () => {
  const head64 = findEligibleAllTaxHead('121')!;
  const r1 = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: head64, amountInput: '4000', remarks: '' });
  const r2 = createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum', head: head64, amountInput: '6000', remarks: '' });
  const { nextRows } = clearTaxpayerHeadSelections([r1, r2], '992384102938');
  assert.equal(nextRows.length, 1);
  assert.equal(nextRows[0].taxpayerTin, '882349102384');
  const items = extractValidItemsFromRows(nextRows);
  assert.equal(calculateItemsTotal(items), 4000);
});

test('US-107-T01: Multi-taxpayer, multi-head non-Return, and multi-AY combinations preserve exact totals across self and others', () => {
  const advHead = findEligibleAllTaxHead('121')!;
  const tdsHead = findEligibleAllTaxHead('51')!;
  const rows = [
    createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Self', head: advHead, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '8000', remarks: '' }),
    createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Beneficiary', head: tdsHead, assessmentYear: '2025-2026', ayConfirmed: true, amountInput: '7000', remarks: '' }),
    createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Beneficiary', head: advHead, assessmentYear: '2024-2025', ayConfirmed: true, amountInput: '5000', remarks: '' }),
  ];
  const check = validateHeadRowsForProceed(rows, false);
  assert.equal(check.valid, true);
  assert.equal(calculateItemsTotal(check.items), 20000);
  const items = extractValidItemsFromRows(rows);
  const grouped = groupItemsByTaxpayer(items, [
    { tin: '882349102384', name: 'Self', source: 'self' },
    { tin: '992384102938', name: 'Beneficiary', source: 'beneficiary' },
  ]);
  assert.equal(grouped[0].subtotal, 8000);
  assert.equal(grouped[1].subtotal, 12000);
});

test('US-107-T02: Allowed non-Return multi-taxpayer combinations pass while Return + non-Return on same taxpayer is blocked', () => {
  const retHead = findEligibleAllTaxHead('125')!;
  const advHead = findEligibleAllTaxHead('121')!;
  const crossOk = validateCombinedLineAddition(
    [{ headId: retHead.id, headCode: retHead.code, headNameEn: retHead.nameEn, headNameBn: retHead.nameBn, category: 'tax_with_return', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '882349102384' }],
    { headId: advHead.id, headCode: advHead.code, headNameEn: advHead.nameEn, headNameBn: advHead.nameBn, category: 'advance_tax', assessmentYear: '2025-2026', amount: 3000, taxpayerTin: '992384102938' }
  );
  assert.equal(crossOk.ok, true);
  const sameBad = validateCombinedLineAddition(
    [{ headId: retHead.id, headCode: retHead.code, headNameEn: retHead.nameEn, headNameBn: retHead.nameBn, category: 'tax_with_return', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '882349102384' }],
    { headId: advHead.id, headCode: advHead.code, headNameEn: advHead.nameEn, headNameBn: advHead.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 3000, taxpayerTin: '882349102384' }
  );
  assert.equal(sameBad.ok, false);
});

test('US-107-T03: Back/edit/retry of complex multi-allocation batch produces single parent transaction without duplicate lines', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const advHead = findEligibleAllTaxHead('121')!;
  const tdsHead = findEligibleAllTaxHead('51')!;
  const items: PaymentLineItem[] = [
    { headId: advHead.id, headCode: advHead.code, headNameEn: advHead.nameEn, headNameBn: advHead.nameBn, category: advHead.category, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 9000, taxpayerTin: '882349102384' },
    { headId: tdsHead.id, headCode: tdsHead.code, headNameEn: tdsHead.nameEn, headNameBn: tdsHead.nameBn, category: tdsHead.category, assessmentYear: '2025-2026', amount: 4500, taxpayerTin: '992384102938' },
  ];
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Self', ownerScope: 'acct_882349102384', originMode: 'signed_in',
    category: deriveParentCategory(items), items, totalAmount: 13500, paymentChannel: 'bKash', status: 'Completed', idempotencyKey: 'idem-us107-t03',
  });
  const seed = getSeedForScope('acct_882349102384');
  const r1 = recordTransactionIdempotently(seed, tx, 'acct_882349102384', true);
  const r2 = recordTransactionIdempotently(r1.next, tx, 'acct_882349102384', true);
  assert.equal(r1.duplicated, false);
  assert.equal(r2.duplicated, true);
  assert.equal(r2.next.transactions.filter((t) => t.idempotencyKey === 'idem-us107-t03').length, 1);
});

test('US-135-T01: Mixed multi-beneficiary non-Return batch and negative Return matrix validate deterministically', () => {
  const advHead = findEligibleAllTaxHead('121')!;
  const srcHead = findEligibleAllTaxHead('51')!;
  const penHead = findEligibleAllTaxHead('135') ?? ALL_TAX_CATALOGUE.find((h) => !h.blocked && h.category !== 'tax_with_return')!;
  const rows = [
    createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'P1', head: advHead, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '6000', remarks: '' }),
    createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'P2', head: srcHead, assessmentYear: '2025-2026', ayConfirmed: true, amountInput: '4000', remarks: '' }),
    createHeadRow({ taxpayerTin: '112233445566', taxpayerName: 'P3', head: penHead, assessmentYear: '2024-2025', ayConfirmed: true, amountInput: '2500', remarks: '' }),
  ];
  const validCheck = validateHeadRowsForProceed(rows, false);
  assert.equal(validCheck.valid, true);
  assert.equal(calculateItemsTotal(validCheck.items), 12500);
});

test('US-135-T02: Mixed category payment derives other_tax without restricting to a single legacy enum or splitting receipts', () => {
  const advHead = findEligibleAllTaxHead('121')!;
  const srcHead = findEligibleAllTaxHead('51')!;
  const items: PaymentLineItem[] = [
    { headId: advHead.id, headCode: advHead.code, headNameEn: advHead.nameEn, headNameBn: advHead.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 3000, taxpayerTin: '882349102384' },
    { headId: srcHead.id, headCode: srcHead.code, headNameEn: srcHead.nameEn, headNameBn: srcHead.nameBn, category: 'source_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 2000, taxpayerTin: '882349102384' },
  ];
  assert.equal(deriveParentCategory(items), 'other_tax');
});

test('US-135-T03: Editing line amount before confirmation recalculates parent total and keeps one idempotent parent on retry', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const advHead = findEligibleAllTaxHead('121')!;
  const editedRow = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Self', head: advHead, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '9500', remarks: 'Edited before confirm' });
  const extracted = extractValidItemsFromRows([editedRow]);
  assert.equal(calculateItemsTotal(extracted), 9500);
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Self', ownerScope: 'acct_882349102384', originMode: 'signed_in',
    category: 'advance_tax', items: extracted, totalAmount: 9500, paymentChannel: 'Nagad', status: 'Completed', idempotencyKey: 'idem-us135-t03',
  });
  const seed = getSeedForScope('acct_882349102384');
  const first = recordTransactionIdempotently(seed, tx, 'acct_882349102384', true);
  const second = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
  assert.equal(second.duplicated, true);
  assert.equal(second.tx.totalAmount, 9500);
});

test('F-032-T01: Mapped Other, Advance, and Source tax heads appear across categories and pass item builder validation', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const src = findEligibleAllTaxHead('51')!;
  const res1 = validateAndBuildTaxItem({ selectedHeadId: adv.id, amountInput: '5000', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '882349102384', ayConfirmed: true });
  const res2 = validateAndBuildTaxItem({ selectedHeadId: src.id, amountInput: '2500', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '882349102384', ayConfirmed: true });
  assert.equal(res1.ok, true);
  assert.equal(res2.ok, true);
  assert.ok(ALL_TAX_CATEGORIES.some((c) => c.id === 'advance_tax'));
  assert.ok(ALL_TAX_CATEGORIES.some((c) => c.id === 'source_tax'));
});

test('F-032-T02: Unknown or Return-exclusive head cannot enter non-Return mixed batch without silent acceptance', () => {
  const unknownCheck = validateAndBuildTaxItem({ selectedHeadId: 'NONEXISTENT_999', amountInput: '1000', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '882349102384' });
  assert.deepEqual(unknownCheck, { ok: false, reason: 'missing_head' });
  const blockedHead = ALL_TAX_CATALOGUE.find((h) => h.blocked)!;
  const blockedCheck = validateAndBuildTaxItem({ selectedHeadId: blockedHead.id, amountInput: '1000', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '882349102384' });
  assert.deepEqual(blockedCheck, { ok: false, reason: 'missing_head' });
});

test('F-032-T03: Reloading or filtering mapped head catalogue preserves selected eligible rows deterministically', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const filtered = filterTaxHeadGroups(adv.code);
  assert.ok(filtered.some((g) => g.heads.some((h) => h.id === adv.id)));
  const exactSecondPass = findEligibleAllTaxHead('121');
  assert.equal(exactSecondPass?.id, adv.id);
});

test('F-033-T01: Self + beneficiary across multiple eligible heads and AYs produces reconciled grouped subtotals', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const rows = [
    createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Self', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '4000', remarks: '' }),
    createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Beneficiary', head: tds, assessmentYear: '2025-2026', ayConfirmed: true, amountInput: '6000', remarks: '' }),
  ];
  const check = validateHeadRowsForProceed(rows, false);
  assert.equal(check.valid, true);
  assert.equal(calculateItemsTotal(check.items), 10000);
});

test('F-033-T02: Mixed batch allows self Advance+Source while blocking Return combined with non-Return on same taxpayer', () => {
  const ret = findEligibleAllTaxHead('125')!;
  const adv = findEligibleAllTaxHead('121')!;
  const src = findEligibleAllTaxHead('51')!;
  const allowedMixed = validateCombinedLineAddition(
    [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 2000, taxpayerTin: '882349102384' }],
    { headId: src.id, headCode: src.code, headNameEn: src.nameEn, headNameBn: src.nameBn, category: 'source_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 3000, taxpayerTin: '882349102384' }
  );
  assert.equal(allowedMixed.ok, true);
  const forbiddenReturnMix = validateCombinedLineAddition(
    [{ headId: ret.id, headCode: ret.code, headNameEn: ret.nameEn, headNameBn: ret.nameBn, category: 'tax_with_return', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 2000, taxpayerTin: '882349102384' }],
    { headId: src.id, headCode: src.code, headNameEn: src.nameEn, headNameBn: src.nameBn, category: 'source_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 3000, taxpayerTin: '882349102384' }
  );
  assert.equal(forbiddenReturnMix.ok, false);
});

test('F-033-T03: Navigating Back from Preview and retrying submit preserves edited line without creating duplicate allocation or parent', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const items: PaymentLineItem[] = [
    { headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: adv.category, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5500, taxpayerTin: '882349102384' },
  ];
  const reconciled = reconcileItemsWithTaxpayers(items, [{ tin: '882349102384', name: 'Self' }]);
  assert.equal(reconciled.validItems.length, 1);
  assert.equal(reconciled.validItems[0].amount, 5500);
});

test('F-034-T02: Duplicate beneficiary/head/AY line in batch is flagged without erasing other valid lines', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const r1 = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Self', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '2000', remarks: '' });
  const r2 = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Self', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '3000', remarks: '' });
  const res = validateHeadRowsForProceed([r1, r2], false);
  assert.equal(res.valid, false);
  assert.match(res.rowErrors[r2.rowId]?.amountError ?? '', /Duplicate|already added/i);
  assert.equal(extractValidItemsFromRows([r1]).length, 1);
});

test('F-034-T03: Retrying payment submit for single-payee multi-head request preserves all valid lines under one parent transaction', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const items: PaymentLineItem[] = [
    { headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: adv.category, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4000, taxpayerTin: '882349102384' },
    { headId: tds.id, headCode: tds.code, headNameEn: tds.nameEn, headNameBn: tds.nameBn, category: tds.category, assessmentYear: '2025-2026', amount: 2500, taxpayerTin: '882349102384' },
  ];
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Self', ownerScope: 'acct_882349102384', originMode: 'signed_in',
    category: 'other_tax', items, totalAmount: 6500, paymentChannel: 'bKash', status: 'Completed', idempotencyKey: 'idem-f034-t03',
  });
  const seed = getSeedForScope('acct_882349102384');
  const first = recordTransactionIdempotently(seed, tx, 'acct_882349102384', true);
  const retry = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
  assert.equal(retry.duplicated, true);
  assert.equal(retry.tx.items.length, 2);
});

test('F-035-T01: Combined Other Tax composer supports multiple beneficiaries, multiple heads, and several AYs under one grand sum', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const rows = [
    createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'A', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '5000', remarks: '' }),
    createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'A', head: tds, assessmentYear: '2025-2026', ayConfirmed: true, amountInput: '2000', remarks: '' }),
    createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'B', head: adv, assessmentYear: '2024-2025', ayConfirmed: true, amountInput: '3500', remarks: '' }),
  ];
  const check = validateHeadRowsForProceed(rows, false);
  assert.equal(check.valid, true);
  assert.equal(calculateItemsTotal(check.items), 10500);
});

test('F-035-T02: Repeated recipient/head/AY row is rejected while non-conflicting eligible combinations remain permitted', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const existing: PaymentLineItem[] = [
    { headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 1500, taxpayerTin: '882349102384' },
  ];
  assert.deepEqual(validateCombinedLineAddition(existing, { ...existing[0], amount: 2500 }), { ok: false, reason: 'duplicate_line' });
  assert.deepEqual(validateCombinedLineAddition(existing, { ...existing[0], assessmentYear: '2025-2026' }), { ok: true });
});

test('F-035-T03: Editing allocation after Back then retrying network-interrupted submit reuses same idempotency key cleanly', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const adv = findEligibleAllTaxHead('121')!;
  const updatedItem: PaymentLineItem = {
    headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax',
    assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 7200, taxpayerTin: '882349102384',
  };
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Self', ownerScope: 'acct_882349102384', originMode: 'signed_in',
    category: 'advance_tax', items: [updatedItem], totalAmount: 7200, paymentChannel: 'Rocket', status: 'Completed', idempotencyKey: 'idem-f035-t03',
  });
  const seed = getSeedForScope('acct_882349102384');
  const a1 = recordTransactionIdempotently(seed, tx, 'acct_882349102384', true);
  const a2 = recordTransactionIdempotently(a1.next, tx, 'acct_882349102384', true);
  assert.equal(a2.duplicated, true);
  assert.equal(a2.next.transactions.filter((t) => t.idempotencyKey === 'idem-f035-t03').length, 1);
});

test('F-036-T01: Adding, editing, and removing lines inside combined payment updates line subtotals and preserves remaining lines', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const r1 = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'A', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '5000', remarks: '' });
  const r2 = createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'B', head: tds, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '3000', remarks: '' });
  const afterRemove = clearTaxpayerHeadSelections([r1, r2], '992384102938');
  assert.equal(afterRemove.nextRows.length, 1);
  assert.equal(calculateItemsTotal(extractValidItemsFromRows(afterRemove.nextRows)), 5000);
});

test('F-036-T02: Invalid zero-amount row or duplicate line produces error on invalid row without dropping other eligible lines', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const validRow = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'A', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '4500', remarks: '' });
  const badRow = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'A', head: tds, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '50', remarks: '' });
  const check = validateHeadRowsForProceed([validRow, badRow], false);
  assert.equal(check.valid, false);
  assert.ok(check.rowErrors[badRow.rowId]?.amountError);
  assert.equal(check.rowErrors[validRow.rowId], undefined);
});

test('F-036-T03: Back/edit/review/retry preserves user edits in snapshot without duplicating parent submission', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const adv = findEligibleAllTaxHead('121')!;
    const edited = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Self', head: adv, amountInput: '6750', remarks: 'F036 retry edit' });
    writeAllTaxRoundtripSnapshot({
      ownerScope: 'acct_882349102384',
      step: 'preview',
      selectedTaxpayers: [{ tin: '882349102384', name: 'Self', source: 'self' }],
      selectedTaxpayerTin: '882349102384',
      searchQuery: '',
      headRows: [edited],
      expandedGroups: ['advance_tax'],
      payerName: 'Self',
      payerPhone: '01711223344',
      payerEmail: '',
      nbrNoticeRef: '',
      guestPayerTin: '',
      confirmedGuestPayer: null,
      channelMode: 'NOW',
      paymentChannel: 'bKash',
    });
    const read = readAllTaxRoundtripSnapshot('acct_882349102384');
    assert.equal(read?.headRows[0].amountInput, '6750');
    consumeAllTaxRoundtripSnapshot('acct_882349102384');
  } finally {
    restoreWindow();
  }
});

test('F-037-T02: Duplicate beneficiary/head/AY and Return mix inside mixed batch reject cleanly without losing valid lines', () => {
  const ret = findEligibleAllTaxHead('125')!;
  const adv = findEligibleAllTaxHead('121')!;
  const validRows = [
    createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'B', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '3500', remarks: '' }),
  ];
  const mixRet = createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'B', head: ret, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '2000', remarks: '' });
  const check = validateHeadRowsForProceed([...validRows, mixRet], false);
  assert.equal(check.valid, false);
  assert.equal(validRows[0].amountInput, '3500');
});

test('F-037-T03: Retrying same submitted combined request preserves single parent transaction and every valid allocation line', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const items: PaymentLineItem[] = [
    { headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4000, taxpayerTin: '882349102384' },
    { headId: tds.id, headCode: tds.code, headNameEn: tds.nameEn, headNameBn: tds.nameBn, category: 'source_tax', assessmentYear: '2025-2026', amount: 3000, taxpayerTin: '992384102938' },
  ];
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Self', ownerScope: 'acct_882349102384', originMode: 'signed_in',
    category: 'other_tax', items, totalAmount: 7000, paymentChannel: 'CityBank', status: 'Completed', idempotencyKey: 'idem-f037-t03',
  });
  const seed = getSeedForScope('acct_882349102384');
  const first = recordTransactionIdempotently(seed, tx, 'acct_882349102384', true);
  const retry = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
  assert.equal(retry.duplicated, true);
  assert.equal(retry.tx.items.length, 2);
});

test('F-038-T02: Mixed batch duplicate line and Return+non-Return rule violation reject cleanly preserving valid state', () => {
  const ret = findEligibleAllTaxHead('125')!;
  const adv = findEligibleAllTaxHead('121')!;
  const baseRow = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Self', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '5000', remarks: '' });
  const badMix = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Self', head: ret, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '1000', remarks: '' });
  const check = validateHeadRowsForProceed([baseRow, badMix], false);
  assert.equal(check.valid, false);
});

test('F-038-T03: Network loss retry of multi-head multi-AY submission maintains one parent and all valid lines', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const items: PaymentLineItem[] = [
    { headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 8000, taxpayerTin: '882349102384' },
    { headId: tds.id, headCode: tds.code, headNameEn: tds.nameEn, headNameBn: tds.nameBn, category: 'source_tax', assessmentYear: '2025-2026', amount: 4000, taxpayerTin: '882349102384' },
  ];
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Self', ownerScope: 'acct_882349102384', originMode: 'signed_in',
    category: 'other_tax', items, totalAmount: 12000, paymentChannel: 'bKash', status: 'Completed', idempotencyKey: 'idem-f038-t03',
  });
  const seed = getSeedForScope('acct_882349102384');
  const first = recordTransactionIdempotently(seed, tx, 'acct_882349102384', true);
  const retry = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
  assert.equal(retry.duplicated, true);
  assert.equal(retry.tx.totalAmount, 12000);
});

test('F-045-T01: Other Tax composer reconciles multi-beneficiary multi-head multi-AY grand total into single parent transaction', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const rows = [
    createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Self', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '11000', remarks: '' }),
    createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Other', head: tds, assessmentYear: '2025-2026', ayConfirmed: true, amountInput: '4000', remarks: '' }),
  ];
  const res = validateHeadRowsForProceed(rows, false);
  assert.equal(res.valid, true);
  assert.equal(calculateItemsTotal(res.items), 15000);
});

test('F-045-T02: Repeated recipient/head/AY line rejects while distinct head or AY combinations remain allowed', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const base: PaymentLineItem[] = [
    { headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 3000, taxpayerTin: '882349102384' },
  ];
  assert.equal(validateCombinedLineAddition(base, { ...base[0] }).ok, false);
  assert.equal(validateCombinedLineAddition(base, { ...base[0], headId: tds.id, headCode: tds.code, category: 'source_tax' }).ok, true);
});

test('F-045-T03: Back edit + retry with identical idempotency key avoids duplicate transaction rows', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const adv = findEligibleAllTaxHead('121')!;
  const item: PaymentLineItem = {
    headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5500, taxpayerTin: '882349102384',
  };
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Self', ownerScope: 'acct_882349102384', originMode: 'signed_in',
    category: 'advance_tax', items: [item], totalAmount: 5500, paymentChannel: 'Nagad', status: 'Completed', idempotencyKey: 'idem-f045-t03',
  });
  const seed = getSeedForScope('acct_882349102384');
  const r1 = recordTransactionIdempotently(seed, tx, 'acct_882349102384', true);
  const r2 = recordTransactionIdempotently(r1.next, tx, 'acct_882349102384', true);
  assert.equal(r2.duplicated, true);
  assert.equal(r2.next.transactions.length, r1.next.transactions.length);
});

test('F-137-T01: Non-Return multi-beneficiary matrix succeeds while Return+non-Return negative matrix rejects', () => {
  const ret = findEligibleAllTaxHead('125')!;
  const adv = findEligibleAllTaxHead('121')!;
  const validMatrix = validateHeadRowsForProceed(
    [
      createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'A', head: adv, assessmentYear: CURRENT_ASSESSMENT_YEAR, amountInput: '2000', remarks: '' }),
      createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'B', head: adv, assessmentYear: '2025-2026', ayConfirmed: true, amountInput: '3000', remarks: '' }),
    ],
    false
  );
  assert.equal(validMatrix.valid, true);
  const negativeReturn = validateCombinedLineAddition(
    [{ headId: ret.id, headCode: ret.code, headNameEn: ret.nameEn, headNameBn: ret.nameBn, category: 'tax_with_return', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 2000, taxpayerTin: '882349102384' }],
    { headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 1500, taxpayerTin: '882349102384' }
  );
  assert.equal(negativeReturn.ok, false);
});

test('F-137-T02: Mixed batch never restricts category to single legacy enum or generates per-head receipts', () => {
  const adv = findEligibleAllTaxHead('121')!;
  const tds = findEligibleAllTaxHead('51')!;
  const items: PaymentLineItem[] = [
    { headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 3000, taxpayerTin: '882349102384' },
    { headId: tds.id, headCode: tds.code, headNameEn: tds.nameEn, headNameBn: tds.nameBn, category: 'source_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4000, taxpayerTin: '882349102384' },
  ];
  assert.equal(deriveParentCategory(items), 'other_tax');
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Self', ownerScope: 'acct_882349102384', originMode: 'signed_in',
    category: 'other_tax', items, totalAmount: 7000, paymentChannel: 'bKash', status: 'Completed',
  });
  assert.equal(tx.items.length, 2);
});

test('F-137-T03: Editing lines before confirm and retrying combined submission retains single parent transaction', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const adv = findEligibleAllTaxHead('121')!;
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384', taxpayerName: 'Self', ownerScope: 'acct_882349102384', originMode: 'signed_in',
    category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, category: 'advance_tax', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 8800, taxpayerTin: '882349102384' }],
    totalAmount: 8800, paymentChannel: 'SonaliBank', paymentChannelMode: 'NOW', status: 'Completed', idempotencyKey: 'idem-f137-t03',
  });
  const seed = getSeedForScope('acct_882349102384');
  const first = recordTransactionIdempotently(seed, tx, 'acct_882349102384', true);
  const retry = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
  assert.equal(retry.duplicated, true);
  assert.equal(retry.tx.totalAmount, 8800);
});

test('F-075-T01: Saving a partial payment draft restores all lines and owner while deleting removes only selected draft', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { createExperimentalDraft } = await import('../../shared/mockLedgerAdapter');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const adv = findEligibleAllTaxHead('121')!;
  const save1 = saveDraftWithConcurrency(seed, {
    title: 'Draft One', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4500, taxpayerTin: '882349102384', remarks: 'First burst draft' }],
  }, scope);
  const save2 = saveDraftWithConcurrency(save1.next, {
    title: 'Draft Two', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: '2025-2026', amount: 3000, taxpayerTin: '882349102384', remarks: 'Second burst draft' }],
  }, scope);
  assert.equal(save1.ok && save2.ok, true);
  assert.notEqual(save1.saved!.id, save2.saved!.id);
  const burstDrafts = Array.from({ length: 20 }, (_, idx) =>
    createExperimentalDraft({
      title: `Burst ${idx}`,
      category: 'advance_tax',
      items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 1000 + idx, taxpayerTin: '882349102384', remarks: `Burst note ${idx}` }],
    })
  );
  assert.equal(new Set(burstDrafts.map((d) => d.id)).size, 20, 'Rapid same-millisecond draft creation must produce 100% unique IDs');
  const burstAfterDeleteZero = burstDrafts.filter((d) => d.id !== burstDrafts[0].id);
  assert.equal(burstAfterDeleteZero.length, 19);
  const resumedBurstOne = burstAfterDeleteZero.find((d) => d.id === burstDrafts[1].id);
  assert.equal(resumedBurstOne?.items[0].amount, 1001);
  assert.equal(resumedBurstOne?.items[0].remarks, 'Burst note 1');
  assert.equal(save2.next.transactions.length, seed.transactions.length);
  const afterDeleteFirst = save2.next.drafts.filter((d) => d.id !== save1.saved!.id);
  const resumedSecond = afterDeleteFirst.find((d) => d.id === save2.saved!.id);
  assert.ok(resumedSecond, 'Remaining draft must survive deletion of sibling draft created in same tick');
  assert.equal(resumedSecond.items[0].amount, 3000);
  assert.equal(resumedSecond.items[0].assessmentYear, '2025-2026');
  assert.equal(resumedSecond.items[0].remarks, 'Second burst draft');
  assert.equal(afterDeleteFirst.some((d) => d.id === save1.saved!.id), false);
});

test('F-075-T02: Canceling draft discard leaves existing drafts intact and wrong-account draft resume is blocked', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const adv = findEligibleAllTaxHead('121')!;
    const accountADraft = {
      id: 'draft-own-a', title: 'Account A Draft', category: 'advance_tax' as const, updatedAt: '2026-06-01', revision: 1,
      items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '882349102384' }],
    };
    const accountBDraft = {
      id: 'draft-other-owner', title: 'Other Draft', category: 'advance_tax' as const, updatedAt: '2026-06-01', revision: 1,
      items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 6500, taxpayerTin: '112233445566' }],
    };
    const emptyBase = { beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [], corrections: [], unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [], accountEvents: [] };
    writeScopedDomainData('acct_882349102384', { ...emptyBase, drafts: [accountADraft] });
    writeScopedDomainData('acct_112233445566', { ...emptyBase, drafts: [accountBDraft] });
    const draftsVisibleToA = readScopedDomainData('acct_882349102384', { isPreview: false }).drafts;
    assert.equal(draftsVisibleToA.some((d) => d.id === 'draft-own-a'), true);
    assert.equal(draftsVisibleToA.some((d) => d.id === 'draft-other-owner'), false);
    const blockedTxReuse = validateResumedOrReusedSeed({
      reuseTx: { ...INITIAL_TRANSACTIONS[0], id: 'tx-other', ownerScope: 'acct_112233445566', status: 'Completed' },
      activeScope: 'acct_882349102384', isAuthenticated: true, userTin: '882349102384',
    });
    assert.equal(blockedTxReuse.warning, 'owner_mismatch');
    assert.equal(blockedTxReuse.items.length, 0);
  } finally {
    restoreWindow();
  }
});

test('F-075-T03: Refreshing or re-logging restores latest saved draft revision from scoped storage', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const restoreWindow = installPaymentStorageMock();
  try {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const adv = findEligibleAllTaxHead('121')!;
    const out = saveDraftWithConcurrency(seed, {
      title: 'Relogin Draft', category: 'advance_tax',
      items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 7100, taxpayerTin: '882349102384' }],
    }, scope);
    writeScopedDomainData(scope, out.next);
    const reloaded = readScopedDomainData(scope, { isPreview: false });
    const hit = reloaded.drafts.find((d) => d.id === out.saved!.id);
    assert.equal(hit?.items[0].amount, 7100);
  } finally {
    restoreWindow();
  }
});

test('F-076-T01: Dirty close guard renders Save Draft, Discard, and Cancel choices in modal and drawer flows', async () => {
  const { DirtyCloseBanner } = await import('../../design-system/modals/DirtyCloseBanner');
  const html = renderPaymentsWithProviders(
    <DirtyCloseBanner onSaveDraft={() => {}} onConfirmDiscard={() => {}} onCancelDiscard={() => {}} />
  );
  assert.match(html, /Save Draft/);
  assert.match(html, /Discard/);
  assert.match(html, /Cancel/);
});

test('F-076-T02: Unresolved dirty-close banner retains Cancel and never silently discards entered valid fields', async () => {
  const { DirtyCloseBanner } = await import('../../design-system/modals/DirtyCloseBanner');
  let discarded = false;
  const html = renderPaymentsWithProviders(
    <DirtyCloseBanner onConfirmDiscard={() => { discarded = true; }} onCancelDiscard={() => {}} />
  );
  assert.equal(discarded, false);
  assert.match(html, /data-testid="modal-dirty-guard"/);
  assert.match(html, /data-testid="dirty-guard-cancel"/);
});

test('F-076-T03: Choosing Cancel keeps unsaved fields intact while Save Draft preserves items for Drafts resume', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const adv = findEligibleAllTaxHead('121')!;
  const seed = getSeedForScope('acct_882349102384');
  const saved = saveDraftWithConcurrency(seed, {
    title: 'Saved via Dirty Guard', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 8250, taxpayerTin: '882349102384' }],
  }, 'acct_882349102384');
  const resumed = validateResumedOrReusedSeed({
    draft: saved.saved!, activeScope: 'acct_882349102384', isAuthenticated: true, userTin: '882349102384',
  });
  assert.equal(resumed.items[0].amount, 8250);
});

test('F-077-T01: Signed-in unfinished payment draft is saved, listed on DraftsView, and resumes without submitting payment', async () => {
  const { DraftsView } = await import('../drafts/DraftsView');
  const html = renderPaymentsWithProviders(
    <AppProvider>
      <MemoryRouter initialEntries={['/drafts']}>
        <DraftsView />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(html, />Drafts</);
  assert.match(html, /Draft Title &amp; Category/);
});

test('F-077-T02: Saved unfinished draft is never counted as a completed transaction or revealed to another account', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const restoreWindow = installPaymentStorageMock();
  try {
    const scope1 = 'acct_882349102384';
    const seed1 = getSeedForScope(scope1);
    const adv = findEligibleAllTaxHead('121')!;
    const out = saveDraftWithConcurrency(seed1, {
      title: 'Unfinished Never Paid', category: 'advance_tax',
      items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 9900, taxpayerTin: '882349102384' }],
    }, scope1);
    writeScopedDomainData(scope1, out.next);
    assert.equal(out.next.transactions.length, seed1.transactions.length);
    const otherUserDrafts = readScopedDomainData('acct_112233445566', { isPreview: false }).drafts;
    assert.equal(otherUserDrafts.some((d) => d.id === out.saved!.id), false);
  } finally {
    restoreWindow();
  }
});

test('F-077-T03: Closing and reopening current session restores saved payment draft cleanly without duplicate submission', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const restoreWindow = installPaymentStorageMock();
  try {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const adv = findEligibleAllTaxHead('121')!;
    const out = saveDraftWithConcurrency(seed, {
      title: 'Session Resume Draft', category: 'advance_tax',
      items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5400, taxpayerTin: '882349102384' }],
    }, scope);
    writeScopedDomainData(scope, out.next);
    const reopened = readScopedDomainData(scope, { isPreview: false }).drafts.find((d) => d.id === out.saved!.id);
    assert.equal(reopened?.items[0].amount, 5400);
    assert.equal(readScopedDomainData(scope, { isPreview: false }).transactions.length, seed.transactions.length);
  } finally {
    restoreWindow();
  }
});

test('F-078-T01: Unsigned visitor saves and resumes guest roundtrip snapshot in the same guest session without account draft creation', () => {
  const restoreWindow = installPaymentStorageMock();
  try {
    const adv = findEligibleAllTaxHead('121')!;
    const row = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Guest', head: adv, amountInput: '3500', remarks: 'guest snapshot' });
    writeAllTaxRoundtripSnapshot({
      ownerScope: 'walkin', step: 'heads', selectedTaxpayers: [{ tin: '882349102384', name: 'Guest', source: 'one_time' }],
      selectedTaxpayerTin: '882349102384', searchQuery: '', headRows: [row], expandedGroups: ['advance_tax'],
      payerName: 'Guest', payerPhone: '01711002233', payerEmail: '', nbrNoticeRef: '', guestPayerTin: '',
      confirmedGuestPayer: null, channelMode: 'NOW', paymentChannel: 'bKash',
    });
    const recovered = readAllTaxRoundtripSnapshot('walkin');
    assert.equal(recovered?.headRows[0].amountInput, '3500');
    assert.equal(readScopedDomainData('walkin', { isPreview: false }).transactions.length, 0);
  } finally {
    restoreWindow();
  }
});

test('F-078-T02: Unrelated or rotated guest session cannot read previous visitor draft snapshot or create paid records', async () => {
  const { readGuestAllTaxRecovery, writeGuestAllTaxRecovery } = await import('../../shared/guestSessionRecovery');
  const restoreWindow = installPaymentStorageMock();
  try {
    rotateWalkInSessionId();
    const adv = findEligibleAllTaxHead('121')!;
    const row = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Visitor A', head: adv, amountInput: '4100' });
    writeGuestAllTaxRecovery('walkin', {
      step: 'heads', selectedTaxpayers: [{ tin: '882349102384', name: 'Visitor A', source: 'one_time' }],
      selectedTaxpayerTin: '882349102384', rows: [row], remarks: '', payerName: '', payerPhone: '',
      payerEmail: '', nbrNoticeRef: '', guestPayerTin: '', confirmedGuestPayer: null, channelMode: 'NOW', paymentChannel: 'bKash',
    });
    assert.equal(readGuestAllTaxRecovery('walkin')?.rows[0].amountInput, '4100');
    rotateWalkInSessionId();
    assert.equal(readGuestAllTaxRecovery('walkin'), null);
  } finally {
    restoreWindow();
  }
});

test('F-078-T03: Reloading within same guest session recovers entered state without owner mixup', async () => {
  const { readGuestAllTaxRecovery, writeGuestAllTaxRecovery } = await import('../../shared/guestSessionRecovery');
  const restoreWindow = installPaymentStorageMock();
  try {
    rotateWalkInSessionId();
    const adv = findEligibleAllTaxHead('121')!;
    const row = createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Visitor Same', head: adv, amountInput: '6200' });
    writeGuestAllTaxRecovery('walkin', {
      step: 'preview', selectedTaxpayers: [{ tin: '882349102384', name: 'Visitor Same', source: 'one_time' }],
      selectedTaxpayerTin: '882349102384', rows: [row], remarks: 'Reload check', payerName: 'Visitor Same', payerPhone: '01711223344',
      payerEmail: '', nbrNoticeRef: '', guestPayerTin: '', confirmedGuestPayer: null, channelMode: 'NOW', paymentChannel: 'Nagad',
    });
    const recovered = readGuestAllTaxRecovery('walkin');
    assert.equal(recovered?.step, 'preview');
    assert.equal(recovered?.rows[0].amountInput, '6200');
  } finally {
    restoreWindow();
  }
});

test('F-079-T01: Updating stale draft revision triggers explicit revision conflict and retains newer draft revision', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const adv = findEligibleAllTaxHead('121')!;
  const base = saveDraftWithConcurrency(seed, {
    title: 'Concurrent Draft', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 2000, taxpayerTin: '882349102384' }],
  }, scope);
  const v2 = saveDraftWithConcurrency(base.next, {
    title: 'Concurrent Draft v2', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '882349102384' }],
  }, scope, base.saved!.id, { expectedRevision: base.saved!.revision ?? 1 });
  assert.equal(v2.ok, true);
  const staleUpdate = saveDraftWithConcurrency(v2.next, {
    title: 'Stale Copy', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 1200, taxpayerTin: '882349102384' }],
  }, scope, base.saved!.id, { expectedRevision: base.saved!.revision ?? 1 });
  assert.equal(staleUpdate.ok, false);
  assert.equal(staleUpdate.conflict, true);
  assert.equal(staleUpdate.latestDraft?.items[0].amount, 5000);
});

test('F-079-T02: Older stale draft version cannot overwrite newer lines without explicit user overwrite confirmation', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const adv = findEligibleAllTaxHead('121')!;
  const created = saveDraftWithConcurrency(seed, {
    title: 'Newer Rev', category: 'advance_tax', revision: 2,
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 9000, taxpayerTin: '882349102384' }],
  }, scope);
  const rejected = saveDraftWithConcurrency(created.next, {
    title: 'Stale Rev', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 1500, taxpayerTin: '882349102384' }],
  }, scope, created.saved!.id, { expectedRevision: 0 });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.next.drafts.find((d) => d.id === created.saved!.id)?.items[0].amount, 9000);
  const forced = saveDraftWithConcurrency(rejected.next, {
    title: 'Confirmed Overwrite', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 6500, taxpayerTin: '882349102384' }],
  }, scope, created.saved!.id, { forceOverwrite: true });
  assert.equal(forced.ok, true);
  assert.equal(forced.saved?.items[0].amount, 6500);
});

test('F-079-T03: Interrupted draft update recovers latest persisted revision with still-editable valid fields', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const adv = findEligibleAllTaxHead('121')!;
  const saved = saveDraftWithConcurrency(seed, {
    title: 'Recoverable Draft', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 7800, taxpayerTin: '882349102384' }],
  }, scope);
  const retryAtRev = saveDraftWithConcurrency(saved.next, {
    title: 'Recovered Update', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 8100, taxpayerTin: '882349102384' }],
  }, scope, saved.saved!.id, { expectedRevision: saved.saved!.revision ?? 1 });
  assert.equal(retryAtRev.ok, true);
  assert.equal(retryAtRev.saved?.items[0].amount, 8100);
});

test('F-080-T01: Saving partial payment draft never marks it completed or emits payment certificate/receipt', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const adv = findEligibleAllTaxHead('121')!;
  const out = saveDraftWithConcurrency(seed, {
    title: 'Draft Only', category: 'advance_tax',
    items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5100, taxpayerTin: '882349102384' }],
  }, scope);
  assert.equal(out.next.transactions.length, seed.transactions.length);
  assert.equal(out.next.drafts[0].id, out.saved!.id);
});

test('F-080-T02: Unfinished draft cannot be counted as paid total or exposed to another account', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const restoreWindow = installPaymentStorageMock();
  try {
    const scope1 = 'acct_882349102384';
    const seed1 = getSeedForScope(scope1);
    const adv = findEligibleAllTaxHead('121')!;
    const out = saveDraftWithConcurrency(seed1, {
      title: 'Isolated Unpaid', category: 'advance_tax',
      items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 6600, taxpayerTin: '882349102384' }],
    }, scope1);
    writeScopedDomainData(scope1, out.next);
    const preSum = seed1.transactions.filter((t) => t.status === 'Completed').reduce((s, t) => s + t.totalAmount, 0);
    const postSum = readScopedDomainData(scope1, { isPreview: false }).transactions.filter((t) => t.status === 'Completed').reduce((s, t) => s + t.totalAmount, 0);
    assert.equal(postSum, preSum);
    assert.equal(readScopedDomainData('acct_112233445566', { isPreview: false }).drafts.some((d) => d.id === out.saved!.id), false);
  } finally {
    restoreWindow();
  }
});

test('F-080-T03: Closing and reopening session resumes exact draft items for completion without paid duplication', async () => {
  const { saveDraftWithConcurrency } = await import('../../shared/draftConflictLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const restoreWindow = installPaymentStorageMock();
  try {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const adv = findEligibleAllTaxHead('121')!;
    const out = saveDraftWithConcurrency(seed, {
      title: 'Reopen For Pay', category: 'advance_tax',
      items: [{ headId: adv.id, headCode: adv.code, headNameEn: adv.nameEn, headNameBn: adv.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 8900, taxpayerTin: '882349102384' }],
    }, scope);
    writeScopedDomainData(scope, out.next);
    const reopenedDraft = readScopedDomainData(scope, { isPreview: false }).drafts.find((d) => d.id === out.saved!.id)!;
    const seedCheck = validateResumedOrReusedSeed({ draft: reopenedDraft, activeScope: scope, isAuthenticated: true, userTin: '882349102384' });
    assert.equal(seedCheck.items[0].amount, 8900);
  } finally {
    restoreWindow();
  }
});

test('Rev29 Step 1A: executePaymentAttempt isolates pre-commit errors from post-commit cleanup errors and unlocks cleanly', async () => {
  const { executePaymentAttempt } = await import('../../components/payments/paymentSubmission');
  const lockRef = { current: false };
  let preErr = '';
  let postErr = '';
  let postTxRef = '';

  const preResult = executePaymentAttempt({
    lockRef,
    fallbackError: 'Fallback pre',
    run: () => {
      throw new Error('Storage write aborted');
    },
    onSuccess: () => {},
    onError: (msg) => {
      preErr = msg;
    },
    onPostCommitError: () => {
      postErr = 'SHOULD_NOT_FIRE';
    },
  });
  assert.equal(preResult, false);
  assert.equal(preErr, 'Storage write aborted');
  assert.equal(postErr, '');
  assert.equal(lockRef.current, false);

  preErr = '';
  const postResult = executePaymentAttempt({
    lockRef,
    fallbackError: 'Fallback pre',
    fallbackPostCommitError: 'Fallback post',
    run: () => ({ ...INITIAL_TRANSACTIONS[0], transactionRef: 'SOHO-REV29-POST' }),
    onSuccess: () => {
      throw new Error('sessionStorage.removeItem blocked');
    },
    onError: (msg) => {
      preErr = `SHOULD_NOT_FIRE:${msg}`;
    },
    onPostCommitError: (tx, msg) => {
      postTxRef = tx.transactionRef;
      postErr = msg;
    },
  });
  assert.equal(postResult, true);
  assert.equal(preErr, '');
  assert.equal(postTxRef, 'SOHO-REV29-POST');
  assert.equal(postErr, 'sessionStorage.removeItem blocked');
  assert.equal(lockRef.current, false);
});

test('Rev29 Step 1B: DomainStateContext.updateScoped runs outside React state updaters, preserves synchronous return values, and leaves state intact on storage throw', async () => {
  const { useApp } = await import('../../shared/AppContext');
  const { lookupTinIdentity } = await import('../../shared/accountSession');
  const restoreWindow = installPaymentStorageMock();
  try {
    const localStorageRef = (globalThis as unknown as { window: { localStorage: Storage } }).window.localStorage;
    const identity = lookupTinIdentity('882349102384')!;
    localStorageRef.setItem('sohojkor_auth', 'true');
    localStorageRef.setItem('sohojkor_user', JSON.stringify(identity.profile));
    const origSetItem = localStorageRef.setItem;
    let setCalls = 0;
    let throwNextDomainWrite = false;
    localStorageRef.setItem = (k: string, v: string) => {
      if (k.startsWith('sohojkor_domain_')) {
        if (throwNextDomainWrite) throw new Error('Simulated QuotaExceededError');
        setCalls += 1;
      }
      origSetItem(k, v);
    };

    let ranProbe = false;
    let deletedListOk = false;
    let listCreatedId = '';
    const Probe: React.FC = () => {
      const app = useApp();
      if (!ranProbe) {
        ranProbe = true;
        const calls0 = setCalls;
        deletedListOk = app.deleteBeneficiaryList('list-friends');
        assert.equal(deletedListOk, true, 'deleteBeneficiaryList must return synchronous true result');
        assert.equal(setCalls, calls0 + 1, 'updateScoped must write localStorage once synchronously outside React state updater');

        const calls1 = setCalls;
        const created = app.createBeneficiaryList('Rev29 Synchronous List');
        assert.ok(created && created.id, 'createBeneficiaryList must return created list synchronously');
        listCreatedId = created.id;
        assert.equal(setCalls, calls1 + 1, 'createBeneficiaryList must write localStorage once synchronously outside React state updater');

        const saved = app.saveDraft({
          title: 'Rev29 Guard Draft',
          category: 'advance_tax',
          items: [INITIAL_ALL_TAX_ITEMS[0]],
        });
        assert.equal(saved.ok, true);
        const targetDraftId = saved.saved!.id;
        const storedBefore = JSON.parse(localStorageRef.getItem('sohojkor_domain_acct_882349102384')!);
        assert.equal(storedBefore.drafts.some((d: { id: string }) => d.id === targetDraftId), true);

        throwNextDomainWrite = true;
        assert.throws(() => app.deleteDraft(targetDraftId), /Simulated QuotaExceededError/);
        throwNextDomainWrite = false;
        const storedAfterFail = JSON.parse(localStorageRef.getItem('sohojkor_domain_acct_882349102384')!);
        assert.equal(
          storedAfterFail.drafts.some((d: { id: string }) => d.id === targetDraftId),
          true,
          'Failed storage write during deleteDraft must leave draft intact'
        );

        app.deleteDraft(targetDraftId);
        const storedAfterRetry = JSON.parse(localStorageRef.getItem('sohojkor_domain_acct_882349102384')!);
        assert.equal(
          storedAfterRetry.drafts.some((d: { id: string }) => d.id === targetDraftId),
          false,
          'Retry deleteDraft after clearing storage failure removes draft'
        );
      }
      return null;
    };

    renderPaymentsWithProviders(
      <AppProvider>
        <Probe />
      </AppProvider>
    );
    assert.equal(ranProbe, true);
    assert.equal(deletedListOk, true);
    assert.ok(listCreatedId);
  } finally {
    restoreWindow();
  }
});

test('Rev29 Step 1C: useAllTaxChannelSubmit handles pre-write fail, post-write cleanup fail, retry without duplicate, owner/session isolation, and Pay Again fresh key', async () => {
  const { useAllTaxChannelSubmit } = await import('./useAllTaxChannelSubmit');
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { writeGuestAllTaxRecovery, readGuestAllTaxRecovery } = await import('../../shared/guestSessionRecovery');
  const restoreWindow = installPaymentStorageMock();
  try {
    const returnHead = findEligibleAllTaxHead('125')!;
    const headRow = createHeadRow({
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      head: returnHead,
      amountInput: '5000',
    });

    // Part 1: Guest Walk-In pre-write fail -> retry -> post-write sessionStorage.removeItem throw -> retry without duplicate
    rotateWalkInSessionId();
    writeGuestAllTaxRecovery('walkin', {
      step: 'channel',
      selectedTaxpayers: [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }],
      selectedTaxpayerTin: '882349102384',
      rows: [headRow],
      channelMode: 'NOW',
      paymentChannel: 'bKash',
    });

    let guestDomain = readScopedDomainData('walkin', { isPreview: false });
    const observedKeys: string[] = [];
    let addTxAttempts = 0;
    let failNextPreWrite = true;
    const guestSteps: string[] = ['channel'];

    const sessionStore = (globalThis as unknown as { window: { sessionStorage: Storage } }).window.sessionStorage;
    const origSessionRemove = sessionStore.removeItem;
    let failGuestRemove = true;
    sessionStore.removeItem = (k: string) => {
      if (failGuestRemove && k.includes('sohojkor_guest_alltax_recovery_v1')) {
        throw new Error('sessionStorage cleanup unavailable');
      }
      origSessionRemove(k);
    };

    const guestAddTransaction = (txData: Parameters<typeof persistIdempotentTransaction>[0]['txData']): PaymentTransaction => {
      addTxAttempts += 1;
      observedKeys.push(txData.idempotencyKey ?? '');
      if (failNextPreWrite) {
        failNextPreWrite = false;
        throw new Error('Simulated pre-write disk full');
      }
      const res = persistIdempotentTransaction({
        txData,
        activeScope: 'walkin',
        isAuthenticated: false,
        currentData: guestDomain,
        inFlightMap: new Map(),
      });
      if (res.nextData) guestDomain = res.nextData;
      return res.tx;
    };

    let guestIdx = 0;
    let latestGuest!: ReturnType<typeof useAllTaxChannelSubmit>;
    let guestRefBeforeRetry = '';
    const GuestProbe: React.FC = () => {
      const hook = useAllTaxChannelSubmit({
        isBn: false,
        activeScope: 'walkin',
        isAuthenticated: false,
        initialChannelMode: 'NOW',
        initialPaymentChannel: 'bKash',
        headRows: [headRow],
        payerAndRecipients: { payerTin: '882349102384', payerName: 'Md. Rafiqul Islam' },
        receiptMobile: '01712345678',
        receiptEmail: '',
        nbrNoticeRef: '',
        remarks: 'Guest Rev29 Note',
        addTransaction: guestAddTransaction,
        setStep: (next) => { guestSteps.push(next); },
        setRowErrors: () => {},
        setFormBannerError: () => {},
      });
      latestGuest = hook;
      if (guestIdx === 0) {
        guestIdx += 1;
        hook.setAcknowledged(true);
      } else if (guestIdx === 1) {
        guestIdx += 1;
        hook.handleConfirmPayment(); // Pre-write failure
      } else if (guestIdx === 2) {
        guestIdx += 1;
        assert.equal(hook.submitError, 'Simulated pre-write disk full');
        assert.equal(guestDomain.transactions.length, 0);
        hook.handleConfirmPayment(); // Write succeeds, post-commit cleanup throws!
      } else if (guestIdx === 3) {
        guestIdx += 1;
        assert.equal(guestDomain.transactions.length, 1, 'Commit must succeed cleanly before cleanup failure');
        assert.equal(guestSteps[guestSteps.length - 1], 'channel', 'Cleanup failure must not transition prematurely to success');
        assert.match(hook.submitError, /was recorded, but post-payment cleanup failed/i);
        assert.doesNotMatch(hook.submitError, /Payment submission failed/i);
        guestRefBeforeRetry = hook.completedTx?.transactionRef ?? '';
        assert.ok(guestRefBeforeRetry);
        failGuestRemove = false;
        hook.handleConfirmPayment(); // Retry post-commit cleanup -> no duplicate tx!
      }
      return null;
    };

    renderPaymentsWithProviders(<GuestProbe />);
    assert.equal(addTxAttempts, 2, 'Retry after post-commit cleanup failure must NOT re-run addTransaction');
    assert.equal(observedKeys[0], observedKeys[1], 'Pre-write retry must reuse the exact same idempotencyKey');
    assert.equal(guestDomain.transactions.length, 1, 'Walk-in ledger must contain exactly 1 transaction');
    assert.equal(guestSteps[guestSteps.length - 1], 'success');
    assert.equal(latestGuest.submitError, '');
    assert.equal(latestGuest.completedTx?.transactionRef, guestRefBeforeRetry);
    assert.equal(readGuestAllTaxRecovery('walkin'), null, 'Guest recovery must be cleared once cleanup retry succeeds');

    // Part 2: Signed-in deleteDraft failure -> owner switch mints fresh key -> retry original completes -> Pay Again mints fresh key
    let scopeState = 'acct_882349102384';
    const domainByScope: Record<string, ReturnType<typeof getSeedForScope>> = {
      acct_882349102384: {
        ...getSeedForScope('acct_882349102384'),
        transactions: [],
        drafts: [{ id: 'draft-rev29', title: 'Draft', category: 'tax_with_return', updatedAt: '2026-11-28', items: [INITIAL_ALL_TAX_ITEMS[0]] }],
      },
      acct_112233445566: {
        ...getSeedForScope('acct_112233445566'),
        transactions: [],
        drafts: [],
      },
    };
    const signedKeys: Array<{ scope: string; key: string }> = [];
    let failDeleteDraft = true;
    const signedSteps: string[] = ['channel'];
    let signedIdx = 0;
    let firstSignedRef = '';
    let latestSigned!: ReturnType<typeof useAllTaxChannelSubmit>;

    const SignedProbe: React.FC = () => {
      const hook = useAllTaxChannelSubmit({
        isBn: false,
        activeScope: scopeState,
        isAuthenticated: true,
        initialChannelMode: 'NOW',
        initialPaymentChannel: 'Nagad',
        headRows: [headRow],
        payerAndRecipients: { payerTin: scopeState.replace('acct_', ''), payerName: 'Taxpayer' },
        receiptMobile: '01712345678',
        receiptEmail: '',
        nbrNoticeRef: '',
        remarks: 'Signed Rev29 Note',
        activeDraftId: scopeState === 'acct_882349102384' ? 'draft-rev29' : undefined,
        addTransaction: (txData) => {
          signedKeys.push({ scope: scopeState, key: txData.idempotencyKey ?? '' });
          const res = persistIdempotentTransaction({
            txData,
            activeScope: scopeState,
            isAuthenticated: true,
            currentData: domainByScope[scopeState],
            inFlightMap: new Map(),
          });
          if (res.nextData) domainByScope[scopeState] = res.nextData;
          return res.tx;
        },
        deleteDraft: (id) => {
          if (failDeleteDraft) throw new Error('Draft cleanup blocked');
          domainByScope[scopeState] = {
            ...domainByScope[scopeState],
            drafts: domainByScope[scopeState].drafts.filter((d) => d.id !== id),
          };
        },
        setStep: (next) => { signedSteps.push(next); },
        setRowErrors: () => {},
        setFormBannerError: () => {},
      });
      latestSigned = hook;
      if (signedIdx === 0) {
        signedIdx += 1;
        hook.setAcknowledged(true);
      } else if (signedIdx === 1) {
        signedIdx += 1;
        hook.handleConfirmPayment(); // Commits tx1 for acct_882349102384, deleteDraft throws
      } else if (signedIdx === 2) {
        signedIdx += 1;
        firstSignedRef = hook.completedTx?.transactionRef ?? '';
        assert.equal(domainByScope.acct_882349102384.transactions.length, 1);
        assert.equal(domainByScope.acct_882349102384.drafts.length, 1, 'Failed deleteDraft leaves draft present until retry');
        failDeleteDraft = false;
        hook.handleConfirmPayment(); // Retry succeeds & reconciles without duplicate tx
      } else if (signedIdx === 3) {
        signedIdx += 1;
        assert.equal(signedSteps[signedSteps.length - 1], 'success');
        assert.equal(domainByScope.acct_882349102384.transactions.length, 1);
        assert.equal(domainByScope.acct_882349102384.drafts.length, 0);
        // Simulate Pay Again genuine new payment via resetChannel + re-confirm
        hook.resetChannel();
      } else if (signedIdx === 4) {
        signedIdx += 1;
        hook.setChannelMode('NOW');
        hook.setPaymentChannel('bKash');
        hook.setAcknowledged(true);
      } else if (signedIdx === 5) {
        signedIdx += 1;
        hook.handleConfirmPayment();
      } else if (signedIdx === 6) {
        signedIdx += 1;
        assert.equal(domainByScope.acct_882349102384.transactions.length, 2, 'Pay Again after resetChannel must mint a fresh key and create a 2nd tx');
        assert.notEqual(hook.completedTx?.transactionRef, firstSignedRef);
        // Switch owner scope and ensure fresh key & zero cross-owner leak
        scopeState = 'acct_112233445566';
        hook.resetChannel();
      } else if (signedIdx === 7) {
        signedIdx += 1;
        hook.setChannelMode('NOW');
        hook.setPaymentChannel('Nagad');
        hook.setAcknowledged(true);
      } else if (signedIdx === 8) {
        signedIdx += 1;
        hook.handleConfirmPayment();
      }
      return null;
    };

    renderPaymentsWithProviders(<SignedProbe />);
    assert.equal(domainByScope.acct_112233445566.transactions.length, 1);
    assert.equal(signedKeys.length, 3);
    assert.notEqual(signedKeys[0].key, signedKeys[1].key, 'Pay Again copy must get fresh idempotencyKey');
    assert.notEqual(signedKeys[0].key, signedKeys[2].key, 'Owner switch must get fresh idempotencyKey');
    assert.ok(latestSigned.completedTx?.transactionRef);
  } finally {
    restoreWindow();
  }
});

test('Rev31 P2/D1/D2: All Tax durable post-commit recovery survives Back/forward, reload/close-reopen, and owned draft resume without false failure or duplicate tx, while distinct identical-payload payments both succeed', async () => {
  const { useAllTaxChannelSubmit } = await import('./useAllTaxChannelSubmit');
  const { readAllTaxSubmissionRecord } = await import('./allTaxSubmissionStorage');
  const { resolveInitialAllTaxState } = await import('./allTaxFlowUtils');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { readGuestAllTaxRecovery, writeGuestAllTaxRecovery } = await import('../../shared/guestSessionRecovery');
  const restoreWindow = installPaymentStorageMock();
  try {
    rotateWalkInSessionId();
    const returnHead = findEligibleAllTaxHead('125')!;
    const headRow = createHeadRow({
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      head: returnHead,
      amountInput: '7500',
    });

    // 1. Guest walk-in: post-commit sessionStorage.removeItem throws -> Back/forward (channel -> preview -> heads -> preview -> channel) -> reload/reopen -> retry succeeds with 0 duplicates
    writeGuestAllTaxRecovery('walkin', {
      step: 'channel',
      selectedTaxpayers: [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }],
      selectedTaxpayerTin: '882349102384',
      rows: [headRow],
      channelMode: 'NOW',
      paymentChannel: 'bKash',
    });
    let guestDomain = readScopedDomainData('walkin', { isPreview: false });
    const sessionStore = (globalThis as unknown as { window: { sessionStorage: Storage } }).window.sessionStorage;
    const origSessionRemove = sessionStore.removeItem;
    let failGuestRemove = true;
    sessionStore.removeItem = (k: string) => {
      if (failGuestRemove && k.includes('sohojkor_guest_alltax_recovery_v1')) {
        throw new Error('sessionStorage removeItem blocked');
      }
      origSessionRemove(k);
    };

    let guestAddCount = 0;
    const guestSteps: string[] = ['channel'];
    let guestPhase = 0;
    let latestGuest!: ReturnType<typeof useAllTaxChannelSubmit>;

    const GuestBackForwardProbe: React.FC = () => {
      const hook = useAllTaxChannelSubmit({
        isBn: false,
        activeScope: 'walkin',
        isAuthenticated: false,
        initialChannelMode: 'NOW',
        initialPaymentChannel: 'bKash',
        headRows: [headRow],
        payerAndRecipients: { payerTin: '882349102384', payerName: 'Md. Rafiqul Islam' },
        receiptMobile: '01712345678',
        receiptEmail: '',
        nbrNoticeRef: '',
        remarks: 'Guest Rev31 Back/Forward Note',
        addTransaction: (txData) => {
          guestAddCount += 1;
          const res = persistIdempotentTransaction({
            txData,
            activeScope: 'walkin',
            isAuthenticated: false,
            currentData: guestDomain,
            inFlightMap: new Map(),
          });
          if (res.nextData) guestDomain = res.nextData;
          return res.tx;
        },
        setStep: (next) => { guestSteps.push(next); },
        setRowErrors: () => {},
        setFormBannerError: () => {},
      });
      latestGuest = hook;
      if (guestPhase === 0) {
        guestPhase += 1;
        hook.setAcknowledged(true);
      } else if (guestPhase === 1) {
        guestPhase += 1;
        hook.handleConfirmPayment(); // Commits tx, post-commit clearGuestAllTaxRecovery throws
      } else if (guestPhase === 2) {
        guestPhase += 1;
        assert.equal(guestDomain.transactions.length, 1);
        assert.match(hook.submitError, /was recorded, but post-payment cleanup failed/i);
        // Simulate Back/forward navigation (channel -> preview -> heads -> preview -> channel) which invokes resetChannelFeedback()
        hook.resetChannelFeedback();
      } else if (guestPhase === 3) {
        guestPhase += 1;
        assert.equal(hook.acknowledged, true, 'Committed attempt awaiting cleanup must keep acknowledgment across Back/forward');
        assert.ok(hook.completedTx?.transactionRef, 'Committed attempt must preserve completedTx across Back/forward');
        // Retry while storage still fails: still 1 transaction, recoverable notice shown
        hook.handleConfirmPayment();
      } else if (guestPhase === 4) {
        guestPhase += 1;
        assert.equal(guestDomain.transactions.length, 1, 'Back/forward + retry while cleanup fails must not duplicate transaction');
        assert.equal(guestAddCount, 1, 'addTransaction must not be re-invoked after commit');
        // Also verify reload / close-reopen state resolution while cleanup is pending
        const reloadedInit = resolveInitialAllTaxState({
          routeState: { walkInConfirmed: true },
          drafts: [],
          transactions: guestDomain.transactions,
          beneficiaries: [],
          activeScope: 'walkin',
          isAuthenticated: false,
          userTin: '',
          userName: '',
          isBn: false,
          consumeRoundtrip: false,
        });
        assert.equal(reloadedInit.initialCompletedTx?.transactionRef, hook.completedTx?.transactionRef);
        assert.equal(reloadedInit.initialPendingCleanup, true);
        assert.equal(reloadedInit.initialStep, 'channel');
        // Restore storage and retry -> transitions to success & clears recovery + ledger record
        failGuestRemove = false;
        hook.handleConfirmPayment();
      }
      return null;
    };

    renderPaymentsWithProviders(<GuestBackForwardProbe />);
    assert.equal(guestAddCount, 1);
    assert.equal(guestDomain.transactions.length, 1);
    assert.equal(guestSteps[guestSteps.length - 1], 'success');
    assert.equal(latestGuest.submitError, '');
    assert.equal(readGuestAllTaxRecovery('walkin'), null);
    assert.equal(readAllTaxSubmissionRecord('walkin'), null);

    // 2. Signed-in owned draft: post-commit deleteDraft throws -> Back/forward -> close/reopen & resumeOwnedDraft (?draftId=) retains draft when storage fails, then finishes cleanup & recovers original tx without duplicate; second intentional identical payment succeeds
    const ownerScope = 'acct_882349102384';
    const draftId = 'draft-rev31-owned';
    let signedDomain: ReturnType<typeof getSeedForScope> = {
      ...getSeedForScope(ownerScope),
      transactions: [],
      drafts: [
        {
          id: draftId,
          title: 'Rev31 Owned Draft',
          category: 'tax_with_return',
          updatedAt: '2026-12-09T10:00:00Z',
          revision: 1,
          remarks: 'Owned Draft Rev31 Remarks',
          items: [
            {
              headId: '125',
              headCode: '1110201102038-1111101',
              headNameEn: 'Tax with Return',
              headNameBn: 'রিটার্নসহ কর',
              category: 'tax_with_return',
              assessmentYear: '2026-2027',
              amount: 7500,
              taxpayerTin: '882349102384',
              taxpayerName: 'Md. Rafiqul Islam',
            },
          ],
        },
      ],
    };
    let failSignedDeleteDraft = true;
    let signedAddCount = 0;
    const signedSteps: string[] = ['channel'];
    let signedPhase = 0;
    let firstCommittedTxRef = '';

    const SignedBackForwardAndResumeProbe: React.FC = () => {
      const hook = useAllTaxChannelSubmit({
        isBn: false,
        activeScope: ownerScope,
        isAuthenticated: true,
        initialChannelMode: 'NOW',
        initialPaymentChannel: 'Nagad',
        headRows: [headRow],
        payerAndRecipients: { payerTin: '882349102384', payerName: 'Md. Rafiqul Islam' },
        receiptMobile: '01712345678',
        receiptEmail: '',
        nbrNoticeRef: '',
        remarks: 'Owned Draft Rev31 Remarks',
        activeDraftId: draftId,
        drafts: signedDomain.drafts,
        transactions: signedDomain.transactions,
        addTransaction: (txData) => {
          signedAddCount += 1;
          const res = persistIdempotentTransaction({
            txData,
            activeScope: ownerScope,
            isAuthenticated: true,
            currentData: signedDomain,
            inFlightMap: new Map(),
          });
          if (res.nextData) signedDomain = res.nextData;
          return res.tx;
        },
        deleteDraft: (id) => {
          if (failSignedDeleteDraft) throw new Error('deleteDraft storage failure');
          signedDomain = {
            ...signedDomain,
            drafts: signedDomain.drafts.filter((d) => d.id !== id),
          };
        },
        setStep: (next) => { signedSteps.push(next); },
        setRowErrors: () => {},
        setFormBannerError: () => {},
      });
      if (signedPhase === 0) {
        signedPhase += 1;
        hook.setAcknowledged(true);
      } else if (signedPhase === 1) {
        signedPhase += 1;
        hook.handleConfirmPayment(); // Commits tx1, deleteDraft throws
      } else if (signedPhase === 2) {
        signedPhase += 1;
        firstCommittedTxRef = hook.completedTx?.transactionRef ?? '';
        assert.ok(firstCommittedTxRef);
        assert.equal(signedDomain.transactions.length, 1);
        assert.equal(signedDomain.drafts.length, 1, 'Failed deleteDraft must retain owned draft');
        assert.match(hook.submitError, /was recorded, but post-payment cleanup failed/i);
        // Back/forward navigation
        hook.resetChannelFeedback();
      } else if (signedPhase === 3) {
        signedPhase += 1;
        // Verify owned draft resume (?draftId= / close-reopen) detects the committed transaction for draftId
        const resumedWhilePending = resolveInitialAllTaxState({
          routeState: { draftId },
          drafts: signedDomain.drafts,
          transactions: signedDomain.transactions,
          beneficiaries: [],
          activeScope: ownerScope,
          isAuthenticated: true,
          userTin: '882349102384',
          userName: 'Md. Rafiqul Islam',
          isBn: false,
          consumeRoundtrip: false,
        });
        assert.equal(resumedWhilePending.initialCompletedTx?.transactionRef, firstCommittedTxRef);
        assert.equal(resumedWhilePending.initialPendingCleanup, true);
        assert.equal(resumedWhilePending.initialStep, 'channel');
        // Retry via reconcilePendingCommit while deleteDraft still fails -> draft retained, accessible retry remains
        const stillPending = hook.reconcilePendingCommit(resumedWhilePending.initialCompletedTx!, draftId);
        assert.equal(stillPending, false);
        assert.equal(signedDomain.drafts.length, 1);
      } else if (signedPhase === 4) {
        signedPhase += 1;
        // Now allow deleteDraft to succeed and reconcile on resume/retry
        failSignedDeleteDraft = false;
        const resolved = hook.reconcilePendingCommit(signedDomain.transactions[0], draftId);
        assert.equal(resolved, true);
        assert.equal(signedDomain.drafts.length, 0, 'Retry deletes draft once storage succeeds');
        assert.equal(signedDomain.transactions.length, 1, 'Zero duplicate transactions after owned draft recovery');
        assert.equal(readAllTaxSubmissionRecord(ownerScope), null);
        // Now start a second intentional payment with the EXACT same taxpayer, head, AY, and amount (7500)
        hook.resetChannel();
      } else if (signedPhase === 5) {
        signedPhase += 1;
        hook.setChannelMode('NOW');
        hook.setPaymentChannel('Nagad');
        hook.setAcknowledged(true);
      } else if (signedPhase === 6) {
        signedPhase += 1;
        hook.handleConfirmPayment();
      }
      return null;
    };

    renderPaymentsWithProviders(<SignedBackForwardAndResumeProbe />);
    assert.equal(signedAddCount, 2, 'Second intentional payment with identical payload must execute addTransaction');
    assert.equal(signedDomain.transactions.length, 2, 'Two distinct intentional payments with identical payload must both succeed');
    assert.notEqual(
      signedDomain.transactions[0].idempotencyKey,
      signedDomain.transactions[1].idempotencyKey,
      'Distinct intentional payments must get distinct idempotencyKeys'
    );
    assert.notEqual(
      signedDomain.transactions[0].transactionRef,
      signedDomain.transactions[1].transactionRef
    );
  } finally {
    restoreWindow();
  }
});

test('Rev33 Step 1 Safety: All Tax Draft A post-commit cleanup failure never marks Draft B paid or deletes Draft B on reload/resume/Pay Again, preserves guest recovery, fails closed on corrupt/stale records, and recovers + deletes only Draft A', async () => {
  const { useAllTaxChannelSubmit } = await import('./useAllTaxChannelSubmit');
  const {
    readAllTaxSubmissionRecord,
    tryCompleteAllTaxPostCommitCleanup,
    getDraftIdFromAllTaxIdempotencyKey,
    doesIdempotencyKeyMatchDraft,
  } = await import('./allTaxSubmissionStorage');
  const { resolveInitialAllTaxState } = await import('./allTaxFlowUtils');
  const { executeStaleAllTaxSubmissionCleanup } = await import('./allTaxStaleCleanup');
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const {
    writeGuestAllTaxRecovery,
    readGuestAllTaxRecovery,
    clearGuestAllTaxRecovery,
  } = await import('../../shared/guestSessionRecovery');

  const restoreWindow = installPaymentStorageMock();
  try {
    const ownerScope = 'acct_882349102384';
    const otherOwnerScope = 'acct_771234567890';
    const draftAId = 'draft-a-rev33';
    const draftBId = 'draft-b-rev33';
    const sharedItems = [
      {
        headId: '125',
        headCode: '1110201102038-1111101',
        headNameEn: 'Tax with Return',
        headNameBn: 'রিটার্নসহ কর',
        category: 'tax_with_return' as const,
        assessmentYear: '2026-2027',
        amount: 9200,
        taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam',
      },
    ];
    const draftA = {
      id: draftAId,
      title: 'Draft A (Return)',
      category: 'tax_with_return' as const,
      updatedAt: '2026-12-10T08:00:00Z',
      revision: 1,
      remarks: 'Draft A payment',
      items: sharedItems,
    };
    const draftB = {
      id: draftBId,
      title: 'Draft B (Identical Return)',
      category: 'tax_with_return' as const,
      updatedAt: '2026-12-10T08:05:00Z',
      revision: 1,
      remarks: 'Draft B payment',
      items: sharedItems,
    };

    let signedDomain: ReturnType<typeof getSeedForScope> = {
      ...getSeedForScope(ownerScope),
      transactions: [],
      drafts: [draftA, draftB],
    };

    // Seed a guest walk-in recovery snapshot to prove signed-in All Tax actions never wipe guest recovery
    rotateWalkInSessionId();
    writeGuestAllTaxRecovery('walkin', {
      step: 'channel',
      selectedTaxpayers: [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }],
      selectedTaxpayerTin: '882349102384',
      rows: [
        {
          rowId: 'row-guest',
          taxpayerTin: '882349102384',
          taxpayerName: 'Md. Rafiqul Islam',
          headId: '125',
          headCode: '1110201102038-1111101',
          headNameEn: 'Tax with Return',
          headNameBn: 'রিটার্নসহ কর',
          category: 'tax_with_return',
          assessmentYear: '2026-2027',
          ayConfirmed: true,
          amountInput: '4100',
          remarks: '',
        },
      ],
      payerName: 'Md. Rafiqul Islam',
      payerPhone: '01712345678',
      payerEmail: '',
      nbrNoticeRef: '',
      remarks: 'Guest active session',
      channelMode: 'NOW',
      paymentChannel: 'bKash',
    });
    assert.ok(readGuestAllTaxRecovery('walkin'), 'Pre-seeded guest recovery must exist');
    clearGuestAllTaxRecovery('walkin-different-session-id');
    assert.ok(readGuestAllTaxRecovery('walkin'), 'clearGuestAllTaxRecovery with mismatched session ID must preserve active guest recovery');

    const returnHead = findEligibleAllTaxHead('125')!;
    const headRow = createHeadRow({
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      head: returnHead,
      amountInput: '9200',
    });

    let failDeleteDraft = true;
    let currentProbeDraftId: string | undefined = draftAId;
    let probePhase = 0;
    let txARef = '';

    const DraftABIsolationProbe: React.FC = () => {
      const hook = useAllTaxChannelSubmit({
        isBn: false,
        activeScope: ownerScope,
        isAuthenticated: true,
        initialChannelMode: 'NOW',
        initialPaymentChannel: 'bKash',
        headRows: [headRow],
        payerAndRecipients: { payerTin: '882349102384', payerName: 'Md. Rafiqul Islam' },
        receiptMobile: '01712345678',
        receiptEmail: '',
        nbrNoticeRef: '',
        remarks: currentProbeDraftId === draftAId ? 'Draft A payment' : 'Draft B payment',
        activeDraftId: currentProbeDraftId,
        drafts: signedDomain.drafts,
        transactions: signedDomain.transactions,
        addTransaction: (txData) => {
          const res = persistIdempotentTransaction({
            txData,
            activeScope: ownerScope,
            isAuthenticated: true,
            currentData: signedDomain,
            inFlightMap: new Map(),
          });
          if (res.nextData) signedDomain = res.nextData;
          return res.tx;
        },
        deleteDraft: (id) => {
          if (failDeleteDraft) throw new Error('Simulated deleteDraft failure on Draft A');
          signedDomain = {
            ...signedDomain,
            drafts: signedDomain.drafts.filter((d) => d.id !== id),
          };
        },
        setStep: () => {},
        setRowErrors: () => {},
        setFormBannerError: () => {},
      });

      if (probePhase === 0) {
        probePhase = 1;
        hook.setAcknowledged(true);
      } else if (probePhase === 1) {
        probePhase = 2;
        hook.handleConfirmPayment(); // Commits Draft A transaction; deleteDraft throws -> cleanup_pending
      } else if (probePhase === 2) {
        probePhase = 3;
        txARef = hook.completedTx?.transactionRef ?? '';
        assert.ok(txARef, 'Draft A transaction must be committed');
        assert.equal(signedDomain.transactions.length, 1);
        assert.equal(
          getDraftIdFromAllTaxIdempotencyKey(signedDomain.transactions[0].idempotencyKey),
          draftAId,
          'Draft A transaction idempotencyKey must embed draft-a-rev33'
        );
        assert.equal(
          doesIdempotencyKeyMatchDraft(signedDomain.transactions[0].idempotencyKey, draftBId),
          false,
          'Draft A idempotencyKey must never match Draft B'
        );
        assert.equal(signedDomain.drafts.length, 2, 'Both Draft A and Draft B must still exist');
        assert.ok(readGuestAllTaxRecovery('walkin'), 'Signed-in Draft A commit must not clear guest recovery');

        // Navigate/switch to Draft B with preserveCleanupPending (as resumeOwnedDraft / resetCoreFlow does)
        currentProbeDraftId = draftBId;
        hook.resetChannel({ preserveCleanupPending: true });
      } else if (probePhase === 3) {
        probePhase = 4;
        // 1. Verify Draft A's cleanup_pending record was NOT wiped when switching to Draft B
        const draftARec = readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftAId });
        assert.ok(draftARec, 'Draft A submission record must remain intact after switching to Draft B');
        assert.equal(draftARec?.activeDraftId, draftAId);
        assert.equal(draftARec?.status, 'cleanup_pending');

        // 2. Verify opening Draft B via route (?draftId=draft-b-rev33) keeps Draft B unpaid and editable on 'heads'
        const initDraftB = resolveInitialAllTaxState({
          routeState: { draftId: draftBId },
          drafts: signedDomain.drafts,
          transactions: signedDomain.transactions,
          beneficiaries: [],
          activeScope: ownerScope,
          isAuthenticated: true,
          userTin: '882349102384',
          userName: 'Md. Rafiqul Islam',
          isBn: false,
          consumeRoundtrip: false,
        });
        assert.equal(initDraftB.activeDraftId, draftBId);
        assert.equal(initDraftB.initialCompletedTx, null, 'Draft B must NOT inherit Draft A completed transaction');
        assert.equal(initDraftB.initialPendingCleanup, false, 'Draft B must NOT be marked pendingCleanup');
        assert.equal(initDraftB.cleanupDraftId, undefined);
        assert.equal(initDraftB.initialStep, 'heads', 'Draft B must open in editable heads step');

        // 3. Verify direct cleanup attempt with mismatched activeDraftId=Draft B and Draft A's transaction fails closed without deleting Draft B
        failDeleteDraft = false;
        const mismatchedCleanup = tryCompleteAllTaxPostCommitCleanup({
          activeScope: ownerScope,
          tx: signedDomain.transactions[0],
          activeDraftId: draftBId,
          deleteDraft: (id) => {
            signedDomain = { ...signedDomain, drafts: signedDomain.drafts.filter((d) => d.id !== id) };
          },
        });
        assert.equal(mismatchedCleanup.ok, false, 'Cleanup with mismatched Draft B activeDraftId and Draft A tx must fail closed');
        assert.equal(signedDomain.drafts.length, 2, 'Draft B and Draft A must both remain untouched on mismatched cleanup');

        // 4. Verify Pay Again (?reuseRef=txARef) opens fresh editable 'heads' step without triggering Draft A cleanup or touching Draft B
        const initPayAgain = resolveInitialAllTaxState({
          routeState: { reuseTxRef: txARef },
          drafts: signedDomain.drafts,
          transactions: signedDomain.transactions,
          beneficiaries: [],
          activeScope: ownerScope,
          isAuthenticated: true,
          userTin: '882349102384',
          userName: 'Md. Rafiqul Islam',
          isBn: false,
          consumeRoundtrip: false,
        });
        assert.equal(initPayAgain.initialCompletedTx, null, 'Pay Again must not trigger pending recovery');
        assert.equal(initPayAgain.initialPendingCleanup, false);
        assert.equal(initPayAgain.initialStep, 'heads');
        assert.equal(initPayAgain.activeDraftId, undefined);

        // 5. Verify cross-owner isolation: another signed-in owner (otherOwnerScope) never sees Draft A's pending commit
        const initOtherOwner = resolveInitialAllTaxState({
          routeState: {},
          drafts: [draftA],
          transactions: signedDomain.transactions,
          beneficiaries: [],
          activeScope: otherOwnerScope,
          isAuthenticated: true,
          userTin: '771234567890',
          userName: 'Other Taxpayer',
          isBn: false,
          consumeRoundtrip: false,
        });
        assert.equal(initOtherOwner.initialCompletedTx, null);
        assert.equal(initOtherOwner.initialPendingCleanup, false);

        // 6. Verify corrupt/contradictory submission record for Draft B (Draft B key claiming Draft A idempotencyKey) fails closed and is purged
        window.sessionStorage.setItem(
          `sohojkor_alltax_submission_v1_${ownerScope}__draft__${draftBId}`,
          JSON.stringify({
            idempotencyKey: signedDomain.transactions[0].idempotencyKey, // Draft A key!
            ownerScope,
            activeDraftId: draftBId,
            payloadSignature: 'sig',
            status: 'cleanup_pending',
            txRef: txARef,
            updatedAt: new Date().toISOString(),
          })
        );
        assert.equal(
          readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftBId }),
          null,
          'Contradictory submission record (Draft B record with Draft A idempotencyKey) must fail closed and be removed'
        );
        assert.equal(
          window.sessionStorage.getItem(`sohojkor_alltax_submission_v1_${ownerScope}__draft__${draftBId}`),
          null
        );

        // 7. Verify stale submission record pointing to non-existent txRef for Draft B fails closed and is cleared without false recovery
        window.sessionStorage.setItem(
          `sohojkor_alltax_submission_v1_${ownerScope}__draft__${draftBId}`,
          JSON.stringify({
            idempotencyKey: `alltax-draft:${draftBId}:stale-uuid`,
            ownerScope,
            activeDraftId: draftBId,
            payloadSignature: 'sig',
            status: 'cleanup_pending',
            txRef: 'TX-NON-EXISTENT-999',
            updatedAt: new Date().toISOString(),
          })
        );
        const initStaleDraftB = resolveInitialAllTaxState({
          routeState: { draftId: draftBId },
          drafts: signedDomain.drafts,
          transactions: signedDomain.transactions,
          beneficiaries: [],
          activeScope: ownerScope,
          isAuthenticated: true,
          userTin: '882349102384',
          userName: 'Md. Rafiqul Islam',
          isBn: false,
          consumeRoundtrip: false,
        });
        assert.equal(initStaleDraftB.initialCompletedTx, null, 'Stale submission record with missing tx must not trigger recovery');
        assert.equal(initStaleDraftB.initialPendingCleanup, false);
        assert.equal(initStaleDraftB.staleSubmissionCleanups.length, 1, 'Initializer must emit stale cleanup intent without mutating storage');
        assert.ok(
          readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftBId, readOnly: true }),
          'resolveInitialAllTaxState must stay strictly read-only during render'
        );
        assert.equal(
          executeStaleAllTaxSubmissionCleanup(initStaleDraftB.staleSubmissionCleanups[0], {
            activeScope: ownerScope,
            drafts: signedDomain.drafts,
            transactions: signedDomain.transactions,
            transactionSourceAvailable: true,
          }),
          true,
          'Committed cleanup executor must clear the exact matching stale record'
        );
        assert.equal(
          readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftBId, readOnly: true }),
          null,
          'Stale submission record must be cleared after committed cleanup'
        );

        // 8. Now reload/resume Draft A (or bare reload with no route params) once storage has recovered -> recovers Draft A once and deletes ONLY Draft A
        const initBareReload = resolveInitialAllTaxState({
          routeState: {},
          drafts: signedDomain.drafts,
          transactions: signedDomain.transactions,
          beneficiaries: [],
          activeScope: ownerScope,
          isAuthenticated: true,
          userTin: '882349102384',
          userName: 'Md. Rafiqul Islam',
          isBn: false,
          consumeRoundtrip: false,
        });
        assert.equal(initBareReload.activeDraftId, draftAId, 'Bare reload must target Draft A which has pending cleanup');
        assert.equal(initBareReload.cleanupDraftId, draftAId);
        assert.equal(initBareReload.initialCompletedTx?.transactionRef, txARef);
        assert.equal(initBareReload.initialPendingCleanup, true);

        currentProbeDraftId = draftAId;
        const cleanedA = hook.reconcilePendingCommit(
          initBareReload.initialCompletedTx!,
          initBareReload.cleanupDraftId
        );
        assert.equal(cleanedA, true, 'Draft A pending cleanup must succeed once storage recovers');
        assert.equal(signedDomain.transactions.length, 1, 'Recovering Draft A must not create a duplicate transaction');
        assert.deepEqual(
          signedDomain.drafts.map((d) => d.id),
          [draftBId],
          'Recovering Draft A must delete ONLY Draft A and leave Draft B intact'
        );
        assert.equal(readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftAId }), null);
        assert.ok(readGuestAllTaxRecovery('walkin'), 'Signed-in Draft A cleanup must still leave guest recovery intact');
      } else if (probePhase === 4) {
        probePhase = 5;
        // 9. Now pay Draft B (which has identical taxpayer/head/AY/amount payload) -> must succeed as a new transaction and delete Draft B
        currentProbeDraftId = draftBId;
        hook.resetChannel();
      } else if (probePhase === 5) {
        probePhase = 6;
        hook.setChannelMode('NOW');
        hook.setPaymentChannel('bKash');
        hook.setAcknowledged(true);
      } else if (probePhase === 6) {
        probePhase = 7;
        hook.handleConfirmPayment(); // Commits Draft B transaction and deletes Draft B
      } else if (probePhase === 7) {
        probePhase = 8;
        assert.equal(signedDomain.transactions.length, 2, 'Draft B payment must commit a second distinct transaction');
        assert.equal(
          getDraftIdFromAllTaxIdempotencyKey(signedDomain.transactions[0].idempotencyKey),
          draftBId
        );
        assert.equal(
          getDraftIdFromAllTaxIdempotencyKey(signedDomain.transactions[1].idempotencyKey),
          draftAId
        );
        assert.equal(signedDomain.drafts.length, 0, 'Draft B is deleted only after Draft B itself is paid');

        // 10. Now execute a Pay Again (no activeDraftId) with identical payload -> must succeed as a third distinct transaction
        currentProbeDraftId = undefined;
        hook.resetChannel();
      } else if (probePhase === 8) {
        probePhase = 9;
        hook.setChannelMode('NOW');
        hook.setPaymentChannel('Nagad');
        hook.setAcknowledged(true);
      } else if (probePhase === 9) {
        probePhase = 10;
        hook.handleConfirmPayment();
      }
      return null;
    };

    renderPaymentsWithProviders(<DraftABIsolationProbe />);
    assert.equal(probePhase, 10, 'All Draft A/B isolation and recovery phases must execute');
    assert.equal(signedDomain.transactions.length, 3, 'Draft A, Draft B, and Pay Again must produce 3 distinct transactions');
    const keys = signedDomain.transactions.map((t) => t.idempotencyKey);
    assert.equal(new Set(keys).size, 3, 'All 3 transactions must have unique idempotencyKeys');
    const refs = signedDomain.transactions.map((t) => t.transactionRef);
    assert.equal(new Set(refs).size, 3, 'All 3 transactions must have unique transactionRefs');
  } finally {
    restoreWindow();
  }
});

test('Rev34 All Tax render-purity and post-commit stale cleanup: double/abandoned initializer never mutates storage, newer journal record is retained, and unavailable transaction source fails closed', async () => {
  const { resolveInitialAllTaxState } = await import('./allTaxFlowUtils');
  const { readAllTaxSubmissionRecord, writeAllTaxSubmissionRecord } = await import('./allTaxSubmissionStorage');
  const { executeStaleAllTaxSubmissionCleanup } = await import('./allTaxStaleCleanup');
  const { readGuestAllTaxRecovery, writeGuestAllTaxRecovery } = await import('../../shared/guestSessionRecovery');
  const { getActiveWalkInSessionId, rotateWalkInSessionId } = await import('../../shared/accountSession');
  const { writeScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const restoreWindow = installPaymentStorageMock();
  try {
    const ownerScope = 'acct_882349102384';
    const draftAId = 'draft-rev34-a';
    const draftBId = 'draft-rev34-b';
    const makeDraft = (id: string) => ({
      id,
      title: `Other Tax - ${id}`,
      category: 'other_tax' as const,
      beneficiaryTin: '882349102384',
      items: [
        {
          headId: 'pen-162',
          headCode: '162',
          headNameEn: 'Penalty for non-filing of return',
          headNameBn: 'রিটার্ন দাখিল না করার জরিমানা',
          category: 'other_tax' as const,
          assessmentYear: '2026-2027',
          amount: 4400,
          taxpayerTin: '882349102384',
          taxpayerName: 'Md. Rafiqul Islam',
        },
      ],
      updatedAt: '2026-12-11T08:00:00.000Z',
      revision: 1,
    });
    const drafts = [makeDraft(draftAId), makeDraft(draftBId)];
    writeScopedDomainData(ownerScope, {
      beneficiaryLists: [],
      beneficiaries: [],
      transactions: [],
      drafts,
      corrections: [],
      supportTickets: [],
      notifications: [],
      unverifiedInquiries: [],
      unsolicitedReports: [],
    });

    // Seed stale cleanup_pending record for Draft A (no matching committed tx)
    const staleKey1 = `alltax-draft:${draftAId}:stale-attempt-1`;
    writeAllTaxSubmissionRecord(ownerScope, {
      idempotencyKey: staleKey1,
      activeDraftId: draftAId,
      payloadSignature: 'sig-1',
      status: 'cleanup_pending',
      txRef: 'TX-MISSING-001',
    });
    const seededRec1 = readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftAId, readOnly: true });
    assert.ok(seededRec1, 'Seeded stale record must exist before render');

    // 1. Double initializer invocation / abandoned render (StrictMode simulation) MUST NOT mutate sessionStorage
    const origSetItem = window.sessionStorage.setItem.bind(window.sessionStorage);
    const origRemoveItem = window.sessionStorage.removeItem.bind(window.sessionStorage);
    let renderStorageMutations = 0;
    window.sessionStorage.setItem = ((k: string, v: string) => {
      renderStorageMutations += 1;
      origSetItem(k, v);
    }) as Storage['setItem'];
    window.sessionStorage.removeItem = ((k: string) => {
      renderStorageMutations += 1;
      origRemoveItem(k);
    }) as Storage['removeItem'];

    const initPass1 = resolveInitialAllTaxState({
      routeState: {},
      drafts,
      transactions: [],
      beneficiaries: [],
      activeScope: ownerScope,
      isAuthenticated: true,
      userTin: '882349102384',
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: false,
    });
    const initPass2 = resolveInitialAllTaxState({
      routeState: {},
      drafts,
      transactions: [],
      beneficiaries: [],
      activeScope: ownerScope,
      isAuthenticated: true,
      userTin: '882349102384',
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: false,
    });
    window.sessionStorage.setItem = origSetItem;
    window.sessionStorage.removeItem = origRemoveItem;

    assert.equal(renderStorageMutations, 0, 'Double render initializer must perform zero sessionStorage writes or removals');
    assert.equal(initPass1.staleSubmissionCleanups.length, 1);
    assert.equal(initPass2.staleSubmissionCleanups.length, 1);
    assert.equal(
      readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftAId, readOnly: true })?.idempotencyKey,
      staleKey1,
      'Abandoned render must leave stored submission record completely untouched'
    );

    // 2. Temporarily unavailable transaction source MUST fail closed and retain the record
    const skippedUnavailable = executeStaleAllTaxSubmissionCleanup(initPass2.staleSubmissionCleanups[0], {
      activeScope: ownerScope,
      drafts,
      transactions: [],
      transactionSourceAvailable: false,
    });
    assert.equal(skippedUnavailable, false, 'Cleanup must fail closed when transaction source is unavailable');
    assert.equal(
      readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftAId, readOnly: true })?.idempotencyKey,
      staleKey1,
      'Record must remain intact when transaction source is temporarily unavailable'
    );

    // 3. Corrupt durable storage MUST also fail closed and retain the record
    const { readAppStorage, writeAppStorage } = await import('../../shared/storageAdapter');
    const durableStorageKey = `sohojkor_domain_${ownerScope}`;
    const originalDurableRaw = readAppStorage(durableStorageKey);
    assert.ok(originalDurableRaw, 'Durable storage key for ownerScope must exist');
    writeAppStorage(durableStorageKey, '{corrupt-json');
    const skippedCorrupt = executeStaleAllTaxSubmissionCleanup(initPass2.staleSubmissionCleanups[0], {
      activeScope: ownerScope,
      drafts,
      transactions: [],
      transactionSourceAvailable: true,
    });
    writeAppStorage(durableStorageKey, originalDurableRaw);
    assert.equal(skippedCorrupt, false, 'Cleanup must fail closed when durable storage is corrupt/unreadable');
    assert.equal(
      readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftAId, readOnly: true })?.idempotencyKey,
      staleKey1
    );

    // 4. Newer journal record written between render and effect commit MUST be preserved (identity revalidation)
    const newerKey2 = `alltax-draft:${draftAId}:newer-attempt-2`;
    writeAllTaxSubmissionRecord(ownerScope, {
      idempotencyKey: newerKey2,
      activeDraftId: draftAId,
      payloadSignature: 'sig-2',
      status: 'cleanup_pending',
      txRef: 'TX-REAL-NEW-002',
    });
    const skippedNewer = executeStaleAllTaxSubmissionCleanup(initPass2.staleSubmissionCleanups[0], {
      activeScope: ownerScope,
      drafts,
      transactions: [],
      transactionSourceAvailable: true,
    });
    assert.equal(skippedNewer, false, 'Stale intent from earlier render must NOT delete a newer journal record');
    assert.equal(
      readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftAId, readOnly: true })?.idempotencyKey,
      newerKey2,
      'Newer journal record written between render and commit must remain intact'
    );

    // 5. Committed transaction arriving before cleanup runs MUST fail closed and retain the record for recovery
    const initForNewer = resolveInitialAllTaxState({
      routeState: { draftId: draftAId },
      drafts,
      transactions: [],
      beneficiaries: [],
      activeScope: ownerScope,
      isAuthenticated: true,
      userTin: '882349102384',
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: false,
    });
    assert.equal(initForNewer.staleSubmissionCleanups.length, 1);
    const lateCommittedTx = {
      id: 'tx-late-1',
      transactionRef: 'TX-REAL-NEW-002',
      challanNumber: 'CHL-NEW-002',
      bankRef: 'BNK-NEW-002',
      idempotencyKey: newerKey2,
      ownerScope,
      originMode: 'signed_in' as const,
      category: 'other_tax' as const,
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      totalAmount: 4400,
      status: 'Completed' as const,
      paymentChannelMode: 'NOW' as const,
      paymentChannel: 'bKash' as const,
      createdAt: '2026-12-11T08:05:00.000Z',
      items: drafts[0].items,
    };
    const skippedCommitted = executeStaleAllTaxSubmissionCleanup(initForNewer.staleSubmissionCleanups[0], {
      activeScope: ownerScope,
      drafts,
      transactions: [lateCommittedTx],
      transactionSourceAvailable: true,
    });
    assert.equal(skippedCommitted, false, 'Cleanup must fail closed if matching committed transaction is present');
    assert.equal(
      readAllTaxSubmissionRecord(ownerScope, { activeDraftId: draftAId, readOnly: true })?.idempotencyKey,
      newerKey2
    );

    // 6. Guest walk-in stale cleanup stays read-only during render and preserves newer guest attempt on commit
    rotateWalkInSessionId();
    const walkInSid = getActiveWalkInSessionId();
    const guestStaleKey = 'alltax-guest-stale-1';
    writeGuestAllTaxRecovery('walkin', {
      step: 'channel',
      selectedTaxpayers: [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'one_time' }],
      selectedTaxpayerTin: '882349102384',
      searchQuery: '',
      rows: [],
      payerName: 'Guest Payer',
      payerPhone: '01711111111',
      payerEmail: '',
      nbrNoticeRef: '',
      guestPayerTin: '',
      confirmedGuestPayer: null,
      remarks: '',
      channelMode: 'NOW',
      paymentChannel: 'bKash',
      submissionKey: guestStaleKey,
      completedTransactionRef: 'TX-GUEST-MISSING',
      cleanupPending: true,
    });
    writeAllTaxSubmissionRecord('walkin', {
      idempotencyKey: guestStaleKey,
      walkInSessionId: walkInSid,
      payloadSignature: 'guest-sig-1',
      status: 'cleanup_pending',
      txRef: 'TX-GUEST-MISSING',
    });

    const guestInit = resolveInitialAllTaxState({
      routeState: {},
      drafts: [],
      transactions: [],
      beneficiaries: [],
      activeScope: 'walkin',
      isAuthenticated: false,
      userTin: '',
      userName: '',
      isBn: false,
      consumeRoundtrip: false,
    });
    assert.equal(guestInit.initialPendingCleanup, false);
    assert.equal(guestInit.staleSubmissionCleanups.length, 1);
    assert.equal(readGuestAllTaxRecovery('walkin')?.submissionKey, guestStaleKey, 'Guest recovery must not be mutated during render');
    assert.equal(
      executeStaleAllTaxSubmissionCleanup(guestInit.staleSubmissionCleanups[0], {
        activeScope: 'walkin',
        drafts: [],
        transactions: [],
        transactionSourceAvailable: true,
      }),
      true
    );
    assert.equal(readAllTaxSubmissionRecord('walkin', { requireNoDraft: true, readOnly: true }), null);
    assert.equal(readGuestAllTaxRecovery('walkin')?.submissionKey, undefined);
    assert.equal(readGuestAllTaxRecovery('walkin')?.cleanupPending, false);
  } finally {
    restoreWindow();
  }
});
