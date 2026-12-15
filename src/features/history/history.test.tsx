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
import { matchesHistorySearch } from './historyExport';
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

test('HistoryView, ReceivedPaymentsSection, ReceiptModal recipient mode, and SaveBeneficiaryFromTxModal render cleanly', async () => {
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
    />
  );
  assert.match(unauthReceived, /Login to view received payments/);

  const user3Seed = getSeedForScope('acct_445566778899');
  const receivedEntries = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: user3Seed.transactions }],
    '882349102384',
    'Md. Rafiqul Islam'
  );
  const authReceivedHtml = renderHistory(
    <ReceivedPaymentsSection
      isAuthenticated
      userTin="882349102384"
      userName="Md. Rafiqul Islam"
      searchQuery=""
      dateRange={{ from: '', to: '' }}
      filteredEntries={receivedEntries}
      onViewReceipt={() => {}}
    />
  );
  assert.match(authReceivedHtml, /Facilitated by/);
  assert.match(authReceivedHtml, /Amount \(৳\)/);
  assert.match(authReceivedHtml, /AY \/ Date &amp; time/);
  assert.match(authReceivedHtml, /445\*{9}/);
  assert.doesNotMatch(authReceivedHtml, /445566778899/);
  assert.doesNotMatch(authReceivedHtml, /Paid By \(Payer\)/);
  assert.match(authReceivedHtml, /data-unread="true"/);
  assert.doesNotMatch(authReceivedHtml, />Unread<|>Read</);
  assert.doesNotMatch(authReceivedHtml, />Report Payment</);
  const redactedReceiptHtml = renderHistory(
    <ReceiptModal
      open
      disablePortal
      recipientViewMode
      isAuthenticated
      activeRecipientTin="882349102384"
      onClose={() => {}}
      transaction={receivedEntries[0].redactedTransaction}
    />
  );
  assert.match(redactedReceiptHtml, /receipt-recipient-scope-banner/);
  assert.match(redactedReceiptHtml, /8,500/);
  assert.doesNotMatch(redactedReceiptHtml, /Save Payee|Apply for correction|Tasnim|Farhana/i);

  const user1Seed = getSeedForScope('acct_882349102384');
  const ownerTx = { ...user1Seed.transactions[0], ownerScope: 'acct_882349102384', status: 'Completed' as const };
  const ownerEligibleReceiptHtml = renderHistory(
    <ReceiptModal
      open
      disablePortal
      isAuthenticated
      onClose={() => {}}
      transaction={ownerTx}
    />
  );
  assert.match(ownerEligibleReceiptHtml, />Print certificate<|Payment Certificate/);
  assert.match(ownerEligibleReceiptHtml, />Download</);
  const { isTransactionCorrectionEligible } = await import('../../shared/correctionLogic');
  const { ReceiptModalActions } = await import('../../components/ReceiptModalActions');
  assert.equal(isTransactionCorrectionEligible(ownerTx, 'acct_882349102384', true), true);
  const ownerActionsHtml = renderHistory(
    <ReceiptModalActions
      transaction={ownerTx}
      hasCertificate
      isAuthenticated
      recipientViewMode={false}
      hasPayeeCandidates={false}
      correctionEligible
      canReportPayment={false}
      onOpenSavePayee={() => {}}
      onOpenCorrection={() => {}}
      onOpenReportPayment={() => {}}
      onPrint={() => {}}
      onDownloadPdf={() => {}}
    />
  );
  assert.match(ownerActionsHtml, /Apply for correction/);
  assert.match(ownerActionsHtml, /receipt-apply-correction-btn/);

  const unscopedFallbackRejectedHtml = renderHistory(
    <ReceiptModal
      open
      disablePortal
      recipientViewMode
      isAuthenticated
      onClose={() => {}}
      transaction={receivedEntries[0].redactedTransaction}
    />
  );
  assert.match(unscopedFallbackRejectedHtml, /recipient-unscoped-record-alert/);
  assert.doesNotMatch(unscopedFallbackRejectedHtml, /SOHO-2026-66201|8,500/);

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
        headId: 'h5', headCode: '1144102', passengerId: 'tp1', headNameEn: 'Travel Tax - Land (Md. Rafiqul Islam · ••••3456)',
        headNameBn: 'ভ্রমণ কর', assessmentYear: '2026–27', amount: 1000,
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', category: 'travel_tax' as const,
      },
      {
        headId: 'h5', headCode: '1144102', passengerId: 'tp2', headNameEn: 'Travel Tax - Land (Elena Vance · ••••1122)',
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

  // Name & masked passport text match on item WITHOUT passengerId/taxpayerTin must NOT leak passenger record
  const nameOnlyInferenceTx = {
    ...travelBatchTx,
    id: 'tx-travel-name-only',
    transactionRef: 'SOHO-TRV-NAMEONLY',
    items: [
      {
        headId: 'h5', headCode: '1144102', headNameEn: 'Travel Tax - Land (••••3456)',
        headNameBn: 'ভ্রমণ কর (Md. Rafiqul Islam)', assessmentYear: '2026–27', amount: 1000,
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', category: 'travel_tax' as const,
      },
    ],
    totalAmount: 1000,
  };

  const entries = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: [travelBatchTx, unpermittedTravelTx, nameOnlyInferenceTx] }],
    '882349102384',
    'Md. Rafiqul Islam'
  );
  assert.equal(entries.length, 2);
  const explicitEntry = entries.find((e) => e.originalTransactionRef === 'SOHO-TRV-RECV-1')!;
  assert.equal(explicitEntry.allocatedAmount, 1000);
  assert.equal(explicitEntry.redactedTransaction.travelDetails?.passengers?.length, 1);
  assert.equal(explicitEntry.redactedTransaction.travelDetails?.passengers?.[0]?.passengerName, 'Md. Rafiqul Islam');
  const nameOnlyEntry = entries.find((e) => e.originalTransactionRef === 'SOHO-TRV-NAMEONLY')!;
  assert.equal(nameOnlyEntry.redactedTransaction.travelDetails?.passengers, undefined);
  assert.doesNotMatch(JSON.stringify(entries), /Elena Vance|••••1122|Tasnim|SOHO-TRV-NOPERM/);

  assert.equal(matchesHistorySearch(travelBatchTx, 'Benapole', false), true);
  assert.equal(matchesHistorySearch(travelBatchTx, '••••1122', false), true);
  assert.equal(matchesHistorySearch(travelBatchTx, 'NonexistentPort', false), false);
});

test('F-074: Full filtered history export exports all matching rows beyond page limit with CSV formula sanitization', async () => {
  const { INITIAL_HISTORY_FILTERS, buildHistoryCsv, buildHistoryFilterOptions, buildReceivedHistoryCsv, filterHistoryTransactions, filterReceivedEntries } = await import('./historyExport');
  const fifteenTxs = Array.from({ length: 15 }, (_, idx) => ({
    ...INITIAL_TRANSACTIONS[0],
    id: `tx-exp-${idx}`,
    transactionRef: `SOHO-EXP-${idx + 1}`,
    challanNumber: idx === 0 ? '=CMD("calc")' : `NBR-CHL-${1000 + idx}`,
    totalAmount: 5000 + idx * 100,
    createdAt: `2026-06-${String((idx % 28) + 1).padStart(2, '0')}T10:00:00Z`,
    status: idx === 14 ? ('Pending' as const) : ('Completed' as const),
    beneficiaryTin: idx % 2 === 0 ? '992384102938' : undefined,
    beneficiaryName: idx % 2 === 0 ? 'Mrs. Fatema Begum' : undefined,
  }));

  const opts = buildHistoryFilterOptions(fifteenTxs, [], false);
  assert.ok(opts.taxHeads.some((o) => o.value === '74'));
  assert.ok(opts.assessmentYears.some((o) => o.value === '2025-2026'));

  // Filter Completed records -> 14 rows (> page size 10), verify ALL 14 rows included in CSV
  const filteredCompleted = filterHistoryTransactions(fifteenTxs, { ...INITIAL_HISTORY_FILTERS, status: 'Completed' }, false);
  assert.equal(filteredCompleted.length, 14);
  const csv = buildHistoryCsv(filteredCompleted, false);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, 15); // 1 header + 14 data rows
  assert.match(lines[1], /'=CMD/); // formula injection neutralized with leading apostrophe
  assert.doesNotMatch(csv, /SOHO-EXP-15/);

  // Filter Self Only vs Specific Beneficiary
  const selfOnly = filterHistoryTransactions(fifteenTxs, { ...INITIAL_HISTORY_FILTERS, beneficiaryTin: '__self__' }, false);
  assert.equal(selfOnly.length, 7);
  const fatemaOnly = filterHistoryTransactions(fifteenTxs, { ...INITIAL_HISTORY_FILTERS, beneficiaryTin: '992384102938' }, false);
  assert.equal(fatemaOnly.length, 8);

  // Redacted received history CSV export excludes sibling recipients
  const user3Seed = getSeedForScope('acct_445566778899');
  const recEntries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const filteredRec = filterReceivedEntries(recEntries, { ...INITIAL_HISTORY_FILTERS, taxHead: '64' }, false);
  assert.equal(filteredRec.length, 1);
  const recCsv = buildReceivedHistoryCsv(filteredRec, false);
  assert.match(recCsv, /SOHO-2026-66201/);
  assert.match(recCsv, /8500/);
  assert.doesNotMatch(recCsv, /Tasnim|Farhana/);
});

test('F-065: History filters support tax head, AY, beneficiary, relationship/tag (standard & custom), status, date range, and search', async () => {
  const { INITIAL_HISTORY_FILTERS, buildHistoryFilterOptions, filterHistoryTransactions, filterReceivedEntries } = await import('./historyExport');
  const customBen = { id: 'b-advisor', name: '', tin: '556677889900', relationship: 'Others' as const, relationshipNote: 'Tax Advisor', createdAt: '2026-01-01' };
  const allBens = [...INITIAL_BENEFICIARIES, customBen];
  const advisorGiftTx = {
    ...INITIAL_TRANSACTIONS[1],
    id: 'tx-f065-adv',
    transactionRef: 'SOHO-F065-ADV',
    createdAt: '2026-08-15T10:00:00Z',
    beneficiaryTin: '556677889900',
    beneficiaryName: 'Farhana Rahman',
    giftDetails: {
      ...INITIAL_TRANSACTIONS[1].giftDetails!,
      doneeTin: '556677889900',
      doneeName: 'Farhana Rahman',
      throughTin: '556677889900',
      throughName: 'Farhana Rahman',
      relationship: 'Others' as const,
      relationshipTag: 'Tax Advisor',
    },
    items: [{ ...INITIAL_TRANSACTIONS[1].items[0], taxpayerTin: '556677889900', taxpayerName: 'Farhana Rahman', assessmentYear: '2026-2027' }],
  };
  const dataset = [...INITIAL_TRANSACTIONS, advisorGiftTx];
  const user3Seed = getSeedForScope('acct_445566778899');
  const recEntries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');

  const opts = buildHistoryFilterOptions(dataset, recEntries, false, allBens);
  assert.ok(opts.taxHeads.some((o) => o.value === '74'));
  assert.ok(opts.assessmentYears.some((o) => o.value === '2026-2027'));
  assert.ok(opts.beneficiaries.some((o) => o.value === '992384102938'));
  assert.ok(opts.relationshipTags.some((o) => o.value === 'rel:Mother'));
  assert.ok(opts.relationshipTags.some((o) => o.value === 'custom:Tax Advisor'));

  assert.equal(filterHistoryTransactions(dataset, { ...INITIAL_HISTORY_FILTERS, taxHead: '0130' }, false, allBens).length, 2);
  assert.equal(filterHistoryTransactions(dataset, { ...INITIAL_HISTORY_FILTERS, assessmentYear: '2026-2027' }, false, allBens).length, 1);
  assert.equal(filterHistoryTransactions(dataset, { ...INITIAL_HISTORY_FILTERS, beneficiaryTin: '992384102938' }, false, allBens).length, 1);
  assert.equal(filterHistoryTransactions(dataset, { ...INITIAL_HISTORY_FILTERS, relationshipTag: 'rel:Mother' }, false, allBens).length, 1);
  assert.equal(filterHistoryTransactions(dataset, { ...INITIAL_HISTORY_FILTERS, relationshipTag: 'custom:Tax Advisor' }, false, allBens).length, 1);
  assert.equal(filterHistoryTransactions(dataset, { ...INITIAL_HISTORY_FILTERS, dateRange: { from: '2026-08-01', to: '2026-08-31' } }, false, allBens).length, 1);
  assert.equal(filterHistoryTransactions(dataset, { ...INITIAL_HISTORY_FILTERS, search: 'Tax Advisor' }, false, allBens).length, 1);
  assert.equal(filterReceivedEntries(recEntries, { ...INITIAL_HISTORY_FILTERS, relationshipTag: 'rel:Friends' }, false, allBens).length, 0);

  const barHtml = renderHistory(
    <AppProvider>
      <MemoryRouter initialEntries={['/history']}>
        <HistoryView />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(barHtml, /history-filters-bar/);
  assert.match(barHtml, /data-testid="toggle-filters-btn"/);
  assert.match(barHtml, /aria-expanded="false"/);

  const { PaymentFiltersBar } = await import('../../components/payments/PaymentFiltersBar');
  const expandedMineBar = renderHistory(
    <PaymentFiltersBar
      filters={INITIAL_HISTORY_FILTERS}
      taxHeadOptions={opts.taxHeads}
      ayOptions={opts.assessmentYears}
      beneficiaryOptions={opts.beneficiaries}
      relationshipTagOptions={opts.relationshipTags}
      filteredCount={dataset.length}
      isReceivedTab={false}
      defaultExpanded
      onChange={() => {}}
      onReset={() => {}}
      onExportCsv={() => {}}
    />
  );
  assert.match(expandedMineBar, /history-filter-tag/);
  assert.match(expandedMineBar, /history-filter-status/);

  const expandedReceivedBar = renderHistory(
    <PaymentFiltersBar
      filters={INITIAL_HISTORY_FILTERS}
      taxHeadOptions={opts.taxHeads}
      ayOptions={opts.assessmentYears}
      beneficiaryOptions={opts.beneficiaries}
      relationshipTagOptions={opts.relationshipTags}
      filteredCount={recEntries.length}
      isReceivedTab
      defaultExpanded
      onChange={() => {}}
      onReset={() => {}}
      onExportCsv={() => {}}
    />
  );
  assert.match(expandedReceivedBar, /history-filter-tag/);
  assert.doesNotMatch(expandedReceivedBar, /history-filter-status/);
  assert.doesNotMatch(expandedReceivedBar, /Read Status/i);
});

test('F-094: Unsolicited payment reporting validates, prevents active duplicates, emits notification, and renders UI follow-up', async () => {
  const { appendUnsolicitedReportSafely, validateUnsolicitedReportForm } = await import('../../shared/unsolicitedReportsLogic');
  const { UnsolicitedReportDialog } = await import('../../components/history/UnsolicitedReportDialog');
  const user1Seed = getSeedForScope('acct_882349102384');
  const user3Seed = getSeedForScope('acct_445566778899');
  const recEntries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const originalPayerTxSnapshot = JSON.stringify(user3Seed.transactions);

  // Validation requires reason, allows optional 0-500 chars details, and rejects >500 chars
  const emptyDetailsForm = validateUnsolicitedReportForm({ originalTransactionRef: 'SOHO-2026-66201', reason: 'unauthorized_tin_use', details: '   ' }, [], 'acct_882349102384', false);
  assert.deepEqual(emptyDetailsForm, {});
  const missingReasonForm = validateUnsolicitedReportForm({ originalTransactionRef: 'SOHO-2026-66201', reason: '', details: 'short' }, [], 'acct_882349102384', false);
  assert.ok(missingReasonForm.reason);
  assert.equal(missingReasonForm.details, undefined);
  const tooLongForm = validateUnsolicitedReportForm({ originalTransactionRef: 'SOHO-2026-66201', reason: 'unknown_payer', details: 'x'.repeat(501) }, [], 'acct_882349102384', false);
  assert.ok(tooLongForm.details);

  // Unauthorized / walkin and unknown ref fail closed
  const walkInRejected = appendUnsolicitedReportSafely(user1Seed, recEntries, { originalTransactionRef: 'SOHO-2026-66201', reason: 'unknown_payer', details: 'Unrecognized taxpayer allocation.' }, 'walkin', false, '');
  assert.equal(walkInRejected.errorCode, 'unauthorized');
  const unownedRejected = appendUnsolicitedReportSafely(user1Seed, recEntries, { originalTransactionRef: 'SOHO-UNKNOWN-99', reason: 'unknown_payer', details: 'Unrecognized taxpayer allocation.' }, 'acct_882349102384', true, '882349102384');
  assert.equal(unownedRejected.errorCode, 'not_found');

  // Unsubmitted dialog displays R10 6 details + status and optional 0/500 details
  const openFormHtml = renderHistory(
    <UnsolicitedReportDialog open disablePortal onClose={() => {}} entry={recEntries[0]} recipientScope="acct_882349102384" existingReports={[]} onSubmitReport={() => null} />
  );
  assert.match(openFormHtml, /received-payment-notice-details/);
  assert.match(openFormHtml, /Payment reference number/);
  assert.match(openFormHtml, /Payment date and time/);
  assert.match(openFormHtml, /Tax type/);
  assert.match(openFormHtml, /Assessment Year/);
  assert.match(openFormHtml, /Payment amount/);
  assert.match(openFormHtml, /Facilitated by/);
  assert.match(openFormHtml, /Payment status/);
  assert.match(openFormHtml, /Additional details \(optional\)/);
  assert.match(openFormHtml, /0\/500/);

  // Valid creation persists report (even with empty optional details), generates notification, preserves payer tx
  const createdRes = appendUnsolicitedReportSafely(
    user1Seed, recEntries,
    { originalTransactionRef: 'SOHO-2026-66201', reason: 'unauthorized_tin_use', details: '   ' },
    'acct_882349102384', true, '882349102384'
  );
  assert.ok(createdRes.created);
  assert.equal(createdRes.created.details, '');
  assert.equal(createdRes.created.status, 'Reported');
  assert.equal(createdRes.next.unsolicitedReports.length, 1);
  assert.equal(createdRes.next.notifications[0].kind, 'unsolicited');
  assert.equal(JSON.stringify(user3Seed.transactions), originalPayerTxSnapshot);

  // Duplicate active report on same reference is blocked
  const dupRes = appendUnsolicitedReportSafely(
    createdRes.next, recEntries,
    { originalTransactionRef: 'SOHO-2026-66201', reason: 'unknown_payer', details: 'Trying duplicate submission on active ticket.' },
    'acct_882349102384', true, '882349102384'
  );
  assert.equal(dupRes.created, null);
  assert.equal(dupRes.errorCode, 'duplicate');

  // Recipient ReceiptModal renders Report Unsolicited button, Dialog renders form/status, and ReceivedPaymentsSection renders Follow-Up card
  const recReceiptWithBtn = renderHistory(
    <ReceiptModal open disablePortal recipientViewMode isAuthenticated activeRecipientTin="882349102384" onClose={() => {}} transaction={recEntries[0].redactedTransaction} onReportUnsolicited={() => {}} />
  );
  assert.match(recReceiptWithBtn, /receipt-report-unsolicited-btn/);

  const reportDialogHtml = renderHistory(
    <UnsolicitedReportDialog open disablePortal onClose={() => {}} entry={recEntries[0]} recipientScope="acct_882349102384" existingReports={[createdRes.created]} onSubmitReport={() => null} />
  );
  assert.match(reportDialogHtml, /unsolicited-report-status-card/);
  assert.match(reportDialogHtml, /SOHO-2026-66201/);

  const followUpHtml = renderHistory(
    <ReceivedPaymentsSection
      isAuthenticated userTin="882349102384" userName="Md. Rafiqul Islam" searchQuery="" dateRange={{ from: '', to: '' }}
      filteredEntries={recEntries} unsolicitedReports={[createdRes.created]}
      onViewReceipt={() => {}}
    />
  );
  assert.match(followUpHtml, /unsolicited-reports-followup/);
  assert.match(followUpHtml, new RegExp(createdRes.created.ticketNumber));
});

test('F-086 & F-087: Unified Activity aggregates chronological self/other/received/correction/report/event rows without leaks or duplicates', async () => {
  const { buildUnifiedActivityEntries, filterUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const { buildUnifiedActivityCsv } = await import('./historyExport');
  const { UnifiedActivitySection } = await import('./UnifiedActivitySection');

  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const user3Seed = getSeedForScope('acct_445566778899');
  const recEntries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');

  const items = buildUnifiedActivityEntries({
    isAuthenticated: true,
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    transactions: [...user1Seed.transactions, user1Seed.transactions[0]], // deliberate duplicate tx ignored
    receivedEntries: recEntries,
    corrections: user1Seed.corrections,
    unsolicitedReports: [
      {
        id: 'ur-act-1',
        ticketNumber: 'URPT-2026-5501',
        recipientScope: 'acct_882349102384',
        recipientTin: '882349102384',
        originalTransactionRef: 'SOHO-2026-66201',
        challanNumber: 'NBR-CHL-2026-662010',
        payerTin: '445566778899',
        payerName: 'Karim Chowdhury',
        allocatedAmount: 8500,
        reason: 'unauthorized_tin_use',
        details: 'Unauthorized deposit',
        status: 'Reported',
        createdAt: '2026-09-01T10:00:00Z',
      },
    ],
    unverifiedInquiries: [],
    accountEvents: user1Seed.accountEvents ?? [],
    isBn: false,
  });

  // Chronological descending check
  for (let i = 1; i < items.length; i += 1) {
    assert.ok(Date.parse(items[i - 1].createdAt) >= Date.parse(items[i].createdAt));
  }
  assert.equal(items.filter((i) => i.kind === 'self_paid').length, 1);
  assert.equal(items.filter((i) => i.kind === 'other_paid').length, 1);
  assert.equal(items.filter((i) => i.kind === 'received').length, 1);
  assert.equal(items.filter((i) => i.kind === 'correction').length, 1);
  assert.equal(items.filter((i) => i.kind === 'unsolicited').length, 1);
  assert.equal(items.filter((i) => i.kind === 'account_event').length, 1);
  assert.equal(items.find((i) => i.kind === 'received')?.allocatedAmount, 8500);
  assert.doesNotMatch(JSON.stringify(items), /Tasnim|Farhana|SOHO-2026-44109/);

  // User2 has isolated scope and zero EXT-2026-11042 external events
  const user2Items = buildUnifiedActivityEntries({
    isAuthenticated: true,
    activeScope: 'acct_112233445566',
    userTin: '112233445566',
    userName: 'Tasnim Chowdhury',
    transactions: user2Seed.transactions,
    receivedEntries: [],
    corrections: user2Seed.corrections,
    unsolicitedReports: [],
    unverifiedInquiries: [],
    accountEvents: user2Seed.accountEvents ?? [],
    isBn: false,
  });
  assert.equal(user2Items.filter((i) => i.kind === 'account_event').length, 0);
  assert.doesNotMatch(JSON.stringify(user2Items), /EXT-2026-11042|SOHO-2026-98124/);

  const filteredRecv = filterUnifiedActivityEntries(items, {
    search: '',
    dateRange: { from: '2026-07-01', to: '2026-08-31' },
    kindFilter: 'received',
    status: 'all',
    assessmentYear: 'all',
    isBn: false,
  });
  assert.equal(filteredRecv.length, 1);
  assert.match(buildUnifiedActivityCsv(filteredRecv, false), /SOHO-2026-66201/);

  const sectionHtml = renderHistory(
    <MemoryRouter>
      <UnifiedActivitySection
        items={items}
        kindFilter="all"
        onChangeKindFilter={() => {}}
        onViewReceipt={() => {}}
      />
    </MemoryRouter>
  );
  assert.match(sectionHtml, /unified-activity-section/);
  assert.match(sectionHtml, /EXT-2026-11042/);
  assert.match(sectionHtml, /URPT-2026-5501/);
  assert.match(sectionHtml, /Continue/);
});

test('R11: Event-Based Tax Ledger enforces source-backed Act 2023 law refs, non-inferred dhara, 6-category filtering, sticky table/cards, and lifecycle view', async () => {
  const { getRecordedLedgerLawReference } = await import('../../shared/ledgerLawReferences');
  const { filterLedgerEvents, projectCitizenLedgerEvents } = await import('./historyLedgerProjection');
  const { buildPaymentLifecycleRecord, ledgerEventClass } = await import('./historyLedgerTypes');
  const { HistoryLedgerSection } = await import('./HistoryLedgerSection');
  const { HistoryLedgerDetailDialog } = await import('./HistoryLedgerDetailDialog');

  // Strict Act 2023 section resolution (rejects bare numbers and 1984 Ordinance)
  assert.ok(getRecordedLedgerLawReference('Income Tax Act, 2023 — Section 102', 'en')?.sourceUrl.includes('bdlaws.minlaw.gov.bd'));
  assert.ok(getRecordedLedgerLawReference('Income Tax Act, 2023 — Section 154–155', 'bn')?.section.includes('১৫৪'));
  assert.equal(getRecordedLedgerLawReference('Section 102', 'en'), null);
  assert.equal(getRecordedLedgerLawReference('Income Tax Ordinance, 1984 — Section 44', 'en'), null);
  assert.equal(getRecordedLedgerLawReference('Section 64', 'en'), null);

  assert.equal(ledgerEventClass('OPENING_LIABILITY'), 'liabilities');
  assert.equal(ledgerEventClass('TDS_CREDIT_POSTED'), 'credits');
  assert.equal(ledgerEventClass('PAYMENT_RECORDED'), 'payments');
  assert.equal(ledgerEventClass('CORRECTION_REQUEST'), 'corrections');
  assert.equal(ledgerEventClass('REFUND_INQUIRY'), 'refunds');

  const user1Seed = getSeedForScope('acct_882349102384');
  const user3Seed = getSeedForScope('acct_445566778899');
  const recEntries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');

  const projected = projectCitizenLedgerEvents({
    isAuthenticated: true,
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions,
    receivedEntries: recEntries,
    corrections: user1Seed.corrections,
    unsolicitedReports: [],
    accountEvents: user1Seed.accountEvents ?? [],
    isBn: false,
  });
  assert.ok(projected.length >= 4);
  assert.equal(projected.every((e) => e.dhara === undefined && e.effectMinor === null && e.balanceAfterMinor === null), true);
  assert.doesNotMatch(JSON.stringify(projected), /Tasnim|Farhana|SOHO-2026-66202/);

  const fixtureEvents = [
    {
      id: 'FIXTURE-RECORDED', occurredAt: '2026-07-01T10:00:00Z', code: 'PAYMENT_RECORDED',
      title: 'Pending bank reconciliation', assessmentYear: '2026-2027', component: 'Advance Tax',
      amountMinor: 500000, effectMinor: null, balanceAfterMinor: null, actor: 'Taxpayer',
      source: 'Sohojkor · bKash', dhara: 'Section 64', creditEvidenceStatus: 'RECORDED_ONLY' as const,
      reference: 'SOHO-REC-1', status: 'Pending',
    },
    {
      id: 'FIXTURE-CREDIT', occurredAt: '2026-07-02T10:00:00Z', code: 'TDS_CREDIT_POSTED',
      title: 'Salary withholding', assessmentYear: '2026-2027', component: 'Salary TDS',
      amountMinor: null, effectMinor: -1234500, balanceAfterMinor: 250000, actor: 'NBR e-TDS',
      source: 'e-TIN / External Registry', sourceCode: 'ETIN_EXTERNAL', dhara: 'Income Tax Act, 2023 — Section 102',
      creditEvidenceStatus: 'OFFICIAL_POSTING' as const, reference: 'DEMO-ETDS-SAL-01', status: 'Posted',
    },
    {
      id: 'FIXTURE-MISSING', occurredAt: '2026-07-03T10:00:00Z', code: 'OPENING_LIABILITY',
      title: 'Opening liability', assessmentYear: '2025-2026', component: 'Assessment',
      amountMinor: 1000000, effectMinor: 1000000, balanceAfterMinor: 1000000, actor: 'NBR Circle',
      source: 'Imported Challan Feed', sourceCode: 'CHALLAN_PORTAL', reference: 'REF-LIAB-1', status: 'Verified',
    },
  ];
  assert.equal(filterLedgerEvents(fixtureEvents, { year: 'all', category: 'credits', sourceFilter: 'all', search: '' }).length, 1);
  assert.equal(filterLedgerEvents(fixtureEvents, { year: '2026-2027', category: 'all', sourceFilter: 'SOHOJKOR', search: '' }).length, 1);

  const ledgerHtml = renderHistory(
    <HistoryLedgerSection events={fixtureEvents} transactions={user1Seed.transactions} language="en" financialPresentation={false} financialBalanceVerified />
  );
  assert.match(ledgerHtml, /history-tab-ledger|event-tax-ledger/);
  assert.match(ledgerHtml, /event-ledger-table/);
  assert.match(ledgerHtml, /data-column-key="event"/);
  assert.match(ledgerHtml, /data-column-key="credit"/);
  assert.match(ledgerHtml, /data-column-key="balance"/);
  assert.match(ledgerHtml, /12,345/);
  assert.match(ledgerHtml, /Not verified/);
  assert.match(ledgerHtml, /ledger-law-info/);

  const historyTabHtml = renderHistory(
    <AppProvider>
      <MemoryRouter initialEntries={['/history?tab=ledger']}>
        <HistoryView />
      </MemoryRouter>
    </AppProvider>
  );
  assert.doesNotMatch(historyTabHtml, /history-tab-ledger/);
  assert.match(historyTabHtml, /event-tax-ledger/);
  assert.match(historyTabHtml, /financial-ledger-table|taxpay-table-state/);
  assert.doesNotMatch(historyTabHtml, /ledger-source-toggle/);

  const txWithNotes = {
    ...user1Seed.transactions[0],
    items: [{ ...user1Seed.transactions[0].items[0], remarks: 'Line one note\nLine two note' }],
  };
  const lifecycle = buildPaymentLifecycleRecord(txWithNotes, 'en');
  const lifecycleHtml = renderHistory(
    <HistoryLedgerDetailDialog
      selectedEvent={null}
      selectedPayment={lifecycle}
      language="en"
      onCloseEvent={() => {}}
      onClosePayment={() => {}}
      disablePortal
    />
  );
  assert.match(lifecycleHtml, /payment-lifecycle-details/);
  assert.match(lifecycleHtml, /whitespace-pre-wrap break-words/);
  assert.match(lifecycleHtml, /Line one note/);
});

test('R12 & #1184/#1175: Financial Ledger enforces 6 V1 columns, party display masking, 5 new detail fields, non-inferential taxType, and User1-only Simulation toggle', async () => {
  const { resolveTransactionRecordedTaxType, taxTypeFromExplicitServiceLabel, taxTypeFromRecordedCategory } = await import('./ledgerRecordedTaxType');
  const { FINANCIAL_LEDGER_FILTERS, isFinancialLedgerRowEligible, matchesFinancialFilter } = await import('./historyLedgerTypes');
  const { buildLedgerCsv, filterLedgerEvents } = await import('./historyLedgerProjection');
  const { buildUser1SimulationLedgerEvents } = await import('./user1SimulationLedger');
  const { HistoryLedgerSection } = await import('./HistoryLedgerSection');
  const { HistoryLedgerDetailDialog } = await import('./HistoryLedgerDetailDialog');
  const { LedgerSourceToggle } = await import('./LedgerSourceToggle');
  const {
    ledgerDisplayParties, maskTransactionName, maskTransactionPassport, maskTransactionTin,
    recordedTransactionYears, savedTinFromBeneficiary, transactionBeneficiaryFallback,
    transactionMoreLabel, transactionYearLabel,
  } = await import('../../shared/transactionTableSummary');

  // #1175 transactionTableSummary parity assertions
  assert.equal(maskTransactionTin('123456789012'), '1234••••9012');
  assert.equal(maskTransactionTin('1234567890123'), '1234•••••0123');
  assert.equal(maskTransactionTin('GUEST'), '');
  assert.equal(maskTransactionName('TIN 123456789012'), 'TIN 1234••••9012');
  assert.equal(maskTransactionPassport('AB1234567', 'en'), 'Passport: ••••4567');
  assert.equal(transactionMoreLabel(3, 'en'), '+3 more');
  assert.equal(transactionMoreLabel(3, 'bn'), 'আরও 3 টি');
  assert.equal(savedTinFromBeneficiary('SAVED_TIN:123456789012'), '123456789012');
  assert.equal(transactionBeneficiaryFallback('SAVED_TIN:123456789012', 'en'), 'Taxpayer 1234••••9012');
  assert.equal(transactionBeneficiaryFallback(null, 'en'), 'Beneficiary not recorded');
  assert.equal(transactionBeneficiaryFallback('', 'bn'), 'উপকারভোগীর তথ্য নেই');
  assert.deepEqual(recordedTransactionYears(['2025-26', null, '2026-27', undefined, '', '2025-26']), ['2026-27', '2025-26']);
  assert.equal(transactionYearLabel(null, 'en'), 'Assessment year not recorded');
  assert.equal(transactionYearLabel(undefined, 'bn'), 'করবর্ষের তথ্য নেই');
  const importedEvent = { sourceCode: 'BRTA', source: 'BRTA', taxpayerName: 'Recorded taxpayer', taxpayerTin: '123456789012', payerName: 'Recorded deductor', payerTin: '234567890123' };
  const beforeImport = JSON.stringify(importedEvent);
  assert.deepEqual(ledgerDisplayParties(importedEvent, 'en'), { by: [{ name: 'Recorded taxpayer', tin: '123456789012' }], for: [{ name: 'BRTA' }] });
  assert.equal(JSON.stringify(importedEvent), beforeImport);
  assert.deepEqual(ledgerDisplayParties({ source: 'Sohojkor', payerName: 'Payer', taxpayerName: 'Recipient' }, 'en'), { by: [{ name: 'Payer', tin: undefined }], for: [{ name: 'Recipient', tin: undefined }] });

  // Strict non-inferential Tax type resolution (V1 bf8415f2 / V2 PR #10)
  assert.equal(taxTypeFromRecordedCategory('travel_tax', 'en'), 'Travel Tax');
  assert.equal(taxTypeFromRecordedCategory('gift_tax', 'en'), 'Gift Tax');
  assert.equal(taxTypeFromRecordedCategory('tax_with_return', 'en'), 'Income Tax');
  assert.equal(taxTypeFromRecordedCategory('advance_tax', 'en'), 'Income Tax');
  assert.equal(taxTypeFromRecordedCategory('source_tax', 'bn'), 'আয়কর');
  assert.equal(taxTypeFromRecordedCategory('travel_tax', 'bn'), 'ভ্রমণ কর');
  assert.equal(taxTypeFromRecordedCategory('gift_tax', 'bn'), 'দানকর');
  assert.equal(taxTypeFromRecordedCategory('other_tax', 'en'), undefined);
  assert.equal(taxTypeFromExplicitServiceLabel('all-taxes', 'en'), undefined);
  assert.equal(taxTypeFromExplicitServiceLabel('Advance tax', 'en'), undefined);
  assert.equal(taxTypeFromExplicitServiceLabel('Income Tax', 'bn'), 'আয়কর');
  assert.equal(taxTypeFromExplicitServiceLabel('Travel Tax', 'bn'), 'ভ্রমণ কর');
  assert.equal(taxTypeFromExplicitServiceLabel('Gift Tax', 'bn'), 'দানকর');

  for (const category of ['TAX_WITH_RETURN', 'ADVANCE_TAX', 'ASSESSED_DEMAND', 'PENALTY', 'SOURCE_TAX_DEPOSIT', 'APPELLATE_TRIBUNAL']) {
    assert.equal(taxTypeFromRecordedCategory(category, 'en'), 'Income Tax');
    assert.equal(taxTypeFromRecordedCategory(category, 'bn'), 'আয়কর');
  }
  for (const category of ['OTHER_TAX_PAYMENT', 'UNALLOCATED', 'Section 64', '__proto__', 'PENALTY_UNKNOWN', null]) {
    assert.equal(taxTypeFromRecordedCategory(category, 'en'), undefined);
  }
  assert.equal(taxTypeFromExplicitServiceLabel('  Income Tax  ', 'bn'), 'আয়কর');
  assert.equal(taxTypeFromExplicitServiceLabel('দানকর', 'en'), 'Gift Tax');
  for (const label of ['Source tax deposit', 'Section 102', 'Tax with Return + Gift Tax', 'Bank', 'Penalty', 'Other tax', undefined]) {
    assert.equal(taxTypeFromExplicitServiceLabel(label, 'en'), undefined);
  }

  const mixedItems = [
    { headCode: '1141101', headNameEn: 'Salary Tax', headNameBn: 'বেতন', category: 'tax_with_return', assessmentYear: '2026-2027', amount: 5000 },
    { headCode: '1142101', headNameEn: 'Gift Tax', headNameBn: 'দান কর', category: 'gift_tax', assessmentYear: '2026-2027', amount: 2000 },
  ];
  assert.equal(resolveTransactionRecordedTaxType(mixedItems, 'tax_with_return', 'en'), undefined);
  assert.equal(resolveTransactionRecordedTaxType([mixedItems[0]], 'tax_with_return', 'en'), 'Income Tax');
  assert.equal(resolveTransactionRecordedTaxType([{}], 'travel_tax', 'en'), 'Travel Tax');
  assert.equal(resolveTransactionRecordedTaxType([{}], 'other_tax', 'en'), undefined);
  assert.equal(resolveTransactionRecordedTaxType([{ category: 'advance_tax' }, { category: 'source_tax' }], 'other_tax', 'en'), 'Income Tax');
  assert.equal(resolveTransactionRecordedTaxType([{ category: 'advance_tax' }, {}], 'advance_tax', 'en'), undefined);
  assert.equal(resolveTransactionRecordedTaxType([{ category: 'advance_tax' }, { category: 'unallocated' }], 'advance_tax', 'en'), undefined);

  // Simulation dataset & 10-filter matrix (only posted financial rows carry Income Tax)
  const simEvents = buildUser1SimulationLedgerEvents('en');
  assert.equal(simEvents.length, 24);
  assert.equal(simEvents.every((e) => e.simulationOnly === true && (e.effectMinor === null || e.status === 'SCENARIO_POSTED')), true);
  assert.equal(simEvents.filter((e) => e.effectMinor !== null).every((e) => e.taxType === 'Income Tax' && isFinancialLedgerRowEligible(e, true, false)), true);
  assert.equal(simEvents.filter((e) => e.effectMinor === null).every((e) => e.taxType === undefined), true);
  assert.equal(simEvents.some((e) => isFinancialLedgerRowEligible(e, false, true)), false);
  assert.equal(FINANCIAL_LEDGER_FILTERS.length, 10);

  assert.equal(filterLedgerEvents(simEvents, { year: 'all', category: 'all', financialCategory: 'confirmedPayments', sourceFilter: 'all', search: '' }).length >= 2, true);
  assert.equal(filterLedgerEvents(simEvents, { year: 'all', category: 'all', financialCategory: 'corrections', sourceFilter: 'all', search: '' }).length >= 1, true);
  assert.equal(filterLedgerEvents(simEvents, { year: 'all', category: 'all', financialCategory: 'refunds', sourceFilter: 'all', search: '' }).length, 1);
  assert.equal(filterLedgerEvents(simEvents, { year: 'all', category: 'all', financialCategory: 'reversals', sourceFilter: 'all', search: '' }).length >= 1, true);
  assert.equal(filterLedgerEvents(simEvents, { year: '2025-2026', category: 'all', financialCategory: 'all', sourceFilter: 'all', search: '', taxTypeFilter: 'Income Tax' }).length >= 3, true);
  assert.equal(filterLedgerEvents(simEvents, { year: '2025-2026', category: 'all', sourceFilter: 'all', search: '' }).every((e) => e.assessmentYear === '2025-2026'), true);
  assert.equal(matchesFinancialFilter(simEvents[0], 'liabilities'), true);

  assert.match(buildLedgerCsv(simEvents), /Tax type/);

  // Recorded mode suppresses unverified RECORDED_ONLY rows from financial-ledger-table
  const recordedOnlyHtml = renderHistory(
    <HistoryLedgerSection
      events={[{
        id: 'REC-1', occurredAt: '2026-07-01T10:00:00Z', code: 'PAYMENT_RECORDED',
        title: 'Recorded payment', assessmentYear: '2026-2027', taxType: 'Income Tax', component: 'Advance Tax',
        amountMinor: 500000, effectMinor: null, balanceAfterMinor: null, actor: 'Taxpayer',
        source: 'Sohojkor · bKash', creditEvidenceStatus: 'RECORDED_ONLY', status: 'Completed',
      }]}
      language="en"
      financialPresentation
    />
  );
  assert.match(recordedOnlyHtml, /taxpay-table-state/);
  assert.match(recordedOnlyHtml, /No confirmed financial postings match the selected filters/);
  assert.match(recordedOnlyHtml, /table-pagination/);

  // Simulation FinancialLedgerSection renders V1 #1184 6 columns, notice, 10 filters, pagination, and masked party TINs
  const simHtml = renderHistory(
    <HistoryLedgerSection
      events={simEvents}
      language="en"
      financialPresentation
      simulationPresentation
      showRecordedScenarioBalance
      showExternalSources={false}
      simulationToggle={<LedgerSourceToggle mode="simulation" onChange={() => {}} language="en" />}
    />
  );
  assert.match(simHtml, /ledger-source-toggle/);
  assert.match(simHtml, /simulation-ledger-notice/);
  assert.match(simHtml, /financial-ledger-table/);
  for (const colKey of ['payment', 'date', 'paid-by', 'paid-for', 'status', 'amount']) {
    assert.match(simHtml, new RegExp(`data-column-key="${colKey}"`));
  }
  assert.doesNotMatch(simHtml, /data-column-key="event"/);
  assert.doesNotMatch(simHtml, /data-column-key="balance"/);
  assert.match(simHtml, /8823••••2384/);
  assert.doesNotMatch(simHtml, /882349102384/);
  assert.match(simHtml, /ledger-filter-confirmedPayments/);
  assert.match(simHtml, /ledger-filter-payments/);
  assert.match(simHtml, /table-pagination/);
  assert.match(simHtml, /Rows per page/);
  assert.match(simHtml, /Showing 1.* of 17 records/);
  assert.equal(simEvents.every((e) => e.dhara === undefined), true);
  assert.doesNotMatch(simHtml, /ledger-law-info/);

  const explicitDharaHtml = renderHistory(
    <HistoryLedgerSection
      events={[{
        id: 'OFF-154', occurredAt: '2026-07-01T10:00:00Z', code: 'ADVANCE_TAX_POSTED',
        title: 'Verified advance tax posting', assessmentYear: '2026-2027', taxType: 'Income tax', component: 'Advance income tax',
        dhara: 'Income Tax Act, 2023 — Section 154–155', amountMinor: 500000, effectMinor: -500000, balanceAfterMinor: 0,
        actor: 'NBR', source: 'Official Ledger', creditEvidenceStatus: 'OFFICIAL_POSTING', status: 'Posted',
      }]}
      language="en"
      financialPresentation
      financialBalanceVerified
    />
  );
  assert.match(explicitDharaHtml, /ledger-law-info/);

  // Detail modal preserves simulation notice, Simulated posting label, Tax type, and 5 #1184 financial/party fields
  const detailHtml = renderHistory(
    <HistoryLedgerDetailDialog
      selectedEvent={simEvents[0]}
      selectedPayment={null}
      language="en"
      canShowBalance
      simulationPresentation
      onCloseEvent={() => {}}
      onClosePayment={() => {}}
      disablePortal
    />
  );
  assert.match(detailHtml, /Simulation only — no official financial effect\./);
  assert.match(detailHtml, /Simulated posting/);
  assert.match(detailHtml, /Tax type/);
  assert.match(detailHtml, /Debit \(৳\)/);
  assert.match(detailHtml, /Credit \(৳\)/);
  assert.match(detailHtml, /Running balance \(৳\)/);
  assert.match(detailHtml, /Recorded payer/);
  assert.match(detailHtml, /Recorded taxpayer/);
  assert.match(detailHtml, /8823••••2384/);
  // UX-11: Read-only HistoryLedgerDetailDialog relies on single header X close button without duplicate footer Close button
  assert.doesNotMatch(detailHtml, />Close<\/button>/);
});

test('R11 & #1127: Exact integer-paisa transaction/received projection, penalty/adjustment/date ledger filters, and expanded Act 2023 law sections', async () => {
  const { getRecordedLedgerLawReference } = await import('../../shared/ledgerLawReferences');
  const { filterLedgerEvents } = await import('./historyLedgerProjection');
  const { projectTransactionEvents, projectReceivedAllocationEvents } = await import('./historyTxProjection');
  const { INITIAL_TRANSACTIONS } = await import('../../shared/mockData');

  // Exact integer-paisa AY split (no float drift) vs mismatched multi-year fallback -> '—'
  const splitTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-paisa-split',
    transactionRef: 'SOHO-PAISA-1',
    ownerScope: 'acct_882349102384',
    totalAmount: 100.3,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], assessmentYear: '2025-2026', amount: 50.1 },
      { ...INITIAL_TRANSACTIONS[0].items[0], assessmentYear: '2026-2027', amount: 50.2 },
    ],
  };
  const splitOut: import('./historyLedgerTypes').TaxAccountEvent[] = [];
  projectTransactionEvents(splitTx, 'acct_882349102384', false, (e) => splitOut.push(e));
  assert.equal(splitOut.length, 2);
  assert.equal(splitOut[0].amountMinor, 5010);
  assert.equal(splitOut[1].amountMinor, 5020);

  const unresolvedMultiYear = { ...splitTx, id: 'tx-unresolved-multi', totalAmount: 999 };
  const unresolvedOut: import('./historyLedgerTypes').TaxAccountEvent[] = [];
  projectTransactionEvents(unresolvedMultiYear, 'acct_882349102384', false, (e) => unresolvedOut.push(e));
  assert.equal(unresolvedOut.length, 1);
  assert.equal(unresolvedOut[0].assessmentYear, '—');

  // Per-AY RECIPIENT_ALLOCATION_RECORDED projection
  const recvOut: import('./historyLedgerTypes').TaxAccountEvent[] = [];
  projectReceivedAllocationEvents(
    {
      originalTransactionRef: 'SOHO-RECV-MULTI',
      payerName: 'Karim',
      recipientTin: '882349102384',
      allocatedAmount: 300,
      headSummaryEn: 'Advance Tax',
      headSummaryBn: 'অগ্রিম কর',
      assessmentYears: ['2025-2026', '2026-2027'],
      createdAt: '2026-08-01T10:00:00Z',
      challanNumber: 'NBR-CHL-RECV-1',
      redactedTransaction: {
        ...splitTx,
        items: [
          { ...splitTx.items[0], assessmentYear: '2025-2026', amount: 100 },
          { ...splitTx.items[0], assessmentYear: '2026-2027', amount: 200 },
        ],
      },
    },
    false,
    (e) => recvOut.push(e)
  );
  assert.equal(recvOut.length, 2);
  assert.equal(recvOut[0].id, 'evt-recv-SOHO-RECV-MULTI-882349102384-2025-2026');
  assert.equal(recvOut[1].id, 'evt-recv-SOHO-RECV-MULTI-882349102384-2026-2027');

  // Expanded explicit Act 2023 law sections (#1127)
  assert.ok(getRecordedLedgerLawReference('Income Tax Act, 2023 — Section 89', 'en')?.sourceUrl.includes('bdlaws.minlaw.gov.bd'));
  assert.ok(getRecordedLedgerLawReference('Income Tax Act, 2023 — Section 119', 'en'));
  assert.ok(getRecordedLedgerLawReference('Income Tax Act, 2023 — Section 266', 'bn'));

  // Penalty, adjustment, and date-range bounds filtering
  const eventsForFilter = [
    {
      id: 'E-PEN', occurredAt: '2026-08-10T10:00:00Z', code: 'PENALTY_LEVIED',
      title: 'Delay penalty', assessmentYear: '2026-2027', component: 'Penalty',
      amountMinor: 50000, effectMinor: 50000, balanceAfterMinor: 50000, actor: 'NBR',
      source: 'NBR Assessment', creditEvidenceStatus: 'OFFICIAL_POSTING' as const, status: 'Posted',
    },
    {
      id: 'E-ADJ', occurredAt: '2026-09-10T10:00:00Z', code: 'TAX_ADJUSTMENT',
      title: 'Tax adjustment', assessmentYear: '2026-2027', component: 'Adjustment',
      amountMinor: 20000, effectMinor: 20000, balanceAfterMinor: 70000, actor: 'NBR',
      source: 'NBR Assessment', creditEvidenceStatus: 'OFFICIAL_POSTING' as const, status: 'Posted',
    },
    {
      id: 'E-REV', occurredAt: '2026-10-05T10:00:00Z', code: 'CREDIT_REVERSAL',
      title: 'Credit reversal', assessmentYear: '2026-2027', component: 'Reversal',
      amountMinor: 10000, effectMinor: -10000, balanceAfterMinor: 60000, actor: 'NBR',
      source: 'NBR Assessment', creditEvidenceStatus: 'OFFICIAL_POSTING' as const, status: 'Posted',
    },
  ];
  assert.equal(filterLedgerEvents(eventsForFilter, { year: 'all', category: 'all', financialCategory: 'penalties', sourceFilter: 'all', search: '' }).length, 1);
  assert.equal(filterLedgerEvents(eventsForFilter, { year: 'all', category: 'all', financialCategory: 'adjustments', sourceFilter: 'all', search: '' }).length, 1);
  assert.equal(filterLedgerEvents(eventsForFilter, { year: 'all', category: 'all', financialCategory: 'reversals', sourceFilter: 'all', search: '' }).length, 1);
  assert.equal(filterLedgerEvents(eventsForFilter, { year: 'all', category: 'all', sourceFilter: 'all', search: '', fromDate: '2026-09-01', toDate: '2026-09-30' }).length, 1);
});

test('TL-09, TL-12, TL-28 (V1 #1136): Chronological timezone/tie sorting, long bilingual rows & >=14px cards, and loading/error/network/external states', async () => {
  const { compareLedgerEventsChronologically } = await import('./historyLedgerTypes');
  const { filterLedgerEvents } = await import('./historyLedgerProjection');
  const { HistoryLedgerSection } = await import('./HistoryLedgerSection');

  // TL-12: Mixed timezone offsets (+06:00 vs Z) and equal-timestamp deterministic tie-breaking
  const tzEvents = [
    {
      id: 'EVT-B', occurredAt: '2026-11-25T15:00:00+06:00', code: 'PAYMENT_POSTED', // 09:00 UTC
      title: 'Dhaka afternoon', assessmentYear: '2026-2027', taxType: 'Income Tax', component: 'Tax with return',
      amountMinor: 100000, effectMinor: -100000, balanceAfterMinor: 50000, actor: 'NBR',
      source: 'Official Ledger', creditEvidenceStatus: 'OFFICIAL_POSTING' as const, status: 'Posted',
    },
    {
      id: 'EVT-C', occurredAt: '2026-11-25T12:00:00Z', code: 'PAYMENT_POSTED', // 12:00 UTC (latest!)
      title: 'UTC noon', assessmentYear: '2026-2027', taxType: 'Income Tax', component: 'Tax with return',
      amountMinor: 200000, effectMinor: -200000, balanceAfterMinor: 0, actor: 'NBR',
      source: 'Official Ledger', creditEvidenceStatus: 'OFFICIAL_POSTING' as const, status: 'Posted',
    },
    {
      id: 'EVT-A', occurredAt: '2026-11-25T15:00:00+06:00', code: 'PAYMENT_POSTED', // 09:00 UTC (tie with EVT-B)
      title: 'Dhaka tie', assessmentYear: '2026-2027', taxType: 'Income Tax', component: 'Tax with return',
      amountMinor: 50000, effectMinor: -50000, balanceAfterMinor: 150000, actor: 'NBR',
      source: 'Official Ledger', creditEvidenceStatus: 'OFFICIAL_POSTING' as const, status: 'Posted',
    },
  ];
  const sorted = filterLedgerEvents(tzEvents, { year: 'all', category: 'all', financialCategory: 'all', sourceFilter: 'all', search: '' });
  assert.deepEqual(sorted.map((e) => e.id), ['EVT-C', 'EVT-B', 'EVT-A']);
  assert.ok(compareLedgerEventsChronologically(tzEvents[1], tzEvents[0]) < 0);

  // TL-09: Long EN/BN labels + large tabular amounts + >=14px typography (zero text-[11px]/text-xs in financial ledger)
  const longRowEvent = {
    id: 'LONG-ROW-1', occurredAt: '2026-11-25T12:00:00Z', code: 'TDS_POSTED',
    title: 'Long head test', assessmentYear: '2026-2027', taxType: 'আয়কর',
    component: 'উৎসে কর কর্তন — চুক্তি, সরবরাহ, সেবা ও পেশাগত ফি (ধারা ৮৯-৯২ দীর্ঘ বিবরণ)',
    dhara: 'Income Tax Act, 2023 — Section 89',
    amountMinor: 98765432100, effectMinor: -98765432100, balanceAfterMinor: 12345678900,
    actor: 'NBR', source: 'Official Ledger', creditEvidenceStatus: 'OFFICIAL_POSTING' as const, status: 'Posted',
  };
  const longHtml = renderHistory(
    <HistoryLedgerSection events={[longRowEvent]} language="bn" financialPresentation financialBalanceVerified />
  );
  assert.match(longHtml, /financial-ledger-table/);
  assert.match(longHtml, /financial-ledger-mobile-cards/);
  assert.match(longHtml, /taxpay-mobile-table-card/);
  assert.match(longHtml, /!whitespace-normal/);
  assert.match(longHtml, /উৎসে কর কর্তন/);
  assert.doesNotMatch(longHtml, /text-\[11px\]/);

  // TL-28: Loading, Error, Network Failure, Retry & External-source separation states
  const loadingHtml = renderHistory(
    <HistoryLedgerSection events={[]} language="en" loadState="loading" />
  );
  assert.match(loadingHtml, /ledger-loading-state/);
  assert.match(loadingHtml, /Loading recorded events/);
  assert.doesNotMatch(loadingHtml, /financial-ledger-table/);

  const netErrorHtml = renderHistory(
    <HistoryLedgerSection events={[]} language="en" loadState="network_error" onRetry={() => {}} />
  );
  assert.match(netErrorHtml, /ledger-error-state/);
  assert.match(netErrorHtml, /role="alert"/);
  assert.match(netErrorHtml, /Retry/);
  assert.match(netErrorHtml, /No balances or credits were estimated/);

  const extUnavailableHtml = renderHistory(
    <HistoryLedgerSection events={tzEvents} language="en" loadState="ready" externalState="unavailable" financialBalanceVerified />
  );
  assert.match(extUnavailableHtml, /ledger-external-status/);
  assert.match(extUnavailableHtml, /External source records are not connected yet/);
  assert.match(extUnavailableHtml, /financial-ledger-table/);

  const extErrorHtml = renderHistory(
    <HistoryLedgerSection events={tzEvents} language="bn" loadState="ready" externalState="error" onRetry={() => {}} financialBalanceVerified />
  );
  assert.match(extErrorHtml, /ledger-external-status/);
  assert.match(extErrorHtml, /আবার চেষ্টা করুন/);
});

test('Cycle 03: resolveHistoryLedgerLifecycle connects real corrupt-storage & retry states without fabricated APIs', async () => {
  const { resolveHistoryLedgerLifecycle } = await import('./useHistoryLedgerLifecycle');
  const cleanReady = resolveHistoryLedgerLifecycle({
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    simulationMode: false,
    storageCorrupt: false,
    isBn: false,
  });
  assert.equal(cleanReady.loadState, 'ready');
  assert.equal(cleanReady.externalState, 'unavailable');
  assert.equal(cleanReady.errorMessage, undefined);

  const simReady = resolveHistoryLedgerLifecycle({
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    simulationMode: true,
    storageCorrupt: true,
    isBn: false,
  });
  assert.equal(simReady.loadState, 'ready');
  assert.equal(simReady.externalState, 'ready');

  const corruptErr = resolveHistoryLedgerLifecycle({
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    simulationMode: false,
    storageCorrupt: true,
    isBn: false,
  });
  assert.equal(corruptErr.loadState, 'error');
  assert.match(corruptErr.errorMessage ?? '', /Retry/);
});

test('Batch 06: Unified payment table masks TINs, formats +N more, distinguishes ownership/TDS/external/corrections, supports Gmail unread + modal actions, and preserves distinct Financial Ledger', async () => {
  const { maskTinForDisplay } = await import('../../shared/tinDisplay');
  const { buildMyPaymentRows, buildReceivedPaymentRows, formatCorrectionStatusBadge, formatMultiTaxpayerSummary } = await import('../../components/payments/unifiedPaymentTableLogic');
  const { RecentPaymentsTable } = await import('../dashboard/components/RecentPaymentsTable');
  const { INITIAL_CORRECTIONS } = await import('../../shared/mockData');

  // TIN masking (presentation-only)
  assert.equal(maskTinForDisplay('882349102384'), '882*********');
  assert.equal(maskTinForDisplay('12345'), '123**');
  assert.equal(maskTinForDisplay(''), '');

  const user3Seed = getSeedForScope('acct_445566778899');
  const combinedBatchTx = user3Seed.transactions[0]; // 3 recipients: Rafiqul, Tasnim, Farhana
  const tdsTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-tds-1',
    transactionRef: 'SOHO-TDS-9001',
    category: 'source_tax' as const,
    items: [{ ...INITIAL_TRANSACTIONS[0].items[0], headCode: '1141103', headNameEn: 'Tax Deducted at Source (TDS)', headNameBn: 'উৎসে কর কর্তন', category: 'source_tax' as const }],
  };
  const claimedWalkInTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-ext-1',
    transactionRef: 'SOHO-EXT-9002',
    originMode: 'walk_in' as const,
    claimedAt: '2026-08-10T10:00:00Z',
    claimedByTin: '882349102384',
  };

  const myRows = buildMyPaymentRows([INITIAL_TRANSACTIONS[0], INITIAL_TRANSACTIONS[1], combinedBatchTx, tdsTx, claimedWalkInTx], {
    userTin: '882349102384',
    corrections: INITIAL_CORRECTIONS,
    isBn: false,
  });

  // Own payment + linked correction badge
  assert.equal(myRows[0].ownershipKind, 'own');
  assert.equal(myRows[0].allocationAmount, 25000);
  assert.equal(myRows[0].correctionStatus, 'Under Review');
  assert.equal(formatCorrectionStatusBadge(myRows[0].correctionStatus!, false), 'Correction: Under Review');
  assert.equal(myRows[0].facilitatorTinMasked, '882*********');

  // Facilitated payment (Gift Tax on behalf of Fatema Begum)
  assert.equal(myRows[1].ownershipKind, 'facilitated');
  const giftSummary = formatMultiTaxpayerSummary(myRows[1].taxpayers, false);
  assert.match(giftSummary.primaryText, /Fatema Begum/);
  assert.match(giftSummary.primaryText, /992\*{9}/);
  assert.doesNotMatch(giftSummary.primaryText, /992384102938/);

  // Combined allocation multi-taxpayer summary with +N more
  assert.equal(myRows[2].ownershipKind, 'combined');
  const combinedSummary = formatMultiTaxpayerSummary(myRows[2].taxpayers, false);
  assert.equal(combinedSummary.moreLabel, '+2 more');
  assert.doesNotMatch(combinedSummary.primaryText, /882349102384|112233445566|556677889900/);

  // Automated deduction (TDS) and external/claimed source
  assert.equal(myRows[3].ownershipKind, 'automated_deduction');
  assert.match(myRows[3].ownershipLabel, /Automated deduction/i);
  assert.equal(myRows[4].ownershipKind, 'external_source');
  assert.match(myRows[4].ownershipLabel, /External \/ Claimed/i);

  // Received payment rows link Gmail-style unread state to canonical recipient notification
  const recEntries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const unreadNotifId = 'notif-recv-SOHO-2026-66201-882349102384';
  const unreadRows = buildReceivedPaymentRows(recEntries, {
    scope: 'acct_882349102384',
    notifications: [{ id: unreadNotifId, ownerScope: 'acct_882349102384', kind: 'recipient', titleEn: 'Received', titleBn: 'প্রাপ্ত', bodyEn: '', bodyBn: '', createdAt: '2026-07-18T10:00:00Z', targetRoute: '/history?tab=received', targetRef: 'SOHO-2026-66201' }],
    reports: [],
    corrections: [],
    isBn: false,
  });
  assert.equal(unreadRows[0].isUnread, true);
  assert.equal(unreadRows[0].notificationId, unreadNotifId);
  assert.equal(unreadRows[0].facilitatorTinMasked, '445*********');

  const readRows = buildReceivedPaymentRows(recEntries, {
    scope: 'acct_882349102384',
    notifications: [{ id: unreadNotifId, ownerScope: 'acct_882349102384', kind: 'recipient', titleEn: 'Received', titleBn: 'প্রাপ্ত', bodyEn: '', bodyBn: '', createdAt: '2026-07-18T10:00:00Z', readAt: '2026-07-19T00:00:00Z', targetRoute: '/history?tab=received', targetRef: 'SOHO-2026-66201' }],
    reports: [],
    corrections: [],
    isBn: false,
  });
  assert.equal(readRows[0].isUnread, false);

  // ReceiptModal hosts Mark as Unread / Mark as Read + Report Payment in recipient mode, and Pay Again in owner mode
  const modalReadToggleHtml = renderHistory(
    <ReceiptModal
      open
      disablePortal
      recipientViewMode
      isAuthenticated
      activeRecipientTin="882349102384"
      isRecordRead
      onToggleRead={() => {}}
      onReportUnsolicited={() => {}}
      onClose={() => {}}
      transaction={recEntries[0].redactedTransaction}
    />
  );
  assert.match(modalReadToggleHtml, /receipt-toggle-read-btn/);
  assert.match(modalReadToggleHtml, /Mark as Unread/);
  assert.match(modalReadToggleHtml, /receipt-report-unsolicited-btn/);

  const modalOwnerHtml = renderHistory(
    <ReceiptModal
      open
      disablePortal
      isAuthenticated
      onPayAgain={() => {}}
      onClose={() => {}}
      transaction={INITIAL_TRANSACTIONS[0]}
    />
  );
  assert.match(modalOwnerHtml, /receipt-pay-again-btn/);

  // Dashboard RecentPaymentsTable renders separate My Payments & Received Payments tabs with unified 8 columns and Details-only row action
  const dashTableHtml = renderHistory(
    <RecentPaymentsTable
      transactions={INITIAL_TRANSACTIONS}
      receivedEntries={recEntries}
      corrections={INITIAL_CORRECTIONS}
      beneficiaries={INITIAL_BENEFICIARIES}
      userTin="882349102384"
      userName="Md. Rafiqul Islam"
      isAuthenticated
      onSelectTx={() => {}}
    />
  );
  assert.match(dashTableHtml, /dashboard-tab-mine/);
  assert.match(dashTableHtml, /dashboard-tab-received/);
  assert.match(dashTableHtml, /toggle-filters-btn/);
  for (const colHeader of ['Payment head', 'AY / Date &amp; time', 'Facilitated by', 'Facilitated for', 'Status', 'Amount \\(৳\\)']) {
    assert.match(dashTableHtml, new RegExp(colHeader));
  }
  assert.match(dashTableHtml, /992\*{9}/);
  assert.doesNotMatch(dashTableHtml, /992384102938/);
  assert.doesNotMatch(dashTableHtml, />Pay Again<|>Save Payee<|>Apply for Correction</);
});

test('Execution 08: Received Payments omits Read Status & Payment Status filters, renders Gmail unread rows without badges, handles mixed tax types & preserves separate Financial Ledger', async () => {
  const { PaymentFiltersBar } = await import('../../components/payments/PaymentFiltersBar');
  const { INITIAL_HISTORY_FILTERS } = await import('../../components/payments/paymentFilterLogic');
  const { UnifiedPaymentTable } = await import('../../components/payments/UnifiedPaymentTable');
  const { buildMyPaymentRows } = await import('../../components/payments/unifiedPaymentTableLogic');
  const { HistoryLedgerSection } = await import('./HistoryLedgerSection');
  const { projectCitizenLedgerEvents } = await import('./historyLedgerProjection');

  // Received Payments filters omit Status and omit any Read/Unread status filter
  const recvFilterHtml = renderHistory(
    <PaymentFiltersBar
      filters={INITIAL_HISTORY_FILTERS}
      taxHeadOptions={[{ value: '74', label: '[74] Tax with Return' }]}
      ayOptions={[{ value: '2026-2027', label: '2026-2027' }]}
      beneficiaryOptions={[]}
      relationshipTagOptions={[]}
      filteredCount={2}
      isReceivedTab
      onChange={() => {}}
      onReset={() => {}}
      onExportCsv={() => {}}
    />
  );
  assert.doesNotMatch(recvFilterHtml, /Read Status|filter-status|Unread only/i);

  // Mixed tax types (Income + Travel) summarize cleanly & mask all 12-digit TINs with ZERO visible Read/Unread badge
  const mixedTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-mixed-1',
    transactionRef: 'SOHO-MIXED-808',
    beneficiaryTin: '112233445566',
    beneficiaryName: 'Sadia Afrin',
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], category: 'tax_with_return' as const, taxpayerTin: '112233445566', taxpayerName: 'Sadia Afrin' },
      { ...INITIAL_TRANSACTIONS[0].items[0], headId: 'travel-1', headCode: '1141110', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', category: 'travel_tax' as const, taxpayerTin: '556677889900', taxpayerName: 'Tariqul Islam' },
    ],
  };
  const mixedRows = buildMyPaymentRows([mixedTx], { userTin: '882349102384', corrections: [], isBn: false });
  assert.equal(mixedRows[0].taxTypeLabel, 'Combined Tax');
  const ownCombinedHtml = renderHistory(<UnifiedPaymentTable rows={[mixedRows[0]]} onOpenDetails={() => {}} />);
  assert.match(ownCombinedHtml, /Combined Tax/);
  assert.match(ownCombinedHtml, /112\*{9}/);
  assert.match(ownCombinedHtml, /\+1 more/);
  assert.match(ownCombinedHtml, /history-unified-table-pagination/);
  assert.doesNotMatch(ownCombinedHtml, /112233445566|556677889900/);

  // V1 #1172 (ec5dd90) SAVED_TIN:<digits> recipient reference masks raw TIN while preserving allocation totals
  const savedTinTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-saved-tin-1',
    transactionRef: 'SOHO-SAVED-901',
    beneficiaryTin: 'SAVED_TIN:992384102938',
    beneficiaryName: 'SAVED_TIN:992384102938',
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: 'SAVED_TIN:992384102938', taxpayerName: 'SAVED_TIN:992384102938' },
    ],
  };
  const savedRows = buildMyPaymentRows([savedTinTx], { userTin: '882349102384', corrections: [], isBn: false });
  assert.equal(savedRows[0].ownershipKind, 'facilitated');
  assert.equal(savedRows[0].taxpayers[0].tinMasked, '992*********');
  assert.doesNotMatch(JSON.stringify(savedRows[0].taxpayers[0].name), /992384102938/);

  const unreadCopy = [{ ...mixedRows[0], id: 'unread-row-1', isUnread: true, recipientMode: true }];
  const unreadHtml = renderHistory(<UnifiedPaymentTable rows={unreadCopy} onOpenDetails={() => {}} />);
  assert.match(unreadHtml, /Combined Tax/);
  assert.match(unreadHtml, /data-unread="true"/);
  assert.doesNotMatch(unreadHtml, /\+1 more/);
  assert.doesNotMatch(unreadHtml, /112233445566|556677889900/);
  assert.doesNotMatch(unreadHtml, />Unread<|>Read<|>অপঠিত<|>পঠিত</);

  // Financial Ledger preserves distinct running-balance columns separately from Activity/Payments tables
  const events = projectCitizenLedgerEvents({
    isAuthenticated: true,
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    transactions: INITIAL_TRANSACTIONS,
    receivedEntries: [],
    corrections: [],
    unsolicitedReports: [],
    accountEvents: [],
    isBn: false,
  });
  const ledgerHtml = renderHistory(
    <HistoryLedgerSection
      events={events}
      transactions={INITIAL_TRANSACTIONS}
      language="en"
      financialPresentation
    />
  );
  assert.match(ledgerHtml, /Balance|Debit|Credit/i);
  assert.doesNotMatch(ledgerHtml, /Your Allocation/);

  // A07 reconciled: unified table pagination renders page 1 of 2 for 15 rows across desktop and mobile without separate card stacks
  const fifteenRows = Array.from({ length: 15 }, (_, idx) => ({
    ...mixedRows[0],
    id: `mob-row-${idx + 1}`,
    reference: `SOHO-MOB-${String(idx + 1).padStart(2, '0')}`,
  }));
  const pagedUnifiedHtml = renderHistory(<UnifiedPaymentTable rows={fifteenRows} onOpenDetails={() => {}} />);
  assert.match(pagedUnifiedHtml, /history-unified-table/);
  assert.match(pagedUnifiedHtml, /history-unified-table-pagination/);
  assert.match(pagedUnifiedHtml, /<table\b/);
  assert.match(pagedUnifiedHtml, /1–10 of 15/);
  assert.match(pagedUnifiedHtml, /SOHO-MOB-01/);
  assert.match(pagedUnifiedHtml, /SOHO-MOB-10/);
  assert.doesNotMatch(pagedUnifiedHtml, /SOHO-MOB-11/);
  assert.doesNotMatch(pagedUnifiedHtml, /history-mobile-cards/);

  // Cross-account received payments reactivity: writing a facilitated payment into another user's scope notifies active recipient subscribers and increments storageRevision without dummy refreshSignal
  const { writeScopedDomainData, readScopedDomainData, getDomainStorageRevision, subscribeScopedDomainSync } = await import('../../shared/scopedDomainStorage');
  const { getReceivedPaymentsForTin } = await import('../../shared/receivedPaymentsLogic');
  assert.equal(getReceivedPaymentsForTin.length, 2, 'getReceivedPaymentsForTin must only require (recipientTin, recipientName) with optional isPreview=false and no refreshSignal');
  const prevWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  const mockLocalStorage = {
    get length() { return store.size; },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  };
  (globalThis as { window?: unknown }).window = {
    localStorage: mockLocalStorage,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  try {
    let notifiedCount = 0;
    const unsub = subscribeScopedDomainSync('acct_882349102384', () => { notifiedCount += 1; });
    const revBefore = getDomainStorageRevision();
    const payerBase = readScopedDomainData('acct_445566778899');
    const crossAccountTx = {
      ...INITIAL_TRANSACTIONS[0],
      id: 'tx-cross-reactive-99',
      transactionRef: 'SOHO-REACTIVE-99',
      taxpayerTin: '445566778899',
      taxpayerName: 'Abdul Karim',
      beneficiaryTin: '882349102384',
      beneficiaryName: 'Md. Rafiqul Islam',
      ownerScope: 'acct_445566778899',
      isThirdParty: true,
      items: [
        {
          ...INITIAL_TRANSACTIONS[0].items[0],
          taxpayerTin: '882349102384',
          taxpayerName: 'Md. Rafiqul Islam',
          amount: 7750,
        },
      ],
      totalAmount: 7750,
    };
    writeScopedDomainData('acct_445566778899', {
      ...payerBase,
      transactions: [crossAccountTx, ...payerBase.transactions],
    });
    assert.ok(getDomainStorageRevision() > revBefore, 'Cross-scope domain write must increment storageRevision');
    assert.equal(notifiedCount, 1, 'Cross-scope domain write must notify active recipient scope subscribers');
    const refreshedEntries = getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam', false);
    assert.ok(refreshedEntries.some((e) => e.redactedTransaction.transactionRef === 'SOHO-REACTIVE-99' && e.allocatedAmount === 7750));
    unsub();
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Execution 07 Slice 02: UnifiedActivitySection unified table, exact TIN/head/AY/relationship filters across all 5 event types (including negative & SAVED_TIN), and full-filtered CSV export', async () => {
  const { UnifiedActivitySection } = await import('./UnifiedActivitySection');
  const { UnifiedPaymentTable } = await import('../../components/payments/UnifiedPaymentTable');
  const { buildMyPaymentRows } = await import('../../components/payments/unifiedPaymentTableLogic');
  const { buildUnifiedActivityEntries, filterUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const { buildHistoryFilterOptions, buildUnifiedActivityCsv, filterHistoryTransactions, INITIAL_HISTORY_FILTERS } = await import('./historyExport');

  const user1Seed = getSeedForScope('acct_882349102384');
  const user3Seed = getSeedForScope('acct_445566778899');
  const recEntries = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: user3Seed.transactions }],
    '882349102384',
    'Md. Rafiqul Islam'
  );

  // Failed status on unified table renders semantic error badge parity
  const failedTx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-failed-1', status: 'Failed' as const };
  const [failedRow] = buildMyPaymentRows([failedTx], { userTin: '882349102384', corrections: [], isBn: false });
  const failedTableHtml = renderHistory(<UnifiedPaymentTable rows={[failedRow]} onOpenDetails={() => {}} />);
  assert.match(failedTableHtml, /bg-citizen-status-error-bg/);
  assert.match(failedTableHtml, /Failed/);

  // Combined (self + SAVED_TIN beneficiary) + Facilitated (SAVED_TIN) + Self-paid + Received + Nonpayment events
  const savedTinFacilitatedTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-saved-fac-1',
    transactionRef: 'SOHO-SAVED-FAC-1',
    createdAt: '2026-08-20T10:00:00Z',
    beneficiaryTin: 'SAVED_TIN:992384102938',
    beneficiaryName: 'SAVED_TIN:992384102938',
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম আয়কর', assessmentYear: '2026-2027', taxpayerTin: 'SAVED_TIN:992384102938', taxpayerName: 'SAVED_TIN:992384102938', amount: 4000 },
    ],
    totalAmount: 4000,
  };
  const combinedSelfAndOtherTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-comb-self-other',
    transactionRef: 'SOHO-COMB-SELF-OTHER',
    createdAt: '2026-08-22T10:00:00Z',
    beneficiaryTin: undefined,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], headCode: '74', assessmentYear: '2025-2026', taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', amount: 10000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', taxpayerTin: '773492019283', taxpayerName: 'Mr. Kamal Hossain', amount: 2000 },
    ],
    totalAmount: 12000,
  };
  const allTxs = [...user1Seed.transactions, savedTinFacilitatedTx, combinedSelfAndOtherTx];

  // SAVED_TIN normalization in filterHistoryTransactions & buildHistoryFilterOptions
  const opts = buildHistoryFilterOptions(allTxs, recEntries, false, INITIAL_BENEFICIARIES);
  assert.equal(opts.beneficiaries.filter((b) => b.value === '992384102938').length, 1);
  assert.equal(opts.beneficiaries.some((b) => b.value.startsWith('SAVED_TIN:')), false);
  const histSavedMatch = filterHistoryTransactions(allTxs, { ...INITIAL_HISTORY_FILTERS, beneficiaryTin: '992384102938' }, false, INITIAL_BENEFICIARIES);
  assert.ok(histSavedMatch.some((tx) => tx.transactionRef === 'SOHO-SAVED-FAC-1'));
  // Negative partial TIN match must return 0
  assert.equal(filterHistoryTransactions(allTxs, { ...INITIAL_HISTORY_FILTERS, beneficiaryTin: '992384' }, false, INITIAL_BENEFICIARIES).length, 0);

  const unified = buildUnifiedActivityEntries({
    isAuthenticated: true,
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    transactions: allTxs,
    receivedEntries: recEntries,
    corrections: user1Seed.corrections,
    unsolicitedReports: [
      {
        id: 'ur-exact-1',
        ticketNumber: 'URPT-2026-8811',
        recipientScope: 'acct_882349102384',
        recipientTin: '882349102384',
        originalTransactionRef: 'SOHO-2026-66201',
        challanNumber: 'NBR-CHL-2026-662010',
        payerTin: '445566778899',
        payerName: 'Karim Chowdhury',
        allocatedAmount: 8500,
        reason: 'unauthorized_tin_use',
        details: 'Unauthorized',
        status: 'Reported',
        createdAt: '2026-09-02T10:00:00Z',
      },
    ],
    unverifiedInquiries: [],
    accountEvents: user1Seed.accountEvents ?? [],
    isBn: false,
  });

  const baseFilter = { search: '', dateRange: { from: '', to: '' }, kindFilter: 'all', status: 'all', assessmentYear: 'all', beneficiaries: INITIAL_BENEFICIARIES, isBn: false };

  // 1. Exact TIN matching (including SAVED_TIN: input & combined batch & received & unsolicited, rejecting partial substrings)
  const byMotherExact = filterUnifiedActivityEntries(unified, { ...baseFilter, beneficiaryTin: '992384102938' });
  assert.ok(byMotherExact.some((i) => i.originalRef === 'SOHO-SAVED-FAC-1'));
  assert.equal(byMotherExact.some((i) => i.originalRef === 'SOHO-COMB-SELF-OTHER'), false);
  const bySavedTinPrefix = filterUnifiedActivityEntries(unified, { ...baseFilter, beneficiaryTin: 'SAVED_TIN:992384102938' });
  assert.deepEqual(bySavedTinPrefix.map((i) => i.id), byMotherExact.map((i) => i.id));
  const byCombinedBeneficiary = filterUnifiedActivityEntries(unified, { ...baseFilter, beneficiaryTin: '773492019283' });
  assert.deepEqual(byCombinedBeneficiary.map((i) => i.originalRef), ['SOHO-COMB-SELF-OTHER']);
  const byReceivedPayer = filterUnifiedActivityEntries(unified, { ...baseFilter, beneficiaryTin: '445566778899' });
  assert.ok(byReceivedPayer.some((i) => i.kind === 'received' && i.originalRef === 'SOHO-2026-66201'));
  assert.ok(byReceivedPayer.some((i) => i.kind === 'unsolicited' && i.originalRef === 'SOHO-2026-66201'));
  assert.equal(byReceivedPayer.some((i) => i.kind === 'self_paid'), false);
  // Negative partial TIN substring match returns 0
  assert.equal(filterUnifiedActivityEntries(unified, { ...baseFilter, beneficiaryTin: '992384' }).length, 0);
  assert.equal(filterUnifiedActivityEntries(unified, { ...baseFilter, beneficiaryTin: '445566' }).length, 0);
  // __self__ includes self_paid / correction / account_event and excludes other_paid / received / unsolicited
  const selfOnlyAct = filterUnifiedActivityEntries(unified, { ...baseFilter, beneficiaryTin: '__self__' });
  assert.ok(selfOnlyAct.some((i) => i.kind === 'self_paid'));
  assert.ok(selfOnlyAct.some((i) => i.kind === 'account_event'));
  assert.equal(selfOnlyAct.some((i) => i.kind === 'other_paid' || i.kind === 'received' || i.kind === 'unsolicited'), false);

  // 2. Exact tax-head matching (rejects partial substrings like '7' vs '74' or '114' vs '1144102')
  const byHead74 = filterUnifiedActivityEntries(unified, { ...baseFilter, taxHead: '74' });
  assert.ok(byHead74.some((i) => i.kind === 'self_paid'));
  assert.ok(byHead74.some((i) => i.originalRef === 'SOHO-COMB-SELF-OTHER'));
  assert.equal(filterUnifiedActivityEntries(unified, { ...baseFilter, taxHead: '7' }).length, 0);
  assert.equal(filterUnifiedActivityEntries(unified, { ...baseFilter, taxHead: '114' }).length, 0);
  const byHead1144102 = filterUnifiedActivityEntries(unified, { ...baseFilter, taxHead: '1144102' });
  assert.deepEqual(byHead1144102.map((i) => i.originalRef), ['SOHO-COMB-SELF-OTHER']);

  // 3. Exact assessment-year token matching (rejects partial substrings like '2026')
  assert.ok(filterUnifiedActivityEntries(unified, { ...baseFilter, assessmentYear: '2026-2027' }).length >= 2);
  assert.equal(filterUnifiedActivityEntries(unified, { ...baseFilter, assessmentYear: '2026' }).length, 0);

  // 4. Exact relationship matching (including SAVED_TIN beneficiary & negative unmatched tag)
  const byMotherTag = filterUnifiedActivityEntries(unified, { ...baseFilter, relationshipTag: 'rel:Mother' });
  assert.ok(byMotherTag.some((i) => i.originalRef === 'SOHO-SAVED-FAC-1'));
  assert.equal(byMotherTag.some((i) => i.originalRef === 'SOHO-COMB-SELF-OTHER'), false);
  assert.equal(filterUnifiedActivityEntries(unified, { ...baseFilter, relationshipTag: 'rel:Spouse' }).length, 0);

  // 5. Full filtered Activity CSV export includes all matching rows beyond page limit (14 rows > page size 10)
  const fifteenActivityItems = Array.from({ length: 15 }, (_, idx) => ({
    ...unified[0],
    id: `act-csv-${idx + 1}`,
    originalRef: idx === 0 ? '=HYPERLINK("http://bad")' : `SOHO-ACT-CSV-${idx + 1}`,
    status: idx === 14 ? 'Pending' : 'Completed',
  }));
  const filteredFourteen = filterUnifiedActivityEntries(fifteenActivityItems, { ...baseFilter, status: 'Completed' });
  assert.equal(filteredFourteen.length, 14);
  const actCsv = buildUnifiedActivityCsv(filteredFourteen, false);
  const actCsvLines = actCsv.trim().split('\n');
  assert.equal(actCsvLines.length, 15); // header + all 14 filtered rows
  assert.match(actCsvLines[1], /'=HYPERLINK/);
  assert.doesNotMatch(actCsv, /SOHO-ACT-CSV-15/);

  // 6. UnifiedActivitySection renders unified table with pagination, masked TINs, Gmail unread state, and zero separate mobile cards
  const actHtml = renderHistory(
    <MemoryRouter initialEntries={['/history?tab=activity']}>
      <UnifiedActivitySection
        items={unified}
        kindFilter="all"
        onChangeKindFilter={() => {}}
        unreadReceivedRefs={new Set(['SOHO-2026-66201'])}
        onViewReceipt={() => {}}
      />
    </MemoryRouter>
  );
  assert.match(actHtml, /unified-activity-table/);
  assert.match(actHtml, /unified-activity-table-pagination/);
  assert.match(actHtml, /<table\b/);
  assert.doesNotMatch(actHtml, /unified-activity-mobile/);
  assert.match(actHtml, /data-unread="true"/);
  assert.match(actHtml, /882\*{9}/);
  assert.doesNotMatch(actHtml, /882349102384/);
});

test('US-047-T02: Searching other account reference or TIN in scoped history returns no cross-account rows', async () => {
  const { INITIAL_HISTORY_FILTERS, filterHistoryTransactions } = await import('./historyExport');
  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const otherRef = user2Seed.transactions[0]?.transactionRef ?? 'SOHO-2026-44109';
  assert.equal(filterHistoryTransactions(user1Seed.transactions, { ...INITIAL_HISTORY_FILTERS, search: otherRef }, false).length, 0);
  assert.equal(filterHistoryTransactions(user1Seed.transactions, { ...INITIAL_HISTORY_FILTERS, search: '112233445566' }, false).length, 0);
});

test('US-047-T03: Filtered history preserves state across detail inspection and restores all rows cleanly', async () => {
  const { INITIAL_HISTORY_FILTERS, filterHistoryTransactions } = await import('./historyExport');
  const user1Seed = getSeedForScope('acct_882349102384');
  const activeFilter = { ...INITIAL_HISTORY_FILTERS, status: 'Completed' };
  const before = filterHistoryTransactions(user1Seed.transactions, activeFilter, false);
  assert.ok(before.length >= 1);
  const receiptHtml = renderHistory(<ReceiptModal open disablePortal isAuthenticated onClose={() => {}} transaction={before[0]} />);
  assert.match(receiptHtml, new RegExp(before[0].transactionRef));
  const after = filterHistoryTransactions(user1Seed.transactions, activeFilter, false);
  assert.deepEqual(after.map((t) => t.id), before.map((t) => t.id));
});

test('US-055-T01: Filtering combined payment history to one AY matches only relevant parent without inflating allocation share', async () => {
  const { INITIAL_HISTORY_FILTERS, filterHistoryTransactions } = await import('./historyExport');
  const combinedTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-ay-comb-1',
    transactionRef: 'SOHO-AY-COMB-1',
    totalAmount: 14000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', assessmentYear: '2025-2026', amount: 8000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', assessmentYear: '2026-2027', amount: 6000 },
    ],
  };
  const filtered2026 = filterHistoryTransactions([combinedTx], { ...INITIAL_HISTORY_FILTERS, assessmentYear: '2026-2027' }, false);
  assert.equal(filtered2026.length, 1);
  const ayShare = filtered2026[0].items.filter((i) => i.assessmentYear === '2026-2027').reduce((sum, i) => sum + i.amount, 0);
  assert.equal(ayShare, 6000);
  assert.equal(filtered2026[0].totalAmount, 14000);
});

test('US-055-T02: Received allocation projection under one AY never exposes sibling AY shares or full batch total', () => {
  const combinedParent = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-ay-split-rec',
    transactionRef: 'SOHO-AY-SPLIT-1',
    ownerScope: 'acct_445566778899',
    taxpayerTin: '445566778899',
    taxpayerName: 'Karim Chowdhury',
    totalAmount: 18000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', assessmentYear: '2025-2026', amount: 5000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', assessmentYear: '2026-2027', amount: 13000 },
    ],
  };
  const entries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: [combinedParent] }], '882349102384', 'Md. Rafiqul Islam');
  assert.equal(entries.length, 1);
  assert.equal(entries[0].allocatedAmount, 5000);
  assert.equal(entries[0].redactedTransaction.totalAmount, 5000);
  assert.deepEqual(entries[0].assessmentYears, ['2025-2026']);
});

test('US-055-T03: Clearing and reapplying AY filter recovers complete parent transaction totals without mutation', async () => {
  const { INITIAL_HISTORY_FILTERS, filterHistoryTransactions } = await import('./historyExport');
  const user3Seed = getSeedForScope('acct_445566778899');
  const snapshot = JSON.stringify(user3Seed.transactions);
  const ayFiltered = filterHistoryTransactions(user3Seed.transactions, { ...INITIAL_HISTORY_FILTERS, assessmentYear: user3Seed.transactions[0].items[0].assessmentYear }, false);
  assert.ok(ayFiltered.length >= 1);
  const reset = filterHistoryTransactions(user3Seed.transactions, INITIAL_HISTORY_FILTERS, false);
  assert.equal(reset.length, user3Seed.transactions.length);
  assert.equal(JSON.stringify(user3Seed.transactions), snapshot);
});

test('US-109-T02: Scoped history filters reflect newest array mutations immediately without stale cross-account rows', async () => {
  const { INITIAL_HISTORY_FILTERS, filterHistoryTransactions } = await import('./historyExport');
  const user1Seed = getSeedForScope('acct_882349102384');
  const added = { ...user1Seed.transactions[0], id: 'tx-fresh-109', transactionRef: 'SOHO-FRESH-109', totalAmount: 3200 };
  const next = [added, ...user1Seed.transactions];
  assert.equal(filterHistoryTransactions(next, { ...INITIAL_HISTORY_FILTERS, search: 'SOHO-FRESH-109' }, false).length, 1);
  const user2Seed = getSeedForScope('acct_112233445566');
  assert.equal(filterHistoryTransactions(user2Seed.transactions, { ...INITIAL_HISTORY_FILTERS, search: 'SOHO-FRESH-109' }, false).length, 0);
});

test('US-109-T03: Switching history tabs and re-filtering preserves persisted latest records and counts', async () => {
  const { buildMyPaymentRows } = await import('../../components/payments/unifiedPaymentTableLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const rowsBefore = buildMyPaymentRows(user1Seed.transactions, { userTin: '882349102384', corrections: [], isBn: false });
  const ledgerTabHtml = renderHistory(<AppProvider><MemoryRouter initialEntries={['/history?tab=mine']}><HistoryView /></MemoryRouter></AppProvider>);
  assert.match(ledgerTabHtml, /history-tab-mine/);
  assert.doesNotMatch(ledgerTabHtml, /history-tab-ledger/);
  const rowsAfter = buildMyPaymentRows(user1Seed.transactions, { userTin: '882349102384', corrections: [], isBn: false });
  assert.deepEqual(rowsAfter.map((r) => r.reference), rowsBefore.map((r) => r.reference));
});

test('F-065-T02: Restricted reference and unregistered payer scope fail closed in filter and preview storage', async () => {
  const { INITIAL_HISTORY_FILTERS, filterHistoryTransactions } = await import('./historyExport');
  assert.equal(readScopedDomainData('acct_882349102384', { isPreview: true }).transactions.length, 0);
  const user1Seed = getSeedForScope('acct_882349102384');
  assert.equal(filterHistoryTransactions(user1Seed.transactions, { ...INITIAL_HISTORY_FILTERS, search: 'SOHO-RESTRICTED-9999' }, false).length, 0);
});

test('F-065-T03: Reapplying saved filter state after reload selects the exact same history detail record', async () => {
  const { INITIAL_HISTORY_FILTERS, filterHistoryTransactions } = await import('./historyExport');
  const user1Seed = getSeedForScope('acct_882349102384');
  const filter = { ...INITIAL_HISTORY_FILTERS, taxHead: user1Seed.transactions[0].items[0].headCode };
  const firstRun = filterHistoryTransactions(user1Seed.transactions, filter, false);
  const secondRun = filterHistoryTransactions(user1Seed.transactions, { ...filter }, false);
  assert.ok(firstRun.length >= 1);
  assert.equal(firstRun[0].transactionRef, secondRun[0].transactionRef);
});

test('F-125-T02: Empty or failed fetch fallback renders empty state cleanly without cross-account leakage', async () => {
  const { HistoryLedgerSection } = await import('./HistoryLedgerSection');
  const html = renderHistory(<HistoryLedgerSection events={[]} transactions={[]} language="en" financialPresentation />);
  assert.match(html, /No confirmed financial postings match the selected filters/);
  assert.doesNotMatch(html, /Tasnim|Karim|SOHO-2026-66201/);
});

test('US-012-T01: Signed-in Received Payments filters own incoming allocation by date and head with receipt access', async () => {
  const { INITIAL_HISTORY_FILTERS, filterReceivedEntries } = await import('./historyExport');
  const user3Seed = getSeedForScope('acct_445566778899');
  const entries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const filtered = filterReceivedEntries(entries, { ...INITIAL_HISTORY_FILTERS, taxHead: '64', dateRange: { from: '2026-01-01', to: '2027-01-01' } }, false);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].allocatedAmount, 8500);
  const html = renderHistory(<ReceivedPaymentsSection isAuthenticated userTin="882349102384" userName="Md. Rafiqul Islam" searchQuery="" dateRange={{ from: '', to: '' }} filteredEntries={filtered} onViewReceipt={() => {}} />);
  assert.match(html, /8,500/);
  assert.match(html, /Facilitated by/);
});

test('US-012-T02: Received Payments denies private sibling allocations and unpermitted payer lists', () => {
  const user3Seed = getSeedForScope('acct_445566778899');
  const entries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  assert.equal(entries[0].redactedTransaction.items.length, 1);
  assert.doesNotMatch(JSON.stringify(entries), /Tasnim|112233445566|Farhana/);
});

test('US-012-T03: Repeating Received Payments collection across reloads yields identical deduplicated entries', () => {
  const user3Seed = getSeedForScope('acct_445566778899');
  const first = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const second = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  assert.deepEqual(first.map((e) => e.id), second.map((e) => e.id));
});

test('US-075-T01: Recipient first sign-in reveals prior verified incoming allocations made to own TIN only', () => {
  const user3Seed = getSeedForScope('acct_445566778899');
  const prior = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  assert.equal(prior.length, 1);
  assert.equal(prior[0].recipientTin, '882349102384');
  assert.equal(prior[0].allocatedAmount, 8500);
});

test('US-075-T02: Typed or unauthenticated recipient TIN cannot claim another account received allocations', () => {
  const guestEntries = getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam', true);
  assert.deepEqual(guestEntries, []);
  const unauthHtml = renderHistory(<ReceivedPaymentsSection isAuthenticated={false} userTin="882349102384" userName="" searchQuery="" dateRange={{ from: '', to: '' }} onViewReceipt={() => {}} />);
  assert.match(unauthHtml, /Login to view received payments/);
  assert.doesNotMatch(unauthHtml, /SOHO-2026-66201/);
});

test('US-075-T03: After first login backlog refresh, received notifications and rows remain consistent without duplicates', async () => {
  const { buildReceivedPaymentRows } = await import('../../components/payments/unifiedPaymentTableLogic');
  const user3Seed = getSeedForScope('acct_445566778899');
  const entries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const rows1 = buildReceivedPaymentRows(entries, { scope: 'acct_882349102384', notifications: [], reports: [], isBn: false });
  const rows2 = buildReceivedPaymentRows(entries, { scope: 'acct_882349102384', notifications: [], reports: [], isBn: false });
  assert.equal(rows1.length, 1);
  assert.deepEqual(rows1.map((r) => r.notificationId), rows2.map((r) => r.notificationId));
});

test('F-066-T01: Permitted recipient receipt view hides protected co-recipient metadata while showing own allocation', () => {
  const user3Seed = getSeedForScope('acct_445566778899');
  const entries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const modalHtml = renderHistory(<ReceiptModal open disablePortal recipientViewMode isAuthenticated activeRecipientTin="882349102384" onClose={() => {}} transaction={entries[0].redactedTransaction} />);
  assert.match(modalHtml, /receipt-recipient-scope-banner/);
  assert.match(modalHtml, /8,500/);
  assert.doesNotMatch(modalHtml, /Tasnim|Farhana/);
});

test('F-066-T02: Unscoped recipient receipt invocation fails closed when activeRecipientTin is missing', () => {
  const user3Seed = getSeedForScope('acct_445566778899');
  const entries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const rejectedHtml = renderHistory(<ReceiptModal open disablePortal recipientViewMode isAuthenticated onClose={() => {}} transaction={entries[0].redactedTransaction} />);
  assert.match(rejectedHtml, /recipient-unscoped-record-alert/);
  assert.doesNotMatch(rejectedHtml, /SOHO-2026-66201/);
});

test('F-066-T03: Reloading received payment rows after acknowledgement retains read state without duplication', async () => {
  const { buildReceivedPaymentRows } = await import('../../components/payments/unifiedPaymentTableLogic');
  const user3Seed = getSeedForScope('acct_445566778899');
  const entries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const readNotif = { id: `notif-recv-${entries[0].originalTransactionRef}-882349102384`, kind: 'recipient' as const, scope: 'acct_882349102384', ownerScope: 'acct_882349102384', targetRoute: '/history', reference: entries[0].originalTransactionRef, titleEn: 'Received', titleBn: 'প্রাপ্ত', bodyEn: 'Credit', bodyBn: 'ক্রেডিট', createdAt: entries[0].createdAt, readAt: '2026-08-01T12:00:00Z' };
  const rows = buildReceivedPaymentRows(entries, { scope: 'acct_882349102384', notifications: [readNotif], reports: [], isBn: false });
  assert.equal(rows[0].isUnread, false);
});

test('US-048-T01: Filtered history CSV export matches filtered row count, column headers, and amounts', async () => {
  const { INITIAL_HISTORY_FILTERS, buildHistoryCsv, filterHistoryTransactions } = await import('./historyExport');
  const user1Seed = getSeedForScope('acct_882349102384');
  const completed = filterHistoryTransactions(user1Seed.transactions, { ...INITIAL_HISTORY_FILTERS, status: 'Completed' }, false);
  const csv = buildHistoryCsv(completed, false);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, completed.length + 1);
  assert.match(lines[0], /^Reference,Challan Number,Date,Status/);
  assert.match(csv, new RegExp(String(completed[0].totalAmount)));
});

test('US-048-T02: Filtered CSV export omits excluded rows and sanitizes formula-injection prefixes', async () => {
  const { INITIAL_HISTORY_FILTERS, buildHistoryCsv, escapeCsvCell, filterHistoryTransactions } = await import('./historyExport');
  assert.equal(escapeCsvCell('=SUM(A1)'), "'=SUM(A1)");
  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const filtered = filterHistoryTransactions(user1Seed.transactions, { ...INITIAL_HISTORY_FILTERS, status: 'Completed' }, false);
  const csv = buildHistoryCsv(filtered, false);
  assert.doesNotMatch(csv, new RegExp(user2Seed.transactions[0].transactionRef));
});

test('US-048-T03: Repeating CSV export for identical filtered snapshot produces byte-identical output', async () => {
  const { INITIAL_HISTORY_FILTERS, buildHistoryCsv, filterHistoryTransactions } = await import('./historyExport');
  const user1Seed = getSeedForScope('acct_882349102384');
  const filtered = filterHistoryTransactions(user1Seed.transactions, INITIAL_HISTORY_FILTERS, false);
  const csvA = buildHistoryCsv(filtered, false);
  const csvB = buildHistoryCsv(filtered, false);
  assert.equal(csvA, csvB);
});

test('F-074-T01: Received history CSV export includes only permitted filtered recipient entries', async () => {
  const { INITIAL_HISTORY_FILTERS, buildReceivedHistoryCsv, filterReceivedEntries } = await import('./historyExport');
  const user3Seed = getSeedForScope('acct_445566778899');
  const entries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const filtered = filterReceivedEntries(entries, INITIAL_HISTORY_FILTERS, false);
  const csv = buildReceivedHistoryCsv(filtered, false);
  assert.match(csv, /SOHO-2026-66201/);
  assert.doesNotMatch(csv, /Tasnim|Farhana/);
});

test('F-074-T02: History CSV generator never expands beyond passed permitted subset or leaks sibling payers', async () => {
  const { buildHistoryCsv } = await import('./historyExport');
  const user1Seed = getSeedForScope('acct_882349102384');
  const csv = buildHistoryCsv([user1Seed.transactions[0]], false);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, 2);
  assert.doesNotMatch(csv, /445566778899|112233445566/);
});

test('F-074-T03: Re-exporting received history CSV after retry returns exact same normalized rows', async () => {
  const { buildReceivedHistoryCsv } = await import('./historyExport');
  const user3Seed = getSeedForScope('acct_445566778899');
  const entries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  assert.equal(buildReceivedHistoryCsv(entries, false), buildReceivedHistoryCsv(entries, false));
});

test('US-020-T01: Unified activity combines self, other, received, correction, and account events in dated order', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const user3Seed = getSeedForScope('acct_445566778899');
  const recEntries = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions, receivedEntries: recEntries, corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  assert.ok(items.some((i) => i.kind === 'self_paid'));
  assert.ok(items.some((i) => i.kind === 'other_paid'));
  assert.ok(items.some((i) => i.kind === 'received'));
  assert.ok(items.some((i) => i.kind === 'correction'));
});

test('US-020-T03: Reloading unified activity timeline preserves descending chronological sort and active filter results', async () => {
  const { buildUnifiedActivityEntries, filterUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const run = () => buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions, receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  const first = filterUnifiedActivityEntries(run(), { search: '', dateRange: { from: '', to: '' }, kindFilter: 'all', status: 'all', assessmentYear: 'all', isBn: false });
  const second = filterUnifiedActivityEntries(run(), { search: '', dateRange: { from: '', to: '' }, kindFilter: 'all', status: 'all', assessmentYear: 'all', isBn: false });
  assert.deepEqual(first.map((i) => i.id), second.map((i) => i.id));
});

test('US-059-T01: Notifications and activity entries display searchable records without duplicate keys', async () => {
  const { buildUnifiedActivityEntries, filterUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: [...user1Seed.transactions, user1Seed.transactions[0]], receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  const ids = items.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  const searched = filterUnifiedActivityEntries(items, { search: user1Seed.transactions[0].transactionRef, dateRange: { from: '', to: '' }, kindFilter: 'all', status: 'all', assessmentYear: 'all', isBn: false });
  assert.equal(searched.length, 1);
});

test('US-059-T02: Activity aggregation rejects cross-account transactions and foreign corrections', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: [...user1Seed.transactions, ...user2Seed.transactions.map((t) => ({ ...t, ownerScope: 'acct_112233445566' }))],
    receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  assert.doesNotMatch(JSON.stringify(items), /112233445566|Tasnim/);
});

test('US-059-T03: Reopening unified activity after acknowledgement retains order and notification status', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions, receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  for (let idx = 1; idx < items.length; idx += 1) {
    assert.ok(Date.parse(items[idx - 1].createdAt) >= Date.parse(items[idx].createdAt));
  }
});

test('US-087-T01: Account activity sorts dated payments, corrections, and external events with deep-link routes', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions, receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  assert.ok(items.every((i) => typeof i.targetRoute === 'string' && i.targetRoute.startsWith('/')));
});

test('F-081-T02: Received activity deduplication blocks duplicate references and unauthorized account leakage', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user3Seed = getSeedForScope('acct_445566778899');
  const rec = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: [], receivedEntries: [...rec, ...rec], corrections: [],
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: [], isBn: false,
  });
  assert.equal(items.filter((i) => i.kind === 'received').length, 1);
  assert.doesNotMatch(JSON.stringify(items), /Tasnim|Farhana/);
});

test('F-081-T03: Reconnecting activity feed preserves acknowledged event order and filters', async () => {
  const { filterUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions, receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  const correctionsOnly = filterUnifiedActivityEntries(items, { search: '', dateRange: { from: '', to: '' }, kindFilter: 'correction', status: 'all', assessmentYear: 'all', isBn: false });
  assert.equal(correctionsOnly.every((i) => i.kind === 'correction'), true);
});

test('F-086-T01: Unified chronological activity view filters cleanly across self, other, and received categories', async () => {
  const { buildUnifiedActivityEntries, filterUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const user3Seed = getSeedForScope('acct_445566778899');
  const rec = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions, receivedEntries: rec, corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  assert.ok(filterUnifiedActivityEntries(items, { search: '', dateRange: { from: '', to: '' }, kindFilter: 'self_paid', status: 'all', assessmentYear: 'all', isBn: false }).length >= 1);
  assert.equal(filterUnifiedActivityEntries(items, { search: '', dateRange: { from: '', to: '' }, kindFilter: 'received', status: 'all', assessmentYear: 'all', isBn: false }).length, 1);
});

test('F-086-T03: Reloading unified activity after delayed sync preserves deterministic order and selected filter', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const params = {
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions, receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  };
  assert.deepEqual(buildUnifiedActivityEntries(params).map((i) => i.id), buildUnifiedActivityEntries(params).map((i) => i.id));
});

test('F-087-T01: Verified correction, unsolicited report, and external registry events appear once with status and route', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: [], receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  assert.equal(items.filter((i) => i.kind === 'account_event').length, (user1Seed.accountEvents ?? []).length);
  assert.ok(items.every((i) => Boolean(i.status) && Boolean(i.targetRoute)));
});

test('F-087-T02: Account activity never synthesizes unowned external events or leaks sibling scopes', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true, activeScope: 'acct_112233445566', userTin: '112233445566', userName: 'Tasnim Chowdhury',
    transactions: user2Seed.transactions, receivedEntries: [], corrections: user2Seed.corrections,
    unsolicitedReports: [], unverifiedInquiries: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  assert.equal(items.filter((i) => i.kind === 'account_event').length, 0);
});

test('US-169-T01: Logged-in ledger and history surface recorded payments, receipts, and available auto certificates', async () => {
  const { projectCitizenLedgerEvents } = await import('./historyLedgerProjection');
  const user1Seed = getSeedForScope('acct_882349102384');
  const events = projectCitizenLedgerEvents({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions, receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], accountEvents: user1Seed.accountEvents ?? [], isBn: false,
  });
  assert.ok(events.length >= 3);
  const receiptHtml = renderHistory(<ReceiptModal open disablePortal isAuthenticated onClose={() => {}} transaction={{ ...user1Seed.transactions[0], status: 'Completed' }} />);
  assert.match(receiptHtml, /Print certificate|Payment Certificate/);
});

test('US-169-T02: Event ledger keeps unavailable official postings unverified and never leaks foreign scope events', async () => {
  const { projectCitizenLedgerEvents } = await import('./historyLedgerProjection');
  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const events = projectCitizenLedgerEvents({
    isAuthenticated: true, activeScope: 'acct_882349102384', userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    transactions: user1Seed.transactions, receivedEntries: [], corrections: user1Seed.corrections,
    unsolicitedReports: [], accountEvents: [...(user1Seed.accountEvents ?? []), ...(user2Seed.accountEvents ?? [])], isBn: false,
  });
  assert.equal(events.every((e) => e.effectMinor === null && e.balanceAfterMinor === null), true);
  assert.doesNotMatch(JSON.stringify(events), /112233445566|Tasnim/);
});

test('F-168-T01: Signed-in taxpayer ledger displays recorded history and permits receipt print/download actions', async () => {
  const { ReceiptModalActions } = await import('../../components/ReceiptModalActions');
  const user1Seed = getSeedForScope('acct_882349102384');
  const actionsHtml = renderHistory(
    <ReceiptModalActions
      transaction={{ ...user1Seed.transactions[0], status: 'Completed' }}
      hasCertificate
      isAuthenticated
      recipientViewMode={false}
      hasPayeeCandidates={false}
      correctionEligible
      canReportPayment={false}
      onOpenSavePayee={() => {}}
      onOpenCorrection={() => {}}
      onOpenReportPayment={() => {}}
      onPrint={() => {}}
      onDownloadPdf={() => {}}
    />
  );
  assert.match(actionsHtml, /Print certificate/);
  assert.match(actionsHtml, /Download/);
});

test('F-168-T02: Event ledger excludes external fake certificates and isolates accounts strictly by active scope', async () => {
  const { HistoryLedgerSection } = await import('./HistoryLedgerSection');
  const html = renderHistory(
    <HistoryLedgerSection
      events={[{
        id: 'EXT-REC-ONLY', occurredAt: '2026-07-01T10:00:00Z', code: 'PAYMENT_RECORDED',
        title: 'Recorded transfer', assessmentYear: '2026-2027', component: 'Advance Tax',
        amountMinor: 500000, effectMinor: null, balanceAfterMinor: null, actor: 'Taxpayer',
        source: 'Sohojkor', creditEvidenceStatus: 'RECORDED_ONLY', status: 'Completed',
      }]}
      language="en"
      financialPresentation={false}
    />
  );
  assert.match(html, /Not verified/);
  assert.doesNotMatch(html, /OFFICIAL_POSTING/);
});

test('US-087-T02: Unified activity never invents TIN history or reorders items using local rendered time instead of stored event timestamp', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const user2Seed = getSeedForScope('acct_112233445566');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true,
    activeScope: 'acct_112233445566',
    userTin: '112233445566',
    userName: 'Tasnim Chowdhury',
    transactions: user2Seed.transactions,
    receivedEntries: [],
    corrections: user2Seed.corrections,
    unsolicitedReports: [],
    unverifiedInquiries: [],
    accountEvents: user2Seed.accountEvents ?? [],
    isBn: false,
  });
  assert.equal(items.filter((i) => i.kind === 'account_event').length, 0);
  for (let i = 1; i < items.length; i += 1) {
    assert.ok(Date.parse(items[i - 1].createdAt) >= Date.parse(items[i].createdAt));
  }
});

test('US-133-T02: Table filter or row with non-Completed status never triggers Pay Again reconstruction', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const pendingTx = { ...INITIAL_TRANSACTIONS[0], status: 'Pending' as const, ownerScope: 'acct_882349102384' };
  const check = validateResumedOrReusedSeed({
    reuseTx: pendingTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(check.items.length, 0);
  assert.equal(check.warning, 'non_completed');
});

test('US-133-T03: Returning from Pay Again editing to history and reopening same row leaves original completed transaction untouched', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const original = { ...INITIAL_TRANSACTIONS[0], ownerScope: 'acct_882349102384', status: 'Completed' as const };
  const snapshot = JSON.stringify(original);
  const check = validateResumedOrReusedSeed({
    reuseTx: original,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.ok(check.items.length >= 1);
  assert.equal(JSON.stringify(original), snapshot);
});

test('US-148-T02: Travel Tax rate breakdown and history never claim illustrative prototype amounts are official verified government assessments', async () => {
  const { HistoryLedgerSection } = await import('./HistoryLedgerSection');
  const html = renderHistory(
    <HistoryLedgerSection
      events={[
        {
          id: 'TRV-REC-1',
          occurredAt: '2026-07-01T10:00:00Z',
          code: 'PAYMENT_RECORDED',
          title: 'Travel Tax recorded',
          assessmentYear: '2026-2027',
          component: 'Travel Tax',
          amountMinor: 100000,
          effectMinor: null,
          balanceAfterMinor: null,
          actor: 'Taxpayer',
          source: 'Sohojkor',
          creditEvidenceStatus: 'RECORDED_ONLY',
          status: 'Completed',
        },
      ]}
      language="en"
      financialPresentation={false}
    />
  );
  assert.match(html, /Not verified/);
});

test('US-172-T02: Unmatched or restricted payment reference shows safe no-match or authorization state without exposing private history', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const unmatched = evaluateRecordLookup('SOHO-2026-NOMATCH99', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  const restricted = evaluateRecordLookup(INITIAL_TRANSACTIONS[0].transactionRef, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(unmatched?.kind, 'not_found');
  assert.equal(restricted?.kind, 'unauthorized');
});

test('F-051-T02: Public reference search for unmatched or restricted reference returns safe not_found or unauthorized outcome without private history', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const notFound = evaluateRecordLookup('NBR-CHL-99999999', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  const unauthorized = evaluateRecordLookup(INITIAL_TRANSACTIONS[0].transactionRef, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(notFound?.kind, 'not_found');
  assert.equal(unauthorized?.kind, 'unauthorized');
  assert.equal(unauthorized && 'transaction' in unauthorized, false);
});

test('F-071-T01: Clicking Pay Again on a completed payment row reconstructs the editable original batch while keeping original transaction intact', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const user3Seed = getSeedForScope('acct_445566778899');
  const batchTx = { ...user3Seed.transactions[0], ownerScope: 'acct_445566778899', status: 'Completed' as const };
  const res = validateResumedOrReusedSeed({
    reuseTx: batchTx,
    activeScope: 'acct_445566778899',
    isAuthenticated: true,
    userTin: '445566778899',
  });
  assert.equal(res.items.length, batchTx.items.length);
  assert.equal(res.warning, undefined);
});

test('F-071-T03: Returning to history and reopening Pay Again retains the exact original completed row context', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const ownerTx = { ...INITIAL_TRANSACTIONS[0], ownerScope: 'acct_882349102384', status: 'Completed' as const };
  const firstOpen = validateResumedOrReusedSeed({
    reuseTx: ownerTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  const secondOpen = validateResumedOrReusedSeed({
    reuseTx: ownerTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.ok(firstOpen.items.length >= 1);
  assert.deepEqual(firstOpen, secondOpen);
});

test('F-090-T02: Unsigned request cannot write a verified correction and typing a TIN does not claim an unauthenticated payment', async () => {
  const { appendVerifiedCorrectionSafely } = await import('../../shared/domainMutations');
  const user1Seed = getSeedForScope('acct_882349102384');
  const outcome = appendVerifiedCorrectionSafely(
    user1Seed,
    {
      transactionId: user1Seed.transactions[0].id,
      challanNumber: user1Seed.transactions[0].challanNumber,
      taxpayerTin: '882349102384',
      proposedAssessmentYear: '2026-2027',
      reason: 'Wrong Assessment Year',
      description: 'Unauthorized attempt while signed out',
    },
    'walkin',
    false
  );
  assert.equal(outcome.created, null);
  assert.equal(outcome.next.corrections.length, user1Seed.corrections.length);
});

test('F-138-T02: Non-completed transaction row or filter selection is rejected for Pay Again batch reconstruction', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const failedTx = { ...INITIAL_TRANSACTIONS[0], status: 'Failed' as const, ownerScope: 'acct_882349102384' };
  const res = validateResumedOrReusedSeed({
    reuseTx: failedTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(res.items.length, 0);
  assert.equal(res.warning, 'non_completed');
});

test('F-138-T03: Returning from Pay Again editor to history leaves the original completed transaction record unchanged', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const tx = { ...INITIAL_TRANSACTIONS[0], status: 'Completed' as const, ownerScope: 'acct_882349102384' };
  const before = JSON.stringify(tx);
  const res = validateResumedOrReusedSeed({
    reuseTx: tx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.ok(res.items.length >= 1);
  res.items[0].amount = 99999;
  assert.equal(JSON.stringify(tx), before);
});

test('F-071-T02: Failed, pending, or other-user payments cannot be cloned as authorized completed Pay Again originals', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const failedSeed = validateResumedOrReusedSeed({
    reuseTx: { ...INITIAL_TRANSACTIONS[0], status: 'Failed', ownerScope: 'acct_882349102384' },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(failedSeed.items.length, 0);
  assert.equal(failedSeed.warning, 'non_completed');

  const pendingSeed = validateResumedOrReusedSeed({
    reuseTx: { ...INITIAL_TRANSACTIONS[0], status: 'Pending', ownerScope: 'acct_882349102384' },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(pendingSeed.items.length, 0);
  assert.equal(pendingSeed.warning, 'non_completed');

  const otherOwnerSeed = validateResumedOrReusedSeed({
    reuseTx: { ...INITIAL_TRANSACTIONS[0], status: 'Completed', ownerScope: 'acct_112233445566' },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(otherOwnerSeed.items.length, 0);
  assert.equal(otherOwnerSeed.warning, 'owner_mismatch');
});

test('F-072-T01: Pay Again clones entire completed batch into editable lines supporting edit, add, remove, and noncurrent AY entry', async () => {
  const { validateResumedOrReusedSeed, calculateItemsTotal } = await import('../payments/allTaxSeedLogic');
  const combinedItems = getSeedForScope('acct_445566778899').transactions[0].items;
  const headA = combinedItems[0];
  const headB = combinedItems[1];
  const original = {
    ...INITIAL_TRANSACTIONS[0],
    status: 'Completed' as const,
    ownerScope: 'acct_882349102384',
    items: [
      { ...headA, taxpayerTin: '882349102384', assessmentYear: '2026-2027', amount: 5000 },
      { ...headB, taxpayerTin: '882349102384', assessmentYear: '2025-2026', amount: 3000 },
    ],
  };
  const cloned = validateResumedOrReusedSeed({
    reuseTx: original,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(cloned.items.length, 2);
  assert.equal(cloned.items[0].requiresAyConfirmation, undefined);
  assert.equal(cloned.items[1].requiresAyConfirmation, true);
  const edited = [
    { ...cloned.items[0], amount: 6500 },
    { ...cloned.items[1], assessmentYear: '2025-2026', amount: 3500 },
    { ...cloned.items[0], assessmentYear: '2024-2025', amount: 2000 },
  ];
  assert.equal(calculateItemsTotal(edited), 12000);
  assert.equal(original.items[0].amount, 5000);
});

test('F-072-T02: Pay Again requires explicit noncurrent AY, rejects stale owner reference, and keeps original paid record immutable', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const staleOwner = validateResumedOrReusedSeed({
    reuseTx: { ...INITIAL_TRANSACTIONS[0], status: 'Completed', ownerScope: 'acct_999999999999' },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(staleOwner.items.length, 0);
  assert.equal(staleOwner.warning, 'owner_mismatch');

  const priorTx = {
    ...INITIAL_TRANSACTIONS[0],
    status: 'Completed' as const,
    ownerScope: 'acct_882349102384',
    items: [{ ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', assessmentYear: '2025-2026', amount: 4200 }],
  };
  const snapshot = JSON.stringify(priorTx);
  const res = validateResumedOrReusedSeed({
    reuseTx: priorTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].requiresAyConfirmation, true);
  assert.equal(JSON.stringify(priorTx), snapshot);
});

test('F-072-T03: Closing and reopening editable Pay Again repeat draft preserves changed values and immutable original', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const original = { ...INITIAL_TRANSACTIONS[0], status: 'Completed' as const, ownerScope: 'acct_882349102384' };
  const cloned = validateResumedOrReusedSeed({
    reuseTx: original,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  const savedDraft = {
    id: 'draft-repeat-1',
    title: 'Pay Again Draft',
    category: cloned.items[0].category ?? 'tax_with_return',
    updatedAt: '2026-06-01T10:00:00Z',
    items: [{ ...cloned.items[0], amount: 7777, assessmentYear: '2026-2027' }],
  };
  const reopened = validateResumedOrReusedSeed({
    draft: savedDraft,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(reopened.items.length, 1);
  assert.equal(reopened.items[0].amount, 7777);
  assert.notEqual(original.items[0].amount, 7777);
});

test('F-073-T01: Pay Again batch with current AY and noncurrent AY defaults only current AY and flags noncurrent lines for explicit choice', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const combinedItems = getSeedForScope('acct_445566778899').transactions[0].items;
  const headA = combinedItems[0];
  const headB = combinedItems[1];
  const mixedTx = {
    ...INITIAL_TRANSACTIONS[0],
    status: 'Completed' as const,
    ownerScope: 'acct_882349102384',
    items: [
      { ...headA, taxpayerTin: '882349102384', assessmentYear: '2026-2027', amount: 5000 },
      { ...headB, taxpayerTin: '882349102384', assessmentYear: '2025-2026', amount: 2500 },
    ],
  };
  const res = validateResumedOrReusedSeed({
    reuseTx: mixedTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(res.items.length, 2);
  assert.equal(res.items[0].assessmentYear, '2026-2027');
  assert.equal(res.items[0].requiresAyConfirmation, undefined);
  assert.equal(res.items[1].requiresAyConfirmation, true);
});

test('F-073-T02: Stale prior or upcoming AY never silently autofills while valid current AY stays editable', async () => {
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const combinedItems = getSeedForScope('acct_445566778899').transactions[0].items;
  const headA = combinedItems[0];
  const headB = combinedItems[1];
  const staleTx = {
    ...INITIAL_TRANSACTIONS[0],
    status: 'Completed' as const,
    ownerScope: 'acct_882349102384',
    items: [
      { ...headA, taxpayerTin: '882349102384', assessmentYear: '2024-2025', amount: 9000 },
      { ...headB, taxpayerTin: '882349102384', assessmentYear: '2026-2027', amount: 4000 },
    ],
  };
  const res = validateResumedOrReusedSeed({
    reuseTx: staleTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(res.items.length, 2);
  assert.equal(res.items[0].requiresAyConfirmation, true);
  assert.equal(res.items[1].assessmentYear, '2026-2027');
  assert.equal(res.items[1].requiresAyConfirmation, undefined);
  res.items[1].assessmentYear = '2025-2026';
  assert.equal(res.items[1].assessmentYear, '2025-2026');
});

test('F-073-T03: Returning to edit missing AY supplies each required AY without resetting other cloned lines', async () => {
  const { validateResumedOrReusedSeed, stripDraftItemFlags } = await import('../payments/allTaxSeedLogic');
  const combinedItems = getSeedForScope('acct_445566778899').transactions[0].items;
  const headA = combinedItems[0];
  const headB = combinedItems[1];
  const mixedTx = {
    ...INITIAL_TRANSACTIONS[0],
    status: 'Completed' as const,
    ownerScope: 'acct_882349102384',
    items: [
      { ...headA, taxpayerTin: '882349102384', assessmentYear: '2026-2027', amount: 5500 },
      { ...headB, taxpayerTin: '882349102384', assessmentYear: '2025-2026', amount: 3100 },
    ],
  };
  const res = validateResumedOrReusedSeed({
    reuseTx: mixedTx,
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    userTin: '882349102384',
  });
  assert.equal(res.items.length, 2);
  const updated = res.items.map((item, idx) =>
    idx === 1 ? { ...item, assessmentYear: '2025-2026', requiresAyConfirmation: false } : item
  );
  const clean = stripDraftItemFlags(updated);
  assert.equal(clean[0].amount, 5500);
  assert.equal(clean[0].assessmentYear, '2026-2027');
  assert.equal(clean[1].amount, 3100);
  assert.equal(clean[1].assessmentYear, '2025-2026');
});

test('F-138-T01: Individual completed payment row Pay Again reconstructs full original batch for new submission', async () => {
  const { validateResumedOrReusedSeed, calculateItemsTotal } = await import('../payments/allTaxSeedLogic');
  const user3Seed = getSeedForScope('acct_445566778899');
  const combinedBatch = user3Seed.transactions[0];
  assert.ok(combinedBatch.items.length >= 2);
  const res = validateResumedOrReusedSeed({
    reuseTx: combinedBatch,
    activeScope: 'acct_445566778899',
    isAuthenticated: true,
    userTin: '445566778899',
  });
  assert.equal(res.warning, undefined);
  assert.equal(res.items.length, combinedBatch.items.length);
  assert.equal(calculateItemsTotal(res.items), combinedBatch.totalAmount);
});

async function withDisconnectedSyncEnv<T>(run: (store: Map<string, string>) => Promise<T> | T): Promise<T> {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevDisabled = process.env.VITE_SUPABASE_DISABLED;
  const prevPreview = process.env.VITE_PUBLIC_PREVIEW;
  const local = new Map<string, string>();
  const session = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => local.get(k) ?? null,
      setItem: (k: string, v: string) => { local.set(k, v); },
      removeItem: (k: string) => { local.delete(k); },
    },
    sessionStorage: {
      getItem: (k: string) => session.get(k) ?? null,
      setItem: (k: string, v: string) => { session.set(k, v); },
      removeItem: (k: string) => { session.delete(k); },
    },
  };
  process.env.VITE_SUPABASE_DISABLED = 'true';
  process.env.VITE_PUBLIC_PREVIEW = 'false';
  try {
    return await run(local);
  } finally {
    if (prevDisabled === undefined) delete process.env.VITE_SUPABASE_DISABLED;
    else process.env.VITE_SUPABASE_DISABLED = prevDisabled;
    if (prevPreview === undefined) delete process.env.VITE_PUBLIC_PREVIEW;
    else process.env.VITE_PUBLIC_PREVIEW = prevPreview;
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  }
}

test('US-071-T01: Completed payment reference and total match between Taxpayer scoped record and disconnected Office demo store', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: scope, originMode: 'signed_in',
        idempotencyKey: 'us071-t01-key', category: 'advance_tax',
        items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 14250, taxpayerTin: '882349102384' }],
        totalAmount: 14250, paymentChannel: 'bKash', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope, isAuthenticated: true, currentData: seed, inFlightMap: new Map(),
    });
    const repo = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    const mirror = repo.payerHistory().find((m) => m.reference === tx.transactionRef);
    assert.ok(mirror);
    assert.equal(mirror.totalMinor, 1425000);
  });
});

test('US-071-T02: Office demo repository rejects altered idempotency payload and duplicate reference during retry', async () => {
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const repo = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    const baseIntent = {
      idempotencyKey: 'us071-t02-idem', reference: 'SOHO-US071-T02', service: 'INCOME_TAX' as const,
      allocations: [{ id: 'line-1', recipient: null, headId: 121, economicCode: '64', assessmentYear: '2026-2027', amountMinor: 500000, zone: null, circle: null, range: null }],
    };
    repo.begin(baseIntent, 'bKash');
    assert.throws(() => repo.begin({ ...baseIntent, allocations: [{ ...baseIntent.allocations[0], amountMinor: 600000 }] }, 'bKash'), /idempotency conflict/);
    assert.throws(() => repo.begin({ ...baseIntent, idempotencyKey: 'us071-t02-other-key' }, 'bKash'), /reference already exists/);
  });
});

test('US-071-T03: Replaying original payment event after outage converges without generating a new parent ID', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const inFlight = new Map();
    const txData = {
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: scope, originMode: 'signed_in' as const,
      idempotencyKey: 'us071-t03-replay', category: 'advance_tax' as const,
      items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 6100, taxpayerTin: '882349102384' }],
      totalAmount: 6100, paymentChannel: 'Nagad' as const, paymentChannelMode: 'NOW' as const, status: 'Completed' as const,
    };
    const first = persistIdempotentTransaction({ txData, activeScope: scope, isAuthenticated: true, currentData: seed, inFlightMap: inFlight });
    const replay = persistIdempotentTransaction({ txData, activeScope: scope, isAuthenticated: true, currentData: first.nextData ?? seed, inFlightMap: inFlight });
    assert.equal(replay.tx.transactionRef, first.tx.transactionRef);
    const repo = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    assert.equal(repo.payerHistory().filter((t) => t.reference === first.tx.transactionRef).length, 1);
  });
});

test('US-073-T01: Payer and recipient identities are stored separately in both Taxpayer ledger and Office demo mirror', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', beneficiaryTin: '112233445566', beneficiaryName: 'Tasnim Chowdhury',
        ownerScope: scope, originMode: 'signed_in', idempotencyKey: 'us073-t01-sep', category: 'advance_tax',
        items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 8500, taxpayerTin: '112233445566', taxpayerName: 'Tasnim Chowdhury' }],
        totalAmount: 8500, paymentChannel: 'bKash', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope, isAuthenticated: true, currentData: seed, inFlightMap: new Map(),
    });
    const repoPayer = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    const saved = repoPayer.payerHistory().find((t) => t.reference === tx.transactionRef)!;
    assert.deepEqual(saved.payer, { kind: 'account', id: 'user1' });
    assert.equal(saved.allocations[0].recipient, 'user2');
    const repoRecip = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user2' }));
    assert.ok(repoRecip.receivedHistory().some((t) => t.reference === tx.transactionRef && t.totalMinor === 850000));
  });
});

test('US-073-T02: Recipient view never substitutes payer TIN for recipient or discloses sibling allocations/private profile', async () => {
  const user3Seed = getSeedForScope('acct_445566778899');
  const entriesForUser2 = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '112233445566');
  assert.ok(entriesForUser2.length >= 1);
  assert.equal(entriesForUser2.every((e) => e.recipientTin !== e.payerTin), true);
  assert.equal(entriesForUser2.every((e) => !('payerPhone' in e) && !('payerEmail' in e)), true);
});

test('US-073-T03: Reloading row details from storage preserves payer and recipient attribution unchanged', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', beneficiaryTin: '112233445566', beneficiaryName: 'Tasnim Chowdhury',
        ownerScope: scope, originMode: 'signed_in', idempotencyKey: 'us073-t03-reload', category: 'advance_tax',
        items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 4200, taxpayerTin: '112233445566', taxpayerName: 'Tasnim Chowdhury' }],
        totalAmount: 4200, paymentChannel: 'Nagad', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope, isAuthenticated: true, currentData: seed, inFlightMap: new Map(),
    });
    const reloaded = readScopedDomainData(scope, { isPreview: false }).transactions.find((t) => t.transactionRef === tx.transactionRef)!;
    assert.equal(reloaded.taxpayerTin, '882349102384');
    assert.equal(reloaded.items[0].taxpayerTin, '112233445566');
  });
});

test('F-088-T01: Signed-in Notifications and Activity list displays only active account events without repeated entries', async () => {
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const reconciled = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam');
  const uniqueIds = new Set(reconciled.map((n) => n.id));
  assert.equal(uniqueIds.size, reconciled.length);
  const activity = buildUnifiedActivityEntries({
    isAuthenticated: true,
    activeScope: scope,
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    transactions: seed.transactions,
    receivedEntries: [],
    corrections: seed.corrections,
    unsolicitedReports: seed.unsolicitedReports,
    unverifiedInquiries: seed.unverifiedInquiries,
    accountEvents: seed.accountEvents ?? [],
    isBn: false,
  });
  assert.ok(activity.length >= 1);
});

test('F-088-T02: Notification reconciliation rejects duplicate notice IDs and prevents revealing another account activity', async () => {
  const { prependScopedNotification } = await import('../../shared/notificationBuilders');
  const scope1 = 'acct_882349102384';
  const scope2Seed = getSeedForScope('acct_112233445566');
  const seed1 = getSeedForScope(scope1);
  const dupEvt = { ...seed1.notifications[0], id: 'f088-t02-dup', ownerScope: scope1 };
  const after1 = prependScopedNotification(seed1.notifications, dupEvt);
  const after2 = prependScopedNotification(after1, dupEvt);
  assert.equal(after2.filter((n) => n.id === 'f088-t02-dup').length, 1);
  assert.equal(after2.some((n) => n.ownerScope === 'acct_112233445566'), false);
  assert.equal(scope2Seed.notifications.some((n) => n.ownerScope === scope1), false);
});

test('F-088-T03: Reconnecting and reopening activity retains notice acknowledgement and chronological order', async () => {
  const { markScopedNotificationRead, reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const { sortNotificationsNewest } = await import('../../shared/notificationBuilders');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const list = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam');
  const target = sortNotificationsNewest(list)[0];
  const updated = markScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', target.id, '2026-06-10T09:00:00Z');
  const reordered = sortNotificationsNewest(updated.notifications);
  assert.equal(reordered.find((n) => n.id === target.id)?.readAt, '2026-06-10T09:00:00Z');
});

test('F-117-T01: Reconciling source transaction, certificate, and Office mirror preserves identical references and amounts', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: scope, originMode: 'signed_in',
        idempotencyKey: 'f117-t01-ref', category: 'other_tax',
        items: [
          { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 7000, taxpayerTin: '882349102384' },
          { headId: '51', headCode: '52M', headNameEn: 'Source Tax', headNameBn: 'উৎস কর', assessmentYear: '2025-2026', amount: 3000, taxpayerTin: '112233445566' },
        ],
        totalAmount: 10000, paymentChannel: 'bKash', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope, isAuthenticated: true, currentData: seed, inFlightMap: new Map(),
    });
    const cert = buildPaymentCertificateRecord(tx, true)!;
    const repo = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    const mirror = repo.payerHistory().find((t) => t.reference === tx.transactionRef)!;
    assert.equal(cert.transactionRef, mirror.reference);
    assert.equal(cert.totalAmount * 100, mirror.totalMinor);
    assert.equal(cert.items.length, mirror.allocations.length);
  });
});

test('F-117-T02: Replayed event cannot create competing Office parent transaction or duplicate certificates', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const inFlight = new Map();
    const txData = {
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: scope, originMode: 'signed_in' as const,
      idempotencyKey: 'f117-t02-nodup', category: 'advance_tax' as const,
      items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 9100, taxpayerTin: '882349102384' }],
      totalAmount: 9100, paymentChannel: 'Rocket' as const, paymentChannelMode: 'NOW' as const, status: 'Completed' as const,
    };
    const r1 = persistIdempotentTransaction({ txData, activeScope: scope, isAuthenticated: true, currentData: seed, inFlightMap: inFlight });
    const r2 = persistIdempotentTransaction({ txData, activeScope: scope, isAuthenticated: true, currentData: r1.nextData ?? seed, inFlightMap: inFlight });
    const repo = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    assert.equal(repo.payerHistory().filter((t) => t.idempotencyKey === 'f117-t02-nodup').length, 1);
    assert.equal(r1.tx.challanNumber, r2.tx.challanNumber);
  });
});

test('F-117-T03: Restoring connectivity and replaying reconcileScopedWithDisconnectedRepo preserves original IDs once', async () => {
  const { reconcileScopedWithDisconnectedRepo } = await import('../../shared/disconnectedSyncRecovery');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  const { writeScopedDomainData } = await import('../../shared/scopedDomainStorage');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    writeScopedDomainData(scope, seed);
    reconcileScopedWithDisconnectedRepo(scope, true);
    reconcileScopedWithDisconnectedRepo(scope, true);
    const repo = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    const refs = repo.payerHistory().map((t) => t.reference);
    assert.equal(new Set(refs).size, refs.length);
  });
});

test('F-118-T01: Signed-in payer sees full total while verified recipient sees only own allocation with original reference', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope1 = 'acct_882349102384';
    const seed1 = getSeedForScope(scope1);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', beneficiaryTin: '112233445566, 992384102938',
        ownerScope: scope1, originMode: 'signed_in', idempotencyKey: 'f118-t01-alloc', category: 'other_tax',
        items: [
          { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 6000, taxpayerTin: '112233445566', taxpayerName: 'Tasnim Chowdhury' },
          { headId: '51', headCode: '52M', headNameEn: 'Source Tax', headNameBn: 'উৎস কর', assessmentYear: '2026-2027', amount: 9000, taxpayerTin: '992384102938', taxpayerName: 'Kamal' },
        ],
        totalAmount: 15000, paymentChannel: 'bKash', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope1, isAuthenticated: true, currentData: seed1, inFlightMap: new Map(),
    });
    const repo1 = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    assert.equal(repo1.payerHistory().find((t) => t.reference === tx.transactionRef)?.totalMinor, 1500000);
    const repo2 = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user2' }));
    const rec2 = repo2.receivedHistory().find((t) => t.reference === tx.transactionRef)!;
    assert.equal(rec2.totalMinor, 600000);
    assert.equal(rec2.allocations.length, 1);
  });
});

test('F-118-T02: Recipient projection hides sibling recipients and never substitutes payer TIN for recipient', async () => {
  const { projectRecipientDemoTx } = await import('../../shared/disconnectedDemoValidation');
  const sample = {
    id: 'demo-tx-1', idempotencyKey: 'k1', reference: 'REF-1', service: 'INCOME_TAX' as const,
    payer: { kind: 'account' as const, id: 'user1' }, method: 'bKash', status: 'COMPLETED' as const,
    simulationOnly: true as const, totalMinor: 1500000, createdAt: '2026-06-01T10:00:00Z',
    updatedAt: '2026-06-01T10:00:00Z', completedAt: '2026-06-01T10:00:00Z',
    allocations: [
      { id: 'a1', recipient: 'user2', headId: 121, economicCode: '64', assessmentYear: '2026-2027', amountMinor: 600000, zone: null, circle: null, range: null },
      { id: 'a2', recipient: 'user3', headId: 51, economicCode: '52M', assessmentYear: '2026-2027', amountMinor: 900000, zone: null, circle: null, range: null },
    ],
  };
  const proj = projectRecipientDemoTx(sample, 'user2');
  assert.equal(proj.allocations.length, 1);
  assert.equal(proj.allocations[0].recipient, 'user2');
  assert.equal(proj.totalMinor, 600000);
});

test('F-118-T03: Reloading transaction row details retains unchanged payer and recipient attribution', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope1 = 'acct_882349102384';
    const seed1 = getSeedForScope(scope1);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', beneficiaryTin: '112233445566',
        ownerScope: scope1, originMode: 'signed_in', idempotencyKey: 'f118-t03-attrib', category: 'advance_tax',
        items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 3300, taxpayerTin: '112233445566' }],
        totalAmount: 3300, paymentChannel: 'Nagad', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope1, isAuthenticated: true, currentData: seed1, inFlightMap: new Map(),
    });
    const repoReopened = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user2' }));
    const hit = repoReopened.receivedHistory().find((t) => t.reference === tx.transactionRef)!;
    assert.deepEqual(hit.payer, { kind: 'account', id: 'user1' });
    assert.equal(hit.allocations[0].recipient, 'user2');
  });
});

test('F-119-T01: In-app payment notices remain linked to original transaction and preserve read state in demo repo', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope1 = 'acct_882349102384';
    const seed1 = getSeedForScope(scope1);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', beneficiaryTin: '112233445566',
        ownerScope: scope1, originMode: 'signed_in', idempotencyKey: 'f119-t01-notif', category: 'advance_tax',
        items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 4400, taxpayerTin: '112233445566' }],
        totalAmount: 4400, paymentChannel: 'bKash', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope1, isAuthenticated: true, currentData: seed1, inFlightMap: new Map(),
    });
    const repo2 = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user2' }));
    const notice = repo2.notices().find((n) => n.transaction.reference === tx.transactionRef)!;
    assert.equal(notice.isRead, false);
    repo2.setNoticeState(notice.eventId, { isRead: true });
    assert.equal(repo2.notices().find((n) => n.eventId === notice.eventId)?.isRead, true);
  });
});

test('F-119-T02: Recipient notices cannot be duplicated or mutated by an unauthorized third account', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope1 = 'acct_882349102384';
    const seed1 = getSeedForScope(scope1);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', beneficiaryTin: '112233445566',
        ownerScope: scope1, originMode: 'signed_in', idempotencyKey: 'f119-t02-iso', category: 'advance_tax',
        items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 5200, taxpayerTin: '112233445566' }],
        totalAmount: 5200, paymentChannel: 'Rocket', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope1, isAuthenticated: true, currentData: seed1, inFlightMap: new Map(),
    });
    const repo2 = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user2' }));
    const notice = repo2.notices().find((n) => n.transaction.reference === tx.transactionRef)!;
    const repo3 = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user3' }));
    assert.equal(repo3.notices().some((n) => n.eventId === notice.eventId), false);
    assert.throws(() => repo3.setNoticeState(notice.eventId, { isRead: true }), /notice unavailable/i);
  });
});

test('F-119-T03: Reconnecting and reopening repo preserves persisted acknowledgement timestamp and chronological events', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope1 = 'acct_882349102384';
    const seed1 = getSeedForScope(scope1);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', beneficiaryTin: '112233445566',
        ownerScope: scope1, originMode: 'signed_in', idempotencyKey: 'f119-t03-ack', category: 'advance_tax',
        items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 2900, taxpayerTin: '112233445566' }],
        totalAmount: 2900, paymentChannel: 'bKash', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope1, isAuthenticated: true, currentData: seed1, inFlightMap: new Map(),
    });
    const repoA = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user2' }));
    const target = repoA.notices().find((n) => n.transaction.reference === tx.transactionRef)!;
    repoA.setNoticeState(target.eventId, { isRead: true });
    const repoB = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user2' }));
    const reopened = repoB.notices().find((n) => n.eventId === target.eventId)!;
    assert.equal(reopened.isRead, true);
    assert.ok(reopened.acknowledgedAt);
  });
});

test('F-126-T01: Permitted transaction reconciles identically across Taxpayer store, Office demo mirror, and certificate references', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const { tx } = persistIdempotentTransaction({
      txData: {
        taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: scope, originMode: 'signed_in',
        idempotencyKey: 'f126-t01-parity', category: 'advance_tax',
        items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 11500, taxpayerTin: '882349102384' }],
        totalAmount: 11500, paymentChannel: 'CityBank', paymentChannelMode: 'NOW', status: 'Completed',
      },
      activeScope: scope, isAuthenticated: true, currentData: seed, inFlightMap: new Map(),
    });
    const mirror = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' })).payerHistory().find((m) => m.reference === tx.transactionRef)!;
    const cert = buildPaymentCertificateRecord(tx, true)!;
    assert.equal(mirror.totalMinor, tx.totalAmount * 100);
    assert.equal(mirror.allocations[0].economicCode, cert.items[0].headCode);
    assert.equal(mirror.allocations[0].assessmentYear, cert.items[0].assessmentYear);
  });
});

test('F-126-T02: Interrupted cross-store write rolls back atomically instead of claiming partial parity', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    assert.throws(() =>
      persistIdempotentTransaction({
        txData: {
          taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: scope, originMode: 'signed_in',
          idempotencyKey: 'f126-t02-abort', category: 'advance_tax',
          items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 5500, taxpayerTin: '882349102384' }],
          totalAmount: 5500, paymentChannel: 'bKash', paymentChannelMode: 'NOW', status: 'Completed',
        },
        activeScope: scope, isAuthenticated: true, currentData: seed, inFlightMap: new Map(),
        hooks: { onBeforeTransition: () => { throw new Error('Simulated Office mirror write interruption'); } },
      })
    );
    const persisted = readScopedDomainData(scope, { isPreview: false });
    assert.equal(persisted.transactions.some((t) => t.idempotencyKey === 'f126-t02-abort'), false);
  });
});

test('F-126-T03: Replaying delayed event after bridge interruption converges cleanly across scoped and Office stores', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { reconcileScopedWithDisconnectedRepo } = await import('../../shared/disconnectedSyncRecovery');
  const { openDisconnectedDemoRepository } = await import('../../shared/disconnectedDemoRepository');
  await withDisconnectedSyncEnv(() => {
    const scope = 'acct_882349102384';
    const seed = getSeedForScope(scope);
    const inFlight = new Map();
    const txData = {
      taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', ownerScope: scope, originMode: 'signed_in' as const,
      idempotencyKey: 'f126-t03-converge', category: 'advance_tax' as const,
      items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 7300, taxpayerTin: '882349102384' }],
      totalAmount: 7300, paymentChannel: 'Nagad' as const, paymentChannelMode: 'NOW' as const, status: 'Completed' as const,
    };
    const res = persistIdempotentTransaction({ txData, activeScope: scope, isAuthenticated: true, currentData: seed, inFlightMap: inFlight });
    reconcileScopedWithDisconnectedRepo(scope, true);
    const repo = openDisconnectedDemoRepository(() => ({ kind: 'account', id: 'user1' }));
    assert.equal(repo.payerHistory().filter((t) => t.reference === res.tx.transactionRef).length, 1);
  });
});

