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
import {
  deriveActualCurrentCircle,
  formatCorrectionChanges,
  isTransactionCorrectionEligible,
  validateUnverifiedInquiry,
  validateVerifiedCorrection,
} from '../../shared/correctionLogic';
import { appendVerifiedCorrectionSafely } from '../../shared/domainMutations';
import { INITIAL_CORRECTIONS, INITIAL_TRANSACTIONS, INITIAL_USER, TAX_HEADS } from '../../shared/mockData';
import { createExperimentalUnverifiedInquiry } from '../../shared/mockLedgerAdapter';
import type { ScopedDomainData } from '../../shared/scopedDomainSeeds';
import type { PaymentTransaction } from '../../types/tax';
import { CorrectionRequestModal } from '../../components/corrections/CorrectionRequestModal';
import { DashboardCorrectionSummary } from '../dashboard/components/DashboardCorrectionSummary';
import { matchesHistorySearch } from '../../components/payments/paymentFilterLogic';
import { buildMyPaymentRows } from '../../components/payments/unifiedPaymentTableLogic';
import { CorrectionsView } from './CorrectionsView';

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

test('Verified challan correction safeguards: trusted records, derived circle, explicit allocation, duplicate & ledger immutability', () => {
  const ownedTx = INITIAL_TRANSACTIONS[0];
  assert.equal(isTransactionCorrectionEligible(ownedTx, 'acct_882349102384', true), true);
  assert.equal(isTransactionCorrectionEligible(ownedTx, 'acct_882349102384', false), false);
  assert.equal(isTransactionCorrectionEligible(ownedTx, 'acct_112233445566', true), false);

  // Derived circle checks: never invent 'Circle-112 (Company)'
  assert.equal(
    deriveActualCurrentCircle({ transaction: { ...ownedTx, taxpayerTin: '112233445566', items: [{ ...ownedTx.items[0], taxpayerTin: '112233445566' }] } }),
    'Circle-019'
  );
  assert.equal(
    deriveActualCurrentCircle({ transaction: { ...ownedTx, taxpayerTin: '999999999999', items: [{ ...ownedTx.items[0], taxpayerTin: '999999999999' }] } }),
    ''
  );
  assert.equal(
    deriveActualCurrentCircle({ transaction: { ...ownedTx, circle: 'Circle-055 (Sylhet)' } }),
    'Circle-055 (Sylhet)'
  );

  // Forged/untrusted transaction rejected when trustedTransactions is provided
  const forgedCheck = validateVerifiedCorrection({
    transaction: { ...ownedTx, id: 'tx-forged-123', transactionRef: 'FORGED-999' },
    trustedTransactions: INITIAL_TRANSACTIONS,
    allocationIndex: 0,
    currentCircle: 'Circle-112 (Company)',
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: TAX_HEADS[0].id,
    reason: 'Attempted submission on forged client-side transaction object.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: INITIAL_CORRECTIONS,
  });
  assert.equal(forgedCheck.ok, false);
  if (!forgedCheck.ok) assert.equal(forgedCheck.code, 'unauthorized');

  // Duplicate active submission on allocation 0 blocked
  const dupRes = validateVerifiedCorrection({
    transaction: ownedTx,
    trustedTransactions: INITIAL_TRANSACTIONS,
    allocationIndex: 0,
    currentCircle: 'Circle-112 (Company)',
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: TAX_HEADS[0].id,
    reason: 'Wrong assessment year entered on initial return submission.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: INITIAL_CORRECTIONS,
  });
  assert.equal(dupRes.ok, false);
  if (!dupRes.ok) assert.equal(dupRes.code, 'duplicate');

  const combinedTx: PaymentTransaction = {
    ...ownedTx,
    id: 'tx-combined',
    challanNumber: 'NBR-CHL-2026-999001',
    items: [ownedTx.items[0], { ...ownedTx.items[0], headId: TAX_HEADS[1].id, headCode: TAX_HEADS[1].code, headNameEn: TAX_HEADS[1].nameEn }],
  };

  // Multi-allocation transaction MUST require explicit combined allocation selection
  const unselectedAlloc = validateVerifiedCorrection({
    transaction: combinedTx,
    trustedTransactions: [combinedTx],
    allocationIndex: null,
    currentCircle: 'Circle-112 (Company)',
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: TAX_HEADS[1].id,
    reason: 'Attempted submit without picking an allocation item.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: INITIAL_CORRECTIONS,
  });
  assert.equal(unselectedAlloc.ok, false);
  if (!unselectedAlloc.ok) assert.equal(unselectedAlloc.code, 'invalid_allocation');

  // Valid correction on combined allocation 1 succeeds and appendVerifiedCorrectionSafely never mutates transactions
  const validRes = validateVerifiedCorrection({
    transaction: combinedTx,
    trustedTransactions: [combinedTx],
    allocationIndex: 1,
    currentCircle: 'Circle-112 (Company)',
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-118 (Dhaka)',
    proposedHeadId: TAX_HEADS[2].id,
    reason: 'Update second allocation AY, circle, and head per assessment order.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: INITIAL_CORRECTIONS,
  });
  assert.equal(validRes.ok, true);
  if (validRes.ok) {
    const seedDomain: ScopedDomainData = {
      beneficiaryLists: [],
      beneficiaries: [],
      drafts: [],
      transactions: [combinedTx],
      corrections: INITIAL_CORRECTIONS,
      unverifiedInquiries: [],
      supportTickets: [],
      notifications: [],
      unsolicitedReports: [],
    };
    const snapshotBefore = JSON.stringify(seedDomain.transactions);
    const firstWrite = appendVerifiedCorrectionSafely(seedDomain, validRes.payload, 'acct_882349102384', true);
    assert.ok(firstWrite.created);
    const committed = appendVerifiedCorrectionSafely(seedDomain, validRes.payload, 'acct_882349102384', true, firstWrite.created);
    assert.equal(committed.created?.id, firstWrite.created.id);
    assert.equal(committed.created?.ticketNumber, firstWrite.created.ticketNumber);
    assert.equal(firstWrite.next.transactions, seedDomain.transactions);
    assert.equal(JSON.stringify(firstWrite.next.transactions), snapshotBefore);

    // Second write for same challan + allocation blocked cleanly
    const secondWrite = appendVerifiedCorrectionSafely(firstWrite.next, validRes.payload, 'acct_882349102384', true);
    assert.equal(secondWrite.created, null);
  }

  assert.match(formatCorrectionChanges(INITIAL_CORRECTIONS[0], false), /2024-2025 → 2025-2026/);
});

test('Unverified inquiry regex boundary validation and history formatting helpers', () => {
  for (const badRef of ['12345', '-ABC123', '.ABC123', 'ABC 1234', 'ABC#1234']) {
    const badRes = validateUnverifiedInquiry({
      originalReference: badRef,
      reason: 'Walk-in challan printed with wrong tax year on guest receipt.',
      requestedOutcome: 'Please log inquiry for manual verification at helpdesk.',
      evidenceNote: '',
    });
    assert.equal(badRes.ok, false, `Expected invalid ref rejection for "${badRef}"`);
  }

  const validInq = validateUnverifiedInquiry({
    originalReference: 'A1._/-',
    reason: 'Walk-in challan printed with wrong tax year on guest receipt.',
    requestedOutcome: 'Please log inquiry for manual verification at helpdesk.',
    evidenceNote: 'Guest counter slip #441',
  });
  assert.equal(validInq.ok, true);
  if (validInq.ok) {
    const rec = createExperimentalUnverifiedInquiry({ ...validInq.normalized, ownerScope: 'walkin' });
    assert.match(rec.ticketNumber, /^INQ-2026-/);
    assert.equal(rec.status, 'Logged (Unverified Inquiry)');
  }

  const giftTx = INITIAL_TRANSACTIONS[1];
  const [giftRow] = buildMyPaymentRows([giftTx], { userTin: '882349102384', corrections: [], isBn: false });
  assert.match(giftRow.taxpayers[0]?.name ?? '', /Fatema Begum/);
  assert.equal(giftRow.taxpayers[0]?.tinMasked, '992*********');
  assert.match(giftRow.headDetail, /0130/);
  assert.equal(giftRow.assessmentYear, '2025-2026');
  assert.equal(matchesHistorySearch(giftTx, 'Fatema', false), true);
  assert.equal(matchesHistorySearch(giftTx, 'SOHO-2026-88342', false), true);
});

test('Corrections views and modals enforce account authentication and render cleanly in SSR', () => {
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>([
    ['sohojkor_auth', 'true'],
    ['sohojkor_user', JSON.stringify(INITIAL_USER)],
  ]);
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => { localMap.set(k, v); },
      removeItem: (k: string) => { localMap.delete(k); },
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    const viewHtml = renderWithProviders(
      <AppProvider>
        <MemoryRouter initialEntries={['/corrections']}>
          <CorrectionsView />
        </MemoryRouter>
      </AppProvider>
    );
    assert.match(viewHtml, /Unverified Correction Inquiry/);

    const modalHtml = renderWithProviders(
      <AppProvider>
        <MemoryRouter initialEntries={['/history']}>
          <CorrectionRequestModal open disablePortal onClose={() => {}} initialTransaction={INITIAL_TRANSACTIONS[0]} />
        </MemoryRouter>
      </AppProvider>
    );
    assert.match(modalHtml, /NBR-CHL-2026-881920/);
    assert.match(modalHtml, /Proposed Assessment Year/);

    // Untrusted/foreign initialTransaction must not open as an editable form
    const foreignModalHtml = renderWithProviders(
      <AppProvider>
        <MemoryRouter initialEntries={['/history']}>
          <CorrectionRequestModal open disablePortal onClose={() => {}} initialTransaction={{ ...INITIAL_TRANSACTIONS[0], id: 'tx-foreign', transactionRef: 'FOREIGN-1', ownerScope: 'acct_112233445566' }} />
        </MemoryRouter>
      </AppProvider>
    );
    assert.match(foreignModalHtml, /correction-unavailable-alert/);
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }

  const dashSummaryHtml = renderWithProviders(
    <MemoryRouter>
      <DashboardCorrectionSummary
        corrections={INITIAL_CORRECTIONS}
        unsolicitedReports={[
          {
            id: 'ur-dash-1',
            ticketNumber: 'URPT-2026-4401',
            recipientScope: 'acct_882349102384',
            recipientTin: '882349102384',
            originalTransactionRef: 'SOHO-2026-66201',
            challanNumber: 'NBR-CHL-2026-662010',
            payerTin: '445566778899',
            payerName: 'Karim Chowdhury',
            allocatedAmount: 8500,
            reason: 'unauthorized_tin_use',
            details: 'Unexpected allocation',
            status: 'Reported',
            createdAt: '2026-09-02T10:00:00Z',
          },
        ]}
        accountEvents={[
          {
            id: 'evt-1',
            ownerScope: 'acct_882349102384',
            sourceRef: 'EXT-2026-11042',
            eventType: 'jurisdiction_update',
            titleEn: 'Verified Jurisdiction & Circle Sync (EXT-2026-11042)',
            titleBn: 'হালনাগাদ',
            summaryEn: 'Verified on sample profile.',
            summaryBn: 'যাচাইকৃত।',
            status: 'Verified',
            createdAt: '2026-08-14T09:30:00Z',
            targetRoute: '/profile',
          },
        ]}
        eligibleWalkInTxs={[{ ...INITIAL_TRANSACTIONS[0], transactionRef: 'SOHO-WK-DASH-1', originMode: 'walk_in' }]}
      />
    </MemoryRouter>
  );
  assert.match(dashSummaryHtml, /dashboard-follow-ups/);
  assert.match(dashSummaryHtml, /CORR-2026-881920/);
  assert.match(dashSummaryHtml, /URPT-2026-4401/);
  assert.match(dashSummaryHtml, /EXT-2026-11042/);
  assert.match(dashSummaryHtml, /SOHO-WK-DASH-1/);
  assert.match(dashSummaryHtml, /Continue/);
  assert.match(dashSummaryHtml, /View Correction Requests/);
});

test('Correction validation accepts eligible ALL_TAX_CATALOGUE heads, blocks ineligible/tampered payloads, and modal renders No-change defaults', async () => {
  const { ALL_TAX_CATALOGUE } = await import('../../shared/allTaxCatalogue');
  const extraEligible = ALL_TAX_CATALOGUE.find((h) => !TAX_HEADS.some((t) => String(t.id) === h.id || t.code === h.code) && !h.blocked);
  const blockedHead = ALL_TAX_CATALOGUE.find((h) => h.blocked);
  assert.ok(extraEligible, 'Expected eligible catalogue head outside core TAX_HEADS');
  assert.ok(blockedHead, 'Expected blocked head in ALL_TAX_CATALOGUE');

  const tx = INITIAL_TRANSACTIONS[0];
  const validExtra = validateVerifiedCorrection({
    transaction: tx,
    trustedTransactions: [tx],
    allocationIndex: 0,
    currentCircle: tx.circle || 'Circle-042',
    proposedAssessmentYear: tx.items[0].assessmentYear,
    proposedCircle: '',
    proposedHeadId: extraEligible.id,
    reason: 'Correcting payment head using eligible full catalogue head.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(validExtra.ok, true);
  if (validExtra.ok) {
    assert.equal(validExtra.payload.proposedHeadCode, extraEligible.code);
    assert.equal(validExtra.payload.proposedHeadName, extraEligible.nameEn);
  }

  const blockedAttempt = validateVerifiedCorrection({
    transaction: tx,
    trustedTransactions: [tx],
    allocationIndex: 0,
    currentCircle: tx.circle || 'Circle-042',
    proposedAssessmentYear: tx.items[0].assessmentYear,
    proposedCircle: '',
    proposedHeadId: blockedHead.id,
    reason: 'Attempting submission to blocked historical head.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(blockedAttempt.ok, false);
  if (!blockedAttempt.ok) assert.equal(blockedAttempt.code, 'invalid_head');

  const emptySeed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [tx],
    corrections: [], unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const rejectedTamper = appendVerifiedCorrectionSafely(
    emptySeed,
    {
      transactionId: tx.id,
      transactionRef: tx.transactionRef,
      challanNumber: tx.challanNumber,
      allocationIndex: 0,
      currentAssessmentYear: tx.items[0].assessmentYear,
      proposedAssessmentYear: tx.items[0].assessmentYear,
      currentCircle: tx.circle || 'Circle-042',
      proposedCircle: tx.circle || 'Circle-042',
      currentHeadCode: tx.items[0].headCode,
      currentHeadName: tx.items[0].headNameEn,
      proposedHeadCode: blockedHead.code,
      proposedHeadName: blockedHead.nameEn,
      reason: 'Tampered direct mutation attempt.',
      description: 'Tampered direct mutation attempt.',
    },
    'acct_882349102384',
    true
  );
  assert.equal(rejectedTamper.created, null);

  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>([
    ['sohojkor_auth', 'true'],
    ['sohojkor_user', JSON.stringify(INITIAL_USER)],
  ]);
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => { localMap.set(k, v); },
      removeItem: (k: string) => { localMap.delete(k); },
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    const modalWithEmptyDefaults = renderWithProviders(
      <MemoryRouter>
        <AppProvider>
          <CorrectionRequestModal open disablePortal onClose={() => {}} initialTransaction={tx} />
        </AppProvider>
      </MemoryRouter>
    );
    assert.match(modalWithEmptyDefaults, /No change \(keep/);
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
});

test('Execution 08: Corrections vs Unsolicited Reports remain strictly separated and Citizen readback renders Approved/Rejected statuses cleanly', async () => {
  const { CorrectionDetailDialog } = await import('./components/CorrectionDetailDialog');
  const { appendUnsolicitedReportSafely } = await import('../../shared/unsolicitedReportsLogic');

  const baseCorr = INITIAL_CORRECTIONS[0];
  for (const status of ['Submitted', 'Under Review', 'Approved', 'Rejected'] as const) {
    const dialogHtml = renderWithProviders(
      <CorrectionDetailDialog
        disablePortal
        correction={{ ...baseCorr, status }}
        onClose={() => {}}
      />
    );
    assert.match(dialogHtml, new RegExp(status));
    assert.doesNotMatch(dialogHtml, /Approve Correction|Reject Correction|Office Review/i);
    // UX-11: Read-only CorrectionDetailDialog relies on single header X close button without duplicate footer Close button
    assert.doesNotMatch(dialogHtml, />Close<\/button>/);
  }

  // Unsolicited report submission writes to unsolicitedReports and never mutates corrections
  const seed: ScopedDomainData = {
    beneficiaryLists: [],
    beneficiaries: [],
    drafts: [],
    transactions: [],
    corrections: [baseCorr],
    unverifiedInquiries: [],
    supportTickets: [],
    notifications: [],
    unsolicitedReports: [],
  };
  const receivedEntry = {
    id: 'recv-entry-808',
    originalTransactionRef: 'SOHO-2026-66201',
    payerTin: '445566778899',
    payerName: 'Karim Chowdhury',
    recipientTin: '882349102384',
    allocatedAmount: 8500,
    headSummaryEn: '[64] Advance Tax',
    headSummaryBn: '[64] অগ্রিম কর',
    assessmentYears: ['2026-2027'],
    createdAt: '2026-11-20T10:00:00Z',
    challanNumber: 'NBR-CHL-2026-662010',
    paymentChannel: 'bKash' as const,
    redactedTransaction: INITIAL_TRANSACTIONS[0],
  };
  const result = appendUnsolicitedReportSafely(
    seed,
    [receivedEntry],
    {
      originalTransactionRef: 'SOHO-2026-66201',
      reason: 'unauthorized_tin_use',
      details: 'Unexpected allocation reported from details modal.',
    },
    'acct_882349102384',
    true,
    '882349102384'
  );
  assert.ok(result.created);
  assert.ok(result.created.ticketNumber.startsWith('UNS-'));
  assert.equal(result.created.status, 'Reported');
  assert.equal(result.next.unsolicitedReports?.length, 1);
  assert.equal(result.next.corrections.length, 1);
});

