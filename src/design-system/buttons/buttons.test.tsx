import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { isActionBlockedByPreviewPolicy } from '../../shared/previewPolicy';
import {
  BUTTON_TOKENS,
  CITIZEN_SEMANTIC_PALETTE,
  DOCUMENTED_TYPOGRAPHY_EXCEPTIONS,
  FORM_TOKENS,
  getCitizenCssVariables,
  getTheme,
  MODAL_TOKENS,
  TYPOGRAPHY_TOKENS,
} from '../theme';
import { getThemeColors } from '../theme/palette';
import { buildDisabledLinkHandlers } from './buttonConfig';
import {
  AppButton,
  AppCardButton,
  AppIconButton,
  type ButtonGeometry,
  type ButtonPalette,
  type SecondarySurface,
} from './index';

function renderWithTheme(
  node: React.ReactElement,
  mode: 'light' | 'dark' = 'light'
): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <ThemeProvider theme={getTheme(mode)}>{node}</ThemeProvider>
    </MemoryRouter>
  );
}

test('AppButton renders primary and secondary action hierarchies with orthogonal modifiers in light and dark themes', () => {
  const primaryIntents = ['default', 'confirm', 'destructive'] as const;
  const secondaryIntents = ['default', 'destructive'] as const;
  const palettes: readonly ButtonPalette[] = ['brand', 'home'];
  const surfaces: readonly SecondarySurface[] = ['outlined', 'soft', 'ghost'];
  const geometries: readonly ButtonGeometry[] = ['standard', 'action', 'toolbar', 'hero', 'compact', 'pill'];

  for (const mode of ['light', 'dark'] as const) {
    for (const palette of palettes) {
      for (const intent of primaryIntents) {
        const html = renderWithTheme(
          <AppButton actionType="primary" intent={intent} palette={palette}>
            {`primary-${intent}-${palette}`}
          </AppButton>,
          mode
        );
        assert.match(html, new RegExp(`>primary-${intent}-${palette}<`));
        assert.match(html, /type="button"/);
      }

      for (const intent of secondaryIntents) {
        const html = renderWithTheme(
          <AppButton actionType="secondary" intent={intent} palette={palette}>
            {`secondary-${intent}-${palette}`}
          </AppButton>,
          mode
        );
        assert.match(html, new RegExp(`>secondary-${intent}-${palette}<`));
        assert.match(html, /type="button"/);
      }
    }

    for (const surface of surfaces) {
      for (const geometry of geometries) {
        const html = renderWithTheme(
          <AppButton actionType="secondary" surface={surface} geometry={geometry} palette="home">
            {`${surface}-${geometry}`}
          </AppButton>,
          mode
        );
        assert.match(html, new RegExp(`>${surface}-${geometry}<`));
      }
    }
  }
});

test('AppButton enforces loading state, duplicate-submission prevention, and disabled link/button contracts', () => {
  const submitHtml = renderWithTheme(
    <AppButton actionType="primary" intent="confirm" type="submit">
      Confirm Payment
    </AppButton>
  );
  assert.match(submitHtml, /type="submit"/);

  const loadingHtml = renderWithTheme(
    <AppButton actionType="primary" loading loadingLabel="Submitting...">
      Submit
    </AppButton>
  );
  assert.match(loadingHtml, /aria-busy="true"/);
  assert.match(loadingHtml, /disabled=""/);
  assert.match(loadingHtml, /Submitting\.\.\./);
  assert.match(loadingHtml, /role="progressbar"/);

  const disabledAnchorHtml = renderWithTheme(
    <AppButton actionType="secondary" href="https://nbr.gov.bd/" disabled>
      NBR Disabled
    </AppButton>
  );
  assert.match(disabledAnchorHtml, /<a\b/);
  assert.match(disabledAnchorHtml, /aria-disabled="true"/);
  assert.match(disabledAnchorHtml, /tabindex="-1"/i);
  assert.doesNotMatch(disabledAnchorHtml, /href="https:\/\/nbr\.gov\.bd\/"/);

  const routerLinkHtml = renderWithTheme(
    <AppButton actionType="primary" to="/login">
      Sign In
    </AppButton>
  );
  assert.match(routerLinkHtml, /<a\b/);
  assert.match(routerLinkHtml, /href="\/login"/);

  const externalLinkHtml = renderWithTheme(
    <AppButton actionType="secondary" surface="ghost" href="https://nbr.gov.bd/" target="_blank">
      NBR Portal
    </AppButton>
  );
  assert.match(externalLinkHtml, /<a\b/);
  assert.match(externalLinkHtml, /rel="noopener noreferrer"/);
});

test('Disabled link handlers block mouse clicks and Enter/Space keyboard activation', () => {
  let clickCount = 0;
  let keyCount = 0;
  const disabledHandlers = buildDisabledLinkHandlers(
    true,
    () => {
      clickCount += 1;
    },
    () => {
      keyCount += 1;
    }
  );

  let prevented = false;
  let stopped = false;
  disabledHandlers.handleClick({
    preventDefault: () => {
      prevented = true;
    },
    stopPropagation: () => {
      stopped = true;
    },
  } as unknown as React.MouseEvent<HTMLAnchorElement>);
  assert.equal(prevented, true);
  assert.equal(stopped, true);
  assert.equal(clickCount, 0);

  for (const key of ['Enter', ' ']) {
    let keyPrevented = false;
    let keyStopped = false;
    disabledHandlers.handleKeyDown({
      key,
      preventDefault: () => {
        keyPrevented = true;
      },
      stopPropagation: () => {
        keyStopped = true;
      },
    } as unknown as React.KeyboardEvent<HTMLAnchorElement>);
    assert.equal(keyPrevented, true);
    assert.equal(keyStopped, true);
    assert.equal(keyCount, 0);
  }

  const enabledHandlers = buildDisabledLinkHandlers(
    false,
    () => {
      clickCount += 1;
    },
    () => {
      keyCount += 1;
    }
  );
  enabledHandlers.handleClick({
    preventDefault: () => {},
    stopPropagation: () => {},
  } as unknown as React.MouseEvent<HTMLAnchorElement>);
  enabledHandlers.handleKeyDown({
    key: 'Enter',
    preventDefault: () => {},
    stopPropagation: () => {},
  } as unknown as React.KeyboardEvent<HTMLAnchorElement>);
  assert.equal(clickCount, 1);
  assert.equal(keyCount, 1);
});

test('AppIconButton, AppCardButton, and preview policy enforce accessibility and restricted actions', () => {
  for (const mode of ['light', 'dark'] as const) {
    const iconHtml = renderWithTheme(
      <AppIconButton aria-label="Delete item" intent="destructive" surface="tinted">
        <span>X</span>
      </AppIconButton>,
      mode
    );
    assert.match(iconHtml, /aria-label="Delete item"/);
    assert.match(iconHtml, /type="button"/);

    const loadingIconHtml = renderWithTheme(
      <AppIconButton
        aria-label="Submitting"
        palette="home"
        surface="submit"
        publicCapability="public_help_question"
        loading
      >
        <span>Go</span>
      </AppIconButton>,
      mode
    );
    assert.match(loadingIconHtml, /aria-busy="true"/);
    assert.match(loadingIconHtml, /disabled=""/);
    assert.match(loadingIconHtml, /role="progressbar"/);

    const cardHtml = renderWithTheme(
      <AppCardButton selected>
        <div>Travel Tax</div>
      </AppCardButton>,
      mode
    );
    assert.match(cardHtml, /aria-pressed="true"/);
  }

  assert.equal(isActionBlockedByPreviewPolicy({ previewRestricted: true }, true), true);
  assert.equal(
    isActionBlockedByPreviewPolicy({ publicCapability: 'public_help_question' }, true),
    false
  );
  assert.equal(isActionBlockedByPreviewPolicy({ publicCapability: 'none' }, true), true);
  assert.equal(getTheme('light').palette.primary.main, '#2C5EAD');
  assert.notEqual(getTheme('light').palette.primary.main.toUpperCase(), '#0F766E');
});

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => {
    const s = parseInt(clean.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function walkNonTestSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkNonTestSourceFiles(full, acc);
    } else if (/\.(ts|tsx|css)$/.test(entry.name) && !entry.name.includes('.test.')) {
      acc.push(full);
    }
  }
  return acc;
}

test('A01: Authoritative design tokens, CSS variables, WCAG contrast, and zero color drift across src/', () => {
  for (const mode of ['light', 'dark'] as const) {
    const colors = getThemeColors(mode);
    const theme = getTheme(mode);
    assert.equal(colors.brand.main, '#2C5EAD');
    assert.equal(colors.brand.hover, '#1E4484');
    assert.equal(colors.brand.active, '#1B427D');
    assert.equal(colors.brand.dark, '#1C3D70');
    assert.equal(colors.brand.light, '#5CA8D8');
    assert.equal(theme.palette.primary.main, '#2C5EAD');
    assert.equal(theme.palette.secondary.main, '#5CA8D8');
    assert.notEqual(theme.palette.secondary.main.toUpperCase(), '#2F55A4');
  }

  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  assert.match(indexCss, /--color-taxpay-primary:\s*#2C5EAD;/i);
  assert.match(indexCss, /--color-taxpay-primary-hover:\s*#1E4484;/i);
  assert.match(indexCss, /--color-taxpay-primary-active:\s*#1B427D;/i);
  assert.match(indexCss, /--color-taxpay-dark:\s*#1C3D70;/i);
  assert.match(indexCss, /--color-taxpay-secondary:\s*#5CA8D8;/i);

  const contrastChecks: Array<[string, string, string]> = [
    ['Primary button', '#FFFFFF', '#2C5EAD'],
    ['Primary button hover', '#FFFFFF', '#1E4484'],
    ['Primary button active', '#FFFFFF', '#1B427D'],
    ['Home2 hero button', '#FFFFFF', '#2F55A4'],
    ['Travel Tax accent', '#FFFFFF', '#087992'],
    ['Gift Tax accent', '#FFFFFF', '#8251B4'],
    ['Confirm intent', '#022C22', '#10B981'],
    ['Error intent', '#FFFFFF', '#E11D48'],
  ];
  for (const [label, fg, bg] of contrastChecks) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= 4.5, `${label} contrast ${ratio.toFixed(2)}:1 must be >= 4.5:1`);
  }

  const approvedHomeBlueAllowlist = new Set([
    'src/design-system/theme/palette.ts',
    'src/features/home/model/home.colors.ts',
    'src/features/home/home2.css',
    'src/features/home/slider2.css',
    'src/features/home/components/dialogs/HelpChatDialog.tsx',
  ]);
  const root = process.cwd();
  const files = walkNonTestSourceFiles(path.resolve(root, 'src'));
  const violations: string[] = [];

  for (const file of files) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    if (/#0f766e|#0d9488|\bteal-/i.test(content)) {
      violations.push(`${rel}: legacy teal token found`);
    }
    if (/#2d5eac|#194780/i.test(content)) {
      violations.push(`${rel}: drifted primary hex (#2d5eac/#194780) found`);
    }
    if (/#2f55a4|#1f3c7a/i.test(content) && !approvedHomeBlueAllowlist.has(rel)) {
      violations.push(`${rel}: competing Home2 hero blue outside approved allowlist`);
    }
  }
  assert.deepEqual(violations, []);
});

test('A06: Typography tokens enforce readable >=14px scale, Poppins/Noto Sans Bengali font stack, and documented compact exceptions', () => {
  assert.equal(TYPOGRAPHY_TOKENS.baseRootPx, 16);
  assert.equal(TYPOGRAPHY_TOKENS.minReadablePx, 14);
  assert.equal(TYPOGRAPHY_TOKENS.scale.body, '1rem');
  assert.equal(TYPOGRAPHY_TOKENS.scale.readableSm, '0.875rem');
  assert.match(TYPOGRAPHY_TOKENS.fontFamily, /Poppins/);
  assert.match(TYPOGRAPHY_TOKENS.fontFamily, /Noto Sans Bengali/);
  assert.doesNotMatch(TYPOGRAPHY_TOKENS.fontFamily, /\bInter\b|Plus Jakarta|Hind Siliguri/i);

  for (const mode of ['light', 'dark'] as const) {
    const theme = getTheme(mode);
    assert.equal(theme.typography.body1.fontSize, '1rem');
    assert.equal(theme.typography.body2.fontSize, '0.875rem');
    assert.equal(theme.typography.caption.fontSize, '0.875rem');
    assert.equal(theme.typography.button.fontSize, '0.875rem');
  }

  assert.equal(DOCUMENTED_TYPOGRAPHY_EXCEPTIONS.length, 7);
  for (const ex of DOCUMENTED_TYPOGRAPHY_EXCEPTIONS) {
    assert.ok(ex.id.length > 0 && ex.selector.length > 0 && ex.viewport.length > 0, `Exception ${ex.id} must have id, viewport & selector`);
    assert.doesNotMatch(ex.selector, /\b(section|article)\b|\*/, `Exception ${ex.id} must not exempt entire regions or wildcards`);
    assert.ok(ex.v1Reference.length > 0 && ex.rationale.length > 0);
    assert.ok(ex.minPx >= 10 && ex.maxPx <= 14);
  }
});

test('Phase 2 Execution 01: Semantic @theme tokens, responsive type scale, dark surface vars, and BN-first MUI typography', async () => {
  assert.equal(FORM_TOKENS.heightMedium, 56);
  assert.equal(FORM_TOKENS.borderRadius, 8);
  assert.equal(FORM_TOKENS.loginBorderRadius, 12);
  assert.equal(BUTTON_TOKENS.heightSmall, 44);
  assert.equal(BUTTON_TOKENS.heightMedium, 44);
  assert.equal(BUTTON_TOKENS.heightAction, 44);
  assert.equal(BUTTON_TOKENS.borderRadius, 8);
  assert.equal(BUTTON_TOKENS.controlBorderRadius, 8);
  assert.equal(BUTTON_TOKENS.heroBorderRadius, 8);
  assert.equal(BUTTON_TOKENS.iconRadius, 8);
  assert.equal(BUTTON_TOKENS.fontSizeMedium, '1rem');
  assert.equal(BUTTON_TOKENS.iconSizeMedium, 20);
  assert.equal(MODAL_TOKENS.controlRadius, 12);
  assert.equal(MODAL_TOKENS.cardRadius, 16);
  assert.equal(MODAL_TOKENS.modalRadius, 24);
  assert.equal(MODAL_TOKENS.mobileSheetTopRadius, 18);
  assert.equal(MODAL_TOKENS.widths.login, 700);
  assert.equal(MODAL_TOKENS.widths.chooser, 720);
  assert.equal(MODAL_TOKENS.widths.result, 760);
  assert.equal(MODAL_TOKENS.widths.travelSingle, 1000);
  assert.equal(MODAL_TOKENS.widths.embedded, 1160);

  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  assert.match(indexCss, /@theme\s+static\s*\{/);
  assert.match(indexCss, /@theme\s+inline\s*\{/);
  assert.match(indexCss, /--radius-control:\s*12px;/);
  assert.match(indexCss, /--radius-card:\s*16px;/);
  assert.match(indexCss, /--radius-modal:\s*24px;/);
  assert.match(indexCss, /--taxpay-radius-modal:\s*24px;/);
  assert.match(indexCss, /--taxpay-shadow-modal:\s*0 6px 20px rgb\(0 0 0 \/ 12%\);/);
  assert.match(indexCss, /:root\[lang='bn'\]\s*\{/);
  assert.match(indexCss, /\.dark\s*\{[^}]*--citizen-surface:\s*#1e293b;/is);
  const { syncDesignTokensCss } = await import('../../../scripts/sync-design-tokens.mjs');
  const driftCheck = syncDesignTokensCss(process.cwd(), { check: true });
  assert.equal(driftCheck.ok, true, driftCheck.message);
  for (const cls of ['h1', 'h2', 'h3', 'h4', 'body', 'meta', 'action', 'financial']) {
    assert.match(indexCss, new RegExp(`\\.taxpay-type-${cls}\\b`), `Missing .taxpay-type-${cls} utility class`);
  }

  for (const mode of ['light', 'dark'] as const) {
    const enTheme = getTheme(mode, 'en');
    const bnTheme = getTheme(mode, 'bn');
    assert.ok(
      String(enTheme.typography.fontFamily).indexOf('Poppins') <
        String(enTheme.typography.fontFamily).indexOf('Noto Sans Bengali'),
      'EN theme fontFamily must order Poppins before Noto Sans Bengali'
    );
    assert.ok(
      String(bnTheme.typography.fontFamily).indexOf('Noto Sans Bengali') <
        String(bnTheme.typography.fontFamily).indexOf('Poppins'),
      'BN theme fontFamily must order Noto Sans Bengali before Poppins'
    );
  }
});

test('A11: Proven legacy cleanup removes public/assets/aistudio, dead modal branches, and unreferenced public files while preserving active assets', () => {
  const root = process.cwd();
  assert.equal(
    fs.existsSync(path.resolve(root, 'public/assets/aistudio')),
    false,
    'Historical AI Studio guidance files must not live under public/assets/aistudio'
  );
  assert.equal(
    fs.existsSync(path.resolve(root, 'docs/specs/historical/Sohojkor_Citizen_Cleanroom_Gemini_Master_v1.2_18e1a36a.txt')),
    true,
    'Historical guidance provenance must be preserved under docs/specs/historical/'
  );
  assert.equal(
    fs.existsSync(path.resolve(root, 'src/components/payments/PaymentChoiceCard.tsx')),
    true,
    'Active PaymentChoiceCard component (used by AllTaxEntryStep) must be preserved'
  );

  const files = walkNonTestSourceFiles(path.resolve(root, 'src'));
  const legacyViolations: string[] = [];
  for (const file of files) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    if (/\b(CitizenModalBackdrop|PaymentSuccessCard|uiVariant|v1Layout)\b/.test(content)) {
      legacyViolations.push(`${rel}: forbidden legacy modal/layout branch found`);
    }
  }
  assert.deepEqual(legacyViolations, []);
});

test('A12: Evidence manifest, 60-row receipt reconciliation, and independent-review ledger remain valid without hardcoded status', async () => {
  const root = process.cwd();
  const manifest = JSON.parse(fs.readFileSync(path.resolve(root, 'docs/requirements/evidence-manifest.json'), 'utf8'));
  const receiptDoc = JSON.parse(fs.readFileSync(path.resolve(root, 'docs/requirements/receipt-reconciliation.json'), 'utf8'));
  const reviewerDoc = JSON.parse(fs.readFileSync(path.resolve(root, 'docs/requirements/independent-review.json'), 'utf8'));
  const {
    validateReviewerDecision,
    computeIndependentAcceptanceSummary,
    computeSourceDigest,
    computeSourceDigestDetails,
    listSourceDigestFiles,
    parseStrictJson,
    parseTapOrJsonTestReport,
    evaluateUnitTestResults,
    evaluateBrowserScenarioResults,
    combineExecutionStatus,
    BROWSER_SCENARIO_IDS,
    EXPECTED_TIMEZONES,
  } = await import('../../../scripts/generate-evidence-manifest.mjs');

  assert.equal(manifest.schemaVersion, '2.2.0');
  assert.deepEqual(manifest.requiredTimezones, ['UTC', 'Asia/Dhaka', 'America/Los_Angeles', 'America/New_York']);
  assert.equal(manifest.summary.totalAcceptanceRows, 1396);
  assert.equal(manifest.summary.uiApplicableRows, 813);
  assert.equal(manifest.summary.receiptReconciledUiRows, 60);
  assert.equal(manifest.summary.auditFindingsTotal, 15);
  assert.match(manifest.summary.sourceDigest, /^[0-9a-f]{64}$/);
  assert.equal(manifest.summary.sourceDigest, computeSourceDigest(root));
  const rootDigestFiles = listSourceDigestFiles(root);
  assert.equal(rootDigestFiles.includes('.github/workflows/citizen-pages.yml'), true);
  assert.equal(rootDigestFiles.includes('docs/requirements/evidence-manifest.json'), false);
  assert.equal(rootDigestFiles.some((f: string) => f.startsWith('public/assets/aistudio/')), false);
  assert.equal(Object.keys(receiptDoc.records).length, 60);
  assert.equal(reviewerDoc.schemaVersion, '2.0.0');
  assert.equal(Object.keys(reviewerDoc.decisions).length, 813);
  assert.equal(manifest.uiAcceptanceRecords.length, 813);

  const corePaymentRecords = manifest.uiAcceptanceRecords.filter((r: { domain: string }) => r.domain.startsWith('Core Payments'));
  assert.equal(corePaymentRecords.length, 87, 'All 87 Core Payments UI records must remain accounted for');
  assert.equal(
    corePaymentRecords.some((r: { routeOrState: string; domain: string }) => /gift-tax|gift tax/i.test(`${r.domain} ${r.routeOrState}`)),
    false,
    'Core Payments records (Tax with Return / Other Tax) must never point to Gift Tax route/domain metadata'
  );
  const us001T01 = manifest.uiAcceptanceRecords.find((r: { acceptanceId: string }) => r.acceptanceId === 'US-001-T01');
  assert.ok(us001T01 && us001T01.routeOrState.startsWith('/all-taxes'), 'US-001-T01 must map to /all-taxes Tax with Return journey');
  assert.equal(manifest.summary.independentAcceptanceStatusLabel, '0/813 UNVERIFIED');

  // Deterministic sourceDigest stability across doc/review/ignored/CRLF edits vs invalidation on src/, workflow, or production public/assets edits
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-a12-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'public/assets/aistudio'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, '.github/workflows'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'docs/requirements'), { recursive: true });
    fs.writeFileSync(path.join(tmpRoot, 'src/index.ts'), 'export const v = 1;\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, '.github/workflows/citizen-pages.yml'), 'name: CI\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'docs/EXECUTION_LEDGER.md'), '# initial ledger\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'docs/DEFECT_TRACKING_MATRIX.md'), '# initial matrix\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'docs/NEXT_TASK.md'), '# initial next\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'docs/requirements/independent-review.json'), '{"decisions":{}}\n', 'utf8');
    const digestBeforeDocEdit = computeSourceDigest(tmpRoot);

    fs.writeFileSync(path.join(tmpRoot, 'docs/EXECUTION_LEDGER.md'), '# updated ledger commit\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'docs/DEFECT_TRACKING_MATRIX.md'), '# updated matrix commit\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'docs/NEXT_TASK.md'), '# updated next commit\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'docs/requirements/independent-review.json'), '{"decisions":{"a":1}}\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'docs/requirements/evidence-manifest.json'), '{"circular":true}\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'public/assets/aistudio/attachment.txt'), 'untracked ai studio upload\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'public/version.txt'), 'abc123\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'src/debug.log'), 'temp log\n', 'utf8');
    fs.writeFileSync(path.join(tmpRoot, 'src/index.ts'), 'export const v = 1;\r\n', 'utf8');
    assert.equal(
      computeSourceDigest(tmpRoot),
      digestBeforeDocEdit,
      'Mutable docs, ignored public/assets/aistudio uploads, temp logs, self manifest, and CRLF line endings must not alter sourceDigest'
    );

    fs.writeFileSync(path.join(tmpRoot, 'public/assets/production-logo.png'), 'binary-logo-bytes');
    const digestAfterProdAssetEdit = computeSourceDigest(tmpRoot);
    assert.notEqual(digestAfterProdAssetEdit, digestBeforeDocEdit, 'Production assets under public/assets/ must invalidate sourceDigest');

    fs.writeFileSync(path.join(tmpRoot, '.github/workflows/citizen-pages.yml'), 'name: CI updated\n', 'utf8');
    const digestAfterWorkflowEdit = computeSourceDigest(tmpRoot);
    assert.notEqual(digestAfterWorkflowEdit, digestAfterProdAssetEdit, 'Changes in citizen-pages.yml must invalidate sourceDigest');

    fs.writeFileSync(path.join(tmpRoot, 'bun.lock'), '{\n  "lockfileVersion": 1\n}\n', 'utf8');
    const digestWithBunLock = computeSourceDigest(tmpRoot);
    fs.writeFileSync(path.join(tmpRoot, 'package-lock.json'), '{"name":"stray-npm-lock","lockfileVersion":3}\n', 'utf8');
    assert.equal(
      computeSourceDigest(tmpRoot),
      digestWithBunLock,
      'Stray package-lock.json must not alter sourceDigest when canonical bun.lock is present'
    );
    assert.equal(listSourceDigestFiles(tmpRoot).includes('package-lock.json'), false);
    fs.writeFileSync(path.join(tmpRoot, 'bun.lock'), '{\n  "lockfileVersion": 2\n}\n', 'utf8');
    const digestAfterBunLockEdit = computeSourceDigest(tmpRoot);
    assert.notEqual(digestAfterBunLockEdit, digestWithBunLock, 'Changes in canonical bun.lock must invalidate sourceDigest');

    // Clean-checkout reproducibility: copying only listSourceDigestFiles() reproduces exact digest & per-file hashes
    const cleanCheckoutDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-clean-checkout-'));
    try {
      const sourceDetails = computeSourceDigestDetails(tmpRoot);
      for (const fileInfo of sourceDetails.files) {
        const dest = path.join(cleanCheckoutDir, fileInfo.path);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(path.join(tmpRoot, fileInfo.path), dest);
      }
      const cleanDetails = computeSourceDigestDetails(cleanCheckoutDir);
      assert.equal(cleanDetails.sourceDigest, sourceDetails.sourceDigest);
      assert.deepEqual(cleanDetails.files, sourceDetails.files);
    } finally {
      fs.rmSync(cleanCheckoutDir, { recursive: true, force: true });
    }

    fs.writeFileSync(path.join(tmpRoot, 'src/index.ts'), 'export const v = 2;\n', 'utf8');
    const digestAfterSrcEdit = computeSourceDigest(tmpRoot);
    assert.notEqual(digestAfterSrcEdit, digestAfterBunLockEdit, 'Changes in src/ must invalidate sourceDigest');

    // Artifact on-disk & SHA-256 verification
    const artifactRel = 'reports/review-pass.png';
    const artifactAbs = path.join(tmpRoot, artifactRel);
    fs.mkdirSync(path.dirname(artifactAbs), { recursive: true });
    const artifactBytes = Buffer.from('real-chromium-evidence-png-bytes');
    fs.writeFileSync(artifactAbs, artifactBytes);
    const artifactHash = crypto.createHash('sha256').update(artifactBytes).digest('hex');

    const digestBoundPass = validateReviewerDecision(
      'US-001-T01',
      {
        status: 'PASS',
        reviewerIdentity: 'external-qa-lead@nbr-audit.org',
        provenance: 'Manual Chromium 131 desktop+mobile inspection against release candidate',
        expected: 'Expected sample behavior',
        observed: 'Verified exact behavior and DOM state with real downloaded PDF artifact',
        testedSha: '1111111',
        testedSourceDigest: digestAfterSrcEdit,
        artifact: artifactRel,
        artifactSha256: artifactHash,
        reviewedAt: '2026-12-03T10:00:00.000Z',
      },
      'Expected sample behavior',
      {
        currentSha: '9999999',
        currentSourceDigest: digestAfterSrcEdit,
        rootDir: tmpRoot,
        verifyArtifactsOnDisk: true,
      }
    );
    assert.equal(digestBoundPass.status, 'PASS');

    assert.throws(
      () =>
        validateReviewerDecision(
          'US-001-T01',
          {
            ...digestBoundPass,
            testedSourceDigest: digestBeforeDocEdit,
          },
          'Expected sample behavior',
          { currentSourceDigest: digestAfterSrcEdit }
        ),
      /Stale reviewer testedSourceDigest/
    );

    assert.throws(
      () =>
        validateReviewerDecision(
          'US-001-T01',
          {
            ...digestBoundPass,
            artifactSha256: '0'.repeat(64),
          },
          'Expected sample behavior',
          { currentSourceDigest: digestAfterSrcEdit, rootDir: tmpRoot, verifyArtifactsOnDisk: true }
        ),
      /Artifact SHA-256 mismatch/
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  // Dynamic invariants computed directly from independent-review.json (never hardcoded to 0)
  const validatedDecisions = manifest.uiAcceptanceRecords.map((rec: {
    acceptanceId: string;
    assertion: { condition: string; expectedResult: string };
    matchedBehavior: string;
    independentAcceptance: string;
    independentReview: { status: string; expected: string };
    executedEvidence: { status: string; unitTestResults: unknown[]; browserResults: unknown[] };
  }) => {
    assert.ok(rec.assertion.condition.length > 0 && rec.assertion.expectedResult.length > 0);
    assert.ok(rec.matchedBehavior.length > 0);
    assert.ok(['UNVERIFIED', 'PASS', 'FAIL'].includes(rec.executedEvidence.status));
    assert.ok(Array.isArray(rec.executedEvidence.unitTestResults) && rec.executedEvidence.unitTestResults.length > 0);
    assert.ok(Array.isArray(rec.executedEvidence.browserResults) && rec.executedEvidence.browserResults.length > 0);
    const validated = validateReviewerDecision(
      rec.acceptanceId,
      reviewerDoc.decisions[rec.acceptanceId],
      rec.assertion.expectedResult,
      { currentSourceDigest: manifest.summary.sourceDigest }
    );
    assert.equal(rec.independentAcceptance, validated.status);
    assert.equal(rec.independentReview.status, validated.status);
    assert.equal(rec.independentReview.expected, rec.assertion.expectedResult);
    return validated;
  });

  const expectedSummary = computeIndependentAcceptanceSummary(validatedDecisions);
  assert.equal(manifest.summary.independentAcceptanceVerifiedCount, expectedSummary.independentAcceptanceVerifiedCount);
  assert.equal(manifest.summary.independentAcceptanceFailedCount, expectedSummary.independentAcceptanceFailedCount);
  assert.equal(manifest.summary.independentAcceptanceUnverifiedCount, expectedSummary.independentAcceptanceUnverifiedCount);
  assert.equal(
    manifest.summary.independentAcceptanceVerifiedCount +
      manifest.summary.independentAcceptanceFailedCount +
      manifest.summary.independentAcceptanceUnverifiedCount,
    manifest.summary.uiApplicableRows
  );
  assert.equal(manifest.summary.independentAcceptanceStatusLabel, expectedSummary.independentAcceptanceStatusLabel);

  // Dynamic fixture verification: nonzero valid human PASS/FAIL review records and full 813/813 VERIFIED state
  const sampleRec = manifest.uiAcceptanceRecords[0];
  const validHumanPass = validateReviewerDecision(
    sampleRec.acceptanceId,
    {
      status: 'PASS',
      reviewerIdentity: 'external-qa-lead@nbr-audit.org',
      provenance: 'Manual Chromium 131 desktop+mobile inspection against hosted release',
      expected: sampleRec.assertion.expectedResult,
      observed: 'Verified exact behavior and DOM state on hosted release',
      testedSha: 'fef9f60b587470e3c183d57380ed817e8e607093',
      artifact: 'artifacts/independent-review/A-0001-pass.png',
      reviewedAt: '2026-12-03T10:00:00.000Z',
    },
    sampleRec.assertion.expectedResult,
    'fef9f60b587470e3c183d57380ed817e8e607093'
  );
  assert.equal(validHumanPass.status, 'PASS');

  const validHumanFail = validateReviewerDecision(
    sampleRec.acceptanceId,
    {
      status: 'FAIL',
      reviewerIdentity: 'external-qa-lead@nbr-audit.org',
      provenance: 'Manual Chromium 131 inspection',
      expected: sampleRec.assertion.expectedResult,
      observed: 'Observed layout mismatch at 320px viewport',
      testedSha: 'fef9f60b',
      artifact: 'artifacts/independent-review/A-0001-fail.png',
      reviewedAt: '2026-12-03T10:05:00.000Z',
    },
    sampleRec.assertion.expectedResult,
    'fef9f60b587470e3c183d57380ed817e8e607093'
  );
  assert.equal(validHumanFail.status, 'FAIL');

  const mixedSummary = computeIndependentAcceptanceSummary([
    validHumanPass,
    validHumanFail,
    { status: 'UNVERIFIED' },
  ]);
  assert.equal(mixedSummary.independentAcceptanceVerifiedCount, 1);
  assert.equal(mixedSummary.independentAcceptanceFailedCount, 1);
  assert.equal(mixedSummary.independentAcceptanceUnverifiedCount, 1);
  assert.equal(mixedSummary.independentAcceptanceStatusLabel, '1/3 (1 FAIL, 1 UNVERIFIED)');

  const allVerifiedSummary = computeIndependentAcceptanceSummary([validHumanPass, validHumanPass]);
  assert.equal(allVerifiedSummary.independentAcceptanceStatusLabel, '2/2 VERIFIED');

  // Reject invalid reviewer inputs: AI/bot self-approval, stale SHA mismatch, weak/copied observed, synthetic/traversal artifact, duplicate JSON keys, SKIP/TODO tests
  assert.throws(
    () =>
      validateReviewerDecision(
        sampleRec.acceptanceId,
        { ...validHumanPass, reviewerIdentity: 'ChatGPT QA Bot' },
        sampleRec.assertion.expectedResult
      ),
    /independent human\/external reviewerIdentity/
  );
  assert.throws(
    () =>
      validateReviewerDecision(
        sampleRec.acceptanceId,
        { ...validHumanPass, observed: 'ok' },
        sampleRec.assertion.expectedResult
      ),
    /substantive observed result/
  );
  assert.throws(
    () =>
      validateReviewerDecision(
        sampleRec.acceptanceId,
        { ...validHumanPass, observed: sampleRec.assertion.expectedResult },
        sampleRec.assertion.expectedResult
      ),
    /Synthetic\/copied observed result/
  );
  assert.throws(
    () =>
      validateReviewerDecision(
        sampleRec.acceptanceId,
        { ...validHumanPass, testedSha: 'c01da393' },
        sampleRec.assertion.expectedResult,
        'fef9f60b587470e3c183d57380ed817e8e607093'
      ),
    /Stale reviewer testedSha/
  );
  assert.throws(
    () =>
      validateReviewerDecision(
        sampleRec.acceptanceId,
        { ...validHumanPass, artifact: '../escape/fake-shot.png' },
        sampleRec.assertion.expectedResult
      ),
    /Invalid or synthetic artifact path/
  );
  assert.throws(() => parseStrictJson('{"records":{"A":1,"A":2}}', 'dup-test'), /Duplicate JSON key 'A'/);

  const tapWithSkip = [
    '# sourceSha: 74ecadd6',
    `# sourceDigest: ${manifest.summary.sourceDigest}`,
    ...EXPECTED_TIMEZONES.flatMap((tz) => [
      `# timezone: ${tz}`,
      '# testFile: src/features/sample.test.tsx',
      tz === 'UTC' ? 'ok 1 - sample test # SKIP skipped in UTC' : 'ok 1 - sample test',
    ]),
  ].join('\n');
  const parsedSkipReport = parseTapOrJsonTestReport(tapWithSkip);
  assert.equal(parsedSkipReport.hasSkippedOrTodo, true);
  const evalSkip = evaluateUnitTestResults(
    [{ file: 'src/features/sample.test.tsx', testNames: ['sample test'] }],
    { testReport: parsedSkipReport, testFresh: true }
  );
  assert.equal(evalSkip[0].status, 'FAIL');

  for (const finding of manifest.auditFindings) {
    assert.ok(finding.mappedTests.unitTests.length > 0, `${finding.auditId} must map at least one unit test`);
    for (const ref of finding.mappedTests.unitTests) {
      assert.equal(fs.existsSync(path.resolve(root, ref.file)), true, `${finding.auditId} test file missing: ${ref.file}`);
    }
    assert.equal('status' in finding, false, `${finding.auditId} must not hardcode top-level status outside executedEvidence`);
    assert.equal(
      finding.mappedTests.browserScenarios.includes('A03-A13-A14-browser-gate'),
      false,
      `${finding.auditId} must use granular browser checkpoints rather than monolithic A03-A13-A14-browser-gate`
    );
  }

  // Granular A12 checkpoint parity: every checkpoint in manifest & generate-evidence-manifest.mjs must exist in ci-interactive-browser.cjs (and all requires dependencies must reference valid checkpoints)
  const browserScriptSrc = fs.readFileSync(path.resolve(root, 'scripts/ci-interactive-browser.cjs'), 'utf8');
  const declaredScenarios = [...browserScriptSrc.matchAll(/runScenario\('([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(declaredScenarios, BROWSER_SCENARIO_IDS, 'ci-interactive-browser.cjs runScenario IDs must match BROWSER_SCENARIO_IDS 1:1');
  for (const reqMatch of browserScriptSrc.matchAll(/requires:\s*\[([^\]]+)\]/g)) {
    const depIds = [...reqMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    for (const depId of depIds) {
      assert.ok(BROWSER_SCENARIO_IDS.includes(depId), `Unknown requires dependency '${depId}' in ci-interactive-browser.cjs`);
    }
  }
  assert.equal(manifest.summary.browserCheckpointCounts.total, BROWSER_SCENARIO_IDS.length);
  assert.equal(manifest.summary.allRequiredCheckpointsPassed, false);
  for (const rec of manifest.uiAcceptanceRecords as Array<{ acceptanceId: string; mappedTests: { browserScenarios: string[] } }>) {
    assert.equal(
      rec.mappedTests.browserScenarios.includes('A03-A13-A14-browser-gate'),
      false,
      `${rec.acceptanceId} must not depend on monolithic A03-A13-A14-browser-gate`
    );
    for (const scId of rec.mappedTests.browserScenarios) {
      assert.ok(BROWSER_SCENARIO_IDS.includes(scId), `${rec.acceptanceId} references unknown browser checkpoint '${scId}'`);
    }
  }

  // Granular A12 execution status isolation: one failed checkpoint marks only affected rows FAIL, preserves unrelated PASS rows, and keeps unreached/missing/stale rows UNVERIFIED
  const syntheticReports = {
    testFresh: true,
    browserFresh: true,
    scenarioMap: new Map([
      ['B01-forms-access-i18n-isolation', { id: 'B01-forms-access-i18n-isolation', status: 'FAIL', detail: 'Exact EN heading mismatch' }],
      ['B02-gift-tax-walkin', { id: 'B02-gift-tax-walkin', status: 'PASS', durationMs: 1200, consoleErrors: 0 }],
      ['B06-history-receipts', { id: 'B06-history-receipts', status: 'UNVERIFIED', detail: 'Unreached: prerequisite checkpoint(s) did not pass (B05-auth-otp-notices)' }],
    ]),
  };
  const passingUnits = [{ file: 'src/sample.test.tsx', testName: 'sample', status: 'PASS' }];
  const failedRowStatus = combineExecutionStatus(
    passingUnits,
    evaluateBrowserScenarioResults(['B01-forms-access-i18n-isolation'], syntheticReports),
    syntheticReports
  );
  const unrelatedPassRowStatus = combineExecutionStatus(
    passingUnits,
    evaluateBrowserScenarioResults(['B02-gift-tax-walkin'], syntheticReports),
    syntheticReports
  );
  const unreachedBlockedRowStatus = combineExecutionStatus(
    passingUnits,
    evaluateBrowserScenarioResults(['B06-history-receipts'], syntheticReports),
    syntheticReports
  );
  const missingCheckpointRowStatus = combineExecutionStatus(
    passingUnits,
    evaluateBrowserScenarioResults(['B07-beneficiaries-drafts-corrections'], syntheticReports),
    syntheticReports
  );
  const requiredFailedDepRowStatus = combineExecutionStatus(
    passingUnits,
    evaluateBrowserScenarioResults(['B01-forms-access-i18n-isolation', 'B02-gift-tax-walkin'], syntheticReports),
    syntheticReports
  );
  const incompleteCoverageRowStatus = combineExecutionStatus(
    passingUnits,
    evaluateBrowserScenarioResults(['B02-gift-tax-walkin', 'B06-history-receipts'], syntheticReports),
    syntheticReports
  );
  const staleBrowserReports = { ...syntheticReports, browserFresh: false };
  const stalePassRowStatus = combineExecutionStatus(
    passingUnits,
    evaluateBrowserScenarioResults(['B02-gift-tax-walkin'], staleBrowserReports),
    staleBrowserReports
  );

  assert.equal(failedRowStatus, 'FAIL');
  assert.equal(unrelatedPassRowStatus, 'PASS');
  assert.equal(unreachedBlockedRowStatus, 'UNVERIFIED');
  assert.equal(missingCheckpointRowStatus, 'UNVERIFIED');
  assert.equal(requiredFailedDepRowStatus, 'FAIL');
  assert.equal(incompleteCoverageRowStatus, 'UNVERIFIED');
  assert.equal(stalePassRowStatus, 'UNVERIFIED');

  // Slice 01: Prevent regression to silent modal omissions in ci-interactive-browser.cjs
  assert.equal(
    browserScriptSrc.includes('if (hasDialog)'),
    false,
    'B01 modal access check must not silently skip when dialog is missing'
  );
  assert.equal(
    browserScriptSrc.includes('if (await nestedCorrBtn.count())'),
    false,
    'B06 receipt correction dialog check must explicitly require Apply for Correction button'
  );

  // Slice 02: Mandatory exact-head A12 release evidence gate & workflow ordering
  const {
    evaluateReleaseEvidenceGate,
    PDF_PRINT_CHECK_IDS,
    VIEWPORT_MATRIX_CHECK_IDS,
    REQUIRED_14_VIEWPORTS,
    BATCH09_METADATA_FIELDS,
  } = await import('../../../scripts/generate-evidence-manifest.mjs');
  const workflowSrc = fs.readFileSync(path.resolve(root, '.github/workflows/citizen-pages.yml'), 'utf8');
  const evidenceUploadIdx = workflowSrc.indexOf('name: citizen-acceptance-evidence');
  const releaseGateIdx = workflowSrc.indexOf('Enforce mandatory exact-head A12 release evidence gate');
  const distUploadIdx = workflowSrc.indexOf('name: citizen-pages-dist');
  assert.ok(evidenceUploadIdx > 0, 'Workflow must upload citizen-acceptance-evidence artifact');
  assert.ok(releaseGateIdx > evidenceUploadIdx, 'Mandatory release gate must execute AFTER citizen-acceptance-evidence upload so failed runs preserve evidence');
  assert.ok(distUploadIdx > releaseGateIdx, 'Mandatory release gate must execute BEFORE citizen-pages-dist upload and deploy');
  const pagesUploadIdx = workflowSrc.indexOf('uses: actions/upload-pages-artifact@v3');
  const deployJobIdx = workflowSrc.indexOf('\n  deploy:\n');
  const readinessIdx = workflowSrc.indexOf('Verify github-pages artifact is indexed before deployment');
  const deployPagesIdx = workflowSrc.indexOf('uses: actions/deploy-pages@v4');
  assert.ok(pagesUploadIdx > releaseGateIdx && pagesUploadIdx < deployJobIdx, 'upload-pages-artifact must run in build job AFTER mandatory A12 release gate');
  assert.ok(readinessIdx > deployJobIdx && readinessIdx < deployPagesIdx, 'deploy job must verify github-pages artifact indexing before deploy-pages');
  assert.match(workflowSrc, /artifact_name:\s*github-pages/);
  assert.match(workflowSrc, /sha256sum -c evidence-SHA256SUMS/);
  assert.match(workflowSrc, /--verify-release-gate=/);
  assert.match(workflowSrc, /scripts\/ci-pdf-print-verification\.cjs/);
  assert.match(workflowSrc, /scripts\/ci-viewport-matrix\.cjs/);
  assert.match(workflowSrc, /--pdf-print-report=/);
  assert.match(workflowSrc, /--viewport-report=/);

  const syntheticSha = '0c2e4151ee782c0d696af322c0978111915d4f7d';
  const digest = manifest.summary.sourceDigest;

  // Committed unexecuted repo manifest MUST fail the mandatory release gate
  const unexecutedGate = evaluateReleaseEvidenceGate(manifest, {
    expectedSourceSha: syntheticSha,
    expectedSourceDigest: digest,
  });
  assert.equal(unexecutedGate.passed, false);
  assert.ok(unexecutedGate.failures.some((msg: string) => /executedRunMetadata/i.test(msg)));

  // Build complete synthetic passing CI-run manifest (preserving honest 0/813 UNVERIFIED independent acceptance)
  const buildPassingGateManifest = () => {
    const directMappedRows = manifest.summary.directRequirementAssertionCounts.directMappedRows;
    const legacyMappedRegressionRows = manifest.summary.directRequirementAssertionCounts.legacyMappedRegressionRows;
    return {
    ...manifest,
    summary: {
      ...manifest.summary,
      executedEvidenceCounts: { pass: 813, fail: 0, unverified: 0 },
      directRequirementAssertionCounts: {
        directMappedRows,
        legacyMappedRegressionRows,
        directPass: directMappedRows,
        directFail: 0,
        directUnverified: 0,
      },
      browserCheckpointCounts: { total: BROWSER_SCENARIO_IDS.length, pass: BROWSER_SCENARIO_IDS.length, fail: 0, unverified: 0 },
      pdfPrintCheckpointCounts: { total: PDF_PRINT_CHECK_IDS.length, pass: PDF_PRINT_CHECK_IDS.length, fail: 0, unverified: 0 },
      viewportMatrixCheckpointCounts: {
        totalChecks: VIEWPORT_MATRIX_CHECK_IDS.length,
        passChecks: VIEWPORT_MATRIX_CHECK_IDS.length,
        failChecks: 0,
        unverifiedChecks: 0,
        viewportsVerified: REQUIRED_14_VIEWPORTS.length,
      },
      allRequiredCheckpointsPassed: true,
      executedRunMetadata: {
        sourceSha: syntheticSha,
        sourceDigest: digest,
        ciRun: '47090203693',
        ciJob: 'build',
        generatedAt: '2026-12-03T11:00:00.000Z',
        testReportSourceSha: syntheticSha,
        testReportSourceDigest: digest,
        testReportFileScoped: true,
        testReportTimezoneScoped: true,
        browserReportSourceSha: syntheticSha,
        browserReportSourceDigest: digest,
        pdfPrintReportSourceSha: syntheticSha,
        pdfPrintReportSourceDigest: digest,
        viewportReportSourceSha: syntheticSha,
        viewportReportSourceDigest: digest,
        staleReasons: [],
      },
    },
    auditFindings: manifest.auditFindings.map((f: { executedEvidence: { unitTestResults: Array<Record<string, unknown>>; scenarioResults: Array<Record<string, unknown>> } }) => ({
      ...f,
      executedEvidence: {
        ...f.executedEvidence,
        status: 'PASS',
        sourceSha: syntheticSha,
        sourceDigest: digest,
        unitTestResults: f.executedEvidence.unitTestResults.map((u) => ({
          ...u,
          status: 'PASS',
          runs: EXPECTED_TIMEZONES.length,
          failures: 0,
          skippedOrTodo: 0,
          timezonesPassed: [...EXPECTED_TIMEZONES],
          missingTimezones: [],
        })),
        scenarioResults: f.executedEvidence.scenarioResults.map((s) => ({
          ...s,
          status: 'PASS',
          durationMs: 500,
          consoleErrors: 0,
        })),
      },
    })),
    uiAcceptanceRecords: manifest.uiAcceptanceRecords.map((rec: { evidenceResolutionMode: string; executedEvidence: { unitTestResults: Array<Record<string, unknown>>; browserResults: Array<Record<string, unknown>> } }) => ({
      ...rec,
      directRequirementAssertionStatus: rec.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION' ? 'PASS' : 'UNVERIFIED',
      testedSha: syntheticSha,
      executedEvidence: {
        ...rec.executedEvidence,
        status: 'PASS',
        sourceSha: syntheticSha,
        sourceDigest: digest,
        unitTestResults: rec.executedEvidence.unitTestResults.map((u) => ({
          ...u,
          status: 'PASS',
          runs: EXPECTED_TIMEZONES.length,
          failures: 0,
          skippedOrTodo: 0,
          timezonesPassed: [...EXPECTED_TIMEZONES],
          missingTimezones: [],
        })),
        browserResults: rec.executedEvidence.browserResults.map((b) => ({
          ...b,
          status: 'PASS',
          durationMs: 500,
          consoleErrors: 0,
        })),
      },
    })),
  };
  };

  const validGateManifest = buildPassingGateManifest();
  const validGate = evaluateReleaseEvidenceGate(validGateManifest, {
    expectedSourceSha: syntheticSha,
    expectedSourceDigest: digest,
  });
  assert.equal(validGate.passed, true, `Expected valid synthetic gate manifest to pass: ${validGate.failures.join('; ')}`);
  assert.equal(validGate.checks?.independentAcceptanceStatusLabel, manifest.summary.independentAcceptanceStatusLabel);
  assert.equal(validGate.checks?.pdfPrintChecksPassed, PDF_PRINT_CHECK_IDS.length);
  assert.equal(validGate.checks?.viewportsVerified, REQUIRED_14_VIEWPORTS.length);

  // Reject wrong sourceSha
  const wrongShaGate = evaluateReleaseEvidenceGate(validGateManifest, {
    expectedSourceSha: '681f605fde93352892317a6a31cde756acde1826',
    expectedSourceDigest: digest,
  });
  assert.equal(wrongShaGate.passed, false);
  assert.ok(wrongShaGate.failures.some((msg: string) => /sourceSha/i.test(msg)));

  // Reject wrong sourceDigest
  const wrongDigestGate = evaluateReleaseEvidenceGate(validGateManifest, {
    expectedSourceSha: syntheticSha,
    expectedSourceDigest: 'f'.repeat(64),
  });
  assert.equal(wrongDigestGate.passed, false);
  assert.ok(wrongDigestGate.failures.some((msg: string) => /sourceDigest/i.test(msg)));

  // Reject missing timezone on a mapped unit test
  const missingTzManifest = buildPassingGateManifest();
  missingTzManifest.uiAcceptanceRecords[0].executedEvidence.unitTestResults[0].timezonesPassed = EXPECTED_TIMEZONES.slice(0, 3);
  missingTzManifest.uiAcceptanceRecords[0].executedEvidence.unitTestResults[0].missingTimezones = ['America/New_York'];
  const missingTzGate = evaluateReleaseEvidenceGate(missingTzManifest, {
    expectedSourceSha: syntheticSha,
    expectedSourceDigest: digest,
  });
  assert.equal(missingTzGate.passed, false);
  assert.ok(missingTzGate.failures.some((msg: string) => /4 required timezones/i.test(msg)));

  // Reject < total passing browser checkpoints
  const missingCheckpointManifest = buildPassingGateManifest();
  missingCheckpointManifest.summary.browserCheckpointCounts = {
    total: BROWSER_SCENARIO_IDS.length,
    pass: BROWSER_SCENARIO_IDS.length - 1,
    fail: 0,
    unverified: 1,
  };
  const missingCheckpointGate = evaluateReleaseEvidenceGate(missingCheckpointManifest, {
    expectedSourceSha: syntheticSha,
    expectedSourceDigest: digest,
  });
  assert.equal(missingCheckpointGate.passed, false);
  assert.ok(missingCheckpointGate.failures.some((msg: string) => /Browser checkpoints/i.test(msg)));

  // Reject staleReasons
  const staleManifest = buildPassingGateManifest();
  staleManifest.summary.executedRunMetadata.staleReasons = ['browser_report_digest_mismatch'];
  const staleGate = evaluateReleaseEvidenceGate(staleManifest, {
    expectedSourceSha: syntheticSha,
    expectedSourceDigest: digest,
  });
  assert.equal(staleGate.passed, false);
  assert.ok(staleGate.failures.some((msg: string) => /Stale or incomplete/i.test(msg)));

  // Reject allRequiredCheckpointsPassed = false
  const flagFalseManifest = buildPassingGateManifest();
  flagFalseManifest.summary.allRequiredCheckpointsPassed = false;
  const flagFalseGate = evaluateReleaseEvidenceGate(flagFalseManifest, {
    expectedSourceSha: syntheticSha,
    expectedSourceDigest: digest,
  });
  assert.equal(flagFalseGate.passed, false);
  assert.ok(flagFalseGate.failures.some((msg: string) => /allRequiredCheckpointsPassed/i.test(msg)));

  // Reject incomplete PDF/Print or 14-viewport reports
  const missingPdfManifest = buildPassingGateManifest();
  missingPdfManifest.summary.pdfPrintCheckpointCounts = { total: PDF_PRINT_CHECK_IDS.length, pass: PDF_PRINT_CHECK_IDS.length - 1, fail: 0, unverified: 1 };
  const missingPdfGate = evaluateReleaseEvidenceGate(missingPdfManifest, {
    expectedSourceSha: syntheticSha,
    expectedSourceDigest: digest,
  });
  assert.equal(missingPdfGate.passed, false);
  assert.ok(missingPdfGate.failures.some((msg: string) => /PDF\/Print/i.test(msg)));

  const missingVpManifest = buildPassingGateManifest();
  missingVpManifest.summary.viewportMatrixCheckpointCounts = { ...missingVpManifest.summary.viewportMatrixCheckpointCounts, viewportsVerified: 12 };
  const missingVpGate = evaluateReleaseEvidenceGate(missingVpManifest, {
    expectedSourceSha: syntheticSha,
    expectedSourceDigest: digest,
  });
  assert.equal(missingVpGate.passed, false);
  assert.ok(missingVpGate.failures.some((msg: string) => /Viewport matrix/i.test(msg)));

  // Phase 2 Execution 02 Slice 01 & 02: Single semantic token registry parity and A12 acceptance mapping integrity
  for (const mode of ['light', 'dark'] as const) {
    const palette = CITIZEN_SEMANTIC_PALETTE[mode];
    const brand = CITIZEN_SEMANTIC_PALETTE.brand;
    const themeColors = getThemeColors(mode);
    const cssVars = getCitizenCssVariables(mode);
    assert.equal(themeColors.brand.main, brand.main);
    assert.equal(themeColors.brand.hover, brand.hover);
    assert.equal(themeColors.brand.active, brand.active);
    assert.equal(themeColors.brand.dark, brand.dark);
    assert.equal(themeColors.brand.light, brand.light);
    assert.equal(themeColors.surface.background, palette.bg);
    assert.equal(themeColors.surface.paper, palette.surface);
    assert.equal(themeColors.surface.subtle, palette.surfaceSubtle);
    assert.equal(themeColors.border.default, palette.border);
    assert.equal(themeColors.text.primary, palette.text);
    assert.equal(themeColors.text.secondary, palette.muted);
    assert.equal(cssVars['--citizen-bg'], palette.bg);
    assert.equal(cssVars['--citizen-surface'], palette.surface);
    assert.equal(cssVars['--citizen-surface-subtle'], palette.surfaceSubtle);
    assert.equal(cssVars['--citizen-border'], palette.border);
    assert.equal(cssVars['--citizen-text'], palette.text);
    assert.equal(cssVars['--citizen-muted'], palette.muted);
    assert.equal(cssVars['--radius-control'], `${MODAL_TOKENS.controlRadius}px`);
    assert.equal(cssVars['--radius-card'], `${MODAL_TOKENS.cardRadius}px`);
    assert.equal(cssVars['--radius-modal'], `${MODAL_TOKENS.modalRadius}px`);
  }

  const byId = new Map<string, Record<string, unknown>>(
    manifest.uiAcceptanceRecords.map((rec: Record<string, unknown>) => [String(rec.acceptanceId), rec])
  );

  type CanonicalMappedTests = {
    testSuites: Array<{ file: string; testNames: string[] }>;
    browserScenarios: string[];
  };
  type CanonicalAcceptanceRecord = {
    acceptanceId: string;
    parentId: string;
    slice: string;
    matchedBehavior: string;
    evidenceResolutionMode: string;
    directRequirementAssertionStatus: string;
    assertion: { condition: string; expectedResult: string };
    mappedTests: CanonicalMappedTests;
  };

  const assertCanonicalMappedTests = (raw: unknown, acceptanceId: string): CanonicalMappedTests => {
    assert.ok(
      raw && typeof raw === 'object',
      `${acceptanceId}: mappedTests must be an object conforming to the canonical manifest schema`
    );
    const mt = raw as Record<string, unknown>;
    assert.equal(
      'unitTests' in mt,
      false,
      `${acceptanceId}: mappedTests must use canonical 'testSuites' field rather than deprecated 'unitTests'`
    );
    assert.ok(
      Array.isArray(mt.testSuites) && mt.testSuites.length > 0,
      `${acceptanceId}: mappedTests.testSuites must be a non-empty array of suite references`
    );
    for (const [idx, suite] of mt.testSuites.entries()) {
      assert.ok(
        suite && typeof suite === 'object' && typeof (suite as Record<string, unknown>).file === 'string' && ((suite as Record<string, unknown>).file as string).length > 0,
        `${acceptanceId}: mappedTests.testSuites[${idx}].file must be a non-empty string`
      );
      const testNames = (suite as Record<string, unknown>).testNames;
      assert.ok(
        Array.isArray(testNames) && testNames.length > 0 && testNames.every((n) => typeof n === 'string' && n.trim().length > 0),
        `${acceptanceId}: mappedTests.testSuites[${idx}].testNames must be a non-empty string array`
      );
    }
    assert.ok(
      Array.isArray(mt.browserScenarios),
      `${acceptanceId}: mappedTests.browserScenarios must be an array`
    );
    return mt as CanonicalMappedTests;
  };

  const assertDirectRow = (
    acceptanceId: string,
    expectedBehavior: string,
    expectedFile: string,
    expectedTestFragment: string,
    expectedBrowserScenarios: readonly string[]
  ) => {
    const rec = byId.get(acceptanceId) as CanonicalAcceptanceRecord | undefined;
    assert.ok(rec, `${acceptanceId} must exist in uiAcceptanceRecords`);
    const mapped = assertCanonicalMappedTests(rec.mappedTests, acceptanceId);
    assert.equal(rec.matchedBehavior, expectedBehavior, `${acceptanceId}: unexpected matchedBehavior`);
    assert.equal(rec.evidenceResolutionMode, 'DIRECT_REQUIREMENT_ASSERTION', `${acceptanceId}: must be DIRECT_REQUIREMENT_ASSERTION`);
    assert.equal(mapped.testSuites[0].file, expectedFile, `${acceptanceId}: first mapped suite must be ${expectedFile}`);
    assert.ok(
      mapped.testSuites[0].testNames.some((n) => n.includes(expectedTestFragment)),
      `${acceptanceId}: first mapped suite must include test matching '${expectedTestFragment}'`
    );
    for (const scenario of expectedBrowserScenarios) {
      assert.ok(
        mapped.browserScenarios.includes(scenario),
        `${acceptanceId}: mappedTests.browserScenarios must include '${scenario}'`
      );
    }
  };

  const {
    EXPLICIT_DIRECT_REQUIREMENT_REGISTRY,
    validateDirectRequirementRegistry,
  } = await import('../../../scripts/requirement-assertion-registry.mjs');
  const { resolveAcceptanceEvidence } = await import('../../../scripts/generate-evidence-manifest.mjs');

  for (const id of ['F-001-T01', 'F-001-T02', 'F-001-T03']) {
    const rec = byId.get(id) as CanonicalAcceptanceRecord | undefined;
    assert.ok(rec, `${id} must exist in uiAcceptanceRecords`);
    const mapped = assertCanonicalMappedTests(rec.mappedTests, id);
    assert.equal(rec.evidenceResolutionMode, 'DIRECT_REQUIREMENT_ASSERTION', `${id} must be DIRECT_REQUIREMENT_ASSERTION`);
    assert.equal(mapped.testSuites[0].file, 'src/features/home/home.test.tsx', `${id} must resolve to home.test.tsx, not ACC-HELP-01`);
    assert.equal(
      mapped.testSuites.some((s) => s.testNames.some((n) => n.startsWith('ACC-HELP-01'))),
      false,
      `${id} must never map to ACC-HELP-01`
    );
  }
  const accHelpSrc = fs.readFileSync(path.resolve(root, 'src/features/acceptance/acceptanceHomeNavigationGuidance.test.tsx'), 'utf8');
  const accHelpSection = accHelpSrc.slice(accHelpSrc.indexOf('ACC-HELP-01:'));
  for (const id of ['F-001-T01', 'F-001-T02', 'F-001-T03']) {
    assert.equal(accHelpSection.includes(id), false, `ACC-HELP-01 must no longer list ${id}`);
  }

  for (const id of ['US-001-T01', 'US-001-T02', 'US-001-T03']) {
    const behavior = id === 'US-001-T03' ? 'walkin-return-claim-recovery' : 'walkin-return-claim-combined-certificate';
    assertDirectRow(id, behavior, 'src/features/payments/payments.test.tsx', `${id}:`, ['B04-all-tax-walkin', 'B08-ledger-profile-certificates']);
  }
  for (const id of ['US-002-T01', 'US-002-T02', 'US-002-T03']) {
    const behavior = id === 'US-002-T01'
      ? 'other-tax-combined-allocations-validation'
      : id === 'US-002-T02'
        ? 'other-tax-duplicate-and-return-rejection'
        : 'other-tax-idempotent-retry';
    assertDirectRow(
      id,
      behavior,
      'src/features/payments/payments.test.tsx',
      `${id}:`,
      id === 'US-002-T01' ? ['B04-all-tax-walkin', 'B06-history-receipts'] : ['B04-all-tax-walkin']
    );
  }
  assertDirectRow('US-005-T01', 'exclusive-tax-with-return-rules', 'src/features/payments/payments.test.tsx', 'US-005-T01:', ['B04-all-tax-walkin']);
  assertDirectRow('US-005-T02', 'exclusive-tax-with-return-rules', 'src/features/payments/payments.test.tsx', 'US-005-T02:', ['B04-all-tax-walkin']);
  assertDirectRow('US-005-T03', 'exclusive-tax-with-return-recovery', 'src/features/payments/payments.test.tsx', 'US-005-T03:', ['B04-all-tax-walkin']);
  for (const [id, behavior, scenarios] of [
    ['US-168-T01', 'walkin-optional-payer-tin-claim', ['B04-all-tax-walkin', 'B08-ledger-profile-certificates']],
    ['US-168-T02', 'walkin-optional-payer-tin-negative', ['B04-all-tax-walkin']],
    ['US-168-T03', 'walkin-optional-payer-tin-recovery', ['B04-all-tax-walkin', 'B08-ledger-profile-certificates']],
    ['F-167-T01', 'walkin-optional-payer-tin-claim', ['B04-all-tax-walkin', 'B08-ledger-profile-certificates']],
    ['F-167-T02', 'walkin-optional-payer-tin-negative', ['B04-all-tax-walkin']],
    ['F-167-T03', 'walkin-optional-payer-tin-recovery', ['B04-all-tax-walkin', 'B08-ledger-profile-certificates']],
  ] as const) {
    assertDirectRow(id, behavior, 'src/features/payments/payments.test.tsx', 'US-168-', scenarios);
  }

  // Unresolved cross-system scope conflicts stay MAPPED_REGRESSION_SUITE (never promoted)
  for (const id of ['F-003-T01', 'F-003-T02', 'F-003-T03']) {
    const rec = byId.get(id) as CanonicalAcceptanceRecord | undefined;
    assert.ok(rec, `${id} must exist in uiAcceptanceRecords`);
    assert.equal(rec.evidenceResolutionMode, 'MAPPED_REGRESSION_SUITE', `${id} must remain MAPPED_REGRESSION_SUITE`);
    assert.equal(rec.directRequirementAssertionStatus, 'UNVERIFIED', `${id} must remain directRequirementAssertionStatus UNVERIFIED`);
  }

  let directCount = 0;
  let mappedRegressionCount = 0;
  for (const rec of manifest.uiAcceptanceRecords as CanonicalAcceptanceRecord[]) {
    const mapped = assertCanonicalMappedTests(rec.mappedTests, rec.acceptanceId);
    const suiteFiles = mapped.testSuites.map((s) => s.file);
    if (suiteFiles.includes('src/features/gift-tax/giftTax.test.tsx')) {
      assert.match(
        `${rec.assertion.condition} ${rec.assertion.expectedResult}`,
        /gift tax|1990|section 3|6\(1\)|20,000|father|mother|child|brother|sister/i,
        `${rec.acceptanceId} (${rec.parentId}, slice ${rec.slice}) must not map to giftTax.test.tsx unless it is a Gift Tax requirement`
      );
    }
    if (['US-001', 'F-011', 'F-016', 'US-074', 'F-167', 'US-168'].includes(rec.parentId)) {
      assert.notEqual(
        rec.matchedBehavior,
        'account-isolation-masking',
        `${rec.acceptanceId} (${rec.parentId}) must not be routed to account-isolation-masking`
      );
    }
    assert.ok(
      ['DIRECT_REQUIREMENT_ASSERTION', 'MAPPED_REGRESSION_SUITE'].includes(rec.evidenceResolutionMode),
      `${rec.acceptanceId} must record evidenceResolutionMode`
    );
    if (rec.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION') {
      directCount += 1;
      assert.ok(
        EXPLICIT_DIRECT_REQUIREMENT_REGISTRY.has(rec.acceptanceId),
        `${rec.acceptanceId} is marked DIRECT_REQUIREMENT_ASSERTION without an entry in EXPLICIT_DIRECT_REQUIREMENT_REGISTRY`
      );
    } else {
      mappedRegressionCount += 1;
      assert.equal(
        rec.directRequirementAssertionStatus,
        'UNVERIFIED',
        `${rec.acceptanceId} mapped regression row must keep directRequirementAssertionStatus UNVERIFIED`
      );
    }

    const rawRec = rec as unknown as Record<string, unknown>;
    for (const field of BATCH09_METADATA_FIELDS) {
      assert.ok(field in rawRec, `${rec.acceptanceId} must expose Batch 09 metadata field '${field}'`);
      if (field === 'testedSha') {
        assert.equal(rawRec.testedSha, null, `${rec.acceptanceId}: committed static manifest must keep testedSha=null`);
      } else {
        const val = String(rawRec[field] || '').trim();
        assert.ok(val.length > 0, `${rec.acceptanceId}: Batch 09 field '${field}' must be non-empty`);
      }
    }
    assert.notEqual(
      String(rawRec.observedResult).trim().toLowerCase(),
      rec.assertion.expectedResult.trim().toLowerCase(),
      `${rec.acceptanceId}: observedResult must not duplicate expectedResult verbatim`
    );
  }
  assert.ok(directCount > 0, 'At least one explicitly validated requirement assertion must exist');
  assert.equal(directCount, EXPLICIT_DIRECT_REQUIREMENT_REGISTRY.size, 'directCount must equal validated explicit registry size (no regex auto-promotion)');
  assert.equal(directCount + mappedRegressionCount, 813, 'All 813 UI acceptance rows must be accounted for');
  assert.equal(manifest.summary.directRequirementAssertionCounts.directMappedRows, directCount);
  assert.equal(manifest.summary.directRequirementAssertionCounts.legacyMappedRegressionRows, mappedRegressionCount);

  // R2 Negative Tests: regex alone cannot promote, registry rejects coarse/mismatched/missing rationale, TAP parser catches nested/duplicate/incomplete plans, gate blocks forged direct promotion
  const accHomeFallback = resolveAcceptanceEvidence(
    { acceptanceId: 'F-002-T01', parentId: 'F-002', type: 'POSITIVE', condition: 'Open user guides', expectedResult: 'Guides render cleanly' },
    new Map(),
    new Map(),
    new Map()
  );
  assert.equal(accHomeFallback.evidenceResolutionMode, 'MAPPED_REGRESSION_SUITE', 'Unregistered acceptance row must stay MAPPED_REGRESSION_SUITE even when referenced in acceptance/*.test.tsx');

  const sampleDirectEntry = EXPLICIT_DIRECT_REQUIREMENT_REGISTRY.get('F-001-T01')!;
  const csvRowMap = new Map([['F-001-T01', { status: 'VERIFIED_UI_PROTOTYPE', condition: sampleDirectEntry.condition, expectedResult: sampleDirectEntry.expectedResult }]]);
  assert.throws(
    () =>
      validateDirectRequirementRegistry(
        new Map([['F-001-T01', { ...sampleDirectEntry, testFile: 'src/features/acceptance/acceptanceHomeNavigationGuidance.test.tsx', assertionKey: 'ACC-HELP-01: fake loop' }]]),
        csvRowMap,
        root
      ),
    /coarse multi-row ACC-\*/
  );
  assert.throws(
    () => validateDirectRequirementRegistry(new Map([['F-001-T01', { ...sampleDirectEntry, rationale: 'short' }]]), csvRowMap, root),
    /substantive rationale/
  );
  assert.throws(
    () => validateDirectRequirementRegistry(new Map([['F-001-T01', { ...sampleDirectEntry, expectedResult: 'Tampered expected result' }]]), csvRowMap, root),
    /expectedResult mismatch/
  );

  // TAP hardened parser negative cases: nested failure, nested SKIP, duplicate title in same TZ, incomplete TAP plan, Bail out!
  const nestedFailTap = [
    `# sourceSha: ${syntheticSha}`,
    `# sourceDigest: ${digest}`,
    ...EXPECTED_TIMEZONES.flatMap((tz) => [
      `# timezone: ${tz}`,
      '# testFile: src/features/sample.test.tsx',
      'TAP version 13',
      ...(tz === 'UTC'
        ? [
            '    # Subtest: inner nested check',
            '    not ok 1 - nested assertion fails inside parent',
            'ok 1 - parent case',
          ]
        : ['ok 1 - parent case']),
      '1..1',
    ]),
  ].join('\n');
  const parsedNestedFail = parseTapOrJsonTestReport(nestedFailTap);
  assert.equal(parsedNestedFail.hasNestedFailures, true);
  assert.equal(
    evaluateUnitTestResults([{ file: 'src/features/sample.test.tsx', testNames: ['parent case'] }], { testReport: parsedNestedFail, testFresh: true })[0].status,
    'FAIL'
  );

  const dupTitleTap = [
    `# sourceSha: ${syntheticSha}`,
    `# sourceDigest: ${digest}`,
    ...EXPECTED_TIMEZONES.flatMap((tz) => [
      `# timezone: ${tz}`,
      '# testFile: src/features/sample.test.tsx',
      'ok 1 - duplicate case title',
      ...(tz === 'UTC' ? ['ok 2 - duplicate case title', '1..2'] : ['1..1']),
    ]),
  ].join('\n');
  const parsedDupTitle = parseTapOrJsonTestReport(dupTitleTap);
  assert.equal(parsedDupTitle.hasDuplicateTestTitles, true);
  assert.equal(
    evaluateUnitTestResults([{ file: 'src/features/sample.test.tsx', testNames: ['duplicate case title'] }], { testReport: parsedDupTitle, testFresh: true })[0].status,
    'FAIL'
  );

  const incompletePlanTap = [
    `# sourceSha: ${syntheticSha}`,
    `# sourceDigest: ${digest}`,
    '# timezone: UTC',
    '# testFile: src/features/sample.test.tsx',
    'ok 1 - only one result ran',
    '1..3',
  ].join('\n');
  const parsedIncompletePlan = parseTapOrJsonTestReport(incompletePlanTap);
  assert.equal(parsedIncompletePlan.hasIncompleteTapPlan, true);
  assert.equal(
    parseTapOrJsonTestReport('TAP version 13\nBail out! Crashed mid-suite\n').hasBailOut,
    true
  );

  // Release gate must reject promoted MAPPED_REGRESSION_SUITE rows and directCount mismatches
  const promotedRegressionManifest = buildPassingGateManifest();
  const regressionIdx = promotedRegressionManifest.uiAcceptanceRecords.findIndex(
    (r: { evidenceResolutionMode: string }) => r.evidenceResolutionMode === 'MAPPED_REGRESSION_SUITE'
  );
  assert.ok(regressionIdx >= 0);
  promotedRegressionManifest.uiAcceptanceRecords[regressionIdx] = {
    ...promotedRegressionManifest.uiAcceptanceRecords[regressionIdx],
    directRequirementAssertionStatus: 'PASS',
  };
  const promotedGate = evaluateReleaseEvidenceGate(promotedRegressionManifest, { expectedSourceSha: syntheticSha, expectedSourceDigest: digest });
  assert.equal(promotedGate.passed, false);
  assert.ok(promotedGate.failures.some((msg: string) => /illegally claimed verified directRequirementAssertionStatus/i.test(msg)));

  const forgedDirectCountManifest = buildPassingGateManifest();
  forgedDirectCountManifest.summary.directRequirementAssertionCounts.directMappedRows = 813;
  const forgedDirectCountGate = evaluateReleaseEvidenceGate(forgedDirectCountManifest, { expectedSourceSha: syntheticSha, expectedSourceDigest: digest });
  assert.equal(forgedDirectCountGate.passed, false);
  assert.ok(forgedDirectCountGate.failures.some((msg: string) => /Direct requirement registry invariant failed/i.test(msg)));

  assert.equal(
    browserScriptSrc.includes('if (await allocSelect.count())'),
    false,
    'B07 Combined Payment Allocation control check must not be conditionally skipped'
  );

  // Deterministic test-discovery coverage: every src/**/*.test.{ts,tsx} must be registered in package.json scripts.test
  const pkgJson = JSON.parse(fs.readFileSync(path.resolve(root, 'package.json'), 'utf8'));
  const registeredTests = new Set(String(pkgJson.scripts?.test || '').match(/src\/[^\s]+\.test\.(?:tsx|ts)/g) || []);
  const walkAllTests = (dir: string, acc: string[] = []): string[] => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkAllTests(full, acc);
      else if (/\.test\.(ts|tsx)$/.test(entry.name)) acc.push(path.relative(root, full).replace(/\\/g, '/'));
    }
    return acc;
  };
  const discoveredTests = walkAllTests(path.resolve(root, 'src')).sort();
  assert.deepEqual(
    discoveredTests.filter((f) => !registeredTests.has(f)),
    [],
    'Every discovered src/**/*.test.{ts,tsx} file must be registered in package.json scripts.test'
  );
});

test('R1: Deterministic release-prepare guards reject stale manifest, unregistered tests, and omitted digest/release files', async () => {
  const { checkTestRegistration, verifyCleanCheckoutEquivalence } = await import('../../../scripts/release-prepare.mjs');
  const { computeSourceDigest } = await import('../../../scripts/generate-evidence-manifest.mjs');
  const pkgJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
  assert.equal(pkgJson.scripts?.['release:prepare'], 'node scripts/release-prepare.mjs');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-r1-negative-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'src/features/demo'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'scripts'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, '.github/workflows'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'docs/requirements'), { recursive: true });

    fs.writeFileSync(path.join(tmpDir, 'src/features/demo/demo.test.tsx'), 'export const ok = true;\n', 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'src/features/demo/unregistered.test.tsx'), 'export const orphan = true;\n', 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({
      scripts: { test: 'tsx --test src/features/demo/demo.test.tsx' },
    }), 'utf8');

    assert.throws(
      () => checkTestRegistration(tmpDir),
      /Unregistered test file\(s\) missing from package\.json scripts\.test: src\/features\/demo\/unregistered\.test\.tsx/
    );

    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({
      scripts: { test: 'tsx --test src/features/demo/demo.test.tsx src/features/demo/unregistered.test.tsx' },
    }), 'utf8');
    assert.deepEqual(checkTestRegistration(tmpDir), [
      'src/features/demo/demo.test.tsx',
      'src/features/demo/unregistered.test.tsx',
    ]);

    // Stale manifest + omitted required release file rejection
    fs.writeFileSync(path.join(tmpDir, 'bun.lock'), '{}\n', 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'scripts/requirement-assertion-registry.mjs'), 'export {};\n', 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'scripts/generate-evidence-manifest.mjs'), 'export {};\n', 'utf8');
    fs.writeFileSync(path.join(tmpDir, '.github/workflows/citizen-pages.yml'), 'name: CI\n', 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'docs/requirements/independent-review.json'), '{"decisions":{}}\n', 'utf8');

    const digestV1 = computeSourceDigest(tmpDir);
    fs.writeFileSync(
      path.join(tmpDir, 'docs/requirements/evidence-manifest.json'),
      JSON.stringify({ summary: { sourceDigest: digestV1, executedRunMetadata: null } }),
      'utf8'
    );

    // Mutate digest-bearing registry script -> committed static manifest becomes stale
    fs.writeFileSync(path.join(tmpDir, 'scripts/requirement-assertion-registry.mjs'), 'export const v = 2;\n', 'utf8');
    assert.throws(
      () => verifyCleanCheckoutEquivalence(tmpDir, { checkGitTracked: false }),
      /Static manifest sourceDigest mismatch/
    );

    // Update manifest digest, then omit required bun.lock -> fails omitted file check
    const digestV2 = computeSourceDigest(tmpDir);
    fs.writeFileSync(
      path.join(tmpDir, 'docs/requirements/evidence-manifest.json'),
      JSON.stringify({ summary: { sourceDigest: digestV2, executedRunMetadata: null } }),
      'utf8'
    );
    fs.rmSync(path.join(tmpDir, 'bun.lock'));
    assert.throws(
      () => verifyCleanCheckoutEquivalence(tmpDir, { checkGitTracked: false }),
      /Required release file missing on disk: bun\.lock/
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('R1: Git-backed release-prepare verifies staged index, committed HEAD, and exact per-file inventory diffs', async () => {
  const { execFileSync } = await import('node:child_process');
  const { verifyCleanCheckoutEquivalence } = await import('../../../scripts/release-prepare.mjs');
  const {
    computeSourceDigestDetails,
    diffSourceDigestInventories,
    formatDigestInventoryDiff,
  } = await import('../../../scripts/generate-evidence-manifest.mjs');

  const tmpGit = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-r1-git-'));
  try {
    execFileSync('git', ['init'], { cwd: tmpGit, stdio: 'ignore' });
    execFileSync('git', ['config', 'user.email', 'release@example.com'], { cwd: tmpGit, stdio: 'ignore' });
    execFileSync('git', ['config', 'user.name', 'Release Test'], { cwd: tmpGit, stdio: 'ignore' });

    fs.mkdirSync(path.join(tmpGit, 'src/demo'), { recursive: true });
    fs.mkdirSync(path.join(tmpGit, 'scripts'), { recursive: true });
    fs.mkdirSync(path.join(tmpGit, '.github/workflows'), { recursive: true });
    fs.mkdirSync(path.join(tmpGit, 'docs/requirements'), { recursive: true });

    fs.writeFileSync(path.join(tmpGit, 'src/demo/a.ts'), 'export const a = 1;\n', 'utf8');
    fs.writeFileSync(path.join(tmpGit, 'bun.lock'), '{"lockfileVersion":0}\n', 'utf8');
    fs.writeFileSync(path.join(tmpGit, 'scripts/requirement-assertion-registry.mjs'), 'export {};\n', 'utf8');
    fs.writeFileSync(path.join(tmpGit, 'scripts/generate-evidence-manifest.mjs'), 'export {};\n', 'utf8');
    fs.writeFileSync(path.join(tmpGit, '.github/workflows/citizen-pages.yml'), 'name: CI\n', 'utf8');
    fs.writeFileSync(path.join(tmpGit, 'docs/requirements/independent-review.json'), '{"decisions":{}}\n', 'utf8');

    const detailsV1 = computeSourceDigestDetails(tmpGit);
    fs.writeFileSync(
      path.join(tmpGit, 'docs/requirements/evidence-manifest.json'),
      JSON.stringify({
        sourceDigestInventory: detailsV1.files,
        summary: { sourceDigest: detailsV1.sourceDigest, executedRunMetadata: null },
      }),
      'utf8'
    );

    execFileSync('git', ['add', '.'], { cwd: tmpGit, stdio: 'ignore' });
    execFileSync('git', ['commit', '-m', 'Initial clean release tree'], { cwd: tmpGit, stdio: 'ignore' });

    const cleanResult = verifyCleanCheckoutEquivalence(tmpGit);
    assert.equal(cleanResult.ok, true);
    assert.equal(cleanResult.gitChecked, true);
    assert.equal(cleanResult.stagedVerified, true);
    assert.equal(cleanResult.headVerified, true);

    // Mutate bun.lock and update manifest on disk WITHOUT staging -> fails staged index drift with bun.lock named
    fs.writeFileSync(path.join(tmpGit, 'bun.lock'), '{"lockfileVersion":0,"modified":true}\n', 'utf8');
    const detailsV2 = computeSourceDigestDetails(tmpGit);
    const invDiff = diffSourceDigestInventories(detailsV1.files, detailsV2.files);
    assert.equal(invDiff.identical, false);
    assert.match(formatDigestInventoryDiff(invDiff), /changed=\[bun\.lock/);

    fs.writeFileSync(
      path.join(tmpGit, 'docs/requirements/evidence-manifest.json'),
      JSON.stringify({
        sourceDigestInventory: detailsV2.files,
        summary: { sourceDigest: detailsV2.sourceDigest, executedRunMetadata: null },
      }),
      'utf8'
    );
    assert.throws(
      () => verifyCleanCheckoutEquivalence(tmpGit),
      /Git staged index differs from working tree source digest.*bun\.lock/
    );

    // Stage bun.lock & manifest WITHOUT committing -> fails committed HEAD drift with bun.lock named
    execFileSync('git', ['add', 'bun.lock', 'docs/requirements/evidence-manifest.json'], { cwd: tmpGit, stdio: 'ignore' });
    assert.throws(
      () => verifyCleanCheckoutEquivalence(tmpGit),
      /Git committed HEAD differs from working tree source digest.*bun\.lock/
    );

    // Commit -> passes again
    execFileSync('git', ['commit', '-m', 'Commit bun.lock and manifest'], { cwd: tmpGit, stdio: 'ignore' });
    const afterCommit = verifyCleanCheckoutEquivalence(tmpGit);
    assert.equal(afterCommit.stagedVerified, true);
    assert.equal(afterCommit.headVerified, true);
  } finally {
    fs.rmSync(tmpGit, { recursive: true, force: true });
  }
});

test('Execution 16: Gift semantic tokens, unlayered MuiButtonBase card/metric CSS rules, and AppCardButton surface="card" contract', () => {
  const root = process.cwd();
  const tokensJson = JSON.parse(
    fs.readFileSync(path.resolve(root, 'src/design-system/theme/designTokens.json'), 'utf8')
  );
  for (const mode of ['light', 'dark'] as const) {
    const palette = tokensJson.palette[mode];
    assert.ok(palette.gift, `Missing palette.${mode}.gift`);
    assert.ok(palette.giftDark, `Missing palette.${mode}.giftDark`);
    assert.ok(palette.giftLight, `Missing palette.${mode}.giftLight`);
    assert.ok(palette.giftBorder, `Missing palette.${mode}.giftBorder`);
  }

  const indexCss = fs.readFileSync(path.resolve(root, 'src/index.css'), 'utf8');
  for (const varName of ['--citizen-gift', '--citizen-gift-dark', '--citizen-gift-light', '--citizen-gift-border']) {
    assert.match(indexCss, new RegExp(`${varName}:`), `Missing ${varName} in src/index.css`);
  }

  // Unlayered .taxpay-card-flat.MuiButtonBase-root and .taxpay-summary-metric.MuiButtonBase-root must appear outside @layer
  const cardMuiIdx = indexCss.indexOf('.taxpay-card-flat.MuiButtonBase-root');
  const metricMuiIdx = indexCss.indexOf('.taxpay-summary-metric.MuiButtonBase-root');
  const layerComponentsIdx = indexCss.indexOf('@layer components');
  assert.ok(cardMuiIdx > layerComponentsIdx, 'Expected .taxpay-card-flat.MuiButtonBase-root unlayered after @layer components');
  assert.ok(metricMuiIdx > layerComponentsIdx, 'Expected .taxpay-summary-metric.MuiButtonBase-root unlayered after @layer components');

  const unstyledHtml = renderWithTheme(
    <AppCardButton>
      <span>Unstyled card</span>
    </AppCardButton>,
    'light'
  );
  const cardHtml = renderWithTheme(
    <AppCardButton surface="card">
      <span>Surface card</span>
    </AppCardButton>,
    'light'
  );
  assert.doesNotMatch(unstyledHtml, /--taxpay-radius-card/);
  assert.match(cardHtml, /--taxpay-radius-card/);
  assert.match(cardHtml, /--citizen-surface/);
});


