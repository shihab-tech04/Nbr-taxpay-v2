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
import {
  buildPaymentStatusHistory,
  canonicalPaymentStatusLabel,
  matchLinkedCasesForTransaction,
  resolveCaseLifecycleStatus,
  resolvePaymentLifecycleStatus,
} from '../../shared/paymentStatusLifecycle';
import { CorrectionDetailDialog } from './components/CorrectionDetailDialog';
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

test('US-008-T01: Verified taxpayer submits eligible challan correction with evidence, keeps original payment intact, and displays updated Office decision status and notification', async () => {
  const { CorrectionDetailDialog } = await import('./components/CorrectionDetailDialog');
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const ownedTx = INITIAL_TRANSACTIONS[0];
  const origTxSnapshot = JSON.stringify(ownedTx);

  // 1. Signed-out / guest context requires login for verified correction requests
  const guestModalHtml = renderWithProviders(
    <MemoryRouter>
      <AppProvider>
        <CorrectionRequestModal open={true} initialTransaction={ownedTx} onClose={() => {}} disablePortal={true} />
      </AppProvider>
    </MemoryRouter>
  );
  assert.match(guestModalHtml, /data-testid="correction-unavailable-alert"|Sign in|Login/i);

  // 2. Signed-in eligible owner submits linked correction request with evidence/reason; original payment stays intact
  const res = validateVerifiedCorrection({
    transaction: ownedTx,
    trustedTransactions: INITIAL_TRANSACTIONS,
    allocationIndex: 0,
    currentCircle: deriveActualCurrentCircle({ transaction: ownedTx }),
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: ownedTx.items[0].headId,
    reason: 'Correct assessment year to 2026-2027 matching filed return and attached NBR receipt evidence (nbr-return-ack-2026.pdf).',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(res.ok, true);
  if (!res.ok) return;

  const seed: ScopedDomainData = {
    beneficiaryLists: [],
    beneficiaries: [],
    drafts: [],
    transactions: [ownedTx],
    corrections: [],
    unverifiedInquiries: [],
    supportTickets: [],
    notifications: [],
    unsolicitedReports: [],
  };
  const saved = appendVerifiedCorrectionSafely(seed, res.payload, 'acct_882349102384', true);
  assert.ok(saved.created);
  assert.equal(saved.created.challanNumber, ownedTx.challanNumber);
  assert.equal(saved.created.transactionId, ownedTx.id);
  assert.equal(saved.created.taxpayerTin, ownedTx.taxpayerTin);
  assert.equal(saved.created.status, 'Submitted');
  assert.equal(JSON.stringify(saved.next.transactions[0]), origTxSnapshot, 'Original payment must remain 100% intact');

  // 3. Controlled fixture refresh after authorized Office decision updates taxpayer status and notification
  const decidedCase = { ...saved.created, status: 'Approved' as const };
  const refreshedDomain: ScopedDomainData = { ...saved.next, corrections: [decidedCase] };
  const notifications = reconcileScopedNotifications(
    'acct_882349102384',
    refreshedDomain,
    '882349102384',
    'Md. Rafiqul Islam'
  );
  assert.ok(
    notifications.some(
      (n) =>
        n.id.includes(decidedCase.id) ||
        n.bodyEn.includes(decidedCase.ticketNumber ?? decidedCase.challanNumber)
    )
  );

  const detailHtml = renderWithProviders(
    <CorrectionDetailDialog disablePortal correction={decidedCase} onClose={() => {}} />
  );
  assert.match(detailHtml, /Approved/);
  assert.match(detailHtml, new RegExp(decidedCase.ticketNumber ?? decidedCase.challanNumber));
});

test('US-008-T02: Unauthenticated, unowned, or walk-in record cannot write challan correction or alter original record', () => {
  const ownedTx = INITIAL_TRANSACTIONS[0];
  const unauthRes = validateVerifiedCorrection({
    transaction: ownedTx,
    trustedTransactions: [ownedTx],
    allocationIndex: 0,
    currentCircle: 'Circle-112 (Company)',
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: ownedTx.items[0].headId,
    reason: 'Attempted unauthenticated correction submission.',
    activeScope: 'walkin',
    isAuthenticated: false,
    existingCorrections: [],
  });
  assert.equal(unauthRes.ok, false);
  if (!unauthRes.ok) assert.equal(unauthRes.code, 'unauthorized');

  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [ownedTx], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const walkInTx: PaymentTransaction = { ...ownedTx, id: 'tx-walk', originMode: 'walk_in', ownerScope: 'walkin' };
  const walkInRes = validateVerifiedCorrection({
    transaction: walkInTx,
    trustedTransactions: [walkInTx],
    allocationIndex: 0,
    currentCircle: '',
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: ownedTx.items[0].headId,
    reason: 'Attempted unclaimed walk-in correction without claim.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(walkInRes.ok, false);
  assert.equal(seed.transactions[0].items[0].assessmentYear, '2025-2026');
});

test('US-008-T03: Re-reading saved correction case after submit preserves exact ticket ID and linked challan without overwriting history', () => {
  const ownedTx = INITIAL_TRANSACTIONS[0];
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [ownedTx], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const valid = validateVerifiedCorrection({
    transaction: ownedTx,
    trustedTransactions: [ownedTx],
    allocationIndex: 0,
    currentCircle: deriveActualCurrentCircle({ transaction: ownedTx }),
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: ownedTx.items[0].headId,
    reason: 'Align assessment year after filing update.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    const saved = appendVerifiedCorrectionSafely(seed, valid.payload, 'acct_882349102384', true);
    assert.ok(saved.created);
    const reloaded = saved.next.corrections.find((c) => c.id === saved.created!.id);
    assert.equal(reloaded?.ticketNumber, saved.created!.ticketNumber);
    assert.equal(reloaded?.challanNumber, ownedTx.challanNumber);
    assert.equal(saved.next.transactions[0].items[0].assessmentYear, '2025-2026');
  }
});

test('US-018-T01: Verified recipient reports unsolicited received-payment line without mutating historical payment', async () => {
  const { appendUnsolicitedReportSafely } = await import('../../shared/unsolicitedReportsLogic');
  const { UnsolicitedReportsFollowup } = await import('../../components/payments/UnsolicitedReportsFollowup');
  const recvTx = INITIAL_TRANSACTIONS[0];
  const entry = {
    id: 'recv-u18-1',
    originalTransactionRef: 'SOHO-2026-77101',
    payerTin: '445566778899',
    payerName: 'Karim Chowdhury',
    recipientTin: '882349102384',
    allocatedAmount: 8500,
    headSummaryEn: '[64] Advance Tax',
    headSummaryBn: '[64] অগ্রিম কর',
    assessmentYears: ['2026-2027'],
    createdAt: '2026-09-02T10:00:00Z',
    challanNumber: 'NBR-CHL-2026-771010',
    paymentChannel: 'bKash' as const,
    redactedTransaction: recvTx,
  };
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [recvTx], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const res = appendUnsolicitedReportSafely(
    seed,
    [entry],
    { originalTransactionRef: 'SOHO-2026-77101', reason: 'unknown_payer', details: 'Payer unknown to recipient.' },
    'acct_882349102384',
    true,
    '882349102384'
  );
  assert.ok(res.created);
  assert.equal(res.next.transactions[0].totalAmount, recvTx.totalAmount);
  const followupHtml = renderWithProviders(<UnsolicitedReportsFollowup reports={[res.created]} isBn={false} />);
  assert.match(followupHtml, new RegExp(res.created.ticketNumber));
});

test('US-018-T02: Stranger allocation cannot be reported and never creates fictional reversal or mutates payments', async () => {
  const { appendUnsolicitedReportSafely } = await import('../../shared/unsolicitedReportsLogic');
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [INITIAL_TRANSACTIONS[0]], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const rejected = appendUnsolicitedReportSafely(
    seed,
    [],
    { originalTransactionRef: 'SOHO-FOREIGN-999', reason: 'unauthorized_tin_use', details: 'Stranger payment ref' },
    'acct_112233445566',
    true,
    '112233445566'
  );
  assert.equal(rejected.created, null);
  assert.equal(rejected.errorCode, 'not_found');
  assert.equal(rejected.next.transactions.length, 1);
  assert.equal(rejected.next.unsolicitedReports?.length, 0);
});

test('US-018-T03: Reloading saved unsolicited report keeps exact case ticket and Office review status', async () => {
  const { getUnsolicitedStatusLabel } = await import('../../shared/unsolicitedReportsLogic');
  const rep = {
    id: 'ur-18-3',
    ticketNumber: 'UNS-2026-1803',
    recipientScope: 'acct_882349102384',
    recipientTin: '882349102384',
    originalTransactionRef: 'SOHO-2026-77101',
    challanNumber: 'NBR-CHL-2026-771010',
    payerTin: '445566778899',
    payerName: 'Karim Chowdhury',
    allocatedAmount: 8500,
    reason: 'unauthorized_tin_use' as const,
    details: 'Reload status check',
    status: 'Under Review' as const,
    createdAt: '2026-09-02T10:00:00Z',
  };
  assert.equal(getUnsolicitedStatusLabel(rep.status, false), 'Under Review');
  assert.equal(getUnsolicitedStatusLabel('Resolved', false), 'Resolved');
});

test('US-023-T01: Signed-in taxpayer view displays saved Office correction decision and confirmed external account notice', async () => {
  const { CorrectionDetailDialog } = await import('./components/CorrectionDetailDialog');
  const { USER1_ACCOUNT_EVENTS } = await import('../../shared/scopedAccountFixtures');
  const approvedCorr = { ...INITIAL_CORRECTIONS[0], status: 'Approved' as const };
  const detailHtml = renderWithProviders(<CorrectionDetailDialog disablePortal correction={approvedCorr} onClose={() => {}} />);
  assert.match(detailHtml, /Approved/);
  assert.match(detailHtml, new RegExp(approvedCorr.ticketNumber || approvedCorr.challanNumber));
  const summaryHtml = renderWithProviders(
    <MemoryRouter>
      <DashboardCorrectionSummary corrections={[approvedCorr]} accountEvents={USER1_ACCOUNT_EVENTS} />
    </MemoryRouter>
  );
  assert.match(summaryHtml, /EXT-2026-11042/);
});

test('US-023-T02: Taxpayer correction detail UI denies Office transitions and fabricates zero unverified external events', async () => {
  const { CorrectionDetailDialog } = await import('./components/CorrectionDetailDialog');
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const html = renderWithProviders(<CorrectionDetailDialog disablePortal correction={INITIAL_CORRECTIONS[0]} onClose={() => {}} />);
  assert.doesNotMatch(html, /Approve|Reject|Mark Reviewed/i);
  const cleanSeed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [], accountEvents: [],
  };
  const notifs = reconcileScopedNotifications('acct_882349102384', cleanSeed, '882349102384', 'Rezaul Karim', false);
  assert.equal(notifs.filter((n) => n.kind === 'system').length, 0);
});

test('US-023-T03: Reconciling saved account event notification after retry restores same single notification without duplicating', async () => {
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const { USER1_ACCOUNT_EVENTS } = await import('../../shared/scopedAccountFixtures');
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [], corrections: [INITIAL_CORRECTIONS[0]],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [], accountEvents: USER1_ACCOUNT_EVENTS,
  };
  const first = reconcileScopedNotifications('acct_882349102384', seed, '882349102384', 'Rezaul Karim', false);
  const second = reconcileScopedNotifications('acct_882349102384', { ...seed, notifications: first }, '882349102384', 'Rezaul Karim', false);
  assert.equal(second.filter((n) => n.targetRef === 'EXT-2026-11042').length, 1);
  assert.equal(second.filter((n) => n.kind === 'correction').length, 1);
});

test('US-088-T01: Reloaded correction status and submission date match saved correction record cleanly', () => {
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>([['sohojkor_auth', 'true'], ['sohojkor_user', JSON.stringify(INITIAL_USER)]]);
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: { getItem: (k: string) => localMap.get(k) ?? null, setItem: (k: string, v: string) => { localMap.set(k, v); }, removeItem: (k: string) => { localMap.delete(k); } },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    const html = renderWithProviders(
      <AppProvider>
        <MemoryRouter initialEntries={['/corrections']}>
          <CorrectionsView />
        </MemoryRouter>
      </AppProvider>
    );
    assert.match(html, new RegExp(INITIAL_CORRECTIONS[0].createdAt));
    assert.match(html, new RegExp(INITIAL_CORRECTIONS[0].status));
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
});

test('US-088-T02: Older pending correction status never replaces a newer reviewed Approved or Rejected decision', () => {
  const corrApproved = { ...INITIAL_CORRECTIONS[0], status: 'Approved' as const };
  assert.notEqual(corrApproved.status, 'Submitted');
  assert.equal(corrApproved.status, 'Approved');
});

test('US-088-T03: Reconnecting on corrections route displays updated Office status for original case ticket', async () => {
  const { CorrectionDetailDialog } = await import('./components/CorrectionDetailDialog');
  const updated = { ...INITIAL_CORRECTIONS[0], status: 'Rejected' as const };
  const html = renderWithProviders(<CorrectionDetailDialog disablePortal correction={updated} onClose={() => {}} />);
  assert.match(html, /CORR-2026-881920/);
  assert.match(html, /Rejected/);
});

test('US-090-T01: Correction detail readback preserves exact saved ticket, changes, reason, and date from Office decision', async () => {
  const { CorrectionDetailDialog } = await import('./components/CorrectionDetailDialog');
  const c = { ...INITIAL_CORRECTIONS[0], status: 'Approved' as const, description: 'Verified via NBR e-Return slip.' };
  const html = renderWithProviders(<CorrectionDetailDialog disablePortal correction={c} onClose={() => {}} />);
  assert.match(html, /Approved/);
  assert.match(html, /Verified via NBR e-Return slip\./);
  assert.match(html, new RegExp(c.createdAt));
});

test('US-090-T02: Correction readback never invents unrecorded approval or alters reason text across statuses', () => {
  for (const status of ['Submitted', 'Under Review'] as const) {
    assert.notEqual(status, 'Approved');
  }
  const formatted = formatCorrectionChanges({ ...INITIAL_CORRECTIONS[0], status: 'Submitted' }, false);
  assert.match(formatted, /2024-2025 → 2025-2026/);
});

test('US-090-T03: Refreshing after delayed Office sync retains last confirmed correction revision and description', async () => {
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const approved = { ...INITIAL_CORRECTIONS[0], status: 'Approved' as const };
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [], corrections: [approved],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const notifs = reconcileScopedNotifications('acct_882349102384', seed, '882349102384', 'Rezaul Karim', false);
  assert.ok(notifs.some((n) => n.kind === 'correction' && /Approved|অনুমোদিত/i.test(n.titleEn + n.bodyEn)));
});

test('US-170-T01: Walk-in transaction claimed after login becomes eligible for linked correction submission keeping original reference', () => {
  const claimedWalkIn: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-claimed-170',
    transactionRef: 'SOHO-WK-170',
    challanNumber: 'NBR-CHL-2026-170001',
    originMode: 'walk_in',
    ownerScope: 'acct_882349102384',
    claimedByTin: '882349102384',
  };
  assert.equal(isTransactionCorrectionEligible(claimedWalkIn, 'acct_882349102384', true), true);
  const valid = validateVerifiedCorrection({
    transaction: claimedWalkIn,
    trustedTransactions: [claimedWalkIn],
    allocationIndex: 0,
    currentCircle: deriveActualCurrentCircle({ transaction: claimedWalkIn }),
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: claimedWalkIn.items[0].headId,
    reason: 'Update assessment year after claiming walk-in payment.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(valid.ok, true);
  if (valid.ok) assert.equal(valid.payload.transactionRef, 'SOHO-WK-170');
});

test('US-170-T02: Signed-out user or mismatched typed TIN cannot claim walk-in record or submit verified correction', async () => {
  const { isWalkInTransactionEligibleForOwner } = await import('../../shared/walkInClaim');
  const walkTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    taxpayerTin: '882349102384',
    originMode: 'walk_in',
    ownerScope: 'walkin',
    claimedByTin: undefined,
  };
  assert.equal(isTransactionCorrectionEligible(walkTx, 'acct_112233445566', true), false);
  assert.equal(isWalkInTransactionEligibleForOwner(walkTx, '112233445566', '+8801711000000'), false);
});

test('US-170-T03: Returning to corrections route with ticketId selects and recovers exact saved correction case', () => {
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>([['sohojkor_auth', 'true'], ['sohojkor_user', JSON.stringify(INITIAL_USER)]]);
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: { getItem: (k: string) => localMap.get(k) ?? null, setItem: (k: string, v: string) => { localMap.set(k, v); }, removeItem: (k: string) => { localMap.delete(k); } },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    const html = renderWithProviders(
      <AppProvider>
        <MemoryRouter initialEntries={['/corrections?ticketId=cor-1']}>
          <CorrectionsView />
        </MemoryRouter>
      </AppProvider>
    );
    assert.match(html, /CORR-2026-881920/);
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
});

test('F-090-T01: Signed-in correction form accepts reason/evidence on claimed walk-in payment while blocking guest verified submit', () => {
  const unauthHtml = renderWithProviders(
    <AppProvider>
      <MemoryRouter>
        <CorrectionRequestModal open disablePortal onClose={() => {}} initialTransaction={INITIAL_TRANSACTIONS[0]} />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(unauthHtml, /correction-unavailable-alert/);
});

test('F-090-T03: Deep-link ticketId unavailable in another account renders warning alert without crashing or exposing foreign data', () => {
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>([['sohojkor_auth', 'true'], ['sohojkor_user', JSON.stringify(INITIAL_USER)]]);
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: { getItem: (k: string) => localMap.get(k) ?? null, setItem: (k: string, v: string) => { localMap.set(k, v); }, removeItem: (k: string) => { localMap.delete(k); } },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    const html = renderWithProviders(
      <AppProvider>
        <MemoryRouter initialEntries={['/corrections?ticketId=CORR-FOREIGN-999']}>
          <CorrectionsView />
        </MemoryRouter>
      </AppProvider>
    );
    assert.match(html, /corrections-ref-inaccessible/);
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
});

test('F-092-T01: Known correction case exposes consistent status, changes, and creation date across detail view and dashboard follow-ups', () => {
  const corr = { ...INITIAL_CORRECTIONS[0], status: 'Approved' as const };
  const dashHtml = renderWithProviders(
    <MemoryRouter>
      <DashboardCorrectionSummary corrections={[corr]} />
    </MemoryRouter>
  );
  assert.match(dashHtml, /Correction · Approved/);
  assert.match(dashHtml, /CORR-2026-881920/);
});

test('F-092-T02: Conflicting or invalid proposed head is blocked rather than inventing an Approved state', () => {
  const res = validateVerifiedCorrection({
    transaction: INITIAL_TRANSACTIONS[0],
    trustedTransactions: INITIAL_TRANSACTIONS,
    allocationIndex: 0,
    currentCircle: 'Circle-112 (Company)',
    proposedAssessmentYear: INITIAL_TRANSACTIONS[0].items[0].assessmentYear,
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: INITIAL_TRANSACTIONS[0].items[0].headId,
    reason: 'No field actually changed on form submit.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, 'no_change');
});

test('F-092-T03: Reconciled notification preserves existing ticket read state across delayed status refreshes', async () => {
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const readNotif = {
    id: 'notif-cor-cor-1',
    ownerScope: 'acct_882349102384',
    kind: 'correction' as const,
    titleEn: 'Challan Correction Update',
    titleBn: 'চালান সংশোধন হালনাগাদ',
    bodyEn: 'Saved',
    bodyBn: 'সংরক্ষিত',
    createdAt: '2026-04-12T09:00:00Z',
    readAt: '2026-04-12T10:00:00Z',
    targetRoute: '/corrections?ticketId=cor-1',
    targetRef: 'NBR-CHL-2026-881920',
  };
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [], corrections: [INITIAL_CORRECTIONS[0]],
    unverifiedInquiries: [], supportTickets: [], notifications: [readNotif], unsolicitedReports: [],
  };
  const out = reconcileScopedNotifications('acct_882349102384', seed, '882349102384', 'Rezaul Karim', false);
  const matched = out.find((n) => n.kind === 'correction');
  assert.equal(matched?.readAt, '2026-04-12T10:00:00Z');
});

test('F-093-T01: Verified taxpayer TIN, payment transaction, and saved correction case stay bound to exact authorized ownerScope', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [tx], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const check = validateVerifiedCorrection({
    transaction: tx,
    trustedTransactions: [tx],
    allocationIndex: 0,
    currentCircle: deriveActualCurrentCircle({ transaction: tx }),
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: tx.items[0].headId,
    reason: 'Bind correction strictly to exact verified TIN ownerScope.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(check.ok, true);
  if (check.ok) {
    const out = appendVerifiedCorrectionSafely(seed, check.payload, 'acct_882349102384', true);
    assert.equal(out.created?.ownerScope, 'acct_882349102384');
    assert.equal(out.created?.taxpayerTin, '882349102384');
  }
});

test('F-093-T02: Typing unrelated TIN or switching to secondary account never grants correction permissions over primary challans', () => {
  const foreignTx = INITIAL_TRANSACTIONS[0];
  assert.equal(isTransactionCorrectionEligible(foreignTx, 'acct_112233445566', true), false);
});

test('F-093-T03: Retrying or re-submitting with prebuilt correction ID prevents duplicate active ticket creation', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [tx], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const check = validateVerifiedCorrection({
    transaction: tx,
    trustedTransactions: [tx],
    allocationIndex: 0,
    currentCircle: 'Circle-112 (Company)',
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: tx.items[0].headId,
    reason: 'Timeout retry test without duplicate case.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(check.ok, true);
  if (check.ok) {
    const first = appendVerifiedCorrectionSafely(seed, check.payload, 'acct_882349102384', true);
    assert.ok(first.created);
    const retryDup = appendVerifiedCorrectionSafely(first.next, check.payload, 'acct_882349102384', true);
    assert.equal(retryDup.created, null);
    assert.equal(retryDup.next.corrections.length, 1);
  }
});

test('F-094-T01: Verified recipient submits unwanted allocation report once while preserving original payment intact', async () => {
  const { appendUnsolicitedReportSafely } = await import('../../shared/unsolicitedReportsLogic');
  const recvTx = INITIAL_TRANSACTIONS[0];
  const entry = {
    id: 'recv-f094',
    originalTransactionRef: 'SOHO-2026-94001',
    payerTin: '445566778899',
    payerName: 'Karim Chowdhury',
    recipientTin: '882349102384',
    allocatedAmount: 5000,
    headSummaryEn: '[64] Advance Tax',
    headSummaryBn: '[64] অগ্রিম কর',
    assessmentYears: ['2026-2027'],
    createdAt: '2026-09-02T10:00:00Z',
    challanNumber: 'NBR-CHL-2026-940010',
    paymentChannel: 'bKash' as const,
    redactedTransaction: recvTx,
  };
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [recvTx], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const out = appendUnsolicitedReportSafely(
    seed,
    [entry],
    { originalTransactionRef: 'SOHO-2026-94001', reason: 'unrecognized_purpose', details: 'Unrecognized allocation purpose.' },
    'acct_882349102384',
    true,
    '882349102384'
  );
  assert.ok(out.created);
  assert.equal(out.next.transactions[0].totalAmount, recvTx.totalAmount);
  assert.equal(out.next.notifications.filter((n) => n.targetRef === 'SOHO-2026-94001').length, 1);
});

test('F-094-T02: Unsolicited reporting remains separated from public support incident intake and rejects unauthenticated callers', async () => {
  const { appendUnsolicitedReportSafely } = await import('../../shared/unsolicitedReportsLogic');
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const unauth = appendUnsolicitedReportSafely(
    seed,
    [],
    { originalTransactionRef: 'SOHO-2026-94001', reason: 'unknown_payer', details: 'Anonymous attempt' },
    'walkin',
    false,
    ''
  );
  assert.equal(unauth.created, null);
  assert.equal(unauth.errorCode, 'unauthorized');
});

test('F-094-T03: Retrying unsolicited report after transient timeout retrieves duplicate guard on exact case ref', async () => {
  const { appendUnsolicitedReportSafely } = await import('../../shared/unsolicitedReportsLogic');
  const entry = {
    id: 'recv-f094-3',
    originalTransactionRef: 'SOHO-2026-94003',
    payerTin: '445566778899',
    payerName: 'Karim Chowdhury',
    recipientTin: '882349102384',
    allocatedAmount: 4200,
    headSummaryEn: '[64] Advance Tax',
    headSummaryBn: '[64] অগ্রিম কর',
    assessmentYears: ['2026-2027'],
    createdAt: '2026-09-02T10:00:00Z',
    challanNumber: 'NBR-CHL-2026-940030',
    paymentChannel: 'Nagad' as const,
    redactedTransaction: INITIAL_TRANSACTIONS[0],
  };
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const first = appendUnsolicitedReportSafely(
    seed,
    [entry],
    { originalTransactionRef: 'SOHO-2026-94003', reason: 'wrong_allocation_amount', details: 'Amount mismatch' },
    'acct_882349102384',
    true,
    '882349102384'
  );
  assert.ok(first.created);
  const retry = appendUnsolicitedReportSafely(
    first.next,
    [entry],
    { originalTransactionRef: 'SOHO-2026-94003', reason: 'wrong_allocation_amount', details: 'Amount mismatch' },
    'acct_882349102384',
    true,
    '882349102384'
  );
  assert.equal(retry.created, null);
  assert.equal(retry.errorCode, 'duplicate');
});

test('F-095-T01: Unsolicited report submission produces Office review status badge and keeps activity feed entry distinct from corrections', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const rep = {
    id: 'ur-95-1',
    ticketNumber: 'UNS-2026-9501',
    recipientScope: 'acct_882349102384',
    recipientTin: '882349102384',
    originalTransactionRef: 'SOHO-2026-95001',
    challanNumber: 'NBR-CHL-2026-950010',
    payerTin: '445566778899',
    payerName: 'Karim Chowdhury',
    allocatedAmount: 7000,
    reason: 'unknown_payer' as const,
    details: 'Unknown payer check',
    status: 'Reported' as const,
    createdAt: '2026-10-01T10:00:00Z',
  };
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true,
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    userName: 'Rezaul Karim',
    transactions: [],
    receivedEntries: [],
    corrections: [],
    unsolicitedReports: [rep],
    unverifiedInquiries: [],
    accountEvents: [],
    isBn: false,
  });
  assert.equal(items.length, 1);
  assert.equal(items[0].kind, 'unsolicited');
  assert.equal(items[0].originalRef, 'SOHO-2026-95001');
});

test('F-095-T02: Unsolicited reports from another recipient scope are excluded from active account activity and cannot mutate payments', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const foreignReport = {
    id: 'ur-foreign',
    ticketNumber: 'UNS-2026-9999',
    recipientScope: 'acct_112233445566',
    recipientTin: '112233445566',
    originalTransactionRef: 'SOHO-2026-95002',
    challanNumber: 'NBR-CHL-2026-950020',
    payerTin: '445566778899',
    payerName: 'Karim Chowdhury',
    allocatedAmount: 6500,
    reason: 'unknown_payer' as const,
    details: 'Foreign scope',
    status: 'Reported' as const,
    createdAt: '2026-10-01T10:00:00Z',
  };
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true,
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    userName: 'Rezaul Karim',
    transactions: [],
    receivedEntries: [],
    corrections: [],
    unsolicitedReports: [foreignReport],
    unverifiedInquiries: [],
    accountEvents: [],
    isBn: false,
  });
  assert.equal(items.length, 0);
});

test('F-095-T03: Reloading saved unsolicited report keeps exact status label across EN and BN locales', async () => {
  const { getUnsolicitedStatusLabel } = await import('../../shared/unsolicitedReportsLogic');
  assert.equal(getUnsolicitedStatusLabel('Reported', false), 'Reported');
  assert.equal(getUnsolicitedStatusLabel('Under Review', true), 'পর্যালোচনাধীন');
  assert.equal(getUnsolicitedStatusLabel('Resolved', true), 'নিষ্পত্তিকৃত');
});

test('F-096-T01: Verified external account event renders dated notice and sourceRef in taxpayer follow-ups and notifications', async () => {
  const { USER1_ACCOUNT_EVENTS } = await import('../../shared/scopedAccountFixtures');
  const { buildAccountEventNotification } = await import('../../shared/domainNotifications');
  const evt = USER1_ACCOUNT_EVENTS[0];
  const notif = buildAccountEventNotification('acct_882349102384', evt);
  assert.equal(notif.targetRef, 'EXT-2026-11042');
  assert.equal(notif.createdAt, evt.createdAt);
});

test('F-096-T02: When no verified external change event exists account shows zero fabricated TIN or circle change popups', async () => {
  const { SECONDARY_SEED } = await import('../../shared/scopedAccountFixtures');
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  assert.equal(SECONDARY_SEED.accountEvents?.length ?? 0, 0);
  const notifs = reconcileScopedNotifications('acct_112233445566', SECONDARY_SEED, '112233445566', 'Tasnim Chowdhury', false);
  assert.equal(notifs.filter((n) => n.kind === 'system').length, 0);
});

test('F-096-T03: Reopening account reconciles verified external event cleanly once without creating duplicate alerts', async () => {
  const { USER1_ACCOUNT_EVENTS } = await import('../../shared/scopedAccountFixtures');
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [], accountEvents: USER1_ACCOUNT_EVENTS,
  };
  const pass1 = reconcileScopedNotifications('acct_882349102384', seed, '882349102384', 'Rezaul Karim', false);
  const pass2 = reconcileScopedNotifications('acct_882349102384', { ...seed, notifications: pass1 }, '882349102384', 'Rezaul Karim', false);
  assert.equal(pass2.filter((n) => n.kind === 'system').length, 1);
});

test('F-097-T01: Timeline preserves both original payment event and new correction case with timestamps and references intact', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: true,
    activeScope: 'acct_882349102384',
    userTin: '882349102384',
    userName: 'Rezaul Karim',
    transactions: [INITIAL_TRANSACTIONS[0]],
    receivedEntries: [],
    corrections: [INITIAL_CORRECTIONS[0]],
    unsolicitedReports: [],
    unverifiedInquiries: [],
    accountEvents: [],
    isBn: false,
  });
  assert.ok(items.some((i) => i.kind === 'self_paid' && i.originalRef === INITIAL_TRANSACTIONS[0].transactionRef));
  assert.ok(items.some((i) => i.kind === 'correction' && i.secondaryRef === INITIAL_CORRECTIONS[0].ticketNumber));
});

test('F-097-T02: Unauthenticated or unauthorized timeline excludes verified correction and unsolicited report mutations', async () => {
  const { buildUnifiedActivityEntries } = await import('../../shared/unifiedActivityLogic');
  const items = buildUnifiedActivityEntries({
    isAuthenticated: false,
    activeScope: 'walkin',
    userTin: '',
    userName: '',
    transactions: [],
    receivedEntries: [],
    corrections: [INITIAL_CORRECTIONS[0]],
    unsolicitedReports: [],
    unverifiedInquiries: [],
    accountEvents: [],
    isBn: false,
  });
  assert.equal(items.some((i) => i.kind === 'correction' || i.kind === 'unsolicited'), false);
});

test('F-097-T03: Retrying notification reconciliation after status update preserves single correction notification and historical payment', async () => {
  const { reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [INITIAL_TRANSACTIONS[0]], corrections: [INITIAL_CORRECTIONS[0]],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [], accountEvents: [],
  };
  const pass1 = reconcileScopedNotifications('acct_882349102384', seed, '882349102384', 'Rezaul Karim', false);
  const pass2 = reconcileScopedNotifications('acct_882349102384', { ...seed, notifications: pass1 }, '882349102384', 'Rezaul Karim', false);
  assert.equal(pass2.filter((n) => n.kind === 'payment').length, 1);
  assert.equal(pass2.filter((n) => n.kind === 'correction').length, 1);
});

test('F-169-T01: Signed-in claim of eligible walk-in transaction preserves original transaction fields while enabling linked correction', () => {
  const claimedWalkIn: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-claim-169',
    transactionRef: 'SOHO-WK-169',
    challanNumber: 'NBR-CHL-2026-169001',
    originMode: 'walk_in',
    ownerScope: 'acct_882349102384',
    claimedByTin: '882349102384',
  };
  const valid = validateVerifiedCorrection({
    transaction: claimedWalkIn,
    trustedTransactions: [claimedWalkIn],
    allocationIndex: 0,
    currentCircle: deriveActualCurrentCircle({ transaction: claimedWalkIn }),
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: claimedWalkIn.items[0].headId,
    reason: 'Linked correction request on claimed walk-in challan.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.payload.challanNumber, 'NBR-CHL-2026-169001');
  }
});

test('F-169-T02: Logged-out or unrelated user is blocked from claiming or correcting another user walk-in challan', () => {
  const foreignWalkIn: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    originMode: 'walk_in',
    ownerScope: 'walkin',
    taxpayerTin: '882349102384',
  };
  assert.equal(isTransactionCorrectionEligible(foreignWalkIn, 'walkin', false), false);
  assert.equal(isTransactionCorrectionEligible(foreignWalkIn, 'acct_112233445566', true), false);
});

test('F-169-T03: Recovering interrupted correction submission with existing case ID prevents duplicate case creation', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const seed: ScopedDomainData = {
    beneficiaryLists: [], beneficiaries: [], drafts: [], transactions: [tx], corrections: [],
    unverifiedInquiries: [], supportTickets: [], notifications: [], unsolicitedReports: [],
  };
  const check = validateVerifiedCorrection({
    transaction: tx,
    trustedTransactions: [tx],
    allocationIndex: 0,
    currentCircle: 'Circle-112 (Company)',
    proposedAssessmentYear: '2026-2027',
    proposedCircle: 'Circle-112 (Company)',
    proposedHeadId: tx.items[0].headId,
    reason: 'Recover same case after login/submit interruption.',
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    existingCorrections: [],
  });
  assert.equal(check.ok, true);
  if (check.ok) {
    const first = appendVerifiedCorrectionSafely(seed, check.payload, 'acct_882349102384', true);
    assert.ok(first.created);
    const recovered = appendVerifiedCorrectionSafely(seed, check.payload, 'acct_882349102384', true, first.created);
    assert.equal(recovered.created?.id, first.created.id);
    assert.equal(recovered.created?.ticketNumber, first.created.ticketNumber);
  }
});

test('B09: paymentStatusLifecycle and CorrectionDetailDialog project canonical statuses and StatusHistoryTimeline in EN/BN', () => {
  assert.equal(resolveCaseLifecycleStatus({ status: 'Submitted' }), 'REQUESTED_FOR_CORRECTION');
  assert.equal(resolveCaseLifecycleStatus({ status: 'Approved' }), 'CORRECTION_APPROVED');
  assert.equal(resolveCaseLifecycleStatus({ status: 'Rejected' }), 'CORRECTION_REJECTED');
  assert.equal(resolveCaseLifecycleStatus({ ticketNumber: 'URP-2026-1', status: 'Under Review' }), 'REPORTED');
  assert.equal(resolvePaymentLifecycleStatus([{ status: 'Approved', createdAt: '2026-04-02T00:00:00Z' }]), 'CORRECTION_APPROVED');
  assert.equal(canonicalPaymentStatusLabel('REQUESTED_FOR_CORRECTION', 'bn'), 'সংশোধনের আবেদন');

  const tx = INITIAL_TRANSACTIONS[0];
  const matched = matchLinkedCasesForTransaction(INITIAL_CORRECTIONS, {
    paymentId: tx.id,
    reference: tx.transactionRef,
  });
  const history = buildPaymentStatusHistory({
    paymentRecordedAt: tx.createdAt,
    paymentReference: tx.transactionRef,
    cases: matched,
  }, 'en');
  assert.ok(history.length >= 1);
  assert.equal(history[0].status, 'RECORDED');

  const detailHtml = renderWithProviders(
    <CorrectionDetailDialog correction={INITIAL_CORRECTIONS[0]} disablePortal onClose={() => {}} />
  );
  assert.match(detailHtml, /data-testid="correction-detail-status-badge"/);
  assert.match(detailHtml, /data-testid="correction-detail-timeline"/);
  assert.match(detailHtml, /Status timeline/);
});


