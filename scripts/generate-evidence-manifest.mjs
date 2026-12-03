import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ACCEPTANCE_CSV = path.join(ROOT, 'docs/requirements/acceptance.csv');
const FEATURES_CSV = path.join(ROOT, 'docs/requirements/features.csv');
const STORIES_CSV = path.join(ROOT, 'docs/requirements/stories.csv');
const RECEIPT_RECONCILIATION_JSON = path.join(ROOT, 'docs/requirements/receipt-reconciliation.json');
const DEFAULT_REVIEWER_JSON = path.join(ROOT, 'docs/requirements/independent-review.json');
const OUTPUT_JSON = path.join(ROOT, 'docs/requirements/evidence-manifest.json');

function parseCliArgs(argv) {
  const opts = { check: false, sourceSha: null, ciRun: null, ciJob: null, testReport: null, browserReport: null, reviewerFile: DEFAULT_REVIEWER_JSON, outPath: OUTPUT_JSON };
  for (const arg of argv) {
    if (arg === '--check') opts.check = true;
    else if (arg.startsWith('--source-sha=')) opts.sourceSha = arg.slice('--source-sha='.length) || null;
    else if (arg.startsWith('--ci-run=')) opts.ciRun = arg.slice('--ci-run='.length) || null;
    else if (arg.startsWith('--ci-job=')) opts.ciJob = arg.slice('--ci-job='.length) || null;
    else if (arg.startsWith('--test-report=')) opts.testReport = path.resolve(ROOT, arg.slice('--test-report='.length));
    else if (arg.startsWith('--browser-report=')) opts.browserReport = path.resolve(ROOT, arg.slice('--browser-report='.length));
    else if (arg.startsWith('--reviewer-file=')) opts.reviewerFile = path.resolve(ROOT, arg.slice('--reviewer-file='.length));
    else if (arg.startsWith('--out=')) opts.outPath = path.resolve(ROOT, arg.slice('--out='.length));
    else throw new Error(`Unknown CLI option: ${arg}`);
  }
  return opts;
}

function parseCsvRows(filePath) {
  const lines = fs.readFileSync(filePath, 'utf8').trim().split(/\r?\n/);
  const rows = lines.map((line) => {
    const cols = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cols.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur);
    return cols;
  });
  return { header: rows[0], data: rows.slice(1) };
}

const testNameCache = new Map();
function verifyTestSuiteRefs(suiteRefs) {
  for (const ref of suiteRefs) {
    const absPath = path.join(ROOT, ref.file);
    if (!fs.existsSync(absPath)) {
      throw new Error(`Mapped test file does not exist on disk: ${ref.file}`);
    }
    let titles = testNameCache.get(ref.file);
    if (!titles) {
      const src = fs.readFileSync(absPath, 'utf8');
      titles = new Set([...src.matchAll(/test\(\s*([`'"])([\s\S]*?)\1\s*,/g)].map((m) => m[2].replace(/\s+/g, ' ').trim()));
      testNameCache.set(ref.file, titles);
    }
    if (!Array.isArray(ref.testNames) || ref.testNames.length === 0) {
      throw new Error(`Mapped test file ${ref.file} must specify at least one verified test name.`);
    }
    for (const testName of ref.testNames) {
      if (!titles.has(testName)) {
        throw new Error(`Mapped test '${testName}' was not found inside ${ref.file}`);
      }
    }
  }
  return suiteRefs;
}

const S = {
  buttonsA01: { file: 'src/design-system/buttons/buttons.test.tsx', testNames: ['A01: Authoritative design tokens, CSS variables, WCAG contrast, and zero color drift across src/'] },
  buttonsA06: { file: 'src/design-system/buttons/buttons.test.tsx', testNames: ['A06: Typography tokens enforce readable >=14px scale, Poppins/Noto Sans Bengali font stack, and documented compact exceptions'] },
  buttonsA11: { file: 'src/design-system/buttons/buttons.test.tsx', testNames: ['A11: Proven legacy cleanup removes public/assets/aistudio, dead modal branches, and unreferenced public files while preserving active assets'] },
  buttonsKeyboard: { file: 'src/design-system/buttons/buttons.test.tsx', testNames: ['Disabled link handlers block mouse clicks and Enter/Space keyboard activation', 'AppIconButton, AppCardButton, and preview policy enforce accessibility and restricted actions'] },
  formsSelection: { file: 'src/design-system/forms/forms.test.tsx', testNames: ['AppTinInput, AppTinLookupField, and AppTinResultCard enforce Cycle 07 masking, reveal defaults, and helper associations', 'Scoped publicCapability policy replaces broad preview bypasses'] },
  tablesPagination: { file: 'src/design-system/tables/tables.test.tsx', testNames: ['AppTable renders loading, error, empty, EN and BN pagination states correctly'] },
  datesFilter: { file: 'src/design-system/dates/dates.test.tsx', testNames: ['History date range filtering matches pinned original paymentDateFilter.ts with unfiltered no-bounds and rejects malformed dates'] },
  modalsDrafts: { file: 'src/design-system/modals/modals.test.tsx', testNames: ['DirtyCloseBanner renders Save Draft / Discard / Cancel for signed-in flows and Discard / Cancel for guests', 'SharedPayTaxProgressiveModal enforces V1 720px/1160px/760px/1000px geometry, plain subtitle without pill, and docked footerActions'] },
  paymentEntry: { file: 'src/components/payments/paymentEntry.test.tsx', testNames: ['A03 PaymentAccessStep embeds V1 bilingual Login / OR / Walk-in Payment without 2-card detour for All Tax, Travel Tax, Gift Tax, and Other Tax', 'A03 previewLockBody disables modal body and footer controls while keeping header Back and Close enabled'] },
  homeBanner: { file: 'src/features/home/home.test.tsx', testNames: ['Home 2 design tokens and layout metrics match approved specification', 'Home 2 dual-logo header renders exact NBR artwork, taxpay_site_logo CMS mapping, 2-button desktop header, and footer links', 'record lookup distinguishes invalid input, service unavailability, unauthorized, and matches'] },
  homeShell: { file: 'src/features/home/home.test.tsx', testNames: ['Home 2 desktop and mobile SSR markup matches EN/BN copy and excludes Home 1 / Home 3 and includes floating Help', 'A02: CitizenShellLayout & shared shell primitives enforce single <main>, inert modal backdrop, and unified brand/controls', 'PR #1171: Home 2 header/footer logos, inner Navbar/Footer brand links, and AppErrorBoundary all anchor to Homepage 2'] },
  paymentsCore: { file: 'src/features/payments/payments.test.tsx', testNames: ['allTaxCatalogue, allTaxLogic & row engine enforce exact 170/168 V1 heads, 7-group order, blocked #5/#150, empty signed-in seed, max 5 frequent heads, Return AY, scope & Stage 3 rules', 'US-133 Pay Again AY rules, US-181 multiline EN/BN remarks end-to-end rendering, and F-079/F-080 draft revision conflict control'] },
  paymentsSync: { file: 'src/features/payments/payments.test.tsx', testNames: ['A13 & V1 #1186: persistIdempotentTransaction syncs to shared disconnectedDemoRepository with owner isolation, recipient projection, and fail-closed preview/corrupt guards'] },
  paymentsStages: { file: 'src/features/payments/payments.test.tsx', testNames: ['AllTax, Gift Tax, and Travel Tax 3 stages render cleanly with shared channel/result/receipt components', 'Execution 08: Walk-in Save Draft prohibition, Draft revision conflict, Pay Again no-duplicate clone & single-flight submit lock'] },
  giftTax: { file: 'src/features/gift-tax/giftTax.test.tsx', testNames: ['Gift Tax progressive brackets, decimal paisa precision, distinct TINs, grouped relationships, and Undo guard (G6)', 'Gift Tax V1 Parity: AY projection, verified Zone/Circle vs Not verified, Role/Claim Exemption, collapsible slabs & R05 receipt rules'] },
  travelTax: { file: 'src/features/travel-tax/travelTax.test.tsx', testNames: ['F-145 & F-146: Land retains 16 searchable bilingual ports, Water uses free-text port without tax-zone inference, and mode switching clears incompatible ports', 'F-041, F-042, F-144, F-147..F-149: Guest/Signed-in access, BD lookup/unknown rejection, foreign fields, destination/date, and Water draft/reuse recovery', 'F-043 & F-160..F-163: Multi-passenger Receipt/Certificate/PDF (EN/BN), OTC Pending honesty, recovery without raw passports, draft overwrite, and Pay Again'] },
  beneficiaries: { file: 'src/features/beneficiaries/beneficiaries.test.tsx', testNames: ['beneficiaryLogic allows optional name, requires 12-digit TIN + relationship, Others 1-80 chars, and BN errors', 'domainMutations support safe list deletion transfer, bulk move, and bulk delete', 'US-013/052/053/125 & US-101/122: BeneficiariesToolbar, Edit-Delete dialog, AllTax list filter, and Dashboard metrics/isolation render cleanly'] },
  beneficiariesTimeline: { file: 'src/features/beneficiaries/beneficiaries.test.tsx', testNames: ['getBeneficiaryTimelineEntries enforces ownerScope isolation, metadata, and item-level allocation sums'] },
  history: { file: 'src/features/history/history.test.tsx', testNames: ['F-066 collectReceivedPaymentEntries enforces Completed-only recipient redaction, metadata allowlist, and cross-payer isolation', 'F-074: Full filtered history export exports all matching rows beyond page limit with CSV formula sanitization', 'F-065: History filters support tax head, AY, beneficiary, relationship/tag (standard & custom), status, date range, and search'] },
  activity: { file: 'src/features/history/history.test.tsx', testNames: ['F-086 & F-087: Unified Activity aggregates chronological self/other/received/correction/report/event rows without leaks or duplicates', 'F-094: Unsolicited payment reporting validates, prevents active duplicates, emits notification, and renders UI follow-up'] },
  profile: { file: 'src/features/profile/profile.test.tsx', testNames: ['PROFILE_24_FIELD_MANIFEST matches exact 24 unique keys, Previous TIN first, and certificate sources', 'resolveTaxpayerProfile blocks signed-out access and isolates unlinked secondary accounts'] },
  certificates: { file: 'src/features/certificates/certificates.test.tsx', testNames: ['buildPaymentCertificateRecord emits 1 combined certificate bound to tx originMode, ownerScope & reconciled total', 'ReceiptModal renders universal certificate directly for eligible payments and preserves non-certificate states', 'certificate reconciliation sums individually rounded paisa and rejects unsafe amounts'] },
  account: { file: 'src/features/account/account.test.tsx', testNames: ['lookupTinIdentity fails closed on unknown TINs and restores * and @****.*** masks', 'resolveAccountStorageScope isolates signed-in users and walk-in session completely', 'All 30 demo accounts have strictly unique TINs/IDs/contacts, distinct scopes, and fail-closed cross-account profile isolation', 'OTP challenge state machine enforces 750ms timings, single-flight lock, stale timer cancellation, and preview gate'] },
  corrections: { file: 'src/features/corrections/corrections.test.tsx', testNames: ['Verified challan correction safeguards: trusted records, derived circle, explicit allocation, duplicate & ledger immutability', 'Execution 08: Corrections vs Unsolicited Reports remain strictly separated and Citizen readback renders Approved/Rejected statuses cleanly'] },
  notifications: { file: 'src/shared/notifications.test.tsx', testNames: ['F-081..F-085 & F-087: reconcileScopedNotifications, recipient allocation bounds, first-login queue, and filters work cleanly', 'N05: reconcileScopedNotifications deduplicates reference aliases, preserves stable IDs and readAt, updates content, survives repeated reloads, and isolates scopes'] },
  support: { file: 'src/features/support/supportGuidance.test.tsx', testNames: ['F-139 & F-143: All 11 bilingual user guides have complete sections, valid routes, and fixed metadata', 'F-140: Searchable categorized FAQ & Glossary cover all core terms with resettable no-match support', 'F-141 & F-142: Verified contacts/URLs only and explicit non-settlement prototype disclosures'] },
};

const AUDIT_FINDINGS = [
  { auditId: 'A01', title: 'Authoritative design tokens & split visual identity (#2C5EAD/#1E4484/#1B427D/#5CA8D8 + WCAG contrast)', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA01]), browserScenarios: ['A01-tokens-contrast'] } },
  { auditId: 'A02', title: 'Shared application shell, single-landmark modal framing, brand return & 320-1280px overflow-free layout', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.homeShell, S.tablesPagination]), browserScenarios: ['A02-A06-inner-shell-320-1280'] } },
  { auditId: 'A03', title: 'Unified payment entry, real inert Home2 modal backdrop, embedded OTP/Walk-in, owner isolation & preview-safe Back', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.paymentEntry, S.account]), browserScenarios: ['A03-A13-A14-browser-gate'], smokeSuite: 'scripts/pages-smoke.cjs' } },
  { auditId: 'A04', title: 'Travel Tax shared modal, channel & combined certificate flow', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.travelTax, S.paymentsStages]), browserScenarios: ['A03-A13-A14-browser-gate'] } },
  { auditId: 'A05', title: 'Shared modal foundation (AppDialog, AppBottomSheet, OtherTaxDialog header Back & service accents)', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.modalsDrafts, S.paymentEntry]), browserScenarios: ['A03-A13-A14-browser-gate'] } },
  { auditId: 'A06', title: 'Computed typography & 14px minimum floor across desktop/mobile EN/BN with authoritative typographyExceptions.json registry', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA06]), browserScenarios: ['A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06'] } },
  { auditId: 'A07', title: 'Mobile pagination on UnifiedPaymentTable', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.history, S.tablesPagination]), browserScenarios: ['A03-A13-A14-browser-gate'] } },
  { auditId: 'A08', title: 'Shared ledger table foundation (AppLedgerTableShell + 6-column financial ledger + row Details)', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.history]), browserScenarios: ['A03-A13-A14-browser-gate'] } },
  { auditId: 'A09', title: 'Safe returnTo query parameter allowlist', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.account]), browserScenarios: ['A03-A13-A14-browser-gate'] } },
  { auditId: 'A10', title: 'Bilingual EN/BN Login/Logout terminology & V1 sentence-case Home2 card titles', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.account, S.homeShell]), browserScenarios: ['A10-Home2-copy-A06'] } },
  { auditId: 'A11', title: 'Legacy dead-code cleanup, arch:check <=200 lines & dist hygiene', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA11]), browserScenarios: ['A02-A06-inner-shell-320-1280'], smokeSuite: 'scripts/pages-smoke.cjs' } },
  { auditId: 'A12', title: 'Machine-readable acceptance evidence manifest, 60-row receipt reconciliation & independent review ledger', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA01]), browserScenarios: ['A01-tokens-contrast', 'A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06', 'A03-A13-A14-browser-gate'], generator: 'scripts/generate-evidence-manifest.mjs' } },
  { auditId: 'A13', title: 'V1 bb26faf2 / #1187 parity, surgical cross-store rollback/recovery journal & immutable historical fields', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.paymentsSync, S.account]), browserScenarios: ['A03-A13-A14-browser-gate'] } },
  { auditId: 'A14', title: 'Approved read-only PUBLIC_PREVIEW restrictions preserved intentionally', disposition: 'PRESERVED_RESTRICTION', mappedTests: { unitTests: verifyTestSuiteRefs([S.paymentEntry, S.formsSelection]), browserScenarios: ['A03-A13-A14-browser-gate'], smokeSuite: 'scripts/pages-smoke.cjs' } },
  { auditId: 'A15', title: 'Font stack consolidated to Poppins + Noto Sans Bengali only', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA06]), browserScenarios: ['A02-A06-inner-shell-320-1280'] } },
];

function resolveParentEvidence(parentId, featuresById, storiesById) {
  const fMeta = featuresById.get(parentId);
  const sMeta = storiesById.get(parentId);
  const featureHint = parentId.startsWith('F-') ? parentId : sMeta?.linkedFeatures[0] || '';
  const slice = fMeta?.v2Slice || featuresById.get(featureHint)?.v2Slice || '';
  const moduleName = sMeta?.module || '';

  if (['F-002', 'F-139', 'F-140', 'F-141', 'F-142', 'F-143'].includes(parentId) || ['US-056', 'US-057', 'US-136', 'US-137', 'US-138', 'US-139', 'US-140'].includes(parentId)) {
    return { domain: 'Public Guidance, FAQ, Legal & Support', testSuites: [S.support], browserScenarios: ['A02-A06-inner-shell-320-1280'] };
  }
  if (['F-122', 'F-123'].includes(parentId) || ['US-058', 'US-108', 'US-113'].includes(parentId)) {
    return { domain: 'Responsive Shell, Keyboard Accessibility & Typography', testSuites: [S.homeShell, S.buttonsA06, S.buttonsKeyboard], browserScenarios: ['A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06'] };
  }
  if (parentId.startsWith('US-HOME') || slice === 'F-13' || moduleName === 'Homepage & payment record search') {
    return { domain: 'Home2 Carousel, Brand Assets & Reference Lookup', testSuites: [S.homeBanner, S.homeShell], browserScenarios: ['A10-Home2-copy-A06'] };
  }
  if (slice === 'F-22' || moduleName.startsWith('Travel Tax')) {
    return { domain: 'Travel Tax', testSuites: [S.travelTax, S.paymentsStages], browserScenarios: ['A03-A13-A14-browser-gate'] };
  }
  if (slice === 'F-20' || moduleName === 'Receipts, certificates and ledger') {
    return { domain: 'Combined Payment Certificates & Challan Lookup', testSuites: [S.certificates, S.homeBanner], browserScenarios: ['A02-A06-inner-shell-320-1280', 'A03-A13-A14-browser-gate'] };
  }
  if (parentId === 'F-166' || parentId === 'US-167') {
    return { domain: 'Taxpayer Profile (24 Fields & Masking)', testSuites: [S.profile, S.account], browserScenarios: ['A02-A06-inner-shell-320-1280'] };
  }
  if (slice === 'F-01' || moduleName === 'Sign-in and taxpayer profile' || parentId === 'US-042' || parentId === 'US-043' || parentId === 'US-102' || parentId === 'F-124') {
    return { domain: 'Account Session, OTP Login & Owner Isolation', testSuites: [S.account, S.paymentEntry, S.profile], browserScenarios: ['A03-A13-A14-browser-gate'] };
  }
  if (slice === 'F-09' || moduleName === 'Saved drafts' || ['F-075', 'F-076', 'F-077', 'F-078', 'F-079', 'F-080'].includes(parentId)) {
    return { domain: 'Saved Drafts & Dirty-Close Recovery', testSuites: [S.modalsDrafts, S.paymentsStages], browserScenarios: ['A02-A06-inner-shell-320-1280', 'A03-A13-A14-browser-gate'] };
  }
  if (slice === 'F-24' || moduleName === 'In-app notifications and activity') {
    return { domain: 'In-App Notifications & Unified Activity', testSuites: [S.notifications, S.activity], browserScenarios: ['A03-A13-A14-browser-gate'] };
  }
  if (slice === 'F-10' || moduleName === 'Corrections and unwanted payments' || ['F-090', 'F-092', 'F-093', 'F-094', 'F-095', 'F-096', 'F-097', 'F-169'].includes(parentId)) {
    return { domain: 'Corrections & Unsolicited Payment Reports', testSuites: [S.corrections, S.activity], browserScenarios: ['A03-A13-A14-browser-gate'] };
  }
  if (slice === 'F-02' || moduleName === 'Taxpayer dashboard') {
    return { domain: 'Taxpayer Dashboard & Metrics', testSuites: [S.beneficiaries, S.buttonsA01], browserScenarios: ['A01-tokens-contrast', 'A02-A06-inner-shell-320-1280'] };
  }
  if (['F-067', 'F-068', 'F-069', 'F-070'].includes(parentId) || parentId === 'US-011') {
    return { domain: 'Beneficiary Timeline & Scoped Certificates', testSuites: [S.beneficiariesTimeline, S.history, S.certificates], browserScenarios: ['A03-A13-A14-browser-gate'] };
  }
  if (slice === 'F-08' || moduleName === 'Payment history, beneficiary profile and Pay Again' || parentId === 'F-125' || parentId === 'US-109') {
    return { domain: 'Payment History, Financial Ledger & Pay Again', testSuites: [S.history, S.tablesPagination, S.datesFilter], browserScenarios: ['A02-A06-inner-shell-320-1280', 'A03-A13-A14-browser-gate'] };
  }
  if (slice === 'F-23' || moduleName === 'Beneficiaries and lists') {
    return { domain: 'Beneficiaries, Lists & TIN Lookup', testSuites: [S.beneficiaries, S.formsSelection], browserScenarios: ['A03-A13-A14-browser-gate'] };
  }
  if (slice === 'F-18' || moduleName === 'Taxpayer-to-Office records') {
    return { domain: 'Disconnected Sync, Atomic Rollback & Cross-Store Parity', testSuites: [S.paymentsSync, S.account], browserScenarios: ['A03-A13-A14-browser-gate'] };
  }
  return { domain: 'Core Payments (Tax with Return / Other Tax / Gift Tax)', testSuites: [S.paymentsCore, S.paymentsStages, S.giftTax, S.paymentEntry], browserScenarios: ['A03-A13-A14-browser-gate'] };
}

function parseTapOrJsonTestReport(rawText) {
  const trimmed = rawText.trim();
  if (!trimmed) return { sourceSha: null, byTestName: new Map() };
  const byTestName = new Map();
  const recordResult = (name, ok) => {
    const key = String(name).replace(/\s+/g, ' ').trim();
    if (!key) return;
    const prev = byTestName.get(key) || { runs: 0, failures: 0 };
    byTestName.set(key, { runs: prev.runs + 1, failures: prev.failures + (ok ? 0 : 1) });
  };

  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    for (const item of parsed.tests || []) {
      const ok = item.status === 'PASS' || item.passed === true;
      recordResult(item.name || item.testName, ok);
    }
    return { sourceSha: parsed.sourceSha || null, byTestName };
  }

  let sourceSha = null;
  for (const line of rawText.split(/\r?\n/)) {
    const shaMatch = line.match(/^#\s*sourceSha:\s*([0-9a-zA-Z._-]{6,64})\s*$/);
    if (shaMatch) {
      sourceSha = shaMatch[1];
      continue;
    }
    const tapMatch = line.match(/^(ok|not ok)\s+\d+\s+-\s+(.+)$/);
    if (!tapMatch) continue;
    const isOk = tapMatch[1] === 'ok';
    const rawTitle = tapMatch[2]
      .replace(/\s+#\s+(?:SKIP|TODO).*$/i, '')
      .replace(/\\#/g, '#')
      .replace(/\\\\/g, '\\')
      .trim();
    const skipped = /\s+#\s+SKIP\b/i.test(tapMatch[2]);
    if (!skipped) recordResult(rawTitle, isOk);
  }
  return { sourceSha, byTestName };
}

function loadExecutionReports(opts) {
  const browserReport = opts.browserReport && fs.existsSync(opts.browserReport) ? JSON.parse(fs.readFileSync(opts.browserReport, 'utf8')) : null;
  const testReport = opts.testReport && fs.existsSync(opts.testReport) ? parseTapOrJsonTestReport(fs.readFileSync(opts.testReport, 'utf8')) : null;
  const scenarioMap = new Map((browserReport?.scenarios || []).map((s) => [s.id, s]));

  const staleReasons = [];
  let testFresh = Boolean(testReport);
  if (!testReport) {
    staleReasons.push('missing_test_report');
  } else if (opts.sourceSha && testReport.sourceSha !== opts.sourceSha) {
    testFresh = false;
    staleReasons.push('stale_test_report_sha');
  }

  let browserFresh = Boolean(browserReport);
  if (!browserReport) {
    staleReasons.push('missing_browser_report');
  } else if (opts.sourceSha && browserReport.sourceSha !== opts.sourceSha) {
    browserFresh = false;
    staleReasons.push('stale_browser_report_sha');
  }

  return { browserReport, testReport, scenarioMap, testFresh, browserFresh, staleReasons };
}

function evaluateUnitTestResults(testSuites, reports) {
  const results = [];
  for (const ref of testSuites) {
    for (const testName of ref.testNames) {
      const obs = reports.testReport?.byTestName.get(testName);
      let status = 'UNVERIFIED';
      if (reports.testFresh && obs) {
        status = obs.failures > 0 ? 'FAIL' : 'PASS';
      } else if (obs && obs.failures > 0) {
        status = 'FAIL';
      }
      results.push({
        file: ref.file,
        testName,
        status,
        ...(obs ? { runs: obs.runs, failures: obs.failures } : {}),
      });
    }
  }
  return results;
}

function evaluateBrowserScenarioResults(scenarioIds, reports) {
  return scenarioIds.map((id) => {
    const s = reports.scenarioMap.get(id);
    if (!s) return { id, status: 'UNVERIFIED' };
    const status = s.status === 'FAIL' ? 'FAIL' : (reports.browserFresh && s.status === 'PASS' ? 'PASS' : 'UNVERIFIED');
    return {
      id,
      status,
      ...(typeof s.durationMs === 'number' ? { durationMs: s.durationMs } : {}),
      ...(typeof s.consoleErrors === 'number' ? { consoleErrors: s.consoleErrors } : {}),
      ...(s.screenshotPath ? { screenshotPath: s.screenshotPath } : {}),
      ...(s.detail ? { detail: s.detail } : {}),
    };
  });
}

function combineExecutionStatus(unitTestResults, browserResults, reports) {
  if (unitTestResults.some((u) => u.status === 'FAIL') || browserResults.some((b) => b.status === 'FAIL')) {
    return 'FAIL';
  }
  if (
    reports.testFresh &&
    reports.browserFresh &&
    unitTestResults.length > 0 &&
    browserResults.length > 0 &&
    unitTestResults.every((u) => u.status === 'PASS') &&
    browserResults.every((b) => b.status === 'PASS')
  ) {
    return 'PASS';
  }
  return 'UNVERIFIED';
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const acc = parseCsvRows(ACCEPTANCE_CSV);
  if (acc.header[0] !== 'acceptance_id' || acc.header[6] !== 'independent_acceptance') {
    throw new Error(`Unexpected acceptance.csv header: ${acc.header.join(',')}`);
  }
  const features = parseCsvRows(FEATURES_CSV);
  const stories = parseCsvRows(STORIES_CSV);
  const featuresById = new Map(features.data.map((r) => [r[0], { featureId: r[0], featureName: r[1], scope: r[3], v2Slice: r[5], status: r[6] }]));
  const storiesById = new Map(stories.data.map((r) => [r[0], { storyId: r[0], linkedFeatures: r[1].split(/[,;]/).map((s) => s.trim()).filter(Boolean), module: r[4], status: r[6] }]));

  const receiptDoc = JSON.parse(fs.readFileSync(RECEIPT_RECONCILIATION_JSON, 'utf8'));
  const reviewerDoc = JSON.parse(fs.readFileSync(opts.reviewerFile, 'utf8'));
  const reports = loadExecutionReports(opts);

  const seenIds = new Set();
  const statusCounts = {};
  const uiAcceptanceRecords = [];
  const receiptUiIds = [];

  for (const row of acc.data) {
    const [acceptanceId, parentId, type, condition, expectedResult, status, independentAcceptance] = row;
    if (seenIds.has(acceptanceId)) throw new Error(`Duplicate acceptance_id in acceptance.csv: ${acceptanceId}`);
    seenIds.add(acceptanceId);
    statusCounts[status] = (statusCounts[status] || 0) + 1;
    if (!['UNVERIFIED', 'PASS', 'FAIL', 'NOT_APPLICABLE_UI'].includes(independentAcceptance)) {
      throw new Error(`Invalid independent_acceptance '${independentAcceptance}' on ${acceptanceId}`);
    }
    if (status !== 'VERIFIED_UI_PROTOTYPE') continue;

    const ev = resolveParentEvidence(parentId, featuresById, storiesById);
    verifyTestSuiteRefs(ev.testSuites);
    const mentionsReceipt = /\breceipt\b/i.test(`${condition} ${expectedResult}`);
    let certificateOnlyReconciliation = null;
    if (mentionsReceipt) {
      receiptUiIds.push(acceptanceId);
      const rec = receiptDoc.records?.[acceptanceId];
      if (!rec || rec.status !== 'RECONCILED') {
        throw new Error(`Missing or unreconciled entry in receipt-reconciliation.json for ${acceptanceId}`);
      }
      if (rec.originalExpectedResult !== expectedResult) {
        throw new Error(`originalExpectedResult mismatch in receipt-reconciliation.json for ${acceptanceId}`);
      }
      certificateOnlyReconciliation = {
        category: rec.reconciliationCategory,
        originalExpectedResult: rec.originalExpectedResult,
        currentExpectedResult: rec.currentExpectedResult,
        decisionReference: rec.decisionReference,
        rationale: rec.rationale,
      };
    }

    const reviewerDecision = reviewerDoc.decisions?.[acceptanceId];
    if (!['UNVERIFIED', 'PASS', 'FAIL'].includes(reviewerDecision)) {
      throw new Error(`Missing or invalid reviewer decision in independent-review.json for ${acceptanceId}`);
    }

    const unitTestResults = evaluateUnitTestResults(ev.testSuites, reports);
    const browserResults = evaluateBrowserScenarioResults(ev.browserScenarios, reports);
    const execStatus = combineExecutionStatus(unitTestResults, browserResults, reports);

    uiAcceptanceRecords.push({
      acceptanceId,
      parentId,
      type,
      domain: ev.domain,
      assertion: { condition, expectedResult },
      prototypeStatus: status,
      independentAcceptance: reviewerDecision,
      mappedTests: { testSuites: ev.testSuites, browserScenarios: ev.browserScenarios },
      executedEvidence: {
        status: execStatus,
        sourceSha: opts.sourceSha,
        ciRun: opts.ciRun,
        ciJob: opts.ciJob,
        ...(reports.staleReasons.length > 0 ? { staleReasons: reports.staleReasons } : {}),
        unitTestResults,
        browserResults,
      },
      ...(certificateOnlyReconciliation ? { certificateOnlyReconciliation } : {}),
    });
  }

  const recKeys = Object.keys(receiptDoc.records || {});
  if (recKeys.length !== receiptUiIds.length || receiptUiIds.length !== 60) {
    throw new Error(`Receipt reconciliation count mismatch: expected 60 matched rows, CSV=${receiptUiIds.length}, file=${recKeys.length}`);
  }
  const extraRecKeys = recKeys.filter((k) => !receiptUiIds.includes(k));
  if (extraRecKeys.length > 0) throw new Error(`Unmatched keys in receipt-reconciliation.json: ${extraRecKeys.join(', ')}`);
  if (Object.keys(reviewerDoc.decisions || {}).length !== uiAcceptanceRecords.length) {
    throw new Error(`Reviewer ledger count mismatch: expected ${uiAcceptanceRecords.length}, found ${Object.keys(reviewerDoc.decisions || {}).length}`);
  }

  const verifiedPass = uiAcceptanceRecords.filter((r) => r.independentAcceptance === 'PASS').length;
  const verifiedFail = uiAcceptanceRecords.filter((r) => r.independentAcceptance === 'FAIL').length;
  const unverified = uiAcceptanceRecords.filter((r) => r.independentAcceptance === 'UNVERIFIED').length;
  const executedEvidenceCounts = {
    pass: uiAcceptanceRecords.filter((r) => r.executedEvidence.status === 'PASS').length,
    fail: uiAcceptanceRecords.filter((r) => r.executedEvidence.status === 'FAIL').length,
    unverified: uiAcceptanceRecords.filter((r) => r.executedEvidence.status === 'UNVERIFIED').length,
  };

  const enrichedFindings = AUDIT_FINDINGS.map((f) => {
    const unitTestResults = evaluateUnitTestResults(f.mappedTests.unitTests, reports);
    const scenarioResults = evaluateBrowserScenarioResults(f.mappedTests.browserScenarios, reports);
    const execStatus = combineExecutionStatus(unitTestResults, scenarioResults, reports);
    return {
      ...f,
      executedEvidence: {
        status: execStatus,
        sourceSha: opts.sourceSha,
        ciRun: opts.ciRun,
        ciJob: opts.ciJob,
        ...(reports.staleReasons.length > 0 ? { staleReasons: reports.staleReasons } : {}),
        unitTestResults,
        scenarioResults,
      },
    };
  });

  const manifest = {
    schemaVersion: '2.1.0',
    repository: 'shihab-tech04/Nbr-taxpay-v2',
    frozenV1Reference: { repository: 'shihab-tech04/nbr-taxpay', commit: 'bb26faf2d0d321a31cc978212431fb4d1afa093d' },
    receiptReconciliationSource: 'docs/requirements/receipt-reconciliation.json',
    independentReviewSource: path.relative(ROOT, opts.reviewerFile).replace(/\\/g, '/'),
    summary: {
      totalAcceptanceRows: acc.data.length,
      statusCounts,
      uiApplicableRows: uiAcceptanceRecords.length,
      receiptReconciledUiRows: receiptUiIds.length,
      independentAcceptanceVerifiedCount: verifiedPass,
      independentAcceptanceFailedCount: verifiedFail,
      independentAcceptanceUnverifiedCount: unverified,
      independentAcceptanceStatusLabel: `${verifiedPass}/${uiAcceptanceRecords.length} UNVERIFIED`,
      executedEvidenceCounts,
      executedRunMetadata:
        reports.browserReport || reports.testReport
          ? {
              sourceSha: opts.sourceSha,
              ciRun: opts.ciRun,
              ciJob: opts.ciJob,
              generatedAt: reports.browserReport?.generatedAt || null,
              testReportSourceSha: reports.testReport?.sourceSha || null,
              browserReportSourceSha: reports.browserReport?.sourceSha || null,
              staleReasons: reports.staleReasons,
            }
          : null,
      auditFindingsTotal: enrichedFindings.length,
      correctedFindingsCount: enrichedFindings.filter((f) => f.disposition === 'CORRECTED').length,
      preservedRestrictionsCount: enrichedFindings.filter((f) => f.disposition === 'PRESERVED_RESTRICTION').length,
    },
    auditFindings: enrichedFindings,
    uiAcceptanceRecords,
  };

  const formatted = `${JSON.stringify(manifest, null, 2)}\n`;
  if (opts.check) {
    if (!fs.existsSync(OUTPUT_JSON)) throw new Error('docs/requirements/evidence-manifest.json does not exist.');
    const existing = fs.readFileSync(OUTPUT_JSON, 'utf8');
    if (existing !== formatted) {
      throw new Error('docs/requirements/evidence-manifest.json is out of date. Run: node scripts/generate-evidence-manifest.mjs');
    }
    console.log('evidence-manifest check PASSED:', JSON.stringify(manifest.summary));
    return;
  }

  fs.mkdirSync(path.dirname(opts.outPath), { recursive: true });
  fs.writeFileSync(opts.outPath, formatted, 'utf8');
  console.log(JSON.stringify(manifest.summary, null, 2));
}

main();
