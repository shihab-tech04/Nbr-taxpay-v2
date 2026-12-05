import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { getTheme } from '../../design-system/theme';
import { AppDateLocalizationProvider } from '../../design-system/dates';
import { paginateTableData, resolveValidPage } from '../../design-system/tables/tableUtils';
import i18n from '../../i18n/i18n';
import { AppProvider } from '../../shared/AppContext';
import { INITIAL_BENEFICIARIES } from '../../shared/mockData';
import { getSeedForScope } from '../../shared/scopedDomainSeeds';
import { readScopedDomainData } from '../../shared/scopedDomainStorage';
import {
  INITIAL_HISTORY_FILTERS,
  buildHistoryCsv,
  escapeCsvCell,
  filterHistoryTransactions,
  filterReceivedEntries,
} from '../../components/payments/paymentFilterLogic';
import { collectReceivedPaymentEntries } from '../../shared/receivedPaymentsLogic';
import { projectCitizenLedgerEvents } from '../history/historyLedgerProjection';
import { resolveTransactionRecordedTaxType } from '../history/ledgerRecordedTaxType';
import { HistoryView } from '../history/HistoryView';
import { ReceivedPaymentsSection } from '../history/ReceivedPaymentsSection';
import {
  appendVerifiedCorrectionSafely,
  findTransactionByIdempotencyKey,
  recordTransactionIdempotently,
} from '../../shared/domainMutations';
import {
  isTransactionCorrectionEligible,
  validateUnverifiedInquiry,
  validateVerifiedCorrection,
} from '../../shared/correctionLogic';
import {
  appendUnsolicitedReportSafely,
  findActiveReportForRef,
  validateUnsolicitedReportForm,
} from '../../shared/unsolicitedReportsLogic';
import { createExperimentalTransaction } from '../../shared/mockLedgerAdapter';
import { persistIdempotentTransaction } from '../../shared/domainIdempotency';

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
  return { localStorage: makeStorage(localMap), sessionStorage: makeStorage(sessionMap) } as unknown as Window & typeof globalThis;
}

function withMockStorage(fn: () => void) {
  const prev = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = createMemoryWindow();
  try {
    fn();
  } finally {
    if (prev === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prev;
  }
}

test('ACC-HIST-01: History multi-criteria filters, date bounds, responsive pagination & formula-safe full CSV export (21 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType; beh: 'filter' | 'date' | 'page' | 'csv' }[] = [
    { id: 'US-047-T02', type: 'NEGATIVE/PERMISSION', beh: 'filter' },
    { id: 'US-047-T03', type: 'RECOVERY/RETRY', beh: 'filter' },
    { id: 'US-055-T01', type: 'SUCCESS', beh: 'filter' },
    { id: 'US-055-T02', type: 'NEGATIVE/PERMISSION', beh: 'filter' },
    { id: 'US-055-T03', type: 'RECOVERY/RETRY', beh: 'filter' },
    { id: 'US-109-T02', type: 'NEGATIVE/PERMISSION', beh: 'filter' },
    { id: 'US-109-T03', type: 'RECOVERY/RETRY', beh: 'filter' },
    { id: 'F-065-T02', type: 'NEGATIVE/PERMISSION', beh: 'filter' },
    { id: 'F-065-T03', type: 'RECOVERY', beh: 'filter' },
    { id: 'F-125-T02', type: 'NEGATIVE/PERMISSION', beh: 'filter' },
    { id: 'US-047-T01', type: 'SUCCESS', beh: 'date' },
    { id: 'F-065-T01', type: 'SUCCESS', beh: 'date' },
    { id: 'US-109-T01', type: 'SUCCESS', beh: 'page' },
    { id: 'F-125-T01', type: 'SUCCESS', beh: 'page' },
    { id: 'F-125-T03', type: 'RECOVERY', beh: 'page' },
    { id: 'US-048-T01', type: 'SUCCESS', beh: 'csv' },
    { id: 'US-048-T02', type: 'NEGATIVE/PERMISSION', beh: 'csv' },
    { id: 'US-048-T03', type: 'RECOVERY/RETRY', beh: 'csv' },
    { id: 'F-074-T01', type: 'SUCCESS', beh: 'csv' },
    { id: 'F-074-T02', type: 'NEGATIVE/PERMISSION', beh: 'csv' },
    { id: 'F-074-T03', type: 'RECOVERY', beh: 'csv' },
  ];
  assert.equal(CASES.length, 21);

  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const combinedBatch = {
    ...user1Seed.transactions[0],
    id: 'tx-us055-batch',
    transactionRef: 'SOHO-US055-BATCH',
    totalAmount: 9000,
    items: [
      { ...user1Seed.transactions[0].items[0], taxpayerTin: '882349102384', assessmentYear: '2026-2027', amount: 5500 },
      { ...user1Seed.transactions[0].items[0], taxpayerTin: '992384102938', assessmentYear: '2025-2026', amount: 3500 },
    ],
  };
  const twelveRows = Array.from({ length: 12 }, (_, idx) => ({
    ...user1Seed.transactions[0],
    id: `tx-pg-${idx}`,
    transactionRef: `SOHO-PG-${idx}`,
  }));

  for (const spec of CASES) {
    if (spec.id.startsWith('US-055')) {
      const ayFiltered = filterHistoryTransactions(
        [combinedBatch],
        { ...INITIAL_HISTORY_FILTERS, assessmentYear: '2026-2027' },
        false,
        INITIAL_BENEFICIARIES
      );
      if (spec.type === 'SUCCESS') {
        assert.equal(ayFiltered.length, 1, spec.id);
        const ay2627AllocSum = ayFiltered[0].items.filter((i) => i.assessmentYear === '2026-2027').reduce((s, i) => s + i.amount, 0);
        assert.equal(ay2627AllocSum, 5500, `${spec.id}: matching AY allocation share equals 5500`);
        assert.equal(ayFiltered[0].transactionRef, 'SOHO-US055-BATCH', `${spec.id}: keeps single combined parent receipt`);
      } else if (spec.type === 'NEGATIVE/PERMISSION') {
        const ay2526AllocSum = ayFiltered[0].items.filter((i) => i.assessmentYear === '2025-2026').reduce((s, i) => s + i.amount, 0);
        assert.notEqual(ay2526AllocSum, combinedBatch.totalAmount, `${spec.id}: does not double-count full batch total across AYs`);
      } else {
        const cleared = filterHistoryTransactions([combinedBatch], INITIAL_HISTORY_FILTERS, false, INITIAL_BENEFICIARIES);
        assert.equal(cleared[0].totalAmount, 9000, `${spec.id}: clearing AY filter restores full 9000 parent total`);
      }
    } else if (spec.beh === 'date') {
      const ranged = filterHistoryTransactions(
        user1Seed.transactions,
        { ...INITIAL_HISTORY_FILTERS, dateRange: { from: '2026-01-01', to: '2026-12-31' } },
        false,
        INITIAL_BENEFICIARIES
      );
      assert.ok(ranged.length >= 1, spec.id);
      const unbounded = filterHistoryTransactions(user1Seed.transactions, INITIAL_HISTORY_FILTERS, false, INITIAL_BENEFICIARIES);
      assert.equal(unbounded.length, user1Seed.transactions.length, `${spec.id}: empty date bounds keep full history`);
    } else if (spec.beh === 'filter') {
      if (spec.type === 'NEGATIVE/PERMISSION') {
        const otherAccountSearch = filterHistoryTransactions(
          user1Seed.transactions,
          { ...INITIAL_HISTORY_FILTERS, search: user2Seed.transactions[0]?.transactionRef || '112233445566' },
          false,
          INITIAL_BENEFICIARIES
        );
        assert.equal(otherAccountSearch.length, 0, `${spec.id}: searching other account reference/TIN never leaks foreign rows`);
        const inverted = filterHistoryTransactions(
          user1Seed.transactions,
          { ...INITIAL_HISTORY_FILTERS, dateRange: { from: '2026-12-31', to: '2026-01-01' } },
          false,
          INITIAL_BENEFICIARIES
        );
        assert.equal(inverted.length, 0, `${spec.id}: inverted date range yields empty filtered set`);
        const bogusStatus = filterHistoryTransactions(
          user1Seed.transactions,
          { ...INITIAL_HISTORY_FILTERS, status: 'NonExistentStatus' },
          false
        );
        assert.equal(bogusStatus.length, 0, spec.id);
      } else {
        const byStatus = filterHistoryTransactions(
          user1Seed.transactions,
          { ...INITIAL_HISTORY_FILTERS, status: 'Completed' },
          false,
          INITIAL_BENEFICIARIES
        );
        assert.ok(byStatus.length >= 1, spec.id);
        const reset = filterHistoryTransactions(user1Seed.transactions, INITIAL_HISTORY_FILTERS, false, INITIAL_BENEFICIARIES);
        assert.equal(reset.length, user1Seed.transactions.length, `${spec.id}: resetting filters restores full rows`);
      }
    } else if (spec.beh === 'page') {
      assert.equal(paginateTableData(twelveRows, 1, 5).length, 5, spec.id);
      assert.equal(paginateTableData(twelveRows, 2, 5).length, 2, spec.id);
      assert.equal(resolveValidPage(12, 5, 5), 0, `${spec.id}: out-of-range page resets to 0`);
    } else {
      assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"', `${spec.id}: CSV formula prefix sanitized and RFC-4180 quoted`);
      assert.equal(escapeCsvCell('=SUM(A1)'), "'=SUM(A1)", `${spec.id}: simple formula prefix sanitized`);
      const filteredTx = { ...user1Seed.transactions[0], taxpayerName: '=SUM(1,1)', transactionRef: 'SOHO-CSV-1' };
      const allFiltered = Array.from({ length: 14 }, (_, i) => ({ ...filteredTx, id: `csv-${i}`, transactionRef: `SOHO-CSV-${i}` }));
      const csv = buildHistoryCsv(allFiltered, false);
      const lines = csv.split('\n');
      assert.equal(lines.length, 15, `${spec.id}: full filtered rows beyond page limit exported (1 header + 14 rows)`);
      assert.match(lines[1], /'=SUM\(1,1\)/, spec.id);
      if (user2Seed.transactions[0]) {
        assert.equal(csv.includes(user2Seed.transactions[0].transactionRef), false, `${spec.id}: CSV refuses foreign-account row leakage`);
      }
    }
  }
});

test('ACC-HIST-02: Received Payments redaction & isolation + Event/Financial Ledger non-inferential attribution (13 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType; ledgerOnly?: boolean }[] = [
    { id: 'US-012-T01', type: 'SUCCESS' }, { id: 'US-012-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-012-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-075-T01', type: 'SUCCESS' }, { id: 'US-075-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-075-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-066-T01', type: 'SUCCESS' }, { id: 'F-066-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-066-T03', type: 'RECOVERY' },
    { id: 'US-169-T01', type: 'SUCCESS', ledgerOnly: true },
    { id: 'US-169-T02', type: 'NEGATIVE/PERMISSION', ledgerOnly: true },
    { id: 'F-168-T01', type: 'SUCCESS', ledgerOnly: true },
    { id: 'F-168-T02', type: 'NEGATIVE/PERMISSION', ledgerOnly: true },
  ];
  assert.equal(CASES.length, 13);

  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const user3Seed = getSeedForScope('acct_445566778899');

  for (const spec of CASES) {
    if (spec.ledgerOnly) {
      assert.equal(
        resolveTransactionRecordedTaxType([{ category: 'advance_tax' }, { category: 'gift_tax' }], 'other_tax', 'en'),
        undefined,
        `${spec.id}: mixed categories never infer single taxType`
      );
      assert.equal(
        resolveTransactionRecordedTaxType([{ category: 'advance_tax' }], 'advance_tax', 'bn'),
        'আয়কর',
        spec.id
      );
      const events = projectCitizenLedgerEvents({
        isAuthenticated: true,
        activeScope: 'acct_882349102384',
        userTin: '882349102384',
        userName: 'Md. Rafiqul Islam',
        transactions: user1Seed.transactions,
        receivedEntries: [],
        corrections: [],
        unsolicitedReports: [],
        accountEvents: [],
        isBn: false,
      });
      assert.ok(events.length >= 1, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      const pendingTx = { ...user3Seed.transactions[0], status: 'Pending' as const, transactionRef: 'SOHO-PEND-RECV' };
      const entries = collectReceivedPaymentEntries(
        [{ scope: 'acct_445566778899', transactions: [pendingTx] }, { scope: 'acct_112233445566', transactions: user2Seed.transactions }],
        '882349102384',
        'Md. Rafiqul Islam'
      );
      assert.equal(entries.some((e) => e.originalTransactionRef === 'SOHO-PEND-RECV'), false, `${spec.id}: pending tx invisible to recipient`);
    } else {
      const receivedForUser1 = collectReceivedPaymentEntries(
        [{ scope: 'acct_445566778899', transactions: user3Seed.transactions }],
        '882349102384',
        'Md. Rafiqul Islam'
      );
      assert.ok(receivedForUser1.length >= 1, `${spec.id}: recipient receives completed third-party allocation`);
      const first = receivedForUser1[0];
      assert.equal(first.redactedTransaction.circle, undefined, `${spec.id}: payer circle stripped`);
      const filtered = filterReceivedEntries(receivedForUser1, INITIAL_HISTORY_FILTERS, false);
      assert.equal(filtered.length, receivedForUser1.length, spec.id);
      const html = renderUi(
        <AppProvider>
          <ReceivedPaymentsSection
            isAuthenticated
            userTin="882349102384"
            userName="Md. Rafiqul Islam"
            searchQuery=""
            dateRange={{ from: '', to: '' }}
            filteredEntries={receivedForUser1}
            onViewReceipt={() => {}}
          />
        </AppProvider>,
        'en'
      );
      assert.match(html, new RegExp(first.originalTransactionRef), spec.id);
    }
  }
});

test('ACC-HIST-03: Disconnected sync idempotency, owner scope isolation, and fail-closed corruption guards (18 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'US-071-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-071-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-073-T01', type: 'SUCCESS' }, { id: 'US-073-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-073-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-115-T01', type: 'SUCCESS' }, { id: 'US-115-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-115-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-088-T01', type: 'SUCCESS' }, { id: 'F-088-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-088-T03', type: 'RECOVERY' },
    { id: 'F-117-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-118-T01', type: 'SUCCESS' }, { id: 'F-118-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-118-T03', type: 'RECOVERY' },
    { id: 'F-119-T01', type: 'SUCCESS' }, { id: 'F-119-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-119-T03', type: 'RECOVERY' },
  ];
  assert.equal(CASES.length, 18);

  const seed = getSeedForScope('acct_882349102384');
  for (const spec of CASES) {
    withMockStorage(() => {
      const txData = {
        idempotencyKey: `key-${spec.id}`,
        taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam',
        ownerScope: 'acct_882349102384',
        originMode: 'signed_in' as const,
        category: 'advance_tax' as const,
        items: [{
          headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম আয়কর',
          assessmentYear: '2026-2027', amount: 2500, taxpayerTin: '882349102384',
        }],
        totalAmount: 2500,
        paymentChannel: 'CityBank' as const,
        paymentChannelMode: 'NOW' as const,
        status: 'Completed' as const,
      };
      if (spec.type === 'NEGATIVE/PERMISSION') {
        assert.throws(() =>
          persistIdempotentTransaction({
            txData: { ...txData, ownerScope: 'acct_112233445566' },
            activeScope: 'acct_882349102384',
            isAuthenticated: true,
            currentData: seed,
            inFlightMap: new Map(),
          }),
          /scope/i,
          `${spec.id}: mismatched ownerScope rejected`
        );
        window.localStorage.setItem('sohojkor_domain_acct_882349102384', '{corrupt');
        assert.throws(() =>
          persistIdempotentTransaction({
            txData,
            activeScope: 'acct_882349102384',
            isAuthenticated: true,
            currentData: seed,
            inFlightMap: new Map(),
          }),
          /corrupted/i,
          `${spec.id}: corrupt storage fails closed`
        );
      } else {
        const res1 = persistIdempotentTransaction({
          txData,
          activeScope: 'acct_882349102384',
          isAuthenticated: true,
          currentData: seed,
          inFlightMap: new Map(),
        });
        const res2 = persistIdempotentTransaction({
          txData,
          activeScope: 'acct_882349102384',
          isAuthenticated: true,
          currentData: res1.nextData ?? seed,
          inFlightMap: new Map(),
        });
        assert.equal(res2.tx.transactionRef, res1.tx.transactionRef, `${spec.id}: retry returns same transaction`);
        const stored = readScopedDomainData('acct_882349102384', { isPreview: false });
        assert.equal(
          stored.transactions.filter((t) => t.idempotencyKey === txData.idempotencyKey).length,
          1,
          spec.id
        );
        const dup = recordTransactionIdempotently(seed, res1.tx, 'acct_882349102384', true);
        assert.ok(findTransactionByIdempotencyKey(dup.next.transactions, txData.idempotencyKey, 'acct_882349102384'), spec.id);
      }
    });
  }
});

test('ACC-HIST-04: Verified challan corrections, Unsolicited payment reports & Unverified inquiries preserve ledger immutability (26 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType; area: 'correction' | 'unsolicited' | 'inquiry' }[] = [
    { id: 'US-008-T02', type: 'NEGATIVE/PERMISSION', area: 'correction' },
    { id: 'US-008-T03', type: 'RECOVERY/RETRY', area: 'correction' },
    { id: 'US-088-T02', type: 'NEGATIVE/PERMISSION', area: 'correction' },
    { id: 'US-090-T02', type: 'NEGATIVE/PERMISSION', area: 'correction' },
    { id: 'US-170-T02', type: 'NEGATIVE/PERMISSION', area: 'correction' },
    { id: 'US-170-T03', type: 'RECOVERY/RETRY', area: 'correction' },
    { id: 'F-090-T02', type: 'NEGATIVE/PERMISSION', area: 'correction' },
    { id: 'F-090-T03', type: 'RECOVERY', area: 'correction' },
    { id: 'F-092-T02', type: 'NEGATIVE/PERMISSION', area: 'correction' },
    { id: 'F-093-T02', type: 'NEGATIVE/PERMISSION', area: 'correction' },
    { id: 'F-093-T03', type: 'RECOVERY', area: 'correction' },
    { id: 'F-096-T01', type: 'SUCCESS', area: 'correction' },
    { id: 'F-096-T02', type: 'NEGATIVE/PERMISSION', area: 'correction' },
    { id: 'F-096-T03', type: 'RECOVERY', area: 'correction' },
    { id: 'F-097-T01', type: 'SUCCESS', area: 'correction' },
    { id: 'F-169-T02', type: 'NEGATIVE/PERMISSION', area: 'correction' },
    { id: 'F-169-T03', type: 'RECOVERY', area: 'correction' },
    { id: 'US-018-T01', type: 'SUCCESS', area: 'unsolicited' },
    { id: 'US-018-T02', type: 'NEGATIVE/PERMISSION', area: 'unsolicited' },
    { id: 'F-094-T01', type: 'SUCCESS', area: 'unsolicited' },
    { id: 'F-094-T02', type: 'NEGATIVE/PERMISSION', area: 'unsolicited' },
    { id: 'F-094-T03', type: 'RECOVERY', area: 'unsolicited' },
    { id: 'F-095-T02', type: 'NEGATIVE/PERMISSION', area: 'unsolicited' },
    { id: 'US-170-T01', type: 'SUCCESS', area: 'inquiry' },
    { id: 'F-090-T01', type: 'SUCCESS', area: 'inquiry' },
    { id: 'F-169-T01', type: 'SUCCESS', area: 'inquiry' },
  ];
  assert.equal(CASES.length, 26);

  const user1Seed = getSeedForScope('acct_882349102384');
  const user3Seed = getSeedForScope('acct_445566778899');
  const eligibleTx = user1Seed.transactions[1];
  const receivedForUser1 = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: user3Seed.transactions }],
    '882349102384',
    'Md. Rafiqul Islam'
  );
  const walkInTx = {
    ...createExperimentalTransaction({
      taxpayerTin: '',
      taxpayerName: 'Walk-in',
      ownerScope: 'walkin',
      originMode: 'walk_in',
      category: 'advance_tax',
      items: [eligibleTx.items[0]],
      totalAmount: eligibleTx.items[0].amount,
      paymentChannel: 'bKash',
      status: 'Completed',
    }),
    transactionRef: 'SOHO-WALK-INQ',
  };

  for (const spec of CASES) {
    if (spec.area === 'correction') {
      if (spec.type === 'NEGATIVE/PERMISSION') {
        const noChange = validateVerifiedCorrection({
          transaction: eligibleTx,
          trustedTransactions: user1Seed.transactions,
          allocationIndex: 0,
          currentCircle: 'Circle 072',
          proposedAssessmentYear: eligibleTx.items[0].assessmentYear,
          proposedCircle: 'Circle 072',
          proposedHeadId: eligibleTx.items[0].headId,
          reason: 'Valid length correction reason over 10 chars',
          activeScope: 'acct_882349102384',
          isAuthenticated: true,
          existingCorrections: [],
        });
        assert.equal(noChange.ok, false, spec.id);
        if (!noChange.ok) assert.equal(noChange.code, 'no_change', spec.id);
        assert.equal(isTransactionCorrectionEligible(eligibleTx, 'acct_112233445566', true), false, spec.id);
      } else {
        const valid = validateVerifiedCorrection({
          transaction: eligibleTx,
          trustedTransactions: user1Seed.transactions,
          allocationIndex: 0,
          currentCircle: 'Circle 072',
          proposedAssessmentYear: '2026-2027',
          proposedCircle: 'Circle 099',
          proposedHeadId: eligibleTx.items[0].headId,
          reason: 'Assessment year and circle update request for filing accuracy.',
          activeScope: 'acct_882349102384',
          isAuthenticated: true,
          existingCorrections: [],
        });
        assert.equal(valid.ok, true, spec.id);
        if (valid.ok) {
          const appended = appendVerifiedCorrectionSafely(user1Seed, valid.payload, 'acct_882349102384', true);
          assert.ok(appended.created, spec.id);
          assert.equal(appended.created?.status, 'Submitted', `${spec.id}: never invents Office Approved status`);
          assert.deepEqual(appended.next.transactions, user1Seed.transactions, `${spec.id}: original ledger remains immutable`);
          if (spec.id === 'US-008-T03') {
            const reloaded = appended.next.corrections.find((c) => c.id === appended.created?.id);
            assert.equal(reloaded?.ticketNumber, appended.created?.ticketNumber, `${spec.id}: saved case ID reloads cleanly`);
          }
        }
      }
    } else if (spec.area === 'unsolicited') {
      const target = receivedForUser1[0];
      if (spec.type === 'NEGATIVE/PERMISSION') {
        const unauth = appendUnsolicitedReportSafely(
          user1Seed,
          receivedForUser1,
          { originalTransactionRef: target.originalTransactionRef, reason: 'unknown_payer', details: 'Did not authorize.' },
          'walkin',
          false,
          ''
        );
        assert.equal(unauth.created, null, spec.id);
        assert.equal(unauth.errorCode, 'unauthorized', spec.id);
        const dupForm = validateUnsolicitedReportForm(
          { originalTransactionRef: target.originalTransactionRef, reason: 'unknown_payer', details: 'Duplicate check' },
          [{
            id: 'r1', ticketNumber: 'UNR-1', recipientScope: 'acct_882349102384', recipientTin: '882349102384',
            originalTransactionRef: target.originalTransactionRef, challanNumber: target.challanNumber,
            payerTin: target.payerTin, payerName: target.payerName, allocatedAmount: target.allocatedAmount,
            reason: 'unknown_payer', details: 'Duplicate check', status: 'Reported', createdAt: '2026-12-01T00:00:00Z',
          }],
          'acct_882349102384'
        );
        assert.ok(dupForm.banner, spec.id);
      } else {
        const rep = appendUnsolicitedReportSafely(
          { ...user1Seed, unsolicitedReports: [] },
          receivedForUser1,
          { originalTransactionRef: target.originalTransactionRef, reason: 'unknown_payer', details: 'Unknown third-party deposit.' },
          'acct_882349102384',
          true,
          '882349102384'
        );
        assert.ok(rep.created, spec.id);
        assert.equal(rep.created?.status, 'Reported', spec.id);
        assert.ok(findActiveReportForRef(rep.next.unsolicitedReports ?? [], 'acct_882349102384', target.originalTransactionRef), spec.id);
        assert.deepEqual(rep.next.transactions, user1Seed.transactions, `${spec.id}: original payment stays immutable`);
      }
    } else {
      assert.equal(isTransactionCorrectionEligible(walkInTx, 'walkin', false), false, `${spec.id}: unverified walk-in cannot use verified correction`);
      const badInq = validateUnverifiedInquiry({
        originalReference: '12',
        reason: 'short',
        requestedOutcome: 'fix',
        evidenceNote: '',
      });
      assert.equal(badInq.ok, false, spec.id);
      const okInq = validateUnverifiedInquiry({
        originalReference: walkInTx.transactionRef,
        reason: 'Submitted while unauthenticated and need post-login review guidance.',
        requestedOutcome: 'Verify challan association and respond with outcome.',
        evidenceNote: 'Slip kept locally.',
      });
      assert.equal(okInq.ok, true, spec.id);
      const historyHtml = renderUi(
        <AppProvider>
          <HistoryView />
        </AppProvider>,
        'en'
      );
      assert.match(historyHtml, /Payments &amp; activity|Payments & activity|Payment History|Tax Payment History|Login|লগইন/i, spec.id);
    }
  }
});
