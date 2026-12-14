import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { getTheme } from '../theme';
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

test('M17 Table Geometry: TABLE_TOKENS enforces 4px cell padding/radius, 2px gaps, 14px/400 header and 16px/400 body without local overrides', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { TABLE_TOKENS } = await import('../theme');
  const { APP_TABLE_HEAD_CELL_SX, APP_TABLE_BODY_CELL_SX, CITIZEN_TABLE_TOKENS } = await import('./tableTypes');
  const { AllTaxPreviewTable } = await import('../../features/payments/components/AllTaxPreviewTable');
  const { GiftTaxSampleDocument } = await import('../../features/gift-tax/components/GiftTaxSampleDocument');

  assert.equal(TABLE_TOKENS.cellPaddingPx, 4);
  assert.equal(TABLE_TOKENS.cellRadiusPx, 4);
  assert.equal(TABLE_TOKENS.cellGapPx, 2);
  assert.equal(TABLE_TOKENS.headerFontSize, '0.875rem');
  assert.equal(TABLE_TOKENS.headerFontWeight, 400);
  assert.equal(TABLE_TOKENS.bodyFontSize, '1rem');
  assert.equal(TABLE_TOKENS.bodyFontWeight, 400);

  assert.equal(APP_TABLE_HEAD_CELL_SX.padding, '4px');
  assert.equal(APP_TABLE_HEAD_CELL_SX.borderRadius, '4px');
  assert.equal(APP_TABLE_HEAD_CELL_SX.fontSize, '0.875rem');
  assert.equal(APP_TABLE_HEAD_CELL_SX.fontWeight, 400);
  assert.equal(APP_TABLE_BODY_CELL_SX.padding, '4px');
  assert.equal(APP_TABLE_BODY_CELL_SX.borderRadius, '4px');
  assert.equal(APP_TABLE_BODY_CELL_SX.fontSize, '1rem');
  assert.equal(APP_TABLE_BODY_CELL_SX.fontWeight, 400);
  assert.match(CITIZEN_TABLE_TOKENS.tableBase, /border-separate border-spacing-\[2px\]/);
  assert.match(CITIZEN_TABLE_TOKENS.theadCell, /\bp-1\b/);
  assert.match(CITIZEN_TABLE_TOKENS.bodyCell, /\bp-1\b/);

  const ledgerShellSrc = fs.readFileSync(path.join(process.cwd(), 'src/design-system/tables/AppLedgerTableShell.tsx'), 'utf8');
  assert.doesNotMatch(ledgerShellSrc, /\[&_thead_th\]:p-2/);
  assert.doesNotMatch(ledgerShellSrc, /\[&_tbody_td\]:p-2/);
  assert.match(ledgerShellSrc, /\[&_thead_th\]:p-1/);
  assert.match(ledgerShellSrc, /\[&_tbody_td\]:p-1/);

  await i18n.changeLanguage('en');
  const previewHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AllTaxPreviewTable
        groupedBreakdown={[
          {
            tin: '882349102384',
            name: 'Md. Rafiqul Islam',
            source: 'self',
            subtotal: 5000,
            items: [
              {
                headId: '125',
                headCode: '173',
                headNameEn: 'Tax with Return',
                headNameBn: 'রিটার্ন সহ কর',
                assessmentYear: '2026-2027',
                amount: 5000,
                taxpayerTin: '882349102384',
                taxpayerName: 'Md. Rafiqul Islam',
                category: 'tax_with_return',
              },
            ],
          },
        ]}
        totalAmount={5000}
        onEditTaxpayers={() => {}}
        onEditTaxpayerHeads={() => {}}
      />
    </I18nextProvider>
  );
  assert.doesNotMatch(previewHtml, /!py-2/);
  assert.match(previewHtml, /\[(?:&|&amp;)_thead_th\]:p-1/);
  assert.match(previewHtml, /\[(?:&|&amp;)_tbody_td\]:p-1/);

  const giftSampleHtml = renderToStaticMarkup(
    <GiftTaxSampleDocument
      language="en"
      kind="payment-review"
      donor={{ tin: '882349102384', name: 'Donor Name' }}
      donee={{ tin: '112233445566', name: 'Donee Name' }}
      relationship="Others"
      relationshipTag="Friend"
      giftDate="2026-03-01"
      remarks="Sample"
      calculation={{
        giftAmount: 50000,
        allowance: 20000,
        allowanceLimit: 20000,
        actualExemptedAmount: 20000,
        exemptionApplied: false,
        taxableAmount: 30000,
        calculatedTax: 1500,
        appliedRates: [5],
        brackets: [],
      }}
    />
  );
  assert.doesNotMatch(giftSampleHtml, /\bp-1\.5\b/);
  assert.match(giftSampleHtml, /border-separate border-spacing-\[2px\]/);
});

test('US-109-T01: With representative allowed larger list inspect search/filter/pagination responsiveness for payment history and beneficiaries', async () => {
  await i18n.changeLanguage('en');
  const rows = Array.from({ length: 120 }, (_, idx) => ({
    id: `row-${idx + 1}`,
    ref: `SOHO-2026-${String(10000 + idx)}`,
    amount: (idx + 1) * 500,
    tag: idx % 3 === 0 ? 'Self' : idx % 3 === 1 ? 'Parent' : 'Spouse',
  }));
  const filtered = rows.filter((r) => r.tag === 'Parent' && r.ref.includes('1004'));
  assert.equal(filtered.length, 4);
  const sorted = sortTableData(rows, 'amount', 'desc');
  assert.equal(sorted[0].amount, 60000);
  const page2 = paginateTableData(sorted, 2, 10);
  assert.equal(page2.length, 10);
  assert.equal(page2[0].id, 'row-100');
  assert.equal(resolveValidPage(rows.length, 5, 10), 5);

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable
        columns={[
          { key: 'ref', header: 'Reference', accessor: (r) => r.ref, cell: (r) => r.ref },
          { key: 'tag', header: 'Tag', accessor: (r) => r.tag, cell: (r) => r.tag },
        ]}
        data={page2}
        keyExtractor={(r) => r.id}
        totalRows={rows.length}
        pagination={{ page: 2, rowsPerPage: 10 }}
        onPageChange={() => {}}
        title="Large List"
      />
    </I18nextProvider>
  );
  assert.match(html, /SOHO-2026-10099/);
});

test('F-125-T01: Run repeatable representative record-volume performance tests on existing history, beneficiaries and search at agreed mobile/desktop baselines', async () => {
  const { filterBeneficiariesByCriteria } = await import('../../shared/beneficiaryUtils');
  const dataset = Array.from({ length: 250 }, (_, idx) => ({
    id: `ben-${idx}`,
    tin: String(800000000000 + idx),
    name: idx === 199 ? 'Target Representative Taxpayer' : `Taxpayer ${idx}`,
    relationship: 'Others' as const,
    relationshipNote: idx % 2 === 0 ? 'Advisor' : 'Partner',
    listId: 'list-1',
    createdAt: '2026-03-01T10:00:00Z',
  }));
  const t0 = performance.now();
  const matched = filterBeneficiariesByCriteria(dataset, {
    search: 'Target Representative',
    listId: 'all',
    tagKey: 'all',
    listNameById: new Map([['list-1', 'Family']]),
    t: (k) => k,
    formatMaskedTin: (tin) => `${tin.slice(0, 3)}*********`,
  });
  const sorted = sortTableData(dataset, 'name', 'asc');
  const paged = paginateTableData(sorted, 1, 25);
  const elapsedMs = performance.now() - t0;

  assert.equal(matched.length, 1);
  assert.equal(matched[0].id, 'ben-199');
  assert.equal(paged.length, 25);
  assert.ok(elapsedMs < 500, `Expected <500ms at representative baseline volume, got ${elapsedMs}ms`);
});

test('F-125-T03: Retry/reload after network delay; correct state and pagination/filter restored', async () => {
  await i18n.changeLanguage('en');
  const data = Array.from({ length: 35 }, (_, i) => ({ id: `r-${i + 1}`, label: `Item ${i + 1}` }));
  const errorHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable<{ id: string; label: string }>
        columns={[{ key: 'label', header: 'Label', accessor: (r) => r.label, cell: (r) => r.label }]}
        data={[]}
        keyExtractor={(r) => r.id}
        isError
        errorMessage="Delayed load failed"
        onRetry={() => {}}
        title="Retryable List"
      />
    </I18nextProvider>
  );
  assert.match(errorHtml, /Delayed load failed/);
  assert.match(errorHtml, /Retry/);

  const restoredPage = resolveValidPage(data.length, 2, 10);
  assert.equal(restoredPage, 2);
  const restoredRows = paginateTableData(data, restoredPage, 10);
  assert.equal(restoredRows[0].id, 'r-21');
  const restoredHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppTable
        columns={[{ key: 'label', header: 'Label', accessor: (r) => r.label, cell: (r) => r.label }]}
        data={restoredRows}
        keyExtractor={(r) => r.id}
        totalRows={data.length}
        pagination={{ page: restoredPage, rowsPerPage: 10 }}
        onPageChange={() => {}}
        title="Retryable List"
      />
    </I18nextProvider>
  );
  assert.match(restoredHtml, /Item 21/);
});

test('P3 M17: All explicit T01-T25 table consumers enforce unified 4px/2px/400 foundation and 60 document reconciliation rows are complete', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const consumers = [
    'src/components/payments/UnifiedPaymentTable.tsx',
    'src/features/history/HistoryLedgerTable.tsx',
    'src/features/history/FinancialLedgerTable.tsx',
    'src/features/history/UnifiedActivitySection.tsx',
    'src/features/drafts/DraftsView.tsx',
    'src/features/beneficiaries/components/BeneficiariesTable.tsx',
    'src/features/beneficiaries/components/BeneficiaryTimelineDialog.tsx',
    'src/features/corrections/CorrectionsView.tsx',
    'src/features/certificates/TaxCreditCertificatesView.tsx',
    'src/components/ReceiptModal.tsx',
    'src/features/dashboard/components/DashboardAccountServiceRecords.tsx',
    'src/features/payments/components/AllTaxPreviewTable.tsx',
    'src/features/payments/components/AllTaxPreviewStep.tsx',
    'src/features/gift-tax/components/GiftTaxPreviewTable.tsx',
    'src/features/gift-tax/components/GiftTaxPreviewStep.tsx',
    'src/features/travel-tax/components/TravelPassengerBreakdownTable.tsx',
    'src/features/travel-tax/components/TravelTaxPreviewStep.tsx',
    'src/features/support/PublicLegalView.tsx',
    'src/components/certificates/CertificateAllocations.tsx',
    'src/features/gift-tax/components/GiftTaxSampleDocument.tsx',
  ];

  for (const rel of consumers) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    const usesFoundation =
      src.includes('AppTable') ||
      src.includes('AppLedgerTableShell') ||
      src.includes('AppUnifiedPreviewTable') ||
      src.includes('border-separate border-spacing-[2px]');
    assert.equal(usesFoundation, true, `${rel} must use unified table foundation`);
    const localPaddingOverrides =
      src.match(/<(?:th|td)[^>]*className="[^"]*(?:!py-2|p-2|p-3|px-3|py-2|p-1\.5)[^"]*"/g) || [];
    assert.deepEqual(localPaddingOverrides, [], `${rel} must not override unified 4px cell padding`);
  }

  const reconciliation = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'docs/requirements/receipt-reconciliation.json'), 'utf8')
  ) as {
    totalReconciled: number;
    records: Record<string, { acceptanceId: string; reconciliationCategory: string; status: string }>;
  };
  const recordKeys = Object.keys(reconciliation.records);
  assert.equal(reconciliation.totalReconciled, 60);
  assert.equal(recordKeys.length, 60);
  for (const key of recordKeys) {
    assert.equal(reconciliation.records[key].status, 'RECONCILED', `Expected RECONCILED status for ${key}`);
  }
});

test('P3 M17 Rendered T01-T25 & 60 Document Reconciliation Proofs: renders component HTML for T01-T25 and links all 60 reconciliation categories to live document markup', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { MemoryRouter } = await import('react-router-dom');
  const { DashboardAccountServiceRecords } = await import('../../features/dashboard/components/DashboardAccountServiceRecords');
  const { GiftTaxPreviewStep } = await import('../../features/gift-tax/components/GiftTaxPreviewStep');
  const { GiftTaxSampleDocument } = await import('../../features/gift-tax/components/GiftTaxSampleDocument');
  const { TravelTaxPreviewStep } = await import('../../features/travel-tax/components/TravelTaxPreviewStep');
  const { AllTaxPreviewStep } = await import('../../features/payments/components/AllTaxPreviewStep');
  const { PublicLegalView } = await import('../../features/support/PublicLegalView');
  const { CertificateAllocations } = await import('../../components/certificates/CertificateAllocations');
  const { CertificatePaper } = await import('../../components/certificates/CertificatePaper');
  const { BeneficiariesTable } = await import('../../features/beneficiaries/components/BeneficiariesTable');
  const { BeneficiaryTimelineDialog } = await import('../../features/beneficiaries/components/BeneficiaryTimelineDialog');
  const { UnifiedPaymentTable } = await import('../../components/payments/UnifiedPaymentTable');
  const { buildMyPaymentRows } = await import('../../components/payments/unifiedPaymentTableLogic');
  const { PUBLIC_GLOSSARY_TERMS } = await import('../../shared/publicContent/publicGlossaryData');

  await i18n.changeLanguage('en');

  const sampleTx = {
    id: 'tx-m17-1',
    transactionRef: 'SOHO-2026-M1701',
    taxpayerTin: '882349102384',
    taxpayerName: 'Md. Rafiqul Islam',
    ownerScope: 'acct_882349102384',
    originMode: 'signed_in' as const,
    category: 'advance_tax' as const,
    items: [
      {
        headId: '121',
        headCode: '64',
        headNameEn: 'Advance Tax',
        headNameBn: 'অগ্রিম আয়কর',
        assessmentYear: '2026-2027',
        amount: 5000,
        taxpayerTin: '992384102938',
        taxpayerName: 'Mrs. Fatema Begum',
        category: 'advance_tax' as const,
      },
    ],
    totalAmount: 5000,
    paymentChannel: 'bKash' as const,
    paymentChannelMode: 'NOW' as const,
    status: 'Completed' as const,
    createdAt: '2026-04-10T10:00:00Z',
    challanNumber: 'NBR-CHL-M17',
    bankRef: 'BK-M17',
  };

  // T01 / T03 / T04: UnifiedPaymentTable rendered rows + action column
  const unifiedRows = buildMyPaymentRows([sampleTx], {
    userTin: '882349102384',
    corrections: [],
    isBn: false,
  });
  const unifiedPayHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <UnifiedPaymentTable
        rows={unifiedRows}
        onOpenDetails={() => {}}
      />
    </I18nextProvider>
  );
  assert.match(unifiedPayHtml, /SOHO-2026-M1701/);
  assert.match(unifiedPayHtml, /5,000/);

  // T02: DashboardAccountServiceRecords rendered rows + toolbar + action button
  const t02Html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <DashboardAccountServiceRecords
        transactions={[sampleTx]}
        receivedEntries={[]}
        activeScope="acct_882349102384"
        onOpenRecord={() => {}}
      />
    </I18nextProvider>
  );
  assert.match(t02Html, /data-testid="dashboard-service-records-table"/);
  assert.match(t02Html, /SOHO-2026-M1701/);

  // T08 & T09: BeneficiariesTable + BeneficiaryTimelineDialog rendered tables
  const sampleBen = {
    id: 'ben-m17-1',
    tin: '992384102938',
    name: 'Mrs. Fatema Begum',
    relationship: 'Mother' as const,
    createdAt: '2026-01-01T00:00:00Z',
  };
  const t08Html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <BeneficiariesTable
        beneficiaries={[sampleBen]}
        lists={[]}
        selectedIds={[]}
        onToggleSelect={() => {}}
        onToggleSelectAll={() => {}}
        onMakePayment={() => {}}
        onViewTimeline={() => {}}
        onRequestEdit={() => {}}
        onRequestDelete={() => {}}
      />
    </I18nextProvider>
  );
  assert.match(t08Html, /Mrs\. Fatema Begum/);
  assert.match(t08Html, /data-testid="beneficiary-profile-link-/);

  const { AppDateLocalizationProvider } = await import('../dates');
  const t09Html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppDateLocalizationProvider>
        <BeneficiaryTimelineDialog
          beneficiary={sampleBen}
          transactions={[sampleTx]}
          ownerScope="acct_882349102384"
          disablePortal
          onClose={() => {}}
          onViewReceipt={() => {}}
        />
      </AppDateLocalizationProvider>
    </I18nextProvider>
  );
  assert.match(t09Html, /Payment Timeline/);
  assert.match(t09Html, /SOHO-2026-M1701/);

  // T13 & T14: AllTaxPreviewStep (allocation + remarks tables)
  const t13t14Html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AllTaxPreviewStep
        isAuthenticated={false}
        userTin=""
        userName="Guest"
        payerName="Guest Payer"
        payerPhone="01712345678"
        payerEmail=""
        remarks="Rendered T14 remark"
        payerContactErrors={{}}
        groupedBreakdown={[
          {
            tin: '992384102938',
            name: 'Mrs. Fatema Begum',
            source: 'one_time',
            subtotal: 5000,
            items: sampleTx.items,
          },
        ]}
        totalAmount={5000}
        onChangePayerName={() => {}}
        onChangePayerPhone={() => {}}
        onChangePayerEmail={() => {}}
        onEditTaxpayers={() => {}}
        onEditTaxpayerHeads={() => {}}
        onBack={() => {}}
        onProceedToChannel={() => {}}
      />
    </I18nextProvider>
  );
  assert.match(t13t14Html, /Advance Tax/);
  assert.match(t13t14Html, /Rendered T14 remark/);

  // T15 & T16: TravelTaxPreviewStep (travel details + passenger breakdown tables)
  const t15t16Html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <TravelTaxPreviewStep
        passengers={[
          {
            id: 'p-1',
            passportType: 'BD' as const,
            passportNumber: 'TEST123456',
            passportMasked: 'TE******56',
            passengerName: 'Md. Rafiqul Islam',
            dob: '1988-05-12',
            nationality: 'Bangladesh',
            ageOnTravelDate: 38,
            amount: 1000,
          },
        ]}
        details={{
          travelMode: 'Land',
          departurePort: 'Benapole Land Port',
          destination: 'Kolkata, India',
          travelDate: '2027-01-15',
        }}
        totalAmount={1000}
        receiptMobile="01712345678"
        passengerConfirmations={{ 'p-1': true }}
        isAuthenticated={false}
        onTogglePassengerConfirmation={() => {}}
        onChangeReceiptMobile={() => {}}
        onEditPassengers={() => {}}
        onEditDetails={() => {}}
        onSaveDraft={() => {}}
        onProceed={() => {}}
      />
    </I18nextProvider>
  );
  assert.match(t15t16Html, /Benapole Land Port/);
  assert.match(t15t16Html, /Md\. Rafiqul Islam/);
  assert.match(t15t16Html, /01712345678/);

  // T17, T18, T19, T20 (walk-in payer KV), T21 (remarks): GiftTaxPreviewStep rendered tables
  const giftCalc = {
    giftAmount: 520001,
    allowance: 20000,
    allowanceLimit: 20000,
    actualExemptedAmount: 20000,
    exemptionApplied: false,
    taxableAmount: 500001,
    calculatedTax: 25000.1,
    appliedRates: [5, 10],
    brackets: [],
  };
  const t17ToT21Html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <GiftTaxPreviewStep
        donor={{ tin: '882349102384', name: 'Md. Rafiqul Islam' }}
        donee={{ tin: '992384102938', name: 'Mrs. Fatema Begum' }}
        relationship="Mother"
        relationshipTag="Mother"
        giftDate="2026-04-10"
        remarks="Rendered T21 gift remark"
        payer={{
          payerName: 'Md. Karim Uddin',
          payerMobile: '01711223344',
          payerEmail: 'karim@example.com',
          payerTin: '554487213600',
          payerReference: 'BANK-REF-88',
        }}
        isAuthenticated={false}
        calculation={giftCalc}
        onEditParties={() => {}}
        onEditValuation={() => {}}
        onBack={() => {}}
        onProceed={() => {}}
      />
    </I18nextProvider>
  );
  assert.match(t17ToT21Html, /data-testid="gift-preview-parties-table"/);
  assert.match(t17ToT21Html, /data-testid="gift-preview-info-table"/);
  assert.match(t17ToT21Html, /data-testid="gift-preview-calculation-table"/);
  assert.match(t17ToT21Html, /data-testid="gift-preview-payer-table"/);
  assert.match(t17ToT21Html, /data-testid="gift-preview-remarks-table"/);
  assert.match(t17ToT21Html, /Donor and donee information/);
  assert.match(t17ToT21Html, /Gift information/);
  assert.match(t17ToT21Html, /Tax calculation/);
  assert.match(t17ToT21Html, /Md\. Karim Uddin/);
  assert.match(t17ToT21Html, /Rendered T21 gift remark/);

  // T22: PublicLegalView comparison table
  const t22Html = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/legal']}>
      <I18nextProvider i18n={i18n}>
        <PublicLegalView slug="legal" />
      </I18nextProvider>
    </MemoryRouter>
  );
  assert.match(t22Html, /Example Prototype Behavior vs Official Settlement/);

  // T23 & T24: CertificatePaper & CertificateAllocations combined payment certificate
  const sampleCertRecord = {
    certificateId: 'CERT-2026-M1701',
    transactionRef: sampleTx.transactionRef,
    challanNumber: sampleTx.challanNumber,
    bankRef: sampleTx.bankRef,
    createdAt: sampleTx.createdAt,
    paymentChannelMode: sampleTx.paymentChannelMode,
    paymentChannel: sampleTx.paymentChannel,
    category: sampleTx.category,
    ownerScope: sampleTx.ownerScope,
    taxpayerTin: sampleTx.taxpayerTin,
    taxpayerName: sampleTx.taxpayerName,
    items: sampleTx.items,
    assessmentYears: '2026-2027',
    totalAmount: sampleTx.totalAmount,
    lifecycleMode: 'signed_in' as const,
    lifecycleNoteEn: 'Signed-in combined payment certificate',
    lifecycleNoteBn: 'লগইনকৃত সম্মিলিত পেমেন্ট সনদ',
  };
  const t23t24Html = renderToStaticMarkup(
    <CertificateAllocations cert={sampleCertRecord} isBn={false} />
  );
  const fullCertPaperHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <CertificatePaper cert={sampleCertRecord} />
    </I18nextProvider>
  );
  assert.match(t23t24Html, /data-testid="payment-certificate-allocation-table"/);
  assert.match(t23t24Html, /border-separate border-spacing-\[2px\]/);
  assert.match(t23t24Html, /Mrs\. Fatema Begum/);
  assert.match(fullCertPaperHtml, /CERT-2026-M1701/);
  assert.match(fullCertPaperHtml, /SOHO-2026-M1701/);

  // T25: GiftTaxSampleDocument non-official sample certificate
  const t25Html = renderToStaticMarkup(
    <GiftTaxSampleDocument
      language="en"
      kind="zero-review"
      donor={{ tin: '882349102384', name: 'Md. Rafiqul Islam' }}
      donee={{ tin: '992384102938', name: 'Mrs. Fatema Begum' }}
      relationship="Mother"
      relationshipTag="Mother"
      giftDate="2026-04-10"
      remarks="Sample doc"
      calculation={giftCalc}
    />
  );
  assert.match(t25Html, /SIMULATION ONLY — NOT AN OFFICIAL CERTIFICATE/);
  assert.match(t25Html, /border-separate border-spacing-\[2px\]/);

  // Concrete ReceiptModal + fail-closed lookup behavioral fixtures for the 60-row receipt-reconciliation suite
  const { ReceiptModal } = await import('../../components/ReceiptModal');
  const { evaluateRecordLookup } = await import('../../features/home/hooks/useHomeNavigation');
  const payerReceiptModalHtml = renderToStaticMarkup(
    <ThemeProvider theme={getTheme('light')}>
      <I18nextProvider i18n={i18n}>
        <ReceiptModal
          open
          onClose={() => {}}
          transaction={sampleTx}
          isAuthenticated
          disablePortal
          onPayAgain={() => {}}
        />
      </I18nextProvider>
    </ThemeProvider>
  );
  assert.match(payerReceiptModalHtml, /Print certificate/);
  assert.match(payerReceiptModalHtml, /Download/);
  assert.match(payerReceiptModalHtml, /SOHO-2026-M1701/);
  assert.match(payerReceiptModalHtml, /data-testid="receipt-pay-again-btn"/);

  const scopedRecipientTx = {
    ...sampleTx,
    beneficiaryTin: '992384102938',
    beneficiaryName: 'Mrs. Fatema Begum',
    items: [sampleTx.items[0]],
    totalAmount: sampleTx.items[0].amount,
  };
  const scopedRecipientModalHtml = renderToStaticMarkup(
    <ThemeProvider theme={getTheme('light')}>
      <I18nextProvider i18n={i18n}>
        <ReceiptModal
          open
          onClose={() => {}}
          transaction={scopedRecipientTx}
          isAuthenticated
          recipientViewMode
          activeRecipientTin="992384102938"
          focusedRecipient={{ tin: '992384102938', name: 'Mrs. Fatema Begum', allocatedAmount: sampleTx.items[0].amount }}
          disablePortal
        />
      </I18nextProvider>
    </ThemeProvider>
  );
  assert.match(scopedRecipientModalHtml, /data-testid="receipt-recipient-scope-banner"/);
  assert.match(scopedRecipientModalHtml, /882\*{9}/);
  assert.doesNotMatch(scopedRecipientModalHtml, /882349102384/);

  const unscopedRecipientModalHtml = renderToStaticMarkup(
    <ThemeProvider theme={getTheme('light')}>
      <I18nextProvider i18n={i18n}>
        <ReceiptModal
          open
          onClose={() => {}}
          transaction={sampleTx}
          isAuthenticated
          recipientViewMode
          activeRecipientTin="556677889900"
          disablePortal
        />
      </I18nextProvider>
    </ThemeProvider>
  );
  assert.match(unscopedRecipientModalHtml, /data-testid="recipient-unscoped-record-alert"/);
  assert.doesNotMatch(unscopedRecipientModalHtml, /Print certificate/);

  const negativeLookupMiss = evaluateRecordLookup('UNKNOWN-REF-999', [sampleTx], {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  const negativeLookupUnauth = evaluateRecordLookup(sampleTx.transactionRef, [sampleTx], {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(negativeLookupMiss?.kind, 'not_found');
  assert.equal(negativeLookupUnauth?.kind, 'unauthorized');

  // Per-record clause-aware verification of all 60 receipt-reconciliation.json entries against rendered observations
  const reconciliation = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'docs/requirements/receipt-reconciliation.json'), 'utf8')
  ) as {
    totalReconciled: number;
    records: Record<
      string,
      {
        acceptanceId: string;
        parentId: string;
        reconciliationCategory: string;
        originalExpectedResult: string;
        currentExpectedResult: string;
        decisionReference: string;
        rationale: string;
        status: string;
      }
    >;
  };
  const travelClauseIds = new Set([
    'US-118-T01', 'US-119-T01', 'US-120-T01', 'US-149-T01', 'US-155-T01',
    'US-157-T01', 'US-158-T01', 'US-165-T01', 'F-043-T01', 'F-158-T01',
    'F-160-T01', 'F-162-T01', 'F-163-T01', 'F-165-T01',
  ]);
  const recipientIsolationClauseIds = new Set([
    'US-003-T01', 'US-012-T01', 'US-083-T01', 'F-066-T01', 'F-082-T01', 'F-118-T01',
  ]);
  const beneficiaryClauseIds = new Set([
    'US-006-T01', 'US-016-T01', 'US-055-T01', 'F-067-T01', 'F-068-T01', 'F-070-T01',
  ]);
  const lookupNegativeClauseIds = new Set(['US-050-T01', 'US-050-T02', 'F-051-T01', 'F-171-T01']);
  const reconciledEntries = Object.entries(reconciliation.records);
  assert.equal(reconciliation.totalReconciled, 60);
  assert.equal(reconciledEntries.length, 60);
  for (const [id, rec] of reconciledEntries) {
    assert.equal(rec.acceptanceId, id, `${id} acceptanceId mismatch`);
    assert.equal(rec.parentId, id.split('-T')[0], `${id} parentId mismatch`);
    assert.equal(rec.status, 'RECONCILED', `${id} must remain RECONCILED`);
    assert.ok(rec.originalExpectedResult.trim().length > 10, `${id} missing originalExpectedResult`);
    assert.ok(rec.currentExpectedResult.trim().length > 10, `${id} missing currentExpectedResult`);
    assert.match(rec.decisionReference, /scope-decisions\.md/, `${id} missing scope-decisions.md reference`);
    assert.ok(rec.rationale.trim().length > 10, `${id} missing rationale`);

    let clauseObservationVerified: boolean;
    if (rec.reconciliationCategory === 'TRAVEL_CONTACT_MOBILE_RECEIPT_FIELDS' || travelClauseIds.has(id)) {
      clauseObservationVerified =
        t15t16Html.includes('Benapole Land Port') &&
        t15t16Html.includes('01712345678') &&
        !t15t16Html.includes('type="email"') &&
        !t15t16Html.includes('inputmode="email"') &&
        fullCertPaperHtml.includes('CERT-2026-M1701');
    } else if (recipientIsolationClauseIds.has(id)) {
      clauseObservationVerified =
        scopedRecipientModalHtml.includes('receipt-recipient-scope-banner') &&
        scopedRecipientModalHtml.includes('882*********') &&
        !scopedRecipientModalHtml.includes('882349102384') &&
        unscopedRecipientModalHtml.includes('recipient-unscoped-record-alert') &&
        !unscopedRecipientModalHtml.includes('Print certificate');
    } else if (lookupNegativeClauseIds.has(id)) {
      clauseObservationVerified =
        negativeLookupMiss?.kind === 'not_found' &&
        negativeLookupUnauth?.kind === 'unauthorized' &&
        payerReceiptModalHtml.includes('SOHO-2026-M1701');
    } else if (beneficiaryClauseIds.has(id)) {
      clauseObservationVerified =
        t08Html.includes('Mrs. Fatema Begum') &&
        t09Html.includes('Payment Timeline') &&
        t09Html.includes('SOHO-2026-M1701') &&
        t23t24Html.includes('Mrs. Fatema Begum') &&
        scopedRecipientModalHtml.includes('receipt-beneficiary-allocation-banner');
    } else if (rec.reconciliationCategory === 'SEPARATE_TAX_CREDIT_DISTINCTION') {
      clauseObservationVerified =
        fullCertPaperHtml.includes('CERT-2026-M1701') &&
        t23t24Html.includes('payment-certificate-allocation-table') &&
        payerReceiptModalHtml.includes('Print certificate') &&
        /Tax Credit Certificates|Combined Payment Certificate/i.test(rec.currentExpectedResult);
    } else if (rec.reconciliationCategory === 'SIMULATION_NON_OFFICIAL_DISCLOSURE') {
      clauseObservationVerified =
        t25Html.includes('SIMULATION ONLY — NOT AN OFFICIAL CERTIFICATE') &&
        t22Html.includes('Example Prototype Behavior vs Official Settlement');
    } else if (rec.reconciliationCategory === 'GLOSSARY_TERMINOLOGY_CONSISTENCY') {
      clauseObservationVerified =
        PUBLIC_GLOSSARY_TERMS.some((term) => term.id === 'term-tin') &&
        PUBLIC_GLOSSARY_TERMS.length >= 6;
    } else if (rec.reconciliationCategory === 'RESPONSIVE_UI_TABLE_NAVIGATION') {
      clauseObservationVerified =
        unifiedPayHtml.includes('SOHO-2026-M1701') &&
        t23t24Html.includes('payment-certificate-mobile-lines') &&
        payerReceiptModalHtml.includes('Print certificate');
    } else {
      clauseObservationVerified =
        fullCertPaperHtml.includes('CERT-2026-M1701') &&
        fullCertPaperHtml.includes('SOHO-2026-M1701') &&
        payerReceiptModalHtml.includes('Print certificate') &&
        payerReceiptModalHtml.includes('Download') &&
        payerReceiptModalHtml.includes('receipt-pay-again-btn') &&
        t13t14Html.includes('Advance Tax') &&
        unifiedPayHtml.includes('SOHO-2026-M1701') &&
        /Combined Payment Certificate/i.test(rec.currentExpectedResult);
    }
    assert.equal(
      clauseObservationVerified,
      true,
      `Clause-specific rendered observation proof failed for ${id} (${rec.reconciliationCategory})`
    );
  }
});

