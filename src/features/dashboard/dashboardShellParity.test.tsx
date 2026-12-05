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
import { formatAccountShortName } from '../../components/shell/citizenNavConfig';
import { NavbarAccountMenu } from '../../components/NavbarAccountMenu';
import { DashboardMetrics } from './components/DashboardMetrics';
import { DashboardRecipientsSection } from './components/DashboardRecipientsSection';
import { DashboardTaxJourneySection } from './components/DashboardTaxJourneySection';
import { DashboardCorrectionSummary } from './components/DashboardCorrectionSummary';
import { DashboardAccountServiceRecords } from './components/DashboardAccountServiceRecords';
import { collectDashboardAssessmentYears, computeDashboardMetricsForYear } from './dashboardMetricsLogic';
import { computeDashboardOverviewProjections, formatTaxpayerGreeting } from './dashboardOverviewLogic';
import { buildDashboardAccountMetadata, computeRelationshipSpendingBreakdown } from './dashboardRelationshipLogic';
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

test('Shell parity: formatAccountShortName skips honorifics, mobile dock is fixed with clearance, and skip-link exists', () => {
  assert.equal(formatAccountShortName('Md. Rafiqul Islam'), 'Rafiqul');
  assert.equal(formatAccountShortName('Mrs. Salma Khatun'), 'Salma');
  assert.equal(formatAccountShortName('Dr. Kamrul Hasan'), 'Kamrul');
  assert.equal(formatAccountShortName('Tasnim Chowdhury'), 'Tasnim');
  assert.equal(formatAccountShortName(''), 'Account');

  const menuClosed = renderUi(
    <NavbarAccountMenu isAuthenticated userName="Md. Rafiqul Islam" userTin="882349102384" onSignOut={() => {}} />
  );
  assert.match(menuClosed, />Rafiqul</);
  assert.doesNotMatch(menuClosed, />Md\.</);

  const shellHtml = renderUi(
    <CitizenShellLayout mode="inner" navbar={<header>Nav</header>} footer={<footer>Foot</footer>} mobileBottomNav={<CitizenMobileBottomNav />}>
      <div>Body</div>
    </CitizenShellLayout>,
    '/dashboard'
  );
  assert.match(shellHtml, /data-testid="skip-to-main-link"/);
  assert.match(shellHtml, /id="main-content"/);
  assert.match(shellHtml, /pb-\[72px\]/);
  assert.match(shellHtml, /fixed bottom-0 inset-x-0/);
  assert.match(shellHtml, /aria-current="page"/);
});

test('F-098-T01: Taxpayer dashboard compares self-paid, paid-for-others and received totals against source allocations', () => {
  const metrics = computeDashboardMetricsForYear({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [COMBINED_TX],
    receivedEntries: [RECEIVED_ENTRY],
    selectedYear: '2026-2027',
  });
  assert.equal(metrics.totalPaid, 18500);
  assert.equal(metrics.selfPaid, 5000);
  assert.equal(metrics.paidForOthers, 13500);
  assert.equal(metrics.receivedTotal, 4200);
  assert.equal(metrics.completedChallansCount, 1);
});

test('F-098-T02: Combined parent transaction is never counted once per recipient or merged with received totals', () => {
  const metrics = computeDashboardMetricsForYear({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [COMBINED_TX],
    receivedEntries: [RECEIVED_ENTRY],
    selectedYear: '2026-2027',
  });
  assert.equal(metrics.selfPaid + metrics.paidForOthers, metrics.totalPaid);
  assert.notEqual(metrics.totalPaid, 18500 * 3);
  assert.notEqual(metrics.totalPaid, 18500 + 4200);
});

test('F-098-T03: Switching assessment year recalculates payer and received metrics cleanly without double counting', () => {
  const priorYearTx: PaymentTransaction = {
    ...COMBINED_TX,
    id: 'tx-prev-1',
    transactionRef: 'CH-2025-PREV1',
    totalAmount: 9000,
    items: [
      { headId: 'h-prev', headCode: '1111101', headNameEn: 'Tax with Return', headNameBn: 'রিটার্ন কর', assessmentYear: '2025-2026', amount: 9000, taxpayerTin: '882349102384', category: 'tax_with_return' },
    ],
  };
  const years = collectDashboardAssessmentYears([COMBINED_TX, priorYearTx], [RECEIVED_ENTRY], 'acct_882349102384');
  assert.deepEqual(years, ['2026-2027', '2025-2026']);

  const ay25 = computeDashboardMetricsForYear({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [COMBINED_TX, priorYearTx],
    receivedEntries: [RECEIVED_ENTRY],
    selectedYear: '2025-2026',
  });
  assert.equal(ay25.totalPaid, 9000);
  assert.equal(ay25.selfPaid, 9000);
  assert.equal(ay25.paidForOthers, 0);
  assert.equal(ay25.receivedTotal, 0);
});

test('US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad', () => {
  const html = renderUi(
    <DashboardMetrics
      totalPaid={18500}
      completedChallansCount={2}
      draftsCount={1}
      beneficiariesCount={3}
      correctionsCount={1}
      selectedYear="2026-2027"
      availableYears={['2026-2027']}
      onYearChange={() => {}}
      selfPaid={5000}
      paidForOthers={13500}
      serviceBreakdown={[{ key: 'income_tax', labelEn: 'Income Tax', labelBn: 'আয়কর', amount: 18500, count: 2, sharePercent: 100 }]}
      largestServiceShare={100}
      latestPayment={{ amount: 18500, createdAt: '2026-04-12T10:15:00Z' }}
      loadState="ready"
    />
  );
  assert.match(html, /Completed Payments/);
  assert.match(html, /Saved Drafts/);
  assert.match(html, /Correction Requests/);
  assert.doesNotMatch(html, /Unmatched/);
});

test('US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros', () => {
  const errorHtml = renderUi(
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
      serviceBreakdown={[]}
      largestServiceShare={0}
      latestPayment={null}
      loadState="error"
      onRetry={() => {}}
    />
  );
  assert.match(errorHtml, /data-testid="dashboard-metrics-retry"/);
  assert.doesNotMatch(errorHtml, /data-testid="dashboard-overview-splits"/);
  assert.doesNotMatch(errorHtml, /No activity/);
  assert.doesNotMatch(errorHtml, /No drafts/);
  assert.match(errorHtml, /—/);
});

test('US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records', () => {
  const recipientsErr = renderUi(
    <DashboardRecipientsSection totalPaid={0} selfPaid={0} paidForOthers={0} topBeneficiaries={[]} loadState="error" onRetry={() => {}} />
  );
  assert.match(recipientsErr, /Could not load recipient activity/);
  assert.doesNotMatch(recipientsErr, /No payment relationships yet/);

  const journeyErr = renderUi(
    <DashboardTaxJourneySection items={[]} loadState="error" onRetry={() => {}} onSelectTransaction={() => {}} />
  );
  assert.match(journeyErr, /Could not load tax journey records/);
  assert.doesNotMatch(journeyErr, /Your tax journey is empty/);

  const followUpErr = renderUi(
    <DashboardCorrectionSummary corrections={[]} loadState="error" onRetry={() => {}} />
  );
  assert.match(followUpErr, /Could not load follow-up items/);

  const svcUnlinked = renderUi(
    <DashboardAccountServiceRecords transactions={[]} receivedEntries={[]} activeScope="acct_1" loadState="unlinked" onOpenRecord={() => {}} />
  );
  assert.match(svcUnlinked, /dashboard-service-records-unlinked/);
});

test('F-100-T01: Dashboard projections recalculate accurately by assessment year and service category', () => {
  const proj = computeDashboardOverviewProjections({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [COMBINED_TX],
    beneficiaries: SAMPLE_BENEFICIARIES,
    selectedYear: '2026-2027',
    language: 'en',
  });
  assert.equal(proj.serviceBreakdown.length, 2);
  assert.equal(proj.serviceBreakdown[0].key, 'income_tax');
  assert.equal(proj.serviceBreakdown[0].amount, 11500);
  assert.equal(proj.serviceBreakdown[1].key, 'source_tax');
  assert.equal(proj.serviceBreakdown[1].amount, 7000);
  assert.equal(proj.journeyItems.length, 1);
  assert.equal(proj.topBeneficiaries.length, 2);
});

test('F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros', async () => {
  const absent = resolveV1BackendConfig({});
  assert.equal(isV1BackendConfigured(absent), false);

  const secretRejected = resolveV1BackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_forbidden',
  });
  assert.equal(isV1BackendConfigured(secretRejected), false);

  const validConfig = resolveV1BackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_valid_token',
  });
  assert.equal(isV1BackendConfigured(validConfig), true);

  const disabledRes = await loadV1ConnectedDashboardSnapshot({ config: absent, accessToken: null });
  assert.equal(disabledRes.status, 'disabled');

  const unlinkedRes = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-1',
    fetchImpl: async (url) => {
      if (String(url).includes('/auth/v1/user')) {
        return new Response(JSON.stringify({ id: 'auth-u1' }), { status: 200 });
      }
      return new Response(JSON.stringify({ code: 'P0001', message: 'No approved synthetic profile binding' }), { status: 400 });
    },
  });
  assert.equal(unlinkedRes.status, 'unlinked');

  const unauthorizedRes = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-expired',
    fetchImpl: async () => new Response(JSON.stringify({ message: 'JWT expired' }), { status: 401 }),
  });
  assert.equal(unauthorizedRes.status, 'unauthorized');

  const errorRes = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-1',
    fetchImpl: async (url) => {
      if (String(url).includes('/auth/v1/user')) {
        return new Response(JSON.stringify({ id: 'auth-u1' }), { status: 200 });
      }
      return new Response(JSON.stringify({ message: 'Internal Server Error' }), { status: 500 });
    },
  });
  assert.equal(errorRes.status, 'error');

  let authCheckCount = 0;
  const readyRes = await loadV1ConnectedDashboardSnapshot({
    config: validConfig,
    accessToken: 'tok-ok',
    fetchImpl: async (url, init) => {
      const target = String(url);
      if (target.includes('/auth/v1/user')) {
        authCheckCount += 1;
        return new Response(JSON.stringify({ id: 'auth-u1' }), { status: 200 });
      }
      if (target.includes('sim_my_taxpayer_profile')) {
        return new Response(JSON.stringify('user1'), { status: 200 });
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as { p_view?: string };
      if (body.p_view === 'payer') {
        return new Response(JSON.stringify([{
          id: 'r1',
          transactionId: 'SIM-TX-1',
          payer: 'user1',
          state: 'SIMULATED',
          createdAt: '2026-04-10T09:00:00Z',
          totalMinor: 500000,
          simulationOnly: true,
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
    assert.equal(readyRes.transactions.length, 1);
    assert.equal(readyRes.transactions[0].totalAmount, 5000);
  }
});

test('F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage', () => {
  const otherAccountTx: PaymentTransaction = {
    ...COMBINED_TX,
    id: 'tx-foreign',
    ownerScope: 'acct_999999999999',
  };
  const breakdown = computeRelationshipSpendingBreakdown({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [COMBINED_TX, otherAccountTx],
    beneficiaries: SAMPLE_BENEFICIARIES,
    selectedYear: '2026-2027',
  });
  assert.equal(breakdown.length, 2);
  assert.equal(breakdown[0].key, 'clients');
  assert.equal(breakdown[0].amount, 7000);
  assert.equal(breakdown[1].key, 'family');
  assert.equal(breakdown[1].amount, 6500);
  assert.equal(breakdown.reduce((sum, item) => sum + item.amount, 0), 13500);

  const otherYear = computeRelationshipSpendingBreakdown({
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    transactions: [COMBINED_TX],
    beneficiaries: SAMPLE_BENEFICIARIES,
    selectedYear: '2025-2026',
  });
  assert.deepEqual(otherYear, []);
});

test('Dashboard greeting and metadata handle returning vs new accounts and omit blank optional profile fields cleanly', () => {
  assert.equal(formatTaxpayerGreeting('en', 10, 'Rafiqul', true).welcome, 'Welcome back, Rafiqul');
  assert.equal(formatTaxpayerGreeting('en', 10, 'Nadia Karim', false).welcome, 'Welcome, Nadia Karim');
  assert.equal(formatTaxpayerGreeting('bn', 18, 'তাসনিম', false).welcome, 'স্বাগতম তাসনিম');

  const sparseUser: UserProfile = {
    name: 'New User',
    tin: '900000000003',
    circle: '—',
    zone: '   ',
    phone: '',
    email: '',
    registeredDate: '2026-01-01',
    taxpayerType: 'Individual',
  };
  const meta = buildDashboardAccountMetadata(sparseUser, false, false);
  assert.equal(meta.maskedTin, '900*********');
  assert.deepEqual(meta.extraParts, ['Sample taxpayer']);
});
