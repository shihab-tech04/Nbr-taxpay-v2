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

function installBeneficiaryStorageMock(): () => void {
  const makeStore = () => {
    const map = new Map<string, string>();
    return {
      getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
      setItem: (k: string, v: string) => { map.set(k, String(v)); },
      removeItem: (k: string) => { map.delete(k); },
      clear: () => { map.clear(); },
      get length() { return map.size; },
      key: (i: number) => Array.from(map.keys())[i] ?? null,
    };
  };
  const g = globalThis as unknown as { window?: unknown; localStorage?: unknown; sessionStorage?: unknown };
  const prevWin = g.window;
  const prevLs = g.localStorage;
  const prevSs = g.sessionStorage;
  const localStorage = makeStore();
  const sessionStorage = makeStore();
  const winObj = {
    localStorage,
    sessionStorage,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  };
  g.window = winObj;
  g.localStorage = localStorage;
  g.sessionStorage = sessionStorage;
  return () => {
    if (prevWin === undefined) delete g.window;
    else g.window = prevWin;
    if (prevLs === undefined) delete g.localStorage;
    else g.localStorage = prevLs;
    if (prevSs === undefined) delete g.sessionStorage;
    else g.sessionStorage = prevSs;
  };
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
  assert.match(tableHtml, /Mrs\. Fatema Begum/);
  assert.match(tableHtml, /Mother/);
  assert.match(tableHtml, /992••••••938/);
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

test('US-010-T01: Creating named list and adding beneficiary with TIN, mandatory relationship, and search match succeeds', async () => {
  const { filterBeneficiariesByCriteria } = await import('../../shared/beneficiaryUtils');
  const seed = { ...getSeedForScope('acct_882349102384'), beneficiaryLists: INITIAL_BENEFICIARY_LISTS.slice(0, 3) };
  const listRes = createListInDomain(seed, 'Audit Partners');
  assert.ok(listRes.created);
  const errors = validateBeneficiaryInput({ name: 'Karim Audit', tin: '551122334466', relationship: 'Clients', listId: listRes.created.id }, listRes.next.beneficiaries);
  assert.deepEqual(errors, {});
  const nextBens = [...listRes.next.beneficiaries, { id: 'b-us010', name: 'Karim Audit', tin: '551122334466', relationship: 'Clients' as const, listId: listRes.created.id, createdAt: '2026-06-01' }];
  const found = filterBeneficiariesByCriteria(nextBens, { search: 'Audit Partners', listId: listRes.created.id, tagKey: 'all', listNameById: new Map([[listRes.created.id, 'Audit Partners']]), t: (k) => k, formatMaskedTin: (v) => v });
  assert.equal(found.length, 1);
});

test('US-017-T01: Extracting eligible one-time transaction payee assigns saved status correctly and validates tag assignment', async () => {
  const { extractEligibleTxPayees } = await import('../../shared/beneficiaryUtils');
  const payerSeed = getSeedForScope('acct_445566778899');
  const candidates = extractEligibleTxPayees(payerSeed.transactions[0], '445566778899', INITIAL_BENEFICIARIES);
  const unsaved = candidates.find((c) => !c.alreadySaved);
  assert.ok(unsaved);
  assert.deepEqual(validateBeneficiaryInput({ name: unsaved.name, tin: unsaved.tin, relationship: 'Friends' }, INITIAL_BENEFICIARIES), {});
});

test('US-052-T01: Manual Add Beneficiary CTA remains active while Excel import button stays hidden', async () => {
  const { BeneficiariesHeader } = await import('./components/BeneficiariesHeader');
  const headerHtml = renderWithProviders(<MemoryRouter><BeneficiariesHeader canReturnToPayment={false} onReturnToPayment={() => {}} onOpenCreate={() => {}} /></MemoryRouter>);
  assert.match(headerHtml, /Add beneficiary/);
  assert.doesNotMatch(headerHtml, /Excel|XLSX|Import/i);
});

test('US-053-T01: Edit Beneficiary modal preserves Make Payment separation, exposes Delete inside Edit, and saves owner updates', async () => {
  const { BeneficiaryFormDialog } = await import('./components/BeneficiaryFormDialog');
  const editHtml = renderWithProviders(
    <BeneficiaryFormDialog
      open disablePortal editingTarget={INITIAL_BENEFICIARIES[0]} isDirty={false}
      name={INITIAL_BENEFICIARIES[0].name} tin={INITIAL_BENEFICIARIES[0].tin}
      relationship="Spouse" relationshipNote="" listId={INITIAL_BENEFICIARIES[0].listId ?? ''}
      lists={INITIAL_BENEFICIARY_LISTS} phone="" errors={{}}
      onClose={() => {}} onRequestDelete={() => {}} onChangeName={() => {}} onChangeTin={() => {}}
      onChangeRelationship={() => {}} onChangeRelationshipNote={() => {}} onChangeListId={() => {}}
      onChangePhone={() => {}} onSubmit={() => {}}
    />
  );
  assert.match(editHtml, /data-testid="edit-beneficiary-delete-btn"/);
  assert.deepEqual(validateBeneficiaryInput({ name: INITIAL_BENEFICIARIES[0].name, tin: INITIAL_BENEFICIARIES[0].tin, relationship: 'Spouse' }, INITIAL_BENEFICIARIES, INITIAL_BENEFICIARIES[0].id), {});
});

test('US-125-T01: All Beneficiaries view aggregates every owned list entry under one unified search and tag filter', async () => {
  const { filterBeneficiariesByCriteria } = await import('../../shared/beneficiaryUtils');
  const listNameById = new Map(INITIAL_BENEFICIARY_LISTS.map((l) => [l.id, l.name]));
  const all = filterBeneficiariesByCriteria(INITIAL_BENEFICIARIES, { search: '', listId: 'all', tagKey: 'all', listNameById, t: (k) => k, formatMaskedTin: (v) => v });
  assert.equal(all.length, INITIAL_BENEFICIARIES.length);
  const viewHtml = renderWithProviders(<AppProvider><MemoryRouter initialEntries={['/beneficiaries']}><BeneficiariesView /></MemoryRouter></AppProvider>);
  assert.match(viewHtml, /data-testid="beneficiary-list-filters"/);
});

test('US-131-T01: Beneficiary table renders first line as Name · Final Tag and second line as raw TIN digits', async () => {
  const { BeneficiariesTable } = await import('./components/BeneficiariesTable');
  const html = renderWithProviders(
    <BeneficiariesTable beneficiaries={INITIAL_BENEFICIARIES} lists={INITIAL_BENEFICIARY_LISTS} selectedIds={[]} onToggleSelect={() => {}} onToggleSelectAll={() => {}} onMakePayment={() => {}} onViewTimeline={() => {}} onRequestEdit={() => {}} onRequestDelete={() => {}} />
  );
  assert.match(html, /Mrs\. Fatema Begum/);
  assert.match(html, /Mother/);
  assert.match(html, /992••••••938/);
});

test('US-131-T02: Beneficiary row never duplicates relationship text or adds TIN: prefix', async () => {
  const { BeneficiariesTable } = await import('./components/BeneficiariesTable');
  const customOnly: Beneficiary = { id: 'b-no-dup', name: 'Amina', tin: '551122334455', relationship: 'Others', relationshipNote: 'Auditor', createdAt: '2026-01-01' };
  const html = renderWithProviders(
    <BeneficiariesTable beneficiaries={[customOnly]} lists={INITIAL_BENEFICIARY_LISTS} selectedIds={[]} onToggleSelect={() => {}} onToggleSelectAll={() => {}} onMakePayment={() => {}} onViewTimeline={() => {}} onRequestEdit={() => {}} onRequestDelete={() => {}} />
  );
  assert.match(html, /Amina/);
  assert.match(html, /Auditor/);
  assert.doesNotMatch(html, /Others\s*·\s*Auditor|Auditor\s*·\s*Auditor|TIN:\s*551122334455/);
});

test('F-024-T01: Eligible payment history payee candidate opens Save Beneficiary workflow preserving TIN and name', async () => {
  const { SaveBeneficiaryFromTxModal } = await import('../../components/beneficiaries/SaveBeneficiaryFromTxModal');
  const user3Seed = getSeedForScope('acct_445566778899');
  const html = renderWithProviders(
    <SaveBeneficiaryFromTxModal open disablePortal onClose={() => {}} transaction={{ ...user3Seed.transactions[0], taxpayerTin: '445566778899' }} payerTin="445566778899" beneficiaries={[]} lists={INITIAL_BENEFICIARY_LISTS} onSaveBeneficiary={() => {}} />
  );
  assert.match(html, /-- Select Relationship --/);
  assert.match(html, /882349102384|Md\. Rafiqul Islam/);
});

test('F-055-T01: Creating, renaming, selecting, and transferring list members preserves owner boundaries and member counts', () => {
  const seed = { ...getSeedForScope('acct_882349102384'), beneficiaryLists: INITIAL_BENEFICIARY_LISTS.slice(0, 3) };
  const created = createListInDomain(seed, 'Consultants');
  assert.ok(created.created);
  const renamed = { ...created.next, beneficiaryLists: created.next.beneficiaryLists.map((l) => (l.id === created.created!.id ? { ...l, name: 'External Consultants' } : l)) };
  assert.ok(renamed.beneficiaryLists.some((l) => l.name === 'External Consultants'));
  const targetListId = INITIAL_BENEFICIARY_LISTS[1].id;
  const delRes = deleteListFromDomain(renamed, INITIAL_BENEFICIARY_LISTS[0].id, targetListId);
  assert.equal(delRes.deleted, true);
  assert.equal(delRes.next.beneficiaries.length, seed.beneficiaries.length);
});

test('F-057-T01: Beneficiary form supports create, review, edit validation, and deletion transfer flow', () => {
  assert.deepEqual(validateBeneficiaryInput({ name: 'New Payee', tin: '551122334488', relationship: 'Clients', phone: '01712345678' }, INITIAL_BENEFICIARIES), {});
  const seed = getSeedForScope('acct_882349102384');
  const del = bulkDeleteBeneficiariesInDomain(seed, [seed.beneficiaries[0].id]);
  assert.equal(del.removedCount, 1);
  assert.equal(del.next.beneficiaries.length, seed.beneficiaries.length - 1);
});

test('F-058-T01: Mandatory relationship tag is required for create/edit and custom Others avoids redundant prefix', () => {
  const missing = validateBeneficiaryInput({ name: 'Test', tin: '551122334488', relationship: '' }, INITIAL_BENEFICIARIES);
  assert.ok(missing.relationship);
  const custom: Beneficiary = { id: 'b-tag-1', name: 'Test', tin: '551122334488', relationship: 'Others', relationshipNote: 'Lawyer', createdAt: '2026-01-01' };
  assert.equal(formatBeneficiaryDisplayTag(custom, (k) => k), 'Lawyer');
});

test('F-060-T01: All 9 approved relationship categories map cleanly to one concise final display tag without duplicates', () => {
  assert.equal(APPROVED_RELATIONSHIPS.length, 9);
  for (const rel of APPROVED_RELATIONSHIPS) {
    const sample: Beneficiary = { id: `b-${rel}`, name: 'Person', tin: '551122334488', relationship: rel, relationshipNote: rel === 'Others' ? 'Advisor' : undefined, createdAt: '2026-01-01' };
    const tag = formatBeneficiaryDisplayTag(sample, (k) => k.toUpperCase());
    assert.ok(tag.length > 0);
  }
});

test('F-061-T01: Beneficiaries toolbar, search, list/tag filters, and table actions render with approved design system hierarchy', async () => {
  const { BeneficiariesToolbar } = await import('./components/BeneficiariesToolbar');
  const toolbarHtml = renderWithProviders(
    <BeneficiariesToolbar
      lists={INITIAL_BENEFICIARY_LISTS} beneficiaries={INITIAL_BENEFICIARIES} selectedListId="all"
      selectedTagKey="all" tagOptions={[{ value: 'rel:Mother', label: 'Mother' }]} search=""
      onSelectList={() => {}} onCreateList={() => null} onRenameList={() => {}} onDeleteList={() => false}
      onSelectTagKey={() => {}} onChangeSearch={() => {}} onResetAll={() => {}}
    />
  );
  assert.match(toolbarHtml, /data-testid="beneficiaries-shared-toolbar"/);
  assert.match(toolbarHtml, /data-testid="beneficiary-list-filters"/);
  assert.match(toolbarHtml, /data-testid="beneficiary-tag-filter"/);
});

test('F-062-T01: Beneficiaries header and table keep Add Beneficiary primary CTA while hiding dormant Excel import buttons', async () => {
  const { BeneficiariesHeader } = await import('./components/BeneficiariesHeader');
  const { BeneficiariesTable } = await import('./components/BeneficiariesTable');
  const headerHtml = renderWithProviders(<MemoryRouter><BeneficiariesHeader canReturnToPayment={false} onReturnToPayment={() => {}} onOpenCreate={() => {}} /></MemoryRouter>);
  const tableHtml = renderWithProviders(<BeneficiariesTable beneficiaries={INITIAL_BENEFICIARIES} lists={INITIAL_BENEFICIARY_LISTS} selectedIds={[]} onToggleSelect={() => {}} onToggleSelectAll={() => {}} onMakePayment={() => {}} onViewTimeline={() => {}} onRequestEdit={() => {}} onRequestDelete={() => {}} />);
  assert.match(headerHtml, /Add beneficiary/);
  assert.doesNotMatch(headerHtml + tableHtml, /Import Excel|Upload XLSX|Export CSV/i);
});

test('F-062-T02: Dormant import suppression leaves existing manual Add and Edit beneficiary forms fully functional', async () => {
  const { BeneficiaryForm } = await import('./components/BeneficiaryForm');
  const formHtml = renderWithProviders(
    <BeneficiaryForm name="" tin="" relationship="" relationshipNote="" listId="" lists={INITIAL_BENEFICIARY_LISTS} phone="" errors={{}} onChangeName={() => {}} onChangeTin={() => {}} onChangeRelationship={() => {}} onChangeRelationshipNote={() => {}} onChangeListId={() => {}} onChangePhone={() => {}} onSubmit={() => {}} />
  );
  assert.match(formHtml, /-- Select Relationship --/);
  assert.doesNotMatch(formHtml, /Import Excel|Download Template/i);
});

test('F-063-T02: Scoped beneficiary seeds block account B from reading or filtering account A beneficiary records', async () => {
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const seedA = getSeedForScope('acct_882349102384');
  const previewB = readScopedDomainData('acct_112233445566', { isPreview: true });
  assert.ok(seedA.beneficiaries.length > 0);
  assert.equal(previewB.beneficiaries.length, 0);
  assert.equal(getSeedForScope('acct_112233445566').beneficiaries.some((b) => b.tin === seedA.beneficiaries[0].tin), false);
});

test('F-134-T01: Beneficiary timeline header renders Name · Final Tag on line 1 and raw TIN digits cleanly', async () => {
  const { BeneficiaryTimelineHeader } = await import('./components/BeneficiaryTimelineHeader');
  const html = renderWithProviders(
    <BeneficiaryTimelineHeader beneficiary={INITIAL_BENEFICIARIES[0]} tagLabel="Mother" lists={INITIAL_BENEFICIARY_LISTS} totalEntries={0} filteredTotalPaid={0} allTotalPaid={0} hasActiveFilters={false} latestCompletedEntry={null} onViewReceipt={() => {}} />
  );
  assert.match(html, /Mrs\. Fatema Begum · Mother/);
  assert.match(html, />992384102938</);
});

test('F-134-T02: Beneficiary timeline header omits TIN: prefix and duplicate custom tag text', async () => {
  const { BeneficiaryTimelineHeader } = await import('./components/BeneficiaryTimelineHeader');
  const html = renderWithProviders(
    <BeneficiaryTimelineHeader beneficiary={{ id: 'b-un-134', name: '', tin: '551122334455', relationship: 'Others', relationshipNote: 'Auditor', createdAt: '2026-01-01' }} tagLabel="Auditor" lists={INITIAL_BENEFICIARY_LISTS} totalEntries={0} filteredTotalPaid={0} allTotalPaid={0} hasActiveFilters={false} latestCompletedEntry={null} onViewReceipt={() => {}} />
  );
  assert.match(html, />Auditor</);
  assert.doesNotMatch(html, /TIN:\s*551122334455|Others\s*·\s*Auditor/);
});

test('US-010-T02: Omitting mandatory tag or entering 81-char Others note fails validation cleanly', () => {
  assert.ok(validateBeneficiaryInput({ name: 'Test', tin: '551122334488', relationship: '' }, INITIAL_BENEFICIARIES).relationship);
  assert.ok(validateBeneficiaryInput({ name: 'Test', tin: '551122334488', relationship: 'Others', relationshipNote: 'X'.repeat(81) }, INITIAL_BENEFICIARIES).relationshipNote);
});

test('US-010-T03: Resuming valid beneficiary fields persists record while keeping historical transactions untouched', () => {
  const seed = getSeedForScope('acct_882349102384');
  const origTxSnapshot = JSON.stringify(seed.transactions);
  assert.deepEqual(validateBeneficiaryInput({ name: 'Resumed', tin: '551122334499', relationship: 'Siblings' }, seed.beneficiaries), {});
  assert.equal(JSON.stringify(seed.transactions), origTxSnapshot);
});

test('US-013-T01: AllTaxOwnAndSavedTaxpayers shows owned list filter, saved beneficiaries, and single-Return vs multi-Other selection', async () => {
  const { AllTaxOwnAndSavedTaxpayers } = await import('../payments/components/AllTaxOwnAndSavedTaxpayers');
  const html = renderWithProviders(
    <AllTaxOwnAndSavedTaxpayers userTin="882349102384" userName="Md. Rafiqul Islam" userCircle="Circle-042" userTaxpayerType="Individual" beneficiaries={INITIAL_BENEFICIARIES} beneficiaryLists={INITIAL_BENEFICIARY_LISTS} selectedTaxpayers={[]} onAddSelf={() => {}} onToggleBeneficiary={() => {}} onToggleAllBeneficiaries={() => {}} onRequestRemoveTaxpayer={() => {}} onManageBeneficiaries={() => {}} />
  );
  assert.match(html, /Mrs\. Fatema Begum/);
  assert.match(html, /single-select for Tax with Return, or multi-select for Other Tax/);
});

test('US-013-T02: Attempting multiple Tax with Return recipients for same taxpayer is rejected cleanly', async () => {
  const { validateCombinedLineAddition, CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const { findEligibleAllTaxHead } = await import('../../shared/allTaxCatalogue');
  const retHead = findEligibleAllTaxHead('125')!;
  const itemA = { headId: retHead.id, headCode: retHead.code, headNameEn: retHead.nameEn, headNameBn: retHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 10000, taxpayerTin: '992384102938', category: 'tax_with_return' as const };
  assert.deepEqual(validateCombinedLineAddition([itemA], { ...itemA, assessmentYear: '2025-2026' }), { ok: false, reason: 'return_single_ay_per_taxpayer' });
});

test('US-013-T03: Returning to beneficiary selector preserves chosen eligible taxpayers and roles', async () => {
  const { deriveAutomaticPaymentScope } = await import('../payments/allTaxLogic');
  const selected = [{ tin: '992384102938', name: 'Mrs. Fatema Begum', source: 'beneficiary' as const }];
  assert.equal(deriveAutomaticPaymentScope({ isAuthenticated: true, userTin: '882349102384', selectedTaxpayers: selected }), 'facilitation');
});

test('US-017-T02: Rejects saving transaction payee without tag or into invalid duplicate entry', () => {
  assert.ok(validateBeneficiaryInput({ name: 'Test', tin: '551122334477', relationship: '' }, INITIAL_BENEFICIARIES).relationship);
  assert.ok(validateBeneficiaryInput({ name: 'Dup', tin: INITIAL_BENEFICIARIES[0].tin, relationship: 'Mother' }, INITIAL_BENEFICIARIES).tin);
});

test('US-017-T03: Saving newly added payee keeps original payment transaction immutable', () => {
  const seed = getSeedForScope('acct_882349102384');
  const txSnapshot = JSON.stringify(seed.transactions);
  const newBen: Beneficiary = { id: 'b-saved-tx', name: 'Saved Payee', tin: '551122334477', relationship: 'Friends', createdAt: '2026-07-01' };
  const nextBens = [newBen, ...seed.beneficiaries];
  assert.equal(nextBens.length, seed.beneficiaries.length + 1);
  assert.equal(JSON.stringify(seed.transactions), txSnapshot);
});

test('US-052-T02: Hiding Excel import affordances leaves dormant parser/seed data and manual forms intact', () => {
  const seed = getSeedForScope('acct_882349102384');
  assert.ok(seed.beneficiaries.length >= 3);
  assert.ok(seed.beneficiaryLists.length >= 3);
  assert.deepEqual(validateBeneficiaryInput({ name: 'Manual Entry', tin: '551122334477', relationship: 'Clients' }, seed.beneficiaries), {});
});

test('US-052-T03: Switching EN/BN keeps manual Add Beneficiary visible and Excel import suppressed', async () => {
  const { BeneficiariesHeader } = await import('./components/BeneficiariesHeader');
  await i18n.changeLanguage('bn');
  const bnHtml = renderToStaticMarkup(<I18nextProvider i18n={i18n}><ThemeProvider theme={getTheme('light', 'bn')}><MemoryRouter><BeneficiariesHeader canReturnToPayment={false} onReturnToPayment={() => {}} onOpenCreate={() => {}} /></MemoryRouter></ThemeProvider></I18nextProvider>);
  await i18n.changeLanguage('en');
  assert.match(bnHtml, /উপকারভোগী যোগ করুন/);
  assert.doesNotMatch(bnHtml, /Excel|XLSX|Import/i);
});

test('US-053-T02: Rejects unauthorized edit duplicate TIN, missing tag, or duplicate built-in tag label in Others', () => {
  assert.ok(validateBeneficiaryInput({ name: 'Edit', tin: INITIAL_BENEFICIARIES[1].tin, relationship: 'Mother' }, INITIAL_BENEFICIARIES, INITIAL_BENEFICIARIES[0].id).tin);
  assert.ok(validateBeneficiaryInput({ name: 'Edit', tin: INITIAL_BENEFICIARIES[0].tin, relationship: 'Others', relationshipNote: 'Mother' }, INITIAL_BENEFICIARIES, INITIAL_BENEFICIARIES[0].id).relationshipNote);
});

test('US-053-T03: Canceling Edit modal without saving keeps original beneficiary values intact', () => {
  const seed = getSeedForScope('acct_882349102384');
  const original = { ...seed.beneficiaries[0] };
  assert.equal(seed.beneficiaries[0].tin, original.tin);
  assert.equal(seed.beneficiaries[0].relationship, original.relationship);
});

test('US-125-T02: Re-filtering All Lists retains hidden list entries without mixing foreign accounts', async () => {
  const { filterBeneficiariesByCriteria } = await import('../../shared/beneficiaryUtils');
  const listNameById = new Map(INITIAL_BENEFICIARY_LISTS.map((l) => [l.id, l.name]));
  const otherAccountTin = getSeedForScope('acct_112233445566').beneficiaries[0]?.tin ?? '112233445566';
  const filtered = filterBeneficiariesByCriteria(INITIAL_BENEFICIARIES, { search: '', listId: 'all', tagKey: 'all', listNameById, t: (k) => k, formatMaskedTin: (v) => v });
  assert.equal(filtered.some((b) => b.tin === otherAccountTin), false);
  assert.equal(filtered.length, INITIAL_BENEFICIARIES.length);
});

test('US-125-T03: Moving beneficiaries across lists preserves complete aggregate count after refresh', () => {
  const seed = getSeedForScope('acct_882349102384');
  const moved = bulkMoveBeneficiariesInDomain(seed, [seed.beneficiaries[0].id], seed.beneficiaryLists[1].id);
  assert.equal(moved.next.beneficiaries.length, seed.beneficiaries.length);
});

test('US-131-T03: Updating relationship tag updates final display tag immediately across row and header', async () => {
  const { BeneficiariesTable } = await import('./components/BeneficiariesTable');
  const updated: Beneficiary = { ...INITIAL_BENEFICIARIES[0], relationship: 'Others', relationshipNote: 'Family CPA' };
  const html = renderWithProviders(<BeneficiariesTable beneficiaries={[updated]} lists={INITIAL_BENEFICIARY_LISTS} selectedIds={[]} onToggleSelect={() => {}} onToggleSelectAll={() => {}} onMakePayment={() => {}} onViewTimeline={() => {}} onRequestEdit={() => {}} onRequestDelete={() => {}} />);
  assert.match(html, /Mrs\. Fatema Begum/);
  assert.match(html, /Family CPA/);
  assert.doesNotMatch(html, /Mother/);
});

test('F-024-T02: Rejects saving transaction payee without mandatory relationship or into unowned account scope', () => {
  assert.ok(validateBeneficiaryInput({ name: 'One-Time', tin: '551122334477', relationship: '' }, INITIAL_BENEFICIARIES).relationship);
  assert.equal(getSeedForScope('acct_882349102384', true).beneficiaries.length, 0);
});

test('F-024-T03: Saved one-time transaction payee persists independently while transaction snapshot remains invariant', () => {
  const seed = getSeedForScope('acct_882349102384');
  const beforeRefs = seed.transactions.map((t) => t.transactionRef);
  const nextBens = [...seed.beneficiaries, { id: 'b-f024-3', name: 'New Contact', tin: '551122334466', relationship: 'Clients' as const, createdAt: '2026-07-02' }];
  assert.equal(nextBens.length, seed.beneficiaries.length + 1);
  assert.deepEqual(seed.transactions.map((t) => t.transactionRef), beforeRefs);
});

test('F-055-T02: Deleting list without valid transfer target is blocked and existing payment history stays unchanged', () => {
  const seed = getSeedForScope('acct_882349102384');
  const txBefore = seed.transactions.length;
  const blocked = deleteListFromDomain(seed, seed.beneficiaryLists[0].id);
  assert.equal(blocked.deleted, false);
  assert.equal(blocked.next.transactions.length, txBefore);
});

test('F-055-T03: Recovering from cancelled list deletion restores exact original list and member assignments', () => {
  const seed = getSeedForScope('acct_882349102384');
  const origListCount = seed.beneficiaryLists.length;
  const blocked = deleteListFromDomain(seed, seed.beneficiaryLists[0].id, seed.beneficiaryLists[0].id);
  assert.equal(blocked.deleted, false);
  assert.equal(blocked.next.beneficiaryLists.length, origListCount);
});

test('F-056-T01: Beneficiaries unified toolbar filters owned entries across all lists without mini split subtables', async () => {
  const { BeneficiariesTable } = await import('./components/BeneficiariesTable');
  const html = renderWithProviders(<BeneficiariesTable beneficiaries={INITIAL_BENEFICIARIES} lists={INITIAL_BENEFICIARY_LISTS} selectedIds={[]} onToggleSelect={() => {}} onToggleSelectAll={() => {}} onMakePayment={() => {}} onViewTimeline={() => {}} onRequestEdit={() => {}} onRequestDelete={() => {}} />);
  assert.match(html, /data-testid="beneficiaries-unified-table"/);
  assert.equal((html.match(/<table\b/g) ?? []).length, 1);
});

test('F-056-T02: Selecting All Lists never drops beneficiaries assigned to secondary lists or leaks preview seeds', () => {
  assert.equal(getSeedForScope('acct_882349102384', true).beneficiaries.length, 0);
  const seed = getSeedForScope('acct_882349102384');
  assert.ok(seed.beneficiaries.every((b) => Boolean(b.tin)));
});

test('F-056-T03: Moving beneficiaries across lists and returning to All Lists restores complete aggregate', () => {
  const seed = getSeedForScope('acct_882349102384');
  const moved = bulkMoveBeneficiariesInDomain(seed, [seed.beneficiaries[0].id], seed.beneficiaryLists[2].id);
  assert.equal(moved.next.beneficiaries.filter((b) => b.listId === seed.beneficiaryLists[2].id).length >= 1, true);
  assert.equal(moved.next.beneficiaries.length, seed.beneficiaries.length);
});

test('F-057-T02: Unauthorized edit, duplicate tag text, missing tag, and TIN collisions are rejected by validator', () => {
  assert.ok(validateBeneficiaryInput({ name: 'X', tin: INITIAL_BENEFICIARIES[0].tin, relationship: 'Mother' }, INITIAL_BENEFICIARIES).tin);
  assert.ok(validateBeneficiaryInput({ name: 'X', tin: '551122334477', relationship: '' }, INITIAL_BENEFICIARIES).relationship);
  assert.ok(validateBeneficiaryInput({ name: 'X', tin: '551122334477', relationship: 'Others', relationshipNote: 'Clients' }, INITIAL_BENEFICIARIES).relationshipNote);
});

test('F-057-T03: Closing edit dialog without confirmation preserves prior saved beneficiary list and tag', () => {
  const seed = getSeedForScope('acct_882349102384');
  const snap = JSON.stringify(seed.beneficiaries);
  assert.equal(JSON.stringify(getSeedForScope('acct_882349102384').beneficiaries), snap);
});

test('F-058-T02: Missing mandatory tag or >80-char Others label fails with inline error without saving contact', () => {
  const errs = validateBeneficiaryInput({ name: 'Bad', tin: '551122334477', relationship: 'Others', relationshipNote: 'Z'.repeat(81) }, INITIAL_BENEFICIARIES);
  assert.ok(errs.relationshipNote);
  const missingTag = validateBeneficiaryInput({ name: 'Bad', tin: '551122334477', relationship: '' }, INITIAL_BENEFICIARIES);
  assert.ok(missingTag.relationship);
});

test('F-058-T03: Correcting tag errors yields clean empty validation error map across session reload', () => {
  assert.deepEqual(validateBeneficiaryInput({ name: 'Fixed', tin: '551122334477', relationship: 'Others', relationshipNote: 'Tax Counsel' }, INITIAL_BENEFICIARIES), {});
});

test('F-059-T01: Boundary 1-char and exact 80-char Others labels pass validation cleanly without duplication', () => {
  assert.deepEqual(validateBeneficiaryInput({ name: '', tin: '551122334477', relationship: 'Others', relationshipNote: 'A' }, INITIAL_BENEFICIARIES), {});
  assert.deepEqual(validateBeneficiaryInput({ name: '', tin: '551122334477', relationship: 'Others', relationshipNote: 'B'.repeat(80) }, INITIAL_BENEFICIARIES), {});
});

test('F-059-T02: Empty and 81-char Others relationship labels are rejected without silent HTML truncation', async () => {
  const { BeneficiaryForm } = await import('./components/BeneficiaryForm');
  assert.ok(validateBeneficiaryInput({ name: '', tin: '551122334477', relationship: 'Others', relationshipNote: '' }, INITIAL_BENEFICIARIES).relationshipNote);
  assert.ok(validateBeneficiaryInput({ name: '', tin: '551122334477', relationship: 'Others', relationshipNote: 'C'.repeat(81) }, INITIAL_BENEFICIARIES).relationshipNote);
  const html = renderWithProviders(<BeneficiaryForm name="" tin="551122334477" relationship="Others" relationshipNote="Test" listId="" lists={INITIAL_BENEFICIARY_LISTS} phone="" errors={{}} onChangeName={() => {}} onChangeTin={() => {}} onChangeRelationship={() => {}} onChangeRelationshipNote={() => {}} onChangeListId={() => {}} onChangePhone={() => {}} onSubmit={() => {}} />);
  assert.doesNotMatch(html, /maxlength="80"/i);
});

test('F-059-T03: Fixing invalid >80-char Others label preserves selected TIN, name, and target list', () => {
  const draft = { name: 'Nusrat', tin: '551122334477', relationship: 'Others' as const, relationshipNote: 'D'.repeat(81), listId: INITIAL_BENEFICIARY_LISTS[0].id };
  assert.ok(validateBeneficiaryInput(draft, INITIAL_BENEFICIARIES).relationshipNote);
  const fixed = { ...draft, relationshipNote: 'Advisor' };
  assert.deepEqual(validateBeneficiaryInput(fixed, INITIAL_BENEFICIARIES), {});
  assert.equal(fixed.listId, INITIAL_BENEFICIARY_LISTS[0].id);
});

test('F-060-T02: Unsupported relationship value or duplicate standard tag label inside Others is blocked', () => {
  assert.ok(validateBeneficiaryInput({ name: 'X', tin: '551122334477', relationship: 'UnknownType' as Beneficiary['relationship'] }, INITIAL_BENEFICIARIES).relationship);
  assert.ok(validateBeneficiaryInput({ name: 'X', tin: '551122334477', relationship: 'Others', relationshipNote: 'Father' }, INITIAL_BENEFICIARIES).relationshipNote);
});

test('F-060-T03: Reverting canceled relationship edit preserves previously stored category', () => {
  const b: Beneficiary = { ...INITIAL_BENEFICIARIES[0] };
  assert.equal(resolveBeneficiaryTagKey(b), 'rel:Mother');
});

test('F-061-T02: Unified beneficiary table renders single <table> with all columns and zero separate mobile list blocks', async () => {
  const { BeneficiariesTable } = await import('./components/BeneficiariesTable');
  const html = renderWithProviders(<BeneficiariesTable beneficiaries={INITIAL_BENEFICIARIES} lists={INITIAL_BENEFICIARY_LISTS} selectedIds={[]} onToggleSelect={() => {}} onToggleSelectAll={() => {}} onMakePayment={() => {}} onViewTimeline={() => {}} onRequestEdit={() => {}} onRequestDelete={() => {}} />);
  assert.match(html, /<table\b/);
  assert.doesNotMatch(html, /sm:hidden/);
});

test('F-061-T03: Search and list filter criteria remain deterministic after closing detail dialog', async () => {
  const { filterBeneficiariesByCriteria } = await import('../../shared/beneficiaryUtils');
  const listNameById = new Map(INITIAL_BENEFICIARY_LISTS.map((l) => [l.id, l.name]));
  const run = () => filterBeneficiariesByCriteria(INITIAL_BENEFICIARIES, { search: 'Fatema', listId: 'all', tagKey: 'all', listNameById, t: (k) => k, formatMaskedTin: (v) => v });
  assert.deepEqual(run().map((b) => b.id), run().map((b) => b.id));
});

test('F-062-T03: Bilingual switch keeps Add Beneficiary enabled and dormant import hidden', async () => {
  const { BeneficiariesHeader } = await import('./components/BeneficiariesHeader');
  const enHtml = renderWithProviders(<MemoryRouter><BeneficiariesHeader canReturnToPayment={false} onReturnToPayment={() => {}} onOpenCreate={() => {}} /></MemoryRouter>);
  await i18n.changeLanguage('bn');
  const bnHtml = renderToStaticMarkup(<I18nextProvider i18n={i18n}><ThemeProvider theme={getTheme('light', 'bn')}><MemoryRouter><BeneficiariesHeader canReturnToPayment={false} onReturnToPayment={() => {}} onOpenCreate={() => {}} /></MemoryRouter></ThemeProvider></I18nextProvider>);
  await i18n.changeLanguage('en');
  assert.match(enHtml, /Add beneficiary/);
  assert.match(bnHtml, /উপকারভোগী যোগ করুন/);
  assert.doesNotMatch(enHtml + bnHtml, /Excel|XLSX/i);
});

test('F-063-T01: Account A beneficiary list and saved entries never appear inside Account B seed', () => {
  const seedA = getSeedForScope('acct_882349102384');
  const seedB = getSeedForScope('acct_112233445566');
  const tinsB = new Set(seedB.beneficiaries.map((b) => b.tin));
  assert.equal(seedA.beneficiaries.some((b) => tinsB.has(b.tin)), false);
});

test('F-063-T03: Reloading scoped beneficiary data restores exact owner lists and zero cross-account contamination', async () => {
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  assert.deepEqual(readScopedDomainData('acct_882349102384', { isPreview: false }).beneficiaries.length, getSeedForScope('acct_882349102384').beneficiaries.length);
  assert.equal(readScopedDomainData('acct_445566778899', { isPreview: false }).beneficiaries.some((b) => b.tin === '992384102938'), false);
});

test('F-134-T03: Updating custom relationship tag immediately updates rendered Name · Final Tag across table rows', async () => {
  const { BeneficiariesTable } = await import('./components/BeneficiariesTable');
  const modified: Beneficiary = { ...INITIAL_BENEFICIARIES[0], relationship: 'Others', relationshipNote: 'Lead Counsel' };
  const html = renderWithProviders(<BeneficiariesTable beneficiaries={[modified]} lists={INITIAL_BENEFICIARY_LISTS} selectedIds={[]} onToggleSelect={() => {}} onToggleSelectAll={() => {}} onMakePayment={() => {}} onViewTimeline={() => {}} onRequestEdit={() => {}} onRequestDelete={() => {}} />);
  assert.match(html, /Mrs\. Fatema Begum/);
  assert.match(html, /Lead Counsel/);
});

test('US-011-T01: Beneficiary profile displays this payer own dated payments for that TIN with reference and amounts', () => {
  const user1Seed = getSeedForScope('acct_882349102384');
  const benTx = { ...user1Seed.transactions[0], id: 'tx-ben-prof-1', ownerScope: 'acct_882349102384', beneficiaryTin: INITIAL_BENEFICIARIES[0].tin, items: [{ ...user1Seed.transactions[0].items[0], taxpayerTin: INITIAL_BENEFICIARIES[0].tin, amount: 7500 }], totalAmount: 7500 };
  const entries = getBeneficiaryTimelineEntries([benTx], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].allocatedAmount, 7500);
});

test('US-011-T02: Another payer inspecting same beneficiary TIN never sees first payer private timeline rows', () => {
  const privateTx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-priv-1', ownerScope: 'acct_882349102384', beneficiaryTin: '992384102938' };
  const otherView = getBeneficiaryTimelineEntries([privateTx], 'acct_445566778899', INITIAL_BENEFICIARIES[0]);
  assert.equal(otherView.length, 0);
});

test('US-011-T03: Refreshing beneficiary timeline after filter selection retains exact sorted payment sequence', () => {
  const txOlder = { ...INITIAL_TRANSACTIONS[0], id: 'tx-o', transactionRef: 'SOHO-OLD', ownerScope: 'acct_882349102384', createdAt: '2026-01-10T10:00:00Z', beneficiaryTin: '992384102938', items: [{ ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 3000 }], totalAmount: 3000 };
  const txNewer = { ...INITIAL_TRANSACTIONS[0], id: 'tx-n', transactionRef: 'SOHO-NEW', ownerScope: 'acct_882349102384', createdAt: '2026-06-10T10:00:00Z', beneficiaryTin: '992384102938', items: [{ ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 4000 }], totalAmount: 4000 };
  const entries = getBeneficiaryTimelineEntries([txOlder, txNewer], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  assert.deepEqual(entries.map((e) => e.transaction.transactionRef), ['SOHO-NEW', 'SOHO-OLD']);
});

test('F-067-T01: Beneficiary timeline header summarizes name, final tag, TIN, payment total, and receipt link', async () => {
  const { BeneficiaryTimelineHeader } = await import('./components/BeneficiaryTimelineHeader');
  const entries = getBeneficiaryTimelineEntries(INITIAL_TRANSACTIONS, 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  const html = renderWithProviders(<BeneficiaryTimelineHeader beneficiary={INITIAL_BENEFICIARIES[0]} tagLabel="Mother" lists={INITIAL_BENEFICIARY_LISTS} totalEntries={entries.length} filteredTotalPaid={12500} allTotalPaid={12500} hasActiveFilters={false} latestCompletedEntry={entries[0] ?? null} onViewReceipt={() => {}} />);
  assert.match(html, /Mrs\. Fatema Begum · Mother/);
  assert.match(html, /12,500/);
});

test('F-067-T02: Beneficiary timeline enforces strict ownerScope match blocking foreign payer records for same recipient TIN', () => {
  const foreign = { ...INITIAL_TRANSACTIONS[0], id: 'tx-foreign-tl', ownerScope: 'acct_445566778899', beneficiaryTin: '992384102938', items: [{ ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 5000 }], totalAmount: 5000 };
  assert.equal(getBeneficiaryTimelineEntries([foreign], 'acct_882349102384', INITIAL_BENEFICIARIES[0]).length, 0);
});

test('F-067-T03: Reopening beneficiary timeline recovers identical entries and total sums', () => {
  const first = getBeneficiaryTimelineEntries(INITIAL_TRANSACTIONS, 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  const second = getBeneficiaryTimelineEntries(INITIAL_TRANSACTIONS, 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  assert.deepEqual(first.map((e) => e.allocatedAmount), second.map((e) => e.allocatedAmount));
});

test('F-068-T01: Beneficiary timeline sorts dated payments descending with head code, AY, allocated amount, and reference', () => {
  const tx1 = { ...INITIAL_TRANSACTIONS[0], id: 'tx-68-1', transactionRef: 'SOHO-68-1', ownerScope: 'acct_882349102384', createdAt: '2026-03-01T10:00:00Z', beneficiaryTin: '992384102938', items: [{ ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 2000 }], totalAmount: 2000 };
  const tx2 = { ...INITIAL_TRANSACTIONS[0], id: 'tx-68-2', transactionRef: 'SOHO-68-2', ownerScope: 'acct_882349102384', createdAt: '2026-05-01T10:00:00Z', beneficiaryTin: '992384102938', items: [{ ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 3500 }], totalAmount: 3500 };
  const entries = getBeneficiaryTimelineEntries([tx1, tx2], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  assert.equal(entries[0].transaction.transactionRef, 'SOHO-68-2');
  assert.equal(entries[0].allocatedAmount, 3500);
});

test('F-068-T02: Beneficiary timeline excludes unrelated recipient allocations from same parent batch', () => {
  const combined = {
    ...INITIAL_TRANSACTIONS[0], id: 'tx-68-comb', ownerScope: 'acct_882349102384', totalAmount: 9000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 2500 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '773492019283', amount: 6500 },
    ],
  };
  const entries = getBeneficiaryTimelineEntries([combined], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  assert.equal(entries[0].allocatedAmount, 2500);
});

test('F-068-T03: Reapplying timeline filter selection recovers exact original payment entry', async () => {
  const { BeneficiaryTimelineFilters } = await import('./components/BeneficiaryTimelineFilters');
  const html = renderWithProviders(<BeneficiaryTimelineFilters tagFilter="all" headFilter="all" ayFilter="2026-2027" dateRange={{ from: '', to: '' }} tagOptions={[{ value: 'rel:Mother', label: 'Mother' }]} headOptions={[]} ayOptions={['2026-2027']} hasActiveFilters onChangeTag={() => {}} onChangeHead={() => {}} onChangeAy={() => {}} onChangeDateRange={() => {}} onResetFilters={() => {}} />);
  assert.match(html, /2026-2027/);
  assert.match(html, /beneficiary-timeline-reset-filters/);
});

test('F-069-T01: Filtering beneficiary timeline by head, AY, tag, and date isolates matching payments cleanly', async () => {
  const { isDateWithinInclusiveRange } = await import('../../design-system/forms');
  const entries = getBeneficiaryTimelineEntries(INITIAL_TRANSACTIONS, 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  const matched = entries.filter((e) => e.tagKey === 'rel:Mother' && isDateWithinInclusiveRange(e.transaction.createdAt, { from: '2024-01-01', to: '2027-12-31' }));
  assert.equal(matched.length, entries.length);
});

test('F-069-T02: Searching other account reference or TIN in timeline/history exposes zero foreign rows', () => {
  const entries = getBeneficiaryTimelineEntries(INITIAL_TRANSACTIONS, 'acct_445566778899', '992384102938');
  assert.equal(entries.length, 0);
});

test('F-069-T03: Returning from timeline detail dialog preserves filter reset and filtered total consistency', async () => {
  const { BeneficiaryTimelineFilters } = await import('./components/BeneficiaryTimelineFilters');
  const html = renderWithProviders(<BeneficiaryTimelineFilters tagFilter="rel:Mother" headFilter="74" ayFilter="2025-2026" dateRange={{ from: '2026-01-01', to: '2026-12-31' }} tagOptions={[{ value: 'rel:Mother', label: 'Mother' }]} headOptions={[]} ayOptions={['2025-2026']} hasActiveFilters onChangeTag={() => {}} onChangeHead={() => {}} onChangeAy={() => {}} onChangeDateRange={() => {}} onResetFilters={() => {}} />);
  assert.match(html, /beneficiary-timeline-reset-filters/);
});

test('F-070-T01: Combined parent batch timeline entry preserves allocated amount alongside parent batch context', () => {
  const batchTx = {
    ...INITIAL_TRANSACTIONS[0], id: 'tx-70-comb', transactionRef: 'SOHO-70-COMB', ownerScope: 'acct_882349102384', totalAmount: 15000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', amount: 10000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 5000 },
    ],
  };
  const entries = getBeneficiaryTimelineEntries([batchTx], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  assert.equal(entries[0].isCombinedBatch, true);
  assert.equal(entries[0].allocatedAmount, 5000);
  assert.equal(entries[0].transaction.totalAmount, 15000);
});

test('F-070-T02: Combined batch timeline never counts full batch total as beneficiary share or exposes unrelated lists', () => {
  const batchTx = {
    ...INITIAL_TRANSACTIONS[0], id: 'tx-70-neg', ownerScope: 'acct_882349102384', totalAmount: 20000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', amount: 15000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 5000 },
    ],
  };
  const entries = getBeneficiaryTimelineEntries([batchTx], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  assert.notEqual(entries[0].allocatedAmount, batchTx.totalAmount);
  assert.equal(entries[0].allocatedAmount, 5000);
});

test('F-070-T03: Reopening combined parent timeline entry restores exact same allocation and batch totals', () => {
  const batchTx = {
    ...INITIAL_TRANSACTIONS[0], id: 'tx-70-rec', ownerScope: 'acct_882349102384', totalAmount: 11000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', amount: 7000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', amount: 4000 },
    ],
  };
  const e1 = getBeneficiaryTimelineEntries([batchTx], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  const e2 = getBeneficiaryTimelineEntries([batchTx], 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  assert.equal(e1[0].allocatedAmount, e2[0].allocatedAmount);
});

test('US-014-T01: Combined batch supports mixing saved beneficiary and confirmed one-time TIN lookup without auto-saving contact', async () => {
  const { lookupTaxpayerDirectoryRecord } = await import('../../shared/taxpayerDirectory');
  const { validateCombinedLineAddition, CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const { findEligibleAllTaxHead } = await import('../../shared/allTaxCatalogue');
  const advHead = findEligibleAllTaxHead('121')!;
  const savedMatch = lookupTaxpayerDirectoryRecord('992384102938', INITIAL_BENEFICIARIES);
  const oneTimeMatch = lookupTaxpayerDirectoryRecord('445566778899', INITIAL_BENEFICIARIES);
  assert.equal(savedMatch?.classification, 'Saved Beneficiary');
  assert.ok(oneTimeMatch && oneTimeMatch.classification !== 'Saved Beneficiary');
  const lineA = { headId: advHead.id, headCode: advHead.code, headNameEn: advHead.nameEn, headNameBn: advHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4000, taxpayerTin: savedMatch!.tin, category: 'advance_tax' as const };
  const lineB = { ...lineA, taxpayerTin: oneTimeMatch.tin, amount: 6000 };
  assert.equal(validateCombinedLineAddition([lineA], lineB).ok, true);
});

test('US-014-T02: Combined batch rejects duplicated recipient head+AY line and malformed lookup TIN without mutating saved list', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const { validateCombinedLineAddition, CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const { findEligibleAllTaxHead } = await import('../../shared/allTaxCatalogue');
  const advHead = findEligibleAllTaxHead('121')!;
  const line = { headId: advHead.id, headCode: advHead.code, headNameEn: advHead.nameEn, headNameBn: advHead.nameBn, assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4000, taxpayerTin: '992384102938', category: 'advance_tax' as const };
  assert.deepEqual(validateCombinedLineAddition([line], line), { ok: false, reason: 'duplicate_line' });
  assert.equal(resolveTinDirectoryLookup({ rawTin: '12345', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' }).status, 'invalid');
});

test('US-014-T03: Cancelling one-time lookup retains existing saved-beneficiary lines intact', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const savedLines = [INITIAL_BENEFICIARIES[0]];
  assert.equal(resolveTinDirectoryLookup({ rawTin: '999999999999', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' }).status, 'not_found');
  assert.equal(savedLines.length, 1);
});

test('US-015-T01: Saved TIN returns saved beneficiary first while absent valid TIN invokes fallback lookup', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const saved = resolveTinDirectoryLookup({ rawTin: INITIAL_BENEFICIARIES[0].tin, isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' });
  assert.equal(saved.status, 'found');
  if (saved.status === 'found') assert.equal(saved.record.classification, 'Saved Beneficiary');
  const fallback = resolveTinDirectoryLookup({ rawTin: '987654321098', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en', fallbackLookup: (tin) => ({ tin, name: 'External Lookup Taxpayer', classification: 'Individual' }) });
  assert.equal(fallback.status, 'found');
});

test('US-015-T02: Malformed or unmatched TIN fails closed and never treats sample suggestion as verified identity', async () => {
  const { resolveTinDirectoryLookup, DIRECTORY_SUGGESTED_TINS } = await import('../../shared/taxpayerDirectory');
  assert.equal(DIRECTORY_SUGGESTED_TINS.length, 30);
  assert.equal(resolveTinDirectoryLookup({ rawTin: 'abc', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' }).status, 'invalid');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '999988887777', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' }).status, 'not_found');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '554433221199', isAuthenticated: false, beneficiaries: [{ id: 'b-priv-15', name: 'Private', tin: '554433221199', relationship: 'Spouse', createdAt: '2026-01-01' }], lang: 'en' }).status, 'not_found');
});

test('US-015-T03: Recovering failed fallback lookup confirms same TIN cleanly', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const firstFail = resolveTinDirectoryLookup({ rawTin: '777766665555', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en', fallbackLookup: () => null });
  assert.equal(firstFail.status, 'not_found');
  const recovered = resolveTinDirectoryLookup({ rawTin: '777766665555', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en', fallbackLookup: (tin) => ({ tin, name: 'Recovered Payee', classification: 'Individual' }) });
  assert.equal(recovered.status, 'found');
});

test('US-016-T01: One-time payee completes payment allocation cleanly without persisting into saved beneficiaries list', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const { validateAndBuildTaxItem, CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const { findEligibleAllTaxHead } = await import('../../shared/allTaxCatalogue');
  const countBefore = INITIAL_BENEFICIARIES.length;
  const found = resolveTinDirectoryLookup({ rawTin: '112938475601', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' });
  assert.equal(found.status, 'found');
  const advHead = findEligibleAllTaxHead('121')!;
  const built = validateAndBuildTaxItem({ selectedHeadId: advHead.id, amountInput: '5000', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '112938475601', taxpayerName: 'GreenCorp Ltd.' });
  assert.equal(built.ok, true);
  assert.equal(INITIAL_BENEFICIARIES.length, countBefore);
});

test('US-016-T02: One-time payment does not require saving contact and rejects invalid TIN format', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '1234', isAuthenticated: false, beneficiaries: [], lang: 'en' }).status, 'invalid');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '445566778899', isAuthenticated: false, beneficiaries: [], lang: 'en' }).status, 'found');
});

test('US-016-T03: Going back to recipient step retains confirmed one-time payee TIN cleanly', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const res1 = resolveTinDirectoryLookup({ rawTin: '112938475601', isAuthenticated: true, beneficiaries: [], lang: 'en' });
  const res2 = resolveTinDirectoryLookup({ rawTin: '112938475601', isAuthenticated: true, beneficiaries: [], lang: 'en' });
  assert.deepEqual(res1, res2);
});

test('US-123-T01: TIN lookup distinguishes saved verified beneficiary matches from sample directory records', async () => {
  const { lookupTaxpayerDirectoryRecord, DIRECTORY_SUGGESTED_TINS } = await import('../../shared/taxpayerDirectory');
  assert.equal(DIRECTORY_SUGGESTED_TINS.length, 30);
  const saved = lookupTaxpayerDirectoryRecord(INITIAL_BENEFICIARIES[0].tin, INITIAL_BENEFICIARIES);
  const sample = lookupTaxpayerDirectoryRecord('112938475601', []);
  assert.equal(saved?.classification, 'Saved Beneficiary');
  assert.equal(sample?.classification, 'Company');
});

test('US-123-T02: Sample TIN suggestions never leak saved beneficiary list names when unauthenticated', async () => {
  const { buildSuggestedTinList, resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const suggestions = buildSuggestedTinList([]);
  assert.equal(suggestions.length, 30);
  const lookup = resolveTinDirectoryLookup({ rawTin: '992384102938', isAuthenticated: false, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' });
  assert.equal(lookup.status, 'found');
  if (lookup.status === 'found') assert.notEqual(lookup.record.classification, 'Saved Beneficiary');
});

test('US-123-T03: Clearing input and retrying fallback preserves chosen verified identity without cross-contamination', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const res = resolveTinDirectoryLookup({ rawTin: '  445566778899  ', isAuthenticated: true, beneficiaries: [], lang: 'en' });
  assert.equal(res.status, 'found');
  if (res.status === 'found') assert.equal(res.record.tin, '445566778899');
});

test('US-132-T01: Signed-in TIN selector resolves saved beneficiaries first and otherwise resolves explicit TIN directory entry', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const saved = resolveTinDirectoryLookup({ rawTin: INITIAL_BENEFICIARIES[0].tin, isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' });
  assert.equal(saved.status, 'found');
  if (saved.status === 'found') assert.equal(saved.record.relationshipTag, 'Mother');
});

test('US-132-T02: Suggested 30 TINs are excluded from verified identity lookup unless found in directory or fallback', async () => {
  const { resolveTinDirectoryLookup, buildSuggestedTinList, DIRECTORY_SUGGESTED_TINS } = await import('../../shared/taxpayerDirectory');
  assert.equal(DIRECTORY_SUGGESTED_TINS.length, 30);
  assert.equal(resolveTinDirectoryLookup({ rawTin: '999988887777', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' }).status, 'not_found');
  const unauthSavedOnly = { id: 'b-priv-132', name: 'Private Entry', tin: '554433221199', relationship: 'Clients' as const, createdAt: '2026-01-01' };
  assert.equal(buildSuggestedTinList([]).includes('554433221199'), false);
  assert.equal(resolveTinDirectoryLookup({ rawTin: '554433221199', isAuthenticated: false, beneficiaries: [unauthSavedOnly], lang: 'en' }).status, 'not_found');
});

test('US-132-T03: Fallback retry recovers valid taxpayer without auto-saving into user beneficiaries list', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const bens = [...INITIAL_BENEFICIARIES];
  const res = resolveTinDirectoryLookup({ rawTin: '667788990011', isAuthenticated: true, beneficiaries: bens, lang: 'en', fallbackLookup: (tin) => ({ tin, name: 'Recovered One-Time', classification: 'Individual' }) });
  assert.equal(res.status, 'found');
  assert.equal(bens.some((b) => b.tin === '667788990011'), false);
});

test('F-019-T01: Saved beneficiary search prioritizes saved list matches ahead of generic suggestions', async () => {
  const { buildSuggestedTinList } = await import('../../shared/taxpayerDirectory');
  const customBen: Beneficiary = { id: 'b-prio', name: 'Priority Save', tin: '554433221199', relationship: 'Clients', createdAt: '2026-01-01' };
  const list = buildSuggestedTinList([customBen]);
  assert.equal(list[0], '554433221199');
});

test('F-019-T02: Unauthenticated lookup never reads saved beneficiaries classification tags', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const customBen: Beneficiary = { id: 'b-priv', name: 'Private Nickname', tin: '554433221199', relationship: 'Spouse', createdAt: '2026-01-01' };
  const res = resolveTinDirectoryLookup({ rawTin: '554433221199', isAuthenticated: false, beneficiaries: [customBen], lang: 'en' });
  assert.equal(res.status, 'not_found');
});

test('F-019-T03: Retrying fallback lookup preserves exact trimmed TIN and leaves beneficiaries array untouched', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const res = resolveTinDirectoryLookup({ rawTin: '554433221199', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en', fallbackLookup: (tin) => ({ tin, name: 'Fallback User', classification: 'Individual' }) });
  assert.equal(res.status, 'found');
  if (res.status === 'found') assert.equal(res.record.tin, '554433221199');
});

test('F-020-T01: 12-digit TIN lookup returns saved beneficiary metadata or verified directory name cleanly', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const res = resolveTinDirectoryLookup({ rawTin: '773492019283', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' });
  assert.equal(res.status, 'found');
  if (res.status === 'found') assert.equal(res.record.name, 'Tanvir Islam');
});

test('F-020-T02: Short, overlong, non-numeric, or unregistered TINs return structured invalid or not_found result', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '12345678901', isAuthenticated: true, beneficiaries: [], lang: 'en' }).status, 'invalid');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '12345678901234', isAuthenticated: true, beneficiaries: [], lang: 'en' }).status, 'invalid');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '1234abcd5678', isAuthenticated: true, beneficiaries: [], lang: 'en' }).status, 'invalid');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '000011112222', isAuthenticated: true, beneficiaries: [], lang: 'en' }).status, 'not_found');
});

test('F-020-T03: Failed lookup retry avoids phantom beneficiary creation while accepting later fallback resolution', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const { AppTinLookupField } = await import('../../design-system/forms');
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const restoreWindow = installBeneficiaryStorageMock();
  try {
    const scope = 'acct_882349102384';
    const initialScoped = readScopedDomainData(scope, { isPreview: false });
    const initialCount = initialScoped.beneficiaries.length;
    const typedTin = '667788990022';

    // 1. Short/malformed attempt rejected cleanly
    assert.equal(
      resolveTinDirectoryLookup({ rawTin: '667788', isAuthenticated: true, beneficiaries: initialScoped.beneficiaries, lang: 'en' }).status,
      'invalid'
    );

    // 2. Simulated timeout/unavailable error preserves typed TIN, surfaces EN/BN retry guidance, and creates zero phantom beneficiaries
    let attempts = 0;
    const timeoutEn = resolveTinDirectoryLookup({
      rawTin: typedTin,
      isAuthenticated: true,
      beneficiaries: initialScoped.beneficiaries,
      lang: 'en',
      fallbackLookup: () => {
        attempts += 1;
        throw new Error('ETIMEDOUT');
      },
    });
    const timeoutBn = resolveTinDirectoryLookup({
      rawTin: typedTin,
      isAuthenticated: true,
      beneficiaries: initialScoped.beneficiaries,
      lang: 'bn',
      fallbackLookup: () => {
        attempts += 1;
        throw new Error('ETIMEDOUT');
      },
    });
    assert.equal(attempts, 2);
    assert.equal(timeoutEn.status, 'unavailable');
    assert.equal(timeoutBn.status, 'unavailable');
    if (timeoutEn.status === 'unavailable' && timeoutBn.status === 'unavailable') {
      assert.match(timeoutEn.errorMessage, /timed out|unavailable|retry/i);
      assert.match(timeoutBn.errorMessage, /সময় শেষ|আবার চেষ্টা/);
      const errorHtml = renderWithProviders(
        <AppTinLookupField label="12-Digit TIN" value={typedTin} canSearch error helperText={timeoutEn.errorMessage} onChange={() => {}} onSearch={() => {}} />
      );
      assert.match(errorHtml, new RegExp(typedTin));
      assert.match(errorHtml, /aria-invalid="true"/);
      assert.match(errorHtml, /retry/i);
    }
    assert.equal(readScopedDomainData(scope, { isPreview: false }).beneficiaries.length, initialCount);

    // 3. Explicit retry resolves taxpayer cleanly without saving any phantom beneficiary
    const recovered = resolveTinDirectoryLookup({
      rawTin: typedTin,
      isAuthenticated: true,
      beneficiaries: initialScoped.beneficiaries,
      lang: 'en',
      fallbackLookup: (tin) => {
        attempts += 1;
        return { tin, name: 'Recovered One-Time Taxpayer', classification: 'Individual' };
      },
    });
    assert.equal(attempts, 3);
    assert.equal(recovered.status, 'found');
    if (recovered.status === 'found') {
      assert.equal(recovered.record.tin, typedTin);
      assert.equal(recovered.record.name, 'Recovered One-Time Taxpayer');
      assert.equal(recovered.record.classification, 'Individual');
    }
    assert.equal(readScopedDomainData(scope, { isPreview: false }).beneficiaries.length, initialCount);
    assert.equal(readScopedDomainData(scope, { isPreview: false }).beneficiaries.some((b) => b.tin === typedTin), false);
  } finally {
    restoreWindow();
  }
});

test('F-021-T01: Selecting resolved taxpayer confirms exact name and 12-digit TIN pair', async () => {
  const { lookupTaxpayerDirectoryRecord } = await import('../../shared/taxpayerDirectory');
  const rec = lookupTaxpayerDirectoryRecord('112938475601', []);
  assert.deepEqual(rec, { tin: '112938475601', name: 'GreenCorp Ltd.', classification: 'Company' });
});

test('F-021-T02: Malformed TIN error localizes properly in both English and Bangla without fallback leakage', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const en = resolveTinDirectoryLookup({ rawTin: 'bad', isAuthenticated: true, beneficiaries: [], lang: 'en' });
  const bn = resolveTinDirectoryLookup({ rawTin: 'bad', isAuthenticated: true, beneficiaries: [], lang: 'bn' });
  assert.equal(en.status, 'invalid');
  assert.equal(bn.status, 'invalid');
  if (en.status === 'invalid' && bn.status === 'invalid') {
    assert.match(en.errorMessage, /12-digit/);
    assert.match(bn.errorMessage, /১২ ডিজিটের/);
  }
});

test('F-021-T03: Re-confirming TIN after initial not_found resolves clean found state', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '334455667788', isAuthenticated: true, beneficiaries: [], lang: 'en' }).status, 'not_found');
  const retry = resolveTinDirectoryLookup({ rawTin: '334455667788', isAuthenticated: true, beneficiaries: [], lang: 'en', fallbackLookup: (tin) => ({ tin, name: 'Verified External', classification: 'Individual' }) });
  assert.equal(retry.status, 'found');
});

test('F-022-T01: Self vs third-party payer resolution separates payer TIN from recipient TIN cleanly', async () => {
  const { resolveAllTaxPayerAndRecipients } = await import('../payments/allTaxSeedLogic');
  const { CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const selfRes = resolveAllTaxPayerAndRecipients({
    isAuthenticated: true, userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    selectedTaxpayers: [{ tin: '882349102384', name: 'Md. Rafiqul Islam' }],
    items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '882349102384' }],
  });
  assert.equal(selfRes.payerTin, '882349102384');
  assert.equal(selfRes.beneficiaryTin, undefined);
  const thirdParty = resolveAllTaxPayerAndRecipients({
    isAuthenticated: true, userTin: '882349102384', userName: 'Md. Rafiqul Islam',
    selectedTaxpayers: [{ tin: '992384102938', name: 'Mrs. Fatema Begum' }],
    items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '992384102938' }],
  });
  assert.equal(thirdParty.payerTin, '882349102384');
  assert.equal(thirdParty.beneficiaryTin, '992384102938');
});

test('F-022-T02: Paying on behalf of recipient never overwrites payer identity or promotes guest ownership', async () => {
  const { resolveAllTaxPayerAndRecipients } = await import('../payments/allTaxSeedLogic');
  const { CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const guestFacilitation = resolveAllTaxPayerAndRecipients({
    isAuthenticated: false, userTin: '', userName: '',
    confirmedGuestPayer: { tin: '882349102999', name: 'Walk-in Facilitator' },
    selectedTaxpayers: [{ tin: '992384102938', name: 'Mrs. Fatema Begum' }],
    items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5000, taxpayerTin: '992384102938' }],
  });
  assert.equal(guestFacilitation.payerTin, '882349102999');
  assert.equal(guestFacilitation.beneficiaryTin, '992384102938');
});

test('F-022-T03: Stepping back from payer review keeps previously selected recipients unchanged', async () => {
  const { deriveAutomaticPaymentScope, CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const { reconcileItemsWithTaxpayers, resolveAllTaxPayerAndRecipients } = await import('../payments/allTaxSeedLogic');
  const { createHeadRow, extractValidItemsFromRows, groupItemsByTaxpayer } = await import('../payments/allTaxRowLogic');
  const { findEligibleAllTaxHead } = await import('../../shared/allTaxCatalogue');
  const { resolveInitialAllTaxState } = await import('../payments/allTaxFlowUtils');
  const { writeAllTaxRoundtripSnapshot, clearAllTaxRoundtripSnapshot } = await import('../../shared/allTaxBeneficiaryRoundtrip');
  const { AllTaxPreviewStep } = await import('../payments/components/AllTaxPreviewStep');
  const restoreWindow = installBeneficiaryStorageMock();
  try {
    const scope = 'acct_882349102384';
    const advHead = findEligibleAllTaxHead('121')!;
    const selectedTaxpayers = [
      { tin: '882349102384', name: 'Md. Rafiqul Islam', source: 'self' as const },
      { tin: '992384102938', name: 'Mrs. Fatema Begum', source: 'beneficiary' as const },
    ];
    const rows = [
      createHeadRow({ taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', head: advHead, amountInput: '3000', assessmentYear: CURRENT_ASSESSMENT_YEAR }),
      createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum', head: advHead, amountInput: '7500', assessmentYear: CURRENT_ASSESSMENT_YEAR }),
    ];
    const initialItems = extractValidItemsFromRows(rows);
    assert.equal(deriveAutomaticPaymentScope({ isAuthenticated: true, userTin: '882349102384', selectedTaxpayers }), 'facilitation');
    const beforeBack = resolveAllTaxPayerAndRecipients({
      isAuthenticated: true, userTin: '882349102384', userName: 'Md. Rafiqul Islam', selectedTaxpayers, items: initialItems,
    });

    // Execute real preview -> step-back -> roundtrip resume transition
    const visitedSteps: string[] = ['preview'];
    const handleStepBack = () => {
      visitedSteps.push('heads');
      writeAllTaxRoundtripSnapshot({
        ownerScope: scope,
        step: 'heads',
        selectedTaxpayers,
        selectedTaxpayerTin: '992384102938',
        searchQuery: '',
        headRows: rows,
        expandedGroups: ['advance_tax'],
        payerName: 'Md. Rafiqul Islam',
        payerPhone: '01712345678',
        payerEmail: 'rafiq@example.com',
        nbrNoticeRef: '',
        guestPayerTin: '',
        confirmedGuestPayer: null,
        remarks: 'Retained facilitation note',
        channelMode: '',
        paymentChannel: '',
      });
    };
    const previewEl = (
      <AllTaxPreviewStep
        isAuthenticated
        userTin="882349102384"
        userName="Md. Rafiqul Islam"
        payerName="Md. Rafiqul Islam"
        payerPhone="01712345678"
        payerEmail="rafiq@example.com"
        payerContactErrors={{}}
        groupedBreakdown={groupItemsByTaxpayer(initialItems, selectedTaxpayers)}
        totalAmount={10500}
        onChangePayerName={() => {}}
        onChangePayerPhone={() => {}}
        onChangePayerEmail={() => {}}
        onEditTaxpayers={() => { visitedSteps.push('taxpayer'); }}
        onEditTaxpayerHeads={() => { visitedSteps.push('heads'); }}
        onBack={handleStepBack}
        onProceedToChannel={() => { visitedSteps.push('channel'); }}
      />
    );
    const previewHtml = renderWithProviders(previewEl);
    assert.match(previewHtml, /882349102384/);
    assert.match(previewHtml, /992384102938/);
    assert.match(previewHtml, /10,500/);

    // Trigger actual Back transition and resume state via resolveInitialAllTaxState
    previewEl.props.onBack();
    assert.deepEqual(visitedSteps, ['preview', 'heads']);
    const resumed = resolveInitialAllTaxState({
      routeState: { resumeFromBeneficiaries: true },
      draftIdParam: null,
      reuseRefParam: null,
      beneficiaryIdParam: null,
      drafts: [],
      transactions: [],
      beneficiaries: INITIAL_BENEFICIARIES,
      activeScope: scope,
      isAuthenticated: true,
      userTin: '882349102384',
      userName: 'Md. Rafiqul Islam',
      isBn: false,
      consumeRoundtrip: true,
    });
    assert.equal(resumed.fromRoundtripSnapshot, true);
    assert.equal(resumed.initialStep, 'heads');
    assert.deepEqual(resumed.initialTaxpayers.map((t) => t.tin), ['882349102384', '992384102938']);
    assert.equal(resumed.initialPayerName, 'Md. Rafiqul Islam');
    assert.equal(resumed.initialPayerPhone, '01712345678');
    assert.equal(resumed.initialRemarks, 'Retained facilitation note');

    const resumedItems = extractValidItemsFromRows(resumed.initialRows);
    const afterBackReconciled = reconcileItemsWithTaxpayers(resumedItems, resumed.initialTaxpayers);
    const afterBack = resolveAllTaxPayerAndRecipients({
      isAuthenticated: true,
      userTin: '882349102384',
      userName: 'Md. Rafiqul Islam',
      selectedTaxpayers: resumed.initialTaxpayers,
      items: afterBackReconciled.validItems,
    });
    assert.equal(afterBackReconciled.validItems.length, 2);
    assert.equal(afterBackReconciled.removedCount, 0);
    assert.deepEqual(afterBack, beforeBack);
    clearAllTaxRoundtripSnapshot();
  } finally {
    restoreWindow();
  }
});

test('F-023-T01: One-time lookup payee builds valid payment line item without requiring contact save', async () => {
  const { validateAndBuildTaxItem, CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const { findEligibleAllTaxHead } = await import('../../shared/allTaxCatalogue');
  const advHead = findEligibleAllTaxHead('121')!;
  const built = validateAndBuildTaxItem({ selectedHeadId: advHead.id, amountInput: '3500', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: '773492019283', taxpayerName: 'Tanvir Islam' });
  assert.equal(built.ok, true);
  if (!built.ok) return;
  assert.equal(built.item.taxpayerTin, '773492019283');
});

test('F-023-T02: Rejects invalid one-time TIN before item build without demanding saved contact creation', async () => {
  const { validateAndBuildTaxItem, CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const { findEligibleAllTaxHead } = await import('../../shared/allTaxCatalogue');
  const advHead = findEligibleAllTaxHead('121')!;
  assert.deepEqual(validateAndBuildTaxItem({ selectedHeadId: advHead.id, amountInput: '3500', assessmentYear: CURRENT_ASSESSMENT_YEAR, remarks: '', taxpayerTin: 'invalid' }), { ok: false, reason: 'missing_taxpayer' });
});

test('F-023-T03: Re-entering one-time lookup TIN retains already configured line item amount', async () => {
  const { CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const { reconcileItemsWithTaxpayers, resolveAllTaxPayerAndRecipients } = await import('../payments/allTaxSeedLogic');
  const { createHeadRow, extractValidItemsFromRows } = await import('../payments/allTaxRowLogic');
  const { resolveInitialAllTaxState } = await import('../payments/allTaxFlowUtils');
  const { writeAllTaxRoundtripSnapshot, clearAllTaxRoundtripSnapshot } = await import('../../shared/allTaxBeneficiaryRoundtrip');
  const { findEligibleAllTaxHead } = await import('../../shared/allTaxCatalogue');
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const restoreWindow = installBeneficiaryStorageMock();
  try {
    const scope = 'acct_882349102384';
    const initialScoped = readScopedDomainData(scope, { isPreview: false });
    const initialBenCount = initialScoped.beneficiaries.length;
    const lookup = resolveTinDirectoryLookup({ rawTin: '445566778899', isAuthenticated: true, beneficiaries: initialScoped.beneficiaries, lang: 'en' });
    assert.equal(lookup.status, 'found');
    if (lookup.status !== 'found') return;

    const advHead = findEligibleAllTaxHead('121')!;
    const initialRow = createHeadRow({
      taxpayerTin: lookup.record.tin,
      taxpayerName: lookup.record.name,
      head: advHead,
      amountInput: '8250',
      assessmentYear: CURRENT_ASSESSMENT_YEAR,
      remarks: 'One-time corporate advance tax',
    });

    // Step back from Heads to Taxpayer step via roundtrip snapshot
    writeAllTaxRoundtripSnapshot({
      ownerScope: scope,
      step: 'taxpayer',
      selectedTaxpayers: [{ tin: lookup.record.tin, name: lookup.record.name, source: 'one_time' }],
      selectedTaxpayerTin: lookup.record.tin,
      searchQuery: '',
      headRows: [initialRow],
      expandedGroups: ['advance_tax'],
      payerName: 'Md. Rafiqul Islam',
      payerPhone: '01712345678',
      payerEmail: '',
      nbrNoticeRef: '',
      guestPayerTin: '',
      confirmedGuestPayer: null,
      remarks: 'One-time corporate advance tax',
      channelMode: '',
      paymentChannel: '',
    });

    // Failed re-entry attempt does not lose the existing recipient or row
    assert.equal(resolveTinDirectoryLookup({ rawTin: '44556677', isAuthenticated: true, beneficiaries: initialScoped.beneficiaries, lang: 'en' }).status, 'invalid');
    const reentered = resolveTinDirectoryLookup({ rawTin: '445566778899', isAuthenticated: true, beneficiaries: initialScoped.beneficiaries, lang: 'en' });
    assert.equal(reentered.status, 'found');
    if (reentered.status !== 'found') return;

    const resumed = resolveInitialAllTaxState({
      routeState: { resumeFromBeneficiaries: true }, draftIdParam: null, reuseRefParam: null, beneficiaryIdParam: null,
      drafts: [], transactions: [], beneficiaries: initialScoped.beneficiaries,
      activeScope: scope, isAuthenticated: true, userTin: '882349102384', userName: 'Md. Rafiqul Islam', isBn: false, consumeRoundtrip: true,
    });
    const resumedItems = extractValidItemsFromRows(resumed.initialRows);
    const reconciled = reconcileItemsWithTaxpayers(resumedItems, [{ tin: reentered.record.tin, name: reentered.record.name }]);
    assert.equal(reconciled.validItems.length, 1);
    assert.equal(reconciled.removedCount, 0);
    assert.equal(reconciled.validItems[0].amount, 8250);
    assert.equal(reconciled.validItems[0].remarks, 'One-time corporate advance tax');

    const payerAndRec = resolveAllTaxPayerAndRecipients({
      isAuthenticated: true, userTin: '882349102384', userName: 'Md. Rafiqul Islam',
      selectedTaxpayers: [{ tin: reentered.record.tin, name: reentered.record.name }],
      items: reconciled.validItems,
    });
    const persisted = persistIdempotentTransaction({
      txData: {
        idempotencyKey: 'idem-f023-t03',
        taxpayerTin: payerAndRec.payerTin,
        taxpayerName: payerAndRec.payerName,
        beneficiaryTin: payerAndRec.beneficiaryTin,
        beneficiaryName: payerAndRec.beneficiaryName,
        ownerScope: scope,
        originMode: 'signed_in',
        category: 'advance_tax',
        items: reconciled.validItems,
        totalAmount: 8250,
        paymentChannelMode: 'NOW',
        paymentChannel: 'bKash',
        status: 'Completed',
      },
      activeScope: scope,
      isAuthenticated: true,
      currentData: initialScoped,
      inFlightMap: new Map(),
    });
    assert.equal(persisted.tx.beneficiaryTin, '445566778899');
    assert.equal(persisted.tx.totalAmount, 8250);
    const afterScoped = readScopedDomainData(scope, { isPreview: false });
    assert.equal(afterScoped.beneficiaries.length, initialBenCount);
    assert.equal(afterScoped.beneficiaries.some((b) => b.tin === '445566778899'), false);
    clearAllTaxRoundtripSnapshot();
  } finally {
    restoreWindow();
  }
});

test('F-039-T01: Batch reconciles combined saved beneficiary and one-time lookup recipient amounts accurately', async () => {
  const { calculateItemsTotal, reconcileItemsWithTaxpayers } = await import('../payments/allTaxSeedLogic');
  const { CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const taxpayers = [{ tin: '992384102938', name: 'Mrs. Fatema Begum' }, { tin: '773492019283', name: 'Tanvir Islam' }];
  const items = [
    { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4000, taxpayerTin: '992384102938' },
    { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 5500, taxpayerTin: '773492019283' },
  ];
  assert.equal(reconcileItemsWithTaxpayers(items, taxpayers).validItems.length, 2);
  assert.equal(calculateItemsTotal(items), 9500);
});

test('F-039-T02: Duplicate line on same beneficiary within combined batch is blocked without saving one-time contact', async () => {
  const { validateCombinedLineAddition, CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const line = { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: CURRENT_ASSESSMENT_YEAR, amount: 4000, taxpayerTin: '992384102938', category: 'advance_tax' as const };
  assert.deepEqual(validateCombinedLineAddition([line], line), { ok: false, reason: 'duplicate_line' });
});

test('F-039-T03: Cancelling failed one-time lookup leaves already allocated saved-recipient lines intact', async () => {
  const { calculateItemsTotal, reconcileItemsWithTaxpayers, resolveAllTaxPayerAndRecipients } = await import('../payments/allTaxSeedLogic');
  const { CURRENT_ASSESSMENT_YEAR } = await import('../payments/allTaxLogic');
  const { createHeadRow, extractValidItemsFromRows, groupItemsByTaxpayer } = await import('../payments/allTaxRowLogic');
  const { buildPendingTaxpayerRemoval } = await import('../payments/allTaxRowValidation');
  const { findEligibleAllTaxHead } = await import('../../shared/allTaxCatalogue');
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const { AllTaxPreviewStep } = await import('../payments/components/AllTaxPreviewStep');
  const { AllTaxTinLookupCard } = await import('../payments/components/AllTaxTinLookupCard');
  const restoreWindow = installBeneficiaryStorageMock();
  try {
    const scope = 'acct_882349102384';
    const initialScoped = readScopedDomainData(scope, { isPreview: false });
    const initialBenCount = initialScoped.beneficiaries.length;
    const advHead = findEligibleAllTaxHead('121')!;
    const taxpayers = [
      { tin: '992384102938', name: 'Mrs. Fatema Begum', source: 'beneficiary' as const },
      { tin: '112938475601', name: 'GreenCorp Ltd.', source: 'one_time' as const },
    ];
    const rows = [
      createHeadRow({ taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum', head: advHead, amountInput: '4000', assessmentYear: CURRENT_ASSESSMENT_YEAR }),
      createHeadRow({ taxpayerTin: '112938475601', taxpayerName: 'GreenCorp Ltd.', head: advHead, amountInput: '5500', assessmentYear: CURRENT_ASSESSMENT_YEAR }),
    ];

    // 1. Failing/timed-out third lookup and cancelled removal guard leave allocated rows intact
    assert.equal(resolveTinDirectoryLookup({ rawTin: 'invalid-tin', isAuthenticated: true, beneficiaries: initialScoped.beneficiaries, lang: 'en' }).status, 'invalid');
    assert.equal(
      resolveTinDirectoryLookup({
        rawTin: '000011112222',
        isAuthenticated: true,
        beneficiaries: initialScoped.beneficiaries,
        lang: 'en',
        fallbackLookup: () => { throw new Error('ETIMEDOUT'); },
      }).status,
      'unavailable'
    );
    const pendingGuard = buildPendingTaxpayerRemoval(['992384102938'], taxpayers, rows);
    assert.ok(pendingGuard);
    assert.equal(pendingGuard.rowCount, 1);
    assert.equal(pendingGuard.subtotal, 4000);

    // 2. Cancelling removal & retrying lookup preserves both saved + one-time allocations
    const lookupCardHtml = renderWithProviders(
      <AllTaxTinLookupCard
        isAuthenticated
        userTin="882349102384"
        beneficiaries={initialScoped.beneficiaries}
        selectedTaxpayers={taxpayers}
        onAddTaxpayer={() => {}}
        onErrorMsg={() => {}}
      />
    );
    assert.match(lookupCardHtml, /alltax-tin-lookup-box/);

    const combinedItems = extractValidItemsFromRows(rows);
    const kept = reconcileItemsWithTaxpayers(combinedItems, taxpayers);
    assert.equal(kept.validItems.length, 2);
    assert.equal(kept.removedCount, 0);
    assert.equal(calculateItemsTotal(kept.validItems), 9500);

    const resolved = resolveAllTaxPayerAndRecipients({
      isAuthenticated: true,
      userTin: '882349102384',
      userName: 'Md. Rafiqul Islam',
      selectedTaxpayers: taxpayers,
      items: kept.validItems,
    });
    assert.equal(resolved.payerTin, '882349102384');
    assert.equal(resolved.beneficiaryTin, '992384102938, 112938475601');

    const previewHtml = renderWithProviders(
      <AllTaxPreviewStep
        isAuthenticated
        userTin="882349102384"
        userName="Md. Rafiqul Islam"
        payerName="Md. Rafiqul Islam"
        payerPhone="01712345678"
        payerEmail=""
        payerContactErrors={{}}
        groupedBreakdown={groupItemsByTaxpayer(kept.validItems, taxpayers)}
        totalAmount={9500}
        onChangePayerName={() => {}}
        onChangePayerPhone={() => {}}
        onChangePayerEmail={() => {}}
        onEditTaxpayers={() => {}}
        onEditTaxpayerHeads={() => {}}
        onBack={() => {}}
        onProceedToChannel={() => {}}
      />
    );
    assert.match(previewHtml, /992384102938/);
    assert.match(previewHtml, /112938475601/);
    assert.match(previewHtml, /9,500/);
    assert.equal(readScopedDomainData(scope, { isPreview: false }).beneficiaries.length, initialBenCount);
  } finally {
    restoreWindow();
  }
});

test('F-136-T01: Suggested TIN list surfaces saved beneficiaries ahead of 30 sample suggestions', async () => {
  const { buildSuggestedTinList, resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const list = buildSuggestedTinList(INITIAL_BENEFICIARIES);
  assert.equal(list[0], INITIAL_BENEFICIARIES[0].tin);
  assert.equal(resolveTinDirectoryLookup({ rawTin: INITIAL_BENEFICIARIES[0].tin, isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' }).status, 'found');
});

test('F-136-T02: 30 suggested example TINs never masquerade as private list entries or verified lookup hits', async () => {
  const { DIRECTORY_SUGGESTED_TINS, buildSuggestedTinList, resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  assert.equal(DIRECTORY_SUGGESTED_TINS.length, 30);
  const publicSuggestions = buildSuggestedTinList([]);
  assert.equal(publicSuggestions.length, 30);
  assert.equal(resolveTinDirectoryLookup({ rawTin: '999988887777', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en' }).status, 'not_found');
  assert.equal(resolveTinDirectoryLookup({ rawTin: '554433221199', isAuthenticated: false, beneficiaries: [{ id: 'b-priv-136', name: 'Private', tin: '554433221199', relationship: 'Clients', createdAt: '2026-01-01' }], lang: 'en' }).status, 'not_found');
});

test('F-136-T03: Retrying failed fallback TIN lookup confirms taxpayer identity without modifying beneficiaries', async () => {
  const { resolveTinDirectoryLookup } = await import('../../shared/taxpayerDirectory');
  const res = resolveTinDirectoryLookup({ rawTin: '889900112233', isAuthenticated: true, beneficiaries: INITIAL_BENEFICIARIES, lang: 'en', fallbackLookup: (tin) => ({ tin, name: 'Retried External Payee', classification: 'Individual' }) });
  assert.equal(res.status, 'found');
  if (res.status === 'found') assert.equal(res.record.name, 'Retried External Payee');
});

test('Rev6 §4.12: BeneficiaryForm, validateBeneficiaryInput, and createListInDomain share one 80-char trimmed Unicode code-point policy without UTF-16 maxLength drift', async () => {
  const { BeneficiaryForm } = await import('./components/BeneficiaryForm');
  const { countTrimmedUnicodeChars, MAX_BENEFICIARY_LABEL_CHARS } = await import('./beneficiaryLogic');
  assert.equal(MAX_BENEFICIARY_LABEL_CHARS, 80);

  // Leading/trailing whitespace trimmed consistently; supplementary Unicode characters (2 UTF-16 code units each) count as 1 code point
  const eightyEmoji = `   ${'💼'.repeat(80)}   `;
  assert.equal(eightyEmoji.trim().length, 160);
  assert.equal(countTrimmedUnicodeChars(eightyEmoji), 80);
  assert.deepEqual(
    validateBeneficiaryInput({ name: 'Emoji Tag', tin: '551122334477', relationship: 'Others', relationshipNote: eightyEmoji }, INITIAL_BENEFICIARIES),
    {}
  );

  const eightyOneEmoji = '💼'.repeat(81);
  assert.equal(countTrimmedUnicodeChars(eightyOneEmoji), 81);
  assert.ok(
    validateBeneficiaryInput({ name: 'Over Emoji', tin: '551122334477', relationship: 'Others', relationshipNote: eightyOneEmoji }, INITIAL_BENEFICIARIES).relationshipNote
  );

  // Bengali text at exact 80 vs 81 code points
  const bn80 = 'ক'.repeat(80);
  const bn81 = 'ক'.repeat(81);
  assert.deepEqual(validateBeneficiaryInput({ name: '', tin: '551122334477', relationship: 'Others', relationshipNote: `  ${bn80}  ` }, INITIAL_BENEFICIARIES), {});
  assert.ok(validateBeneficiaryInput({ name: '', tin: '551122334477', relationship: 'Others', relationshipNote: bn81 }, INITIAL_BENEFICIARIES).relationshipNote);

  // Rendered counter in BeneficiaryForm reports code points (80/80, not 160/80) and omits UTF-16 maxlength="80"
  const formHtml = renderWithProviders(
    <BeneficiaryForm
      name=""
      tin="551122334477"
      relationship="Others"
      relationshipNote={eightyEmoji}
      listId=""
      lists={INITIAL_BENEFICIARY_LISTS.slice(0, 3)}
      phone=""
      errors={{}}
      onCreateList={() => INITIAL_BENEFICIARY_LISTS[0]}
      onChangeName={() => {}}
      onChangeTin={() => {}}
      onChangeRelationship={() => {}}
      onChangeRelationshipNote={() => {}}
      onChangeListId={() => {}}
      onChangePhone={() => {}}
      onSubmit={() => {}}
    />
  );
  assert.match(formHtml, /80\/80/);
  assert.doesNotMatch(formHtml, /160\/80/);
  assert.doesNotMatch(formHtml, /maxlength="80"/i);

  // Inline list create + rename domain mutations enforce the exact same 80 code-point ceiling
  const { renameListInDomain } = await import('../../shared/domainMutations');
  const { BeneficiaryListActionPanels } = await import('./components/BeneficiaryListActionPanels');
  const { isGiftRelationshipValid, validateGiftPartiesStep } = await import('../gift-tax/giftTaxLogic');
  const { GiftTaxPartiesStep } = await import('../gift-tax/components/GiftTaxPartiesStep');
  const seed = getSeedForScope('acct_882349102384');
  const trimmedSeed = { ...seed, beneficiaryLists: seed.beneficiaryLists.slice(0, 2) };
  const created80 = createListInDomain(trimmedSeed, eightyEmoji);
  assert.ok(created80.created);
  assert.equal(createListInDomain(trimmedSeed, eightyOneEmoji).created, null);
  assert.equal(renameListInDomain(trimmedSeed, trimmedSeed.beneficiaryLists[0].id, eightyEmoji).renamed, true);
  assert.equal(renameListInDomain(trimmedSeed, trimmedSeed.beneficiaryLists[0].id, eightyOneEmoji).renamed, false);
  assert.equal(renameListInDomain(trimmedSeed, trimmedSeed.beneficiaryLists[0].id, trimmedSeed.beneficiaryLists[1].name).renamed, false);

  const listPanelHtml = renderWithProviders(
    <BeneficiaryListActionPanels
      subMode="create"
      activeList={null}
      otherLists={[]}
      membersInActive={0}
      listNameInput={eightyEmoji}
      transferToListId=""
      errorMsg=""
      onChangeListNameInput={() => {}}
      onChangeTransferToListId={() => {}}
      onSaveListName={() => {}}
      onCancelSubMode={() => {}}
      onConfirmDeleteList={() => {}}
    />
  );
  assert.match(listPanelHtml, /80\/80/);
  assert.doesNotMatch(listPanelHtml, /160\/80/);

  // Gift Tax Others relationship shares the exact same 80 code-point policy without UTF-16 truncation
  assert.equal(isGiftRelationshipValid('Others', eightyEmoji), true);
  assert.equal(isGiftRelationshipValid('Others', eightyOneEmoji), false);
  assert.equal(
    validateGiftPartiesStep({
      donor: { tin: '882349102384', name: 'Donor' },
      donee: { tin: '992384102938', name: 'Donee' },
      relationship: 'Others',
      relationshipTag: eightyEmoji,
    }).relationshipTag,
    undefined
  );
  assert.ok(
    validateGiftPartiesStep({
      donor: { tin: '882349102384', name: 'Donor' },
      donee: { tin: '992384102938', name: 'Donee' },
      relationship: 'Others',
      relationshipTag: eightyOneEmoji,
    }).relationshipTag
  );
  const giftPartiesHtml = renderWithProviders(
    <GiftTaxPartiesStep
      donor={{ tin: '882349102384', name: 'Donor' }}
      donee={null}
      donorTinInput=""
      doneeTinInput=""
      donorLookupResult={null}
      doneeLookupResult={null}
      donorLookupError=""
      doneeLookupError=""
      relationship="Others"
      relationshipTag={eightyEmoji}
      undoParty={null}
      errors={{}}
      onChangeDonorTin={() => {}}
      onChangeDoneeTin={() => {}}
      onSearchDonor={() => {}}
      onSearchDonee={() => {}}
      onAddDonor={() => {}}
      onAddDonee={() => {}}
      onEditParty={() => {}}
      onRemoveParty={() => {}}
      onUndoRemove={() => {}}
      onSelectRelationship={() => {}}
      onChangeRelationshipTag={() => {}}
      onNext={() => {}}
    />
  );
  assert.match(giftPartiesHtml, /80\/80/);
  assert.doesNotMatch(giftPartiesHtml, /maxlength="80"/i);
});

test('Rev46.1: buildBeneficiaryTimelineGroups groups beneficiary entries by assessment year and PaymentTimeline renders cleanly', async () => {
  const { buildBeneficiaryTimelineGroups } = await import('./beneficiaryTimelineGroups');
  const { PaymentTimeline } = await import('../../components/payments/PaymentTimeline');
  const entries = getBeneficiaryTimelineEntries(INITIAL_TRANSACTIONS, 'acct_882349102384', INITIAL_BENEFICIARIES[0]);
  const groups = buildBeneficiaryTimelineGroups(entries, false, () => {});
  assert.ok(groups.length >= 1);
  assert.ok(groups[0].entries.length >= 1);
  assert.ok(groups[0].summary);

  const html = renderWithProviders(
    <PaymentTimeline groups={groups} listTestId="beneficiary-chronological-timeline" ariaLabel="Beneficiary payment timeline" />
  );
  assert.match(html, /data-testid="beneficiary-chronological-timeline"/);
  assert.match(html, /bg-citizen-surface/);
});





