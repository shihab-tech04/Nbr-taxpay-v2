import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { AppPageContainer, AppPageHeader } from '../layout';
import { AppLedgerTableShell } from './AppLedgerTableShell';
import { AppTable } from './AppTable';
import { sortTableData, paginateTableData, resolveValidPage } from './tableUtils';
import type { AppColumn } from './tableTypes';

interface TestRow {
  id: string;
  name: string;
  amount: number;
}

const testData: TestRow[] = [
  { id: '1', name: 'Zebra', amount: 500 },
  { id: '2', name: 'Apple', amount: 100 },
  { id: '3', name: 'Mango', amount: 300 },
];

const columns: AppColumn<TestRow>[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'amount', header: 'Amount', sortable: true, align: 'right' },
];

test('table utilities sort and paginate deterministically and reset invalid/empty pages', () => {
  const sortedAsc = sortTableData(testData, 'name', 'asc');
  assert.equal(sortedAsc[0].name, 'Apple');
  assert.equal(sortedAsc[2].name, 'Zebra');

  const sortedDesc = sortTableData(testData, 'amount', 'desc');
  assert.equal(sortedDesc[0].amount, 500);
  assert.equal(sortedDesc[2].amount, 100);

  const paginated = paginateTableData(sortedAsc, 0, 2);
  assert.equal(paginated.length, 2);
  assert.equal(paginated[0].name, 'Apple');
  assert.equal(paginated[1].name, 'Mango');

  // Empty data and out-of-bounds pages always reset cleanly to 0
  assert.equal(resolveValidPage(0, 2, 10), 0);
  assert.equal(resolveValidPage(3, 2, 5), 0);
  assert.equal(resolveValidPage(25, 2, 10), 2);
  assert.equal(resolveValidPage(25, -1, 10), 0);
  assert.deepEqual(paginateTableData([], 2, 10), []);
});

test('table utilities sort with custom accessors, numeric formatting, and dates', () => {
  interface ExtendedRow {
    id: string;
    date: string;
    formattedAmount: string;
    details: { code: string };
  }

  const complexData: ExtendedRow[] = [
    { id: '1', date: '2026-04-10', formattedAmount: '৳ 25,000', details: { code: 'C' } },
    { id: '2', date: '2025-01-15', formattedAmount: '৳ 100,000', details: { code: 'A' } },
    { id: '3', date: '2026-03-01', formattedAmount: '৳ 5,000', details: { code: 'B' } },
  ];

  const cols: AppColumn<ExtendedRow>[] = [
    { key: 'date', header: 'Date', sortable: true },
    { key: 'formattedAmount', header: 'Amount', sortable: true },
    { key: 'code', header: 'Code', sortable: true, accessor: (r) => r.details.code },
  ];

  const byDate = sortTableData(complexData, 'date', 'asc', cols);
  assert.equal(byDate[0].id, '2');
  assert.equal(byDate[2].id, '1');

  const byAmount = sortTableData(complexData, 'formattedAmount', 'desc', cols);
  assert.equal(byAmount[0].formattedAmount, '৳ 100,000');
  assert.equal(byAmount[2].formattedAmount, '৳ 5,000');

  const byAccessor = sortTableData(complexData, 'code', 'asc', cols);
  assert.equal(byAccessor[0].details.code, 'A');
  assert.equal(byAccessor[2].details.code, 'C');
});

test('AppTable renders loading, error, empty, EN and BN pagination states correctly', async () => {
  await i18n.changeLanguage('en');
  const loadingHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable columns={columns} data={[]} keyExtractor={(r) => r.id} isLoading />
    </I18nextProvider>
  );
  assert.match(loadingHtml, /Loading data.../);

  const errorHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable columns={columns} data={[]} keyExtractor={(r) => r.id} isError errorMessage="Custom Error" />
    </I18nextProvider>
  );
  assert.match(errorHtml, /Custom Error/);

  const emptyHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable columns={columns} data={[]} keyExtractor={(r) => r.id} emptyMessage="No rows found" />
    </I18nextProvider>
  );
  assert.match(emptyHtml, /No rows found/);

  const dataHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable
        columns={columns}
        data={testData}
        keyExtractor={(r) => r.id}
        sortState={{ columnKey: 'name', direction: 'asc' }}
        pagination={{ page: 0, rowsPerPage: 2 }}
        totalRows={3}
      />
    </I18nextProvider>
  );
  assert.match(dataHtml, /Apple/);
  assert.match(dataHtml, /Zebra/);
  assert.match(dataHtml, /of 3/);

  const nullableSortHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable
        columns={columns}
        data={testData}
        keyExtractor={(r) => r.id}
        sortState={null}
        pagination={{ page: 0, rowsPerPage: 2 }}
        totalRows={3}
      />
    </I18nextProvider>
  );
  assert.match(nullableSortHtml, /Apple/);

  await i18n.changeLanguage('bn');
  const bnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable
        columns={columns}
        data={testData}
        keyExtractor={(r) => r.id}
        pagination={{ page: 0, rowsPerPage: 2 }}
        totalRows={3}
      />
    </I18nextProvider>
  );
  assert.match(bnHtml, /প্রতি পৃষ্ঠায় সারি:/);
  assert.match(bnHtml, /মোট 3/);
  await i18n.changeLanguage('en');
});

test('Slice 02: AppUnifiedPreviewTable renders columnar & kv variants and shares CITIZEN_TABLE_TOKENS foundation', async () => {
  const { AppUnifiedPreviewTable } = await import('./AppUnifiedPreviewTable');
  const { CITIZEN_TABLE_TOKENS } = await import('./tableTypes');
  assert.match(CITIZEN_TABLE_TOKENS.container, /border-citizen-border.*bg-citizen-surface/);
  assert.match(CITIZEN_TABLE_TOKENS.subtleBar, /bg-citizen-surface-subtle.*border-citizen-border/);
  assert.match(CITIZEN_TABLE_TOKENS.thead, /bg-citizen-surface-subtle/);
  assert.match(CITIZEN_TABLE_TOKENS.bodyText, /text-citizen-text/);
  assert.match(CITIZEN_TABLE_TOKENS.mutedText, /text-citizen-muted/);

  const columnarHtml = renderToStaticMarkup(
    <AppUnifiedPreviewTable variant="columnar" ariaLabel="Tax breakdown" testId="preview-col-table">
      <thead>
        <tr>
          <th scope="col">Head</th>
          <th scope="col">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Advance Tax</td>
          <td>৳ 5,000</td>
        </tr>
      </tbody>
    </AppUnifiedPreviewTable>
  );
  assert.match(columnarHtml, /data-testid="preview-col-table"/);
  assert.match(columnarHtml, /aria-label="Tax breakdown"/);
  assert.match(columnarHtml, /Advance Tax/);

  const kvHtml = renderToStaticMarkup(
    <AppUnifiedPreviewTable variant="kv" ariaLabel="Key value details" testId="preview-kv-table">
      <tbody>
        <tr>
          <th scope="row">Tax Zone</th>
          <td>Tax Zone-01, Dhaka</td>
        </tr>
      </tbody>
    </AppUnifiedPreviewTable>
  );
  assert.match(kvHtml, /data-testid="preview-kv-table"/);
  assert.match(kvHtml, /Tax Zone-01, Dhaka/);
});

test('Phase 1 Design System: AppTable, AppLedgerTableShell, AppPageContainer & AppPageHeader enforce single enclosing container and unified structure', async () => {
  await i18n.changeLanguage('en');
  const tableHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable
        title="Tax Records"
        subtitle="3 records"
        toolbarActions={<button type="button">Filter</button>}
        columns={columns}
        data={testData}
        keyExtractor={(r) => r.id}
        sortState={{ columnKey: 'name', direction: 'asc' }}
        pagination={{ page: 0, rowsPerPage: 10 }}
        totalRows={3}
        tableTestId="unified-test-wrapper"
        paginationTestId="unified-test-pager"
      />
    </I18nextProvider>
  );
  const toolbarIdx = tableHtml.indexOf('data-testid="app-table-toolbar"');
  const tableIdx = tableHtml.indexOf('<table');
  const pagerIdx = tableHtml.indexOf('data-testid="unified-test-pager"');
  assert.ok(toolbarIdx > 0 && tableIdx > toolbarIdx && pagerIdx > tableIdx);
  assert.match(tableHtml, />Tax Records</);

  const ledgerEmptyHtml = renderToStaticMarkup(
    <AppLedgerTableShell
      isEmpty
      emptyMessage="No ledger entries"
      tableTestId="ledger-shell-test"
      tableAriaLabel="Ledger test"
      toolbar={<div data-testid="ledger-embedded-toolbar">Ledger Filters</div>}
      pagination={<div data-testid="ledger-embedded-pager">Page 1 of 1</div>}
      desktopHead={<thead />}
      desktopBody={<tbody />}
      mobileCards={null}
    />
  );
  assert.match(ledgerEmptyHtml, /taxpay-ledger-records/);
  assert.match(ledgerEmptyHtml, /data-testid="ledger-embedded-toolbar"/);
  assert.match(ledgerEmptyHtml, /No ledger entries/);
  assert.match(ledgerEmptyHtml, /data-testid="ledger-embedded-pager"/);

  const pageHtml = renderToStaticMarkup(
    <AppPageContainer>
      <AppPageHeader title="Unified Title" subtitle="Unified Subtitle" actions={<span>ActionBtn</span>} />
    </AppPageContainer>
  );
  assert.match(pageHtml, /data-testid="app-page-container"/);
  assert.match(pageHtml, /data-testid="app-page-header"/);
  assert.match(pageHtml, /Unified Title/);
  assert.match(pageHtml, /Unified Subtitle/);
  assert.match(pageHtml, /ActionBtn/);
});

test('Phase 1 Revision 4: 1300px container parity, same-row desktop toolbars, and desktop overflow-free table contracts', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { BeneficiariesToolbar } = await import('../../features/beneficiaries/components/BeneficiariesToolbar');
  const { PaymentFiltersBar } = await import('../../components/payments/PaymentFiltersBar');
  const { INITIAL_HISTORY_FILTERS } = await import('../../components/payments/paymentFilterLogic');

  await i18n.changeLanguage('en');

  // 1. AppPageContainer enforces max-w-[1300px] and src/index.css keeps .taxpay-workspace-inner layered at 1300px
  const pageHtml = renderToStaticMarkup(<AppPageContainer><div>Content</div></AppPageContainer>);
  assert.match(pageHtml, /max-w-\[1300px\]/);
  const css = fs.readFileSync(path.join(process.cwd(), 'src/index.css'), 'utf8');
  assert.match(css, /@layer components\s*\{[\s\S]*?\.taxpay-workspace-inner\s*\{[\s\S]*?max-width:\s*1300px;/);
  assert.doesNotMatch(css, /\.taxpay-workspace-inner\s*\{[^}]*max-width:\s*100%;/);
  assert.match(css, /\.public-home-header__inner\s*\{[^}]*max-width:\s*1300px;/);

  // 2. AppTableToolbar places heading left and controls right on the same desktop row
  const tableHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable
        title="Correction Requests"
        toolbarActions={<input aria-label="Search corrections" />}
        toolbarFilters={<div data-testid="advanced-panel">Date range</div>}
        columns={columns}
        data={testData}
        keyExtractor={(r) => r.id}
        pagination={{ page: 0, rowsPerPage: 10 }}
        totalRows={3}
      />
    </I18nextProvider>
  );
  assert.match(tableHtml, /data-testid="app-table-toolbar-primary-row"[^>]*lg:flex-row lg:items-center lg:justify-between/);
  const primaryRowStart = tableHtml.indexOf('data-testid="app-table-toolbar-primary-row"');
  const headingIdx = tableHtml.indexOf('Correction Requests');
  const searchIdx = tableHtml.indexOf('Search corrections');
  const advIdx = tableHtml.indexOf('data-testid="advanced-panel"');
  assert.ok(primaryRowStart > 0 && headingIdx > primaryRowStart && searchIdx > headingIdx && advIdx > searchIdx);

  // 3. BeneficiariesToolbar places heading + search + tag filter on same desktop primary row with list manager below
  const benHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <BeneficiariesToolbar
        embedded
        title="Saved beneficiaries"
        lists={[{ id: 'list-1', name: 'Family', createdAt: '2026-01-01T00:00:00Z' }]}
        beneficiaries={[]}
        selectedListId="all"
        selectedTagKey="all"
        tagOptions={[{ value: 'Mother', label: 'Mother' }]}
        search=""
        onSelectList={() => {}}
        onCreateList={() => null}
        onRenameList={() => {}}
        onDeleteList={() => true}
        onSelectTagKey={() => {}}
        onChangeSearch={() => {}}
        onResetAll={() => {}}
      />
    </I18nextProvider>
  );
  assert.match(benHtml, /data-testid="beneficiaries-toolbar-primary-row"[^>]*lg:flex-row lg:items-center lg:justify-between/);
  const benPrimaryIdx = benHtml.indexOf('data-testid="beneficiaries-toolbar-primary-row"');
  const benSearchIdx = benHtml.indexOf('Search Beneficiaries');
  const benListMgrIdx = benHtml.indexOf('beneficiary-filter-trigger');
  assert.ok(benPrimaryIdx > 0 && benSearchIdx > benPrimaryIdx && benListMgrIdx > benSearchIdx);

  // 4. PaymentFiltersBar keeps heading + inline search/filters on Row 1 even when tabsRow is provided
  const payBarHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <PaymentFiltersBar
        embedded
        showInlineSearch
        title="Recent Payments"
        tabsRow={<div data-testid="recent-tabs-row">Tabs</div>}
        filters={INITIAL_HISTORY_FILTERS}
        taxHeadOptions={[]}
        ayOptions={[]}
        beneficiaryOptions={[]}
        relationshipTagOptions={[]}
        filteredCount={3}
        isReceivedTab={false}
        onChange={() => {}}
        onReset={() => {}}
        onExportCsv={() => {}}
      />
    </I18nextProvider>
  );
  assert.match(payBarHtml, /data-testid="history-toolbar-primary-row"[^>]*lg:flex-row lg:items-center lg:justify-between/);
  const payPrimaryIdx = payBarHtml.indexOf('data-testid="history-toolbar-primary-row"');
  const paySearchIdx = payBarHtml.indexOf('<input', payPrimaryIdx);
  const payFilterBtnIdx = payBarHtml.indexOf('data-testid="toggle-filters-btn"');
  const payTabsIdx = payBarHtml.indexOf('data-testid="recent-tabs-row"');
  assert.ok(payPrimaryIdx > 0 && paySearchIdx > payPrimaryIdx && payFilterBtnIdx > paySearchIdx && payTabsIdx > payFilterBtnIdx);

  // 5. HistoryLedgerTable removes fixed 960px min-width lockup and AppLedgerTableShell hides scroll hint on desktop
  const ledgerTableSrc = fs.readFileSync(path.join(process.cwd(), 'src/features/history/HistoryLedgerTable.tsx'), 'utf8');
  assert.doesNotMatch(ledgerTableSrc, /min-w-\[960px\]/);
  const ledgerShellHtml = renderToStaticMarkup(
    <AppLedgerTableShell
      isEmpty={false}
      emptyMessage="Empty"
      tableTestId="shell-desktop-note-test"
      tableAriaLabel="Ledger"
      scrollNote="Swipe right"
      desktopHead={<thead />}
      desktopBody={<tbody />}
      mobileCards={null}
    />
  );
  assert.match(ledgerShellHtml, /hidden md:block lg:hidden/);
});


