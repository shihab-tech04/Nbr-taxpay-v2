import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const TOKENS_START_MARKER =
  '/* @design-tokens:start (generated from src/design-system/theme/designTokens.json — do not edit manually) */';
export const TOKENS_END_MARKER = '/* @design-tokens:end */';

export function loadDesignTokensRegistry(rootDir = process.cwd()) {
  const registryPath = path.join(rootDir, 'src/design-system/theme/designTokens.json');
  return JSON.parse(fs.readFileSync(registryPath, 'utf8'));
}

export function buildDesignTokensCss(tokens = loadDesignTokensRegistry()) {
  const { brand, status, light, dark } = tokens.palette;
  const { controlRadius, cardRadius, modalRadius, mobileSheetTopRadius, shadows, zIndex } = tokens.shape;
  const { fontFamily, fontFamilyBn, cssResponsive } = tokens.typography;

  return [
    TOKENS_START_MARKER,
    '@theme static {',
    `  --color-taxpay-primary: ${brand.main};`,
    `  --color-taxpay-dark: ${brand.dark};`,
    `  --color-taxpay-light: ${brand.tint};`,
    `  --color-taxpay-tint: ${brand.tint};`,
    `  --color-taxpay-primary-hover: ${brand.hover};`,
    `  --color-taxpay-primary-active: ${brand.active};`,
    `  --color-taxpay-secondary: ${brand.light};`,
    `  --color-taxpay-accent: ${brand.accent};`,
    `  --color-taxpay-background: ${light.bg};`,
    `  --color-taxpay-surface-subtle: ${light.surfaceSubtle};`,
    `  --color-taxpay-surface: ${light.surface};`,
    `  --color-taxpay-border: ${light.border};`,
    `  --color-taxpay-text: ${light.text};`,
    `  --color-taxpay-muted: ${light.muted};`,
    `  --color-taxpay-success: ${status.success};`,
    `  --color-taxpay-warning: ${status.warning};`,
    `  --color-taxpay-error: ${status.errorLight};`,
    `  --radius-control: ${controlRadius}px;`,
    `  --radius-card: ${cardRadius}px;`,
    `  --radius-modal: ${modalRadius}px;`,
    `  --shadow-control: ${shadows.control};`,
    `  --shadow-card: ${shadows.card};`,
    `  --shadow-modal: ${shadows.modal};`,
    '}',
    '',
    '@theme inline {',
    '  --color-citizen-primary: var(--citizen-primary);',
    '  --color-citizen-primary-dark: var(--citizen-primary-dark);',
    '  --color-citizen-primary-light: var(--citizen-primary-light);',
    '  --color-citizen-border: var(--citizen-border);',
    '  --color-citizen-text: var(--citizen-text);',
    '  --color-citizen-muted: var(--citizen-muted);',
    '  --color-citizen-surface: var(--citizen-surface);',
    '  --color-citizen-surface-subtle: var(--citizen-surface-subtle);',
    '  --color-citizen-surface-hover: var(--citizen-surface-hover);',
    '  --color-citizen-surface-selected: var(--citizen-surface-selected);',
    '  --color-citizen-bg: var(--citizen-bg);',
    '  --color-citizen-status-success: var(--citizen-status-success-text);',
    '  --color-citizen-status-success-bg: var(--citizen-status-success-surface);',
    '  --color-citizen-status-warning: var(--citizen-status-warning-text);',
    '  --color-citizen-status-warning-bg: var(--citizen-status-warning-surface);',
    '  --color-citizen-status-error: var(--citizen-status-error-text);',
    '  --color-citizen-status-error-bg: var(--citizen-status-error-surface);',
    '  --color-citizen-gift: var(--citizen-gift);',
    '  --color-citizen-gift-dark: var(--citizen-gift-dark);',
    '  --color-citizen-gift-light: var(--citizen-gift-light);',
    '  --color-citizen-gift-border: var(--citizen-gift-border);',
    '}',
    '',
    ':root {',
    `  --citizen-primary: ${light.primary};`,
    `  --citizen-primary-dark: ${light.primaryDark};`,
    `  --citizen-primary-light: ${light.primaryLight};`,
    `  --citizen-border: ${light.border};`,
    `  --citizen-text: ${light.text};`,
    `  --citizen-muted: ${light.muted};`,
    `  --citizen-surface: ${light.surface};`,
    `  --citizen-surface-subtle: ${light.surfaceSubtle};`,
    `  --citizen-surface-hover: ${light.surfaceHover};`,
    `  --citizen-surface-selected: ${light.surfaceSelected};`,
    `  --citizen-bg: ${light.bg};`,
    `  --citizen-status-success-text: ${status.successTextLight};`,
    `  --citizen-status-success-surface: ${status.successSurfaceLight};`,
    `  --citizen-status-warning-text: ${status.warningTextLight};`,
    `  --citizen-status-warning-surface: ${status.warningSurfaceLight};`,
    `  --citizen-status-error-text: ${status.errorTextLight};`,
    `  --citizen-status-error-surface: ${status.errorSurfaceLight};`,
    `  --citizen-sticky-bg: ${light.stickyBg};`,
    `  --citizen-sticky-head-bg: ${light.stickyHeadBg};`,
    `  --citizen-sticky-border: ${light.stickyBorder};`,
    `  --citizen-gift: ${light.gift};`,
    `  --citizen-gift-dark: ${light.giftDark};`,
    `  --citizen-gift-light: ${light.giftLight};`,
    `  --citizen-gift-border: ${light.giftBorder};`,
    `  --reference-focus: ${brand.referenceFocus ?? brand.light};`,
    `  --sobaike-control-focus: ${brand.controlFocus ?? '#3A7CA5'};`,
    `  --taxpay-radius-control: ${controlRadius}px;`,
    `  --taxpay-radius-card: ${cardRadius}px;`,
    `  --taxpay-radius-modal: ${modalRadius}px;`,
    `  --taxpay-radius-sheet-top: ${mobileSheetTopRadius}px;`,
    `  --taxpay-shadow-control: ${shadows.control};`,
    `  --taxpay-shadow-card: ${shadows.card};`,
    `  --taxpay-shadow-modal: ${shadows.modal};`,
    `  --taxpay-z-modal-base: ${zIndex.modalBase};`,
    `  --taxpay-z-modal-max: ${zIndex.modalMax};`,
    `  --taxpay-z-modal-popup: ${zIndex.modalPopup};`,
    `  --taxpay-font-en: ${fontFamily};`,
    `  --taxpay-font-bn: ${fontFamilyBn};`,
    '  --taxpay-font-sans: var(--taxpay-font-en);',
    `  --taxpay-type-h1: ${cssResponsive.h1Base};`,
    `  --taxpay-type-h2: ${cssResponsive.h2Base};`,
    `  --taxpay-type-h3: ${cssResponsive.h3Base};`,
    `  --taxpay-type-h4: ${cssResponsive.h4Base};`,
    `  --taxpay-type-body: ${cssResponsive.bodyBase};`,
    `  --taxpay-type-meta: ${cssResponsive.metaBase};`,
    '}',
    '',
    ":root[lang='bn'] {",
    '  --taxpay-font-sans: var(--taxpay-font-bn);',
    '}',
    '',
    '@media (min-width: 480px) {',
    '  :root {',
    `    --taxpay-type-h1: ${cssResponsive.h1At480};`,
    '  }',
    '}',
    '',
    '@media (min-width: 768px) {',
    '  :root {',
    `    --taxpay-type-h2: ${cssResponsive.h2At768};`,
    '  }',
    '}',
    '',
    '@media (min-width: 1024px) {',
    '  :root {',
    `    --taxpay-type-h1: ${cssResponsive.h1At1024};`,
    '  }',
    '}',
    '',
    '.dark {',
    `  --citizen-primary: ${dark.primary};`,
    `  --citizen-primary-dark: ${dark.primaryDark};`,
    `  --citizen-primary-light: ${dark.primaryLight};`,
    `  --citizen-border: ${dark.border};`,
    `  --citizen-text: ${dark.text};`,
    `  --citizen-muted: ${dark.muted};`,
    `  --citizen-surface: ${dark.surface};`,
    `  --citizen-surface-subtle: ${dark.surfaceSubtle};`,
    `  --citizen-surface-hover: ${dark.surfaceHover};`,
    `  --citizen-surface-selected: ${dark.surfaceSelected};`,
    `  --citizen-bg: ${dark.bg};`,
    `  --citizen-status-success-text: ${status.successTextDark};`,
    `  --citizen-status-success-surface: ${status.successSurfaceDark};`,
    `  --citizen-status-warning-text: ${status.warningTextDark};`,
    `  --citizen-status-warning-surface: ${status.warningSurfaceDark};`,
    `  --citizen-status-error-text: ${status.errorTextDark};`,
    `  --citizen-status-error-surface: ${status.errorSurfaceDark};`,
    `  --citizen-sticky-bg: ${dark.stickyBg};`,
    `  --citizen-sticky-head-bg: ${dark.stickyHeadBg};`,
    `  --citizen-sticky-border: ${dark.stickyBorder};`,
    `  --citizen-gift: ${dark.gift};`,
    `  --citizen-gift-dark: ${dark.giftDark};`,
    `  --citizen-gift-light: ${dark.giftLight};`,
    `  --citizen-gift-border: ${dark.giftBorder};`,
    '}',
    TOKENS_END_MARKER,
  ].join('\n');
}

export function syncDesignTokensCss(rootDir = process.cwd(), { check = false } = {}) {
  const indexCssPath = path.join(rootDir, 'src/index.css');
  const existing = fs.readFileSync(indexCssPath, 'utf8');
  const expectedBlock = buildDesignTokensCss(loadDesignTokensRegistry(rootDir));
  const startIdx = existing.indexOf(TOKENS_START_MARKER);
  const endIdx = existing.indexOf(TOKENS_END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(
      'src/index.css is missing @design-tokens:start / @design-tokens:end markers for single token authority sync.'
    );
  }
  const actualBlock = existing.slice(startIdx, endIdx + TOKENS_END_MARKER.length);
  if (check) {
    if (actualBlock !== expectedBlock) {
      return {
        ok: false,
        message:
          'Design token drift detected: src/index.css does not match src/design-system/theme/designTokens.json. Run: node scripts/sync-design-tokens.mjs',
      };
    }
    return { ok: true, message: 'Design tokens CSS matches single token authority registry.' };
  }
  const nextCss =
    existing.slice(0, startIdx) + expectedBlock + existing.slice(endIdx + TOKENS_END_MARKER.length);
  if (nextCss !== existing) {
    fs.writeFileSync(indexCssPath, nextCss, 'utf8');
  }
  return { ok: true, updated: nextCss !== existing };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const isCheck = process.argv.includes('--check');
  const result = syncDesignTokensCss(process.cwd(), { check: isCheck });
  if (!result.ok) {
    console.error(result.message);
    process.exit(1);
  }
  console.log(isCheck ? result.message : result.updated ? 'Updated src/index.css from designTokens.json.' : 'src/index.css is already up to date.');
}
