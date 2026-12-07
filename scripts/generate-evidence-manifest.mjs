import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  EXPLICIT_DIRECT_REQUIREMENT_REGISTRY,
  validateDirectRequirementRegistry,
} from './requirement-assertion-registry.mjs';

const ROOT = process.cwd();
const ACCEPTANCE_CSV = path.join(ROOT, 'docs/requirements/acceptance.csv');
const FEATURES_CSV = path.join(ROOT, 'docs/requirements/features.csv');
const STORIES_CSV = path.join(ROOT, 'docs/requirements/stories.csv');
const RECEIPT_RECONCILIATION_JSON = path.join(ROOT, 'docs/requirements/receipt-reconciliation.json');
const DEFAULT_REVIEWER_JSON = path.join(ROOT, 'docs/requirements/independent-review.json');
const OUTPUT_JSON = path.join(ROOT, 'docs/requirements/evidence-manifest.json');

export const EXPECTED_TIMEZONES = ['UTC', 'Asia/Dhaka', 'America/Los_Angeles', 'America/New_York'];
export const PDF_PRINT_CHECK_IDS = [
  'P04-notification-restrictions',
  'P01-en-multipage-pdf',
  'P02-isolated-print-afterprint-focus',
  'P03-export-error-retry',
  'P01-bn-multipage-glyphs-pdf',
  'P05-rendered-pdf-raster-inspection',
];
export const VIEWPORT_MATRIX_CHECK_IDS = [
  'M01-home2-14-viewports-and-650-651-help-boundary',
  'M02-history-14-viewports-table-scroll-and-pagination',
  'M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area',
  'M04-en-bn-light-dark-200pct-zoom-and-reload-recovery',
  'M05-dashboard-profile-beneficiaries-matrix',
  'M06-payment-forms-previews-dropdowns-matrix',
  'M07-loading-error-empty-states-matrix',
];
export const REQUIRED_14_VIEWPORTS = [320, 360, 390, 414, 480, 650, 651, 767, 768, 1023, 1024, 1280, 1440, 1920];
export const BATCH09_METADATA_FIELDS = [
  'expectedBehavior',
  'routeOrState',
  'role',
  'fixture',
  'locale',
  'viewport',
  'sourceReference',
  'specificAssertion',
  'observedResult',
  'evidenceArtifact',
  'testedSha',
];
const NON_INDEPENDENT_REVIEWERS = new Set(['gemini', 'ci', 'github actions', 'automated', 'bot', 'sandbox']);
const DISALLOWED_REVIEWER_PATTERN = /\b(gemini|chatgpt|gpt-?\d*|claude|anthropic|openai|llm|copilot|ai[-_ ]?agent|auto[-_ ]?review|ci[-_ ]?bot|github[-_ ]?actions|sandbox|synthetic)\b/i;
const WEAK_OBSERVED_PATTERN = /^(ok|okay|pass|passed|fail|failed|verified|done|n\/a|na|none|same|works|lgtm)$/i;
const WEAK_PROVENANCE_PATTERN = /^(n\/a|na|none|ok|test|manual)$/i;
const SYNTHETIC_ARTIFACT_PATTERN = /\b(dummy|fake|placeholder|synthetic|todo|tbd|example)\b/i;

const SOURCE_DIGEST_DIRS = ['src', 'public', 'scripts'];
const SOURCE_DIGEST_LOCKFILES = ['bun.lock', 'package-lock.json'];
const SOURCE_DIGEST_FILES = [
  'index.html',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'eslint.config.js',
  '.github/workflows/citizen-pages.yml',
  'docs/requirements/acceptance.csv',
  'docs/requirements/features.csv',
  'docs/requirements/stories.csv',
  'docs/requirements/journeys.csv',
  'docs/requirements/receipt-reconciliation.json',
];
const SOURCE_DIGEST_IGNORED_NAMES = new Set([
  '.DS_Store',
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.git',
  '.playwright-cli',
  '.aistudio',
  'reports',
]);
const SOURCE_DIGEST_EXCLUDED_PREFIXES = ['public/assets/aistudio/'];
const SOURCE_DIGEST_EXCLUDED_PATHS = new Set([
  'public/version.txt',
  'docs/requirements/evidence-manifest.json',
  'docs/requirements/independent-review.json',
  'docs/requirements/cycle-progress-report.json',
]);
const SOURCE_DIGEST_IGNORED_FILE_PATTERN = /(?:^|\/)(?:\.env(?!\.example$).*|.*\.(?:log|tmp|bak|orig|swp))$/i;
const TEXT_NORMALIZED_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.css',
  '.html',
  '.svg',
  '.csv',
  '.yml',
  '.yaml',
  '.txt',
  '.lock',
  '.md',
]);

function isExcludedFromSourceDigest(relPath) {
  if (SOURCE_DIGEST_EXCLUDED_PATHS.has(relPath)) return true;
  if (SOURCE_DIGEST_EXCLUDED_PREFIXES.some((prefix) => relPath.startsWith(prefix))) return true;
  if (SOURCE_DIGEST_IGNORED_FILE_PATTERN.test(relPath)) return true;
  return false;
}

function normalizeDigestBytes(relPath, rawBuf) {
  const ext = path.extname(relPath).toLowerCase();
  if (!TEXT_NORMALIZED_EXTENSIONS.has(ext) || rawBuf.includes(0)) {
    return rawBuf;
  }
  const text = rawBuf.toString('utf8').replace(/\r\n?/g, '\n');
  return Buffer.from(text, 'utf8');
}

export function listSourceDigestFiles(rootDir = ROOT) {
  const files = [];
  const walkDir = (dirPath) => {
    if (!fs.existsSync(dirPath)) return;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      if (SOURCE_DIGEST_IGNORED_NAMES.has(entry.name)) continue;
      const fullPath = path.join(dirPath, entry.name);
      const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        if (SOURCE_DIGEST_EXCLUDED_PREFIXES.some((prefix) => `${relPath}/`.startsWith(prefix))) continue;
        walkDir(fullPath);
      } else if (entry.isFile()) {
        if (!isExcludedFromSourceDigest(relPath)) {
          files.push(relPath);
        }
      }
    }
  };
  for (const dirRel of SOURCE_DIGEST_DIRS) {
    walkDir(path.join(rootDir, dirRel));
  }
  for (const fileRel of SOURCE_DIGEST_FILES) {
    if (isExcludedFromSourceDigest(fileRel)) continue;
    const abs = path.join(rootDir, fileRel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      files.push(fileRel);
    }
  }
  for (const lockRel of SOURCE_DIGEST_LOCKFILES) {
    if (isExcludedFromSourceDigest(lockRel)) continue;
    const abs = path.join(rootDir, lockRel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      files.push(lockRel);
      break;
    }
  }
  return [...new Set(files)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export function computeSourceDigestDetails(rootDir = ROOT) {
  const uniqueSorted = listSourceDigestFiles(rootDir);
  const hash = crypto.createHash('sha256');
  const files = [];
  for (const relPath of uniqueSorted) {
    const rawBuf = fs.readFileSync(path.join(rootDir, relPath));
    const buf = normalizeDigestBytes(relPath, rawBuf);
    hash.update(`${relPath}\0${buf.byteLength}\0`);
    hash.update(buf);
    files.push({
      path: relPath,
      bytes: buf.byteLength,
      sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    });
  }
  return {
    sourceDigest: hash.digest('hex'),
    fileCount: files.length,
    files,
  };
}

export function computeSourceDigest(rootDir = ROOT) {
  return computeSourceDigestDetails(rootDir).sourceDigest;
}

export function diffSourceDigestInventories(expectedFiles = [], actualFiles = []) {
  const expectedMap = new Map(expectedFiles.map((f) => [f.path, f]));
  const actualMap = new Map(actualFiles.map((f) => [f.path, f]));
  const missing = [];
  const extra = [];
  const changed = [];

  for (const [relPath, exp] of expectedMap.entries()) {
    const act = actualMap.get(relPath);
    if (!act) {
      missing.push(relPath);
    } else if (act.bytes !== exp.bytes || act.sha256 !== exp.sha256) {
      changed.push({
        path: relPath,
        expectedBytes: exp.bytes,
        actualBytes: act.bytes,
        expectedSha256: exp.sha256,
        actualSha256: act.sha256,
      });
    }
  }
  for (const relPath of actualMap.keys()) {
    if (!expectedMap.has(relPath)) {
      extra.push(relPath);
    }
  }
  missing.sort();
  extra.sort();
  changed.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  return {
    identical: missing.length === 0 && extra.length === 0 && changed.length === 0,
    missing,
    extra,
    changed,
  };
}

export function formatDigestInventoryDiff(diff) {
  if (!diff || diff.identical) return 'none';
  const parts = [];
  if (diff.missing.length > 0) parts.push(`missing=[${diff.missing.join(', ')}]`);
  if (diff.extra.length > 0) parts.push(`extra=[${diff.extra.join(', ')}]`);
  if (diff.changed.length > 0) {
    parts.push(
      `changed=[${diff.changed
        .map((c) => `${c.path} (${c.expectedBytes}B:${c.expectedSha256.slice(0, 8)} -> ${c.actualBytes}B:${c.actualSha256.slice(0, 8)})`)
        .join(', ')}]`
    );
  }
  return parts.join('; ');
}

export function parseStrictJson(rawText, label = 'JSON') {
  let i = 0;
  const len = rawText.length;
  const skipWs = () => {
    while (i < len && (rawText[i] === ' ' || rawText[i] === '\t' || rawText[i] === '\n' || rawText[i] === '\r')) i += 1;
  };
  const parseString = () => {
    const start = i;
    i += 1;
    let closed = false;
    while (i < len) {
      const ch = rawText[i];
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '"') {
        i += 1;
        closed = true;
        break;
      }
      i += 1;
    }
    if (!closed) throw new Error(`Unterminated JSON string in ${label}`);
    return JSON.parse(rawText.slice(start, i));
  };
  const parseValue = () => {
    skipWs();
    if (i >= len) throw new Error(`Unexpected end of JSON in ${label}`);
    const ch = rawText[i];
    if (ch === '"') return parseString();
    if (ch === '{') {
      i += 1;
      const obj = {};
      const keys = new Set();
      skipWs();
      if (rawText[i] === '}') {
        i += 1;
        return obj;
      }
      while (i < len) {
        skipWs();
        if (rawText[i] !== '"') throw new Error(`Expected object key string in ${label} at ${i}`);
        const key = parseString();
        if (keys.has(key)) throw new Error(`Duplicate JSON key '${key}' in ${label}`);
        keys.add(key);
        skipWs();
        if (rawText[i] !== ':') throw new Error(`Expected ':' after key '${key}' in ${label}`);
        i += 1;
        obj[key] = parseValue();
        skipWs();
        if (rawText[i] === ',') {
          i += 1;
          continue;
        }
        if (rawText[i] === '}') {
          i += 1;
          return obj;
        }
        throw new Error(`Expected ',' or '}' in ${label} at ${i}`);
      }
      throw new Error(`Unterminated JSON object in ${label}`);
    }
    if (ch === '[') {
      i += 1;
      const arr = [];
      skipWs();
      if (rawText[i] === ']') {
        i += 1;
        return arr;
      }
      while (i < len) {
        arr.push(parseValue());
        skipWs();
        if (rawText[i] === ',') {
          i += 1;
          continue;
        }
        if (rawText[i] === ']') {
          i += 1;
          return arr;
        }
        throw new Error(`Expected ',' or ']' in ${label} at ${i}`);
      }
      throw new Error(`Unterminated JSON array in ${label}`);
    }
    if (rawText.startsWith('true', i)) {
      i += 4;
      return true;
    }
    if (rawText.startsWith('false', i)) {
      i += 5;
      return false;
    }
    if (rawText.startsWith('null', i)) {
      i += 4;
      return null;
    }
    const numMatch = rawText.slice(i).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (!numMatch) throw new Error(`Invalid JSON token in ${label} at ${i}`);
    i += numMatch[0].length;
    return Number(numMatch[0]);
  };
  const result = parseValue();
  skipWs();
  if (i !== len) throw new Error(`Unexpected trailing JSON content in ${label} at ${i}`);
  return result;
}

function parseCliArgs(argv) {
  const opts = { check: false, printDigestFiles: false, verifyReleaseGate: null, sourceSha: null, sourceDigest: null, ciRun: null, ciJob: null, testReport: null, browserReport: null, pdfPrintReport: null, viewportReport: null, reviewerFile: DEFAULT_REVIEWER_JSON, outPath: OUTPUT_JSON };
  for (const arg of argv) {
    if (arg === '--check') opts.check = true;
    else if (arg === '--print-digest-files') opts.printDigestFiles = true;
    else if (arg.startsWith('--verify-release-gate=')) opts.verifyReleaseGate = path.resolve(ROOT, arg.slice('--verify-release-gate='.length));
    else if (arg.startsWith('--source-sha=')) opts.sourceSha = arg.slice('--source-sha='.length) || null;
    else if (arg.startsWith('--source-digest=')) opts.sourceDigest = arg.slice('--source-digest='.length) || null;
    else if (arg.startsWith('--ci-run=')) opts.ciRun = arg.slice('--ci-run='.length) || null;
    else if (arg.startsWith('--ci-job=')) opts.ciJob = arg.slice('--ci-job='.length) || null;
    else if (arg.startsWith('--test-report=')) opts.testReport = path.resolve(ROOT, arg.slice('--test-report='.length));
    else if (arg.startsWith('--browser-report=')) opts.browserReport = path.resolve(ROOT, arg.slice('--browser-report='.length));
    else if (arg.startsWith('--pdf-print-report=')) opts.pdfPrintReport = path.resolve(ROOT, arg.slice('--pdf-print-report='.length));
    else if (arg.startsWith('--viewport-report=')) opts.viewportReport = path.resolve(ROOT, arg.slice('--viewport-report='.length));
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
  buttonsA12: { file: 'src/design-system/buttons/buttons.test.tsx', testNames: ['A12: Evidence manifest, 60-row receipt reconciliation, and independent-review ledger remain valid without hardcoded status'] },
  buttonsKeyboard: { file: 'src/design-system/buttons/buttons.test.tsx', testNames: ['Disabled link handlers block mouse clicks and Enter/Space keyboard activation', 'AppIconButton, AppCardButton, and preview policy enforce accessibility and restricted actions'] },
  formsSelection: { file: 'src/design-system/forms/forms.test.tsx', testNames: ['AppTinInput, AppTinLookupField, and AppTinResultCard enforce Cycle 07 masking, reveal defaults, and helper associations', 'Scoped publicCapability policy replaces broad preview bypasses'] },
  tablesPagination: { file: 'src/design-system/tables/tables.test.tsx', testNames: ['AppTable renders loading, error, empty, EN and BN pagination states correctly'] },
  datesFilter: { file: 'src/design-system/dates/dates.test.tsx', testNames: ['History date range filtering matches pinned original paymentDateFilter.ts with unfiltered no-bounds and rejects malformed dates'] },
  modalsDrafts: { file: 'src/design-system/modals/modals.test.tsx', testNames: ['DirtyCloseBanner renders Save Draft / Discard / Cancel for signed-in flows and Discard / Cancel for guests', 'SharedPayTaxProgressiveModal enforces V1 720px/1160px/760px/1000px geometry, plain subtitle without pill, and docked footerActions'] },
  modalsShell: { file: 'src/design-system/modals/modals.test.tsx', testNames: ['AppDialog, AppDrawer, and AppBottomSheet render correctly when open and return null when closed', 'AppConfirmDialog renders confirmation and destructive action variants'] },
  paymentEntry: { file: 'src/components/payments/paymentEntry.test.tsx', testNames: ['A03 PaymentAccessStep embeds V1 bilingual Login / OR / Walk-in Payment without 2-card detour for All Tax, Travel Tax, Gift Tax, and Other Tax', 'A03 previewLockBody disables modal body and footer controls while keeping header Back and Close enabled'] },
  paymentEntryLogic: { file: 'src/components/payments/paymentEntry.test.tsx', testNames: ['A03 payment entry logic resolves initial modes, sanitized login returnTo, and back guards across all 3 services'] },
  homeBanner: { file: 'src/features/home/home.test.tsx', testNames: ['Home 2 design tokens and layout metrics match approved specification', 'Home 2 dual-logo header renders exact NBR artwork, taxpay_site_logo CMS mapping, 2-button desktop header, and footer links'] },
  homeLookup: { file: 'src/features/home/home.test.tsx', testNames: ['record lookup distinguishes invalid input, service unavailability, unauthorized, and matches', '3dfa4c28: PaymentHistoryCard renders V1 informational rows without Download icons & VerifyRecordDialog enforces numeric tel guest mobile field'] },
  homeShell: { file: 'src/features/home/home.test.tsx', testNames: ['Home 2 desktop and mobile SSR markup matches EN/BN copy and excludes Home 1 / Home 3 and includes floating Help', 'A02: CitizenShellLayout & shared shell primitives enforce single <main>, inert modal backdrop, and unified brand/controls', 'PR #1171: Home 2 header/footer logos, inner Navbar/Footer brand links, and AppErrorBoundary all anchor to Homepage 2'] },
  homeOtherTax: { file: 'src/features/home/home.test.tsx', testNames: ['A03: resolveOtherTaxDialogStep and OtherTaxAccessDialog render unified Login / OR / Walk-in before Other Tax chooser'] },
  paymentsCore: { file: 'src/features/payments/payments.test.tsx', testNames: ['allTaxCatalogue, allTaxLogic & row engine enforce exact 170/168 V1 heads, 7-group order, blocked #5/#150, empty signed-in seed, max 5 frequent heads, Return AY, scope & Stage 3 rules'] },
  paymentsLaw: { file: 'src/features/payments/payments.test.tsx', testNames: ['R08: All 170 heads preserve unverified crosswalk, 164 active refs match ID+code with bdlaws URLs, 4 historical_only + 2 owner_review classified, and trigger stays outside checkbox label', 'Cycle 03 (#1143 M-07): formatSourceHeadSection renders Sec. UI prefix without altering raw codes or verifiedAct2023Section'] },
  paymentsPreview: { file: 'src/features/payments/payments.test.tsx', testNames: ['Batch 05: Unified previews display Tax Zone/Circle/AY, M-01 omits NBR notice input, and 450-char Unicode remarks boundary holds', 'Execution 07 (#1165): SignedInFacilitatorDetailsCard enforces owner-bound read-only display, restored draft email, and All Tax cross-taxpayer Return rules'] },
  paymentsSync: { file: 'src/features/payments/payments.test.tsx', testNames: ['A13 & V1 #1186: persistIdempotentTransaction syncs to shared disconnectedDemoRepository with owner isolation, recipient projection, and fail-closed preview/corrupt guards'] },
  paymentsStages: { file: 'src/features/payments/payments.test.tsx', testNames: ['AllTax, Gift Tax, and Travel Tax 3 stages render cleanly with shared channel/result/receipt components', 'Execution 08: Walk-in Save Draft prohibition, Draft revision conflict, Pay Again no-duplicate clone & single-flight submit lock'] },
  paymentsDrafts: { file: 'src/features/payments/payments.test.tsx', testNames: ['US-133 Pay Again AY rules, US-181 multiline EN/BN remarks end-to-end rendering, and F-079/F-080 draft revision conflict control', 'Execution 08: Walk-in Save Draft prohibition, Draft revision conflict, Pay Again no-duplicate clone & single-flight submit lock'] },
  paymentsClaim: { file: 'src/features/payments/payments.test.tsx', testNames: ['Walk-in claim rejects mismatched owner, forged ref, stale session, and preserves original payer identity', 'F-016: Eligible guest payment discovery, explicit claim ownership, preserved references, and deduped payment notification'] },
  f001Home: {
    file: 'src/features/home/home.test.tsx',
    testNames: [
      'F-001-T01: Public Home 2 desktop and mobile EN/BN renders guest Pay Tax, record lookup, all six approved benefits, and hides legacy Home 1/3 sections',
      'F-001-T02: Public Home 2 invalid or restricted record lookup never leaks private status/history and keeps profile benefits hidden from guests',
      'F-001-T03: Public Home 2 reload and search/banner failure preserves approved layout and allows retry',
    ],
  },
  us001GuestReturnClaim: {
    file: 'src/features/payments/payments.test.tsx',
    testNames: [
      'US-001-T01: Guest Tax with Return completes payment, emits confirmation & Payment Certificate, and opens same payment in verified account history',
      'US-001-T02: Tax with Return rejects second AY or non-Return head for same taxpayer and blocks mismatched account claim before submission',
      'US-001-T03: Interrupted guest Tax with Return reopens by saved reference and verified sign-in without duplicating payment',
      'Walk-in claim rejects mismatched owner, forged ref, stale session, and preserves original payer identity',
    ],
  },
  us002OtherTaxBatchValidation: {
    file: 'src/features/payments/payments.test.tsx',
    testNames: [
      'US-002-T01: Guest Other Tax submits multiple eligible heads and AYs as one parent with combined certificate and payer history lines',
      'US-002-T02: Mixed Other Tax batch rejects duplicate beneficiary/head/AY line and Return head without losing valid lines',
      'US-002-T03: Network-interrupted Other Tax submission retries safely with same idempotencyKey maintaining one parent and all valid lines',
      'allTaxCatalogue, allTaxLogic & row engine enforce exact 170/168 V1 heads, 7-group order, blocked #5/#150, empty signed-in seed, max 5 frequent heads, Return AY, scope & Stage 3 rules',
    ],
  },
  us005ExclusiveReturnRules: {
    file: 'src/features/payments/payments.test.tsx',
    testNames: [
      'US-005-T01: Exclusive Tax with Return supports single beneficiary and single AY for guest and signed-in payers',
      'US-005-T02: Tax with Return rejects second AY and non-Return head on same taxpayer at frontend validation while preserving V1 cross-taxpayer facilitation rule',
      'US-005-T03: Go back from invalid combination, remove prohibited selections, and resubmit one valid exclusive Tax with Return transaction',
      'Execution 07 (#1165): SignedInFacilitatorDetailsCard enforces owner-bound read-only display, restored draft email, and All Tax cross-taxpayer Return rules',
    ],
  },
  us168OptionalPayerTin: {
    file: 'src/features/payments/payments.test.tsx',
    testNames: [
      'US-168-T01 / F-167-T01: Walk-in Other Tax permits blank optional payer TIN or confirmed 12-digit payer TIN stored separately from recipient and linked on verified sign-in',
      'US-168-T02 / F-167-T02: Walk-in Other Tax rejects unconfirmed invalid payer TIN without forcing entry or granting history access from typed TIN alone',
      'US-168-T03 / F-167-T03: Walk-in Other Tax recovers from failed payer TIN lookup and defers history claiming strictly to verified sign-in',
      'Walk-in claim rejects mismatched owner, forged ref, stale session, and preserves original payer identity',
    ],
  },
  giftTax: { file: 'src/features/gift-tax/giftTax.test.tsx', testNames: ['Gift Tax progressive brackets, decimal paisa precision, distinct TINs, grouped relationships, and Undo guard (G6)', 'Gift Tax V1 Parity: AY projection, verified Zone/Circle vs Not verified, Role/Claim Exemption, collapsible slabs & R05 receipt rules'] },
  giftTaxMatrix: { file: 'src/features/gift-tax/giftTax.test.tsx', testNames: ['Cycle 03 (#1129 & #1137): Gift Tax role-first Donor lock, collapsible Schedule 3 slab breakdown, conditional journey, and EN/BN Sample Gift Tax certificate', 'Execution 07 (#1160 & #1165): Gift Tax linkedDonorRelationshipReset and signed-in read-only facilitator/payer details parity', 'Execution 08: Gift Tax 8-scenario matrix (role x auth x zero/positive), refresh recovery, retry, cancel/edit recalculate & duplicate prevention'] },
  travelPorts: { file: 'src/features/travel-tax/travelTax.test.tsx', testNames: ['F-145 & F-146: Land retains 16 searchable bilingual ports, Water uses free-text port without tax-zone inference, and mode switching clears incompatible ports', 'F-041, F-042, F-144, F-147..F-149: Guest/Signed-in access, BD lookup/unknown rejection, foreign fields, destination/date, and Water draft/reuse recovery'] },
  travelPassengers: { file: 'src/features/travel-tax/travelTax.test.tsx', testNames: ['F-150..F-154: Age on travel date, reject age >= 130, multi-passenger calculations, duplicate prevention, EN/BN and Light/Dark parity', 'F-155..F-159: Individual confirmation gating, medical referral without auto-exemption, Pay Now/OTC unselected channel structure, review summary, and Zero-Tax honesty'] },
  travelReceipt: { file: 'src/features/travel-tax/travelTax.test.tsx', testNames: ['F-043 & F-160..F-163: Multi-passenger Receipt/Certificate/PDF (EN/BN), OTC Pending honesty, recovery without raw passports, draft overwrite, and Pay Again', 'Execution 07 (#1165): Signed-in Travel Tax preview renders read-only facilitator card and TravelTaxModalFooter renders fixed stage actions'] },
  beneficiaries: { file: 'src/features/beneficiaries/beneficiaries.test.tsx', testNames: ['beneficiaryLogic allows optional name, requires 12-digit TIN + relationship, Others 1-80 chars, and BN errors', 'domainMutations support safe list deletion transfer, bulk move, and bulk delete', 'US-013/052/053/125 & US-101/122: BeneficiariesToolbar, Edit-Delete dialog, AllTax list filter, and Dashboard metrics/isolation render cleanly'] },
  beneficiariesTimeline: { file: 'src/features/beneficiaries/beneficiaries.test.tsx', testNames: ['getBeneficiaryTimelineEntries enforces ownerScope isolation, metadata, and item-level allocation sums', 'BeneficiariesView, BeneficiaryForm, BeneficiaryListManager, BeneficiaryBulkBar, BeneficiariesTable, and Timeline components render cleanly'] },
  historyReceived: { file: 'src/features/history/history.test.tsx', testNames: ['F-066 collectReceivedPaymentEntries enforces Completed-only recipient redaction, metadata allowlist, and cross-payer isolation', 'Execution 08: Received Payments omits Read Status & Payment Status filters, renders Gmail unread rows without badges, handles mixed tax types & preserves separate Financial Ledger'] },
  historyCsv: { file: 'src/features/history/history.test.tsx', testNames: ['F-074: Full filtered history export exports all matching rows beyond page limit with CSV formula sanitization'] },
  historyFilters: { file: 'src/features/history/history.test.tsx', testNames: ['F-065: History filters support tax head, AY, beneficiary, relationship/tag (standard & custom), status, date range, and search', 'Batch 06: Unified payment table masks TINs, formats +N more, distinguishes ownership/TDS/external/corrections, supports Gmail unread + modal actions, and preserves distinct Financial Ledger'] },
  historyLedger: { file: 'src/features/history/history.test.tsx', testNames: ['R11: Event-Based Tax Ledger enforces source-backed Act 2023 law refs, non-inferred dhara, 6-category filtering, sticky table/cards, and lifecycle view', 'R12 & #1184/#1175: Financial Ledger enforces 6 V1 columns, party display masking, 5 new detail fields, non-inferential taxType, and User1-only Simulation toggle'] },
  activity: { file: 'src/features/history/history.test.tsx', testNames: ['F-086 & F-087: Unified Activity aggregates chronological self/other/received/correction/report/event rows without leaks or duplicates'] },
  unsolicitedReports: { file: 'src/features/history/history.test.tsx', testNames: ['F-094: Unsolicited payment reporting validates, prevents active duplicates, emits notification, and renders UI follow-up'] },
  profile: { file: 'src/features/profile/profile.test.tsx', testNames: ['PROFILE_24_FIELD_MANIFEST matches exact 24 unique keys, Previous TIN first, and certificate sources', 'resolveTaxpayerProfile blocks signed-out access and isolates unlinked secondary accounts', 'MaskedProfileValue enforces profileContext on TIN copy and uses bilingual reveal aria labels'] },
  certificates: { file: 'src/features/certificates/certificates.test.tsx', testNames: ['buildPaymentCertificateRecord emits 1 combined certificate bound to tx originMode, ownerScope & reconciled total', 'ReceiptModal renders universal certificate directly for eligible payments and preserves non-certificate states', 'certificate reconciliation sums individually rounded paisa and rejects unsafe amounts'] },
  certificateExport: { file: 'src/features/certificates/certificates.test.tsx', testNames: ['universal certificate removes verbose preview paragraph, enforces >=14px text, and exports shared A4 PDF/Print helpers', 'Cycle 03: strict A4 certificate export rejects missing DOM without fallback and #1137 result labels align across payment types'] },
  accountMasking: { file: 'src/features/account/account.test.tsx', testNames: ['lookupTinIdentity fails closed on unknown TINs and restores * and @****.*** masks', 'resolveAccountStorageScope isolates signed-in users and walk-in session completely', 'All 30 demo accounts have strictly unique TINs/IDs/contacts, distinct scopes, and fail-closed cross-account profile isolation'] },
  accountOtp: { file: 'src/features/account/account.test.tsx', testNames: ['verifySimulationOtp and sanitizeReturnPath enforce validation and open-redirect protection', 'OTP challenge state machine enforces 750ms timings, single-flight lock, stale timer cancellation, and preview gate', 'OTP single-flight lock rejects duplicate submit without clearing active challenge timer'] },
  accountDemoRepo: { file: 'src/features/account/account.test.tsx', testNames: ['V1 #1185: Disconnected demo repo enforces explicit mode, idempotency, recipient isolation, notice/case scoping, guest separation, and fail-closed corruption guards'] },
  accountCopy: { file: 'src/features/account/account.test.tsx', testNames: ['A10: Copy parity enforces Login/Logout & লগইন/লগআউট, V1 sentence-case Home2 cards, and zero disallowed auth variants outside approved exceptions'] },
  corrections: { file: 'src/features/corrections/corrections.test.tsx', testNames: ['Verified challan correction safeguards: trusted records, derived circle, explicit allocation, duplicate & ledger immutability', 'Correction validation accepts eligible ALL_TAX_CATALOGUE heads, blocks ineligible/tampered payloads, and modal renders No-change defaults', 'Execution 08: Corrections vs Unsolicited Reports remain strictly separated and Citizen readback renders Approved/Rejected statuses cleanly'] },
  inquiries: { file: 'src/features/corrections/corrections.test.tsx', testNames: ['Unverified inquiry regex boundary validation and history formatting helpers', 'Corrections views and modals enforce account authentication and render cleanly in SSR'] },
  notifications: { file: 'src/shared/notifications.test.tsx', testNames: ['F-081..F-085 & F-087: reconcileScopedNotifications, recipient allocation bounds, first-login queue, and filters work cleanly', 'N05: reconcileScopedNotifications deduplicates reference aliases, preserves stable IDs and readAt, updates content, survives repeated reloads, and isolates scopes'] },
  notificationCards: { file: 'src/shared/notifications.test.tsx', testNames: ['notifications are isolated per account scope, ordered newest-first, and Zero-Tax builds clean notification copy', 'NotificationsView enforces signed-out auth gate and NotificationItemCard renders unread/read & deep link', 'Batch 05: Gmail-style toggleScopedNotificationRead flips unread <-> read cleanly and NotificationItemCard renders Mark as unread on read items'] },
  support: { file: 'src/features/support/supportGuidance.test.tsx', testNames: ['F-139 & F-143: All 11 bilingual user guides have complete sections, valid routes, and fixed metadata', 'SSR markup renders EN/BN & Light/Dark for Guides, FAQ/Glossary, Resources, Legal and keeps public_help_question unlocked in PUBLIC_PREVIEW'] },
  supportFaq: { file: 'src/features/support/supportGuidance.test.tsx', testNames: ['F-140: Searchable categorized FAQ & Glossary cover all core terms with resettable no-match support'] },
  supportLegal: { file: 'src/features/support/supportGuidance.test.tsx', testNames: ['F-141 & F-142: Verified contacts/URLs only and explicit non-settlement prototype disclosures', 'R10 & S07/N64: Unsolicited report reasons match V1 wording and Public Incident intake enforces validation, preview unavailability, and idempotent test adapter'] },
  accAuth01: { file: 'src/features/acceptance/acceptanceAccountProfileAuth.test.tsx', testNames: ['ACC-AUTH-01: 30 demo accounts, OTP auth, preview blocks, and single-page 24-field masked Taxpayer Profile (15 rows)'] },
  accAuth02: { file: 'src/features/acceptance/acceptanceAccountProfileAuth.test.tsx', testNames: ['ACC-AUTH-02: First-login demo OTP sequential welcome + unread notice queue with interrupt resume (6 rows)'] },
  accAuth03: { file: 'src/features/acceptance/acceptanceAccountProfileAuth.test.tsx', testNames: ['ACC-AUTH-03: Strict cross-account storage isolation across sign-out and sign-in recovery (12 rows)'] },
  accAuth04: { file: 'src/features/acceptance/acceptanceAccountProfileAuth.test.tsx', testNames: ['ACC-AUTH-04: Bilingual EN/BN runtime parity and per-account language storage isolation (9 rows)'] },
  accBen01: { file: 'src/features/acceptance/acceptanceBeneficiariesAndTin.test.tsx', testNames: ['ACC-BEN-01: Saved-first TIN lookup, 30 sample suggestions, distinct payer/recipient, and one-time vs saved flow (36 rows)'] },
  accBen02: { file: 'src/features/acceptance/acceptanceBeneficiariesAndTin.test.tsx', testNames: ['ACC-BEN-02: Beneficiaries CRUD, optional name, mandatory final tag, 5-list cap, Edit-only Delete, dormant Excel F-062 & bulk ops (54 rows)'] },
  accBen03: { file: 'src/features/acceptance/acceptanceBeneficiariesAndTin.test.tsx', testNames: ['ACC-BEN-03: Beneficiary timeline shows exact owner-scoped allocations and batch sums without foreign leak (15 rows)'] },
  accDash01: { file: 'src/features/acceptance/acceptanceDashboardNoticesCertificates.test.tsx', testNames: ['ACC-DASH-01: Dashboard payer totals, no double-count across recipients, card triad, empty and unavailable row states (30 rows)'] },
  accCert01: { file: 'src/features/acceptance/acceptanceDashboardNoticesCertificates.test.tsx', testNames: ['ACC-CERT-01: Universal combined Payment Certificates remain separate from deferred Tax Credit Certificates (47 rows)'] },
  accNotif01: { file: 'src/features/acceptance/acceptanceDashboardNoticesCertificates.test.tsx', testNames: ['ACC-NOTIF-01: Scoped notifications, recipient redaction, sequential ack, read toggle & unified activity timeline (51 rows)'] },
  accCorrRec01: { file: 'src/features/acceptance/acceptanceDashboardNoticesCertificates.test.tsx', testNames: ['ACC-CORR-REC-01: Corrections readback, unsolicited report tracking, Return/Office sync reconciliation & stability (32 rows)'] },
  accHist01: { file: 'src/features/acceptance/acceptanceHistoryLedgerReports.test.tsx', testNames: ['ACC-HIST-01: History multi-criteria filters, date bounds, responsive pagination & formula-safe full CSV export (21 rows)'] },
  accHist02: { file: 'src/features/acceptance/acceptanceHistoryLedgerReports.test.tsx', testNames: ['ACC-HIST-02: Received Payments redaction & isolation + Event/Financial Ledger non-inferential attribution (13 rows)'] },
  accHist03: { file: 'src/features/acceptance/acceptanceHistoryLedgerReports.test.tsx', testNames: ['ACC-HIST-03: Disconnected sync idempotency, owner scope isolation, and fail-closed corruption guards (18 rows)'] },
  accHist04: { file: 'src/features/acceptance/acceptanceHistoryLedgerReports.test.tsx', testNames: ['ACC-HIST-04: Verified challan corrections, Unsolicited payment reports & Unverified inquiries preserve ledger immutability (26 rows)'] },
  accHome01: { file: 'src/features/acceptance/acceptanceHomeNavigationGuidance.test.tsx', testNames: ['ACC-HOME-01: Home 2 five-banner palette, fixed left copy & 2 CTAs, logo publishing, and safe reference lookup (60 rows)'] },
  accHelp01: { file: 'src/features/acceptance/acceptanceHomeNavigationGuidance.test.tsx', testNames: ['ACC-HELP-01: Public guides, searchable FAQ/glossary, official resources, legal boundary & public incident intake (45 rows)'] },
  accShell01: { file: 'src/features/acceptance/acceptanceHomeNavigationGuidance.test.tsx', testNames: ['ACC-SHELL-01: Responsive citizen shell, mobile bottom dock, inert modal backdrop & keyboard accessibility (15 rows)'] },
  accPay01: { file: 'src/features/acceptance/acceptancePaymentsAndPreview.test.tsx', testNames: ['ACC-PAY-01: Other Tax combined multi-beneficiary multi-head multi-AY rules, 170/168 catalogue, 256 cap & single combined certificate (39 rows)'] },
  accPay02: { file: 'src/features/acceptance/acceptancePaymentsAndPreview.test.tsx', testNames: ['ACC-PAY-02: Exclusive Tax with Return enforces single taxpayer & single AY and recovers valid exclusive submission (17 rows)'] },
  accPay03: { file: 'src/features/acceptance/acceptancePaymentsAndPreview.test.tsx', testNames: ['ACC-PAY-03: Walk-in & Guest recovery prevents unverified claim by TIN alone and binds verified sign-in ownership (15 rows)'] },
  accPay04: { file: 'src/features/acceptance/acceptancePaymentsAndPreview.test.tsx', testNames: ['ACC-PAY-04: Stage 3 Final Preview & multiline remarks preserve 450 Unicode chars, escape markup, and isolate across Draft & Pay Again (6 rows)'] },
  accPay05: { file: 'src/features/acceptance/acceptancePaymentsAndPreview.test.tsx', testNames: ['ACC-PAY-05: Pay Again clones completed batch lines without auto-submitting noncurrent AY and leaves original tx immutable (18 rows)'] },
  accPay06: { file: 'src/features/acceptance/acceptancePaymentsAndPreview.test.tsx', testNames: ['ACC-PAY-06: Saved Draft lifecycle, revision conflicts, guest session recovery, and DirtyCloseBanner guards (27 rows)'] },
  accTt01: { file: 'src/features/acceptance/acceptanceTravelTax.test.tsx', testNames: ['ACC-TT-01: Travel Tax ports, Land 16 vs Water free-text, destination, travel date, and mode-switch clearing (87 rows)'] },
  accTt02: { file: 'src/features/acceptance/acceptanceTravelTax.test.tsx', testNames: ['ACC-TT-02: Travel Tax passengers, BD/Foreign validation, age-on-travel-date brackets, medical referral & confirmation gating (65 rows)'] },
  accTt03: { file: 'src/features/acceptance/acceptanceTravelTax.test.tsx', testNames: ['ACC-TT-03: Travel Tax multi-passenger Certificate, Zero-Tax / OTC Pending honesty, and masked recovery without raw passports (22 rows)'] },
};

export const BROWSER_SCENARIO_IDS = [
  'B01-forms-access-i18n-isolation',
  'B02-gift-tax-walkin',
  'B03-travel-other-tax-walkin',
  'B04-all-tax-walkin',
  'B05-auth-otp-notices',
  'B06-history-receipts',
  'B07-beneficiaries-drafts-corrections',
  'B08-ledger-profile-certificates',
  'B09-account-isolation-notice-deferral',
  'B10-home2-guidance-mobile-backdrop',
  'B11-a03-other-tax-otp-v1-delta',
  'A01-tokens-contrast',
  'A02-A06-inner-shell-320-1280',
  'A10-Home2-copy-A06',
  'DS-phase1-design-system-closure',
];
const BROWSER_SCENARIO_SET = new Set(BROWSER_SCENARIO_IDS);

function verifyBrowserScenarioRefs(ids) {
  for (const id of ids) {
    if (!BROWSER_SCENARIO_SET.has(id)) {
      throw new Error(`Unknown browser scenario reference in evidence manifest: ${id}`);
    }
  }
  return ids;
}

const AUDIT_FINDINGS = [
  { auditId: 'A01', title: 'Authoritative design tokens & split visual identity (#2C5EAD/#1E4484/#1B427D/#5CA8D8 + WCAG contrast)', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA01]), browserScenarios: verifyBrowserScenarioRefs(['A01-tokens-contrast']) } },
  { auditId: 'A02', title: 'Shared application shell, single-landmark modal framing, brand return & 320-1280px overflow-free layout', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.homeShell, S.tablesPagination]), browserScenarios: verifyBrowserScenarioRefs(['A02-A06-inner-shell-320-1280']) } },
  { auditId: 'A03', title: 'Unified payment entry, real inert Home2 modal backdrop, embedded OTP/Walk-in, owner isolation & preview-safe Back', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.paymentEntry, S.paymentEntryLogic, S.homeOtherTax, S.accountOtp]), browserScenarios: verifyBrowserScenarioRefs(['B01-forms-access-i18n-isolation', 'B03-travel-other-tax-walkin', 'B10-home2-guidance-mobile-backdrop', 'B11-a03-other-tax-otp-v1-delta']), smokeSuite: 'scripts/pages-smoke.cjs' } },
  { auditId: 'A04', title: 'Travel Tax shared modal, channel & combined certificate flow', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.travelPorts, S.travelPassengers, S.travelReceipt]), browserScenarios: verifyBrowserScenarioRefs(['B03-travel-other-tax-walkin', 'B07-beneficiaries-drafts-corrections']) } },
  { auditId: 'A05', title: 'Shared modal foundation (AppDialog, AppBottomSheet, OtherTaxDialog header Back & service accents)', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.modalsShell, S.modalsDrafts, S.paymentEntry]), browserScenarios: verifyBrowserScenarioRefs(['B01-forms-access-i18n-isolation', 'B03-travel-other-tax-walkin', 'B11-a03-other-tax-otp-v1-delta']) } },
  { auditId: 'A06', title: 'Computed typography & 14px minimum floor across desktop/mobile EN/BN with authoritative typographyExceptions.json registry', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA06]), browserScenarios: verifyBrowserScenarioRefs(['A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06']) } },
  { auditId: 'A07', title: 'Mobile pagination on UnifiedPaymentTable', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.historyFilters, S.tablesPagination]), browserScenarios: verifyBrowserScenarioRefs(['B10-home2-guidance-mobile-backdrop']) } },
  { auditId: 'A08', title: 'Shared ledger table foundation (AppLedgerTableShell + 6-column financial ledger + row Details)', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.historyLedger]), browserScenarios: verifyBrowserScenarioRefs(['B06-history-receipts', 'B08-ledger-profile-certificates']) } },
  { auditId: 'A09', title: 'Safe returnTo query parameter allowlist', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.accountOtp, S.paymentEntryLogic]), browserScenarios: verifyBrowserScenarioRefs(['B05-auth-otp-notices', 'B11-a03-other-tax-otp-v1-delta']) } },
  { auditId: 'A10', title: 'Bilingual EN/BN Login/Logout terminology & V1 sentence-case Home2 card titles', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.accountCopy, S.homeShell]), browserScenarios: verifyBrowserScenarioRefs(['A10-Home2-copy-A06']) } },
  { auditId: 'A11', title: 'Legacy dead-code cleanup, arch:check <=200 lines & dist hygiene', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA11]), browserScenarios: verifyBrowserScenarioRefs(['A02-A06-inner-shell-320-1280']), smokeSuite: 'scripts/pages-smoke.cjs' } },
  { auditId: 'A12', title: 'Machine-readable acceptance evidence manifest, 60-row receipt reconciliation & independent review ledger', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA12]), browserScenarios: verifyBrowserScenarioRefs([...BROWSER_SCENARIO_IDS]), generator: 'scripts/generate-evidence-manifest.mjs' } },
  { auditId: 'A13', title: 'V1 bb26faf2 / #1187 / #1198 parity, surgical cross-store rollback/recovery journal & immutable historical fields', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.paymentsSync, S.accountDemoRepo]), browserScenarios: verifyBrowserScenarioRefs(['B02-gift-tax-walkin', 'B03-travel-other-tax-walkin', 'B04-all-tax-walkin', 'B08-ledger-profile-certificates', 'B09-account-isolation-notice-deferral', 'B11-a03-other-tax-otp-v1-delta']) } },
  { auditId: 'A14', title: 'Approved read-only PUBLIC_PREVIEW restrictions preserved intentionally', disposition: 'PRESERVED_RESTRICTION', mappedTests: { unitTests: verifyTestSuiteRefs([S.paymentEntry, S.formsSelection]), browserScenarios: verifyBrowserScenarioRefs(['B01-forms-access-i18n-isolation', 'B11-a03-other-tax-otp-v1-delta']), smokeSuite: 'scripts/pages-smoke.cjs' } },
  { auditId: 'A15', title: 'Font stack consolidated to Poppins + Noto Sans Bengali only', disposition: 'CORRECTED', mappedTests: { unitTests: verifyTestSuiteRefs([S.buttonsA06]), browserScenarios: verifyBrowserScenarioRefs(['A02-A06-inner-shell-320-1280']) } },
];

const REGRESSION_HOME_BENEFITS_LOOKUP = {
  domain: 'Home2 Carousel, Brand Assets & Reference Lookup',
  matchedBehavior: 'home-benefits-lookup-contract',
  evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE',
  testSuites: [S.f001Home, S.homeLookup],
  browserScenarios: ['A10-Home2-copy-A06', 'B10-home2-guidance-mobile-backdrop'],
};

const REGRESSION_GUEST_RETURN_CLAIM_EVIDENCE = {
  domain: 'Core Payments (Tax with Return & Other Tax)',
  matchedBehavior: 'walkin-return-claim-combined-certificate',
  evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE',
  testSuites: [S.us001GuestReturnClaim, S.certificates],
  browserScenarios: ['B04-all-tax-walkin', 'B08-ledger-profile-certificates'],
};

const REGRESSION_OTHER_TAX_BATCH_EVIDENCE = {
  domain: 'Core Payments (Tax with Return & Other Tax)',
  matchedBehavior: 'other-tax-combined-allocations-validation',
  evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE',
  testSuites: [S.us002OtherTaxBatchValidation, S.certificates],
  browserScenarios: ['B04-all-tax-walkin', 'B06-history-receipts'],
};

const REGRESSION_EXCLUSIVE_RETURN_EVIDENCE = {
  domain: 'Core Payments (Tax with Return & Other Tax)',
  matchedBehavior: 'exclusive-tax-with-return-rules',
  evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE',
  testSuites: [S.us005ExclusiveReturnRules, S.paymentsStages],
  browserScenarios: ['B04-all-tax-walkin'],
};

const REGRESSION_OPTIONAL_PAYER_TIN_EVIDENCE = {
  domain: 'Core Payments (Tax with Return & Other Tax)',
  matchedBehavior: 'walkin-optional-payer-tin-claim',
  evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE',
  testSuites: [S.us168OptionalPayerTin, S.paymentsClaim],
  browserScenarios: ['B04-all-tax-walkin', 'B08-ledger-profile-certificates'],
};

function buildDirectEvidenceFromRegistryEntry(entry) {
  return {
    domain: entry.domain,
    matchedBehavior: entry.matchedBehavior,
    evidenceResolutionMode: 'DIRECT_REQUIREMENT_ASSERTION',
    directRegistryRationale: entry.rationale,
    directMeta: {
      route: entry.route,
      role: entry.role,
      fixture: entry.fixture,
      locale: entry.locale,
    },
    testSuites: [{ file: entry.testFile, testNames: [entry.assertionKey] }],
    browserScenarios: entry.browserScenarios,
  };
}

export const EXPLICIT_ACCEPTANCE_EVIDENCE_BY_ID = new Map([
  ['F-001-T01', REGRESSION_HOME_BENEFITS_LOOKUP],
  ['F-001-T02', REGRESSION_HOME_BENEFITS_LOOKUP],
  ['F-001-T03', REGRESSION_HOME_BENEFITS_LOOKUP],
  ['US-001-T02', REGRESSION_GUEST_RETURN_CLAIM_EVIDENCE],
  ['US-005-T01', REGRESSION_EXCLUSIVE_RETURN_EVIDENCE],
  ['US-005-T02', REGRESSION_EXCLUSIVE_RETURN_EVIDENCE],
]);

export const EXPLICIT_ACCEPTANCE_EVIDENCE_BY_PARENT = new Map([
  ['F-001', REGRESSION_HOME_BENEFITS_LOOKUP],
  ['US-001', REGRESSION_GUEST_RETURN_CLAIM_EVIDENCE],
  ['F-011', REGRESSION_GUEST_RETURN_CLAIM_EVIDENCE],
  ['F-016', REGRESSION_GUEST_RETURN_CLAIM_EVIDENCE],
  ['US-074', REGRESSION_GUEST_RETURN_CLAIM_EVIDENCE],
  ['F-167', REGRESSION_OPTIONAL_PAYER_TIN_EVIDENCE],
  ['US-168', REGRESSION_OPTIONAL_PAYER_TIN_EVIDENCE],
  ['US-002', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['US-006', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['US-107', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['US-126', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['US-135', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['F-032', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['F-033', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['F-034', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['F-035', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['F-036', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['F-037', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['F-038', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['F-045', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['F-137', REGRESSION_OTHER_TAX_BATCH_EVIDENCE],
  ['US-005', REGRESSION_EXCLUSIVE_RETURN_EVIDENCE],
  ['F-026', REGRESSION_EXCLUSIVE_RETURN_EVIDENCE],
  ['F-027', REGRESSION_EXCLUSIVE_RETURN_EVIDENCE],
  ['F-028', REGRESSION_EXCLUSIVE_RETURN_EVIDENCE],
  ['F-029', REGRESSION_EXCLUSIVE_RETURN_EVIDENCE],
  ['F-030', REGRESSION_EXCLUSIVE_RETURN_EVIDENCE],
  ['F-031', REGRESSION_EXCLUSIVE_RETURN_EVIDENCE],
  ['F-015', { domain: 'Taxpayer Profile (24 Fields & Masking)', matchedBehavior: 'profile-24-fields-masking', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.profile, S.accountMasking], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B08-ledger-profile-certificates'] }],
  ['F-166', { domain: 'Taxpayer Profile (24 Fields & Masking)', matchedBehavior: 'profile-24-fields-masking', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.profile], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B08-ledger-profile-certificates'] }],
  ['US-167', { domain: 'Taxpayer Profile (24 Fields & Masking)', matchedBehavior: 'profile-24-fields-masking', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.profile], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B08-ledger-profile-certificates'] }],
  ['F-019', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.beneficiaries], browserScenarios: ['B01-forms-access-i18n-isolation', 'B04-all-tax-walkin', 'B07-beneficiaries-drafts-corrections'] }],
  ['F-020', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.beneficiaries], browserScenarios: ['B01-forms-access-i18n-isolation', 'B04-all-tax-walkin', 'B07-beneficiaries-drafts-corrections'] }],
  ['F-021', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.beneficiaries], browserScenarios: ['B01-forms-access-i18n-isolation', 'B04-all-tax-walkin', 'B07-beneficiaries-drafts-corrections'] }],
  ['F-022', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.paymentsCore], browserScenarios: ['B01-forms-access-i18n-isolation', 'B04-all-tax-walkin'] }],
  ['F-023', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.paymentsCore], browserScenarios: ['B01-forms-access-i18n-isolation', 'B04-all-tax-walkin'] }],
  ['F-039', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.paymentsCore, S.beneficiaries], browserScenarios: ['B04-all-tax-walkin', 'B07-beneficiaries-drafts-corrections'] }],
  ['F-136', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.beneficiaries], browserScenarios: ['B01-forms-access-i18n-isolation', 'B07-beneficiaries-drafts-corrections'] }],
  ['US-014', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.paymentsCore, S.beneficiaries], browserScenarios: ['B04-all-tax-walkin', 'B07-beneficiaries-drafts-corrections'] }],
  ['US-015', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.beneficiaries], browserScenarios: ['B01-forms-access-i18n-isolation', 'B07-beneficiaries-drafts-corrections'] }],
  ['US-016', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.paymentsCore], browserScenarios: ['B04-all-tax-walkin', 'B07-beneficiaries-drafts-corrections'] }],
  ['US-123', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.beneficiaries], browserScenarios: ['B01-forms-access-i18n-isolation', 'B07-beneficiaries-drafts-corrections'] }],
  ['US-132', { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-saved-first-one-time-payee', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.beneficiaries], browserScenarios: ['B01-forms-access-i18n-isolation', 'B07-beneficiaries-drafts-corrections'] }],
  ['F-066', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'received-payments-tab', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyReceived], browserScenarios: ['B06-history-receipts', 'B09-account-isolation-notice-deferral'] }],
  ['US-012', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'received-payments-tab', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyReceived], browserScenarios: ['B06-history-receipts', 'B09-account-isolation-notice-deferral'] }],
  ['US-075', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'received-payments-tab', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyReceived, S.notifications], browserScenarios: ['B06-history-receipts', 'B09-account-isolation-notice-deferral'] }],
  ['F-071', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-pay-again-batch-clone', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyFilters, S.paymentsDrafts], browserScenarios: ['B06-history-receipts'] }],
  ['F-072', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-pay-again-batch-clone', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyFilters, S.paymentsDrafts], browserScenarios: ['B06-history-receipts'] }],
  ['F-073', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-pay-again-batch-clone', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyFilters, S.paymentsDrafts], browserScenarios: ['B06-history-receipts'] }],
  ['F-138', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-pay-again-batch-clone', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyFilters, S.paymentsDrafts], browserScenarios: ['B06-history-receipts'] }],
  ['US-007', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-pay-again-batch-clone', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyFilters, S.paymentsDrafts], browserScenarios: ['B06-history-receipts'] }],
  ['US-133', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-pay-again-batch-clone', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyFilters, S.paymentsDrafts], browserScenarios: ['B06-history-receipts'] }],
  ['F-074', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-csv-export', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyCsv], browserScenarios: ['B06-history-receipts'] }],
  ['US-048', { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-csv-export', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyCsv], browserScenarios: ['B06-history-receipts'] }],
  ['F-178', { domain: 'Core Payments (Tax with Return & Other Tax)', matchedBehavior: 'stage3-preview-validation', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.paymentsPreview, S.paymentsDrafts], browserScenarios: ['B04-all-tax-walkin', 'B07-beneficiaries-drafts-corrections'] }],
  ['US-181', { domain: 'Core Payments (Tax with Return & Other Tax)', matchedBehavior: 'stage3-preview-validation', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.paymentsPreview, S.paymentsDrafts], browserScenarios: ['B04-all-tax-walkin', 'B07-beneficiaries-drafts-corrections'] }],
]);

/**
 * Regex candidate discovery ONLY: maps acceptance/*.test.tsx references as MAPPED_REGRESSION_SUITE candidates
 * and must NEVER promote any requirement to DIRECT_REQUIREMENT_ASSERTION.
 */
const ACCEPTANCE_REGRESSION_CANDIDATE_BY_ID = (() => {
  const refByTitle = new Map();
  for (const ref of Object.values(S)) {
    if (ref.file.startsWith('src/features/acceptance/')) {
      for (const title of ref.testNames) {
        refByTitle.set(title, ref);
      }
    }
  }
  const map = new Map();
  const accDir = path.join(ROOT, 'src/features/acceptance');
  if (fs.existsSync(accDir)) {
    for (const fname of fs.readdirSync(accDir).filter((f) => f.endsWith('.test.tsx')).sort()) {
      const src = fs.readFileSync(path.join(accDir, fname), 'utf8');
      const matches = [...src.matchAll(/test\(\s*([`'"])([\s\S]*?)\1\s*,/g)];
      for (let i = 0; i < matches.length; i += 1) {
        const title = matches[i][2].replace(/\s+/g, ' ').trim();
        const ref = refByTitle.get(title);
        if (!ref) continue;
        const start = matches[i].index;
        const end = i + 1 < matches.length ? matches[i + 1].index : src.length;
        const ids = src.slice(start, end).match(/\b(?:F|US)-\d{3}-T\d{2}\b|\bUS-HOME-\d{3}-T\d{2}\b/g) || [];
        for (const id of ids) {
          map.set(id, ref);
        }
      }
    }
  }
  return map;
})();

export function resolveAcceptanceEvidence(row, featuresById, storiesById, validatedRegistry = EXPLICIT_DIRECT_REQUIREMENT_REGISTRY) {
  const directEntry = row.acceptanceId && validatedRegistry instanceof Map ? validatedRegistry.get(row.acceptanceId) : undefined;
  const base = resolveAcceptanceFallbackMeta(row, featuresById, storiesById);
  if (directEntry) {
    return buildDirectEvidenceFromRegistryEntry(directEntry);
  }
  const candidateRegressionSuite = row.acceptanceId ? ACCEPTANCE_REGRESSION_CANDIDATE_BY_ID.get(row.acceptanceId) : undefined;
  const mergedSuites =
    candidateRegressionSuite && !base.testSuites.some((s) => s.file === candidateRegressionSuite.file && s.testNames.some((t) => candidateRegressionSuite.testNames.includes(t)))
      ? [...base.testSuites, candidateRegressionSuite]
      : base.testSuites;
  return {
    ...base,
    evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE',
    testSuites: mergedSuites,
  };
}

function resolveAcceptanceFallbackMeta({ acceptanceId, parentId, condition, expectedResult }, featuresById, storiesById) {
  if (acceptanceId && EXPLICIT_ACCEPTANCE_EVIDENCE_BY_ID.has(acceptanceId)) {
    return EXPLICIT_ACCEPTANCE_EVIDENCE_BY_ID.get(acceptanceId);
  }
  if (parentId && EXPLICIT_ACCEPTANCE_EVIDENCE_BY_PARENT.has(parentId)) {
    return EXPLICIT_ACCEPTANCE_EVIDENCE_BY_PARENT.get(parentId);
  }
  const fMeta = featuresById.get(parentId);
  const sMeta = storiesById.get(parentId);
  const featureHint = parentId.startsWith('F-') ? parentId : sMeta?.linkedFeatures[0] || '';
  const slice = fMeta?.v2Slice || featuresById.get(featureHint)?.v2Slice || '';
  const moduleName = sMeta?.module || '';
  const text = `${condition} ${expectedResult}`.toLowerCase();

  if (['F-002', 'F-139', 'F-140', 'F-141', 'F-142', 'F-143'].includes(parentId) || ['US-056', 'US-057', 'US-136', 'US-137', 'US-138', 'US-139', 'US-140'].includes(parentId)) {
    if (/\bfaq\b|glossary|search|category|no match|reset/.test(text)) {
      return { domain: 'Public Guidance, FAQ, Legal & Support', matchedBehavior: 'faq-glossary-search', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.supportFaq], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B10-home2-guidance-mobile-backdrop'] };
    }
    if (/legal|privacy|terms|disclaimer|incident|report|contact/.test(text)) {
      return { domain: 'Public Guidance, FAQ, Legal & Support', matchedBehavior: 'legal-disclosure-incident', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.supportLegal], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B10-home2-guidance-mobile-backdrop'] };
    }
    return { domain: 'Public Guidance, FAQ, Legal & Support', matchedBehavior: 'bilingual-guides-help', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.support], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B10-home2-guidance-mobile-backdrop'] };
  }
  if (['F-122', 'F-123'].includes(parentId) || ['US-058', 'US-108', 'US-113'].includes(parentId)) {
    if (/keyboard|focus|tab|esc|enter|space|aria/.test(text)) {
      return { domain: 'Responsive Shell, Keyboard Accessibility & Typography', matchedBehavior: 'keyboard-a11y', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.buttonsKeyboard, S.modalsShell], browserScenarios: ['A02-A06-inner-shell-320-1280'] };
    }
    return { domain: 'Responsive Shell, Keyboard Accessibility & Typography', matchedBehavior: 'responsive-shell-typography', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.homeShell, S.buttonsA06], browserScenarios: ['A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06'] };
  }
  if (parentId.startsWith('US-HOME') || slice === 'F-13' || moduleName === 'Homepage & payment record search') {
    if (/verify|lookup|search|record|challan|invalid|unauthor|service/.test(text)) {
      return { domain: 'Home2 Carousel, Brand Assets & Reference Lookup', matchedBehavior: 'record-lookup', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.homeLookup], browserScenarios: ['A10-Home2-copy-A06', 'B10-home2-guidance-mobile-backdrop'] };
    }
    if (/other tax|login|walk-in|chooser/.test(text)) {
      return { domain: 'Home2 Carousel, Brand Assets & Reference Lookup', matchedBehavior: 'home-other-tax-entry', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.homeOtherTax, S.paymentEntry], browserScenarios: ['B03-travel-other-tax-walkin', 'B11-a03-other-tax-otp-v1-delta'] };
    }
    return { domain: 'Home2 Carousel, Brand Assets & Reference Lookup', matchedBehavior: 'home-banner-shell-copy', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.homeBanner, S.homeShell], browserScenarios: ['A10-Home2-copy-A06'] };
  }
  if (slice === 'F-22' || moduleName.startsWith('Travel Tax')) {
    if (/port|land|water|route|mode switch|destination|date/.test(text)) {
      return { domain: 'Travel Tax', matchedBehavior: 'travel-ports-mode-details', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.travelPorts], browserScenarios: ['B03-travel-other-tax-walkin'] };
    }
    if (/receipt|certificate|pdf|otc|pending|passport|pay again|draft|recover|facility|facilitator/.test(text)) {
      return { domain: 'Travel Tax', matchedBehavior: 'travel-receipt-otc-recovery', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.travelReceipt, S.certificates], browserScenarios: ['B03-travel-other-tax-walkin', 'B07-beneficiaries-drafts-corrections'] };
    }
    return { domain: 'Travel Tax', matchedBehavior: 'travel-passengers-age-medical', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.travelPassengers, S.paymentsStages], browserScenarios: ['B03-travel-other-tax-walkin'] };
  }
  if (slice === 'F-20' || moduleName === 'Receipts, certificates and ledger') {
    if (/ledger|balance|dhara|posting|simulation|credit evidence/.test(text)) {
      return { domain: 'Combined Payment Certificates & Challan Lookup', matchedBehavior: 'event-financial-ledger', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyLedger], browserScenarios: ['B08-ledger-profile-certificates'] };
    }
    if (/pdf|print|a4|download|14px/.test(text)) {
      return { domain: 'Combined Payment Certificates & Challan Lookup', matchedBehavior: 'certificate-a4-export', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.certificateExport], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B08-ledger-profile-certificates'] };
    }
    return { domain: 'Combined Payment Certificates & Challan Lookup', matchedBehavior: 'universal-payment-certificate', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.certificates], browserScenarios: ['B06-history-receipts', 'B08-ledger-profile-certificates'] };
  }
  if (slice === 'F-01' || moduleName === 'Sign-in and taxpayer profile' || parentId === 'US-042' || parentId === 'US-043' || parentId === 'US-102' || parentId === 'F-124') {
    if (/otp|cooldown|resend|single-flight|returnto|redirect|fallback|750/.test(text)) {
      return { domain: 'Account Session, OTP Login & Owner Isolation', matchedBehavior: 'otp-returnto-guard', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.accountOtp, S.paymentEntryLogic], browserScenarios: ['B05-auth-otp-notices', 'B11-a03-other-tax-otp-v1-delta'] };
    }
    if (/mask|30|directory|isolat|secondary|previous tin/.test(text)) {
      return { domain: 'Account Session, OTP Login & Owner Isolation', matchedBehavior: 'account-isolation-masking', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.accountMasking, S.profile], browserScenarios: ['B01-forms-access-i18n-isolation', 'B09-account-isolation-notice-deferral', 'B11-a03-other-tax-otp-v1-delta'] };
    }
    return { domain: 'Account Session, OTP Login & Owner Isolation', matchedBehavior: 'unified-login-access', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.paymentEntry, S.accountCopy], browserScenarios: ['B01-forms-access-i18n-isolation', 'B05-auth-otp-notices', 'B11-a03-other-tax-otp-v1-delta'] };
  }
  if (slice === 'F-09' || moduleName === 'Saved drafts' || ['F-075', 'F-076', 'F-077', 'F-078', 'F-079', 'F-080'].includes(parentId)) {
    if (/dirty|discard|cancel|confirm|modal|sheet/.test(text)) {
      return { domain: 'Saved Drafts & Dirty-Close Recovery', matchedBehavior: 'dirty-close-guard', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.modalsDrafts, S.modalsShell], browserScenarios: ['A02-A06-inner-shell-320-1280'] };
    }
    return { domain: 'Saved Drafts & Dirty-Close Recovery', matchedBehavior: 'draft-lifecycle-conflict', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.paymentsDrafts], browserScenarios: ['B07-beneficiaries-drafts-corrections'] };
  }
  if (slice === 'F-24' || moduleName === 'In-app notifications and activity') {
    if (/unread|mark as read|mark as unread|card|badge|first-login|first login/.test(text)) {
      return { domain: 'In-App Notifications & Unified Activity', matchedBehavior: 'notification-read-state-ui', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.notificationCards], browserScenarios: ['B05-auth-otp-notices', 'B09-account-isolation-notice-deferral'] };
    }
    if (/activity|timeline|chronological/.test(text)) {
      return { domain: 'In-App Notifications & Unified Activity', matchedBehavior: 'unified-activity-feed', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.activity], browserScenarios: ['B07-beneficiaries-drafts-corrections'] };
    }
    return { domain: 'In-App Notifications & Unified Activity', matchedBehavior: 'notification-reconcile-isolation', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.notifications], browserScenarios: ['B05-auth-otp-notices', 'B09-account-isolation-notice-deferral'] };
  }
  if (slice === 'F-10' || moduleName === 'Corrections and unwanted payments' || ['F-090', 'F-092', 'F-093', 'F-094', 'F-095', 'F-096', 'F-097', 'F-169'].includes(parentId)) {
    if (/unsolicited|unwanted|recipient|report/.test(text)) {
      return { domain: 'Corrections & Unsolicited Payment Reports', matchedBehavior: 'unsolicited-payment-report', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.unsolicitedReports, S.corrections], browserScenarios: ['B07-beneficiaries-drafts-corrections'] };
    }
    if (/unverified|inquiry|walk-in|ticket/.test(text)) {
      return { domain: 'Corrections & Unsolicited Payment Reports', matchedBehavior: 'unverified-inquiry', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.inquiries], browserScenarios: ['B07-beneficiaries-drafts-corrections'] };
    }
    return { domain: 'Corrections & Unsolicited Payment Reports', matchedBehavior: 'verified-challan-correction', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.corrections], browserScenarios: ['B07-beneficiaries-drafts-corrections'] };
  }
  if (slice === 'F-02' || moduleName === 'Taxpayer dashboard') {
    if (/design|token|color|contrast|theme/.test(text)) {
      return { domain: 'Taxpayer Dashboard & Metrics', matchedBehavior: 'dashboard-tokens-contrast', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.buttonsA01], browserScenarios: ['A01-tokens-contrast', 'A02-A06-inner-shell-320-1280'] };
    }
    return { domain: 'Taxpayer Dashboard & Metrics', matchedBehavior: 'dashboard-metrics-isolation', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.beneficiaries], browserScenarios: ['A02-A06-inner-shell-320-1280'] };
  }
  if (['F-067', 'F-068', 'F-069', 'F-070'].includes(parentId) || parentId === 'US-011') {
    return { domain: 'Beneficiary Timeline & Scoped Certificates', matchedBehavior: 'beneficiary-timeline-allocations', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.beneficiariesTimeline, S.certificates], browserScenarios: ['B07-beneficiaries-drafts-corrections'] };
  }
  if (slice === 'F-08' || moduleName === 'Payment history, beneficiary profile and Pay Again' || parentId === 'F-125' || parentId === 'US-109') {
    if (/csv|export|sanitiz|formula/.test(text)) {
      return { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-csv-export', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyCsv], browserScenarios: ['B06-history-receipts'] };
    }
    if (/received|redacted|facilitat/.test(text)) {
      return { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'received-payments-tab', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyReceived], browserScenarios: ['B06-history-receipts', 'B09-account-isolation-notice-deferral'] };
    }
    if (/date|range|malformed/.test(text)) {
      return { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-date-filter', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.datesFilter, S.historyFilters], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B06-history-receipts'] };
    }
    if (/paginat|page|mobile/.test(text)) {
      return { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'table-pagination', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.tablesPagination, S.historyFilters], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B10-home2-guidance-mobile-backdrop'] };
    }
    return { domain: 'Payment History, Financial Ledger & Pay Again', matchedBehavior: 'history-table-filters', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.historyFilters, S.historyLedger], browserScenarios: ['A02-A06-inner-shell-320-1280', 'B06-history-receipts'] };
  }
  if (slice === 'F-23' || moduleName === 'Beneficiaries and lists') {
    if (/tin|lookup|mask|reveal/.test(text)) {
      return { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'tin-lookup-masking', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.formsSelection, S.beneficiaries], browserScenarios: ['B01-forms-access-i18n-isolation', 'B07-beneficiaries-drafts-corrections'] };
    }
    return { domain: 'Beneficiaries, Lists & TIN Lookup', matchedBehavior: 'beneficiaries-crud-lists', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.beneficiaries], browserScenarios: ['B07-beneficiaries-drafts-corrections'] };
  }
  if (slice === 'F-18' || moduleName === 'Taxpayer-to-Office records') {
    return { domain: 'Disconnected Sync, Atomic Rollback & Cross-Store Parity', matchedBehavior: 'sync-recovery-idempotency', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.paymentsSync, S.accountDemoRepo], browserScenarios: ['B08-ledger-profile-certificates', 'B09-account-isolation-notice-deferral'] };
  }
  if (moduleName.includes('Gift Tax') || /\bgift\s+tax\b|\bdonor\b|\bdonee\b/.test(text)) {
    if (/matrix|role|exemption|sample|receipt|recover|retry/.test(text)) {
      return { domain: 'Gift Tax Flow, Brackets & Sample Certificate', matchedBehavior: 'gift-tax-matrix-sample', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.giftTaxMatrix, S.giftTax], browserScenarios: ['B02-gift-tax-walkin', 'B11-a03-other-tax-otp-v1-delta'] };
    }
    return { domain: 'Gift Tax Flow, Brackets & Sample Certificate', matchedBehavior: 'gift-tax-calculation-rules', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.giftTax], browserScenarios: ['B02-gift-tax-walkin'] };
  }
  if (/law|section|sec\.|bdlaws|crosswalk/.test(text)) {
    return { domain: 'Core Payments (Tax with Return & Other Tax)', matchedBehavior: 'tax-head-law-crosswalk', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.paymentsLaw], browserScenarios: ['B04-all-tax-walkin'] };
  }
  if (/claim|walk-in|guest/.test(text)) {
    return { domain: 'Core Payments (Tax with Return & Other Tax)', matchedBehavior: 'walkin-claim-access', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.paymentsClaim, S.paymentEntry], browserScenarios: ['B01-forms-access-i18n-isolation', 'B04-all-tax-walkin', 'B08-ledger-profile-certificates'] };
  }
  if (/remark|zone|circle|facilitator|preview|notice/.test(text)) {
    return { domain: 'Core Payments (Tax with Return & Other Tax)', matchedBehavior: 'stage3-preview-validation', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.paymentsPreview, S.paymentsStages], browserScenarios: ['B04-all-tax-walkin'] };
  }
  return { domain: 'Core Payments (Tax with Return & Other Tax)', matchedBehavior: 'all-tax-catalogue-stages', evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE', testSuites: [S.paymentsCore, S.paymentsStages], browserScenarios: ['B04-all-tax-walkin'] };
}

export function parseTapOrJsonTestReport(rawText) {
  const trimmed = rawText.trim();
  const emptyResult = {
    sourceSha: null,
    sourceDigest: null,
    hasFileHeaders: false,
    hasTimezoneHeaders: false,
    hasSkippedOrTodo: false,
    hasDuplicateTestTitles: false,
    hasIncompleteTapPlan: false,
    hasBailOut: false,
    hasNestedFailures: false,
    incompletePlans: [],
    byQualifiedTest: new Map(),
  };
  if (!trimmed) return emptyResult;

  const byQualifiedTest = new Map();
  let hasFileHeaders = false;
  let hasTimezoneHeaders = false;
  let hasSkippedOrTodo = false;
  let hasDuplicateTestTitles = false;
  let hasIncompleteTapPlan = false;
  let hasBailOut = false;
  let hasNestedFailures = false;
  const incompletePlans = [];

  const ensureEntry = (key) => {
    let cur = byQualifiedTest.get(key);
    if (!cur) {
      cur = {
        runs: 0,
        failures: 0,
        skippedOrTodo: 0,
        nestedFailures: 0,
        nestedSkippedOrTodo: 0,
        duplicateRunsInTimezone: false,
        runsByTimezone: new Map(),
        timezonesPassed: new Set(),
        timezonesFailed: new Set(),
      };
      byQualifiedTest.set(key, cur);
    }
    return cur;
  };

  const recordResult = ({ file, testName, timezone, ok, skippedOrTodo, nestedFailureCount = 0, nestedSkipCount = 0 }) => {
    const cleanTitle = String(testName || '').replace(/\s+/g, ' ').trim();
    if (!cleanTitle) return;
    const cleanFile = String(file || '').trim();
    if (cleanFile) hasFileHeaders = true;
    const cleanTz = String(timezone || '').trim();
    if (cleanTz) hasTimezoneHeaders = true;
    const tzBucket = cleanTz || '__default__';
    const entry = ensureEntry(`${cleanFile}::${cleanTitle}`);
    entry.runs += 1;
    const prevTzCount = entry.runsByTimezone.get(tzBucket) || 0;
    entry.runsByTimezone.set(tzBucket, prevTzCount + 1);
    if (prevTzCount >= 1) {
      entry.duplicateRunsInTimezone = true;
      hasDuplicateTestTitles = true;
    }
    entry.nestedFailures += nestedFailureCount;
    entry.nestedSkippedOrTodo += nestedSkipCount;
    if (nestedFailureCount > 0) hasNestedFailures = true;
    if (skippedOrTodo || nestedSkipCount > 0) {
      hasSkippedOrTodo = true;
      entry.skippedOrTodo += skippedOrTodo ? 1 : 0;
      if (cleanTz && nestedFailureCount > 0) entry.timezonesFailed.add(cleanTz);
      return;
    }
    if (ok && nestedFailureCount === 0) {
      if (cleanTz) entry.timezonesPassed.add(cleanTz);
    } else {
      entry.failures += 1;
      if (cleanTz) entry.timezonesFailed.add(cleanTz);
    }
  };

  if (trimmed.startsWith('{')) {
    const parsed = parseStrictJson(trimmed, 'test-report');
    for (const item of parsed.tests || []) {
      const statusStr = String(item.status || '').toUpperCase();
      const skippedOrTodo = statusStr === 'SKIP' || statusStr === 'TODO' || item.skipped === true || item.todo === true;
      const ok = !skippedOrTodo && (statusStr === 'PASS' || item.passed === true);
      const tzs = Array.isArray(item.timezones) ? item.timezones : (item.timezone ? [item.timezone] : []);
      if (tzs.length > 0) {
        for (const tz of tzs) {
          recordResult({ file: item.file || '', testName: item.name || item.testName, timezone: tz, ok, skippedOrTodo });
        }
      } else {
        recordResult({ file: item.file || '', testName: item.name || item.testName, timezone: parsed.timezone || '', ok, skippedOrTodo });
      }
    }
    return {
      sourceSha: parsed.sourceSha || null,
      sourceDigest: parsed.sourceDigest || null,
      hasFileHeaders,
      hasTimezoneHeaders,
      hasSkippedOrTodo,
      hasDuplicateTestTitles,
      hasIncompleteTapPlan,
      hasBailOut,
      hasNestedFailures,
      incompletePlans,
      byQualifiedTest,
    };
  }

  let sourceSha = null;
  let sourceDigest = null;
  let currentTimezone = '';
  let currentFile = '';
  let plannedTopLevel = null;
  let observedTopLevel = 0;
  let pendingNestedFailures = 0;
  let pendingNestedSkips = 0;
  const subtestTitleStack = [];

  const flushCurrentPlan = () => {
    if (plannedTopLevel !== null && observedTopLevel !== plannedTopLevel) {
      hasIncompleteTapPlan = true;
      incompletePlans.push(`${currentTimezone || 'default'}::${currentFile || 'stream'}(expected=${plannedTopLevel},observed=${observedTopLevel})`);
    } else if (plannedTopLevel === null && observedTopLevel > 0) {
      hasIncompleteTapPlan = true;
      incompletePlans.push(`${currentTimezone || 'default'}::${currentFile || 'stream'}(missing-plan,observed=${observedTopLevel})`);
    }
    if (pendingNestedFailures > 0 || pendingNestedSkips > 0) {
      hasIncompleteTapPlan = true;
      if (pendingNestedFailures > 0) hasNestedFailures = true;
      if (pendingNestedSkips > 0) hasSkippedOrTodo = true;
      incompletePlans.push(`${currentTimezone || 'default'}::${currentFile || 'stream'}(unclosed-subtest)`);
    }
    plannedTopLevel = null;
    observedTopLevel = 0;
    pendingNestedFailures = 0;
    pendingNestedSkips = 0;
    subtestTitleStack.length = 0;
  };

  for (const line of rawText.split(/\r?\n/)) {
    const shaMatch = line.match(/^#\s*sourceSha:\s*([0-9a-zA-Z._-]{6,64})\s*$/);
    if (shaMatch) {
      sourceSha = shaMatch[1];
      continue;
    }
    const digestMatch = line.match(/^#\s*sourceDigest:\s*([0-9a-f]{64})\s*$/i);
    if (digestMatch) {
      sourceDigest = digestMatch[1].toLowerCase();
      continue;
    }
    const tzMatch = line.match(/^#\s*timezone:\s*([^\s]+)\s*$/);
    if (tzMatch) {
      flushCurrentPlan();
      currentTimezone = tzMatch[1];
      currentFile = '';
      continue;
    }
    const fileMatch = line.match(/^#\s*testFile:\s*(.+?)\s*$/);
    if (fileMatch) {
      flushCurrentPlan();
      currentFile = fileMatch[1];
      continue;
    }
    if (/^\s*Bail out!/i.test(line)) {
      hasBailOut = true;
      hasIncompleteTapPlan = true;
      continue;
    }
    const planMatch = line.match(/^1\.\.(\d+)\s*(?:#.*)?$/);
    if (planMatch) {
      plannedTopLevel = Number(planMatch[1]);
      continue;
    }
    const indentedSubtestHeader = line.match(/^(\s+)#\s*Subtest:\s*(.+)$/);
    if (indentedSubtestHeader) {
      subtestTitleStack.push({ indent: indentedSubtestHeader[1].length, title: indentedSubtestHeader[2].trim() });
      continue;
    }
    const indentedTapMatch = line.match(/^(\s+)(ok|not ok)\s+\d+\s+-\s+(.+)$/);
    if (indentedTapMatch) {
      const indentLen = indentedTapMatch[1].length;
      while (subtestTitleStack.length > 0 && subtestTitleStack[subtestTitleStack.length - 1].indent >= indentLen) {
        subtestTitleStack.pop();
      }
      const isOk = indentedTapMatch[2] === 'ok';
      const hasDirective = /\s+#\s*(?:SKIP|TODO)\b/i.test(indentedTapMatch[3]);
      if (hasDirective) {
        pendingNestedSkips += 1;
        hasSkippedOrTodo = true;
      } else if (!isOk) {
        pendingNestedFailures += 1;
        hasNestedFailures = true;
      }
      continue;
    }
    const tapMatch = line.match(/^(ok|not ok)\s+\d+\s+-\s+(.+)$/);
    if (!tapMatch) continue;
    observedTopLevel += 1;
    subtestTitleStack.length = 0;
    const isOk = tapMatch[1] === 'ok';
    const hasDirective = /\s+#\s*(?:SKIP|TODO)\b/i.test(tapMatch[2]);
    const rawTitle = tapMatch[2]
      .replace(/\s+#\s*(?:SKIP|TODO).*$/i, '')
      .replace(/\\#/g, '#')
      .replace(/\\\\/g, '\\')
      .trim();
    recordResult({
      file: currentFile,
      testName: rawTitle,
      timezone: currentTimezone,
      ok: isOk,
      skippedOrTodo: hasDirective,
      nestedFailureCount: pendingNestedFailures,
      nestedSkipCount: pendingNestedSkips,
    });
    pendingNestedFailures = 0;
    pendingNestedSkips = 0;
  }
  flushCurrentPlan();

  return {
    sourceSha,
    sourceDigest,
    hasFileHeaders,
    hasTimezoneHeaders,
    hasSkippedOrTodo,
    hasDuplicateTestTitles,
    hasIncompleteTapPlan,
    hasBailOut,
    hasNestedFailures,
    incompletePlans,
    byQualifiedTest,
  };
}

function validateAuxReportFreshness(report, label, opts, expectedSourceDigest, staleReasons) {
  if (!report) {
    staleReasons.push(`missing_${label}_report`);
    return false;
  }
  let fresh = true;
  if (opts.sourceSha && report.sourceSha !== opts.sourceSha) {
    fresh = false;
    staleReasons.push(`stale_${label}_report_sha`);
  }
  if (expectedSourceDigest) {
    if (!report.sourceDigest && opts.sourceSha) {
      fresh = false;
      staleReasons.push(`missing_${label}_report_digest`);
    } else if (report.sourceDigest && report.sourceDigest !== expectedSourceDigest) {
      fresh = false;
      staleReasons.push(`stale_${label}_report_digest`);
    }
  }
  if (typeof report.totalConsoleErrors === 'number' && report.totalConsoleErrors > 0) {
    fresh = false;
    staleReasons.push(`${label}_console_errors`);
  }
  return fresh;
}

function loadExecutionReports(opts, expectedSourceDigest) {
  const browserReport = opts.browserReport && fs.existsSync(opts.browserReport) ? parseStrictJson(fs.readFileSync(opts.browserReport, 'utf8'), 'browser-report') : null;
  const testReport = opts.testReport && fs.existsSync(opts.testReport) ? parseTapOrJsonTestReport(fs.readFileSync(opts.testReport, 'utf8')) : null;
  const pdfPrintReport = opts.pdfPrintReport && fs.existsSync(opts.pdfPrintReport) ? parseStrictJson(fs.readFileSync(opts.pdfPrintReport, 'utf8'), 'pdf-print-report') : null;
  const viewportReport = opts.viewportReport && fs.existsSync(opts.viewportReport) ? parseStrictJson(fs.readFileSync(opts.viewportReport, 'utf8'), 'viewport-report') : null;
  const scenarioMap = new Map((browserReport?.scenarios || []).map((s) => [s.id, s]));
  const pdfCheckMap = new Map((pdfPrintReport?.checks || []).map((c) => [c.id, c]));
  const viewportCheckMap = new Map((viewportReport?.checks || []).map((c) => [c.id, c]));

  const staleReasons = [];
  let testFresh = Boolean(testReport);
  if (!testReport) {
    staleReasons.push('missing_test_report');
  } else {
    if (opts.sourceSha && testReport.sourceSha !== opts.sourceSha) {
      testFresh = false;
      staleReasons.push('stale_test_report_sha');
    }
    if (expectedSourceDigest) {
      if (!testReport.sourceDigest && opts.sourceSha) {
        testFresh = false;
        staleReasons.push('missing_test_report_digest');
      } else if (testReport.sourceDigest && testReport.sourceDigest !== expectedSourceDigest) {
        testFresh = false;
        staleReasons.push('stale_test_report_digest');
      }
    }
    if (testReport.hasSkippedOrTodo) {
      testFresh = false;
      staleReasons.push('skipped_or_todo_unit_tests');
    }
    if (testReport.hasDuplicateTestTitles) {
      testFresh = false;
      staleReasons.push('duplicate_unit_test_titles');
    }
    if (testReport.hasIncompleteTapPlan) {
      testFresh = false;
      staleReasons.push('incomplete_tap_plan');
    }
    if (testReport.hasBailOut) {
      testFresh = false;
      staleReasons.push('tap_bail_out');
    }
    if (testReport.hasNestedFailures) {
      testFresh = false;
      staleReasons.push('nested_subtest_failures');
    }
  }

  let browserFresh = Boolean(browserReport);
  if (!browserReport) {
    staleReasons.push('missing_browser_report');
  } else {
    if (opts.sourceSha && browserReport.sourceSha !== opts.sourceSha) {
      browserFresh = false;
      staleReasons.push('stale_browser_report_sha');
    }
    if (expectedSourceDigest) {
      if (!browserReport.sourceDigest && opts.sourceSha) {
        browserFresh = false;
        staleReasons.push('missing_browser_report_digest');
      } else if (browserReport.sourceDigest && browserReport.sourceDigest !== expectedSourceDigest) {
        browserFresh = false;
        staleReasons.push('stale_browser_report_digest');
      }
    }
  }

  const pdfPrintFresh = validateAuxReportFreshness(pdfPrintReport, 'pdf_print', opts, expectedSourceDigest, staleReasons);
  const viewportFresh = validateAuxReportFreshness(viewportReport, 'viewport', opts, expectedSourceDigest, staleReasons);

  return {
    browserReport,
    testReport,
    pdfPrintReport,
    viewportReport,
    scenarioMap,
    pdfCheckMap,
    viewportCheckMap,
    testFresh,
    browserFresh,
    pdfPrintFresh,
    viewportFresh,
    staleReasons,
  };
}

export function evaluateUnitTestResults(testSuites, reports) {
  const results = [];
  for (const ref of testSuites) {
    for (const testName of ref.testNames) {
      const obs = reports.testReport
        ? (reports.testReport.byQualifiedTest.get(`${ref.file}::${testName}`)
          ?? (!reports.testReport.hasFileHeaders ? reports.testReport.byQualifiedTest.get(`::${testName}`) : undefined))
        : undefined;
      const timezonesPassed = obs ? EXPECTED_TIMEZONES.filter((tz) => obs.timezonesPassed.has(tz)) : [];
      const missingTimezones = obs ? EXPECTED_TIMEZONES.filter((tz) => !obs.timezonesPassed.has(tz)) : [...EXPECTED_TIMEZONES];
      let status = 'UNVERIFIED';
      if (
        obs &&
        (obs.failures > 0 ||
          obs.nestedFailures > 0 ||
          obs.timezonesFailed.size > 0 ||
          obs.skippedOrTodo > 0 ||
          obs.nestedSkippedOrTodo > 0 ||
          obs.duplicateRunsInTimezone)
      ) {
        status = 'FAIL';
      } else if (reports.testFresh && obs && missingTimezones.length === 0) {
        status = 'PASS';
      }
      results.push({
        file: ref.file,
        testName,
        status,
        ...(obs ? {
          runs: obs.runs,
          failures: obs.failures,
          nestedFailures: obs.nestedFailures,
          skippedOrTodo: obs.skippedOrTodo,
          nestedSkippedOrTodo: obs.nestedSkippedOrTodo,
          duplicateRunsInTimezone: obs.duplicateRunsInTimezone,
          timezonesPassed,
          missingTimezones,
        } : {}),
      });
    }
  }
  return results;
}

export function evaluateBrowserScenarioResults(scenarioIds, reports) {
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

export function combineExecutionStatus(unitTestResults, browserResults, reports) {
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

/**
 * @param {string} acceptanceId
 * @param {Record<string, unknown>} rawDecision
 * @param {string} expectedResult
 * @param {string | { currentSha?: string | null, currentSourceDigest?: string | null, rootDir?: string, verifyArtifactsOnDisk?: boolean } | null} [currentShaOrContext]
 */
export function validateReviewerDecision(acceptanceId, rawDecision, expectedResult, currentShaOrContext = null) {
  if (!rawDecision || typeof rawDecision !== 'object' || Array.isArray(rawDecision)) {
    throw new Error(`Missing or invalid structured reviewer decision object in independent-review.json for ${acceptanceId}`);
  }
  const ctx =
    typeof currentShaOrContext === 'string' || currentShaOrContext === null
      ? { currentSha: currentShaOrContext, currentSourceDigest: null, rootDir: ROOT, verifyArtifactsOnDisk: false }
      : {
          currentSha: currentShaOrContext.currentSha ?? null,
          currentSourceDigest: currentShaOrContext.currentSourceDigest ?? null,
          rootDir: currentShaOrContext.rootDir ?? ROOT,
          verifyArtifactsOnDisk: Boolean(currentShaOrContext.verifyArtifactsOnDisk),
        };
  const { status, reviewerIdentity, provenance, expected, observed, testedSha, testedSourceDigest, artifact, artifactSha256, reviewedAt } = rawDecision;
  if (!['UNVERIFIED', 'PASS', 'FAIL'].includes(status)) {
    throw new Error(`Invalid reviewer decision status '${String(status)}' in independent-review.json for ${acceptanceId}`);
  }
  if (expected !== expectedResult) {
    throw new Error(`Expected criteria mismatch in independent-review.json for ${acceptanceId}`);
  }
  if (status !== 'UNVERIFIED') {
    const reviewerTrimmed = typeof reviewerIdentity === 'string' ? reviewerIdentity.trim() : '';
    const reviewerNorm = reviewerTrimmed.toLowerCase();
    if (!reviewerNorm || NON_INDEPENDENT_REVIEWERS.has(reviewerNorm) || DISALLOWED_REVIEWER_PATTERN.test(reviewerTrimmed)) {
      throw new Error(`Non-UNVERIFIED decision for ${acceptanceId} requires independent human/external reviewerIdentity.`);
    }
    const provenanceTrimmed = typeof provenance === 'string' ? provenance.trim() : '';
    if (!provenanceTrimmed || provenanceTrimmed.length < 12 || WEAK_PROVENANCE_PATTERN.test(provenanceTrimmed)) {
      throw new Error(`Non-UNVERIFIED decision for ${acceptanceId} requires substantive provenance (>= 12 chars).`);
    }
    const observedTrimmed = typeof observed === 'string' ? observed.trim() : '';
    if (!observedTrimmed || observedTrimmed.length < 12 || WEAK_OBSERVED_PATTERN.test(observedTrimmed)) {
      throw new Error(`Non-UNVERIFIED decision for ${acceptanceId} requires substantive observed result (>= 12 chars).`);
    }
    if (observedTrimmed.toLowerCase() === String(expectedResult || '').trim().toLowerCase()) {
      throw new Error(`Synthetic/copied observed result matches expectedResult verbatim for ${acceptanceId}.`);
    }
    if (!testedSha || typeof testedSha !== 'string' || !/^[0-9a-f]{7,40}$/i.test(testedSha.trim())) {
      throw new Error(`Non-UNVERIFIED decision for ${acceptanceId} requires testedSha.`);
    }
    if (testedSourceDigest !== undefined && testedSourceDigest !== null) {
      if (typeof testedSourceDigest !== 'string' || !/^[0-9a-f]{64}$/i.test(testedSourceDigest.trim())) {
        throw new Error(`Invalid testedSourceDigest for ${acceptanceId}; expected 64-char SHA-256 hex.`);
      }
      if (ctx.currentSourceDigest && testedSourceDigest.trim().toLowerCase() !== ctx.currentSourceDigest.toLowerCase()) {
        throw new Error(`Stale reviewer testedSourceDigest '${testedSourceDigest}' does not match current candidate '${ctx.currentSourceDigest}' for ${acceptanceId}.`);
      }
    } else if (
      ctx.currentSha &&
      !ctx.currentSha.toLowerCase().startsWith(testedSha.trim().toLowerCase()) &&
      !testedSha.trim().toLowerCase().startsWith(ctx.currentSha.toLowerCase())
    ) {
      throw new Error(`Stale reviewer testedSha '${testedSha}' does not match current candidate '${ctx.currentSha}' for ${acceptanceId}.`);
    }
    const artifactTrimmed = typeof artifact === 'string' ? artifact.trim() : '';
    if (!artifactTrimmed) {
      throw new Error(`Non-UNVERIFIED decision for ${acceptanceId} requires artifact reference.`);
    }
    if (
      /^[a-z]+:\/\//i.test(artifactTrimmed) ||
      /^(?:\/|[A-Za-z]:[\\/])/.test(artifactTrimmed) ||
      /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(artifactTrimmed) ||
      SYNTHETIC_ARTIFACT_PATTERN.test(artifactTrimmed)
    ) {
      throw new Error(`Invalid or synthetic artifact path '${artifactTrimmed}' for ${acceptanceId}.`);
    }
    if (artifactSha256 !== undefined && artifactSha256 !== null) {
      if (typeof artifactSha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(artifactSha256.trim())) {
        throw new Error(`Invalid artifactSha256 for ${acceptanceId}; expected 64-char SHA-256 hex.`);
      }
    }
    if (ctx.verifyArtifactsOnDisk) {
      const resolvedRoot = path.resolve(ctx.rootDir);
      const resolvedArtifact = path.resolve(resolvedRoot, artifactTrimmed);
      if (!resolvedArtifact.startsWith(`${resolvedRoot}${path.sep}`) || !fs.existsSync(resolvedArtifact) || !fs.statSync(resolvedArtifact).isFile()) {
        throw new Error(`Artifact file '${artifactTrimmed}' does not exist on disk for ${acceptanceId}.`);
      }
      if (typeof artifactSha256 === 'string') {
        const actualSha256 = crypto.createHash('sha256').update(fs.readFileSync(resolvedArtifact)).digest('hex');
        if (actualSha256 !== artifactSha256.trim().toLowerCase()) {
          throw new Error(`Artifact SHA-256 mismatch for ${acceptanceId}: expected ${artifactSha256}, actual ${actualSha256}.`);
        }
      }
    }
    if (!reviewedAt || typeof reviewedAt !== 'string' || !Number.isFinite(Date.parse(reviewedAt))) {
      throw new Error(`Non-UNVERIFIED decision for ${acceptanceId} requires valid reviewedAt ISO timestamp.`);
    }
  }
  return {
    status,
    reviewerIdentity: reviewerIdentity ?? null,
    provenance: provenance ?? null,
    expected,
    observed: observed ?? null,
    testedSha: testedSha ?? null,
    ...(testedSourceDigest !== undefined ? { testedSourceDigest: testedSourceDigest ?? null } : {}),
    artifact: artifact ?? null,
    ...(artifactSha256 !== undefined ? { artifactSha256: artifactSha256 ?? null } : {}),
    reviewedAt: reviewedAt ?? null,
  };
}

export function computeIndependentAcceptanceSummary(records) {
  const total = records.length;
  const verifiedPass = records.filter((r) => (r.independentAcceptance ?? r.status) === 'PASS').length;
  const verifiedFail = records.filter((r) => (r.independentAcceptance ?? r.status) === 'FAIL').length;
  const unverified = records.filter((r) => (r.independentAcceptance ?? r.status) === 'UNVERIFIED').length;
  if (verifiedPass + verifiedFail + unverified !== total) {
    throw new Error(`Independent acceptance count invariant violated: ${verifiedPass} + ${verifiedFail} + ${unverified} !== ${total}`);
  }
  let statusLabel;
  if (unverified === 0 && verifiedFail === 0 && total > 0) {
    statusLabel = `${verifiedPass}/${total} VERIFIED`;
  } else if (verifiedFail > 0) {
    statusLabel = `${verifiedPass}/${total} (${verifiedFail} FAIL, ${unverified} UNVERIFIED)`;
  } else {
    statusLabel = `${verifiedPass}/${total} UNVERIFIED`;
  }
  return {
    independentAcceptanceVerifiedCount: verifiedPass,
    independentAcceptanceFailedCount: verifiedFail,
    independentAcceptanceUnverifiedCount: unverified,
    independentAcceptanceStatusLabel: statusLabel,
  };
}

export function evaluateReleaseEvidenceGate(manifest, { expectedSourceSha, expectedSourceDigest }) {
  const failures = [];
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { passed: false, failures: ['Manifest payload is missing or malformed.'] };
  }
  if (manifest.schemaVersion !== '2.2.0') {
    failures.push(`Unexpected manifest schemaVersion '${String(manifest.schemaVersion)}'; expected '2.2.0'.`);
  }
  if (!expectedSourceSha || typeof expectedSourceSha !== 'string' || !/^[0-9a-f]{7,40}$/i.test(expectedSourceSha.trim())) {
    failures.push(`Release gate requires a valid exact-head expectedSourceSha; received '${String(expectedSourceSha)}'.`);
  }
  if (!expectedSourceDigest || typeof expectedSourceDigest !== 'string' || !/^[0-9a-f]{64}$/i.test(expectedSourceDigest.trim())) {
    failures.push(`Release gate requires a valid 64-char expectedSourceDigest; received '${String(expectedSourceDigest)}'.`);
  }

  const summary = manifest.summary;
  const meta = summary?.executedRunMetadata;
  if (!summary || typeof summary !== 'object') {
    failures.push('Manifest summary is missing.');
    return { passed: false, failures };
  }
  if (!meta || typeof meta !== 'object') {
    failures.push('Missing executedRunMetadata (no executed CI reports bound to manifest).');
  } else {
    if (meta.sourceSha !== expectedSourceSha) {
      failures.push(`executedRunMetadata.sourceSha '${String(meta.sourceSha)}' does not match exact head '${String(expectedSourceSha)}'.`);
    }
    if (meta.testReportSourceSha !== expectedSourceSha) {
      failures.push(`testReportSourceSha '${String(meta.testReportSourceSha)}' does not match exact head '${String(expectedSourceSha)}'.`);
    }
    if (meta.browserReportSourceSha !== expectedSourceSha) {
      failures.push(`browserReportSourceSha '${String(meta.browserReportSourceSha)}' does not match exact head '${String(expectedSourceSha)}'.`);
    }
    if (meta.pdfPrintReportSourceSha !== expectedSourceSha) {
      failures.push(`pdfPrintReportSourceSha '${String(meta.pdfPrintReportSourceSha)}' does not match exact head '${String(expectedSourceSha)}'.`);
    }
    if (meta.viewportReportSourceSha !== expectedSourceSha) {
      failures.push(`viewportReportSourceSha '${String(meta.viewportReportSourceSha)}' does not match exact head '${String(expectedSourceSha)}'.`);
    }
    if (meta.sourceDigest !== expectedSourceDigest) {
      failures.push(`executedRunMetadata.sourceDigest '${String(meta.sourceDigest)}' does not match deterministic digest '${String(expectedSourceDigest)}'.`);
    }
    if (meta.testReportSourceDigest !== expectedSourceDigest) {
      failures.push(`testReportSourceDigest '${String(meta.testReportSourceDigest)}' does not match deterministic digest '${String(expectedSourceDigest)}'.`);
    }
    if (meta.browserReportSourceDigest !== expectedSourceDigest) {
      failures.push(`browserReportSourceDigest '${String(meta.browserReportSourceDigest)}' does not match deterministic digest '${String(expectedSourceDigest)}'.`);
    }
    if (meta.pdfPrintReportSourceDigest !== expectedSourceDigest) {
      failures.push(`pdfPrintReportSourceDigest '${String(meta.pdfPrintReportSourceDigest)}' does not match deterministic digest '${String(expectedSourceDigest)}'.`);
    }
    if (meta.viewportReportSourceDigest !== expectedSourceDigest) {
      failures.push(`viewportReportSourceDigest '${String(meta.viewportReportSourceDigest)}' does not match deterministic digest '${String(expectedSourceDigest)}'.`);
    }
    if (meta.testReportFileScoped !== true) {
      failures.push('Unit test report is not file-scoped (# testFile headers required).');
    }
    if (meta.testReportTimezoneScoped !== true) {
      failures.push('Unit test report is not timezone-scoped (# timezone headers required).');
    }
    if (!Array.isArray(meta.staleReasons) || meta.staleReasons.length > 0) {
      failures.push(`Stale or incomplete report reasons present: ${(meta.staleReasons || ['missing_staleReasons']).join(', ')}.`);
    }
  }

  if (summary.sourceDigest !== expectedSourceDigest) {
    failures.push(`summary.sourceDigest '${String(summary.sourceDigest)}' does not match deterministic digest '${String(expectedSourceDigest)}'.`);
  }
  const reqTzs = Array.isArray(manifest.requiredTimezones) ? manifest.requiredTimezones : [];
  if (reqTzs.length !== EXPECTED_TIMEZONES.length || EXPECTED_TIMEZONES.some((tz, idx) => reqTzs[idx] !== tz)) {
    failures.push(`requiredTimezones mismatch: expected [${EXPECTED_TIMEZONES.join(', ')}].`);
  }

  const cp = summary.browserCheckpointCounts;
  if (
    !cp ||
    cp.total !== BROWSER_SCENARIO_IDS.length ||
    cp.pass !== BROWSER_SCENARIO_IDS.length ||
    cp.fail !== 0 ||
    cp.unverified !== 0
  ) {
    failures.push(
      `Browser checkpoints did not reach ${BROWSER_SCENARIO_IDS.length}/${BROWSER_SCENARIO_IDS.length} PASS (got total=${cp?.total}, pass=${cp?.pass}, fail=${cp?.fail}, unverified=${cp?.unverified}).`
    );
  }

  const pdfCp = summary.pdfPrintCheckpointCounts;
  if (
    !pdfCp ||
    pdfCp.total !== PDF_PRINT_CHECK_IDS.length ||
    pdfCp.pass !== PDF_PRINT_CHECK_IDS.length ||
    pdfCp.fail !== 0 ||
    pdfCp.unverified !== 0
  ) {
    failures.push(
      `PDF/Print verification checkpoints did not reach ${PDF_PRINT_CHECK_IDS.length}/${PDF_PRINT_CHECK_IDS.length} PASS (got total=${pdfCp?.total}, pass=${pdfCp?.pass}, fail=${pdfCp?.fail}, unverified=${pdfCp?.unverified}).`
    );
  }

  const vpCp = summary.viewportMatrixCheckpointCounts;
  if (
    !vpCp ||
    vpCp.totalChecks !== VIEWPORT_MATRIX_CHECK_IDS.length ||
    vpCp.passChecks !== VIEWPORT_MATRIX_CHECK_IDS.length ||
    vpCp.failChecks !== 0 ||
    vpCp.unverifiedChecks !== 0 ||
    vpCp.viewportsVerified !== REQUIRED_14_VIEWPORTS.length
  ) {
    failures.push(
      `Viewport matrix checkpoints did not reach ${VIEWPORT_MATRIX_CHECK_IDS.length}/${VIEWPORT_MATRIX_CHECK_IDS.length} PASS across ${REQUIRED_14_VIEWPORTS.length} viewports (got pass=${vpCp?.passChecks}/${vpCp?.totalChecks}, viewports=${vpCp?.viewportsVerified}).`
    );
  }

  const findings = Array.isArray(manifest.auditFindings) ? manifest.auditFindings : [];
  if (findings.length !== AUDIT_FINDINGS.length) {
    failures.push(`Expected ${AUDIT_FINDINGS.length} auditFindings; found ${findings.length}.`);
  }
  const a12Finding = findings.find((f) => f.auditId === 'A12');
  const a12Scenarios = new Map((a12Finding?.executedEvidence?.scenarioResults || []).map((s) => [s.id, s]));
  for (const id of BROWSER_SCENARIO_IDS) {
    const s = a12Scenarios.get(id);
    if (!s || s.status !== 'PASS') {
      failures.push(`Required browser checkpoint '${id}' is not PASS (status=${String(s?.status || 'MISSING')}).`);
    } else if (typeof s.consoleErrors === 'number' && s.consoleErrors > 0) {
      failures.push(`Required browser checkpoint '${id}' recorded ${s.consoleErrors} console/page error(s).`);
    }
  }
  for (const f of findings) {
    if (f?.executedEvidence?.status !== 'PASS') {
      failures.push(`Audit finding ${String(f?.auditId)} executedEvidence.status is '${String(f?.executedEvidence?.status)}' (expected 'PASS').`);
    }
  }

  const records = Array.isArray(manifest.uiAcceptanceRecords) ? manifest.uiAcceptanceRecords : [];
  if (summary.totalAcceptanceRows !== 1396) {
    failures.push(`Expected 1396 total acceptance rows; got ${String(summary.totalAcceptanceRows)}.`);
  }
  if (summary.receiptReconciledUiRows !== 60) {
    failures.push(`Expected 60 receipt-reconciled UI rows; got ${String(summary.receiptReconciledUiRows)}.`);
  }
  if (summary.uiApplicableRows !== 813 || records.length !== 813) {
    failures.push(`Expected 813 UI acceptance records; got summary=${String(summary.uiApplicableRows)}, array=${records.length}.`);
  }
  const ec = summary.executedEvidenceCounts;
  if (!ec || ec.pass !== records.length || ec.fail !== 0 || ec.unverified !== 0) {
    failures.push(`Mapped UI executedEvidenceCounts did not reach ${records.length}/${records.length} PASS (pass=${ec?.pass}, fail=${ec?.fail}, unverified=${ec?.unverified}).`);
  }

  let nonPassingUnitRefs = 0;
  let missingTzUnitRefs = 0;
  let nonPassingUiRows = 0;
  let mismatchedUiMeta = 0;
  let missingBatch09MetadataRows = 0;
  let unverifiedRegressionPromotedRows = 0;
  for (const rec of records) {
    const ev = rec?.executedEvidence;
    if (!ev || ev.status !== 'PASS') nonPassingUiRows += 1;
    if (rec?.evidenceResolutionMode !== 'DIRECT_REQUIREMENT_ASSERTION' && rec?.directRequirementAssertionStatus !== 'UNVERIFIED') {
      unverifiedRegressionPromotedRows += 1;
    }
    if (ev?.sourceSha !== expectedSourceSha || ev?.sourceDigest !== expectedSourceDigest) mismatchedUiMeta += 1;
    const hasAllBatch09Fields =
      typeof rec?.expectedBehavior === 'string' && rec.expectedBehavior.trim().length > 0 &&
      typeof rec?.routeOrState === 'string' && rec.routeOrState.trim().length > 0 &&
      typeof rec?.role === 'string' && rec.role.trim().length > 0 &&
      typeof rec?.fixture === 'string' && rec.fixture.trim().length > 0 &&
      typeof rec?.locale === 'string' && rec.locale.trim().length > 0 &&
      typeof rec?.viewport === 'string' && rec.viewport.trim().length > 0 &&
      typeof rec?.sourceReference === 'string' && rec.sourceReference.trim().length > 0 &&
      typeof rec?.specificAssertion === 'string' && rec.specificAssertion.trim().length > 0 &&
      typeof rec?.observedResult === 'string' && rec.observedResult.trim().length >= 12 &&
      !WEAK_OBSERVED_PATTERN.test(rec.observedResult.trim()) &&
      typeof rec?.evidenceArtifact === 'string' && rec.evidenceArtifact.trim().length > 0 &&
      rec?.testedSha === expectedSourceSha;
    if (!hasAllBatch09Fields) missingBatch09MetadataRows += 1;
    const unitRes = Array.isArray(ev?.unitTestResults) ? ev.unitTestResults : [];
    if (unitRes.length === 0) nonPassingUnitRefs += 1;
    for (const u of unitRes) {
      const tzPassed = Array.isArray(u.timezonesPassed) ? u.timezonesPassed : [];
      const hasAllTzs = EXPECTED_TIMEZONES.every((tz) => tzPassed.includes(tz)) && Array.isArray(u.missingTimezones) && u.missingTimezones.length === 0;
      if (u.status !== 'PASS' || u.failures > 0 || u.nestedFailures > 0 || u.skippedOrTodo > 0 || u.nestedSkippedOrTodo > 0 || u.duplicateRunsInTimezone) nonPassingUnitRefs += 1;
      if (!hasAllTzs) missingTzUnitRefs += 1;
    }
  }
  if (nonPassingUiRows > 0) failures.push(`${nonPassingUiRows} UI acceptance record(s) have non-PASS executedEvidence.`);
  if (unverifiedRegressionPromotedRows > 0) failures.push(`${unverifiedRegressionPromotedRows} MAPPED_REGRESSION_SUITE record(s) illegally claimed verified directRequirementAssertionStatus.`);
  if (mismatchedUiMeta > 0) failures.push(`${mismatchedUiMeta} UI acceptance record(s) have mismatched sourceSha or sourceDigest.`);
  if (missingBatch09MetadataRows > 0) failures.push(`${missingBatch09MetadataRows} UI acceptance record(s) lack complete Batch 09 structured metadata or testedSha.`);
  if (nonPassingUnitRefs > 0) failures.push(`${nonPassingUnitRefs} mapped unit test reference(s) failed, duplicated, skipped, or were unverified.`);
  if (missingTzUnitRefs > 0) failures.push(`${missingTzUnitRefs} mapped unit test reference(s) missed one or more of the 4 required timezones.`);

  const dc = summary.directRequirementAssertionCounts;
  if (
    !dc ||
    dc.directMappedRows !== EXPLICIT_DIRECT_REQUIREMENT_REGISTRY.size ||
    dc.directMappedRows + dc.legacyMappedRegressionRows !== records.length ||
    dc.directPass !== dc.directMappedRows ||
    dc.directFail !== 0 ||
    dc.directUnverified !== 0
  ) {
    failures.push(`Direct requirement registry invariant failed (direct=${dc?.directPass}/${dc?.directMappedRows}, expected=${EXPLICIT_DIRECT_REQUIREMENT_REGISTRY.size}, regression=${dc?.legacyMappedRegressionRows}).`);
  }

  const indTotal =
    Number(summary.independentAcceptanceVerifiedCount || 0) +
    Number(summary.independentAcceptanceFailedCount || 0) +
    Number(summary.independentAcceptanceUnverifiedCount || 0);
  if (indTotal !== summary.uiApplicableRows) {
    failures.push(`Independent acceptance summary count invariant broken (${indTotal} !== ${summary.uiApplicableRows}).`);
  }

  if (summary.allRequiredCheckpointsPassed !== true) {
    failures.push(`summary.allRequiredCheckpointsPassed is '${String(summary.allRequiredCheckpointsPassed)}' (must be true).`);
  }

  return {
    passed: failures.length === 0,
    failures,
    checks: {
      sourceSha: expectedSourceSha,
      sourceDigest: expectedSourceDigest,
      browserCheckpointsPassed: cp?.pass ?? 0,
      browserCheckpointsTotal: cp?.total ?? 0,
      pdfPrintChecksPassed: pdfCp?.pass ?? 0,
      pdfPrintChecksTotal: pdfCp?.total ?? 0,
      viewportMatrixChecksPassed: vpCp?.passChecks ?? 0,
      viewportMatrixChecksTotal: vpCp?.totalChecks ?? 0,
      viewportsVerified: vpCp?.viewportsVerified ?? 0,
      mappedUiRecordsPassed: ec?.pass ?? 0,
      mappedUiRecordsTotal: records.length,
      allRequiredCheckpointsPassed: summary.allRequiredCheckpointsPassed === true,
      independentAcceptanceStatusLabel: summary.independentAcceptanceStatusLabel ?? null,
    },
  };
}

function resolveBatch09RouteAndRole({ domain, matchedBehavior, condition, expectedResult, directMeta }) {
  const combined = `${condition} ${expectedResult}`.toLowerCase();
  let routeOrState = '/dashboard';
  if (directMeta?.route) {
    routeOrState = directMeta.route;
  } else if (domain.startsWith('Gift Tax') || matchedBehavior.startsWith('gift-tax')) {
    routeOrState = '/gift-tax (Stages 1-3 & Result ReceiptModal)';
  } else if (domain === 'Travel Tax' || matchedBehavior.startsWith('travel-')) {
    routeOrState = '/travel-tax (Stages 1-3 & Multi-Passenger ReceiptModal)';
  } else if (matchedBehavior === 'certificate-a4-export' || matchedBehavior === 'universal-payment-certificate') {
    routeOrState = '/certificates & /history -> ReceiptModal (A4 PDF & isolated Print)';
  } else if (matchedBehavior === 'event-financial-ledger') {
    routeOrState = '/ledger (Event-Based & 6-column Financial Ledger)';
  } else if (matchedBehavior === 'received-payments-tab') {
    routeOrState = '/history?tab=received & FirstLoginNoticeDialog';
  } else if (domain.startsWith('Payment History')) {
    routeOrState = '/history (UnifiedPaymentTable, filters & CSV export)';
  } else if (domain.startsWith('Taxpayer Profile')) {
    routeOrState = '/profile (24-field Citizen Profile & masking)';
  } else if (domain.startsWith('Beneficiaries') || domain.startsWith('Beneficiary')) {
    routeOrState = '/beneficiaries (List manager, TIN lookup & Timeline)';
  } else if (domain.startsWith('In-App Notifications')) {
    routeOrState = '/notifications & FirstLoginNoticeDialog';
  } else if (domain.startsWith('Corrections')) {
    routeOrState = '/corrections & ReceiptModal (#correction-request-modal / UnsolicitedReportDialog)';
  } else if (domain.startsWith('Public Guidance')) {
    routeOrState = '/guides, /faq, /legal & HelpChatDialog (#public-help-panel)';
  } else if (domain.startsWith('Home2')) {
    routeOrState = '/ (Homepage 2 Carousel, PaymentRecordSearch & Other Tax entry)';
  } else if (domain.startsWith('Account Session')) {
    routeOrState = '/login & PaymentAccessStep (OTP + owner isolation)';
  } else if (domain.startsWith('Saved Drafts')) {
    routeOrState = '/drafts & DirtyCloseBanner / SharedPayTaxProgressiveModal';
  } else if (domain.startsWith('Responsive Shell')) {
    routeOrState = '/, /dashboard, /history (320..1920px responsive shell & dialogs)';
  } else if (domain.startsWith('Disconnected Sync')) {
    routeOrState = '/history & /ledger (Disconnected Demo Sync, Idempotency & Cross-Store Recovery)';
  } else if (domain.startsWith('Core Payments')) {
    if (matchedBehavior.startsWith('walkin-return-claim')) {
      routeOrState = '/all-taxes (Tax with Return · Walk-in) -> /history (ReceiptModal & PaymentCertificateDialog)';
    } else if (matchedBehavior.startsWith('exclusive-tax-with-return')) {
      routeOrState = '/all-taxes (Tax with Return · Exclusive Single Taxpayer & Single AY)';
    } else if (matchedBehavior.startsWith('other-tax')) {
      routeOrState = '/all-taxes (Other Tax · Multi-Beneficiary / Multi-Head / Multi-AY Composer) -> /history & ReceiptModal';
    } else if (matchedBehavior.startsWith('walkin-optional-payer-tin')) {
      routeOrState = '/all-taxes (Stage 3 Walk-in Optional Payer TIN) -> /history';
    } else if (matchedBehavior === 'stage3-preview-validation') {
      routeOrState = '/all-taxes (Stage 3 Preview, Remarks & Channel) -> /history & ReceiptModal';
    } else if (matchedBehavior === 'tax-head-law-crosswalk') {
      routeOrState = '/all-taxes (Stage 2 Tax Head Catalogue & Act 2023 Law Drawer)';
    } else if (matchedBehavior === 'walkin-claim-access') {
      routeOrState = '/all-taxes & PaymentAccessStep -> /history (Verified Claim)';
    } else {
      routeOrState = '/all-taxes (Stages 1-3, Channel & Result ReceiptModal)';
    }
  }

  let role = directMeta?.role || 'citizen user (guest | signed-in)';
  if (!directMeta?.role) {
    if (
      matchedBehavior === 'received-payments-tab' ||
      matchedBehavior === 'unsolicited-payment-report' ||
      (!domain.startsWith('Core Payments') && /\brecipient\b|\breceived\b|\bunsolicited\b/.test(combined))
    ) {
      role = 'recipient taxpayer';
    } else if (matchedBehavior.startsWith('walkin-return-claim') || matchedBehavior.startsWith('walkin-optional-payer-tin')) {
      role = 'guest -> verified matching taxpayer';
    } else if (/walk-in|guest|unauthenticated|signed-out/.test(combined) || matchedBehavior.includes('walkin')) {
      role = 'guest | walk-in payer';
    } else if (/profile|dashboard|draft|beneficiar|correction|history|notification|ledger|other-tax/.test(routeOrState.toLowerCase())) {
      role = 'authenticated taxpayer';
    }
  }

  const fixture =
    directMeta?.fixture ||
    (role === 'recipient taxpayer'
      ? 'User1 recipient (882349102384) · SOHO-2026-66201 from masked 445*********'
      : role.startsWith('guest')
        ? 'Guest Walk-In (unauthenticated) + User1 (882349102384) / User2 (112233445566)'
        : 'User1 (882349102384) / User2 (112233445566) · Disconnected demo directory (30 synthetic accounts)');

  const locale = directMeta?.locale || (/\bbengali\b|\bbn\b|বাংলা/.test(combined) ? 'BN & EN' : 'EN & BN');
  const isPdfOrPrint = /pdf|print|a4|certificate|receipt/.test(combined) || matchedBehavior === 'certificate-a4-export' || matchedBehavior === 'universal-payment-certificate';
  const viewport = isPdfOrPrint
    ? '320..1920px (14 viewports) & A4 Portrait (595.28x841.89pt)'
    : '320..1920px (14 viewports: 320,360,390,414,480,650,651,767,768,1023,1024,1280,1440,1920)';

  return { routeOrState, role, fixture, locale, viewport, isPdfOrPrint };
}

function buildBatch09RequirementMetadata({
  acceptanceId,
  parentId,
  type,
  condition,
  expectedResult,
  ev,
  unitTestResults,
  browserResults,
  execStatus,
  reports,
  opts,
}) {
  const { routeOrState, role, fixture, locale, viewport, isPdfOrPrint } = resolveBatch09RouteAndRole({
    domain: ev.domain,
    matchedBehavior: ev.matchedBehavior,
    condition,
    expectedResult,
    directMeta: ev.directMeta,
  });
  const suiteFiles = ev.testSuites.map((s) => s.file);
  const artifactList = [...suiteFiles, 'scripts/ci-interactive-browser.cjs', 'scripts/ci-viewport-matrix.cjs'];
  if (isPdfOrPrint || ev.matchedBehavior === 'received-payments-tab') {
    artifactList.push('scripts/ci-pdf-print-verification.cjs');
  }
  const hasAnyReport = Boolean(reports.testReport || reports.browserReport || reports.pdfPrintReport || reports.viewportReport);
  const observedResult = hasAnyReport
    ? `Execution ${execStatus}: ${unitTestResults.length} mapped 4-TZ unit suite assertion(s) [${suiteFiles.join(', ')}], ${browserResults.length} interactive Chromium checkpoint(s) [${browserResults.map((b) => `${b.id}=${b.status}`).join(', ')}], pdfPrint=${reports.pdfPrintFresh ? `${PDF_PRINT_CHECK_IDS.length}/${PDF_PRINT_CHECK_IDS.length} PASS` : 'UNVERIFIED'}, viewportMatrix=${reports.viewportFresh ? `${VIEWPORT_MATRIX_CHECK_IDS.length}/${VIEWPORT_MATRIX_CHECK_IDS.length} (14 viewports) PASS` : 'UNVERIFIED'}.`
    : `Static baseline (${ev.evidenceResolutionMode}): mapped to ${suiteFiles.join(', ')} & checkpoints [${ev.browserScenarios.join(', ')}]; bound observed counts attach only when executed against exact CI reports.`;

  return {
    expectedBehavior: `${expectedResult} [domain: ${ev.domain}; behavior: ${ev.matchedBehavior}]`,
    routeOrState,
    role,
    fixture,
    locale,
    viewport,
    sourceReference: `V2 Nbr-taxpay-v2 (${suiteFiles[0]}) vs V1 nbr-taxpay@6ae9ac14 · ${parentId} / acceptance.csv#${acceptanceId}`,
    specificAssertion: `${ev.evidenceResolutionMode}: [${type}] ${condition}`,
    observedResult,
    evidenceArtifact: artifactList.join(', '),
    testedSha: opts.sourceSha || null,
  };
}

function evaluateAuxCheckIds(checkIds, checkMap, fresh) {
  const results = checkIds.map((id) => {
    const c = checkMap.get(id);
    if (!c) return { id, status: 'UNVERIFIED' };
    const status = c.status === 'FAIL' ? 'FAIL' : (fresh && c.status === 'PASS' ? 'PASS' : 'UNVERIFIED');
    return {
      id,
      status,
      ...(typeof c.durationMs === 'number' ? { durationMs: c.durationMs } : {}),
      ...(c.detail ? { detail: c.detail } : {}),
    };
  });
  return {
    total: checkIds.length,
    pass: results.filter((r) => r.status === 'PASS').length,
    fail: results.filter((r) => r.status === 'FAIL').length,
    unverified: results.filter((r) => r.status === 'UNVERIFIED').length,
    results,
  };
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.printDigestFiles) {
    console.log(JSON.stringify(computeSourceDigestDetails(ROOT), null, 2));
    return;
  }
  if (opts.verifyReleaseGate) {
    if (!fs.existsSync(opts.verifyReleaseGate)) {
      throw new Error(`Release gate manifest does not exist: ${opts.verifyReleaseGate}`);
    }
    const raw = fs.readFileSync(opts.verifyReleaseGate, 'utf8');
    const parsedManifest = parseStrictJson(raw, path.basename(opts.verifyReleaseGate));
    const expectedSourceDigest = opts.sourceDigest || computeSourceDigest(ROOT);
    const gate = evaluateReleaseEvidenceGate(parsedManifest, {
      expectedSourceSha: opts.sourceSha,
      expectedSourceDigest,
    });
    if (!gate.passed) {
      console.error('RELEASE_EVIDENCE_GATE: FAIL', JSON.stringify(gate, null, 2));
      throw new Error(`Mandatory exact-head A12 release evidence gate FAILED (${gate.failures.length} violation(s)): ${gate.failures[0]}`);
    }
    console.log('RELEASE_EVIDENCE_GATE: PASS', JSON.stringify(gate.checks));
    return;
  }

  const digestDetails = computeSourceDigestDetails(ROOT);
  const sourceDigest = opts.sourceDigest || digestDetails.sourceDigest;
  const acc = parseCsvRows(ACCEPTANCE_CSV);
  if (acc.header[0] !== 'acceptance_id' || acc.header[6] !== 'independent_acceptance') {
    throw new Error(`Unexpected acceptance.csv header: ${acc.header.join(',')}`);
  }
  const acceptanceRowsById = new Map(
    acc.data.map((r) => [r[0], { acceptanceId: r[0], parentId: r[1], type: r[2], condition: r[3], expectedResult: r[4], status: r[5], independentAcceptance: r[6] }])
  );
  const validatedDirectRegistry = validateDirectRequirementRegistry(EXPLICIT_DIRECT_REQUIREMENT_REGISTRY, acceptanceRowsById, ROOT);
  const features = parseCsvRows(FEATURES_CSV);
  const stories = parseCsvRows(STORIES_CSV);
  const featuresById = new Map(features.data.map((r) => [r[0], { featureId: r[0], featureName: r[1], scope: r[3], v2Slice: r[5], status: r[6] }]));
  const storiesById = new Map(stories.data.map((r) => [r[0], { storyId: r[0], linkedFeatures: r[1].split(/[,;]/).map((s) => s.trim()).filter(Boolean), module: r[4], status: r[6] }]));

  const receiptDoc = parseStrictJson(fs.readFileSync(RECEIPT_RECONCILIATION_JSON, 'utf8'), 'receipt-reconciliation.json');
  const reviewerDoc = parseStrictJson(fs.readFileSync(opts.reviewerFile, 'utf8'), 'independent-review.json');
  const reports = loadExecutionReports(opts, sourceDigest);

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

    const ev = resolveAcceptanceEvidence({ acceptanceId, parentId, type, condition, expectedResult }, featuresById, storiesById, validatedDirectRegistry);
    verifyTestSuiteRefs(ev.testSuites);
    verifyBrowserScenarioRefs(ev.browserScenarios);
    const mentionsReceipt = /\breceipt\b/i.test(`${condition} ${expectedResult}`);
    let certificateOnlyReconciliation = null;
    if (mentionsReceipt) {
      receiptUiIds.push(acceptanceId);
      const rec = receiptDoc.records?.[acceptanceId];
      if (!rec || rec.status !== 'RECONCILED') {
        throw new Error(`Missing or unreconciled entry in receipt-reconciliation.json for ${acceptanceId}`);
      }
      if (rec.acceptanceId !== acceptanceId) {
        throw new Error(`acceptanceId mismatch inside receipt-reconciliation.json for ${acceptanceId}`);
      }
      if (rec.originalExpectedResult !== expectedResult) {
        throw new Error(`originalExpectedResult mismatch in receipt-reconciliation.json for ${acceptanceId}`);
      }
      if (!rec.currentExpectedResult || typeof rec.currentExpectedResult !== 'string' || !rec.rationale || typeof rec.rationale !== 'string') {
        throw new Error(`Missing currentExpectedResult or rationale in receipt-reconciliation.json for ${acceptanceId}`);
      }
      certificateOnlyReconciliation = {
        category: rec.reconciliationCategory,
        originalExpectedResult: rec.originalExpectedResult,
        currentExpectedResult: rec.currentExpectedResult,
        decisionReference: rec.decisionReference,
        rationale: rec.rationale,
      };
    }

    const independentReview = validateReviewerDecision(acceptanceId, reviewerDoc.decisions?.[acceptanceId], expectedResult, {
      currentSha: opts.sourceSha,
      currentSourceDigest: sourceDigest,
      rootDir: ROOT,
      verifyArtifactsOnDisk: false,
    });
    const unitTestResults = evaluateUnitTestResults(ev.testSuites, reports);
    const browserResults = evaluateBrowserScenarioResults(ev.browserScenarios, reports);
    const execStatus = combineExecutionStatus(unitTestResults, browserResults, reports);
    const evidenceResolutionMode = ev.evidenceResolutionMode || 'MAPPED_REGRESSION_SUITE';
    const directRequirementAssertionStatus =
      evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION' ? execStatus : 'UNVERIFIED';
    const batch09Meta = buildBatch09RequirementMetadata({
      acceptanceId,
      parentId,
      type,
      condition,
      expectedResult,
      ev,
      unitTestResults,
      browserResults,
      execStatus,
      reports,
      opts,
    });

    uiAcceptanceRecords.push({
      acceptanceId,
      parentId,
      type,
      domain: ev.domain,
      matchedBehavior: ev.matchedBehavior,
      evidenceResolutionMode,
      directRequirementAssertionStatus,
      ...batch09Meta,
      assertion: { condition, expectedResult },
      prototypeStatus: status,
      independentAcceptance: independentReview.status,
      independentReview,
      mappedTests: { testSuites: ev.testSuites, browserScenarios: ev.browserScenarios },
      executedEvidence: {
        status: execStatus,
        sourceSha: opts.sourceSha,
        sourceDigest,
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

  const indSummary = computeIndependentAcceptanceSummary(uiAcceptanceRecords);
  const executedEvidenceCounts = {
    pass: uiAcceptanceRecords.filter((r) => r.executedEvidence.status === 'PASS').length,
    fail: uiAcceptanceRecords.filter((r) => r.executedEvidence.status === 'FAIL').length,
    unverified: uiAcceptanceRecords.filter((r) => r.executedEvidence.status === 'UNVERIFIED').length,
  };
  const directRequirementAssertionCounts = {
    directMappedRows: uiAcceptanceRecords.filter((r) => r.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION').length,
    legacyMappedRegressionRows: uiAcceptanceRecords.filter((r) => r.evidenceResolutionMode === 'MAPPED_REGRESSION_SUITE').length,
    directPass: uiAcceptanceRecords.filter(
      (r) => r.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION' && r.directRequirementAssertionStatus === 'PASS'
    ).length,
    directFail: uiAcceptanceRecords.filter(
      (r) => r.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION' && r.directRequirementAssertionStatus === 'FAIL'
    ).length,
    directUnverified: uiAcceptanceRecords.filter(
      (r) => r.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION' && r.directRequirementAssertionStatus === 'UNVERIFIED'
    ).length,
  };
  const allCheckpointResults = evaluateBrowserScenarioResults(BROWSER_SCENARIO_IDS, reports);
  const browserCheckpointCounts = {
    total: allCheckpointResults.length,
    pass: allCheckpointResults.filter((c) => c.status === 'PASS').length,
    fail: allCheckpointResults.filter((c) => c.status === 'FAIL').length,
    unverified: allCheckpointResults.filter((c) => c.status === 'UNVERIFIED').length,
  };
  const pdfEval = evaluateAuxCheckIds(PDF_PRINT_CHECK_IDS, reports.pdfCheckMap, reports.pdfPrintFresh);
  const pdfPrintCheckpointCounts = {
    total: pdfEval.total,
    pass: pdfEval.pass,
    fail: pdfEval.fail,
    unverified: pdfEval.unverified,
  };
  const vpEval = evaluateAuxCheckIds(VIEWPORT_MATRIX_CHECK_IDS, reports.viewportCheckMap, reports.viewportFresh);
  const viewportsCoveredList = Array.isArray(reports.viewportReport?.viewportsCovered) ? reports.viewportReport.viewportsCovered : [];
  const hasAll14Viewports = REQUIRED_14_VIEWPORTS.every((v) => viewportsCoveredList.includes(v));
  const viewportMatrixCheckpointCounts = {
    totalChecks: vpEval.total,
    passChecks: vpEval.pass,
    failChecks: vpEval.fail,
    unverifiedChecks: vpEval.unverified,
    viewportsVerified: reports.viewportFresh && hasAll14Viewports ? REQUIRED_14_VIEWPORTS.length : 0,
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
        sourceDigest,
        ciRun: opts.ciRun,
        ciJob: opts.ciJob,
        ...(reports.staleReasons.length > 0 ? { staleReasons: reports.staleReasons } : {}),
        unitTestResults,
        scenarioResults,
      },
    };
  });

  const allRequiredCheckpointsPassed = Boolean(
    opts.sourceSha &&
    reports.browserFresh &&
    reports.testFresh &&
    reports.pdfPrintFresh &&
    reports.viewportFresh &&
    hasAll14Viewports &&
    reports.staleReasons.length === 0 &&
    reports.testReport?.hasFileHeaders &&
    reports.testReport?.hasTimezoneHeaders &&
    !reports.testReport?.hasSkippedOrTodo &&
    executedEvidenceCounts.pass === uiAcceptanceRecords.length &&
    executedEvidenceCounts.fail === 0 &&
    executedEvidenceCounts.unverified === 0 &&
    browserCheckpointCounts.total === BROWSER_SCENARIO_IDS.length &&
    browserCheckpointCounts.pass === BROWSER_SCENARIO_IDS.length &&
    browserCheckpointCounts.fail === 0 &&
    browserCheckpointCounts.unverified === 0 &&
    pdfPrintCheckpointCounts.total === PDF_PRINT_CHECK_IDS.length &&
    pdfPrintCheckpointCounts.pass === PDF_PRINT_CHECK_IDS.length &&
    pdfPrintCheckpointCounts.fail === 0 &&
    pdfPrintCheckpointCounts.unverified === 0 &&
    viewportMatrixCheckpointCounts.totalChecks === VIEWPORT_MATRIX_CHECK_IDS.length &&
    viewportMatrixCheckpointCounts.passChecks === VIEWPORT_MATRIX_CHECK_IDS.length &&
    viewportMatrixCheckpointCounts.failChecks === 0 &&
    viewportMatrixCheckpointCounts.unverifiedChecks === 0 &&
    enrichedFindings.every((f) => f.executedEvidence.status === 'PASS')
  );

  const manifest = {
    schemaVersion: '2.2.0',
    repository: 'shihab-tech04/Nbr-taxpay-v2',
    frozenV1Reference: { repository: 'shihab-tech04/nbr-taxpay', commit: '6ae9ac14b47d6010e5ba0edb8dbf4e88541660be' },
    requiredTimezones: EXPECTED_TIMEZONES,
    requiredViewports: REQUIRED_14_VIEWPORTS,
    receiptReconciliationSource: 'docs/requirements/receipt-reconciliation.json',
    independentReviewSource: path.relative(ROOT, opts.reviewerFile).replace(/\\/g, '/'),
    sourceDigestInventory: digestDetails.files,
    summary: {
      totalAcceptanceRows: acc.data.length,
      statusCounts,
      uiApplicableRows: uiAcceptanceRecords.length,
      receiptReconciledUiRows: receiptUiIds.length,
      sourceDigest,
      ...indSummary,
      executedEvidenceCounts,
      directRequirementAssertionCounts,
      browserCheckpointCounts,
      pdfPrintCheckpointCounts,
      viewportMatrixCheckpointCounts,
      allRequiredCheckpointsPassed,
      executedRunMetadata:
        reports.browserReport || reports.testReport || reports.pdfPrintReport || reports.viewportReport
          ? {
              sourceSha: opts.sourceSha,
              sourceDigest,
              ciRun: opts.ciRun,
              ciJob: opts.ciJob,
              generatedAt: reports.browserReport?.generatedAt || reports.pdfPrintReport?.generatedAt || null,
              testReportSourceSha: reports.testReport?.sourceSha || null,
              testReportSourceDigest: reports.testReport?.sourceDigest || null,
              testReportFileScoped: Boolean(reports.testReport?.hasFileHeaders),
              testReportTimezoneScoped: Boolean(reports.testReport?.hasTimezoneHeaders),
              browserReportSourceSha: reports.browserReport?.sourceSha || null,
              browserReportSourceDigest: reports.browserReport?.sourceDigest || null,
              pdfPrintReportSourceSha: reports.pdfPrintReport?.sourceSha || null,
              pdfPrintReportSourceDigest: reports.pdfPrintReport?.sourceDigest || null,
              viewportReportSourceSha: reports.viewportReport?.sourceSha || null,
              viewportReportSourceDigest: reports.viewportReport?.sourceDigest || null,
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
      let existingDigest = 'unreadable';
      let inventoryDiffText = 'unavailable (committed manifest lacks sourceDigestInventory)';
      try {
        const parsedExisting = JSON.parse(existing);
        existingDigest = parsedExisting?.summary?.sourceDigest || 'missing';
        if (Array.isArray(parsedExisting?.sourceDigestInventory)) {
          const diff = diffSourceDigestInventories(parsedExisting.sourceDigestInventory, digestDetails.files);
          inventoryDiffText = diff.identical
            ? 'none (manifest metadata/mapping fields changed with identical sourceDigestInventory)'
            : formatDigestInventoryDiff(diff);
        }
      } catch {
        existingDigest = 'invalid-json';
      }
      throw new Error(
        `docs/requirements/evidence-manifest.json is out of date ` +
          `(committed sourceDigest=${existingDigest}, actual sourceDigest=${sourceDigest}, ` +
          `digestFileCount=${digestDetails.fileCount}, diff=${inventoryDiffText}). ` +
          `Run: node scripts/generate-evidence-manifest.mjs (or --print-digest-files to inspect per-file hashes)`
      );
    }
    console.log('evidence-manifest check PASSED:', JSON.stringify(manifest.summary));
    return;
  }

  fs.mkdirSync(path.dirname(opts.outPath), { recursive: true });
  fs.writeFileSync(opts.outPath, formatted, 'utf8');
  console.log(JSON.stringify(manifest.summary, null, 2));
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))) {
  main();
}

