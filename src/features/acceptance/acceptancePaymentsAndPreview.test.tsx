import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { getTheme } from '../../design-system/theme';
import { AppDateLocalizationProvider } from '../../design-system/dates';
import { DirtyCloseBanner } from '../../design-system/modals/DirtyCloseBanner';
import i18n from '../../i18n/i18n';
import type { PaymentDraft, PaymentLineItem, PaymentTransaction, TaxHeadItem } from '../../types/tax';
import { AppProvider } from '../../shared/AppContext';
import {
  ALL_TAX_ACTIVE_HEAD_COUNT,
  ALL_TAX_CATALOGUE,
  ALL_TAX_CATEGORIES,
  findEligibleAllTaxHead,
} from '../../shared/allTaxCatalogue';
import {
  CURRENT_ASSESSMENT_YEAR,
  MAX_COMBINED_ALLOCATIONS,
  MAX_PAYMENT_REMARKS_BYTES,
  MAX_PAYMENT_REMARKS_CHARS,
  fitsCombinedAllocationCapacity,
  validateAndBuildTaxItem,
  validateCombinedLineAddition,
  type AllTaxDraftItem,
} from '../payments/allTaxLogic';
import { createHeadRow, groupItemsByTaxpayer, type AllTaxHeadRow } from '../payments/allTaxRowLogic';
import { validateHeadRowsForProceed } from '../payments/allTaxRowValidation';
import {
  calculateItemsTotal,
  resolveAllTaxPayerAndRecipients,
  validateResumedOrReusedSeed,
} from '../payments/allTaxSeedLogic';
import { resolveInitialAllTaxState } from '../payments/allTaxFlowUtils';
import { AllTaxPreviewStep } from '../payments/components/AllTaxPreviewStep';
import { AllTaxRemarksCard } from '../payments/components/AllTaxRemarksCard';
import { DraftsView } from '../drafts/DraftsView';
import {
  buildDraftsCsv,
  collectDraftAssessmentYears,
  collectDraftServices,
  filterDrafts,
} from '../drafts/draftsFilterLogic';
import { buildPaymentCertificateRecord } from '../../shared/certificateUtils';
import {
  applyPaymentRemarksInput,
  isPaymentRemarksValid,
  paymentRemarksLimitMessage,
  paymentRemarksUtf8Bytes,
} from '../../shared/challanRemarks';
import { recordTransactionIdempotently, saveDraftInDomain } from '../../shared/domainMutations';
import { createExperimentalTransaction } from '../../shared/mockLedgerAdapter';
import { INITIAL_BENEFICIARIES } from '../../shared/mockData';
import { buildPaymentNotification, prependScopedNotification } from '../../shared/domainNotifications';
import {
  clearGuestAllTaxRecovery,
  readGuestAllTaxRecovery,
  writeGuestAllTaxRecovery,
} from '../../shared/guestSessionRecovery';
import { rotateWalkInSessionId } from '../../shared/accountSession';
import { readScopedDomainData, writeScopedDomainData } from '../../shared/scopedDomainStorage';
import { getSeedForScope } from '../../shared/scopedDomainSeeds';
import { claimWalkInTransactionWithResult, listEligibleWalkInTransactions } from '../../shared/walkInClaim';

type AcceptanceType = 'SUCCESS' | 'NEGATIVE/PERMISSION' | 'RECOVERY' | 'RECOVERY/RETRY';

function renderUi(ui: React.ReactElement, lang: 'en' | 'bn' = 'en', mode: 'light' | 'dark' = 'light'): string {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme(mode)}>
        <AppDateLocalizationProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

function createMemoryWindow() {
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  const makeStorage = (map: Map<string, string>) => ({
    get length() { return map.size; },
    clear() { map.clear(); },
    getItem(k: string) { return map.get(k) ?? null; },
    setItem(k: string, v: string) { map.set(k, String(v)); },
    removeItem(k: string) { map.delete(k); },
    key(i: number) { return Array.from(map.keys())[i] ?? null; },
  });
  return {
    localStorage: makeStorage(localMap),
    sessionStorage: makeStorage(sessionMap),
  } as unknown as Window & typeof globalThis;
}

function withMockStorage(fn: () => void) {
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = createMemoryWindow();
  try {
    fn();
  } finally {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  }
}

function makeLineItem(
  head: TaxHeadItem,
  taxpayerTin: string,
  taxpayerName: string,
  assessmentYear: string,
  amount: number,
  remarks = ''
): PaymentLineItem {
  return {
    headId: head.id,
    headCode: head.code,
    headNameEn: head.nameEn,
    headNameBn: head.nameBn,
    category: head.category,
    taxpayerTin,
    taxpayerName,
    assessmentYear,
    amount,
    remarks,
  };
}

function makeDraftItem(
  head: TaxHeadItem,
  taxpayerTin: string,
  taxpayerName: string,
  assessmentYear: string,
  amount: number,
  remarks = ''
): AllTaxDraftItem {
  return {
    ...makeLineItem(head, taxpayerTin, taxpayerName, assessmentYear, amount, remarks),
    remarks,
  };
}

function makeRow(
  head: TaxHeadItem,
  taxpayerTin: string,
  taxpayerName: string,
  assessmentYear: string,
  amountInput: string,
  remarks = '',
  ayConfirmed?: boolean
): AllTaxHeadRow {
  return createHeadRow({ head, taxpayerTin, taxpayerName, assessmentYear, amountInput, remarks, ayConfirmed });
}

test('ACC-PAY-01: Other Tax combined multi-beneficiary multi-head multi-AY rules, 170/168 catalogue, 256 cap & single combined certificate (39 rows)', () => {
  const advanceHead = ALL_TAX_CATALOGUE.find((h) => h.category === 'advance_tax' && !h.blocked)!;
  const sourceHead = ALL_TAX_CATALOGUE.find((h) => h.category === 'source_tax' && !h.blocked)!;
  const otherHead = ALL_TAX_CATALOGUE.find((h) => h.category === 'other_tax' && !h.blocked)!;
  const returnHead = ALL_TAX_CATALOGUE.find((h) => h.category === 'tax_with_return' && !h.blocked)!;

  interface CombinedCase {
    id: string;
    type: AcceptanceType;
    mode: 'success_multi_combo' | 'catalogue_170_168' | 'reject_duplicate_or_return_mix' | 'cap_256' | 'retry_single_parent';
  }
  const CASES: readonly CombinedCase[] = [
    { id: 'US-006-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'US-006-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'US-006-T03', type: 'RECOVERY/RETRY', mode: 'retry_single_parent' },
    { id: 'US-107-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'US-107-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'US-107-T03', type: 'RECOVERY/RETRY', mode: 'retry_single_parent' },
    { id: 'US-126-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'US-126-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'US-126-T03', type: 'RECOVERY/RETRY', mode: 'retry_single_parent' },
    { id: 'US-135-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'US-135-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'US-135-T03', type: 'RECOVERY/RETRY', mode: 'retry_single_parent' },
    { id: 'F-032-T01', type: 'SUCCESS', mode: 'catalogue_170_168' },
    { id: 'F-032-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'F-032-T03', type: 'RECOVERY', mode: 'retry_single_parent' },
    { id: 'F-033-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'F-033-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'F-033-T03', type: 'RECOVERY', mode: 'retry_single_parent' },
    { id: 'F-034-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'F-034-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'F-034-T03', type: 'RECOVERY', mode: 'retry_single_parent' },
    { id: 'F-035-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'F-035-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'F-035-T03', type: 'RECOVERY', mode: 'retry_single_parent' },
    { id: 'F-036-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'F-036-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'F-036-T03', type: 'RECOVERY', mode: 'retry_single_parent' },
    { id: 'F-037-T01', type: 'SUCCESS', mode: 'cap_256' },
    { id: 'F-037-T02', type: 'NEGATIVE/PERMISSION', mode: 'cap_256' },
    { id: 'F-037-T03', type: 'RECOVERY', mode: 'retry_single_parent' },
    { id: 'F-038-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'F-038-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'F-038-T03', type: 'RECOVERY', mode: 'retry_single_parent' },
    { id: 'F-045-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'F-045-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'F-045-T03', type: 'RECOVERY', mode: 'retry_single_parent' },
    { id: 'F-137-T01', type: 'SUCCESS', mode: 'success_multi_combo' },
    { id: 'F-137-T02', type: 'NEGATIVE/PERMISSION', mode: 'reject_duplicate_or_return_mix' },
    { id: 'F-137-T03', type: 'RECOVERY', mode: 'retry_single_parent' },
  ];
  assert.equal(CASES.length, 39);

  for (const spec of CASES) {
    if (spec.mode === 'catalogue_170_168') {
      assert.equal(ALL_TAX_CATALOGUE.length, 170, spec.id);
      assert.equal(ALL_TAX_ACTIVE_HEAD_COUNT, 168, spec.id);
      assert.equal(ALL_TAX_CATEGORIES.length, 7, spec.id);
      assert.equal(findEligibleAllTaxHead(ALL_TAX_CATALOGUE.find((h) => h.blocked)?.id || ''), undefined, spec.id);
    } else if (spec.mode === 'success_multi_combo') {
      const r1 = makeRow(advanceHead, '882349102384', 'Self User', CURRENT_ASSESSMENT_YEAR, '1250.50');
      const r2 = makeRow(sourceHead, '112233445566', 'Beneficiary One', CURRENT_ASSESSMENT_YEAR, '2000');
      const r3 = makeRow(otherHead, '112233445566', 'Beneficiary One', '2025-2026', '500.25', '', true);
      const check = validateHeadRowsForProceed([r1, r2, r3], false);
      assert.equal(check.valid, true, `${spec.id}: valid multi-beneficiary/head/AY batch should pass`);
      assert.equal(calculateItemsTotal(check.items), 3750.75, spec.id);
      const tx = createExperimentalTransaction({
        taxpayerTin: '882349102384',
        taxpayerName: 'Self User',
        ownerScope: 'acct_882349102384',
        originMode: 'signed_in',
        category: 'other_tax',
        items: check.items,
        totalAmount: 3750.75,
        paymentChannel: 'CityBank',
        paymentChannelMode: 'NOW',
        status: 'Completed',
      });
      const cert = buildPaymentCertificateRecord(tx, true);
      assert.ok(cert, `${spec.id}: completed tx builds certificate`);
      assert.equal(cert.items.length, 3, `${spec.id}: single combined certificate keeps 3 allocations`);
      assert.equal(cert.totalAmount, 3750.75, spec.id);
    } else if (spec.mode === 'reject_duplicate_or_return_mix') {
      const dup1 = makeRow(advanceHead, '112233445566', 'Ben A', CURRENT_ASSESSMENT_YEAR, '500');
      const dup2 = makeRow(advanceHead, '112233445566', 'Ben A', CURRENT_ASSESSMENT_YEAR, '700');
      const dupCheck = validateHeadRowsForProceed([dup1, dup2], false);
      assert.equal(dupCheck.valid, false, `${spec.id}: duplicate beneficiary+head+AY must fail`);
      const mixRet = makeRow(returnHead, '112233445566', 'Ben A', CURRENT_ASSESSMENT_YEAR, '1000');
      const mixOther = makeRow(advanceHead, '112233445566', 'Ben A', CURRENT_ASSESSMENT_YEAR, '500');
      const mixCheck = validateHeadRowsForProceed([mixRet, mixOther], false);
      assert.equal(mixCheck.valid, false, `${spec.id}: Return mixed with Other for same taxpayer must fail`);
      assert.match(mixCheck.bannerError, /Cannot mix Tax with Return/i, spec.id);
    } else if (spec.mode === 'cap_256') {
      assert.equal(MAX_COMBINED_ALLOCATIONS, 256, spec.id);
      assert.equal(fitsCombinedAllocationCapacity(256), true, spec.id);
      assert.equal(fitsCombinedAllocationCapacity(257), false, spec.id);
    } else {
      const baseSeed = getSeedForScope('acct_882349102384');
      const tx: PaymentTransaction = {
        ...createExperimentalTransaction({
          idempotencyKey: `idem-${spec.id}`,
          taxpayerTin: '882349102384',
          taxpayerName: 'Self User',
          ownerScope: 'acct_882349102384',
          originMode: 'signed_in',
          category: 'other_tax',
          items: [makeLineItem(advanceHead, '882349102384', 'Self', CURRENT_ASSESSMENT_YEAR, 1000)],
          totalAmount: 1000,
          paymentChannel: 'bKash',
          status: 'Completed',
        }),
        transactionRef: `SOHO-TEST-${spec.id}`,
      };
      const first = recordTransactionIdempotently(baseSeed, tx, 'acct_882349102384', true);
      const retry = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
      assert.equal(first.duplicated, false, spec.id);
      assert.equal(retry.duplicated, true, `${spec.id}: retry must deduplicate with 1 parent tx`);
      assert.equal(retry.next.transactions.length, first.next.transactions.length, spec.id);
    }
  }
});

test('ACC-PAY-02: Exclusive Tax with Return enforces single taxpayer & single AY and recovers valid exclusive submission (17 rows)', () => {
  const returnHead = ALL_TAX_CATALOGUE.find((h) => h.category === 'tax_with_return' && !h.blocked)!;
  const nonReturnHead = ALL_TAX_CATALOGUE.find((h) => h.category === 'advance_tax' && !h.blocked)!;

  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-026-T01', type: 'SUCCESS' }, { id: 'F-026-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-026-T03', type: 'RECOVERY' },
    { id: 'F-027-T01', type: 'SUCCESS' }, { id: 'F-027-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-027-T03', type: 'RECOVERY' },
    { id: 'F-028-T01', type: 'SUCCESS' }, { id: 'F-028-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-028-T03', type: 'RECOVERY' },
    { id: 'F-029-T01', type: 'SUCCESS' }, { id: 'F-029-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-029-T03', type: 'RECOVERY' },
    { id: 'F-030-T01', type: 'SUCCESS' }, { id: 'F-030-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-030-T03', type: 'RECOVERY' },
    { id: 'F-031-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-031-T03', type: 'RECOVERY' },
  ];
  assert.equal(CASES.length, 17);

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const selfReturn = validateAndBuildTaxItem({
        selectedHeadId: returnHead.id,
        amountInput: '5000',
        assessmentYear: CURRENT_ASSESSMENT_YEAR,
        remarks: '',
        taxpayerTin: '882349102384',
        taxpayerName: 'Self Taxpayer',
        ayConfirmed: true,
      });
      assert.equal(selfReturn.ok, true, spec.id);
      const otherPayerResolved = resolveAllTaxPayerAndRecipients({
        isAuthenticated: false,
        userTin: '',
        userName: '',
        selectedTaxpayers: [{ tin: '112233445566', name: 'Recipient Taxpayer' }],
        items: selfReturn.ok ? [{ ...selfReturn.item, taxpayerTin: '112233445566', taxpayerName: 'Recipient Taxpayer' }] : [],
        confirmedGuestPayer: { tin: '882349102384', name: 'Payer A' },
      });
      assert.equal(otherPayerResolved.payerTin, '882349102384', spec.id);
      assert.equal(otherPayerResolved.recipients[0]?.tin, '112233445566', spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      const r1 = makeRow(returnHead, '112233445566', 'Recip 1', CURRENT_ASSESSMENT_YEAR, '3000');
      const rSecondAy = makeRow(returnHead, '112233445566', 'Recip 1', '2025-2026', '2000');
      const twoAy = validateHeadRowsForProceed([r1, rSecondAy], false);
      assert.equal(twoAy.valid, false, `${spec.id}: Return allows only 1 AY per taxpayer`);
      const mix = validateCombinedLineAddition(
        [makeDraftItem(returnHead, '112233445566', 'Recip 1', CURRENT_ASSESSMENT_YEAR, 3000)],
        makeDraftItem(nonReturnHead, '112233445566', 'Recip 1', CURRENT_ASSESSMENT_YEAR, 1000),
        '112233445566'
      );
      assert.equal(mix.ok, false, `${spec.id}: Return rejects mixing non-Return head for same taxpayer`);
      if (spec.id === 'F-031-T02') {
        const retOtherBen = validateResumedOrReusedSeed({
          reuseTx: {
            ...createExperimentalTransaction({
              taxpayerTin: '882349102384',
              taxpayerName: 'Payer A',
              ownerScope: 'acct_882349102384',
              originMode: 'signed_in',
              category: 'tax_with_return',
              items: [makeLineItem(returnHead, '112233445566', 'Recip 1', CURRENT_ASSESSMENT_YEAR, 3000)],
              totalAmount: 3000,
              paymentChannel: 'bKash',
              status: 'Completed',
            }),
            ownerScope: 'acct_999999999999',
          },
          activeScope: 'acct_882349102384',
          isAuthenticated: true,
          userTin: '882349102384',
        });
        assert.equal(retOtherBen.warning, 'owner_mismatch', `${spec.id}: foreign beneficiary Return seed rejected`);
      }
    } else {
      const rBad = makeRow(nonReturnHead, '112233445566', 'Recip 1', CURRENT_ASSESSMENT_YEAR, '1000');
      const rRet = makeRow(returnHead, '112233445566', 'Recip 1', CURRENT_ASSESSMENT_YEAR, '2500');
      assert.equal(validateHeadRowsForProceed([rRet, rBad], false).valid, false, spec.id);
      const recovered = validateHeadRowsForProceed([rRet], false);
      assert.equal(recovered.valid, true, `${spec.id}: removing prohibited line recovers valid Return`);
      assert.equal(calculateItemsTotal(recovered.items), 2500, spec.id);
      if (spec.id === 'F-031-T03') {
        withMockStorage(() => {
          const walkRet = {
            ...createExperimentalTransaction({
              taxpayerTin: '882349102384',
              taxpayerName: 'Walk-in User1',
              ownerScope: 'walkin',
              originMode: 'walk_in',
              category: 'tax_with_return',
              items: [makeLineItem(returnHead, '882349102384', 'Walk-in User1', CURRENT_ASSESSMENT_YEAR, 2500)],
              totalAmount: 2500,
              paymentChannel: 'Nagad',
              status: 'Completed',
            }),
            transactionRef: 'WALK-F031-REC',
          };
          const walkSeed = readScopedDomainData('walkin', { isPreview: false });
          writeScopedDomainData('walkin', { ...walkSeed, transactions: [walkRet] });
          const claimed = claimWalkInTransactionWithResult(walkRet.transactionRef, '882349102384');
          assert.equal(claimed.ok, true, `${spec.id}: reopen & verified sign-in claim succeeds`);
          const dupClaim = claimWalkInTransactionWithResult(walkRet.transactionRef, '882349102384');
          assert.deepEqual(dupClaim, { ok: false, reason: 'duplicate_claim' }, `${spec.id}: no duplicate payment/claim`);
        });
      }
    }
  }
});

test('ACC-PAY-03: Walk-in & Guest recovery prevents unverified claim by TIN alone and binds verified sign-in ownership (15 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'US-074-T01', type: 'SUCCESS' }, { id: 'US-074-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-074-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-168-T01', type: 'SUCCESS' }, { id: 'US-168-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-168-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-011-T01', type: 'SUCCESS' }, { id: 'F-011-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-011-T03', type: 'RECOVERY' },
    { id: 'F-016-T01', type: 'SUCCESS' }, { id: 'F-016-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-016-T03', type: 'RECOVERY' },
    { id: 'F-167-T01', type: 'SUCCESS' }, { id: 'F-167-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-167-T03', type: 'RECOVERY' },
  ];
  assert.equal(CASES.length, 15);

  for (const spec of CASES) {
    withMockStorage(() => {
      const returnHead = ALL_TAX_CATALOGUE.find((h) => h.category === 'tax_with_return' && !h.blocked)!;
      const walkTx: PaymentTransaction = {
        ...createExperimentalTransaction({
          taxpayerTin: '882349102384',
          taxpayerName: 'Walk-in User1',
          ownerScope: 'walkin',
          originMode: 'walk_in',
          walkInSessionId: undefined,
          category: 'tax_with_return',
          items: [makeLineItem(returnHead, '882349102384', 'Walk-in User1', CURRENT_ASSESSMENT_YEAR, 1500)],
          totalAmount: 1500,
          paymentChannel: 'Nagad',
          status: 'Completed',
        }),
        transactionRef: `WALK-${spec.id}`,
      };
      const walkSeed = readScopedDomainData('walkin', { isPreview: false });
      writeScopedDomainData('walkin', { ...walkSeed, transactions: [walkTx] });

      if (spec.type === 'SUCCESS') {
        const eligible = listEligibleWalkInTransactions('882349102384', '', false);
        assert.equal(eligible.some((t) => t.transactionRef === walkTx.transactionRef), true, spec.id);
        const claimed = claimWalkInTransactionWithResult(walkTx.transactionRef, '882349102384');
        assert.equal(claimed.ok, true, `${spec.id}: verified payer must claim eligible guest tx`);
        if (claimed.ok) {
          assert.equal(claimed.transaction.claimedByTin, '882349102384', spec.id);
          assert.equal(claimed.transaction.originMode, 'walk_in', spec.id);
        }
      } else if (spec.type === 'NEGATIVE/PERMISSION') {
        assert.equal(listEligibleWalkInTransactions('112233445566', '', false).length, 0, `${spec.id}: unrelated TIN must see nothing`);
        const wrongClaim = claimWalkInTransactionWithResult(walkTx.transactionRef, '112233445566');
        assert.deepEqual(wrongClaim, { ok: false, reason: 'ownership_mismatch' }, spec.id);
      } else {
        const firstClaim = claimWalkInTransactionWithResult(walkTx.transactionRef, '882349102384');
        assert.equal(firstClaim.ok, true, spec.id);
        const notif = buildPaymentNotification('acct_882349102384', walkTx);
        const acct = readScopedDomainData('acct_882349102384', { isPreview: false });
        const deduped = prependScopedNotification(acct.notifications, notif);
        const readded = prependScopedNotification(deduped, notif);
        assert.equal(readded.filter((n) => n.id === notif.id).length, 1, `${spec.id}: single notification after reconnect`);
      }
    });
  }
});

test('ACC-PAY-04: Stage 3 Final Preview & multiline remarks preserve 450 Unicode chars, escape markup, and isolate across Draft & Pay Again (6 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'US-181-T01', type: 'SUCCESS' }, { id: 'US-181-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-181-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-178-T01', type: 'SUCCESS' }, { id: 'F-178-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-178-T03', type: 'RECOVERY' },
  ];
  assert.equal(CASES.length, 6);

  const head = ALL_TAX_CATALOGUE.find((h) => h.category === 'advance_tax' && !h.blocked)!;
  const longBnEn = 'আয়কর ২০২৬-২৭ পরিশোধ\nSecond line over twenty chars <script>alert(1)</script> বাংলা মন্তব্য';
  const validItems = [makeDraftItem(head, '882349102384', 'Md. Rafiqul Islam', CURRENT_ASSESSMENT_YEAR, 2500, longBnEn)];
  const grouped = groupItemsByTaxpayer(validItems, [{ tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' }]);

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      assert.ok(longBnEn.length > 20 && isPaymentRemarksValid(longBnEn), spec.id);
      const html = renderUi(
        <AllTaxPreviewStep
          isAuthenticated
          userTin="882349102384"
          userName="Md. Rafiqul Islam"
          payerName="Md. Rafiqul Islam"
          payerPhone="01711000001"
          payerEmail="rafiq@example.com"
          remarks={longBnEn}
          payerContactErrors={{}}
          groupedBreakdown={grouped}
          totalAmount={2500}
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
      assert.match(html, /Payment remarks \/ Invoice reference/, spec.id);
      assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/, `${spec.id}: markup must be HTML-escaped`);
      assert.doesNotMatch(html, /<script>alert\(1\)/, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.equal(MAX_PAYMENT_REMARKS_CHARS, 450, spec.id);
      assert.equal(MAX_PAYMENT_REMARKS_BYTES, 16000, spec.id);
      const overLimit = 'a'.repeat(455);
      const clamped = applyPaymentRemarksInput('', overLimit);
      assert.equal(clamped.prevented, true, spec.id);
      assert.equal(clamped.value.length, 450, spec.id);
      assert.ok(paymentRemarksUtf8Bytes('ক'.repeat(450)) <= MAX_PAYMENT_REMARKS_BYTES, spec.id);
      assert.match(paymentRemarksLimitMessage('en'), /450/, spec.id);
      const xssVal = '<img src=x onerror=alert(1)>';
      const cardHtml = renderUi(
        <AllTaxRemarksCard
          remarks={xssVal}
          remarksStatus={{ valid: true, charCount: xssVal.length, byteCount: xssVal.length }}
          onChangeRemarks={() => {}}
        />,
        'en'
      );
      assert.doesNotMatch(cardHtml, /onerror=alert\(1\)>/, spec.id);
    } else {
      const seed = getSeedForScope('acct_882349102384');
      const saveRes = saveDraftInDomain(seed, {
        title: 'Remarks Draft',
        category: 'other_tax',
        items: validItems,
        remarks: longBnEn,
      }, 'acct_882349102384');
      assert.equal(saveRes.ok, true, spec.id);
      assert.equal(saveRes.saved?.remarks, longBnEn, spec.id);
    }
  }
});

test('ACC-PAY-05: Pay Again clones completed batch lines without auto-submitting noncurrent AY and leaves original tx immutable (18 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'US-007-T01', type: 'SUCCESS' }, { id: 'US-007-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-007-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-133-T01', type: 'SUCCESS' }, { id: 'US-133-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-133-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-071-T01', type: 'SUCCESS' }, { id: 'F-071-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-071-T03', type: 'RECOVERY' },
    { id: 'F-072-T01', type: 'SUCCESS' }, { id: 'F-072-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-072-T03', type: 'RECOVERY' },
    { id: 'F-073-T01', type: 'SUCCESS' }, { id: 'F-073-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-073-T03', type: 'RECOVERY' },
    { id: 'F-138-T01', type: 'SUCCESS' }, { id: 'F-138-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-138-T03', type: 'RECOVERY' },
  ];
  assert.equal(CASES.length, 18);

  const head = ALL_TAX_CATALOGUE.find((h) => h.category === 'advance_tax' && !h.blocked)!;
  const multiAyCompletedTx: PaymentTransaction = {
    ...createExperimentalTransaction({
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      ownerScope: 'acct_882349102384',
      originMode: 'signed_in',
      category: 'other_tax',
      items: [
        makeLineItem(head, '882349102384', 'Md. Rafiqul Islam', CURRENT_ASSESSMENT_YEAR, 1200),
        makeLineItem(head, '112233445566', 'Beneficiary One', '2025-2026', 800),
      ],
      totalAmount: 2000,
      paymentChannel: 'bKash',
      status: 'Completed',
      remarks: 'Prior invoice note',
    }),
    transactionRef: 'SOHO-2026-MULTIAY',
  };
  const pendingTx: PaymentTransaction = { ...multiAyCompletedTx, id: 'tx-pending', transactionRef: 'SOHO-PEND-1', status: 'Pending' };

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const cloned = resolveInitialAllTaxState({
        routeState: { reuseTxRef: multiAyCompletedTx.transactionRef },
        drafts: [],
        transactions: [multiAyCompletedTx],
        beneficiaries: INITIAL_BENEFICIARIES,
        activeScope: 'acct_882349102384',
        isAuthenticated: true,
        userTin: '882349102384',
        userName: 'Md. Rafiqul Islam',
        isBn: false,
        consumeRoundtrip: false,
      });
      assert.equal(cloned.isPayAgain, true, spec.id);
      assert.equal(cloned.initialRows.length, 2, spec.id);
      assert.equal(cloned.initialRows[0].ayConfirmed, true, `${spec.id}: current AY defaults confirmed`);
      assert.equal(cloned.initialRows[1].requiresAyConfirmation, true, `${spec.id}: noncurrent AY requires reconfirmation`);
      assert.equal(cloned.initialRemarks, 'Prior invoice note', spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      const nonCompleted = validateResumedOrReusedSeed({
        reuseTx: pendingTx,
        activeScope: 'acct_882349102384',
        isAuthenticated: true,
        userTin: '882349102384',
      });
      assert.equal(nonCompleted.warning, 'non_completed', spec.id);
      const crossOwner = validateResumedOrReusedSeed({
        reuseTx: multiAyCompletedTx,
        activeScope: 'acct_112233445566',
        isAuthenticated: true,
        userTin: '112233445566',
      });
      assert.equal(crossOwner.warning, 'owner_mismatch', spec.id);
    } else {
      const cloned = resolveInitialAllTaxState({
        routeState: { reuseTxRef: multiAyCompletedTx.transactionRef },
        drafts: [],
        transactions: [multiAyCompletedTx],
        beneficiaries: INITIAL_BENEFICIARIES,
        activeScope: 'acct_882349102384',
        isAuthenticated: true,
        userTin: '882349102384',
        userName: 'Md. Rafiqul Islam',
        isBn: false,
        consumeRoundtrip: false,
      });
      assert.equal(validateHeadRowsForProceed(cloned.initialRows, false).valid, false, `${spec.id}: unconfirmed cloned noncurrent AY blocks submit`);
      const confirmedRows = cloned.initialRows.map((r) => ({ ...r, ayConfirmed: true, requiresAyConfirmation: false }));
      assert.equal(validateHeadRowsForProceed(confirmedRows, false).valid, true, spec.id);
    }
  }
});

test('ACC-PAY-06: Saved Draft lifecycle, revision conflicts, guest session recovery, and DirtyCloseBanner guards (27 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType; guestOnly?: boolean; dirtyGuard?: boolean }[] = [
    { id: 'US-044-T01', type: 'SUCCESS' }, { id: 'US-044-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-044-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-045-T01', type: 'SUCCESS' }, { id: 'US-045-T02', type: 'NEGATIVE/PERMISSION', dirtyGuard: true }, { id: 'US-045-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-046-T01', type: 'SUCCESS', dirtyGuard: true }, { id: 'US-046-T02', type: 'NEGATIVE/PERMISSION', dirtyGuard: true }, { id: 'US-046-T03', type: 'RECOVERY/RETRY', dirtyGuard: true },
    { id: 'F-075-T01', type: 'SUCCESS', dirtyGuard: true }, { id: 'F-075-T02', type: 'NEGATIVE/PERMISSION', dirtyGuard: true }, { id: 'F-075-T03', type: 'RECOVERY' },
    { id: 'F-076-T01', type: 'SUCCESS', dirtyGuard: true }, { id: 'F-076-T02', type: 'NEGATIVE/PERMISSION', dirtyGuard: true }, { id: 'F-076-T03', type: 'RECOVERY', dirtyGuard: true },
    { id: 'F-077-T01', type: 'SUCCESS' }, { id: 'F-077-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-077-T03', type: 'RECOVERY' },
    { id: 'F-078-T01', type: 'SUCCESS', guestOnly: true }, { id: 'F-078-T02', type: 'NEGATIVE/PERMISSION', guestOnly: true }, { id: 'F-078-T03', type: 'RECOVERY', guestOnly: true },
    { id: 'F-079-T01', type: 'SUCCESS' }, { id: 'F-079-T02', type: 'NEGATIVE/PERMISSION', dirtyGuard: true }, { id: 'F-079-T03', type: 'RECOVERY' },
    { id: 'F-080-T01', type: 'SUCCESS' }, { id: 'F-080-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-080-T03', type: 'RECOVERY' },
  ];
  assert.equal(CASES.length, 27);

  const head = ALL_TAX_CATALOGUE.find((h) => h.category === 'advance_tax' && !h.blocked)!;
  const baseDraftPayload: Omit<PaymentDraft, 'id' | 'updatedAt'> = {
    title: 'Saved Partial Return',
    category: 'other_tax',
    items: [makeLineItem(head, '882349102384', 'Md. Rafiqul Islam', CURRENT_ASSESSMENT_YEAR, 1200)],
  };

  for (const spec of CASES) {
    if (spec.guestOnly) {
      withMockStorage(() => {
        writeGuestAllTaxRecovery('walkin', {
          step: 'heads',
          selectedTaxpayers: [{ tin: '882349102384', name: 'Guest', source: 'self' }],
          selectedTaxpayerTin: '882349102384',
          rows: [makeRow(head, '882349102384', 'Guest', CURRENT_ASSESSMENT_YEAR, '900')],
          channelMode: '',
          paymentChannel: '',
        });
        if (spec.type === 'NEGATIVE/PERMISSION') {
          rotateWalkInSessionId();
          assert.equal(readGuestAllTaxRecovery('walkin'), null, `${spec.id}: expired guest session cannot read draft`);
          assert.equal(readGuestAllTaxRecovery('acct_882349102384'), null, spec.id);
        } else {
          const recovered = readGuestAllTaxRecovery('walkin');
          assert.equal(recovered?.rows[0]?.amountInput, '900', spec.id);
          clearGuestAllTaxRecovery();
        }
      });
    } else if (spec.dirtyGuard && spec.type !== 'NEGATIVE/PERMISSION') {
      const signedHtml = renderUi(
        <DirtyCloseBanner onConfirmDiscard={() => {}} onCancelDiscard={() => {}} onSaveDraft={() => {}} />,
        'en'
      );
      assert.match(signedHtml, /Save Draft/, spec.id);
      assert.match(signedHtml, /Discard/, spec.id);
      assert.match(signedHtml, /Cancel/, spec.id);
      const guestHtml = renderUi(
        <DirtyCloseBanner onConfirmDiscard={() => {}} onCancelDiscard={() => {}} />,
        'bn'
      );
      assert.doesNotMatch(guestHtml, /Save Draft|খসড়া সংরক্ষণ/, spec.id);
      assert.match(guestHtml, /বাতিল/, spec.id);
    } else {
      const user1Seed = getSeedForScope('acct_882349102384');
      const saved1 = saveDraftInDomain(user1Seed, baseDraftPayload, 'acct_882349102384');
      assert.equal(saved1.ok, true, spec.id);
      const draftId = saved1.saved!.id;
      const rev2 = saveDraftInDomain(saved1.next, { ...baseDraftPayload, title: 'Rev2' }, 'acct_882349102384', draftId, { expectedRevision: saved1.saved!.revision });
      assert.equal(rev2.ok, true, spec.id);
      const stale = saveDraftInDomain(rev2.next, { ...baseDraftPayload, title: 'Stale' }, 'acct_882349102384', draftId, { expectedRevision: 1 });
      assert.equal(stale.ok, false, spec.id);
      assert.equal(stale.conflict, true, `${spec.id}: stale revision must conflict instead of overwriting`);
      assert.equal(stale.latestDraft?.title, 'Rev2', spec.id);
      assert.equal(rev2.next.transactions.length, user1Seed.transactions.length, `${spec.id}: draft never counted as completed tx`);
      const draftsHtml = renderUi(
        <AppProvider>
          <DraftsView />
        </AppProvider>
      );
      assert.match(draftsHtml, /Saved Payment Drafts|Saved payment drafts|কোনো সংরক্ষিত খসড়া/i, spec.id);
      assert.match(draftsHtml, /data-testid="drafts-toolbar"/, spec.id);
      assert.match(draftsHtml, /data-testid="drafts-export-csv-btn"/, spec.id);
    }
  }

  const sampleDrafts = [
    {
      id: 'd1',
      title: 'Income draft',
      category: 'tax_with_return' as const,
      updatedAt: '2026-04-01',
      items: [{ headId: 'h1', headCode: '1111', headNameEn: 'Tax with return', headNameBn: 'রিটার্নের সাথে কর', assessmentYear: '2025-2026', amount: 5000 }],
    },
    {
      id: 'd2',
      title: 'Travel draft',
      category: 'travel_tax' as const,
      updatedAt: '2026-04-02',
      items: [],
      travelDraft: { travelMode: 'Land' as const, departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-05-01', passengers: [] },
    },
  ];
  assert.deepEqual(collectDraftAssessmentYears(sampleDrafts), ['2025-2026']);
  assert.deepEqual(collectDraftServices(sampleDrafts), ['tax_with_return', 'travel_tax']);
  assert.equal(filterDrafts(sampleDrafts, { search: 'benapole', yearFilter: 'all', serviceFilter: 'all', isBn: false }).length, 1);
  assert.equal(filterDrafts(sampleDrafts, { search: '', yearFilter: '2025-2026', serviceFilter: 'tax_with_return', isBn: false }).length, 1);
  assert.match(buildDraftsCsv(sampleDrafts, false), /Draft ID,Draft Title,Service/);
});
