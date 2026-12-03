import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ACCEPTANCE_CSV = path.join(ROOT, 'docs/requirements/acceptance.csv');
const OUTPUT_JSON = path.join(ROOT, 'docs/requirements/evidence-manifest.json');

function parseCsvRow(line) {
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
}

const AUDIT_FINDINGS = [
  {
    auditId: 'A01',
    title: 'Authoritative design tokens & split visual identity (#2C5EAD/#1E4484/#1B427D/#5CA8D8 + WCAG contrast)',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/design-system/buttons/buttons.test.tsx'],
      browserScenarios: ['A01-tokens-contrast'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A02',
    title: 'Shared application shell, single-landmark modal framing, brand return & 320-1280px overflow-free layout',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/features/home/home.test.tsx', 'src/design-system/buttons/buttons.test.tsx'],
      browserScenarios: ['A02-A06-inner-shell-320-1280'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A03',
    title: 'Unified payment entry, real inert Home2 modal backdrop, embedded OTP/Walk-in, owner isolation & preview-safe Back',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/components/payments/paymentEntry.test.tsx', 'src/features/account/account.test.tsx'],
      browserScenarios: ['A03-A13-A14-browser-gate'],
      smokeSuite: 'scripts/pages-smoke.cjs',
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A04',
    title: 'Travel Tax shared modal, channel & combined certificate flow',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/features/payments/payments.test.tsx'],
      browserScenarios: ['A03-A13-A14-browser-gate'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A05',
    title: 'Shared modal foundation (AppDialog, AppBottomSheet, OtherTaxDialog header Back & service accents)',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/features/home/home.test.tsx', 'src/components/payments/paymentEntry.test.tsx'],
      browserScenarios: ['A03-A13-A14-browser-gate'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A06',
    title: 'Computed typography & 14px minimum floor across desktop/mobile EN/BN with narrow scoped Home2/badge exceptions',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/design-system/buttons/buttons.test.tsx'],
      browserScenarios: ['A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A07',
    title: 'Mobile pagination on UnifiedPaymentTable',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/features/history/history.test.tsx'],
      browserScenarios: ['A03-A13-A14-browser-gate'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A08',
    title: 'Shared ledger table foundation (AppLedgerTableShell + 6-column financial ledger + row Details)',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/features/history/history.test.tsx'],
      browserScenarios: ['A03-A13-A14-browser-gate'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A09',
    title: 'Safe returnTo query parameter allowlist',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/features/account/account.test.tsx'],
      browserScenarios: ['A03-A13-A14-browser-gate'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A10',
    title: 'Bilingual EN/BN Login/Logout terminology & V1 sentence-case Home2 card titles',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/features/account/account.test.tsx', 'src/features/home/home.test.tsx'],
      browserScenarios: ['A10-Home2-copy-A06'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A11',
    title: 'Legacy dead-code cleanup, arch:check <=200 lines & dist hygiene',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/design-system/buttons/buttons.test.tsx'],
      smokeSuite: 'scripts/pages-smoke.cjs',
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A12',
    title: 'Machine-readable acceptance evidence manifest & independent verification separation',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      generator: 'scripts/generate-evidence-manifest.mjs',
      manifest: 'docs/requirements/evidence-manifest.json',
      browserScenarios: ['A01-tokens-contrast', 'A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06', 'A03-A13-A14-browser-gate'],
      independentAcceptanceStatus: '0/813 UNVERIFIED',
    },
  },
  {
    auditId: 'A13',
    title: 'V1 bb26faf2 / #1187 parity, strict disconnectedDemoSync atomic rollback, replay reconciliation & zero guessed AY',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/features/payments/payments.test.tsx', 'src/features/account/account.test.tsx'],
      browserScenarios: ['A03-A13-A14-browser-gate'],
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A14',
    title: 'Approved read-only PUBLIC_PREVIEW restrictions preserved intentionally',
    disposition: 'PRESERVED_RESTRICTION',
    status: 'PRESERVED',
    evidence: {
      unitTests: ['src/components/payments/paymentEntry.test.tsx'],
      smokeSuite: 'scripts/pages-smoke.cjs',
      ciRun: '46950475076',
    },
  },
  {
    auditId: 'A15',
    title: 'Font stack consolidated to Poppins + Noto Sans Bengali only',
    disposition: 'CORRECTED',
    status: 'SANDBOX_VERIFIED',
    evidence: {
      unitTests: ['src/design-system/buttons/buttons.test.tsx'],
      browserScenarios: ['A02-A06-inner-shell-320-1280'],
      ciRun: '46950475076',
    },
  },
];

function resolveStoryEvidence(parentId, expectedResult, condition) {
  const num = Number((parentId.match(/^US-(\d+)$/) || [])[1] || '0');
  const combined = `${condition} ${expectedResult}`;
  if (parentId.startsWith('US-HOME') || num >= 140 || (num >= 120 && num <= 126)) {
    return { domain: 'Home2 / Public Guidance', testSuites: ['src/features/home/home.test.tsx'], browserScenarios: ['A10-Home2-copy-A06'] };
  }
  if ((num >= 11 && num <= 18) || /otp|login|logout|returnTo|notice/i.test(combined)) {
    return { domain: 'Account / Auth / Notices', testSuites: ['src/features/account/account.test.tsx', 'src/features/notifications/notifications.test.tsx'], browserScenarios: ['A03-A13-A14-browser-gate'] };
  }
  if (/beneficiar|contact|saved list/i.test(combined)) {
    return { domain: 'Beneficiaries', testSuites: ['src/features/beneficiaries/beneficiaries.test.tsx'], browserScenarios: ['A03-A13-A14-browser-gate'] };
  }
  if (/certificate|challan|print|pdf/i.test(combined)) {
    return { domain: 'Certificates & Challan Export', testSuites: ['src/features/certificates/certificates.test.tsx'], browserScenarios: ['A02-A06-inner-shell-320-1280', 'A03-A13-A14-browser-gate'] };
  }
  if (/ledger|history|correction|unsolicited|draft|profile/i.test(combined)) {
    return { domain: 'History / Ledger / Profile / Drafts / Corrections', testSuites: ['src/features/history/history.test.tsx', 'src/features/profile/profile.test.tsx', 'src/features/corrections/corrections.test.tsx'], browserScenarios: ['A02-A06-inner-shell-320-1280', 'A03-A13-A14-browser-gate'] };
  }
  return { domain: 'Payments (All Tax / Travel / Gift)', testSuites: ['src/features/payments/payments.test.tsx', 'src/components/payments/paymentEntry.test.tsx'], browserScenarios: ['A03-A13-A14-browser-gate'] };
}

const rawCsv = fs.readFileSync(ACCEPTANCE_CSV, 'utf8').trim().split(/\r?\n/);
const header = parseCsvRow(rawCsv[0]);
if (header[0] !== 'acceptance_id' || header[6] !== 'independent_acceptance') {
  throw new Error(`Unexpected acceptance.csv header: ${header.join(',')}`);
}

const statusCounts = {};
let receiptReconciledCount = 0;
const uiAcceptanceRecords = [];

for (const line of rawCsv.slice(1)) {
  const [acceptanceId, parentId, type, condition, expectedResult, status, independentAcceptance] = parseCsvRow(line);
  statusCounts[status] = (statusCounts[status] || 0) + 1;
  if (independentAcceptance !== 'UNVERIFIED') {
    throw new Error(`Expected UNVERIFIED independent_acceptance on ${acceptanceId}, found ${independentAcceptance}`);
  }
  if (status !== 'VERIFIED_UI_PROTOTYPE') continue;

  const ev = resolveStoryEvidence(parentId, expectedResult, condition);
  const mentionsReceipt = /\breceipt\b/i.test(`${condition} ${expectedResult}`);
  let certificateOnlyReconciliation = null;
  if (mentionsReceipt) {
    receiptReconciledCount += 1;
    certificateOnlyReconciliation = {
      rule: 'COMBINED_PAYMENT_CERTIFICATE_ONLY',
      originalExpectedResult: expectedResult,
      supersedingDecision: 'Approved V1/V2 decision supersedes separate citizen UI receipt artifacts with one Combined Payment Certificate per completed transaction (email field remains optional contact notification only).',
      currentExpectedResult: expectedResult
        .replace(/receipts? and Payment Certificates?/gi, 'Combined Payment Certificate')
        .replace(/receipt\/certificate/gi, 'Combined Payment Certificate')
        .replace(/\breceipt\b/gi, 'Combined Payment Certificate'),
    };
  }

  uiAcceptanceRecords.push({
    acceptanceId,
    parentId,
    type,
    domain: ev.domain,
    prototypeStatus: status,
    independentAcceptance,
    testSuites: ev.testSuites,
    browserScenarios: ev.browserScenarios,
    ...(certificateOnlyReconciliation ? { certificateOnlyReconciliation } : {}),
  });
}

const manifest = {
  schemaVersion: '1.0.0',
  repository: 'shihab-tech04/Nbr-taxpay-v2',
  frozenV1Reference: {
    repository: 'shihab-tech04/nbr-taxpay',
    commit: 'bb26faf2d0d321a31cc978212431fb4d1afa093d',
  },
  verifiedCiBaseline: {
    githubMainCommit: '1fc2780b005a5000fd0c5cf25b61faf4afb72148',
    workflowRunId: '46950475076',
    hostedVersionUrl: 'https://shihab-tech04.github.io/Nbr-taxpay-v2/version.txt',
    note: 'Local workspace delta requires external git push, protected PR CI, hosted deploy (H2-D019), and backup (H2-D016).',
  },
  summary: {
    totalAcceptanceRows: rawCsv.length - 1,
    statusCounts,
    uiApplicableRows: uiAcceptanceRecords.length,
    receiptReconciledUiRows: receiptReconciledCount,
    independentAcceptanceVerifiedCount: 0,
    independentAcceptancePolicy: 'UNVERIFIED — automated sandbox/CI prototype checks do not mark independent_acceptance PASS.',
    auditFindingsTotal: AUDIT_FINDINGS.length,
    correctedFindingsCount: AUDIT_FINDINGS.filter((f) => f.disposition === 'CORRECTED').length,
    preservedRestrictionsCount: AUDIT_FINDINGS.filter((f) => f.disposition === 'PRESERVED_RESTRICTION').length,
  },
  auditFindings: AUDIT_FINDINGS,
  uiAcceptanceRecords,
};

fs.writeFileSync(OUTPUT_JSON, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(manifest.summary, null, 2));
