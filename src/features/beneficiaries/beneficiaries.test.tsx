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
  assert.ok(formHtml.indexOf('List / Group') < formHtml.indexOf('Relationship'), 'List / Group must render before Relationship');
  assert.ok(formHtml.indexOf('Relationship') < formHtml.indexOf('12-Digit TIN'), 'Relationship must render before 12-Digit TIN');
  assert.ok(formHtml.indexOf('12-Digit TIN') < formHtml.indexOf('Phone'), '12-Digit TIN must render before Phone');

  const formWithCreateListHtml = renderWithProviders(
    <BeneficiaryForm name="" tin="554433221100" relationship="Others" relationshipNote="Auditor" listId="" lists={INITIAL_BENEFICIARY_LISTS.slice(0, 3)} phone="" errors={{}} onCreateList={() => INITIAL_BENEFICIARY_LISTS[0]} onChangeName={() => {}} onChangeTin={() => {}} onChangeRelationship={() => {}} onChangeRelationshipNote={() => {}} onChangeListId={() => {}} onChangePhone={() => {}} onSubmit={() => {}} />
  );
  assert.match(formWithCreateListHtml, /beneficiary-form-create-list-btn/);
  assert.match(formWithCreateListHtml, /7\/80/);
  assert.doesNotMatch(formWithCreateListHtml, /maxlength="80"/i);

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
  assert.match(tableHtml, /data-testid="beneficiaries-unified-table"/);
  assert.match(tableHtml, /data-testid="beneficiaries-unified-table-pagination"/);
  assert.match(tableHtml, /<table\b/);
  assert.doesNotMatch(tableHtml, /sm:hidden/);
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
  assert.match(signedOutDashHtml, /Login to view your account dashboard/);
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
  const summaryDraftsHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardCorrectionSummary
        corrections={user1Seed.corrections}
        unsolicitedReports={user1Seed.unsolicitedReports}
        accountEvents={user1Seed.accountEvents}
        drafts={user1Seed.drafts}
        eligibleWalkInTxs={[INITIAL_TRANSACTIONS[0]]}
        activeTab="drafts"
      />
    </MemoryRouter>
  );
  assert.match(summaryDraftsHtml, /followup-continue-draft-/);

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

test('PAR-013..015/041..042: V1 dashboard overview projections, greeting, service breakdown, recipients, and My Tax Journey', async () => {
  const {
    formatTaxpayerGreeting,
    computeDashboardOverviewProjections,
  } = await import('../dashboard/dashboardOverviewLogic');
  const { DashboardMetrics } = await import('../dashboard/components/DashboardMetrics');
  const { DashboardRecipientsSection } = await import('../dashboard/components/DashboardRecipientsSection');
  const { DashboardTaxJourneySection } = await import('../dashboard/components/DashboardTaxJourneySection');
  const { DashboardCorrectionSummary } = await import('../dashboard/components/DashboardCorrectionSummary');

  // Greeting localization & time-of-day salutation
  assert.deepEqual(formatTaxpayerGreeting('en', 9, 'Md. Rafiqul Islam', true), {
    salutation: 'Good morning',
    welcome: 'Welcome back, Md. Rafiqul Islam',
  });
  assert.deepEqual(formatTaxpayerGreeting('en', 14, 'Nusrat', false), {
    salutation: 'Good afternoon',
    welcome: 'Welcome, Nusrat',
  });
  assert.deepEqual(formatTaxpayerGreeting('bn', 19, 'রফিকুল ইসলাম', true), {
    salutation: 'শুভ সন্ধ্যা',
    welcome: 'আবারও স্বাগতম রফিকুল ইসলাম',
  });
  assert.deepEqual(formatTaxpayerGreeting('en', 20, '', true), {
    salutation: 'Good evening',
    welcome: 'Welcome back',
  });

  const user1Seed = getSeedForScope('acct_882349102384');
  const baseTx = user1Seed.transactions[0];
  const sampleTxs: PaymentTransaction[] = [
    {
      ...baseTx,
      id: 'tx-ov-income',
      transactionRef: 'SOHO-OV-001',
      status: 'Completed',
      ownerScope: 'acct_882349102384',
      createdAt: '2026-08-12T09:00:00Z',
      category: 'advance_tax',
      taxpayerTin: '882349102384',
      beneficiaryTin: undefined,
      totalAmount: 15000,
      items: [{ ...baseTx.items[0], category: 'advance_tax', assessmentYear: '2026-2027', taxpayerTin: '882349102384', amount: 15000 }],
    },
    {
      ...baseTx,
      id: 'tx-ov-gift',
      transactionRef: 'SOHO-OV-002',
      status: 'Completed',
      ownerScope: 'acct_882349102384',
      createdAt: '2026-08-15T11:30:00Z',
      category: 'gift_tax',
      taxpayerTin: '882349102384',
      beneficiaryTin: '992384102938',
      beneficiaryName: 'Farhana Islam',
      totalAmount: 5000,
      items: [{ ...baseTx.items[0], headNameEn: 'Gift Tax', headNameBn: 'দানকর', category: 'gift_tax', assessmentYear: '2026-27', taxpayerTin: '992384102938', taxpayerName: 'Farhana Islam', amount: 5000 }],
    },
    {
      ...baseTx,
      id: 'tx-ov-other-scope',
      transactionRef: 'SOHO-OV-LEAK',
      status: 'Completed',
      ownerScope: 'acct_112233445566',
      createdAt: '2026-08-16T11:30:00Z',
      category: 'travel_tax',
      totalAmount: 99000,
      items: [{ ...baseTx.items[0], category: 'travel_tax', assessmentYear: '2026-2027', taxpayerTin: '112233445566', amount: 99000 }],
    },
    {
      ...baseTx,
      id: 'tx-ov-pending',
      transactionRef: 'SOHO-OV-PEND',
      status: 'Pending',
      ownerScope: 'acct_882349102384',
      createdAt: '2026-08-17T11:30:00Z',
      category: 'source_tax',
      totalAmount: 77000,
      items: [{ ...baseTx.items[0], category: 'source_tax', assessmentYear: '2026-2027', taxpayerTin: '882349102384', amount: 77000 }],
    },
  ];

  const projections = computeDashboardOverviewProjections({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: sampleTxs,
    beneficiaries: [
      { id: 'b-spouse', name: 'Farhana Islam', tin: '992384102938', relationship: 'Spouse', createdAt: '2026-01-01' },
    ],
    selectedYear: '2026-2027',
  });

  // Strict owner isolation & Completed-only inclusion (no leak from acct_112233445566 or Pending tx)
  assert.equal(projections.serviceBreakdown.length, 2);
  assert.equal(projections.serviceBreakdown[0].key, 'income_tax');
  assert.equal(projections.serviceBreakdown[0].amount, 15000);
  assert.equal(projections.serviceBreakdown[0].sharePercent, 75);
  assert.equal(projections.serviceBreakdown[1].key, 'gift_tax');
  assert.equal(projections.serviceBreakdown[1].amount, 5000);
  assert.equal(projections.serviceBreakdown[1].sharePercent, 25);
  assert.equal(projections.largestServiceShare, 75);

  // Top beneficiaries use masked TIN and saved relationship label
  assert.equal(projections.topBeneficiaries.length, 1);
  assert.equal(projections.topBeneficiaries[0].displayName, 'Farhana Islam');
  assert.equal(projections.topBeneficiaries[0].maskedTin, '992*********');
  assert.equal(projections.topBeneficiaries[0].relationshipLabel, 'Spouse');
  assert.equal(projections.topBeneficiaries[0].relativePercent, 100);

  // Chronological My Tax Journey newest-first
  assert.deepEqual(projections.journeyItems.map((i) => i.id), ['tx-ov-gift', 'tx-ov-income']);
  assert.equal(projections.latestPayment?.amount, 5000);

  // Render overview breakdown, recipients, My Tax Journey, and empty follow-up state in EN
  const metricsBreakdownHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics
        totalPaid={20000}
        completedChallansCount={2}
        draftsCount={0}
        beneficiariesCount={1}
        correctionsCount={0}
        selectedYear="2026-2027"
        availableYears={['2026-2027']}
        onYearChange={() => {}}
        selfPaid={15000}
        paidForOthers={5000}
        receivedTotal={0}
        serviceBreakdown={projections.serviceBreakdown}
        largestServiceShare={projections.largestServiceShare}
        latestPayment={projections.latestPayment}
      />
    </MemoryRouter>
  );
  assert.match(metricsBreakdownHtml, /Your tax overview/);
  assert.match(metricsBreakdownHtml, /data-testid="dashboard-hero-service-ring"/);
  assert.match(metricsBreakdownHtml, /Income Tax/);
  assert.match(metricsBreakdownHtml, /Gift Tax/);
  assert.match(metricsBreakdownHtml, /75%/);

  const recipientsHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardRecipientsSection
        totalPaid={20000}
        selfPaid={15000}
        paidForOthers={5000}
        topBeneficiaries={projections.topBeneficiaries}
      />
    </MemoryRouter>
  );
  assert.match(recipientsHtml, /data-testid="dashboard-payment-recipients"/);
  assert.match(recipientsHtml, /Payment relationships/);
  assert.match(recipientsHtml, /Top beneficiaries/);
  assert.match(recipientsHtml, /Farhana Islam/);
  assert.match(recipientsHtml, /992\*{9}/);
  assert.doesNotMatch(recipientsHtml, /992384102938/);

  const journeyHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardTaxJourneySection
        items={projections.journeyItems}
        onSelectTransaction={() => {}}
      />
    </MemoryRouter>
  );
  assert.match(journeyHtml, /data-testid="dashboard-tax-journey"/);
  assert.match(journeyHtml, /My Tax Journey/);
  assert.match(journeyHtml, /journey-details-SOHO-OV-002/);
  assert.match(journeyHtml, /View all activity/);

  const emptyFollowUpHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardCorrectionSummary
        corrections={[]}
        unsolicitedReports={[]}
        accountEvents={[]}
        drafts={[]}
        eligibleWalkInTxs={[]}
      />
    </MemoryRouter>
  );
  assert.match(emptyFollowUpHtml, /data-testid="dashboard-correction-summary"/);
  assert.match(emptyFollowUpHtml, /Drafts \(0\)/);
  assert.match(emptyFollowUpHtml, /Requests \(0\)/);
  assert.match(emptyFollowUpHtml, /No correction requests or pending follow-ups\./);

  // BN localization check for recipients and My Tax Journey
  await i18n.changeLanguage('bn');
  const bnJourneyHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light', 'bn')}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <DashboardTaxJourneySection items={[]} onSelectTransaction={() => {}} />
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(bnJourneyHtml, /আমার কর যাত্রা/);
  assert.match(bnJourneyHtml, /আপনার কর যাত্রা ফাঁকা/);
  await i18n.changeLanguage('en');
});

test('Execution 05 Slice 03: Batch 03 multi-account seeds, received-only AY dashboard state, and ReceivedPaymentsRegister isolation', async () => {
  const { computeDashboardMetricsForYear } = await import('../dashboard/dashboardMetricsLogic');
  const { DashboardMetrics } = await import('../dashboard/components/DashboardMetrics');
  const { ReceivedPaymentsRegister } = await import('../../components/payments/ReceivedPaymentsRegister');
  const { getReceivedPaymentsForTin } = await import('../../shared/receivedPaymentsLogic');

  // Synthetic secondary & third-party accounts stay strictly isolated from user1
  const secSeed = getSeedForScope('acct_112233445566');
  const thirdSeed = getSeedForScope('acct_445566778899');
  assert.ok(secSeed.transactions.length >= 1);
  assert.equal(secSeed.transactions.every((tx) => tx.ownerScope === 'acct_112233445566'), true);
  assert.equal(thirdSeed.transactions.some((tx) => tx.transactionRef === 'SOHO-2026-66201'), true);
  assert.equal(getSeedForScope('acct_112233445566', true).transactions.length, 0);

  // User1 receives only their own completed share (৳ 8,500 from SOHO-2026-66201), never Pending 66202 or Farhana's allocation
  const user1Received = getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam');
  assert.equal(user1Received.some((e) => e.originalTransactionRef === 'SOHO-2026-66201' && e.allocatedAmount === 8500), true);
  assert.equal(user1Received.some((e) => e.originalTransactionRef === 'SOHO-2026-66202'), false);
  assert.equal(user1Received.some((e) => e.recipientTin === '556677889900'), false);

  // Received-only AY: totalPaid stays 0 while receivedTotal displays Received separately without fabricating paid totals
  const receivedOnlyCalc = computeDashboardMetricsForYear({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [],
    receivedEntries: user1Received,
    selectedYear: '2026-2027',
  });
  assert.equal(receivedOnlyCalc.totalPaid, 0);
  assert.equal(receivedOnlyCalc.selfPaid, 0);
  assert.equal(receivedOnlyCalc.paidForOthers, 0);
  assert.equal(receivedOnlyCalc.completedChallansCount, 0);
  assert.equal(receivedOnlyCalc.receivedTotal, 8500);

  const receivedOnlyHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics
        totalPaid={receivedOnlyCalc.totalPaid}
        completedChallansCount={receivedOnlyCalc.completedChallansCount}
        draftsCount={0}
        beneficiariesCount={0}
        correctionsCount={0}
        selectedYear="2026-2027"
        availableYears={['2026-2027']}
        onYearChange={() => {}}
        selfPaid={receivedOnlyCalc.selfPaid}
        paidForOthers={receivedOnlyCalc.paidForOthers}
        receivedTotal={receivedOnlyCalc.receivedTotal}
      />
    </MemoryRouter>
  );
  assert.match(receivedOnlyHtml, /Received separately: ৳ 8,500/);
  assert.match(receivedOnlyHtml, /Make your first payment/);

  // ReceivedPaymentsRegister renders redacted allocation for signed-in user1 and auth-gates signed-out viewers
  const registerSignedInHtml = renderWithProviders(
    <ReceivedPaymentsRegister
      isAuthenticated
      userTin="882349102384"
      userName="Md. Rafiqul Islam"
      searchQuery=""
      dateRange={{ from: '', to: '' }}
      filteredEntries={user1Received}
      onViewReceipt={() => {}}
    />
  );
  assert.match(registerSignedInHtml, /SOHO-2026-66201/);
  assert.match(registerSignedInHtml, /882\*{9}/);
  assert.doesNotMatch(registerSignedInHtml, /Farhana Rahman|556677889900/);

  const registerSignedOutHtml = renderWithProviders(
    <ReceivedPaymentsRegister
      isAuthenticated={false}
      userTin=""
      userName=""
      searchQuery=""
      dateRange={{ from: '', to: '' }}
      onViewReceipt={() => {}}
    />
  );
  assert.match(registerSignedOutHtml, /Login to view received payments/);
  assert.doesNotMatch(registerSignedOutHtml, /SOHO-2026-66201/);

  // Execution 06 Slice 02: Bengali localization of saved beneficiary relationship and fallback Taxpayer label
  const { computeDashboardOverviewProjections } = await import('../dashboard/dashboardOverviewLogic');
  await i18n.changeLanguage('bn');
  const bnT = i18n.getFixedT('bn');
  const bnOverview = computeDashboardOverviewProjections({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [
      {
        ...INITIAL_TRANSACTIONS[0],
        id: 'tx-rel-saved',
        ownerScope: 'acct_882349102384',
        beneficiaryTin: '992384102938',
        items: [{ ...INITIAL_TRANSACTIONS[0].items[0], assessmentYear: '2026-2027', taxpayerTin: '992384102938', taxpayerName: 'Farhana Islam', amount: 5000 }],
        totalAmount: 5000,
      },
      {
        ...INITIAL_TRANSACTIONS[0],
        id: 'tx-rel-unsaved',
        ownerScope: 'acct_882349102384',
        beneficiaryTin: '777788889999',
        items: [{ ...INITIAL_TRANSACTIONS[0].items[0], assessmentYear: '2026-2027', taxpayerTin: '777788889999', taxpayerName: 'Unlisted Party', amount: 2500 }],
        totalAmount: 2500,
      },
    ],
    beneficiaries: [
      { id: 'b-spouse', name: 'Farhana Islam', tin: '992384102938', relationship: 'Spouse', createdAt: '2026-01-01' },
    ],
    selectedYear: '2026-2027',
    language: 'bn',
    t: bnT,
  });
  assert.equal(bnOverview.topBeneficiaries[0].relationshipLabel, 'স্বামী/স্ত্রী');
  assert.equal(bnOverview.topBeneficiaries[1].relationshipLabel, 'করদাতা');
  await i18n.changeLanguage('en');
});

test('Execution 08 Slice 02: received-only default AY, conflicting relationship tags, DashboardMetrics loading/error states, and Account Service Records', async () => {
  const { resolveDefaultDashboardAssessmentYear } = await import('../dashboard/dashboardMetricsLogic');
  const { computeDashboardOverviewProjections } = await import('../dashboard/dashboardOverviewLogic');
  const { buildAccountServiceRecordRows, filterAndSortServiceRecords } = await import('../dashboard/accountServiceRecordsLogic');
  const { DashboardMetrics } = await import('../dashboard/components/DashboardMetrics');
  const { DashboardAccountServiceRecords } = await import('../dashboard/components/DashboardAccountServiceRecords');
  const { getReceivedPaymentsForTin } = await import('../../shared/receivedPaymentsLogic');

  // 1. Received-only account defaults to latest AY with completed received activity
  const user1Received = getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam');
  assert.equal(resolveDefaultDashboardAssessmentYear([], ['2026-2027', '2025-2026'], 'acct_882349102384', user1Received), '2026-2027');

  // 2. Conflicting saved beneficiary classifications for the same TIN fall back to Own / unassigned (EN) and নিজের / শ্রেণিবিহীন (BN) without double-counting
  const conflictTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-conflict-rel',
    ownerScope: 'acct_882349102384',
    beneficiaryTin: '992384102938',
    items: [{ ...INITIAL_TRANSACTIONS[0].items[0], assessmentYear: '2026-2027', taxpayerTin: '992384102938', taxpayerName: 'Farhana Islam', amount: 12000 }],
    totalAmount: 12000,
  };
  const conflictBeneficiaries = [
    { id: 'b-c1', name: 'Farhana Islam', tin: '992384102938', relationship: 'Spouse' as const, createdAt: '2026-01-01' },
    { id: 'b-c2', name: 'Farhana Islam', tin: '992384102938', relationship: 'Clients' as const, createdAt: '2026-01-02' },
  ];
  const enConflict = computeDashboardOverviewProjections({
    activeScope: 'acct_882349102384', userTin: '882349102384', transactions: [conflictTx],
    beneficiaries: conflictBeneficiaries, selectedYear: '2026-2027', language: 'en',
  });
  assert.equal(enConflict.topBeneficiaries.length, 1);
  assert.equal(enConflict.topBeneficiaries[0].totalAmount, 12000);
  assert.equal(enConflict.topBeneficiaries[0].relationshipLabel, 'Own / unassigned');

  await i18n.changeLanguage('bn');
  const bnConflict = computeDashboardOverviewProjections({
    activeScope: 'acct_882349102384', userTin: '882349102384', transactions: [conflictTx],
    beneficiaries: conflictBeneficiaries, selectedYear: '2026-2027', language: 'bn', t: i18n.getFixedT('bn'),
  });
  assert.equal(bnConflict.topBeneficiaries[0].relationshipLabel, 'নিজের / শ্রেণিবিহীন');
  await i18n.changeLanguage('en');

  // 3. DashboardMetrics loading, error, and received-only states
  const loadingHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics totalPaid={0} completedChallansCount={0} draftsCount={0} beneficiariesCount={0} correctionsCount={0} loadState="loading" />
    </MemoryRouter>
  );
  assert.match(loadingHtml, /Loading your recorded payment activity…/);
  assert.match(loadingHtml, /data-testid="dashboard-overview-total"[^>]*>—</);

  const errorHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics totalPaid={0} completedChallansCount={0} draftsCount={0} beneficiariesCount={0} correctionsCount={0} loadState="error" />
    </MemoryRouter>
  );
  assert.match(errorHtml, /role="alert"/);
  assert.match(errorHtml, /Payment records could not be loaded/);

  const receivedOnlyNoticeHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics totalPaid={0} completedChallansCount={0} draftsCount={0} beneficiariesCount={0} correctionsCount={0} receivedTotal={8500} />
    </MemoryRouter>
  );
  assert.match(receivedOnlyNoticeHtml, /No direct payments recorded for this assessment year; received allocations are shown separately\./);

  // 4. Account service records merge scoped payer + received rows, isolate foreign scopes, mask TINs, and support search/status filtering
  const leakedForeignTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-foreign-leak',
    transactionRef: 'SOHO-FOREIGN-999',
    ownerScope: 'acct_112233445566',
    taxpayerTin: '112233445566',
    taxpayerName: 'Leaked Account',
  };
  const serviceRows = buildAccountServiceRecordRows([conflictTx, leakedForeignTx], user1Received, 'acct_882349102384');
  assert.equal(serviceRows.some((r) => r.reference === 'SOHO-FOREIGN-999'), false);
  assert.equal(serviceRows.some((r) => r.role === 'payer' && r.counterpartyLabel.includes('992*********')), true);
  assert.equal(serviceRows.some((r) => r.role === 'recipient' && r.reference === 'SOHO-2026-66201'), true);
  assert.equal(filterAndSortServiceRecords(serviceRows, 'SOHO-2026-66201', 'Completed', 'newest').length, 1);

  const serviceRecordsHtml = renderWithProviders(
    <DashboardAccountServiceRecords
      transactions={[conflictTx, leakedForeignTx]}
      receivedEntries={user1Received}
      activeScope="acct_882349102384"
      onOpenRecord={() => {}}
    />
  );
  assert.match(serviceRecordsHtml, /data-testid="dashboard-account-service-records"/);
  assert.match(serviceRecordsHtml, /data-testid="dashboard-service-records-table"/);
  assert.match(serviceRecordsHtml, /data-testid="dashboard-service-kpi-grid"/);
  assert.match(serviceRecordsHtml, /data-testid="dashboard-service-next-steps"/);
  assert.match(serviceRecordsHtml, /Account service records/);
  assert.match(serviceRecordsHtml, /SOHO-2026-66201/);
  assert.doesNotMatch(serviceRecordsHtml, /SOHO-FOREIGN-999|992384102938/);
});

test('Execution 09 Slice 02: V1 8 service types, KPI minor totals, Next Steps, Received AY summary, User1/non-User1 isolation & error recovery', async () => {
  const {
    CORE_ACCOUNT_SERVICE_CODES,
    buildAccountServiceNextActions,
    buildAccountServiceRecordRows,
    summarizeAccountServiceRecords,
  } = await import('../dashboard/accountServiceRecordsLogic');
  const { DashboardAccountServiceRecords } = await import('../dashboard/components/DashboardAccountServiceRecords');
  const { DashboardMetrics } = await import('../dashboard/components/DashboardMetrics');
  const { RecentPaymentsTable } = await import('../dashboard/components/RecentPaymentsTable');
  const { summarizeReceivedForAy } = await import('../dashboard/receivedRegisterSummary');
  const { getReceivedPaymentsForTin } = await import('../../shared/receivedPaymentsLogic');
  const { USER1_NOTIFICATIONS } = await import('../../shared/scopedAccountFixtures');

  const user1Received = getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam');
  assert.equal(CORE_ACCOUNT_SERVICE_CODES.length, 8);

  const eightServiceTxs: PaymentTransaction[] = [
    ...CORE_ACCOUNT_SERVICE_CODES.map((cat, idx) => ({
      ...INITIAL_TRANSACTIONS[0],
      id: `svc-tx-${idx}`,
      transactionRef: `SOHO-SVC-${idx + 1}`,
      ownerScope: 'acct_882349102384',
      category: cat,
      status: idx === 3 ? ('Failed' as const) : idx === 6 ? ('Pending' as const) : ('Completed' as const),
      createdAt: `2026-08-0${idx + 1}T10:00:00Z`,
      totalAmount: idx === 7 ? 1500.5 : 1000.25,
      items: [{
        ...INITIAL_TRANSACTIONS[0].items[0],
        category: cat,
        headCode: idx === 7 ? '1144102' : INITIAL_TRANSACTIONS[0].items[0].headCode,
        amount: idx === 7 ? 1500.5 : 1000.25,
      }],
    })),
  ];

  const rows = buildAccountServiceRecordRows(eightServiceTxs, user1Received, 'acct_882349102384', USER1_NOTIFICATIONS);
  const summary = summarizeAccountServiceRecords(rows);
  assert.equal(summary.distinctCoreServices, 8);
  assert.equal(summary.attentionCount, 2);
  // Income completed (5 payer * 1000.25 = 5001.25 + 8500 received = 13501.25 -> 1350125 minor); Travel (1500.50 -> 150050 minor)
  assert.equal(summary.incomeTaxMinor, 1350125);
  assert.equal(summary.travelTaxMinor, 150050);

  const nextActions = buildAccountServiceNextActions(rows);
  assert.equal(nextActions[0].reason, 'failed');
  assert.equal(nextActions[0].kind, 'review');
  assert.equal(nextActions[1].reason, 'pending');
  assert.equal(nextActions[2].reason, 'previous');

  const emptyNext = buildAccountServiceNextActions([]);
  assert.equal(emptyNext.length, 1);
  assert.equal(emptyNext[0].reason, 'first');

  const recvRow = rows.find((r) => r.role === 'recipient')!;
  assert.equal(recvRow.notificationId, 'notif-recv-SOHO-2026-66201-882349102384');

  // Loading, Error + Retry, and Empty UI states for DashboardAccountServiceRecords & DashboardMetrics
  const emptySvcHtml = renderWithProviders(
    <DashboardAccountServiceRecords transactions={[]} receivedEntries={[]} activeScope="acct_900000000014" onOpenRecord={() => {}} />
  );
  assert.match(emptySvcHtml, /No stored service activity is available for this account\./);
  assert.match(emptySvcHtml, /0 of 8 service types/);

  const errSvcHtml = renderWithProviders(
    <DashboardAccountServiceRecords transactions={[]} receivedEntries={[]} activeScope="acct_882349102384" loadState="error" onRetry={() => {}} onOpenRecord={() => {}} />
  );
  assert.match(errSvcHtml, /data-testid="dashboard-service-records-retry"/);
  assert.match(errSvcHtml, /Could not load account service records\./);

  const errMetricsHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics totalPaid={0} completedChallansCount={0} draftsCount={0} beneficiariesCount={0} correctionsCount={0} loadState="error" onRetry={() => {}} />
    </MemoryRouter>
  );
  assert.match(errMetricsHtml, /data-testid="dashboard-metrics-retry"/);

  // Selected AY received summary separates User1 2025-2026 (0 received, auto-expand note available) vs 2026-2027 (8,500) vs empty non-User1 account
  const ay2526Summary = summarizeReceivedForAy(user1Received, USER1_NOTIFICATIONS, '2025-2026');
  assert.equal(ay2526Summary.selectedAyCount, 0);
  assert.equal(ay2526Summary.allCount, 1);
  assert.equal(ay2526Summary.allCompletedMinor, 850000);
  assert.equal(ay2526Summary.shouldAutoExpandAllYears, true);

  const ay2627Summary = summarizeReceivedForAy(user1Received, USER1_NOTIFICATIONS, '2026-2027');
  assert.equal(ay2627Summary.selectedAyCount, 1);
  assert.equal(ay2627Summary.selectedAyCompletedMinor, 850000);
  assert.equal(ay2627Summary.shouldAutoExpandAllYears, false);

  const user4EmptyHtml = renderWithProviders(
    <RecentPaymentsTable transactions={[]} receivedEntries={[]} selectedYear="2026-2027" userTin="9000000000014" isAuthenticated onSelectTx={() => {}} />
  );
  assert.match(user4EmptyHtml, /No payment activities found/);
});

test('Execution 10 Slice 01: mixed-AY received register totals and multi-category payer service aggregation', async () => {
  const {
    buildAccountServiceRecordRows,
    filterAndSortServiceRecords,
    summarizeAccountServiceRecords,
  } = await import('../dashboard/accountServiceRecordsLogic');
  const { summarizeReceivedForAy } = await import('../dashboard/receivedRegisterSummary');
  const { USER1_NOTIFICATIONS } = await import('../../shared/scopedAccountFixtures');

  const mixedAyReceivedEntry = {
    id: 'recv-mixed-ay',
    originalTransactionRef: 'SOHO-2026-MIXEDAY',
    challanNumber: 'NBR-CHL-MIXED01',
    createdAt: '2026-08-18T10:00:00Z',
    payerTin: '992384102938',
    payerName: 'Farhana Islam',
    recipientTin: '882349102384',
    paymentChannel: 'bKash' as const,
    allocatedAmount: 8500,
    headSummaryEn: 'Tax with Return, Advance Income Tax',
    headSummaryBn: 'রিটার্নের সঙ্গে কর, অগ্রিম আয়কর',
    assessmentYears: ['2025-2026', '2026-2027'],
    redactedTransaction: {
      ...INITIAL_TRANSACTIONS[0],
      id: 'tx-mixed-ay-recv',
      transactionRef: 'SOHO-2026-MIXEDAY',
      totalAmount: 8500,
      receiptMobile: undefined,
      receiptEmail: undefined,
      nbrNoticeReference: undefined,
      remarks: undefined,
      items: [
        { ...INITIAL_TRANSACTIONS[0].items[0], assessmentYear: '2025-2026', taxpayerTin: '882349102384', amount: 3000 },
        { ...INITIAL_TRANSACTIONS[0].items[0], assessmentYear: '2026-2027', taxpayerTin: '882349102384', amount: 5500 },
      ],
    },
  };

  const mixedAySummary2627 = summarizeReceivedForAy([mixedAyReceivedEntry], USER1_NOTIFICATIONS, '2026-2027');
  assert.equal(mixedAySummary2627.selectedAyCount, 1);
  assert.equal(mixedAySummary2627.selectedAyCompletedMinor, 550000);
  assert.equal(mixedAySummary2627.allCompletedMinor, 850000);

  const mixedAySummary2526 = summarizeReceivedForAy([mixedAyReceivedEntry], USER1_NOTIFICATIONS, '2025-2026');
  assert.equal(mixedAySummary2526.selectedAyCount, 1);
  assert.equal(mixedAySummary2526.selectedAyCompletedMinor, 300000);

  const combinedPayerTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-combined-multi-cat',
    transactionRef: 'SOHO-2026-COMBO1',
    ownerScope: 'acct_882349102384',
    category: 'tax_with_return',
    totalAmount: 6000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], category: 'tax_with_return', headCode: '74', headNameEn: 'Tax with Return', headNameBn: 'রিটার্নের সঙ্গে কর', amount: 4000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], category: 'travel_tax', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', amount: 2000 },
    ],
  };

  const comboRows = buildAccountServiceRecordRows([combinedPayerTx], [], 'acct_882349102384', []);
  assert.equal(comboRows.length, 1);
  assert.match(comboRows[0].serviceEn, /Tax with return · Travel tax/);
  assert.match(comboRows[0].headDetailEn, /Sec\. 74 — Tax with Return, 1144102 — Travel Tax/);
  assert.equal(filterAndSortServiceRecords(comboRows, 'Travel tax', 'Completed', 'newest').length, 1);

  const comboSummary = summarizeAccountServiceRecords(comboRows);
  assert.equal(comboSummary.totalCount, 1);
  assert.equal(comboSummary.distinctCoreServices, 2);
  assert.equal(comboSummary.incomeTaxMinor, 400000);
  assert.equal(comboSummary.travelTaxMinor, 200000);
});

test('Execution 11 Slice 01: zero-tax travel records, inconsistent allocation totals, legacy itemless entries, and parent identity preservation', async () => {
  const {
    buildAccountServiceRecordRows,
    summarizeAccountServiceRecords,
  } = await import('../dashboard/accountServiceRecordsLogic');
  const { summarizeReceivedForAy } = await import('../dashboard/receivedRegisterSummary');
  const { projectTransactionEvents } = await import('../history/historyTxProjection');
  const { resolveRecipientAllocation } = await import('../../shared/beneficiaryUtils');
  const { isTransactionReconciled, buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');

  const zeroTravelWithItems: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-zero-travel-items',
    transactionRef: 'SOHO-2026-ZERO-TRV',
    ownerScope: 'acct_882349102384',
    category: 'travel_tax',
    paymentChannel: 'Zero-Tax',
    totalAmount: 0,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], category: 'travel_tax', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', amount: 0 },
    ],
  };
  const zeroRows = buildAccountServiceRecordRows([zeroTravelWithItems], [], 'acct_882349102384', []);
  const zeroSummary = summarizeAccountServiceRecords(zeroRows);
  assert.equal(zeroSummary.distinctCoreServices, 1);
  assert.equal(zeroSummary.hasTravelTax, true);
  assert.equal(zeroSummary.travelTaxMinor, 0);

  const inconsistentTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-inconsistent-total',
    transactionRef: 'SOHO-2026-MISMATCH',
    ownerScope: 'acct_882349102384',
    category: 'advance_tax',
    totalAmount: 9500,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], category: 'advance_tax', headCode: '64', taxpayerTin: '112233445566', amount: 4000 },
    ],
  };
  assert.equal(isTransactionReconciled(inconsistentTx), false);
  assert.equal(buildPaymentCertificateRecord(inconsistentTx, true), null);
  assert.equal(resolveRecipientAllocation(inconsistentTx, '112233445566'), null);

  const mismatchSummary = summarizeAccountServiceRecords(
    buildAccountServiceRecordRows([inconsistentTx], [], 'acct_882349102384', [])
  );
  assert.equal(mismatchSummary.incomeTaxMinor, 950000);

  const mismatchEvents: Array<{ id: string; amountMinor: number | null; reference?: string; taxEventId?: string }> = [];
  projectTransactionEvents(inconsistentTx, 'acct_882349102384', false, (evt) => mismatchEvents.push(evt));
  assert.equal(mismatchEvents.length, 1);
  assert.equal(mismatchEvents[0].id, 'evt-tx-tx-inconsistent-total');
  assert.equal(mismatchEvents[0].amountMinor, 950000);
  assert.equal(mismatchEvents[0].reference, 'SOHO-2026-MISMATCH');
  assert.equal(mismatchEvents[0].taxEventId, 'tx-inconsistent-total');

  const legacyItemlessTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-legacy-no-items',
    transactionRef: 'SOHO-2026-LEGACY01',
    ownerScope: 'acct_882349102384',
    category: 'penalty',
    totalAmount: 3200,
    items: [],
  };
  const legacyEvents: Array<{ id: string; amountMinor: number | null; reference?: string }> = [];
  projectTransactionEvents(legacyItemlessTx, 'acct_882349102384', false, (evt) => legacyEvents.push(evt));
  assert.equal(legacyEvents.length, 1);
  assert.equal(legacyEvents[0].id, 'evt-tx-tx-legacy-no-items');
  assert.equal(legacyEvents[0].amountMinor, 320000);
  assert.equal(legacyEvents[0].reference, 'SOHO-2026-LEGACY01');

  const legacyReceivedEntry = {
    id: 'recv-legacy-no-items',
    originalTransactionRef: 'SOHO-2026-RECV-LEG',
    challanNumber: 'NBR-CHL-LEG01',
    createdAt: '2026-08-19T10:00:00Z',
    payerTin: '992384102938',
    payerName: 'Farhana Islam',
    recipientTin: '882349102384',
    paymentChannel: 'SonaliBank' as const,
    allocatedAmount: 4250,
    headSummaryEn: 'Tax with Return',
    headSummaryBn: 'রিটার্নের সঙ্গে কর',
    assessmentYears: ['2026-2027'],
    redactedTransaction: {
      ...INITIAL_TRANSACTIONS[0],
      id: 'tx-recv-leg',
      transactionRef: 'SOHO-2026-RECV-LEG',
      totalAmount: 4250,
      items: [],
    },
  };
  const legacyRecvSummary = summarizeReceivedForAy([legacyReceivedEntry], [], '2026-2027');
  assert.equal(legacyRecvSummary.selectedAyCount, 1);
  assert.equal(legacyRecvSummary.selectedAyCompletedMinor, 425000);
});

test('Execution 12 Slice 01: mixed-AY itemless duplication guard, mixed macro category fallback guard, and zero-tax travel dashboard components', async () => {
  const {
    buildAccountServiceRecordRows,
    summarizeAccountServiceRecords,
  } = await import('../dashboard/accountServiceRecordsLogic');
  const {
    computeDashboardMetricsForYear,
    resolveDefaultDashboardAssessmentYear,
  } = await import('../dashboard/dashboardMetricsLogic');
  const { computeDashboardOverviewProjections } = await import('../dashboard/dashboardOverviewLogic');
  const { summarizeReceivedForAy } = await import('../dashboard/receivedRegisterSummary');
  const { DashboardMetrics } = await import('../dashboard/components/DashboardMetrics');
  const { DashboardTaxJourneySection } = await import('../dashboard/components/DashboardTaxJourneySection');

  // 1. Mixed-AY itemless received entry must NOT duplicate full amount into both assessment years
  const mixedItemlessEntry = {
    id: 'recv-mixed-itemless',
    originalTransactionRef: 'SOHO-2026-MIXITEMLESS',
    challanNumber: 'NBR-CHL-MIX00',
    createdAt: '2026-08-20T10:00:00Z',
    payerTin: '992384102938',
    payerName: 'Farhana Islam',
    recipientTin: '882349102384',
    paymentChannel: 'bKash' as const,
    allocatedAmount: 8500,
    headSummaryEn: 'Combined Legacy',
    headSummaryBn: 'সম্মিলিত',
    assessmentYears: ['2025-2026', '2026-2027'],
    redactedTransaction: {
      ...INITIAL_TRANSACTIONS[0],
      id: 'tx-recv-mixed-itemless',
      transactionRef: 'SOHO-2026-MIXITEMLESS',
      totalAmount: 8500,
      items: [],
    },
  };
  const sum2526 = summarizeReceivedForAy([mixedItemlessEntry], [], '2025-2026');
  const sum2627 = summarizeReceivedForAy([mixedItemlessEntry], [], '2026-2027');
  assert.equal(sum2526.selectedAyCompletedMinor, 0);
  assert.equal(sum2627.selectedAyCompletedMinor, 0);
  assert.equal(sum2526.unallocatedMixedAyCount, 1);
  assert.equal(sum2627.unallocatedMixedAyCount, 1);
  assert.equal(sum2627.allCompletedMinor, 850000);

  // 2. Mixed macro-category transaction with inconsistent item sum must NOT dump full row amount into incomeTaxMinor
  const mixedMacroMismatchTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-mixed-macro-mismatch',
    transactionRef: 'SOHO-2026-MIXMACRO',
    ownerScope: 'acct_882349102384',
    category: 'tax_with_return',
    totalAmount: 9500,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], category: 'tax_with_return', amount: 3000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], category: 'travel_tax', headCode: '1144102', amount: 1500 },
    ],
  };
  const macroSummary = summarizeAccountServiceRecords(
    buildAccountServiceRecordRows([mixedMacroMismatchTx], [], 'acct_882349102384', [])
  );
  assert.equal(macroSummary.hasIncomeTax, true);
  assert.equal(macroSummary.hasTravelTax, true);
  assert.equal(macroSummary.incomeTaxMinor, 0);
  assert.equal(macroSummary.travelTaxMinor, 0);

  // 3. Completed Zero-Tax travel transaction is preserved across AY default, completedChallansCount, My Tax Journey & DashboardMetrics UI
  const zeroTravelTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-zero-travel-complete',
    transactionRef: 'SOHO-2026-ZTRV01',
    ownerScope: 'acct_882349102384',
    category: 'travel_tax',
    paymentChannel: 'Zero-Tax',
    paymentChannelMode: undefined,
    challanNumber: '',
    bankRef: '',
    totalAmount: 0,
    items: [
      {
        ...INITIAL_TRANSACTIONS[0].items[0],
        headId: 'h5',
        headCode: '1144102',
        economicCode: '1144102',
        category: 'travel_tax',
        headNameEn: 'Travel Tax - Land (Exempt Child)',
        headNameBn: 'ভ্রমণ কর - স্থলপথ (অব্যাহতিপ্রাপ্ত শিশু)',
        assessmentYear: '2026-2027',
        amount: 0,
      },
    ],
  };
  assert.equal(
    resolveDefaultDashboardAssessmentYear([zeroTravelTx], ['2026-2027', '2025-2026'], 'acct_882349102384', []),
    '2026-2027'
  );
  const zeroMetrics = computeDashboardMetricsForYear({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [zeroTravelTx],
    receivedEntries: [],
    selectedYear: '2026-2027',
  });
  assert.equal(zeroMetrics.completedChallansCount, 1);
  assert.equal(zeroMetrics.totalPaid, 0);

  const zeroOverview = computeDashboardOverviewProjections({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [zeroTravelTx],
    beneficiaries: [],
    selectedYear: '2026-2027',
  });
  assert.equal(zeroOverview.serviceBreakdown.length, 1);
  assert.equal(zeroOverview.serviceBreakdown[0].key, 'travel_tax');
  assert.equal(zeroOverview.serviceBreakdown[0].count, 1);
  assert.equal(zeroOverview.journeyItems.length, 1);
  assert.equal(zeroOverview.journeyItems[0].id, 'tx-zero-travel-complete');

  const dashHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics
        totalPaid={zeroMetrics.totalPaid}
        completedChallansCount={zeroMetrics.completedChallansCount}
        draftsCount={0}
        beneficiariesCount={0}
        correctionsCount={0}
        selectedYear="2026-2027"
        availableYears={['2026-2027']}
        onYearChange={() => {}}
        selfPaid={0}
        paidForOthers={0}
        receivedTotal={0}
        serviceBreakdown={zeroOverview.serviceBreakdown}
        latestPayment={zeroOverview.latestPayment}
      />
      <DashboardTaxJourneySection
        items={zeroOverview.journeyItems}
        onSelectTransaction={() => {}}
      />
    </MemoryRouter>
  );
  assert.match(dashHtml, /data-testid="dashboard-hero-service-ring"/);
  assert.match(dashHtml, /Travel Tax/);
  assert.match(dashHtml, /journey-details-SOHO-2026-ZTRV01/);
});

test('Execution 15 / V1 User1 parity: DashboardCorrectionSummary renders 2-tab filter (Drafts + Requests) and DashboardMetrics matches User1 + empty non-User1 layout', async () => {
  const { DashboardCorrectionSummary } = await import('../dashboard/components/DashboardCorrectionSummary');
  const { DashboardMetrics } = await import('../dashboard/components/DashboardMetrics');

  const sampleCorrections = [{
    id: 'cor-ex15',
    transactionId: 'tx-ex15',
    ticketNumber: 'CORR-2026-15',
    challanNumber: 'NBR-CHL-15',
    reason: 'AY check',
    description: 'Update AY',
    status: 'Under Review' as const,
    createdAt: '2026-08-10T10:00:00Z',
  }];
  const sampleDrafts = [{
    id: 'draft-ex15',
    title: 'Advance Tax Q2',
    category: 'advance_tax' as const,
    items: [],
    updatedAt: '2026-11-20',
  }];

  const followUpRequestsHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardCorrectionSummary corrections={sampleCorrections} drafts={sampleDrafts} />
    </MemoryRouter>
  );
  assert.doesNotMatch(followUpRequestsHtml, /All \(/);
  assert.match(followUpRequestsHtml, /aria-pressed="true"[^>]*>Requests \(1\)/);
  assert.match(followUpRequestsHtml, /Drafts \(1\)/);
  assert.match(followUpRequestsHtml, /followup-continue-corr-cor-ex15/);

  const followUpDraftsHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardCorrectionSummary corrections={sampleCorrections} drafts={sampleDrafts} activeTab="drafts" />
    </MemoryRouter>
  );
  assert.match(followUpDraftsHtml, /aria-pressed="true"[^>]*>Drafts \(1\)/);
  assert.match(followUpDraftsHtml, /followup-continue-draft-draft-ex15/);

  const emptyMetricsHtml = renderWithProviders(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardMetrics
        totalPaid={0}
        completedChallansCount={0}
        draftsCount={0}
        beneficiariesCount={0}
        correctionsCount={0}
        selectedYear="2026-2027"
        availableYears={['2026-2027']}
        onYearChange={() => {}}
        selfPaid={0}
        paidForOthers={0}
        receivedTotal={0}
      />
    </MemoryRouter>
  );
  assert.match(emptyMetricsHtml, /taxpay-overview-feature/);
  assert.match(emptyMetricsHtml, /Make your first payment/);
});


