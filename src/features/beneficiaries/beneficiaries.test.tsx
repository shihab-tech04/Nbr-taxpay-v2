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
import { INITIAL_BENEFICIARIES, INITIAL_BENEFICIARY_LISTS, INITIAL_TRANSACTIONS } from '../../shared/mockData';
import { bulkDeleteBeneficiariesInDomain, bulkMoveBeneficiariesInDomain, createListInDomain, deleteListFromDomain, MAX_BENEFICIARY_LISTS } from '../../shared/domainMutations';
import { getSeedForScope } from '../../shared/scopedDomainSeeds';
import type { Beneficiary, PaymentTransaction } from '../../types/tax';
import {
  APPROVED_RELATIONSHIPS,
  formatBeneficiaryDisplayName,
  formatBeneficiaryDisplayTag,
  getBeneficiaryTimelineEntries,
  resolveBeneficiaryTagKey,
  validateBeneficiaryInput,
} from './beneficiaryLogic';
import { BeneficiariesView } from './BeneficiariesView';

function renderWithProviders(node: React.ReactElement): string {
  void i18n.changeLanguage('en');
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>{node}</AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

test('beneficiaryLogic allows optional name, requires 12-digit TIN + relationship, Others 1-80 chars, and BN errors', () => {
  assert.equal(APPROVED_RELATIONSHIPS.length, 9);

  // Optional blank name passes when TIN and relationship are valid
  const optionalNameValid = validateBeneficiaryInput(
    { name: '', tin: '551122334455', relationship: 'Mother' },
    INITIAL_BENEFICIARIES
  );
  assert.deepEqual(optionalNameValid, {});

  const nameless: Beneficiary = {
    id: 'b-noname', name: '', tin: '551122334455', relationship: 'Mother', createdAt: '2026-01-01',
  };
  assert.equal(formatBeneficiaryDisplayName(nameless, (k) => k), 'mother (551122334455)');

  // Empty relationship rejected (no default relationship fallback)
  const emptyRel = validateBeneficiaryInput(
    { name: 'Partner A', tin: '551122334455', relationship: '' },
    INITIAL_BENEFICIARIES
  );
  assert.ok(emptyRel.relationship);

  // Empty Others note rejected (EN & BN) and >80 chars rejected without truncation
  const emptyNote = validateBeneficiaryInput(
    { name: 'Partner A', tin: '551122334455', relationship: 'Others', relationshipNote: '' },
    INITIAL_BENEFICIARIES,
    undefined,
    'bn'
  );
  assert.match(emptyNote.relationshipNote ?? '', /১–৮০/);

  const overlongNote = validateBeneficiaryInput(
    { name: 'Partner A', tin: '551122334455', relationship: 'Others', relationshipNote: 'A'.repeat(81) },
    INITIAL_BENEFICIARIES
  );
  assert.ok(overlongNote.relationshipNote);

  const exact80Note = validateBeneficiaryInput(
    { name: 'Partner A', tin: '551122334455', relationship: 'Others', relationshipNote: `  ${'A'.repeat(80)}  ` },
    INITIAL_BENEFICIARIES
  );
  assert.deepEqual(exact80Note, {});

  // Duplicate built-in relationship label rejected in Others
  const dupStandard = validateBeneficiaryInput(
    { name: 'Partner A', tin: '551122334455', relationship: 'Others', relationshipNote: 'Father' },
    INITIAL_BENEFICIARIES
  );
  assert.ok(dupStandard.relationshipNote);

  // Valid 1-80 char Others note & empty optional phone accepted
  const validOthers = validateBeneficiaryInput(
    { name: 'Partner A', tin: '551122334455', relationship: 'Others', relationshipNote: 'Auditor', phone: '' },
    INITIAL_BENEFICIARIES
  );
  assert.deepEqual(validOthers, {});

  // Format finalTag omits redundant 'Others'
  const b: Beneficiary = {
    id: 'b-x', name: 'Partner A', tin: '551122334455', relationship: 'Others', relationshipNote: 'Auditor', createdAt: '2026-01-01',
  };
  assert.equal(formatBeneficiaryDisplayTag(b, (k) => k), 'Auditor');

  // Duplicate TIN rejected for create, allowed for self-edit
  const dupTin = validateBeneficiaryInput(
    { name: '', tin: INITIAL_BENEFICIARIES[0].tin, relationship: 'Mother' },
    INITIAL_BENEFICIARIES
  );
  assert.ok(dupTin.tin);
  const selfEdit = validateBeneficiaryInput(
    { name: 'Mrs. Fatema Begum', tin: INITIAL_BENEFICIARIES[0].tin, relationship: 'Mother' },
    INITIAL_BENEFICIARIES,
    INITIAL_BENEFICIARIES[0].id
  );
  assert.deepEqual(selfEdit, {});
});

test('domainMutations support safe list deletion transfer, bulk move, and bulk delete', () => {
  const seed = getSeedForScope('acct_882349102384');
  const blocked = deleteListFromDomain(seed, INITIAL_BENEFICIARY_LISTS[0].id);
  assert.equal(blocked.deleted, false);

  const moved = bulkMoveBeneficiariesInDomain(seed, [INITIAL_BENEFICIARIES[0].id], INITIAL_BENEFICIARY_LISTS[2].id);
  assert.equal(moved.movedCount, 1);
  assert.equal(moved.next.beneficiaries.find((b) => b.id === INITIAL_BENEFICIARIES[0].id)?.listId, INITIAL_BENEFICIARY_LISTS[2].id);

  const deleted = bulkDeleteBeneficiariesInDomain(moved.next, [INITIAL_BENEFICIARIES[0].id, INITIAL_BENEFICIARIES[1].id]);
  assert.equal(deleted.removedCount, 2);
  assert.equal(deleted.next.beneficiaries.length, seed.beneficiaries.length - 2);

  // F-134: enforce maximum of 5 beneficiary lists and duplicate name guard
  assert.equal(MAX_BENEFICIARY_LISTS, 5);
  const threeListSeed = { ...seed, beneficiaryLists: seed.beneficiaryLists.slice(0, 3) };
  const dupListRes = createListInDomain(threeListSeed, `  ${threeListSeed.beneficiaryLists[0].name.toUpperCase()} `);
  assert.equal(dupListRes.created, null);
  const l4 = createListInDomain(threeListSeed, 'Tax Advisors');
  assert.ok(l4.created);
  const l5 = createListInDomain(l4.next, 'Corporate Payees');
  assert.ok(l5.created);
  assert.equal(l5.next.beneficiaryLists.length, 5);
  const l6Blocked = createListInDomain(l5.next, 'Sixth List Blocked');
  assert.equal(l6Blocked.created, null);
  assert.equal(l6Blocked.next.beneficiaryLists.length, 5);
});

test('getBeneficiaryTimelineEntries enforces ownerScope isolation, metadata, and item-level allocation sums', () => {
  const combinedTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-comb-1',
    transactionRef: 'SOHO-COMB-1',
    ownerScope: 'acct_882349102384',
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', amount: 10000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', assessmentYear: '2026-2027', amount: 4500 },
    ],
    totalAmount: 14500,
  };
  const otherOwnerTx: PaymentTransaction = {
    ...combinedTx,
    id: 'tx-other-owner',
    ownerScope: 'acct_112233445566',
  };

  const entries = getBeneficiaryTimelineEntries([combinedTx, otherOwnerTx], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].allocatedAmount, 4500);
  assert.equal(entries[0].transaction.totalAmount, 14500);
  assert.equal(entries[0].isCombinedBatch, true);
  assert.equal(entries[0].tagKey, 'rel:Mother');
  assert.deepEqual(entries[0].headCodes, ['74']);
  assert.deepEqual(entries[0].assessmentYears, ['2026-2027']);
  assert.equal(entries[0].transaction.transactionRef, 'SOHO-COMB-1');

  const customTagBen: Beneficiary = {
    id: 'b-cust', name: '', tin: '551122334455', relationship: 'Others', relationshipNote: 'Business Partner', createdAt: '2026-01-01',
  };
  assert.equal(resolveBeneficiaryTagKey(customTagBen), 'custom:Business Partner');
  const giftLocalized = getBeneficiaryTimelineEntries(
    [{
      ...INITIAL_TRANSACTIONS[1],
      ownerScope: 'acct_882349102384',
      beneficiaryTin: '992384102938',
      giftDetails: {
        donorTin: '882349102384', donorName: 'Md. Rafiqul Islam', doneeTin: '992384102938', doneeName: 'Mrs. Fatema Begum',
        relationship: 'Mother', relationshipTag: 'Mother', giftValue: 50000, giftDate: '2026-04-10', description: 'Gift',
        estimatedTax: 1500, creditAttributionRole: 'donor', throughName: 'Mrs. Fatema Begum', throughTin: '992384102938',
        onBehalfOfName: 'Md. Rafiqul Islam', onBehalfOfTin: '882349102384',
      },
    }],
    'acct_882349102384',
    INITIAL_BENEFICIARIES[0],
    (k) => (k === 'mother' ? 'মাতা' : k)
  );
  assert.equal(giftLocalized[0].tagKey, 'rel:Mother');
  assert.equal(giftLocalized[0].tagLabel, 'মাতা');

  // Cycle 22 Part A: prohibit whole-batch fallback on mixed/ambiguous or unreconciled batches
  const mixedForeignBatch: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-mixed-no-fallback',
    transactionRef: 'SOHO-MIX-NF',
    ownerScope: 'acct_882349102384',
    beneficiaryTin: '992384102938',
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', amount: 10000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '112233445566', amount: 6000 },
    ],
    totalAmount: 16000,
  };
  const unreconciledTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-unreconciled',
    transactionRef: 'SOHO-UNREC-1',
    ownerScope: 'acct_882349102384',
    items: [{ ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 4000 }],
    totalAmount: 10000,
  };
  const commaJoinedNoItemTin: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-comma-ambig',
    transactionRef: 'SOHO-COMMA-1',
    ownerScope: 'acct_882349102384',
    beneficiaryTin: '992384102938, 773492019283',
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: undefined, amount: 3000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: undefined, amount: 7000 },
    ],
    totalAmount: 10000,
  };
  const legacySingleRecipient: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-legacy-single',
    transactionRef: 'SOHO-LEG-1',
    ownerScope: 'acct_882349102384',
    beneficiaryTin: '992384102938',
    beneficiaryName: 'Mrs. Fatema Begum',
    items: [{ ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: undefined, taxpayerName: undefined, amount: 5500 }],
    totalAmount: 5500,
  };
  const partAEntries = getBeneficiaryTimelineEntries(
    [mixedForeignBatch, unreconciledTx, commaJoinedNoItemTin, legacySingleRecipient],
    'acct_882349102384',
    INITIAL_BENEFICIARIES[0]
  );
  assert.equal(partAEntries.length, 1);
  assert.equal(partAEntries[0].transaction.transactionRef, 'SOHO-LEG-1');
  assert.equal(partAEntries[0].allocatedAmount, 5500);
});

test('BeneficiariesView, BeneficiaryForm, BeneficiaryListManager, BeneficiaryBulkBar, BeneficiariesTable, and Timeline components render cleanly', async () => {
  const { BeneficiariesTable } = await import('./components/BeneficiariesTable');
  const { BeneficiaryForm } = await import('./components/BeneficiaryForm');
  const { BeneficiaryListManager } = await import('./components/BeneficiaryListManager');
  const { BeneficiaryBulkBar } = await import('./components/BeneficiaryBulkBar');
  const { BeneficiaryTimelineHeader } = await import('./components/BeneficiaryTimelineHeader');
  const { BeneficiaryTimelineFilters } = await import('./components/BeneficiaryTimelineFilters');

  assert.equal(INITIAL_BENEFICIARY_LISTS.length, 5);
  assert.deepEqual(
    INITIAL_BENEFICIARY_LISTS.map((l) => l.name),
    ['Corporate Clients', 'Friends', 'Other Contacts', 'Parents & Siblings', 'Spouse & Children']
  );
  const viewHtml = renderWithProviders(
    <AppProvider>
      <MemoryRouter initialEntries={['/beneficiaries']}>
        <BeneficiariesView />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(viewHtml, /data-testid="beneficiary-list-filters"/);
  assert.match(viewHtml, /data-testid="beneficiary-filter-trigger"/);
  assert.doesNotMatch(viewHtml, /\b(Excel|CSV|XLSX|Import\s+Excel|Export\s+Excel|Export\s+CSV)\b/i);

  const formHtml = renderWithProviders(
    <BeneficiaryForm name="" tin="" relationship="" relationshipNote="" listId="" lists={INITIAL_BENEFICIARY_LISTS} phone="" errors={{}} onChangeName={() => {}} onChangeTin={() => {}} onChangeRelationship={() => {}} onChangeRelationshipNote={() => {}} onChangeListId={() => {}} onChangePhone={() => {}} onSubmit={() => {}} />
  );
  assert.match(formHtml, /-- Select Relationship --/);
  assert.doesNotMatch(formHtml, /maxlength="80"/i);

  const listHtml = renderWithProviders(
    <BeneficiaryListManager lists={INITIAL_BENEFICIARY_LISTS} beneficiaries={INITIAL_BENEFICIARIES} selectedListId="all" onSelectList={() => {}} onCreateList={() => null} onRenameList={() => {}} onDeleteList={() => false} />
  );
  assert.match(listHtml, /Filter: All Lists \(3\)/);
  const fullLists = Array.from({ length: MAX_BENEFICIARY_LISTS }, (_, idx) => ({ id: `bl-${idx}`, name: `List ${idx + 1}`, createdAt: '2026-01-01' }));
  const cappedListHtml = renderWithProviders(
    <BeneficiaryListManager lists={fullLists} beneficiaries={INITIAL_BENEFICIARIES} selectedListId="all" onSelectList={() => {}} onCreateList={() => null} onRenameList={() => {}} onDeleteList={() => false} />
  );
  assert.match(cappedListHtml, /Lists used: 5 \/ 5/);
  assert.match(cappedListHtml, /Limit reached/);

  const bulkHtml = renderWithProviders(
    <BeneficiaryBulkBar selectedCount={2} lists={INITIAL_BENEFICIARY_LISTS} onClearSelection={() => {}} onConfirmMove={() => {}} onConfirmDelete={() => {}} />
  );
  assert.match(bulkHtml, /data-testid="beneficiary-bulk-bar"/);

  const tableHtml = renderWithProviders(
    <BeneficiariesTable
      beneficiaries={INITIAL_BENEFICIARIES} lists={INITIAL_BENEFICIARY_LISTS} selectedIds={[INITIAL_BENEFICIARIES[0].id]}
      onToggleSelect={() => {}} onToggleSelectAll={() => {}} onMakePayment={() => {}} onViewTimeline={() => {}} onRequestEdit={() => {}} onRequestDelete={() => {}}
    />
  );
  assert.match(tableHtml, /Mrs\. Fatema Begum · Mother/);
  assert.match(tableHtml, />992384102938</);
  assert.doesNotMatch(tableHtml, /TIN:\s*992384102938/);
  assert.doesNotMatch(tableHtml, /\b(Excel|CSV|XLSX|Import\s+Excel|Export\s+Excel|Export\s+CSV)\b/i);

  const entries = getBeneficiaryTimelineEntries(INITIAL_TRANSACTIONS, 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  const tlHeaderHtml = renderWithProviders(
    <BeneficiaryTimelineHeader
      beneficiary={INITIAL_BENEFICIARIES[0]} tagLabel="Mother" lists={INITIAL_BENEFICIARY_LISTS}
      totalEntries={entries.length} filteredTotalPaid={12500} allTotalPaid={12500} hasActiveFilters={false}
      latestCompletedEntry={entries[0]} onViewReceipt={() => {}}
    />
  );
  assert.match(tlHeaderHtml, /beneficiary-profile-summary/);
  assert.match(tlHeaderHtml, /Mrs\. Fatema Begum · Mother/);
  assert.match(tlHeaderHtml, /12,500/);

  const tlFilterHtml = renderWithProviders(
    <BeneficiaryTimelineFilters
      tagFilter="rel:Mother" headFilter="all" ayFilter="all" dateRange={{ from: '', to: '' }}
      tagOptions={[{ value: 'rel:Mother', label: 'Mother' }]} headOptions={entries[0].heads} ayOptions={['2025-2026']} hasActiveFilters
      onChangeTag={() => {}} onChangeHead={() => {}} onChangeAy={() => {}} onChangeDateRange={() => {}} onResetFilters={() => {}}
    />
  );
  assert.match(tlFilterHtml, /beneficiary-timeline-reset-filters/);

  const unnamedHeaderHtml = renderWithProviders(
    <BeneficiaryTimelineHeader
      beneficiary={{ id: 'b-un', name: '', tin: '551122334455', relationship: 'Others', relationshipNote: 'Auditor', createdAt: '2026-01-01' }}
      tagLabel="Auditor" lists={INITIAL_BENEFICIARY_LISTS}
      totalEntries={0} filteredTotalPaid={0} allTotalPaid={0} hasActiveFilters={false}
      latestCompletedEntry={null} onViewReceipt={() => {}}
    />
  );
  assert.match(unnamedHeaderHtml, />Auditor</);
  assert.match(unnamedHeaderHtml, />551122334455</);
  assert.doesNotMatch(unnamedHeaderHtml, /TIN:\s*551122334455/);
});

test('US-013/052/053/125 & US-101/122: BeneficiariesToolbar, Edit-Delete dialog, AllTax list filter, and Dashboard metrics/isolation render cleanly', async () => {
  const { BeneficiariesToolbar } = await import('./components/BeneficiariesToolbar');
  const { BeneficiaryFormDialog } = await import('./components/BeneficiaryFormDialog');
  const { AllTaxOwnAndSavedTaxpayers } = await import('../payments/components/AllTaxOwnAndSavedTaxpayers');
  const { DashboardMetrics } = await import('../dashboard/components/DashboardMetrics');
  const { DashboardCorrectionSummary } = await import('../dashboard/components/DashboardCorrectionSummary');
  const { DashboardView } = await import('../dashboard/DashboardView');

  const toolbarHtml = renderWithProviders(
    <BeneficiariesToolbar
      lists={INITIAL_BENEFICIARY_LISTS} beneficiaries={INITIAL_BENEFICIARIES}
      selectedListId="all" selectedTagKey="rel:Mother" tagOptions={[{ value: 'rel:Mother', label: 'Mother' }]}
      search="Fatema" onSelectList={() => {}} onCreateList={() => null} onRenameList={() => {}}
      onDeleteList={() => false} onSelectTagKey={() => {}} onChangeSearch={() => {}} onResetAll={() => {}}
    />
  );
  assert.match(toolbarHtml, /data-testid="beneficiaries-shared-toolbar"/);
  assert.match(toolbarHtml, /data-testid="beneficiary-tag-filter"/);
  assert.match(toolbarHtml, /data-testid="beneficiaries-reset-filters-btn"/);

  const editDialogHtml = renderWithProviders(
    <BeneficiaryFormDialog
      open disablePortal editingTarget={INITIAL_BENEFICIARIES[0]} isDirty={false}
      name={INITIAL_BENEFICIARIES[0].name} tin={INITIAL_BENEFICIARIES[0].tin}
      relationship={INITIAL_BENEFICIARIES[0].relationship} relationshipNote=""
      listId={INITIAL_BENEFICIARIES[0].listId ?? ''} lists={INITIAL_BENEFICIARY_LISTS} phone="" errors={{}}
      onClose={() => {}} onRequestDelete={() => {}} onChangeName={() => {}} onChangeTin={() => {}}
      onChangeRelationship={() => {}} onChangeRelationshipNote={() => {}} onChangeListId={() => {}}
      onChangePhone={() => {}} onSubmit={() => {}}
    />
  );
  assert.match(editDialogHtml, /data-testid="edit-beneficiary-delete-btn"/);

  const allTaxSavedHtml = renderWithProviders(
    <AllTaxOwnAndSavedTaxpayers
      userTin="882349102384" userName="Md. Rafiqul Islam" userCircle="Circle-042" userTaxpayerType="Individual"
      beneficiaries={INITIAL_BENEFICIARIES} beneficiaryLists={INITIAL_BENEFICIARY_LISTS} selectedTaxpayers={[]}
      onAddSelf={() => {}} onToggleBeneficiary={() => {}} onToggleAllBeneficiaries={() => {}}
      onRequestRemoveTaxpayer={() => {}} onManageBeneficiaries={() => {}}
    />
  );
  assert.match(allTaxSavedHtml, /data-testid="alltax-beneficiary-list-filter"/);
  assert.match(allTaxSavedHtml, /data-testid="facilitation-select-all-beneficiaries"/);
  assert.match(allTaxSavedHtml, /single-select for Tax with Return, or multi-select for Other Tax/);
  assert.doesNotMatch(allTaxSavedHtml, /\b(Excel|CSV|XLSX)\b/i);

  // US-101/122: Signed-out DashboardView isolates private figures & Dashboard metrics/follow-ups localize cleanly
  const signedOutDashHtml = renderWithProviders(
    <AppProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <DashboardView />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(signedOutDashHtml, /Sign in to view your account dashboard/);
  assert.doesNotMatch(signedOutDashHtml, /SOHO-2026-98124|Md\. Rafiqul Islam/);

  const metricsEnHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics totalPaid={31000} completedChallansCount={2} draftsCount={1} beneficiariesCount={4} />
    </MemoryRouter>
  );
  assert.match(metricsEnHtml, /Across 2 sample challans/);
  assert.match(metricsEnHtml, /Illustrative family and client records/);

  await i18n.changeLanguage('bn');
  const metricsBnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <DashboardMetrics totalPaid={31000} completedChallansCount={2} draftsCount={1} beneficiariesCount={4} />
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(metricsBnHtml, /মোট 2টি সম্পন্ন নমুনা চালান/);
  assert.match(metricsBnHtml, /সংরক্ষিত পরিবার ও ক্লায়েন্ট প্রাপক/);
  await i18n.changeLanguage('en');

  const user1Seed = getSeedForScope('acct_882349102384');
  const summaryHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardCorrectionSummary
        corrections={user1Seed.corrections}
        unsolicitedReports={user1Seed.unsolicitedReports}
        accountEvents={user1Seed.accountEvents}
        drafts={user1Seed.drafts}
        eligibleWalkInTxs={[INITIAL_TRANSACTIONS[0]]}
      />
    </MemoryRouter>
  );
  assert.match(summaryHtml, /data-testid="dashboard-follow-ups"/);
  assert.match(summaryHtml, /followup-continue-guest-/);
  assert.match(summaryHtml, /followup-continue-corr-/);
  assert.match(summaryHtml, /followup-continue-draft-/);

  // §24.16: AY-scoped dashboard metrics separate self, others, and received totals in integer paisa
  const {
    collectDashboardAssessmentYears,
    computeDashboardMetricsForYear,
    normalizeAssessmentYear,
  } = await import('../dashboard/dashboardMetricsLogic');
  assert.equal(normalizeAssessmentYear('2026–27'), '2026-2027');

  const years = collectDashboardAssessmentYears(user1Seed.transactions, [], 'acct_882349102384');
  assert.ok(years.includes('2026-2027'));

  const mixedAyTxs = [
    {
      ...user1Seed.transactions[0],
      id: 'tx-dash-self',
      status: 'Completed' as const,
      ownerScope: 'acct_882349102384',
      taxpayerTin: '882349102384',
      beneficiaryTin: undefined,
      items: [{ ...user1Seed.transactions[0].items[0], assessmentYear: '2026-27', taxpayerTin: '882349102384', amount: 12000 }],
      totalAmount: 12000,
    },
    {
      ...user1Seed.transactions[0],
      id: 'tx-dash-other',
      status: 'Completed' as const,
      ownerScope: 'acct_882349102384',
      taxpayerTin: '882349102384',
      beneficiaryTin: '992384102938',
      items: [{ ...user1Seed.transactions[0].items[0], assessmentYear: '2026-2027', taxpayerTin: '992384102938', amount: 5500 }],
      totalAmount: 5500,
    },
    {
      ...user1Seed.transactions[0],
      id: 'tx-dash-pending',
      status: 'Pending' as const,
      ownerScope: 'acct_882349102384',
      items: [{ ...user1Seed.transactions[0].items[0], assessmentYear: '2026-2027', taxpayerTin: '882349102384', amount: 99999 }],
      totalAmount: 99999,
    },
  ];
  const calc = computeDashboardMetricsForYear({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: mixedAyTxs,
    receivedEntries: [
      {
        id: 'recv-dash-1',
        paymentChannel: 'bKash',
        originalTransactionRef: 'SOHO-RECV-DASH',
        challanNumber: 'NBR-CHL-RECV-DASH',
        payerTin: '445566778899',
        payerName: 'Karim',
        recipientTin: '882349102384',
        allocatedAmount: 8500,
        headSummaryEn: 'Advance Tax',
        headSummaryBn: 'অগ্রিম কর',
        assessmentYears: ['2026-2027'],
        createdAt: '2026-08-01T10:00:00Z',
        redactedTransaction: {
          ...mixedAyTxs[0],
          items: [{ ...mixedAyTxs[0].items[0], assessmentYear: '2026-2027', amount: 8500 }],
        },
      },
    ],
    selectedYear: '2026-2027',
  });
  assert.equal(calc.totalPaid, 17500);
  assert.equal(calc.selfPaid, 12000);
  assert.equal(calc.paidForOthers, 5500);
  assert.equal(calc.receivedTotal, 8500);
  assert.equal(calc.completedChallansCount, 2);

  const scopedMetricsHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics
        totalPaid={17500}
        completedChallansCount={2}
        draftsCount={1}
        beneficiariesCount={4}
        correctionsCount={2}
        selectedYear="2026-2027"
        availableYears={['2026-2027', '2025-2026']}
        onYearChange={() => {}}
        selfPaid={12000}
        paidForOthers={5500}
        receivedTotal={8500}
      />
    </MemoryRouter>
  );
  assert.match(scopedMetricsHtml, /Payments at a glance/);
  assert.match(scopedMetricsHtml, /application activity, not confirmed tax credits/);
  assert.match(scopedMetricsHtml, /data-testid="dashboard-ay-select"/);
  assert.match(scopedMetricsHtml, /Self: ৳ 12,000/);
  assert.match(scopedMetricsHtml, /Received separately: ৳ 8,500/);
  assert.match(scopedMetricsHtml, /data-testid="metric-correction-requests"/);
});

