import fs from 'node:fs';
import path from 'node:path';

/**
 * Explicit validated requirement-to-assertion registry included in sourceDigest.
 * Regex discovery alone must NEVER promote a requirement to DIRECT_REQUIREMENT_ASSERTION.
 * Each entry here binds one acceptance.csv row to an individual flat test() assertion
 * matching condition, expectedResult, applicableScope, route, role, fixture, locale, and state.
 */
export const EXPLICIT_DIRECT_REQUIREMENT_ENTRIES = [
  {
    acceptanceId: 'F-001-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Open the existing public homepage at approved desktop/mobile EN/BN; use guest Pay Tax and record lookup, inspect all six approved benefit slots, confirm two excluded sections absent.',
    expectedResult: 'All original six approved benefit links/destinations function, guest payment is accessible, lookup works with permitted record, hidden sections stay hidden and no visual redesign.',
    route: '/ (HomeDesktopLayout & HomeMobileLayout)',
    role: 'guest | public visitor',
    fixture: 'homeCopy.en / homeCopy.bn + INITIAL_TRANSACTIONS (SOHO-2026-98124)',
    locale: 'EN & BN',
    state: 'signedOut initial public homepage',
    testFile: 'src/features/home/home.test.tsx',
    assertionKey: 'F-001-T01: Public Home 2 desktop and mobile EN/BN renders guest Pay Tax, record lookup, all six approved benefits, and hides legacy Home 1/3 sections',
    domain: 'Home2 Carousel, Brand Assets & Reference Lookup',
    matchedBehavior: 'home-benefits-lookup-contract',
    browserScenarios: ['A10-Home2-copy-A06', 'B10-home2-guidance-mobile-backdrop'],
    rationale: 'Dedicated flat test renders HomeDesktopLayout and HomeMobileLayout in both EN and BN, verifies guest Pay Tax / Other Tax / record lookup controls, asserts all six approved benefit slots, confirms legacy Home 1/3 and private dashboard/beneficiary sections stay hidden, and checks permitted lookup.',
  },
  {
    acceptanceId: 'F-001-T02',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Invalid/restricted reference never leaks private status/history; forbidden beneficiary/profile benefits remain absent.',
    expectedResult: 'Invalid/restricted reference never leaks private status/history; forbidden beneficiary/profile benefits remain absent.',
    route: '/ (HomeDesktopLayout & PaymentRecordSearch)',
    role: 'guest | public visitor',
    fixture: 'INITIAL_TRANSACTIONS (SOHO-2026-98124) with unauthenticated and preview contexts',
    locale: 'EN & BN',
    state: 'invalid / unauthorized / preview-restricted lookup & guest homepage',
    testFile: 'src/features/home/home.test.tsx',
    assertionKey: 'F-001-T02: Public Home 2 invalid or restricted record lookup never leaks private status/history and keeps profile benefits hidden from guests',
    domain: 'Home2 Carousel, Brand Assets & Reference Lookup',
    matchedBehavior: 'home-benefits-lookup-boundary',
    browserScenarios: ['A10-Home2-copy-A06', 'B10-home2-guidance-mobile-backdrop'],
    rationale: 'Dedicated flat test asserts evaluateRecordLookup denies unauthenticated and preview lookups without attaching transaction data, classifies invalid/too-short references fail-closed, and confirms private profile/beneficiary benefits do not leak on guest Home 2.',
  },
  {
    acceptanceId: 'F-001-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Reload/search failure preserves exact approved layout and allows retry.',
    expectedResult: 'Reload/search failure preserves exact approved layout and allows retry.',
    route: '/ (BannerContent, PaymentRecordSearch & HomeDesktopLayout)',
    role: 'guest | public visitor',
    fixture: 'homeCopy.en + buildPublishedBackupSlides + INITIAL_TRANSACTIONS',
    locale: 'EN & BN',
    state: 'banner unavailable + lookup service unavailable -> retry & reload',
    testFile: 'src/features/home/home.test.tsx',
    assertionKey: 'F-001-T03: Public Home 2 reload and search/banner failure preserves approved layout and allows retry',
    domain: 'Home2 Carousel, Brand Assets & Reference Lookup',
    matchedBehavior: 'home-reload-search-retry',
    browserScenarios: ['A10-Home2-copy-A06'],
    rationale: 'Dedicated flat test checks unavailable BannerContent fallback and retry trigger, empty search sanitization, lookup service recovery upon retry, and identical layout across reload re-render.',
  },
  {
    acceptanceId: 'US-001-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'From public home complete one guest Tax with Return for confirmed TIN and AY, view original receipt and certificate, then sign into the verified matching account and find that same payment in history',
    expectedResult: 'After a completed guest Tax with Return payment, show one confirmation, receipt and Payment Certificate. The verified account later opens the exact original transaction and both documents.',
    route: '/all-taxes -> /history (ReceiptModal & PaymentCertificateDialog)',
    role: 'guest -> verified matching taxpayer (User1)',
    fixture: 'Head 125 (Sec 173) + User1 (882349102384) walk-in session claim',
    locale: 'EN & BN',
    state: 'completed guest Return submission followed by verified account claim',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-001-T01: Guest Tax with Return completes payment, emits confirmation & Payment Certificate, and opens same payment in verified account history',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'walkin-return-claim-combined-certificate',
    browserScenarios: ['B04-all-tax-walkin', 'B08-ledger-profile-certificates'],
    rationale: 'Tests guest Tax with Return completion through persistIdempotentTransaction, verifies confirmation and Payment Certificate generation (matching transactionRef, challanNumber, and certificateId), then verifies claimWalkInTransactionWithResult populates User1 history with the exact original transaction and certificate.',
  },
  {
    acceptanceId: 'US-001-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Interrupt after guest confirmation; reopen by saved reference and later verified sign-in without duplicating the payment',
    expectedResult: 'Interrupt after guest confirmation; reopen by saved reference and later verified sign-in without duplicating the payment',
    route: '/all-taxes -> /history (Walk-in recovery & claim)',
    role: 'guest -> verified matching taxpayer (User1)',
    fixture: 'Walk-in Tax with Return record (882349102384) + duplicate claim guard',
    locale: 'EN & BN',
    state: 'interrupted after guest confirmation -> reopened & claimed once',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-001-T03: Interrupted guest Tax with Return reopens by saved reference and verified sign-in without duplicating payment',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'walkin-return-claim-recovery',
    browserScenarios: ['B04-all-tax-walkin', 'B08-ledger-profile-certificates'],
    rationale: 'Verifies interrupted guest Tax with Return discovery by verified owner, single-time claim binding, certificate consistency, and duplicate_claim rejection leaving exactly 1 history entry.',
  },
  {
    acceptanceId: 'US-002-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Complete guest Other Tax with at least two eligible heads and different AYs, review line totals, submit once and retrieve one combined receipt/certificate and full history',
    expectedResult: 'All eligible heads, years and beneficiaries are saved under one parent payment and shown on one combined receipt and Payment Certificate. Linked payer history reproduces every line.',
    route: '/all-taxes (Other Tax) -> /history & ReceiptModal',
    role: 'guest | walk-in payer -> verified payer history',
    fixture: 'Heads 121 (Sec 64) + 8 (Sec 50), AYs 2026-2027 & 2025-2026, TINs 882349102384 & 112233445566',
    locale: 'EN & BN',
    state: 'completed multi-head multi-AY multi-beneficiary Other Tax submission',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-002-T01: Guest Other Tax submits multiple eligible heads and AYs as one parent with combined certificate and payer history lines',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'other-tax-combined-allocations-validation',
    browserScenarios: ['B04-all-tax-walkin', 'B06-history-receipts'],
    rationale: 'Builds 3-line multi-head/multi-AY/multi-beneficiary batch, verifies combined total, submits once via persistIdempotentTransaction, checks 1 reconciled combined Payment Certificate with all 3 allocations, and verifies claimed payer history reproduces every line.',
  },
  {
    acceptanceId: 'US-002-T02',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Try duplicate beneficiary/head/AY line and Return head inside mixed batch; reject without losing valid lines',
    expectedResult: 'Try duplicate beneficiary/head/AY line and Return head inside mixed batch; reject without losing valid lines',
    route: '/all-taxes (Stage 1 batch composer)',
    role: 'citizen user (guest | signed-in)',
    fixture: 'Existing 3-line valid Other Tax batch + duplicate & Return candidate lines',
    locale: 'EN & BN',
    state: 'negative line addition rejection preserving existing batch',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-002-T02: Mixed Other Tax batch rejects duplicate beneficiary/head/AY line and Return head without losing valid lines',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'other-tax-duplicate-and-return-rejection',
    browserScenarios: ['B04-all-tax-walkin'],
    rationale: 'Verifies validateCombinedLineAddition rejects both duplicate beneficiary/head/AY and same-taxpayer Return mixing while keeping all valid lines intact.',
  },
  {
    acceptanceId: 'US-002-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Retry the same submitted request after network loss; maintain one parent and all valid lines',
    expectedResult: 'Retry the same submitted request after network loss; maintain one parent and all valid lines',
    route: '/all-taxes (Stage 3 idempotent submit)',
    role: 'guest | walk-in payer',
    fixture: '2-line Other Tax batch + idempotencyKey us002-t03-retry-key + simulated post-write failure',
    locale: 'EN & BN',
    state: 'network loss rollback followed by idempotent retry & replay',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-002-T03: Network-interrupted Other Tax submission retries safely with same idempotencyKey maintaining one parent and all valid lines',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'other-tax-idempotent-retry',
    browserScenarios: ['B04-all-tax-walkin'],
    rationale: 'Simulates transport failure after scoped write inside persistIdempotentTransaction, verifies atomic rollback, then retries and replays with the same idempotencyKey confirming exactly one parent record with all lines.',
  },
  {
    acceptanceId: 'US-005-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction',
    expectedResult: 'Go back from invalid combination, remove prohibited selections and resubmit only one valid exclusive transaction',
    route: '/all-taxes (Stage 1 head selection & clear recovery)',
    role: 'citizen user (guest | signed-in)',
    fixture: 'Taxpayer 882349102384 with conflicting Advance Tax + Return heads',
    locale: 'EN & BN',
    state: 'blocked mixed selection -> cleared -> valid exclusive Return build',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-005-T03: Go back from invalid combination, remove prohibited selections, and resubmit one valid exclusive Tax with Return transaction',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'exclusive-tax-with-return-recovery',
    browserScenarios: ['B04-all-tax-walkin'],
    rationale: 'Directly asserts blocked mixed Return+Other selection via applyBatchHeadSelection, clearing via clearTaxpayerHeadSelections, and valid exclusive Return item rebuild via validateAndBuildTaxItem.',
  },
  {
    acceptanceId: 'US-168-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'In walk-in Other Tax leave payer TIN empty then optionally enter validated 12-digit payer TIN, complete payment and later find it after verified sign-in',
    expectedResult: 'Optional payer TIN: empty is allowed; if supplied, check 12-digit format and TIN match. Store separately from recipient. After account ownership is established at sign-in, show original transaction in payer history; never grant access based on a typed TIN alone.',
    route: '/all-taxes (Stage 3 walk-in optional payer TIN) -> /history',
    role: 'guest | walk-in payer -> verified payer (User1)',
    fixture: 'Payer 882349102384 paying for recipient 112233445566 (head 121)',
    locale: 'EN & BN',
    state: 'blank payer TIN allowed -> confirmed payer TIN stored separately & claimed on sign-in',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on verified sign-in',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'walkin-optional-payer-tin-claim',
    browserScenarios: ['B04-all-tax-walkin', 'B08-ledger-profile-certificates'],
    rationale: 'Tests blank optional payer TIN pass, 12-digit directory match verification, separate payer/beneficiary TIN storage in resolved transaction, and verified sign-in linking into payer history.',
  },
  {
    acceptanceId: 'US-168-T02',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Reject invalid payer TIN but never force it, and do not grant account history by typed TIN alone',
    expectedResult: 'Reject invalid payer TIN but never force it, and do not grant account history by typed TIN alone',
    route: '/all-taxes (Stage 3 walk-in optional payer TIN validation)',
    role: 'guest | walk-in payer',
    fixture: 'Unknown TIN 999999999999 vs blank vs unauthenticated TIN 882349102384',
    locale: 'EN & BN',
    state: 'invalid payer TIN error + unauthenticated storage isolation',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'walkin-optional-payer-tin-negative',
    browserScenarios: ['B04-all-tax-walkin'],
    rationale: 'Asserts unknown/unconfirmed payer TIN fails directory/account lookup and Stage 3 validation while blank remains permitted and resolveAccountStorageScope(false, ...) never opens account scope.',
  },
  {
    acceptanceId: 'US-168-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Recover payer TIN lookup failure and continue permitted walk-in; later authenticated claim only',
    expectedResult: 'Recover payer TIN lookup failure and continue permitted walk-in; later authenticated claim only',
    route: '/all-taxes (Stage 3 lookup recovery) -> verified sign-in claim',
    role: 'guest | walk-in payer -> verified payer',
    fixture: 'Failed lookup 999999999999 cleared to valid walk-in, then claimed only by verified owner 882349102384',
    locale: 'EN & BN',
    state: 'failed lookup cleared -> walk-in continues -> owner-only claim',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'walkin-optional-payer-tin-recovery',
    browserScenarios: ['B04-all-tax-walkin', 'B08-ledger-profile-certificates'],
    rationale: 'Verifies Stage 3 error clears when failing optional payer TIN is removed, blocks claim by mismatched account 556677889900, and permits verified owner claim.',
  },
  {
    acceptanceId: 'F-167-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'In walk-in Other Tax leave payer TIN empty then optionally enter validated 12-digit payer TIN, complete payment and later find it after verified sign-in.',
    expectedResult: 'Optional walk-in payer TIN: search and confirm a match, then link the recorded payment to the payer’s verified account history',
    route: '/all-taxes (Stage 3 walk-in optional payer TIN) -> /history',
    role: 'guest | walk-in payer -> verified payer (User1)',
    fixture: 'Payer 882349102384 paying for recipient 112233445566 (head 121)',
    locale: 'EN & BN',
    state: 'blank payer TIN allowed -> confirmed payer TIN stored separately & claimed on sign-in',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on verified sign-in',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'walkin-optional-payer-tin-claim',
    browserScenarios: ['B04-all-tax-walkin', 'B08-ledger-profile-certificates'],
    rationale: 'F-167-T01 is the feature-level pair of US-168-T01 verifying optional walk-in payer TIN confirmation, separate storage from recipient TIN, and linking into verified payer history.',
  },
  {
    acceptanceId: 'F-167-T02',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Reject invalid payer TIN but never force it, and do not grant account history by typed TIN alone.',
    expectedResult: 'Reject invalid payer TIN but never force it, and do not grant account history by typed TIN alone',
    route: '/all-taxes (Stage 3 walk-in optional payer TIN validation)',
    role: 'guest | walk-in payer',
    fixture: 'Unknown TIN 999999999999 vs blank vs unauthenticated TIN 882349102384',
    locale: 'EN & BN',
    state: 'invalid payer TIN error + unauthenticated storage isolation',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'walkin-optional-payer-tin-negative',
    browserScenarios: ['B04-all-tax-walkin'],
    rationale: 'F-167-T02 is the feature-level pair of US-168-T02 enforcing non-mandatory optional payer TIN validation and blocking account access by typed TIN alone.',
  },
  {
    acceptanceId: 'F-167-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Recover payer TIN lookup failure and continue permitted walk-in; later authenticated claim only.',
    expectedResult: 'Recover payer TIN lookup failure and continue permitted walk-in; later authenticated claim only',
    route: '/all-taxes (Stage 3 lookup recovery) -> verified sign-in claim',
    role: 'guest | walk-in payer -> verified payer',
    fixture: 'Failed lookup 999999999999 cleared to valid walk-in, then claimed only by verified owner 882349102384',
    locale: 'EN & BN',
    state: 'failed lookup cleared -> walk-in continues -> owner-only claim',
    testFile: 'src/features/payments/payments.test.tsx',
    assertionKey: 'US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in',
    domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)',
    matchedBehavior: 'walkin-optional-payer-tin-recovery',
    browserScenarios: ['B04-all-tax-walkin', 'B08-ledger-profile-certificates'],
    rationale: 'F-167-T03 is the feature-level pair of US-168-T03 verifying failed lookup recovery and owner-authenticated claim restriction.',
  },
  {
    acceptanceId: 'F-098-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'From taxpayer dashboard compare self-paid, paid-for-others and received totals with original parent and own allocations.',
    expectedResult: 'Recorded payment totals and breakdowns',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Combined multi-recipient payer transaction + separate received entry for 882349102384',
    locale: 'EN & BN',
    state: 'ready populated dashboard metrics',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'F-098-T01: Taxpayer dashboard compares self-paid, paid-for-others and received totals against source allocations',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-self-others-received-totals',
    browserScenarios: ['A02-A06-inner-shell-320-1280', 'B05-auth-otp-notices'],
    rationale: 'Directly asserts self-paid, paid-for-others, and received totals reconcile against exact allocation lines.',
  },
  {
    acceptanceId: 'F-098-T02',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Combined parent total must not be counted once per recipient or both paid and received in one category.',
    expectedResult: 'Combined parent total must not be counted once per recipient or both paid and received in one category',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: '3-line combined parent transaction + received allocation for 882349102384',
    locale: 'EN & BN',
    state: 'no parent duplication or paid/received merge',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'F-098-T02: Combined parent transaction is never counted once per recipient or merged with received totals',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-no-parent-double-count',
    browserScenarios: ['B05-auth-otp-notices', 'B06-history-receipts'],
    rationale: 'Directly asserts combined parent total equals selfPaid + paidForOthers and stays separated from receivedTotal.',
  },
  {
    acceptanceId: 'F-098-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Switch date/head filters and recalc without double count.',
    expectedResult: 'Switch date/head filters and recalc without double count',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Multi-AY transactions (2026-2027 & 2025-2026) for 882349102384',
    locale: 'EN & BN',
    state: 'AY switch recalculation',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'F-098-T03: Switching assessment year recalculates payer and received metrics cleanly without double counting',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-ay-switch-recalculation',
    browserScenarios: ['B05-auth-otp-notices'],
    rationale: 'Directly asserts switching AY updates totalPaid, selfPaid, paidForOthers, and receivedTotal without double counting.',
  },
  {
    acceptanceId: 'US-128-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Inspect dashboard metric cards showing Completed Payments, Saved Drafts and Correction Requests, then open each list',
    expectedResult: 'Replace Failed, Pending, Unmatched and Requests in that dashboard area; show a separate Correction Requests section with the correct account-specific data.',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Populated account dashboard KPI triad',
    locale: 'EN & BN',
    state: 'approved three KPI cards rendered',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-approved-kpi-triad',
    browserScenarios: ['A02-A06-inner-shell-320-1280', 'B07-beneficiaries-drafts-corrections'],
    rationale: 'Directly verifies the approved Completed Payments, Saved Drafts, and Correction Requests card labels.',
  },
  {
    acceptanceId: 'F-099-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Open signed-in dashboard and inspect exactly Completed Payments, Saved Drafts and Correction Requests with correct drill-down.',
    expectedResult: 'Approved three cards, sourced amounts and existing drafts visible; no unauthorized replacement.',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Populated account dashboard KPI triad',
    locale: 'EN & BN',
    state: 'approved three KPI cards rendered',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'US-128-T01 / F-099-T01: Signed-in dashboard shows Completed Payments, Saved Drafts, and Correction Requests triad',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-approved-kpi-triad',
    browserScenarios: ['A02-A06-inner-shell-320-1280', 'B07-beneficiaries-drafts-corrections'],
    rationale: 'Feature-level pair of US-128-T01 verifying approved triad labels and absence of unauthorized status cards.',
  },
  {
    acceptanceId: 'US-128-T02',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'No Failed/Pending/Unmatched substitution or count from nonexistent records',
    expectedResult: 'No Failed/Pending/Unmatched substitution or count from nonexistent records',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Error-state DashboardMetrics with retry callback',
    locale: 'EN & BN',
    state: 'error state renders em-dash and retry without fake zeros',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-no-error-to-zero-fabrication',
    browserScenarios: ['B05-auth-otp-notices'],
    rationale: 'Directly asserts error loadState suppresses fake zero badges and renders em-dash plus Retry control.',
  },
  {
    acceptanceId: 'F-099-T02',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'No fabricated status counts or missing owned saved drafts.',
    expectedResult: 'No fabricated status counts or missing owned saved drafts.',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Error-state DashboardMetrics with retry callback',
    locale: 'EN & BN',
    state: 'error state suppresses fake zero counts',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'US-128-T02 / F-099-T02: Dashboard KPI cards never fabricate counts or convert load errors to zeros',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-no-error-to-zero-fabrication',
    browserScenarios: ['B05-auth-otp-notices'],
    rationale: 'Feature-level pair of US-128-T02 ensuring failed dashboard loads never fabricate zero counts.',
  },
  {
    acceptanceId: 'US-128-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Return from each detailed view, refetch and preserve correct three cards',
    expectedResult: 'Return from each detailed view, refetch and preserve correct three cards',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Dashboard child panels in error and unlinked states with retry',
    locale: 'EN & BN',
    state: 'explicit error recovery across all dashboard panels',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-error-recovery-panels',
    browserScenarios: ['B05-auth-otp-notices', 'B07-beneficiaries-drafts-corrections'],
    rationale: 'Directly asserts honest error/unlinked messaging and retry recovery across every dashboard panel.',
  },
  {
    acceptanceId: 'F-099-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Reload partial source error and maintain already valid cards.',
    expectedResult: 'Reload partial source error and maintain already valid cards.',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Dashboard child panels in error and unlinked states with retry',
    locale: 'EN & BN',
    state: 'explicit error recovery across all dashboard panels',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'US-128-T03 / F-099-T03: Dashboard error recovery preserves Retry controls across Hero, Recipients, Journey, Follow-ups and Service Records',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-error-recovery-panels',
    browserScenarios: ['B05-auth-otp-notices', 'B07-beneficiaries-drafts-corrections'],
    rationale: 'Feature-level pair of US-128-T03 ensuring error recovery panels do not misreport empty states.',
  },
  {
    acceptanceId: 'F-100-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'On signed-in dashboard switch assessment year and service filters; compare each filtered count and amount with owned source allocations and unchanged dashboard components.',
    expectedResult: 'Year and service filter',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Combined multi-service transaction for 882349102384',
    locale: 'EN & BN',
    state: 'service breakdown and top beneficiaries projected by AY',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'F-100-T01: Dashboard projections recalculate accurately by assessment year and service category',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-service-breakdown-projection',
    browserScenarios: ['B05-auth-otp-notices'],
    rationale: 'Directly verifies service breakdown totals, counts, and top beneficiaries reconcile against owned AY allocations.',
  },
  {
    acceptanceId: 'F-100-T02',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'With unavailable external integration, hide its entire conditional row; do not invent zero payment/liable balance.',
    expectedResult: 'With unavailable external integration, hide its entire conditional row; do not invent zero payment/liable balance',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'V1 publishable backend config absent, secret-keyed, unlinked, unauthorized, error, and ready responses',
    locale: 'EN & BN',
    state: 'fail-closed connected adapter with explicit disabled/unlinked/unauthorized/error states',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'v1-backend-read-fail-closed',
    browserScenarios: ['B05-auth-otp-notices', 'B09-account-isolation-notice-deferral'],
    rationale: 'Directly asserts connected V1 read adapter fails closed when unavailable and never fabricates zero balances.',
  },
  {
    acceptanceId: 'F-100-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Reload after partial/failed external fetch and recover correct layout and existing account cards.',
    expectedResult: 'Reload after partial/failed external fetch and recover correct layout and existing account cards',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'V1 connected read adapter transitioning across error, unlinked, unauthorized, and verified ready states',
    locale: 'EN & BN',
    state: 'adapter recovery to verified ready state',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'F-100-T02 / F-100-T03: Connected V1 backend config fails closed when absent or secret-keyed, and handles unlinked/unauthorized/error states without fake zeros',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'v1-backend-read-recovery',
    browserScenarios: ['B05-auth-otp-notices', 'B09-account-isolation-notice-deferral'],
    rationale: 'Directly verifies V1 connected read adapter handles HTTP 500, 401, P0001 unlinked, and valid verified ready reloads.',
  },
  {
    acceptanceId: 'F-101-T01',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Filter dashboard spending for client/family/friends/other tags by date/AY and inspect matching payer-owned payments.',
    expectedResult: 'Amounts sum only actual payer-owned allocation lines under correct tags, without parent duplication.',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Combined transaction paid to Spouse (Family) and Clients beneficiaries + foreign account tx',
    locale: 'EN & BN',
    state: 'relationship breakdown summed from payer allocations',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-relationship-spending-breakdown',
    browserScenarios: ['B05-auth-otp-notices', 'B07-beneficiaries-drafts-corrections'],
    rationale: 'Directly asserts relationship-tag breakdown sums exact payer-owned allocation amounts by tag.',
  },
  {
    acceptanceId: 'F-101-T02',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'No other account payments or double counted full combined parent in tag group.',
    expectedResult: 'No other account payments or double counted full combined parent in tag group.',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'Combined transaction + foreign ownerScope transaction',
    locale: 'EN & BN',
    state: 'foreign scope excluded and parent never duplicated',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-relationship-spending-isolation',
    browserScenarios: ['B09-account-isolation-notice-deferral'],
    rationale: 'Directly asserts foreign ownerScope transactions are excluded and combined parent totals are not double counted.',
  },
  {
    acceptanceId: 'F-101-T03',
    applicableScope: 'VERIFIED_UI_PROTOTYPE',
    condition: 'Change date/year/tag and refresh; stable correct group sums.',
    expectedResult: 'Change date/year/tag and refresh; stable correct group sums.',
    route: '/dashboard',
    role: 'signed-in taxpayer',
    fixture: 'AY switch between 2026-2027 and 2025-2026',
    locale: 'EN & BN',
    state: 'relationship breakdown updates stably across AY changes',
    testFile: 'src/features/dashboard/dashboardShellParity.test.tsx',
    assertionKey: 'F-101-T01 / F-101-T02 / F-101-T03: Relationship spending breakdown sums payer-owned allocations without parent duplication or cross-account leakage',
    domain: 'Dashboard & Overview Analytics',
    matchedBehavior: 'dashboard-relationship-ay-refresh',
    browserScenarios: ['B05-auth-otp-notices'],
    rationale: 'Directly asserts switching AY recalculates relationship-tag breakdown deterministically without leakage.',
  },
];

export const EXPLICIT_DIRECT_REQUIREMENT_REGISTRY = new Map(
  EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.map((entry) => [entry.acceptanceId, entry])
);

const ALLOWED_DIRECT_LOCALE_PATTERN = /^(?:EN|BN|EN & BN|BN & EN)$/;
const COARSE_LOOP_PREFIX = /^ACC-/;

/**
 * Validates every explicit direct requirement mapping against acceptance.csv and test files on disk.
 * Ensures no coarse multi-row loop test, no missing field, and exact condition/expectedResult parity.
 */
export function validateDirectRequirementRegistry(
  registry = EXPLICIT_DIRECT_REQUIREMENT_REGISTRY,
  acceptanceRowsById = new Map(),
  rootDir = process.cwd()
) {
  if (!(registry instanceof Map) || registry.size === 0) {
    throw new Error('Explicit direct requirement registry must be a non-empty Map.');
  }
  const seenIds = new Set();
  const titleCache = new Map();

  for (const [keyId, entry] of registry.entries()) {
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Invalid registry entry object for '${String(keyId)}'.`);
    }
    if (entry.acceptanceId !== keyId) {
      throw new Error(`Registry key '${keyId}' does not match entry.acceptanceId '${entry.acceptanceId}'.`);
    }
    if (seenIds.has(entry.acceptanceId)) {
      throw new Error(`Duplicate direct requirement registry entry: ${entry.acceptanceId}`);
    }
    seenIds.add(entry.acceptanceId);

    const csvRow = acceptanceRowsById.get(entry.acceptanceId);
    if (!csvRow) {
      throw new Error(`Registry references unknown acceptance_id '${entry.acceptanceId}'.`);
    }
    if (entry.applicableScope !== 'VERIFIED_UI_PROTOTYPE' || csvRow.status !== 'VERIFIED_UI_PROTOTYPE') {
      throw new Error(`Direct registry entry '${entry.acceptanceId}' must have scope VERIFIED_UI_PROTOTYPE.`);
    }
    if (entry.condition !== csvRow.condition) {
      throw new Error(`Registry condition mismatch for '${entry.acceptanceId}' vs acceptance.csv.`);
    }
    if (entry.expectedResult !== csvRow.expectedResult) {
      throw new Error(`Registry expectedResult mismatch for '${entry.acceptanceId}' vs acceptance.csv.`);
    }
    for (const field of ['route', 'role', 'fixture', 'state', 'domain', 'matchedBehavior', 'testFile', 'assertionKey', 'rationale']) {
      if (typeof entry[field] !== 'string' || entry[field].trim().length === 0) {
        throw new Error(`Registry entry '${entry.acceptanceId}' missing required field '${field}'.`);
      }
    }
    if (entry.rationale.trim().length < 24) {
      throw new Error(`Registry entry '${entry.acceptanceId}' requires substantive rationale (>= 24 chars).`);
    }
    if (!ALLOWED_DIRECT_LOCALE_PATTERN.test(entry.locale)) {
      throw new Error(`Registry entry '${entry.acceptanceId}' has invalid locale '${entry.locale}'.`);
    }
    if (entry.testFile.startsWith('src/features/acceptance/') || COARSE_LOOP_PREFIX.test(entry.assertionKey)) {
      throw new Error(`Direct registry entry '${entry.acceptanceId}' cannot point to a coarse multi-row ACC-* loop suite.`);
    }
    if (!Array.isArray(entry.browserScenarios) || entry.browserScenarios.length === 0) {
      throw new Error(`Registry entry '${entry.acceptanceId}' must specify at least one browserScenario.`);
    }

    const absFile = path.join(rootDir, entry.testFile);
    if (!fs.existsSync(absFile)) {
      throw new Error(`Registry testFile does not exist on disk for '${entry.acceptanceId}': ${entry.testFile}`);
    }
    let titles = titleCache.get(entry.testFile);
    if (!titles) {
      const src = fs.readFileSync(absFile, 'utf8');
      titles = new Set([...src.matchAll(/test\(\s*([`'"])([\s\S]*?)\1\s*,/g)].map((m) => m[2].replace(/\s+/g, ' ').trim()));
      titleCache.set(entry.testFile, titles);
    }
    if (!titles.has(entry.assertionKey)) {
      throw new Error(`Registry assertionKey '${entry.assertionKey}' not found in ${entry.testFile} for '${entry.acceptanceId}'.`);
    }
  }
  return registry;
}
