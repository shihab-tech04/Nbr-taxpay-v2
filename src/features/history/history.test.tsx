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
import { AppProvider } from '../../shared/AppContext';
import { extractEligibleTxPayees } from '../../shared/beneficiaryUtils';
import { INITIAL_BENEFICIARIES, INITIAL_BENEFICIARY_LISTS, INITIAL_TRANSACTIONS } from '../../shared/mockData';
import { collectReceivedPaymentEntries, getReceivedPaymentsForTin } from '../../shared/receivedPaymentsLogic';
import { getSeedForScope } from '../../shared/scopedDomainSeeds';
import { readScopedDomainData } from '../../shared/scopedDomainStorage';
import { ReceiptModal } from '../../components/ReceiptModal';
import { SaveBeneficiaryFromTxModal } from '../../components/beneficiaries/SaveBeneficiaryFromTxModal';
import { HistoryView } from './HistoryView';
import { matchesHistorySearch } from './historyLogic';
import { ReceivedPaymentsSection } from './ReceivedPaymentsSection';

function renderHistory(node: React.ReactElement): string {
  void i18n.changeLanguage('en');
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>{node}</AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

test('F-024 extractEligibleTxPayees excludes payer, marks duplicates, and detects Gift/Batch recipients', () => {
  const payerSeed = getSeedForScope('acct_445566778899');
  const combinedTx = payerSeed.transactions[0];
  const savedPlusNew = extractEligibleTxPayees(combinedTx, '445566778899', INITIAL_BENEFICIARIES);
  assert.equal(savedPlusNew.length, 3);
  assert.equal(savedPlusNew.find((c) => c.tin === '882349102384')?.alreadySaved, false);

  const dupMarked = extractEligibleTxPayees(INITIAL_TRANSACTIONS[1], '882349102384', INITIAL_BENEFICIARIES);
  assert.equal(dupMarked.length, 1);
  assert.equal(dupMarked[0].tin, '992384102938');
  assert.equal(dupMarked[0].alreadySaved, true);
});

test('F-066 collectReceivedPaymentEntries enforces Completed-only recipient redaction, metadata allowlist, and cross-payer isolation', () => {
  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const user3Seed = getSeedForScope('acct_445566778899');

  const combinedWithMetadata = {
    ...user3Seed.transactions[0],
    circle: 'Circle-999',
    walkInSessionId: 'wk-secret-session',
    claimedByTin: '445566778899',
    claimedAt: '2026-07-18T11:00:00Z',
    travelDetails: { destination: 'SecretRoute' },
  };
  const unsafeWholeBatchTx = {
    ...user3Seed.transactions[0],
    id: 'tx-unsafe-fallback',
    transactionRef: 'SOHO-UNSAFE-FB',
    beneficiaryTin: '882349102384',
    items: [
      { ...user3Seed.transactions[0].items[0], taxpayerTin: '445566778899', amount: 6000 },
      { ...user3Seed.transactions[0].items[1], taxpayerTin: '112233445566', amount: 4000 },
    ],
    totalAmount: 10000,
  };
  const unreconciledTx = {
    ...user3Seed.transactions[0],
    id: 'tx-unrec-recv',
    transactionRef: 'SOHO-UNREC-RECV',
    items: [{ ...user3Seed.transactions[0].items[0], taxpayerTin: '882349102384', amount: 2500 }],
    totalAmount: 9999,
  };

  const entries = collectReceivedPaymentEntries(
    [
      { scope: 'acct_882349102384', transactions: user1Seed.transactions },
      { scope: 'acct_112233445566', transactions: user2Seed.transactions },
      { scope: 'acct_445566778899', transactions: [combinedWithMetadata, user3Seed.transactions[1], unsafeWholeBatchTx, unreconciledTx] },
    ],
    '882349102384',
    'Md. Rafiqul Islam'
  );

  assert.equal(entries.length, 1);
  assert.equal(entries[0].originalTransactionRef, 'SOHO-2026-66201');
  assert.equal(entries[0].allocatedAmount, 8500);
  assert.equal(entries[0].redactedTransaction.totalAmount, 8500);
  assert.equal(entries[0].redactedTransaction.items.length, 1);
  assert.equal(entries[0].redactedTransaction.items[0].taxpayerTin, '882349102384');
  assert.equal(entries[0].redactedTransaction.walkInSessionId, undefined);
  assert.equal(entries[0].redactedTransaction.claimedByTin, undefined);
  assert.equal(entries[0].redactedTransaction.travelDetails, undefined);
  assert.equal(entries[0].redactedTransaction.circle, undefined);
  assert.doesNotMatch(JSON.stringify(entries), /Tasnim|Farhana|SOHO-2026-66202|SOHO-UNSAFE-FB|SOHO-UNREC-RECV|wk-secret-session|SecretRoute|Circle-999/);

  // Fail closed when PUBLIC_PREVIEW is true: mock cross-account fixtures remain isolated
  assert.deepEqual(getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam', true), []);
  assert.equal(readScopedDomainData('acct_445566778899', { isPreview: true }).transactions.length, 0);
});

test('HistoryView, ReceivedPaymentsSection, ReceiptModal recipient mode, and SaveBeneficiaryFromTxModal render cleanly', () => {
  const historyHtml = renderHistory(
    <AppProvider>
      <MemoryRouter initialEntries={['/history']}>
        <HistoryView />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(historyHtml, /history-tab-mine/);
  assert.match(historyHtml, /history-tab-received/);

  const unauthReceived = renderHistory(
    <ReceivedPaymentsSection
      isAuthenticated={false}
      userTin=""
      userName=""
      searchQuery=""
      dateRange={{ from: '', to: '' }}
      onViewReceipt={() => {}}
      onViewCertificate={() => {}}
    />
  );
  assert.match(unauthReceived, /Sign In to View Received Payments/);

  const user3Seed = getSeedForScope('acct_445566778899');
  const receivedEntries = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: user3Seed.transactions }],
    '882349102384',
    'Md. Rafiqul Islam'
  );
  const redactedReceiptHtml = renderHistory(
    <ReceiptModal
      open
      disablePortal
      recipientViewMode
      isAuthenticated
      onClose={() => {}}
      transaction={receivedEntries[0].redactedTransaction}
    />
  );
  assert.match(redactedReceiptHtml, /receipt-recipient-scope-banner/);
  assert.match(redactedReceiptHtml, /8,500/);
  assert.doesNotMatch(redactedReceiptHtml, /Save Payee|Apply for Correction|Tasnim|Farhana/);

  const entriesWithPending = collectReceivedPaymentEntries(
    [
      {
        scope: 'acct_445566778899',
        transactions: [
          ...user3Seed.transactions,
          { ...user3Seed.transactions[0], id: 'tx-pending-rec', transactionRef: 'SOHO-PEND-1', status: 'Pending' },
        ],
      },
    ],
    '882349102384',
    'Md. Rafiqul Islam'
  );
  assert.equal(entriesWithPending.length, 1);
  assert.doesNotMatch(JSON.stringify(entriesWithPending), /SOHO-PEND-1/);

  const dupSaveModalHtml = renderHistory(
    <SaveBeneficiaryFromTxModal
      open
      disablePortal
      onClose={() => {}}
      transaction={INITIAL_TRANSACTIONS[1]}
      payerTin="882349102384"
      beneficiaries={INITIAL_BENEFICIARIES}
      lists={INITIAL_BENEFICIARY_LISTS}
      onSaveBeneficiary={() => {}}
    />
  );
  assert.match(dupSaveModalHtml, /already saved in your Beneficiaries list/);
  assert.match(dupSaveModalHtml, /-- Select Relationship --/);

  const unsavedSaveModalHtml = renderHistory(
    <SaveBeneficiaryFromTxModal
      open
      disablePortal
      onClose={() => {}}
      transaction={{ ...user3Seed.transactions[0], taxpayerTin: '445566778899' }}
      payerTin="445566778899"
      beneficiaries={[]}
      lists={INITIAL_BENEFICIARY_LISTS}
      onSaveBeneficiary={() => {}}
    />
  );
  assert.match(unsavedSaveModalHtml, /Name \(Optional\)/);
  assert.match(unsavedSaveModalHtml, /-- Select Relationship --/);
  assert.doesNotMatch(unsavedSaveModalHtml, /already saved in your Beneficiaries list/);
});

test('F-164: Travel Tax Received Payments exposes only explicit permitted allocations without co-passenger leakage, and history search matches travel manifest fields', () => {
  const travelBatchTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-travel-recv-1',
    transactionRef: 'SOHO-TRV-RECV-1',
    taxpayerTin: '445566778899',
    taxpayerName: 'Karim Chowdhury',
    ownerScope: 'acct_445566778899',
    category: 'travel_tax' as const,
    beneficiaryTin: undefined,
    items: [
      {
        headId: 'h5', headCode: '1144102', headNameEn: 'Travel Tax - Land (Md. Rafiqul Islam · ••••3456)',
        headNameBn: 'ভ্রমণ কর', assessmentYear: '2026–27', amount: 1000,
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', category: 'travel_tax' as const,
      },
      {
        headId: 'h5', headCode: '1144102', headNameEn: 'Travel Tax - Land (Elena Vance · ••••1122)',
        headNameBn: 'ভ্রমণ কর', assessmentYear: '2026–27', amount: 1000,
        taxpayerTin: '112233445566', taxpayerName: 'Tasnim Chowdhury', category: 'travel_tax' as const,
      },
    ],
    totalAmount: 2000,
    travelDetails: {
      travelMode: 'Land' as const,
      departurePort: 'Benapole',
      destination: 'Kolkata',
      travelDate: '2026-12-15',
      passengers: [
        { id: 'tp1', passengerName: 'Md. Rafiqul Islam', passportType: 'BD' as const, passportMasked: '••••3456', dob: '1988-05-14', ageOnTravelDate: 38, amount: 1000, confirmed: true },
        { id: 'tp2', passengerName: 'Elena Vance', passportType: 'Foreign' as const, passportMasked: '••••1122', dob: '1992-03-10', nationality: 'United States', ageOnTravelDate: 34, amount: 1000, confirmed: true },
      ],
    },
  };

  // Passport/travelDetails alone without explicit TIN allocation does NOT expose another person's travel payment
  const unpermittedTravelTx = {
    ...travelBatchTx,
    id: 'tx-travel-no-perm',
    transactionRef: 'SOHO-TRV-NOPERM',
    items: [
      { ...travelBatchTx.items[1], taxpayerTin: '999988887777', taxpayerName: 'Other User', amount: 1000 },
    ],
    totalAmount: 1000,
    travelDetails: {
      ...travelBatchTx.travelDetails,
      passengers: [travelBatchTx.travelDetails.passengers[0]],
    },
  };

  const entries = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: [travelBatchTx, unpermittedTravelTx] }],
    '882349102384',
    'Md. Rafiqul Islam'
  );
  assert.equal(entries.length, 1);
  assert.equal(entries[0].originalTransactionRef, 'SOHO-TRV-RECV-1');
  assert.equal(entries[0].allocatedAmount, 1000);
  assert.equal(entries[0].redactedTransaction.travelDetails?.passengers?.length, 1);
  assert.equal(entries[0].redactedTransaction.travelDetails?.passengers?.[0]?.passengerName, 'Md. Rafiqul Islam');
  assert.doesNotMatch(JSON.stringify(entries), /Elena Vance|••••1122|Tasnim|SOHO-TRV-NOPERM/);

  assert.equal(matchesHistorySearch(travelBatchTx, 'Benapole', false), true);
  assert.equal(matchesHistorySearch(travelBatchTx, '••••1122', false), true);
  assert.equal(matchesHistorySearch(travelBatchTx, 'NonexistentPort', false), false);
});
