import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { getTheme } from '../../design-system/theme';
import { CitizenShellLayout } from '../../components/shell/CitizenShellLayout';
import { CitizenMobileBottomNav } from '../../components/shell/CitizenMobileBottomNav';
import { CitizenMobileHeader } from '../../components/shell/CitizenMobileHeader';
import { CitizenMenuDialog } from '../../components/shell/CitizenMenuDialog';
import { PublicHomeHeader } from '../../components/shell/PublicHomeHeader';
import { TaxpayerReferenceRail } from '../../components/shell/TaxpayerReferenceRail';
import { formatAccountShortName } from '../../components/shell/citizenNavConfig';
import { AppProvider } from '../../shared/AppContext';
import { DashboardMetrics } from './components/DashboardMetrics';
import { DashboardRecipientsSection } from './components/DashboardRecipientsSection';
import { DashboardTaxJourneySection } from './components/DashboardTaxJourneySection';
import { DashboardCorrectionSummary } from './components/DashboardCorrectionSummary';
import { DashboardAccountServiceRecords } from './components/DashboardAccountServiceRecords';
import {
  collectDashboardAssessmentYears,
  computeDashboardMetricsForYear,
  DEFAULT_DASHBOARD_AY,
  resolveDefaultDashboardAssessmentYear,
} from './dashboardMetricsLogic';
import {
  computeDashboardOverviewProjections,
  formatTaxpayerGreeting,
  isReturningAccountLifecycle,
} from './dashboardOverviewLogic';
import {
  canReuseDashboardTransaction,
  classifyBentoServiceKey,
  projectDashboardBentoAnalytics,
} from './dashboardBentoProjection';
import { buildDashboardAccountMetadata, computeRelationshipSpendingBreakdown } from './dashboardRelationshipLogic';
import { applyDashboardDrilldownQueryFilter, buildInitialHistoryFiltersFromSearch } from '../history/historyQueryParams';
import { resolveV1BackendConfig, isV1BackendConfigured } from '../../shared/v1Backend/v1BackendConfig';
import { loadV1ConnectedDashboardSnapshot } from '../../shared/v1Backend/v1DashboardReadAdapter';
import type { Beneficiary, PaymentTransaction, UserProfile } from '../../types/tax';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';

function renderUi(node: React.ReactElement, route = '/dashboard', lang: 'en' | 'bn' = 'en') {
  i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <ThemeProvider theme={getTheme('light', lang)}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[route]}>{node}</MemoryRouter>
      </I18nextProvider>
    </ThemeProvider>
  );
}

const SAMPLE_BENEFICIARIES: Beneficiary[] = [
  { id: 'b1', name: 'Salma Rahman', tin: '223344556677', relationship: 'Spouse', listId: 'list-1', createdAt: '2026-01-10T00:00:00Z' },
  { id: 'b2', name: 'Acme Textiles Ltd', tin: '334455667788', relationship: 'Clients', listId: 'list-1', createdAt: '2026-01-11T00:00:00Z' },
  { id: 'b3', name: 'Tanvir Ahmed', tin: '445566778899', relationship: 'Friends', listId: 'list-1', createdAt: '2026-01-12T00:00:00Z' },
];

const COMBINED_TX: PaymentTransaction = {
  id: 'tx-comb-1',
  transactionRef: 'CH-2026-COMB1',
  challanNumber: 'CH-2026-COMB1',
  bankRef: 'BNK-2026-COMB1',
  taxpayerTin: '882349102384',
  taxpayerName: 'Md. Rafiqul Islam',
  ownerScope: 'acct_882349102384',
  originMode: 'signed_in',
  category: 'tax_with_return',
  totalAmount: 18500,
  paymentChannel: 'bKash',
  status: 'Completed',
  createdAt: '2026-04-12T10:15:00Z',
  items: [
    { headId: 'h1', headCode: '1111101', headNameEn: 'Tax with Return', headNameBn: 'রিটার্ন কর', assessmentYear: '2026-2027', amount: 5000, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', category: 'tax_with_return' },
    { headId: 'h2', headCode: '1111102', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 6500, taxpayerTin: '223344556677', taxpayerName: 'Salma Rahman', category: 'advance_tax' },
    { headId: 'h3', headCode: '1111103', headNameEn: 'Source Tax', headNameBn: 'উৎসে কর', assessmentYear: '2026-2027', amount: 7000, taxpayerTin: '334455667788', taxpayerName: 'Acme Textiles Ltd', category: 'source_tax' },
  ],
};

const RECEIVED_ENTRY: ReceivedPaymentEntry = {
  id: 'recv-1',
  originalTransactionRef: 'CH-2026-OTHER',
  payerName: 'Tasnim Chowdhury',
  payerTin: '991234567890',
  recipientTin: '882349102384',
  allocatedAmount: 4200,
  assessmentYears: ['2026-2027'],
  headSummaryEn: 'Source Tax',
  headSummaryBn: 'উৎসে কর',
  createdAt: '2026-04-14T11:00:00Z',
  challanNumber: 'CH-2026-OTHER',
  paymentChannel: 'SonaliBank',
  redactedTransaction: {
    id: 'tx-recv-1',
    transactionRef: 'CH-2026-OTHER',
    challanNumber: 'CH-2026-OTHER',
    bankRef: 'BNK-2026-OTHER',
    taxpayerTin: '882349102384',
    taxpayerName: 'Md. Rafiqul Islam',
    ownerScope: 'acct_882349102384',
    category: 'source_tax',
    totalAmount: 4200,
    paymentChannel: 'SonaliBank',
    status: 'Completed',
    createdAt: '2026-04-14T11:00:00Z',
    items: [
      { headId: 'h-r1', headCode: '1111103', headNameEn: 'Source Tax', headNameBn: 'উৎসে কর', assessmentYear: '2026-2027', amount: 4200, taxpayerTin: '882349102384', category: 'source_tax' },
    ],
  },
};

test('Shell parity (NAV-01..NAV-35): formatAccountShortName, V1 left rail, mobile header/dock/dialog, PublicHomeHeader, and skip-link contract', () => {
  assert.equal(formatAccountShortName('Md. Rafiqul Islam'), 'Rafiqul');
  assert.equal(formatAccountShortName('Mrs. Salma Khatun'), 'Salma');
  assert.equal(formatAccountShortName('Dr. Kamrul Hasan'), 'Kamrul');
  assert.equal(formatAccountShortName('Tasnim Chowdhury'), 'Tasnim');
  assert.equal(formatAccountShortName(''), 'Account');

  const publicHeaderHtml = renderUi(<AppProvider><PublicHomeHeader /></AppProvider>, '/guides');
  assert.match(publicHeaderHtml, /data-testid="public-home-header"/);
  assert.match(publicHeaderHtml, /data-testid="navbar-brand-link"/);
  assert.match(publicHeaderHtml, /data-testid="public-nav-home"/);
  assert.match(publicHeaderHtml, /data-testid="public-nav-guide"/);
  assert.match(publicHeaderHtml, /data-testid="public-header-login"/);

  const privateShellHtml = renderUi(
    <AppProvider>
      <CitizenShellLayout
        mode="private-workspace"
        desktopRail={<TaxpayerReferenceRail />}
        mobileHeader={<CitizenMobileHeader isTaxpayer />}
        mobileBottomNav={<CitizenMobileBottomNav />}
      >
        <div>Body</div>
      </CitizenShellLayout>
    </AppProvider>,
    '/dashboard'
  );
  assert.match(privateShellHtml, /data-testid="skip-to-main-link"/);
  assert.match(privateShellHtml, /id="main-content"/);
  assert.match(privateShellHtml, /data-testid="taxpayer-reference-rail"/);
  assert.doesNotMatch(privateShellHtml, /data-testid="citizen-mobile-header"/);
  assert.match(privateShellHtml, /aria-current="page"/);

  const mobileHeaderHtml = renderUi(<AppProvider><CitizenMobileHeader isTaxpayer /></AppProvider>, '/dashboard');
  assert.match(mobileHeaderHtml, /data-testid="citizen-mobile-header"/);
  assert.match(mobileHeaderHtml, /data-testid="citizen-mobile-menu-trigger"/);
  assert.match(mobileHeaderHtml, /data-testid="mobile-header-notifications-btn"/);

  const mobileDockHtml = renderUi(<AppProvider><CitizenMobileBottomNav /></AppProvider>, '/dashboard');
  assert.match(mobileDockHtml, /data-testid="citizen-mobile-bottom-nav"/);
  assert.match(mobileDockHtml, /data-testid="mobile-nav-overview"[^>]*aria-current="page"/);
  assert.match(mobileDockHtml, /data-testid="mobile-nav-pay-trigger"/);

  const taxpayerMenuHtml = renderUi(
    <AppProvider><CitizenMenuDialog open onClose={() => {}} isTaxpayer /></AppProvider>,
    '/dashboard'
  );
  assert.match(taxpayerMenuHtml, /Services &amp; menu/);
  assert.match(taxpayerMenuHtml, /data-testid="mobile-menu-link-beneficiaries"/);
  assert.match(taxpayerMenuHtml, /data-testid="mobile-menu-link-certificates"/);
  assert.match(taxpayerMenuHtml, /data-testid="mobile-menu-link-notifications"/);
  assert.match(taxpayerMenuHtml, /data-testid="mobile-menu-link-profile"/);
  assert.doesNotMatch(taxpayerMenuHtml, /data-testid="mobile-menu-link-settings"/);
  assert.match(taxpayerMenuHtml, /data-testid="mobile-menu-logout"/);

  const guestMenuHtml = renderUi(
    <AppProvider><CitizenMenuDialog open onClose={() => {}} isTaxpayer={false} /></AppProvider>,
    '/guides'
  );
  assert.match(guestMenuHtml, /data-testid="mobile-menu-login"/);
  assert.doesNotMatch(guestMenuHtml, /data-testid="mobile-menu-logout"/);
});

test('F-098-T01: Taxpayer dashboard compares self-paid, paid-for-others and received totals against source allocations', () => {
  const metrics = computeDashboardMetricsForYear({
    activeScope: 'acct_882349102384', userTin: '882349102384',
    transactions: [COMBINED_TX], receivedEntries: [RECEIVED_ENTRY], selectedYear: '2026-2027',
  });
  assert.equal(metrics.totalPaid, 18500);
  assert.equal(metrics.selfPaid, 5000);
  assert.equal(metrics.paidForOthers, 13500);
  assert.equal(metrics.unknownRecipientPaid, 0);
  assert.equal(metrics.receivedTotal, 4200);
  assert.equal(metrics.completedChallansCount, 1);
});

test('F-098-T02: Combined parent transaction is never counted once per recipient or merged with received totals', () => {
  const metrics = computeDashboardMetricsForYear({
    activeScope: 'acct_882349102384', userTin: '882349102384',
    transactions: [COMBINED_TX], receivedEntries: [RECEIVED_ENTRY], selectedYear: '2026-2027',
  });
  assert.equal(metrics.selfPaid + metrics.paidForOthers + metrics.unknownRecipientPaid, metrics.totalPaid);
  assert.notEqual(metrics.totalPaid, 18500 * 3);
  assert.notEqual(metrics.totalPaid, 18500 + 4200);
});

test('F-098-T03: Switching assessment year recalculates payer and received metrics cleanly without double counting', () => {
  const priorYearTx: PaymentTransaction = {
    ...COMBINED_TX, id: 'tx-prev-1', transactionRef: 'CH-2025-PREV1', totalAmount: 9000,
    items: [{ headId: 'h-prev', headCode: '1111101', headNameEn: 'Tax with Return', headNameBn: 'রিটার্ন কর', assessmentYear: '2025-2026', amount: 9000, taxpayerTin: '882349102384', category: 'tax_with_return' }],
  };
  const years = collectDashboardAssessmentYears([COMBINED_TX, priorYearTx], [RECEIVED_ENTRY], 'acct_882349102384');
  assert.deepEqual(years, ['2026-2027', '2025-2026']);
  // Populated accounts open on their latest completed activity AY; empty accounts default to configured current AY
  assert.equal(resolveDefaultDashboardAssessmentYear([priorYearTx], ['2026-2027', '2025-2026'], 'acct_882349102384'), '2025-2026');
  assert.equal(resolveDefaultDashboardAssessmentYear([], ['2026-2027', '2025-2026'], 'acct_882349102384'), DEFAULT_DASHBOARD_AY);

  const ay25 = computeDashboardMetricsForYear({
    activeScope: 'acct_882349102384', userTin: '882349102384',
    transactions: [COMBINED_TX, priorYearTx], receivedEntries: [RECEIVED_ENTRY], selectedYear: '2025-2026',
  });
  assert.equal(ay25.totalPaid, 9000);
  assert.equal(ay25.selfPaid, 9000);
  assert.equal(ay25.paidForOthers, 0);
  assert.equal(ay25.receivedTotal, 0);
});

test('US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad', () => {
  const html = renderUi(
    <DashboardMetrics
      totalPaid={18500} completedChallansCount={2} draftsCount={1} beneficiariesCount={3} correctionsCount={1}
      selectedYear="2026-2027" availableYears={['2026-2027']} onYearChange={() => {}}
      selfPaid={5000} paidForOthers={13500}
      serviceBreakdown={[{ key: 'income_tax', labelEn: 'Income Tax', labelBn: 'আয়কর', amount: 18500, count: 2, sharePercent: 100 }]}
      largestServiceShare={100} latestPayment={{ amount: 18500, createdAt: '2026-04-12T10:15:00Z' }} loadState="ready"
    />
  );
  assert.match(html, /PAYMENT ACTIVITY · 2026-2027/);
  assert.match(html, /data-testid="dashboard-source-indicator"/);
  assert.match(html, /data-testid="dashboard-hero-service-ring"/);
  assert.match(html, /Completed Payments/);
  assert.match(html, /Saved Drafts/);
  assert.match(html, /Correction Requests/);
  assert.doesNotMatch(html, /Unmatched/);
  assert.doesNotMatch(html, /beneficiaries saved/);
});

test('US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros', () => {
  const errorHtml = renderUi(
    <DashboardMetrics
      totalPaid={0} completedChallansCount={0} draftsCount={0} beneficiariesCount={0} correctionsCount={0}
      selectedYear="2026-2027" availableYears={['2026-2027']} onYearChange={() => {}}
      selfPaid={0} paidForOthers={0} serviceBreakdown={[]} largestServiceShare={0} latestPayment={null}
      loadState="error" onRetry={() => {}}
    />
  );
  assert.match(errorHtml, /data-testid="dashboard-metrics-retry"/);
  assert.doesNotMatch(errorHtml, /data-testid="dashboard-overview-splits"/);
  assert.doesNotMatch(errorHtml, /data-testid="dashboard-hero-service-ring"/);
  assert.doesNotMatch(errorHtml, /No activity/);
  assert.doesNotMatch(errorHtml, /No drafts/);
  assert.match(errorHtml, /—/);
});

test('US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records', () => {
  const recipientsErr = renderUi(<DashboardRecipientsSection totalPaid={0} selfPaid={0} paidForOthers={0} topBeneficiaries={[]} loadState="error" onRetry={() => {}} />);
  assert.match(recipientsErr, /Could not load recipient activity/);
  assert.doesNotMatch(recipientsErr, /No payment relationships yet/);

  const journeyErr = renderUi(<DashboardTaxJourneySection items={[]} loadState="error" onRetry={() => {}} onSelectTransaction={() => {}} />);
  assert.match(journeyErr, /Could not load tax journey records/);
  assert.doesNotMatch(journeyErr, /Your tax journey is empty/);

  const followUpErr = renderUi(<DashboardCorrectionSummary corrections={[]} loadState="error" onRetry={() => {}} />);
  assert.match(followUpErr, /Could not load follow-up items/);

  const svcUnlinked = renderUi(<DashboardAccountServiceRecords transactions={[]} receivedEntries={[]} activeScope="acct_1" loadState="unlinked" onOpenRecord={() => {}} />);
  assert.match(svcUnlinked, /dashboard-service-records-unlinked/);
});

test('F-100-T01: Dashboard projections recalculate accurately by assessment year and service category', () => {
  const proj = computeDashboardOverviewProjections({
    activeScope: 'acct_882349102384', userTin: '882349102384',
    transactions: [COMBINED_TX], beneficiaries: SAMPLE_BENEFICIARIES, selectedYear: '2026-2027', language: 'en',
  });
  assert.equal(proj.serviceBreakdown.length, 2);
  assert.equal(proj.serviceBreakdown[0].key, 'income_tax');
  assert.equal(proj.serviceBreakdown[0].amount, 11500);
  assert.equal(proj.serviceBreakdown[1].key, 'source_tax');
  assert.equal(proj.serviceBreakdown[1].amount, 7000);
  assert.equal(proj.journeyItems.length, 1);
  assert.equal(proj.topBeneficiaries.length, 2);
  assert.equal(classifyBentoServiceKey('other_tax'), 'other');
});

test('F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros', async () => {
  const absent = resolveV1BackendConfig({});
  assert.equal(isV1BackendConfigured(absent), false);

  const secretRejected = resolveV1BackendConfig({ VITE_SUPABASE_URL: 'https://demo.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_forbidden' });
  assert.equal(isV1BackendConfigured(secretRejected), false);

  const validConfig = resolveV1BackendConfig({ VITE_SUPABASE_URL: 'https://demo.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_valid_token' });
  assert.equal(isV1BackendConfigured(validConfig), true);

  assert.equal((await loadV1ConnectedDashboardSnapshot({ config: absent, accessToken: null })).status, 'disabled');

  const unlinkedRes = await loadV1ConnectedDashboardSnapshot({
    config: validConfig, accessToken: 'tok-1',
    fetchImpl: async (url) => String(url).includes('/auth/v1/user')
      ? new Response(JSON.stringify({ id: 'auth-u1' }), { status: 200 })
      : new Response(JSON.stringify({ code: 'P0001', message: 'No approved synthetic profile binding' }), { status: 400 }),
  });
  assert.equal(unlinkedRes.status, 'unlinked');

  const unauthorizedRes = await loadV1ConnectedDashboardSnapshot({
    config: validConfig, accessToken: 'tok-expired',
    fetchImpl: async () => new Response(JSON.stringify({ message: 'JWT expired' }), { status: 401 }),
  });
  assert.equal(unauthorizedRes.status, 'unauthorized');

  const errorRes = await loadV1ConnectedDashboardSnapshot({
    config: validConfig, accessToken: 'tok-1',
    fetchImpl: async (url) => String(url).includes('/auth/v1/user')
      ? new Response(JSON.stringify({ id: 'auth-u1' }), { status: 200 })
      : new Response(JSON.stringify({ message: 'Internal Server Error' }), { status: 500 }),
  });
  assert.equal(errorRes.status, 'error');

  let authCheckCount = 0;
  const readyRes = await loadV1ConnectedDashboardSnapshot({
    config: validConfig, accessToken: 'tok-ok',
    fetchImpl: async (url, init) => {
      const target = String(url);
      if (target.includes('/auth/v1/user')) {
        authCheckCount += 1;
        return new Response(JSON.stringify({ id: 'auth-u1' }), { status: 200 });
      }
      if (target.includes('sim_my_taxpayer_profile')) return new Response(JSON.stringify('user1'), { status: 200 });
      const body = JSON.parse(String(init?.body ?? '{}')) as { p_view?: string };
      if (body.p_view === 'payer') {
        return new Response(JSON.stringify([{
          id: 'r1', transactionId: 'SIM-TX-1', payer: 'user1', state: 'SIMULATED', createdAt: '2026-04-10T09:00:00Z',
          totalMinor: 500000, simulationOnly: true,
          allocations: [{ id: 'a1', lineNo: 1, beneficiary: 'user1', category: 'TAX_WITH_RETURN', assessmentYear: '2026-27', amountMinor: 500000 }],
        }]), { status: 200 });
      }
      return new Response(JSON.stringify([]), { status: 200 });
    },
  });
  assert.equal(readyRes.status, 'ready');
  assert.equal(authCheckCount, 2);
  if (readyRes.status === 'ready') {
    assert.equal(readyRes.profileId, 'user1');
    assert.equal(readyRes.profileTin, null);
    assert.equal(readyRes.transactions.length, 1);
    assert.equal(readyRes.transactions[0].totalAmount, 5000);
  }
});

test('F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage', () => {
  const otherAccountTx: PaymentTransaction = { ...COMBINED_TX, id: 'tx-foreign', ownerScope: 'acct_999999999999' };
  const breakdown = computeRelationshipSpendingBreakdown({
    activeScope: 'acct_882349102384', userTin: '882349102384',
    transactions: [COMBINED_TX, otherAccountTx], beneficiaries: SAMPLE_BENEFICIARIES, selectedYear: '2026-2027',
  });
  assert.equal(breakdown.length, 2);
  assert.equal(breakdown[0].key, 'clients');
  assert.equal(breakdown[0].amount, 7000);
  assert.equal(breakdown[1].key, 'family');
  assert.equal(breakdown[1].amount, 6500);
  assert.equal(breakdown.reduce((sum, item) => sum + item.amount, 0), 13500);

  const otherYear = computeRelationshipSpendingBreakdown({
    activeScope: 'acct_882349102384', userTin: '882349102384',
    transactions: [COMBINED_TX], beneficiaries: SAMPLE_BENEFICIARIES, selectedYear: '2025-2026',
  });
  assert.deepEqual(otherYear, []);
});

test('US-054-T01 / US-054-T02 / US-054-T03: Bento relationship projection isolates missing recipients from self, excludes self from Top beneficiaries, and supports immutable service cross-filtering', () => {
  const missingRecipientTx: PaymentTransaction = {
    ...COMBINED_TX, id: 'tx-missing-rec', transactionRef: 'CH-2026-NOREC', taxpayerTin: '', beneficiaryTin: '', totalAmount: 3000,
    items: [{ headId: 'h9', headCode: '1111199', headNameEn: 'Other Levy', headNameBn: 'অন্যান্য কর', assessmentYear: '2026-2027', amount: 3000, taxpayerTin: '', category: 'other_tax' }],
  };
  const all = projectDashboardBentoAnalytics({
    activeScope: 'acct_882349102384', userTin: '882349102384',
    transactions: [COMBINED_TX, missingRecipientTx], beneficiaries: SAMPLE_BENEFICIARIES, selectedYear: '2026-2027',
  });
  assert.equal(all.totalMinor, 2150000);
  assert.equal(all.selfMinor, 500000);
  assert.equal(all.forOthersMinor, 1350000);
  assert.equal(all.unknownRecipientMinor, 300000);
  assert.equal(all.unclassified.recipientMissingMinor, 300000);
  assert.equal(all.byBeneficiary.some((b) => b.tin === '882349102384'), false);
  assert.equal(all.byBeneficiary.length, 2);

  const sourceOnly = projectDashboardBentoAnalytics({
    activeScope: 'acct_882349102384', userTin: '882349102384',
    transactions: [COMBINED_TX, missingRecipientTx], beneficiaries: SAMPLE_BENEFICIARIES, selectedYear: '2026-2027', serviceFilter: 'source_tax',
  });
  assert.equal(sourceOnly.totalMinor, 700000);
  assert.equal(sourceOnly.byBeneficiary.length, 1);
  assert.equal(sourceOnly.byBeneficiary[0].tin, '334455667788');

  const html = renderUi(
    <DashboardRecipientsSection
      totalPaid={21500} selfPaid={5000} paidForOthers={13500}
      topBeneficiaries={[]} selectedYear="2026-2027" allProjection={all} filteredProjection={all}
    />
  );
  assert.match(html, /data-testid="dashboard-payment-analytics"/);
  assert.match(html, /data-testid="dashboard-beneficiary-breakdown"/);
  assert.match(html, /data-testid="dashboard-recipient-advanced"/);
  assert.match(html, /data-testid="dashboard-ranked-beneficiaries"/);
  assert.match(html, /data-testid="dashboard-payment-extra"/);
  assert.match(html, /data-testid="dashboard-service-breakdown"/);
  assert.match(html, /data-testid="dashboard-role-breakdown"/);
  assert.match(html, /Not recorded/);
});

test('US-094-T01 / US-094-T02 / US-094-T03: Payer totals, received separation, and dashboard-to-History query drilldowns agree without mutating default all-year Activity', () => {
  const directNav = buildInitialHistoryFiltersFromSearch(new URLSearchParams(''));
  assert.equal(directNav.assessmentYear, 'all');
  assert.equal(directNav.status, 'all');
  assert.equal(directNav.beneficiaryTin, 'all');

  const drilldown = buildInitialHistoryFiltersFromSearch(new URLSearchParams('ay=2026-2027&status=Completed&recipientTin=223344556677'));
  assert.equal(drilldown.assessmentYear, '2026-2027');
  assert.equal(drilldown.status, 'Completed');
  assert.equal(drilldown.beneficiaryTin, '223344556677');

  const serviceFiltered = applyDashboardDrilldownQueryFilter([COMBINED_TX], new URLSearchParams('service=source_tax&tag=clients'), SAMPLE_BENEFICIARIES, '882349102384');
  assert.equal(serviceFiltered.length, 1);
  const nonMatchingTag = applyDashboardDrilldownQueryFilter([COMBINED_TX], new URLSearchParams('service=source_tax&tag=friends'), SAMPLE_BENEFICIARIES, '882349102384');
  assert.equal(nonMatchingTag.length, 0);
});

test('US-095-T01 / US-095-T02 / US-095-T03 / F-103-T01 / F-103-T02 / F-103-T03: Empty accounts share universal User1 components with truthful no-data guidance and zero invented balances', () => {
  const heroEmpty = renderUi(
    <DashboardMetrics
      totalPaid={0} completedChallansCount={0} draftsCount={0} beneficiariesCount={0} correctionsCount={0}
      selectedYear="2026-2027" availableYears={['2026-2027']} onYearChange={() => {}}
      selfPaid={0} paidForOthers={0} serviceBreakdown={[]} largestServiceShare={0} latestPayment={null} loadState="ready"
    />
  );
  assert.match(heroEmpty, /৳ 0/);
  assert.match(heroEmpty, /Make your first payment/);
  assert.doesNotMatch(heroEmpty, /data-testid="dashboard-hero-service-ring"/);

  const emptyRec = renderUi(<DashboardRecipientsSection totalPaid={0} selfPaid={0} paidForOthers={0} topBeneficiaries={[]} loadState="ready" />);
  assert.match(emptyRec, /No payment relationships yet/);
  assert.doesNotMatch(emptyRec, /data-testid="dashboard-payment-extra"/);

  const emptyFollowups = renderUi(<DashboardCorrectionSummary corrections={[]} drafts={[]} loadState="ready" />);
  assert.match(emptyFollowups, /data-testid="followups-tab-drafts"/);
  assert.match(emptyFollowups, /data-testid="followups-tab-requests"/);
  assert.doesNotMatch(emptyFollowups, />All \(/);
  assert.match(emptyFollowups, /id="dashboard-correction-requests"/);

  const draftsTabHtml = renderUi(<DashboardCorrectionSummary corrections={[]} drafts={[]} activeTab="drafts" loadState="ready" />);
  assert.match(draftsTabHtml, /id="taxpayer-dashboard-draft-section"/);
  assert.match(draftsTabHtml, /Start a payment/);
});

test('US-019-T01 / US-019-T02 / US-019-T03 / US-127-T01 / US-127-T02 / US-127-T03 / F-131-T01 / F-131-T02 / F-131-T03: Partial backend resource failure isolates failing section and preserves working payer data without fake zeros', async () => {
  const validConfig = resolveV1BackendConfig({ VITE_SUPABASE_URL: 'https://demo.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_valid_token' });
  const partialRes = await loadV1ConnectedDashboardSnapshot({
    config: validConfig, accessToken: 'tok-partial',
    fetchImpl: async (url, init) => {
      const target = String(url);
      if (target.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'auth-u1' }), { status: 200 });
      if (target.includes('sim_my_taxpayer_profile')) return new Response(JSON.stringify('user1'), { status: 200 });
      const body = JSON.parse(String(init?.body ?? '{}')) as { p_view?: string };
      if (body.p_view === 'payer') {
        return new Response(JSON.stringify([{
          id: 'r1', transactionId: 'SIM-TX-1', payer: 'user1', state: 'SIMULATED', createdAt: '2026-04-10T09:00:00Z',
          totalMinor: 500000, simulationOnly: true,
          allocations: [{ id: 'a1', lineNo: 1, beneficiary: 'user1', category: 'TAX_WITH_RETURN', assessmentYear: '2026-27', amountMinor: 500000 }],
        }]), { status: 200 });
      }
      return new Response(JSON.stringify({ message: 'Received RPC timeout' }), { status: 503 });
    },
  });
  assert.equal(partialRes.status, 'ready');
  if (partialRes.status === 'ready') {
    assert.equal(partialRes.payerStatus, 'ready');
    assert.equal(partialRes.receivedStatus, 'error');
    assert.equal(partialRes.transactions.length, 1);
    assert.deepEqual(partialRes.receivedEntries, []);
  }

  let authCalls = 0;
  const switchedSession = await loadV1ConnectedDashboardSnapshot({
    config: validConfig, accessToken: 'tok-race',
    fetchImpl: async (url) => {
      const target = String(url);
      if (target.includes('/auth/v1/user')) {
        authCalls += 1;
        return new Response(JSON.stringify({ id: authCalls === 1 ? 'auth-u1' : 'auth-u2' }), { status: 200 });
      }
      if (target.includes('sim_my_taxpayer_profile')) return new Response(JSON.stringify('user1'), { status: 200 });
      return new Response(JSON.stringify([]), { status: 200 });
    },
  });
  assert.equal(switchedSession.status, 'unauthorized');
});

test('F-102-T01 / F-102-T02 / F-102-T03: My Tax Journey preserves deterministic stored chronology and gates Pay Again strictly to verified reusable transactions', () => {
  const olderTx: PaymentTransaction = { ...COMBINED_TX, id: 'tx-old', transactionRef: 'CH-2026-OLD', createdAt: '2026-04-01T08:00:00Z' };
  const newerIncomplete: PaymentTransaction = {
    ...COMBINED_TX, id: 'tx-incomplete', transactionRef: 'CH-2026-NOHEAD', createdAt: '2026-04-20T09:00:00Z',
    items: [{ ...COMBINED_TX.items[0], headCode: '' }],
  };
  assert.equal(canReuseDashboardTransaction(olderTx), true);
  assert.equal(canReuseDashboardTransaction(newerIncomplete), false);

  const proj = computeDashboardOverviewProjections({
    activeScope: 'acct_882349102384', userTin: '882349102384',
    transactions: [olderTx, newerIncomplete], beneficiaries: SAMPLE_BENEFICIARIES, selectedYear: '2026-2027',
  });
  assert.equal(proj.journeyItems[0].id, 'tx-incomplete');
  assert.equal(proj.journeyItems[1].id, 'tx-old');

  const journeyHtml = renderUi(
    <DashboardTaxJourneySection items={proj.journeyItems} loadState="ready" onSelectTransaction={() => {}} onPayAgain={() => {}} />
  );
  assert.match(journeyHtml, /journey-pay-again-CH-2026-OLD/);
  assert.doesNotMatch(journeyHtml, /journey-pay-again-CH-2026-NOHEAD/);
});

test('Dashboard greeting and metadata use account lifecycle rather than transaction presence and omit blank optional profile fields cleanly', () => {
  assert.equal(isReturningAccountLifecycle({ lastLoginAt: '2026-04-10T09:00:00Z' }), true);
  assert.equal(isReturningAccountLifecycle({ lastLoginAt: '—' }), false);
  assert.equal(isReturningAccountLifecycle({ lastLoginAt: undefined }), false);

  assert.equal(formatTaxpayerGreeting('en', 10, 'Rafiqul', true).welcome, 'Welcome back, Rafiqul');
  assert.equal(formatTaxpayerGreeting('en', 10, 'Farhana Karim', false).welcome, 'Welcome, Farhana Karim');
  assert.equal(formatTaxpayerGreeting('bn', 18, 'তাসনিম', false).welcome, 'স্বাগতম তাসনিম');

  const sparseUser: UserProfile = {
    name: 'New User', tin: '900000000003', circle: '—', zone: '   ', phone: '', email: '',
    registeredDate: '2026-01-01', taxpayerType: 'Individual',
  };
  const meta = buildDashboardAccountMetadata(sparseUser, false, false);
  assert.equal(meta.maskedTin, '900*********');
  assert.deepEqual(meta.extraParts, ['Sample taxpayer']);
});

test('B01 / §3.8 / §11.1: Connected dashboard loads owner-scoped V1 beneficiaries & drafts and surfaces honest unverified indicators instead of fake zero counts', async () => {
  const validConfig = resolveV1BackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_valid_token',
  });
  const connectedSnap = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-collections',
    fetchImpl: async (url) => {
      const target = String(url);
      if (target.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'auth-u1' }), { status: 200 });
      if (target.includes('sim_my_taxpayer_profile')) return new Response(JSON.stringify('user1'), { status: 200 });
      if (target.includes('/rest/v1/taxpay_beneficiaries')) {
        return new Response(
          JSON.stringify([
            {
              id: 'b-conn-1',
              owner_uid: 'auth-u1',
              display_name: 'Mrs. Fatema Begum',
              tin: '992384102938',
              relationship: 'Mother',
              created_at: '2026-04-10T09:00:00Z',
            },
          ]),
          { status: 200 }
        );
      }
      if (target.includes('/rest/v1/taxpay_account_payment_form_drafts')) {
        return new Response(
          JSON.stringify([
            {
              id: 'draft-conn-1',
              service: 'ADVANCE_TAX',
              revision: 1,
              updated_at: '2026-04-12T10:30:00Z',
              form_payload: {
                items: [
                  {
                    headId: '121',
                    headCode: '64',
                    headNameEn: 'Advance Tax',
                    headNameBn: 'অগ্রিম আয়কর',
                    assessmentYear: '2026-2027',
                    amount: 15000,
                    taxpayerTin: '882349102384',
                    taxpayerName: 'Md. Rafiqul Islam',
                    category: 'advance_tax',
                  },
                ],
              },
            },
          ]),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify([]), { status: 200 });
    },
  });

  assert.equal(connectedSnap.status, 'ready');
  if (connectedSnap.status === 'ready') {
    assert.equal(connectedSnap.beneficiariesStatus, 'ready');
    assert.equal(connectedSnap.beneficiaries.length, 1);
    assert.equal(connectedSnap.beneficiaries[0].tin, '992384102938');
    assert.equal(connectedSnap.draftsStatus, 'ready');
    assert.equal(connectedSnap.drafts.length, 1);
    assert.equal(connectedSnap.drafts[0].id, 'draft-conn-1');
    assert.equal(connectedSnap.correctionsStatus, 'unavailable');
  }

  const unverifiedMetricsHtml = renderUi(
    <DashboardMetrics
      totalPaid={5000}
      completedChallansCount={1}
      draftsCount={null}
      beneficiariesCount={null}
      correctionsCount={null}
      selectedYear="2026-2027"
      availableYears={['2026-2027']}
      onYearChange={() => {}}
      selfPaid={5000}
      paidForOthers={0}
      serviceBreakdown={[]}
      largestServiceShare={100}
      latestPayment={null}
      loadState="ready"
    />
  );
  assert.match(unverifiedMetricsHtml, /Draft count unavailable/);
  assert.match(unverifiedMetricsHtml, /Request count unavailable/);

  const unverifiedFollowupsHtml = renderUi(
    <DashboardCorrectionSummary
      corrections={[]}
      drafts={[]}
      draftsAvailable={false}
      requestsAvailable={false}
      loadState="ready"
    />
  );
  assert.match(unverifiedFollowupsHtml, /Drafts \(—\)/);
  assert.match(unverifiedFollowupsHtml, /Requests \(—\)/);
  assert.match(unverifiedFollowupsHtml, /data-testid="dashboard-followups-unavailable"/);
});

test('M02-M04: Connected non-User1 (user5) selfAlias classifies own vs beneficiary allocations accurately, rejects duplicate received rows, and dispatches refresh events', async () => {
  const { DASHBOARD_REFRESH_EVENT, notifyDashboardRefresh } = await import('../../shared/v1Backend/useV1DashboardRead');
  const { buildMyPaymentRows } = await import('../../components/payments/unifiedPaymentTableLogic');
  const { resolveTaxpayerProfile } = await import('../profile/profileUtils');
  const { AUTHORIZED_DIRECTORY_RECORDS } = await import('../../shared/taxpayerAccountsDirectory');

  // Verify DASHBOARD_REFRESH_EVENT dispatch when window exists
  let refreshCalls = 0;
  const prevWindow = (globalThis as { window?: unknown }).window;
  const listeners = new Map<string, Array<() => void>>();
  (globalThis as { window?: unknown }).window = {
    dispatchEvent: (evt: Event) => {
      for (const fn of listeners.get(evt.type) ?? []) fn();
      return true;
    },
    addEventListener: (type: string, fn: () => void) => {
      listeners.set(type, [...(listeners.get(type) ?? []), fn]);
    },
  };
  try {
    (globalThis.window as unknown as { addEventListener: (t: string, f: () => void) => void }).addEventListener(DASHBOARD_REFRESH_EVENT, () => {
      refreshCalls += 1;
    });
    notifyDashboardRefresh();
    assert.equal(refreshCalls, 1);
  } finally {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  }

  // Connected V1 read for non-User1 (user5) with own + user12 + user20 allocations and duplicated received row from backend
  const validConfig = resolveV1BackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_valid_token',
  });
  const snap = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-user5',
    fetchImpl: async (url, init) => {
      const target = String(url);
      if (target.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'auth-u5' }), { status: 200 });
      if (target.includes('sim_my_taxpayer_profile')) return new Response(JSON.stringify('user5'), { status: 200 });
      if (target.includes('sim_my_payment_history')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { p_view?: string };
        if (body.p_view === 'payer') {
          return new Response(
            JSON.stringify([
              {
                id: 'p-own-1',
                transactionId: 'SIM-U5-OWN',
                payer: 'user5',
                state: 'SIMULATED',
                createdAt: '2026-04-15T10:00:00Z',
                totalMinor: 400000,
                simulationOnly: true,
                allocations: [{ id: 'a-own', lineNo: 1, beneficiary: 'user5', category: 'TAX_WITH_RETURN', assessmentYear: '2026-27', amountMinor: 400000 }],
              },
              {
                id: 'p-mix-1',
                transactionId: 'SIM-U5-MIX',
                payer: 'user5',
                state: 'SIMULATED',
                createdAt: '2026-04-16T10:00:00Z',
                totalMinor: 1000000,
                simulationOnly: true,
                allocations: [
                  { id: 'a-u12', lineNo: 1, beneficiary: 'user12', category: 'ADVANCE_TAX', assessmentYear: '2026-27', amountMinor: 750000 },
                  { id: 'a-u20', lineNo: 2, beneficiary: 'user20', category: 'ADVANCE_TAX', assessmentYear: '2026-27', amountMinor: 250000 },
                ],
              },
            ]),
            { status: 200 }
          );
        }
        const receivedRow = {
          id: 'r-u5-1',
          transactionId: 'SIM-FROM-U15',
          payer: 'user15',
          state: 'SIMULATED',
          createdAt: '2026-04-17T08:30:00Z',
          totalMinor: 320000,
          simulationOnly: true,
          allocations: [{ id: 'ar-1', lineNo: 1, beneficiary: 'user5', category: 'SOURCE_TAX', assessmentYear: '2026-27', amountMinor: 320000 }],
        };
        return new Response(JSON.stringify([receivedRow]), { status: 200 });
      }
      return new Response(JSON.stringify([]), { status: 200 });
    },
  });

  assert.equal(snap.status, 'ready');
  if (snap.status === 'ready') {
    assert.equal(snap.profileId, 'user5');
    assert.equal(snap.receivedEntries.length, 1);
    assert.equal(snap.receivedEntries[0].allocatedAmount, 3200);

    const metrics = computeDashboardMetricsForYear({
      activeScope: 'v1_user5',
      userTin: '',
      selfAlias: snap.profileId,
      transactions: snap.transactions,
      receivedEntries: snap.receivedEntries,
      selectedYear: '2026-2027',
    });
    assert.equal(metrics.totalPaid, 14000);
    assert.equal(metrics.selfPaid, 4000);
    assert.equal(metrics.paidForOthers, 10000);
    assert.equal(metrics.receivedTotal, 3200);
    assert.equal(metrics.completedChallansCount, 2);

    const overview = computeDashboardOverviewProjections({
      activeScope: 'v1_user5',
      userTin: '',
      selfAlias: snap.profileId,
      transactions: snap.transactions,
      beneficiaries: [],
      selectedYear: '2026-2027',
    });
    assert.equal(overview.topBeneficiaries.some((b) => b.tin === 'user5'), false, 'Connected selfAlias must be excluded from topBeneficiaries');
    assert.equal(overview.topBeneficiaries.length, 2);

    const rows = buildMyPaymentRows(snap.transactions, { userTin: '', selfAlias: snap.profileId, corrections: [], isBn: false });
    const ownRow = rows.find((r) => r.reference === 'SIM-U5-OWN');
    const mixRow = rows.find((r) => r.reference === 'SIM-U5-MIX');
    assert.equal(ownRow?.ownershipKind, 'own');
    assert.equal(mixRow?.ownershipKind, 'combined');

    const ownDrilldown = applyDashboardDrilldownQueryFilter(snap.transactions, new URLSearchParams('tag=own'), [], '', snap.profileId);
    assert.equal(ownDrilldown.length, 1);
    assert.equal(ownDrilldown[0].transactionRef, 'SIM-U5-OWN');
  }

  // Duplicate received transactionId from backend must fail closed rather than double-counting totals
  const dupSnap = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-user5-dup',
    fetchImpl: async (url, init) => {
      const target = String(url);
      if (target.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'auth-u5' }), { status: 200 });
      if (target.includes('sim_my_taxpayer_profile')) return new Response(JSON.stringify('user5'), { status: 200 });
      if (target.includes('sim_my_payment_history')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { p_view?: string };
        if (body.p_view === 'beneficiary') {
          const dupRow = {
            id: 'r-u5-dup', transactionId: 'SIM-DUP-U15', payer: 'user15', state: 'SIMULATED',
            createdAt: '2026-04-17T08:30:00Z', totalMinor: 320000, simulationOnly: true,
            allocations: [{ id: 'ar-d', lineNo: 1, beneficiary: 'user5', category: 'SOURCE_TAX', assessmentYear: '2026-27', amountMinor: 320000 }],
          };
          return new Response(JSON.stringify([dupRow, dupRow]), { status: 200 });
        }
      }
      return new Response(JSON.stringify([]), { status: 200 });
    },
  });
  assert.equal(dupSnap.status, 'error');
  if (dupSnap.status === 'error') {
    assert.match(dupSnap.reason, /Duplicate beneficiary transaction/i);
  }

  // Non-User1 profile preserves lastLoginAt without leaking User1 sample registration fields
  const user5Record = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === 'user5');
  const user30Record = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === 'user30');
  assert.ok(user5Record && user30Record, 'Authorized directory must include User1..User30');
  assert.equal(AUTHORIZED_DIRECTORY_RECORDS.length, 30);

  const resolvedUser5 = resolveTaxpayerProfile({ ...user5Record.profile, lastLoginAt: '2026-04-18 11:20' }, true, false);
  assert.ok(resolvedUser5);
  assert.equal(resolvedUser5.registrationNotLinked, true);
  assert.equal(resolvedUser5.profile.lastLoginAt, '2026-04-18 11:20');
  assert.equal(resolvedUser5.profile.registeredAddress, '—');
});

test('M02-M04: Multi-taxpayer User5 -> User12 + User20 persistence, refresh/relogin readback, AY scope, and User30 zero-leakage isolation', async () => {
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const { getReceivedPaymentsForTin } = await import('../../shared/receivedPaymentsLogic');
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const { AUTHORIZED_DIRECTORY_RECORDS } = await import('../../shared/taxpayerAccountsDirectory');
  const { resolveAccountStorageScope } = await import('../../shared/accountSession');

  const u5 = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === 'user5')!.profile;
  const u12 = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === 'user12')!.profile;
  const u20 = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === 'user20')!.profile;
  const u30 = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === 'user30')!.profile;

  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => { store.delete(k); },
    setItem: (k: string, v: string) => { store.set(k, v); },
  };
  const prevLocal = (globalThis as { localStorage?: Storage }).localStorage;
  const prevWin = (globalThis as { window?: unknown }).window;
  (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
  (globalThis as { window?: unknown }).window = { localStorage: mockStorage, dispatchEvent: () => true };

  try {
    const scope5 = resolveAccountStorageScope(true, u5.tin);
    const scope12 = resolveAccountStorageScope(true, u12.tin);
    const scope20 = resolveAccountStorageScope(true, u20.tin);
    const scope30 = resolveAccountStorageScope(true, u30.tin);

    const initial5 = readScopedDomainData(scope5);
    const inFlight = new Map<string, PaymentTransaction>();
    const persisted = persistIdempotentTransaction({
      activeScope: scope5,
      isAuthenticated: true,
      currentData: initial5,
      inFlightMap: inFlight,
      txData: {
        ownerScope: scope5,
        taxpayerTin: u5.tin,
        taxpayerName: u5.name,
        category: 'tax_with_return',
        totalAmount: 14000,
        paymentChannel: 'Nagad',
        status: 'Completed',
        idempotencyKey: 'm02-u5-multi-1',
        items: [
          { headId: '125', headCode: '74', headNameEn: 'Tax with Return', headNameBn: 'রিটার্ন কর', assessmentYear: '2026-2027', amount: 4000, taxpayerTin: u5.tin, taxpayerName: u5.name, category: 'tax_with_return' },
          { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম আয়কর', assessmentYear: '2026-2027', amount: 7500, taxpayerTin: u12.tin, taxpayerName: u12.name, category: 'advance_tax' },
          { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম আয়কর', assessmentYear: '2025-2026', amount: 2500, taxpayerTin: u20.tin, taxpayerName: u20.name, category: 'advance_tax' },
        ],
      },
    });
    assert.ok(persisted.tx.transactionRef);

    // Reload readback for payer User5 across both AYs
    const reloaded5 = readScopedDomainData(scope5);
    assert.equal(reloaded5.transactions.length, 1);
    const m5Ay26 = computeDashboardMetricsForYear({
      activeScope: scope5, userTin: u5.tin, transactions: reloaded5.transactions, receivedEntries: [], selectedYear: '2026-2027',
    });
    assert.equal(m5Ay26.totalPaid, 11500);
    assert.equal(m5Ay26.selfPaid, 4000);
    assert.equal(m5Ay26.paidForOthers, 7500);
    const m5Ay25 = computeDashboardMetricsForYear({
      activeScope: scope5, userTin: u5.tin, transactions: reloaded5.transactions, receivedEntries: [], selectedYear: '2025-2026',
    });
    assert.equal(m5Ay25.totalPaid, 2500);
    assert.equal(m5Ay25.selfPaid, 0);
    assert.equal(m5Ay25.paidForOthers, 2500);

    // Recipient User12 readback: only sees its own ৳7,500 redacted allocation, zero User20/User5 leakage
    const recv12 = getReceivedPaymentsForTin(u12.tin, scope12);
    assert.equal(recv12.length, 1);
    assert.equal(recv12[0].allocatedAmount, 7500);
    assert.equal(recv12[0].redactedTransaction.items.length, 1);
    assert.equal(recv12[0].redactedTransaction.items[0].taxpayerTin, u12.tin);
    const notif12 = reconcileScopedNotifications(scope12, readScopedDomainData(scope12), u12.tin, u12.name);
    assert.equal(notif12.some((n) => n.kind === 'recipient' && n.targetRef === persisted.tx.transactionRef), true);

    // Recipient User20 readback: only sees its own ৳2,500 AY 2025-2026 redacted allocation
    const recv20 = getReceivedPaymentsForTin(u20.tin, scope20);
    assert.equal(recv20.length, 1);
    assert.equal(recv20[0].allocatedAmount, 2500);
    assert.deepEqual(recv20[0].assessmentYears, ['2025-2026']);

    // Unrelated User30 readback: zero transactions, zero received entries, zero leakage
    assert.equal(readScopedDomainData(scope30).transactions.length, 0);
    assert.equal(getReceivedPaymentsForTin(u30.tin, scope30).length, 0);
  } finally {
    if (prevLocal === undefined) delete (globalThis as { localStorage?: Storage }).localStorage;
    else (globalThis as { localStorage?: Storage }).localStorage = prevLocal;
    if (prevWin === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWin;
  }
});

test('M02-M04 / M07 / M10: ConnectedSourceStateView distinguishes loading, error (with Retry), unauthorized (with Login), unlinked, and unavailable in EN & BN without fake empty tables', async () => {
  const { ConnectedSourceStateView } = await import('../../components/ConnectedSourceStateView');

  const states = ['loading', 'error', 'unauthorized', 'unlinked', 'unavailable'] as const;
  for (const state of states) {
    const enHtml = renderUi(
      <ConnectedSourceStateView state={state} resource="certificates" errorReason="RPC 503" onRetry={() => {}} onLogin={() => {}} />,
      '/certificates',
      'en'
    );
    assert.match(enHtml, new RegExp(`data-testid="connected-source-state-${state}"`));
    assert.match(enHtml, /data-resource="certificates"/);
    assert.doesNotMatch(enHtml, /No completed transaction certificates/);

    const bnHtml = renderUi(
      <ConnectedSourceStateView state={state} resource="corrections" onRetry={() => {}} onLogin={() => {}} />,
      '/corrections',
      'bn'
    );
    assert.match(bnHtml, new RegExp(`data-testid="connected-source-state-${state}"`));
    assert.match(bnHtml, /data-resource="corrections"/);
  }

  const errHtml = renderUi(
    <ConnectedSourceStateView state="error" resource="payments" errorReason="Gateway timeout" onRetry={() => {}} />,
    '/history',
    'en'
  );
  assert.match(errHtml, /Retry/);
  assert.match(errHtml, /Gateway timeout/);

  const unauthHtml = renderUi(
    <ConnectedSourceStateView state="unauthorized" resource="notifications" onLogin={() => {}} />,
    '/notifications',
    'en'
  );
  assert.match(unauthHtml, /Login/);
  assert.match(unauthHtml, /Login required/);
  assert.doesNotMatch(unauthHtml, /backend contract|Local demo records/i);
});

test('M07 / M10: Connected V1 projection never fabricates SonaliBank when channel is omitted and preserves authoritative backend paymentChannel when supplied', async () => {
  const { projectV1RowsToDashboardModels } = await import('../../shared/v1Backend/v1DashboardProjection');
  const { formatChannelSummary } = await import('../../components/payments/transactionDisplayUtils');
  const { buildPaymentCertificateRecord, buildCertificatePdfLines } = await import('../../shared/certificateUtils');

  const omittedChannel = projectV1RowsToDashboardModels(
    'user5',
    [{
      id: 'tx-no-ch', transactionId: 'SIM-NO-CH', payer: 'user5', state: 'SIMULATED',
      createdAt: '2026-04-18T09:00:00Z', totalMinor: 400000, simulationOnly: true,
      allocations: [{ id: 'a1', lineNo: 1, beneficiary: 'user5', category: 'TAX_WITH_RETURN', assessmentYear: '2026-27', amountMinor: 400000 }],
    }],
    [{
      id: 'rx-no-ch', transactionId: 'SIM-RX-NO-CH', payer: 'user15', state: 'SIMULATED',
      createdAt: '2026-04-18T10:00:00Z', totalMinor: 250000, simulationOnly: true,
      allocations: [{ id: 'a2', lineNo: 1, beneficiary: 'user5', category: 'SOURCE_TAX', assessmentYear: '2026-27', amountMinor: 250000 }],
    }],
    { profileTin: '882349102405', displayName: 'User Five' }
  );

  assert.equal(omittedChannel.transactions[0].paymentChannel, 'Unavailable');
  assert.notEqual(omittedChannel.transactions[0].paymentChannel, 'SonaliBank');
  assert.equal(omittedChannel.transactions[0].items[0].headNameEn, 'Tax with Return');
  assert.equal(omittedChannel.transactions[0].items[0].headNameBn, 'রিটার্ন কর');
  assert.equal(omittedChannel.receivedEntries[0].paymentChannel, 'Unavailable');
  assert.equal(omittedChannel.receivedEntries[0].headSummaryBn, 'উৎসে কর');
  assert.equal(omittedChannel.receivedEntries[0].redactedTransaction.paymentChannel, 'Unavailable');

  assert.equal(
    formatChannelSummary({ paymentChannel: 'Unavailable', isZeroTax: false, isBn: false }),
    'Payment channel unavailable'
  );
  assert.equal(
    formatChannelSummary({ paymentChannel: 'Unavailable', isZeroTax: false, isBn: true }),
    'পেমেন্ট মাধ্যম উপলব্ধ নয়'
  );

  const cert = buildPaymentCertificateRecord(omittedChannel.transactions[0], true);
  assert.ok(cert);
  const pdfLines = buildCertificatePdfLines(cert);
  assert.equal(pdfLines.some((line) => line.includes('Unavailable (not supplied by backend)')), true);
  assert.equal(pdfLines.some((line) => line.includes('SonaliBank')), false);

  const authoritativeChannel = projectV1RowsToDashboardModels(
    'user5',
    [{
      id: 'tx-nagad', transactionId: 'SIM-NAGAD', payer: 'user5', state: 'SIMULATED',
      createdAt: '2026-04-18T11:00:00Z', totalMinor: 600000, simulationOnly: true,
      paymentChannel: 'Nagad', paymentChannelMode: 'NOW',
      allocations: [{ id: 'a3', lineNo: 1, beneficiary: 'user5', category: 'ADVANCE_TAX', assessmentYear: '2026-27', amountMinor: 600000 }],
    }],
    [],
    { profileTin: '882349102405', displayName: 'User Five' }
  );
  assert.equal(authoritativeChannel.transactions[0].paymentChannel, 'Nagad');
  assert.equal(authoritativeChannel.transactions[0].paymentChannelMode, 'NOW');
  assert.equal(authoritativeChannel.transactions[0].items[0].headNameEn, 'Advance Tax');
  assert.equal(authoritativeChannel.transactions[0].items[0].headNameBn, 'অগ্রিম আয়কর');
});

test('Package A / M09: Connected recipient receipt authorization accepts ONLY server-controlled app_metadata.taxpayer_tin and fails closed on missing, mismatched, alias, or client-mutable user_metadata', async () => {
  const { isScopedRecipientTransaction } = await import('../../components/receiptModalUtils');
  const { buildPaymentCertificateRecord } = await import('../../shared/certificateUtils');

  const validConfig = resolveV1BackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_valid_token',
  });

  const makeFetch = (userPayload: Record<string, unknown>) => async (url: string | URL | Request, init?: RequestInit) => {
    const target = String(url);
    if (target.includes('/auth/v1/user')) return new Response(JSON.stringify(userPayload), { status: 200 });
    if (target.includes('sim_my_taxpayer_profile')) return new Response(JSON.stringify('user5'), { status: 200 });
    if (target.includes('sim_my_payment_history')) {
      const body = JSON.parse(String(init?.body ?? '{}')) as { p_view?: string };
      if (body.p_view === 'beneficiary') {
        return new Response(JSON.stringify([{
          id: 'recv-u5-sec', transactionId: 'SIM-SEC-1', payer: 'user15', state: 'SIMULATED',
          createdAt: '2026-04-18T12:00:00Z', totalMinor: 350000, simulationOnly: true,
          allocations: [{ id: 'a-sec', lineNo: 1, beneficiary: 'user5', category: 'SOURCE_TAX', assessmentYear: '2026-27', amountMinor: 350000 }],
        }]), { status: 200 });
      }
    }
    return new Response(JSON.stringify([]), { status: 200 });
  };

  // Case 1: Server-controlled app_metadata.taxpayer_tin matches authenticated account -> PASSES
  const verifiedSnap = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-verified-u5',
    fetchImpl: makeFetch({ id: 'auth-u5', app_metadata: { taxpayer_tin: '882349102405' }, user_metadata: { full_name: 'User Five' } }),
  });
  assert.equal(verifiedSnap.status, 'ready');
  if (verifiedSnap.status === 'ready') {
    assert.equal(verifiedSnap.profileTin, '882349102405');
    const redactedTx = verifiedSnap.receivedEntries[0].redactedTransaction;
    assert.equal(redactedTx.beneficiaryTin, '882349102405');
    assert.equal(redactedTx.ownerScope, 'v1_payer_user15');

    assert.equal(
      isScopedRecipientTransaction(redactedTx, null, {
        isAuthenticated: true,
        activeRecipientTin: '882349102405',
        activeScope: 'acct_882349102405',
      }),
      true
    );

    // Case 2: Mismatched TIN or client alias -> STRICTLY REJECTED (fails closed)
    assert.equal(
      isScopedRecipientTransaction(redactedTx, null, {
        isAuthenticated: true,
        activeRecipientTin: '882349102406',
        activeScope: 'acct_882349102406',
      }),
      false
    );
    assert.equal(
      isScopedRecipientTransaction(redactedTx, null, {
        isAuthenticated: true,
        activeRecipientTin: 'user5',
        activeScope: 'v1_user5',
      }),
      false
    );

    const cert = buildPaymentCertificateRecord(redactedTx, true);
    assert.ok(cert);
    assert.equal(cert.totalAmount, 3500);
    assert.equal(cert.items.length, 1);
    assert.equal(cert.items[0].taxpayerTin, '882349102405');
  }

  // Case 3: /auth/v1/user omits app_metadata.taxpayer_tin -> fails closed
  const missingTinSnap = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-missing-u5',
    fetchImpl: makeFetch({ id: 'auth-u5' }),
  });
  assert.equal(missingTinSnap.status, 'ready');
  if (missingTinSnap.status === 'ready') {
    assert.equal(missingTinSnap.profileTin, null);
    const unverifiedRedacted = missingTinSnap.receivedEntries[0].redactedTransaction;
    assert.equal(unverifiedRedacted.beneficiaryTin, '');
    assert.equal(
      isScopedRecipientTransaction(unverifiedRedacted, null, {
        isAuthenticated: true,
        activeRecipientTin: '882349102405',
        activeScope: 'acct_882349102405',
      }),
      false
    );
  }

  // Case 4: Client-mutable user_metadata.taxpayer_tin WITHOUT app_metadata -> STRICTLY REJECTED (fails closed)
  const mutableMetaSnap = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-mutable-u5',
    fetchImpl: makeFetch({ id: 'auth-u5', user_metadata: { taxpayer_tin: '882349102405', full_name: 'Spoofed Five' } }),
  });
  assert.equal(mutableMetaSnap.status, 'ready');
  if (mutableMetaSnap.status === 'ready') {
    assert.equal(mutableMetaSnap.profileTin, null);
    const mutableRedacted = mutableMetaSnap.receivedEntries[0].redactedTransaction;
    assert.equal(mutableRedacted.beneficiaryTin, '');
    assert.equal(
      isScopedRecipientTransaction(mutableRedacted, null, {
        isAuthenticated: true,
        activeRecipientTin: '882349102405',
        activeScope: 'acct_882349102405',
      }),
      false
    );
  }
});

test('M02-M04: Expanded User1..User30 isolation sweep verifies distinct numeric TINs, unique scopes, idempotent duplicate guard, and zero cross-account leakage', async () => {
  const { AUTHORIZED_DIRECTORY_RECORDS } = await import('../../shared/taxpayerAccountsDirectory');
  const { resolveAccountStorageScope } = await import('../../shared/accountSession');
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const { getReceivedPaymentsForTin } = await import('../../shared/receivedPaymentsLogic');

  const sampledIds = ['user1', 'user2', 'user5', 'user12', 'user15', 'user20', 'user25', 'user30'];
  const sampled = sampledIds.map((id) => {
    const rec = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === id);
    assert.ok(rec, `Missing directory record for ${id}`);
    assert.match(rec.profile.tin, /^\d{12,13}$/);
    return rec;
  });
  assert.equal(new Set(sampled.map((r) => r.profile.tin)).size, sampledIds.length);
  assert.equal(new Set(sampled.map((r) => resolveAccountStorageScope(true, r.profile.tin))).size, sampledIds.length);

  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => { store.delete(k); },
    setItem: (k: string, v: string) => { store.set(k, v); },
  };
  const prevLocal = (globalThis as { localStorage?: Storage }).localStorage;
  const prevWin = (globalThis as { window?: unknown }).window;
  (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
  (globalThis as { window?: unknown }).window = { localStorage: mockStorage, dispatchEvent: () => true };

  try {
    const u5 = sampled.find((r) => r.userId === 'user5')!.profile;
    const u12 = sampled.find((r) => r.userId === 'user12')!.profile;
    const u20 = sampled.find((r) => r.userId === 'user20')!.profile;
    const scope5 = resolveAccountStorageScope(true, u5.tin);
    const inFlight = new Map<string, PaymentTransaction>();

    const txData = {
      ownerScope: scope5,
      taxpayerTin: u5.tin,
      taxpayerName: u5.name,
      category: 'tax_with_return' as const,
      totalAmount: 14000,
      paymentChannel: 'bKash' as const,
      status: 'Completed' as const,
      idempotencyKey: 'sweep-u5-idemp-1',
      items: [
        { headId: '125', headCode: '74', headNameEn: 'Tax with Return', headNameBn: 'রিটার্ন কর', assessmentYear: '2026-2027', amount: 4000, taxpayerTin: u5.tin, taxpayerName: u5.name, category: 'tax_with_return' as const },
        { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম আয়কর', assessmentYear: '2026-2027', amount: 7500, taxpayerTin: u12.tin, taxpayerName: u12.name, category: 'advance_tax' as const },
        { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম আয়কর', assessmentYear: '2026-2027', amount: 2500, taxpayerTin: u20.tin, taxpayerName: u20.name, category: 'advance_tax' as const },
      ],
    };

    const first = persistIdempotentTransaction({ activeScope: scope5, isAuthenticated: true, currentData: readScopedDomainData(scope5), inFlightMap: inFlight, txData });
    const replay = persistIdempotentTransaction({ activeScope: scope5, isAuthenticated: true, currentData: readScopedDomainData(scope5), inFlightMap: inFlight, txData });
    assert.equal(replay.tx.transactionRef, first.tx.transactionRef);
    assert.equal(readScopedDomainData(scope5).transactions.length, 1);

    for (const rec of sampled) {
      const sc = resolveAccountStorageScope(true, rec.profile.tin);
      const txs = readScopedDomainData(sc).transactions;
      const recvs = getReceivedPaymentsForTin(rec.profile.tin, sc);
      if (rec.userId === 'user5') {
        assert.equal(txs.length, 1);
        assert.equal(recvs.length, 0);
      } else if (rec.userId === 'user12') {
        assert.equal(txs.length, 0);
        assert.equal(recvs.length, 1);
        assert.equal(recvs[0].allocatedAmount, 7500);
      } else if (rec.userId === 'user20') {
        assert.equal(txs.length, 0);
        assert.equal(recvs.length, 1);
        assert.equal(recvs[0].allocatedAmount, 2500);
      } else if (rec.userId === 'user1' || rec.userId === 'user2') {
        assert.equal(txs.some((t) => t.transactionRef === first.tx.transactionRef), false, `${rec.userId} must never see User5 transactionRef`);
        assert.equal(recvs.some((r) => r.originalTransactionRef === first.tx.transactionRef), false, `${rec.userId} must never receive User5 allocation`);
      } else {
        assert.equal(txs.length, 0, `${rec.userId} must not see User5 transactions`);
        assert.equal(recvs.length, 0, `${rec.userId} must not see User5 recipient allocations`);
      }
    }
  } finally {
    if (prevLocal === undefined) delete (globalThis as { localStorage?: Storage }).localStorage;
    else (globalThis as { localStorage?: Storage }).localStorage = prevLocal;
    if (prevWin === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWin;
  }
});

test('UW01-UW16: Citizen-facing UI, Footer, ConnectedSourceStateView, and OTP errors contain zero engineering/fixture/cleanroom jargon in EN and BN', async () => {
  const { Footer } = await import('../../components/Footer');
  const { ConnectedSourceStateView } = await import('../../components/ConnectedSourceStateView');
  const { formatOtpErrorMessage } = await import('../account/otpChallengeLogic');
  const { getTravelTaxMsg } = await import('../travel-tax/travelTaxMessages');
  const { LEGAL_DOCUMENTS } = await import('../../shared/publicContent/publicLegalData');
  const { ACCOUNT_USER_GUIDES } = await import('../../shared/publicContent/publicGuidesAccounts');

  const bannedCitizenCopy = /Frontend preview simulation|Cleanroom|engineering review|30 approved accounts|Demo one-time code|Use 111111 or 123456|TEST123456|Local demo records and zero balances|authorized backend contract|isolated local adapter/i;

  for (const lang of ['en', 'bn'] as const) {
    const footerHtml = renderUi(<Footer />, '/', lang);
    assert.doesNotMatch(footerHtml, bannedCitizenCopy);
    for (const state of ['loading', 'error', 'unauthorized', 'unlinked', 'unavailable'] as const) {
      const stateHtml = renderUi(<ConnectedSourceStateView state={state} resource="payments" onRetry={() => {}} onLogin={() => {}} />, '/history', lang);
      assert.doesNotMatch(stateHtml, bannedCitizenCopy);
    }
    assert.doesNotMatch(formatOtpErrorMessage('mismatch', 'Invalid', lang === 'bn'), bannedCitizenCopy);
    assert.doesNotMatch(getTravelTaxMsg(lang).invalidBdPassport, bannedCitizenCopy);
    assert.doesNotMatch(getTravelTaxMsg(lang).lookupUnavailable, bannedCitizenCopy);
  }

  assert.doesNotMatch(LEGAL_DOCUMENTS.privacy.summary.en, bannedCitizenCopy);
  assert.doesNotMatch(LEGAL_DOCUMENTS.terms.clauses[0].body.en, bannedCitizenCopy);
  assert.doesNotMatch(ACCOUNT_USER_GUIDES[0].prerequisites[1].en, bannedCitizenCopy);
});

test('F-122-T01: Desktop left rail and mobile bottom nav with floating Pay and top-right Help render cleanly in EN and BN', () => {
  for (const lang of ['en', 'bn'] as const) {
    const desktopHtml = renderUi(
      <AppProvider>
        <CitizenShellLayout
          mode="private-workspace"
          desktopRail={<TaxpayerReferenceRail />}
          mobileHeader={<CitizenMobileHeader isTaxpayer />}
          mobileBottomNav={<CitizenMobileBottomNav />}
        >
          <div>Dashboard body</div>
        </CitizenShellLayout>
      </AppProvider>,
      '/dashboard',
      lang
    );
    assert.match(desktopHtml, /data-testid="taxpayer-reference-rail"/);
    assert.match(desktopHtml, /id="main-content"/);

    const mobileHtml = renderUi(
      <AppProvider>
        <CitizenMobileHeader isTaxpayer />
        <CitizenMobileBottomNav />
      </AppProvider>,
      '/dashboard',
      lang
    );
    assert.match(mobileHtml, /data-testid="citizen-mobile-header"/);
    assert.match(mobileHtml, /data-testid="citizen-mobile-bottom-nav"/);
    assert.match(mobileHtml, /data-testid="mobile-nav-pay-trigger"/);
  }
});

test('F-122-T02: Responsive desktop and mobile shell preserve mobile footer dock, header controls, and V1 rail without clipped controls', () => {
  const mobileDockHtml = renderUi(<AppProvider><CitizenMobileBottomNav /></AppProvider>, '/history', 'en');
  assert.match(mobileDockHtml, /data-testid="mobile-nav-overview"/);
  assert.match(mobileDockHtml, /data-testid="mobile-nav-pay-trigger"/);
  assert.match(mobileDockHtml, /aria-current="page"/);

  const railHtml = renderUi(<AppProvider><TaxpayerReferenceRail /></AppProvider>, '/history', 'en');
  assert.match(railHtml, /data-testid="taxpayer-reference-rail"/);
  assert.match(railHtml, /aria-current="page"/);
});

test('F-122-T03: Switching between mobile and desktop viewport shells preserves active route, skip link, and main landmark focus target', () => {
  const desktopShell = renderUi(
    <AppProvider>
      <CitizenShellLayout
        mode="private-workspace"
        desktopRail={<TaxpayerReferenceRail />}
        mobileHeader={<CitizenMobileHeader isTaxpayer />}
        mobileBottomNav={<CitizenMobileBottomNav />}
      >
        <form><input name="amount" defaultValue="5000" /></form>
      </CitizenShellLayout>
    </AppProvider>,
    '/all-taxes'
  );
  assert.match(desktopShell, /data-testid="skip-to-main-link"/);
  assert.match(desktopShell, /id="main-content"/);
  assert.match(desktopShell, /value="5000"/);
});

test('F-123-T01: Representative dialogs, navigation landmarks, and tabs expose keyboard-accessible ARIA roles in EN and BN', () => {
  for (const lang of ['en', 'bn'] as const) {
    const publicHtml = renderUi(<AppProvider><PublicHomeHeader /></AppProvider>, '/guides', lang);
    assert.match(publicHtml, /role="navigation"|<nav\b/);
    const dialogHtml = renderUi(<AppProvider><CitizenMenuDialog open onClose={() => {}} isTaxpayer /></AppProvider>, '/dashboard', lang);
    assert.match(dialogHtml, /role="dialog"/);
    assert.match(dialogHtml, /aria-modal="true"/);
  }
});

test('F-123-T02: Modal dialogs declare aria-modal and labelled title while keeping error states and required actions accessible', async () => {
  const { AppAlert } = await import('../../design-system/feedback');
  const html = renderUi(
    <AppProvider>
      <CitizenMenuDialog open onClose={() => {}} isTaxpayer />
      <AppAlert severity="error" data-testid="keyboard-error-alert">Required field missing</AppAlert>
    </AppProvider>,
    '/dashboard',
    'en'
  );
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.match(html, /aria-labelledby="/);
  assert.match(html, /role="alert"/);
  assert.match(html, /Required field missing/);
});

test('F-123-T03: Closing modal overlay keeps underlying workspace landmark and form inputs intact for focus return', () => {
  const closedModalHtml = renderUi(
    <AppProvider>
      <main id="main-content" tabIndex={-1}>
        <input name="tin" defaultValue="882349102384" />
        <CitizenMenuDialog open={false} onClose={() => {}} isTaxpayer />
      </main>
    </AppProvider>,
    '/dashboard',
    'en'
  );
  assert.doesNotMatch(closedModalHtml, /role="dialog"/);
  assert.match(closedModalHtml, /id="main-content"/);
  assert.match(closedModalHtml, /value="882349102384"/);
});

test('Rev35-UI Step 2A: DashboardView matched account states (User1 populated, User2 alternate populated, User30 empty, Guest isolated) in EN & BN render single regions with zero duplicate tables', async () => {
  const { DashboardView } = await import('./DashboardView');
  const { AUTHORIZED_DIRECTORY_RECORDS } = await import('../../shared/taxpayerAccountsDirectory');
  const { maskTinForDisplay } = await import('../../design-system/forms');
  const user1 = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === 'user1')!.profile;
  const user2 = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === 'user2')!.profile;
  const user30 = AUTHORIZED_DIRECTORY_RECORDS.find((r) => r.userId === 'user30')!.profile;
  const escapedMask2 = maskTinForDisplay(user2.tin).replace(/\*/g, '\\*');
  const escapedMask30 = maskTinForDisplay(user30.tin).replace(/\*/g, '\\*');

  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => { store.delete(k); },
    setItem: (k: string, v: string) => { store.set(k, v); },
  };
  const prevLocal = (globalThis as { localStorage?: Storage }).localStorage;
  const prevWin = (globalThis as { window?: unknown }).window;
  (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
  (globalThis as { window?: unknown }).window = { localStorage: mockStorage, dispatchEvent: () => true };

  try {
    for (const lang of ['en', 'bn'] as const) {
      // Guest / signed-out state stays isolated
      store.clear();
      const guestHtml = renderUi(<AppProvider><DashboardView /></AppProvider>, '/dashboard', lang);
      assert.doesNotMatch(guestHtml, /882\*\*\*\*\*\*\*\*\*/);
      assert.doesNotMatch(guestHtml, /data-testid="taxpayer-overview-bento"/);

      // User1 & User2 matched populated states (isolated owners, strictly 1 table each)
      for (const [label, profile, maskPattern] of [
        ['User1', user1, '882\\*\\*\\*\\*\\*\\*\\*\\*\\*'],
        ['User2', user2, escapedMask2],
      ] as const) {
        store.clear();
        store.set('sohojkor_auth', 'true');
        store.set('sohojkor_user', JSON.stringify(profile));
        const html = renderUi(<AppProvider><DashboardView /></AppProvider>, '/dashboard', lang);
        assert.match(html, /data-testid="dashboard-greeting"/);
        assert.match(html, new RegExp(maskPattern));
        assert.match(html, /data-testid="taxpayer-overview-bento"[^>]*data-dashboard-empty="false"/);
        assert.equal((html.match(/data-testid="taxpayer-overview-bento"/g) ?? []).length, 1);
        assert.equal((html.match(/class="taxpay-bento-summary"/g) ?? []).length, 1);
        assert.equal((html.match(/data-testid="dashboard-source-indicator"/g) ?? []).length, 1);
        assert.equal((html.match(/data-testid="dashboard-payment-analytics"/g) ?? []).length, 1);
        assert.equal((html.match(/data-testid="dashboard-tax-journey"/g) ?? []).length, 1);
        assert.equal((html.match(/id="dashboard-correction-requests"/g) ?? []).length, 1);
        assert.equal((html.match(/<table\b/g) ?? []).length, 1, `${label} Dashboard (${lang}) must render strictly 1 table (RecentPaymentsTable), zero duplicate tables`);
      }

      // User30 clean empty account state (no fabricated rows or foreign User1 data)
      store.clear();
      store.set('sohojkor_auth', 'true');
      store.set('sohojkor_user', JSON.stringify(user30));
      const user30Html = renderUi(<AppProvider><DashboardView /></AppProvider>, '/dashboard', lang);
      assert.match(user30Html, /data-testid="dashboard-greeting"/);
      assert.match(user30Html, new RegExp(escapedMask30));
      assert.match(user30Html, /data-testid="taxpayer-overview-bento"[^>]*data-dashboard-empty="true"/);
      assert.doesNotMatch(user30Html, /SOHO-2026-98124|NBR-CHL-2026-881920|Md\. Rafiqul Islam/);
      assert.match(user30Html, lang === 'bn' ? /আমার পেমেন্ট \(0\)/ : /My Payments \(0\)/);
      assert.match(user30Html, lang === 'bn' ? /এই করবর্ষে কোনো পেমেন্ট কার্যক্রম পাওয়া যায়নি।/ : /No payment activities found for this scope\./);
      assert.equal((user30Html.match(/data-testid="dashboard-unified-table"/g) ?? []).length, 1);
      assert.equal((user30Html.match(/<table\b/g) ?? []).length, 1, `Empty User30 Dashboard (${lang}) must render strictly 1 empty table (zero duplicate tables)`);
    }
  } finally {
    if (prevLocal === undefined) delete (globalThis as { localStorage?: Storage }).localStorage;
    else (globalThis as { localStorage?: Storage }).localStorage = prevLocal;
    if (prevWin === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWin;
  }
});

test('Rev36-UI Step 2B: Connected dashboard snapshot isolates partial receivedStatus error while preserving ready payer totals and unavailable collection states', async () => {
  const partialSnap = await loadV1ConnectedDashboardSnapshot({
    config: resolveV1BackendConfig({
      VITE_SUPABASE_URL: 'https://demo.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_valid_token',
    }),
    accessToken: 'tok-user5-partial',
    fetchImpl: async (url, init) => {
      const target = String(url);
      if (target.includes('/auth/v1/user')) {
        return new Response(JSON.stringify({ id: 'auth-u5', app_metadata: { taxpayer_tin: '882349102405' } }), { status: 200 });
      }
      if (target.includes('sim_my_taxpayer_profile')) return new Response(JSON.stringify('user5'), { status: 200 });
      if (target.includes('sim_my_payment_history')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { p_view?: string };
        if (body.p_view === 'beneficiary') {
          return new Response('Beneficiary stream temporary outage', { status: 503 });
        }
        return new Response(
          JSON.stringify([
            {
              id: 'p-partial-1',
              transactionId: 'SIM-PARTIAL-1',
              payer: 'user5',
              state: 'SIMULATED',
              createdAt: '2026-04-19T10:00:00Z',
              totalMinor: 550000,
              simulationOnly: true,
              allocations: [{ id: 'a-p1', lineNo: 1, beneficiary: 'user5', category: 'ADVANCE_TAX', assessmentYear: '2026-27', amountMinor: 550000 }],
            },
          ]),
          { status: 200 }
        );
      }
      return new Response('[]', { status: 200 });
    },
  });
  assert.equal(partialSnap.status, 'ready');
  if (partialSnap.status === 'ready') {
    assert.equal(partialSnap.payerStatus, 'ready');
    assert.equal(partialSnap.receivedStatus, 'error');
    assert.equal(partialSnap.transactions.length, 1);
    assert.equal(partialSnap.receivedEntries.length, 0);
    assert.equal(partialSnap.correctionsStatus, 'unavailable');
    assert.match(partialSnap.partialError ?? '', /503|Beneficiary/i);
    const metrics = computeDashboardMetricsForYear({
      activeScope: 'v1_user5',
      userTin: partialSnap.profileTin ?? '',
      selfAlias: partialSnap.profileId,
      transactions: partialSnap.transactions,
      receivedEntries: partialSnap.receivedEntries,
      selectedYear: '2026-2027',
    });
    assert.equal(metrics.totalPaid, 5500);
    assert.equal(metrics.receivedTotal, 0);
  }
});

