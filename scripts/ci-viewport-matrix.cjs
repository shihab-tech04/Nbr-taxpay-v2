const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const VIEWPORTS_14 = [320, 360, 390, 414, 480, 650, 651, 767, 768, 1023, 1024, 1280, 1440, 1920];
const DESKTOP_TABLE_VIEWPORTS = [901, 1024, 1280, 1440, 1536, 1920];

function viewportHeightFor(width) {
  if (width <= 360) return 640;
  if (width <= 650) return 812;
  if (width <= 1024) return 900;
  return 900;
}

function loadPlaywrightChromium() {
  try {
    const pw = require('playwright');
    return { chromium: pw.chromium, launchOptions: {} };
  } catch {
    const pw = require('/usr/local/share/bun-global/node_modules/playwright-core');
    const bundled = '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';
    const launchOptions = fs.existsSync(bundled) ? { executablePath: bundled, headless: true } : { headless: true };
    return { chromium: pw.chromium, launchOptions };
  }
}

async function selectUser1Demo(page) {
  const input = page.locator('#demo-account-autocomplete');
  await input.waitFor({ state: 'visible', timeout: 8000 });
  await input.click();
  await input.fill('user1');
  const opt = page.locator('[role="option"]').filter({ hasText: /user1.*882349102384/i }).first();
  await opt.waitFor({ state: 'visible', timeout: 5000 });
  await opt.click();
}

async function loginAndDismissNotices(page, baseUrl) {
  await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
  const logoutBtn = page.locator('#citizen-login-modal').getByRole('button', { name: /Logout|লগআউট/i });
  if ((await logoutBtn.count()) > 0 && (await logoutBtn.isVisible().catch(() => false))) {
    await logoutBtn.click();
  }
  await selectUser1Demo(page);
  await page.getByLabel(/^Password/i).fill('user1');
  await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
  await page.getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill('123456');
  await page.getByRole('button', { name: /Verify code/i }).click();
  await page.waitForURL((u) => u.pathname.endsWith('/dashboard'), { timeout: 10000 });
  for (let i = 0; i < 6; i += 1) {
    const dlg = page.locator('#first-login-notice-dialog');
    if (i === 0) await dlg.waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
    if (!(await dlg.isVisible().catch(() => false))) break;
    await dlg.getByRole('button', { name: /Acknowledge|Close notification/i }).first().click();
    await page.waitForTimeout(80);
  }
}

async function setThemeMode(page, mode) {
  await page.evaluate((m) => window.localStorage.setItem('sohojkor_theme', m), mode);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction((m) => document.documentElement.classList.contains('dark') === (m === 'dark'), mode, { timeout: 5000 });
}

async function seedPaginatedHistoryTransactions(page) {
  return page.evaluate(() => {
    const key = 'sohojkor_domain_acct_882349102384';
    const raw = window.localStorage.getItem(key);
    const data = raw ? JSON.parse(raw) : { transactions: [] };
    const base = Array.isArray(data.transactions) ? data.transactions.filter((t) => !String(t.id).startsWith('tx-vp-page-')) : [];
    const extra = Array.from({ length: 12 }, (_, idx) => ({
      id: `tx-vp-page-${idx + 1}`,
      transactionRef: `SOHO-2026-VP${String(idx + 1).padStart(3, '0')}`,
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      ownerScope: 'acct_882349102384',
      originMode: 'signed_in',
      category: 'advance_tax',
      items: [{
        headId: '121',
        headCode: '64',
        headNameEn: 'Advance Tax',
        headNameBn: 'অগ্রিম আয়কর',
        assessmentYear: '2026-2027',
        amount: 2000 + idx * 100,
        taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam',
        category: 'advance_tax',
      }],
      totalAmount: 2000 + idx * 100,
      paymentChannel: 'bKash',
      paymentChannelMode: 'NOW',
      status: 'Completed',
      createdAt: `2024-01-${String(10 + idx).padStart(2, '0')}T10:00:00Z`,
      challanNumber: `NBR-CHL-VP-${idx + 1}`,
      bankRef: `BK-VP-${idx + 1}`,
    }));
    data.transactions = [...extra, ...base];
    if (!Array.isArray(data.drafts) || data.drafts.length === 0) {
      data.drafts = [{
        id: 'draft-vp-1',
        revision: 1,
        title: 'Advance Tax - AY 2026-2027',
        category: 'advance_tax',
        beneficiaryTin: '992384102938',
        remarks: 'Viewport matrix draft seed',
        items: [{
          headId: '121',
          headCode: '64',
          headNameEn: 'Advance Tax',
          headNameBn: 'অগ্রিম আয়কর',
          assessmentYear: '2026-2027',
          amount: 3500,
          taxpayerTin: '992384102938',
          taxpayerName: 'Mrs. Fatema Begum',
          category: 'advance_tax',
        }],
        updatedAt: '2026-04-05T10:00:00Z',
      }];
    }
    if (!Array.isArray(data.corrections) || data.corrections.length === 0) {
      data.corrections = [{
        id: 'corr-vp-1',
        ticketNumber: 'CORR-2026-VP01',
        ownerScope: 'acct_882349102384',
        transactionId: 'tx-vp-page-1',
        transactionRef: 'SOHO-2026-VP001',
        challanNumber: 'NBR-CHL-VP-1',
        allocationIndex: 0,
        taxpayerTin: '882349102384',
        currentAssessmentYear: '2025-2026',
        proposedAssessmentYear: '2026-2027',
        reason: 'Assessment Year Update',
        description: 'Viewport matrix correction seed',
        status: 'Submitted',
        createdAt: '2026-04-05T10:00:00Z',
      }];
    }
    window.localStorage.setItem(key, JSON.stringify(data));
    return data.transactions.length;
  });
}

async function measureViewportHealth(page) {
  return page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const vw = window.innerWidth;
    const sw = document.documentElement.scrollWidth;
    const header = document.querySelector('header');
    const headerOverflow = header ? header.scrollWidth > vw : false;
    const clippedControls = Array.from(document.querySelectorAll('header a, header button')).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.left < -1 || r.right > vw + 1);
    }).length;
    return { vw, sw, docOverflow: sw > vw, headerOverflow, clippedControls };
  });
}

async function inspectTableGeometry(
  page,
  scopeSelector = 'main',
  { checkDesktopNoOverflow = false, checkCellGeometry = true, checkTypography = true } = {}
) {
  return page.evaluate(
    ({ scope, checkDesktop, checkGeom, checkTypo }) => {
      const root = document.querySelector(scope);
      if (!root) return { tableCount: 0, issues: [`missing scope ${scope}`] };
      const rawTables = root.matches('table') ? [root] : Array.from(root.querySelectorAll('table'));
      const tables = rawTables.filter((t) => {
        const r = t.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      const issues = [];
      for (const table of tables) {
        const label = table.getAttribute('data-testid') || table.getAttribute('aria-label') || 'table';
        const scroller = table.closest('.MuiTableContainer-root, .overflow-x-auto') || table.parentElement;
        if (!scroller) {
          issues.push(`${label}: missing scroller`);
          continue;
        }
        const sw = Math.round(scroller.scrollWidth);
        const cw = Math.round(scroller.clientWidth);
        const sr = scroller.getBoundingClientRect();
        const tableCs = getComputedStyle(table);
        const headers = Array.from(table.querySelectorAll('thead th'));
        const bodyRows = Array.from(table.querySelectorAll('tbody tr'));
        if (headers.length === 0 && bodyRows.length === 0) {
          issues.push(`${label}: empty table structure`);
          continue;
        }
        if (checkDesktop && sw > cw + 1) {
          issues.push(`${label}: desktop horizontal overflow (${sw}>${cw})`);
        }
        if (checkGeom) {
          if (tableCs.borderCollapse !== 'separate') {
            issues.push(`${label}: expected borderCollapse separate, got ${tableCs.borderCollapse}`);
          }
          if (tableCs.borderSpacing !== '2px 2px' && tableCs.borderSpacing !== '2px') {
            issues.push(`${label}: expected borderSpacing 2px, got ${tableCs.borderSpacing}`);
          }
        }
        for (let i = 0; i < headers.length; i += 1) {
          const th = headers[i];
          const cs = getComputedStyle(th);
          const r = th.getBoundingClientRect();
          if (cs.display === 'none' || cs.visibility === 'hidden' || r.width <= 0) {
            issues.push(`${label}: hidden header col[${i}]`);
          } else {
            if (checkDesktop && (r.left < sr.left - 2 || r.right > sr.right + 2)) {
              issues.push(`${label}: clipped header col[${i}] (${Math.round(r.left)}..${Math.round(r.right)} vs ${Math.round(sr.left)}..${Math.round(sr.right)})`);
            }
            if (checkGeom && (cs.paddingTop !== '4px' || cs.paddingBottom !== '4px' || cs.paddingLeft !== '4px' || cs.paddingRight !== '4px')) {
              issues.push(`${label}: header col[${i}] expected 4px padding, got ${cs.paddingTop}/${cs.paddingRight}/${cs.paddingBottom}/${cs.paddingLeft}`);
            }
            if (checkGeom && cs.borderTopLeftRadius !== '4px') {
              issues.push(`${label}: header col[${i}] expected 4px borderRadius, got ${cs.borderTopLeftRadius}`);
            }
            if (checkTypo && (cs.fontSize !== '14px' || cs.fontWeight !== '400')) {
              issues.push(`${label}: header col[${i}] expected 14px/400, got ${cs.fontSize}/${cs.fontWeight}`);
            }
          }
        }
        const rowsToInspect = bodyRows.slice(0, 15);
        for (let rowIdx = 0; rowIdx < rowsToInspect.length; rowIdx += 1) {
          const row = rowsToInspect[rowIdx];
          const cells = Array.from(row.querySelectorAll('th, td'));
          const colSpanSum = cells.reduce((sum, cell) => sum + (Number(cell.getAttribute('colspan')) || 1), 0);
          if (headers.length > 0 && colSpanSum !== headers.length) {
            issues.push(`${label}: row[${rowIdx}] column count mismatch (headers=${headers.length}, rowSpan=${colSpanSum})`);
          }
          let nonEmptyCount = 0;
          for (let i = 0; i < cells.length; i += 1) {
            const cell = cells[i];
            const cs = getComputedStyle(cell);
            const r = cell.getBoundingClientRect();
            if ((cell.textContent || '').trim().length > 0 || cell.querySelector('button, a, svg, input')) {
              nonEmptyCount += 1;
            }
            if (cs.display === 'none' || cs.visibility === 'hidden' || r.width <= 0) {
              issues.push(`${label}: row[${rowIdx}] hidden cell[${i}]`);
            } else {
              if (checkDesktop && (r.left < sr.left - 2 || r.right > sr.right + 2)) {
                issues.push(`${label}: row[${rowIdx}] clipped cell[${i}] (${Math.round(r.left)}..${Math.round(r.right)} vs ${Math.round(sr.left)}..${Math.round(sr.right)})`);
              }
              if (checkGeom && (cs.paddingTop !== '4px' || cs.paddingBottom !== '4px' || cs.paddingLeft !== '4px' || cs.paddingRight !== '4px')) {
                issues.push(`${label}: row[${rowIdx}] cell[${i}] expected 4px padding, got ${cs.paddingTop}/${cs.paddingRight}/${cs.paddingBottom}/${cs.paddingLeft}`);
              }
              if (checkGeom && cs.borderTopLeftRadius !== '4px') {
                issues.push(`${label}: row[${rowIdx}] cell[${i}] expected 4px borderRadius, got ${cs.borderTopLeftRadius}`);
              }
              if (checkTypo && cell.tagName === 'TD' && (cs.fontSize !== '16px' || cs.fontWeight !== '400')) {
                issues.push(`${label}: row[${rowIdx}] body td[${i}] expected 16px/400, got ${cs.fontSize}/${cs.fontWeight}`);
              }
            }
          }
          if (rowIdx === 0 && nonEmptyCount === 0) {
            issues.push(`${label}: first row missing data`);
          }
        }
      }
      return { tableCount: tables.length, issues };
    },
    { scope: scopeSelector, checkDesktop: checkDesktopNoOverflow, checkGeom: checkCellGeometry, checkTypo: checkTypography }
  );
}

async function runViewportMatrixVerification(page, baseUrl = 'http://127.0.0.1:4176', options = {}) {
  const errors = [];
  const checks = [];
  const viewportResults = [];
  const tableConsumerResults = {};
  const onPageError = (err) => errors.push(err.message);
  const onConsole = (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  };
  page.on('pageerror', onPageError);
  page.on('console', onConsole);

  const recordCheck = async (id, fn) => {
    const start = Date.now();
    try {
      const detail = await fn();
      checks.push({ id, status: 'PASS', durationMs: Date.now() - start, detail });
    } catch (err) {
      checks.push({ id, status: 'FAIL', durationMs: Date.now() - start, detail: err?.message || String(err) });
      throw err;
    }
  };

  try {
    await recordCheck('M01-home2-14-viewports-and-650-651-help-boundary', async () => {
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      await page.getByTestId('home2-root').waitFor({ state: 'visible' });
      for (const width of VIEWPORTS_14) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `Home2 docOverflow at ${width}px (scrollWidth=${health.sw})`);
        assert.equal(health.headerOverflow, false, `Home2 headerOverflow at ${width}px`);
        assert.equal(health.clippedControls, 0, `Home2 clippedControls at ${width}px`);
        viewportResults.push({ width, route: '/', ...health });

        if (width === 650 || width === 651) {
          await page.getByTestId('home2-card-chat-action').click();
          const helpPanel = page.locator('#public-help-panel');
          await helpPanel.waitFor({ state: 'visible', timeout: 5000 });
          const ariaModal = await helpPanel.getAttribute('aria-modal');
          assert.equal(ariaModal, width === 650 ? 'true' : 'false', `HelpChatDialog aria-modal at ${width}px`);
          const helpBox = await helpPanel.boundingBox();
          assert.ok(helpBox && helpBox.width <= width && helpBox.height <= viewportHeightFor(width), `HelpChatDialog out of viewport at ${width}px`);
          await page.keyboard.press('Escape');
          await helpPanel.waitFor({ state: 'hidden', timeout: 3000 });
        }
      }

      // Rev34 V1 Rev18 Home2 tablet (431-959px) & compact desktop (1280x900) parity across EN & BN
      const inspectHome2Tier = async () =>
        page.evaluate(async () => {
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          await Promise.all(
            Array.from(document.querySelectorAll('.home2-rise'))
              .flatMap((el) => el.getAnimations())
              .map((anim) => anim.finished.catch(() => {}))
          );
          await new Promise((r) => requestAnimationFrame(r));
          const root = document.querySelector('[data-testid="home2-root"]');
          const shell = document.querySelector('[data-testid="home2-tablet-shell"]') || document.querySelector('[data-testid="home2-mobile-shell"]');
          const grid = document.querySelector('[data-testid="home2-service-grid"]');
          const sg = document.querySelector('[data-testid="home2-tablet-search-guide"]');
          const hero = document.querySelector('[data-testid="home2-desktop-hero"]');
          const copy = document.querySelector('[data-testid="home2-all-payments-copy"]');
          const allTaxCard = copy?.closest('button, a');
          const quickLinks = Array.from(
            document.querySelectorAll('[data-testid="home2-mobile-quick-links"] button, [data-testid="home2-mobile-quick-links"] a')
          ).map((el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            const labelEl = el.querySelector('span:nth-of-type(2)');
            return {
              h: Math.round(r.height),
              pl: Math.round(parseFloat(cs.paddingLeft) || 0),
              pt: Math.round(parseFloat(cs.paddingTop) || 0),
              labelPx: labelEl ? parseFloat(getComputedStyle(labelEl).fontSize) : 0,
            };
          });
          const footerNavItems = Array.from(
            document.querySelectorAll('[data-testid="home2-footer-nav"] a, [data-testid="home2-footer-nav"] button')
          ).map((el) => {
            const r = el.getBoundingClientRect();
            return {
              top: Math.round(r.top),
              bottom: Math.round(r.bottom),
              left: Math.round(r.left),
              right: Math.round(r.right),
              fontSize: parseFloat(getComputedStyle(el).fontSize),
            };
          });
          const helpFloat = document.querySelector('[data-testid="home2-floating-help"]')?.getBoundingClientRect();
          const footerNavRect = document.querySelector('[data-testid="home2-footer-nav"]')?.getBoundingClientRect();
          const prevScrollY = window.scrollY;
          window.scrollTo(0, document.body.scrollHeight);
          await new Promise((r) => requestAnimationFrame(r));
          const helpFloatAtBottom = document.querySelector('[data-testid="home2-floating-help"]')?.getBoundingClientRect();
          const footerNavAtBottom = document.querySelector('[data-testid="home2-footer-nav"]')?.getBoundingClientRect();
          window.scrollTo(0, prevScrollY);
          const horizontalEncroach = Boolean(helpFloat && footerNavRect && footerNavRect.right > helpFloat.left - 8);
          const scrolledOverlap = Boolean(
            helpFloatAtBottom &&
            footerNavAtBottom &&
            footerNavAtBottom.right > helpFloatAtBottom.left - 8 &&
            footerNavAtBottom.left < helpFloatAtBottom.right &&
            footerNavAtBottom.bottom > helpFloatAtBottom.top &&
            footerNavAtBottom.top < helpFloatAtBottom.bottom
          );
          const footerNavHelpOverlap = horizontalEncroach || scrolledOverlap;
          const heroCopy = document.querySelector('.home2-slider2__copy');
          const heroH1 = document.querySelector('.home2-slider2__copy h1');
          const heroBody = document.querySelector('.home2-slider2__copy p');
          const heroPay = document.querySelector('[data-testid="home2-pay"]');
          const heroOther = document.querySelector('[data-testid="home2-other"]');
          const activeLayer = document.querySelector('.home2-slider2__layer[data-active="true"]');
          const activePic = activeLayer?.querySelector('picture');
          const activeImg = activeLayer?.querySelector('img');
          const searchCard = document.querySelector('[data-testid="home2-reference"]')?.closest('.home2-rise');
          const helpCardEl = document.querySelector('[data-testid="home2-help-card"]')?.closest('.home2-rise');
          const heroRect = hero?.getBoundingClientRect();
          const rightBottom = Math.max(
            searchCard?.getBoundingClientRect().bottom || 0,
            helpCardEl?.getBoundingClientRect().bottom || 0
          );
          const heroCopyRect = heroCopy?.getBoundingClientRect();
          const heroPayRect = heroPay?.getBoundingClientRect();
          const heroOtherRect = heroOther?.getBoundingClientRect();
          return {
            tier: root?.getAttribute('data-layout-tier') || '',
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            shellW: shell ? Math.round(shell.getBoundingClientRect().width) : 0,
            gridVariant: grid?.getAttribute('data-grid-variant') || '',
            gridCols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
            searchGuideCols: sg ? getComputedStyle(sg).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
            helpCards: document.querySelectorAll('[data-testid="home2-help-card"]').length,
            searchInputs: document.querySelectorAll('[data-testid="home2-reference"]').length,
            heroW: heroRect ? Math.round(heroRect.width) : 0,
            heroH: heroRect ? Math.round(heroRect.height) : 0,
            heroDotCount: document.querySelectorAll('.home2-slider2__dot, .home2-slider2__dots').length,
            heroHeadingSize: heroH1 ? parseFloat(getComputedStyle(heroH1).fontSize) : 0,
            heroBodySize: heroBody ? parseFloat(getComputedStyle(heroBody).fontSize) : 0,
            heroCopyWidthRatio: heroRect && heroCopyRect && heroRect.width > 0 ? heroCopyRect.width / heroRect.width : 0,
            heroRightColDiff: heroRect ? Math.abs(heroRect.bottom - rightBottom) : 0,
            heroSameRowButtons: Boolean(heroPayRect && heroOtherRect && Math.abs(heroPayRect.top - heroOtherRect.top) <= 6),
            heroPictureMask: activePic ? (getComputedStyle(activePic).maskImage || getComputedStyle(activePic).webkitMaskImage || 'none') : 'none',
            heroFallbackObjPos: activeImg ? getComputedStyle(activeImg).objectPosition : '',
            firstRowBottom: allTaxCard ? Math.round(allTaxCard.getBoundingClientRect().bottom) : null,
            quickLinks,
            footerNavItems,
            footerNavHelpOverlap,
            payBtnVisible: Boolean(document.querySelector('[data-testid="home2-pay"]')?.getBoundingClientRect().height),
          };
        });

      const assertDesktopFooterSingleRow = (m, label) => {
        assert.equal(m.footerNavItems.length, 5, `${label}: expected 5 V1 PUBLIC_FOOTER_LINKS items`);
        const tops = m.footerNavItems.map((item) => item.top);
        const topSpread = Math.max(...tops) - Math.min(...tops);
        assert.ok(topSpread <= 4, `${label}: footer nav links must remain on a single row (topSpread=${topSpread}, tops=${JSON.stringify(tops)})`);
        for (const [idx, item] of m.footerNavItems.entries()) {
          assert.ok(item.fontSize >= 14, `${label}: footer link[${idx}] fontSize expected >=14px, got ${item.fontSize}`);
        }
        assert.equal(m.footerNavHelpOverlap, false, `${label}: footer nav must keep clear separation from floating Help button`);
      };

      for (const width of [320, 375, 390, 430, 431, 768, 900, 959, 960, 1024, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: width === 1920 ? 1080 : viewportHeightFor(width) });
        const m = await inspectHome2Tier();
        assert.equal(m.overflow, 0, `Home2 Rev34/35/50 overflow at ${width}px`);
        assert.equal(m.helpCards, 1, `Home2 must render exactly 1 HelpCard at ${width}px`);
        assert.equal(m.searchInputs, 1, `Home2 must render exactly 1 search input at ${width}px`);
        assert.equal(m.heroDotCount, 0, `Slider2 must not render pagination dots at ${width}px`);
        assert.equal(m.heroBodySize, 14, `Slider2 body font-size expected 14px at ${width}px, got ${m.heroBodySize}`);
        assert.equal(m.heroSameRowButtons, true, `Slider2 primary & secondary buttons must sit side-by-side at ${width}px`);
        if (width <= 639) {
          assert.ok(m.heroHeadingSize >= 22 && m.heroHeadingSize <= 24, `Mobile heading expected 22-24px at ${width}px, got ${m.heroHeadingSize}`);
          assert.ok(m.heroH >= 268 && m.heroH <= 330, `Mobile hero height expected 268-330px at ${width}px, got ${m.heroH}`);
          assert.equal(m.heroPictureMask, 'none', `Mobile hero artwork picture must not use CSS mask-image at ${width}px`);
          assert.equal(m.heroFallbackObjPos, '84% 100%', `Mobile hero fallback artwork expected object-position 84% 100% at ${width}px, got ${m.heroFallbackObjPos}`);
        } else if (width <= 959) {
          assert.equal(m.heroHeadingSize, 28, `Tablet heading expected 28px at ${width}px, got ${m.heroHeadingSize}`);
          assert.ok(Math.abs(m.heroCopyWidthRatio - 0.55) <= 0.1, `Tablet copyWidthRatio expected ~0.55 at ${width}px, got ${m.heroCopyWidthRatio}`);
        }
        if (width <= 959) {
          assert.equal(m.quickLinks.length, 5, `MobileQuickLinks must render 5 V1 rows at ${width}px`);
          for (const [idx, ql] of m.quickLinks.entries()) {
            assert.ok(ql.h >= 44, `MobileQuickLinks row[${idx}] height expected >=44px at ${width}px, got ${ql.h}`);
            assert.ok(ql.pl >= 14 && ql.pt >= 10, `MobileQuickLinks row[${idx}] padding expected >=14/10px at ${width}px, got ${ql.pl}/${ql.pt}`);
            assert.ok(ql.labelPx >= 14, `MobileQuickLinks row[${idx}] label fontSize expected >=14px at ${width}px, got ${ql.labelPx}`);
          }
        }
        if (width <= 430) {
          assert.equal(m.tier, 'mobile', `Expected mobile tier at ${width}px`);
          assert.ok(m.shellW <= 430, `Mobile shell must stay <=430px at ${width}px`);
          assert.equal(m.gridCols, 2, `Expected 2-col V1 mobile Bento grid at ${width}px`);
        } else if (width <= 959) {
          assert.equal(m.tier, 'tablet', `Expected tablet tier at ${width}px`);
          assert.ok(m.shellW >= width - 2, `Tablet shell must fill viewport width at ${width}px (got ${m.shellW})`);
          assert.equal(m.gridVariant, 'tablet-6col', `Expected tablet-6col grid at ${width}px`);
          assert.equal(m.gridCols, 6, `Expected 6-col tablet bento at ${width}px`);
          if (width >= 600) {
            assert.equal(m.searchGuideCols, 2, `Expected 2-col Search+Guide row at ${width}px`);
          }
        } else {
          assert.equal(m.tier, 'desktop', `Expected desktop tier at ${width}px`);
        }
        if (width >= 1280) {
          assert.equal(m.heroHeadingSize, 32, `Desktop EN ${width}px hero heading expected 32px, got ${m.heroHeadingSize}`);
          assert.ok(Math.abs(m.heroCopyWidthRatio - 0.52) <= 0.08, `Desktop EN ${width}px copyWidthRatio expected ~0.52, got ${m.heroCopyWidthRatio}`);
          assert.ok(m.heroRightColDiff <= 6, `Desktop EN ${width}px rightColDiff expected <=6px, got ${m.heroRightColDiff}`);
        }
        if (width === 1280) {
          assert.ok(m.heroH >= 315 && m.heroH <= 350, `1280px EN hero height expected 315-350px, got ${m.heroH}`);
          assert.ok(m.firstRowBottom !== null && m.firstRowBottom <= 860, `1280px EN first bento row bottom expected <=860px, got ${m.firstRowBottom}`);
        }
        if (width >= 1280) {
          assertDesktopFooterSingleRow(m, `EN ${width}px`);
        }
      }

      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => {
        const frame = document.querySelector('[data-testid="home2-desktop-hero"]');
        frame.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', pointerId: 9, isPrimary: true, clientX: 180, clientY: 200 }));
        frame.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', pointerId: 9, isPrimary: true, clientX: 181, clientY: 200 }));
      });
      await page.locator('[data-testid="slider2"][data-controls-visible="true"] .home2-slider2__controls').waitFor({ state: 'visible', timeout: 3000 });
      await page.locator('body').dispatchEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: 5, clientY: 5 });
      await page.locator('[data-testid="slider2"][data-controls-visible="false"]').waitFor({ state: 'attached', timeout: 3000 });

      // Short-height desktop (1280x680) and phone (375x600) checks in EN
      for (const shortVp of [{ width: 1280, height: 680 }, { width: 375, height: 600 }]) {
        await page.setViewportSize(shortVp);
        const sm = await inspectHome2Tier();
        assert.equal(sm.overflow, 0, `Short-height EN ${shortVp.width}x${shortVp.height} overflow`);
        assert.equal(sm.helpCards, 1, `Short-height EN ${shortVp.width}x${shortVp.height} single HelpCard`);
        assert.equal(sm.payBtnVisible, true, `Short-height EN ${shortVp.width}x${shortVp.height} Pay button visible`);
      }

      // Verify BN desktop (1280/1440/1920 single-row footer + Help clearance), short-height & tablet (768px) parity, then restore EN
      for (const bnVp of [{ width: 1280, height: 900 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }, { width: 1280, height: 680 }]) {
        await page.setViewportSize(bnVp);
        if (bnVp.width === 1280 && bnVp.height === 900) {
          await page.getByTestId('home-desktop-lang-switch').click();
        }
        const bn = await inspectHome2Tier();
        assert.equal(bn.overflow, 0, `Home2 BN ${bnVp.width}x${bnVp.height} overflow`);
        assert.equal(bn.helpCards, 1, `Home2 BN ${bnVp.width}x${bnVp.height} single HelpCard`);
        if (bnVp.height >= 900) {
          assertDesktopFooterSingleRow(bn, `BN ${bnVp.width}px`);
        }
        if (bnVp.width === 1280 && bnVp.height === 900) {
          assert.ok(bn.heroH > 0 && bn.heroH <= 350, `1280px BN hero height expected <=350px, got ${bn.heroH}`);
          assert.ok(bn.firstRowBottom !== null && bn.firstRowBottom <= 860, `1280px BN first bento row bottom expected <=860px, got ${bn.firstRowBottom}`);
        }
      }

      await page.setViewportSize({ width: 375, height: 600 });
      const bnShortPhone = await inspectHome2Tier();
      assert.equal(bnShortPhone.overflow, 0, 'Home2 BN 375x600 overflow');
      assert.equal(bnShortPhone.helpCards, 1, 'Home2 BN 375x600 single HelpCard');
      assert.equal(bnShortPhone.payBtnVisible, true, 'Home2 BN 375x600 Pay button visible');

      await page.setViewportSize({ width: 768, height: 900 });
      const bn768 = await inspectHome2Tier();
      assert.equal(bn768.tier, 'tablet', 'Home2 BN 768px tablet tier');
      assert.equal(bn768.overflow, 0, 'Home2 BN 768px overflow');
      assert.equal(bn768.gridCols, 6, 'Home2 BN 768px 6-col bento');
      assert.equal(bn768.searchGuideCols, 2, 'Home2 BN 768px 2-col Search+Guide');
      assert.equal(bn768.helpCards, 1, 'Home2 BN 768px single HelpCard');

      await page.getByTestId('home-mobile-lang-switch').click();
      return `Verified Home2 across all ${VIEWPORTS_14.length} viewports + Rev35 14px single-row footer/Help clearance (1280/1440/1920 EN/BN) + short-height (1280x680, 375x600) + tablet (431-959px) parity`;
    });

    await loginAndDismissNotices(page, baseUrl);
    const totalSeeded = await seedPaginatedHistoryTransactions(page);
    assert.ok(totalSeeded >= 14, `Expected >=14 seeded history records for pagination, got ${totalSeeded}`);

    await recordCheck('M02-history-14-viewports-table-scroll-and-pagination', async () => {
      await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
      await page.locator('tbody tr').first().waitFor({ state: 'visible' });
      for (const width of VIEWPORTS_14) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `/history docOverflow at ${width}px (scrollWidth=${health.sw})`);
        assert.equal(health.headerOverflow, false, `/history headerOverflow at ${width}px`);
        assert.equal(health.clippedControls, 0, `/history clippedControls at ${width}px`);
        if (width >= 1024) {
          const geom = await inspectTableGeometry(page, 'main', { checkDesktopNoOverflow: true });
          assert.ok(geom.tableCount >= 1, `/history must render standard table at ${width}px`);
          assert.deepEqual(geom.issues, [], `/history desktop table geometry issues at ${width}px: ${geom.issues.join('; ')}`);
        } else if (width <= 650) {
          const tableMetrics = await page.evaluate(() => {
            const container = document.querySelector('.MuiTableContainer-root');
            if (!container) return { exists: false, overflowX: '', overflowsInsideContainer: false, canScroll: false, colCount: 0, rowCount: 0 };
            const overflows = container.scrollWidth > container.clientWidth + 1;
            let moved = false;
            if (overflows) {
              const prev = container.scrollLeft;
              container.scrollLeft = 40;
              moved = container.scrollLeft > prev;
              container.scrollLeft = 0;
            }
            return {
              exists: true,
              overflowX: getComputedStyle(container).overflowX,
              overflowsInsideContainer: overflows,
              canScroll: moved,
              colCount: container.querySelectorAll('thead th').length,
              rowCount: container.querySelectorAll('tbody tr').length,
            };
          });
          assert.equal(tableMetrics.exists, true, `AppTable container must exist at ${width}px`);
          assert.ok(tableMetrics.colCount >= 5, `AppTable must keep all columns rendered at ${width}px (got ${tableMetrics.colCount})`);
          assert.ok(tableMetrics.rowCount >= 1, `AppTable must keep data rows rendered at ${width}px`);
          if (tableMetrics.overflowsInsideContainer) {
            assert.match(tableMetrics.overflowX, /^(auto|scroll)$/, `Narrow mobile overflow must stay contained in AppTable container at ${width}px`);
            assert.equal(tableMetrics.canScroll, true, `Contained mobile table overflow must remain scrollable at ${width}px`);
          }
        }
        viewportResults.push({ width, route: '/history', ...health });
      }

      // Verify desktop table breakpoints [901, 1024, 1280, 1440, 1536, 1920] on /history & /ledger (zero overflow + M17 cell geometry)
      for (const width of DESKTOP_TABLE_VIEWPORTS) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const histGeom = await inspectTableGeometry(page, 'main', { checkDesktopNoOverflow: true });
        assert.ok(histGeom.tableCount >= 1, `/history must render standard table at ${width}px`);
        assert.deepEqual(histGeom.issues, [], `/history desktop table geometry issues at ${width}px: ${histGeom.issues.join('; ')}`);
      }

      const histGeomCheck = await inspectTableGeometry(page, '[data-testid="history-unified-table"]', { checkDesktopNoOverflow: true });
      assert.ok(histGeomCheck.tableCount >= 1, '/history My Payments (T03) must render standard table');
      assert.deepEqual(histGeomCheck.issues, [], `/history Mine (T03) geometry issues at 1920px: ${histGeomCheck.issues.join('; ')}`);
      tableConsumerResults['T03'] = { status: 'PASS', checkId: 'M02-history-14-viewports-table-scroll-and-pagination', detail: 'History Mine payments table T03 verified across 14 viewports & 6 desktop widths' };

      // Mandatorily verify Received Payments register tab (T04) & Unified Activity tab (T07) on /history across [1024, 1280]
      await page.setViewportSize({ width: 1280, height: 900 });
      const receivedTabBtn = page.getByTestId('history-tab-received');
      await receivedTabBtn.waitFor({ state: 'visible', timeout: 5000 });
      await receivedTabBtn.click();
      await page.waitForTimeout(120);
      for (const width of [1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const recvGeom = await inspectTableGeometry(page, '[data-testid="received-unified-table"]', { checkDesktopNoOverflow: true });
        assert.ok(recvGeom.tableCount >= 1, `/history Received tab (T04) must render received-unified-table at ${width}px`);
        assert.deepEqual(recvGeom.issues, [], `/history Received tab geometry issues at ${width}px: ${recvGeom.issues.join('; ')}`);
      }
      tableConsumerResults['T04'] = { status: 'PASS', checkId: 'M02-history-14-viewports-table-scroll-and-pagination', detail: 'History Received Payments table T04 verified across 1024px/1280px' };

      const activityTabBtn = page.getByTestId('history-tab-activity');
      await activityTabBtn.waitFor({ state: 'visible', timeout: 5000 });
      await activityTabBtn.click();
      await page.getByTestId('unified-activity-table').waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const actGeom = await inspectTableGeometry(page, '[data-testid="unified-activity-table"]', { checkDesktopNoOverflow: true });
        assert.ok(actGeom.tableCount >= 1, `/history Unified Activity tab (T07) must render unified-activity-table at ${width}px`);
        assert.deepEqual(actGeom.issues, [], `/history Unified Activity tab geometry issues at ${width}px: ${actGeom.issues.join('; ')}`);
      }
      tableConsumerResults['T07'] = { status: 'PASS', checkId: 'M02-history-14-viewports-table-scroll-and-pagination', detail: 'History Unified Activity table T07 verified across 1024px/1280px' };

      await page.getByTestId('history-tab-mine').click();

      // Verify event-ledger (12-col Payment Lifecycle), financial (6-col Simulation), and event-ledger (10-col Simulation Lifecycle) desktop column geometry across [1024, 1280]
      await page.goto(`${baseUrl}/ledger`, { waitUntil: 'networkidle' });
      const payLifecycleBtn = page.getByTestId('ledger-filter-payments');
      await payLifecycleBtn.waitFor({ state: 'visible', timeout: 8000 });
      await payLifecycleBtn.click();
      await page.getByTestId('event-ledger-table').waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const evGeom = await inspectTableGeometry(page, '[data-testid="event-ledger-table"]', { checkDesktopNoOverflow: true });
        assert.ok(evGeom.tableCount >= 1, `/ledger Payment Lifecycle must render 12-col event-ledger-table at ${width}px`);
        assert.deepEqual(evGeom.issues, [], `/ledger Payment Lifecycle (12-col) geometry issues at ${width}px: ${evGeom.issues.join('; ')}`);
      }

      const simBtn = page.getByTestId('ledger-source-simulation');
      await simBtn.waitFor({ state: 'visible', timeout: 5000 });
      await simBtn.click();
      const allFilterBtn = page.getByTestId('ledger-filter-all');
      if (await allFilterBtn.isVisible().catch(() => false)) {
        await allFilterBtn.click();
      }
      await page.getByTestId('financial-ledger-table').waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const finGeom = await inspectTableGeometry(page, '[data-testid="financial-ledger-table"]', { checkDesktopNoOverflow: true });
        assert.ok(finGeom.tableCount >= 1, `/ledger Simulation Financial view must render 6-col financial-ledger-table at ${width}px`);
        assert.deepEqual(finGeom.issues, [], `/ledger financial table (6-col) geometry issues at ${width}px: ${finGeom.issues.join('; ')}`);
      }
      tableConsumerResults['T05'] = { status: 'PASS', checkId: 'B08-ledger-profile-certificates', detail: 'Ledger Financial table T05 (6-col) verified across 1024px/1280px' };

      await payLifecycleBtn.click();
      await page.getByTestId('event-ledger-table').waitFor({ state: 'visible', timeout: 5000 });
      const simEvGeom = await inspectTableGeometry(page, '[data-testid="event-ledger-table"]', { checkDesktopNoOverflow: true });
      assert.ok(simEvGeom.tableCount >= 1, '/ledger Simulation Lifecycle must render 10-col event-ledger-table');
      assert.deepEqual(simEvGeom.issues, [], `/ledger Simulation Lifecycle (10-col) geometry issues at 1280px: ${simEvGeom.issues.join('; ')}`);
      tableConsumerResults['T06'] = { status: 'PASS', checkId: 'B08-ledger-profile-certificates', detail: 'Ledger Event Lifecycle table T06 (12-col & 10-col) verified across 1024px/1280px' };

      const recBtn = page.getByTestId('ledger-source-recorded');
      if (await recBtn.isVisible().catch(() => false)) await recBtn.click();
      await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
      await page.locator('tbody tr').first().waitFor({ state: 'visible' });
      assert.equal(await page.locator('tbody tr').count(), 10, 'Default pagination page 1 must show 10 rows');
      await page.getByRole('button', { name: /Go to next page/i }).click();
      assert.equal(await page.locator('tbody tr').count(), totalSeeded - 10, 'Page 2 must show remaining rows');
      await page.getByRole('combobox', { name: /Rows per page/i }).click();
      await page.getByRole('option', { name: '25' }).click();
      assert.equal(await page.locator('tbody tr').count(), totalSeeded, 'Rows per page = 25 must show all rows');
      await page.getByRole('combobox', { name: /Rows per page/i }).click();
      await page.getByRole('option', { name: '10' }).click();
      assert.equal(await page.locator('tbody tr').count(), 10);
      return `Verified /history & /ledger across all ${VIEWPORTS_14.length} viewports + desktop [901..1536..1920], M17 4px/2px geometry, mobile containment, and pagination`;
    });

    await recordCheck('M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area', async () => {
      // Check 650px bottom sheet + safe area vs 651px centered dialog on ReceiptModal + nested CorrectionRequestModal LIFO
      for (const vpWidth of [390, 650, 651, 1280]) {
        await page.setViewportSize({ width: vpWidth, height: viewportHeightFor(vpWidth) });
        const targetBtn = page.locator('tbody tr').filter({ hasText: 'SOHO-2026-98124' }).getByRole('button').first();
        await targetBtn.scrollIntoViewIfNeeded();
        await targetBtn.click();
        const receiptModal = page.locator('#receipt-modal');
        await receiptModal.waitFor({ state: 'visible', timeout: 5000 });
        if (vpWidth <= 650) {
          await page.waitForFunction(() => {
            const el = document.querySelector('#receipt-modal');
            return Boolean(el) && getComputedStyle(el).transform === 'none';
          }, { timeout: 2000 });
        }

        const sheetMeta = await receiptModal.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          const st = getComputedStyle(el);
          return {
            width: Math.round(rect.width),
            vw: window.innerWidth,
            isBottomAnchored: Math.abs(window.innerHeight - rect.bottom) <= 2,
            hasSafeAreaStyle: el.getAttribute('style')?.includes('safe-area-inset-bottom') || st.paddingBottom !== '',
          };
        });
        if (vpWidth <= 650) {
          assert.ok(sheetMeta.width >= vpWidth - 2 && sheetMeta.width <= vpWidth, `Bottom sheet must fill ${vpWidth}px width, got ${sheetMeta.width}`);
          assert.equal(sheetMeta.isBottomAnchored, true, `Bottom sheet at ${vpWidth}px must anchor to viewport bottom`);
        } else {
          assert.ok(sheetMeta.width < vpWidth, `Centered desktop modal at ${vpWidth}px must be constrained below ${vpWidth}px`);
        }

        if (vpWidth === 1280) {
          const docTableGeom = await inspectTableGeometry(page, '#receipt-modal [data-testid="payment-certificate-allocation-table"]', {
            checkDesktopNoOverflow: true,
            checkCellGeometry: true,
            checkTypography: false,
          });
          assert.ok(docTableGeom.tableCount >= 1, '#receipt-modal document certificate must render allocation table at 1280px');
          assert.deepEqual(docTableGeom.issues, [], `#receipt-modal document table geometry issues at 1280px: ${docTableGeom.issues.join('; ')}`);
          tableConsumerResults['T23'] = { status: 'PASS', checkId: 'P05-rendered-pdf-raster-inspection', detail: 'ReceiptModal document summary/allocation table T23 verified at 1280px' };
        }

        // Verify keyboard Tab containment inside #receipt-modal
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        const focusInside = await receiptModal.evaluate((el) => el.contains(document.activeElement));
        assert.equal(focusInside, true, `Tab navigation must stay within #receipt-modal at ${vpWidth}px`);

        // Nested dialog: CorrectionRequestModal -> Escape closes nested first (2 -> 1 -> 0) and restores focus
        await receiptModal.getByTestId('receipt-apply-correction-btn').click();
        const corrModal = page.locator('#correction-request-modal');
        await corrModal.waitFor({ state: 'visible', timeout: 5000 });
        assert.equal(await page.locator('[role="dialog"]').count(), 2, 'Expected 2 stacked dialogs open');
        await page.keyboard.press('Escape');
        await corrModal.waitFor({ state: 'detached', timeout: 4000 });
        assert.equal(await receiptModal.isVisible(), true, 'Parent #receipt-modal must remain open after closing nested dialog');
        await page.keyboard.press('Escape');
        await receiptModal.waitFor({ state: 'detached', timeout: 4000 });
        assert.equal(await page.locator('[role="dialog"]').count(), 0);
        const restoredToTrigger = await targetBtn.evaluate((el) => document.activeElement === el);
        assert.equal(restoredToTrigger, true, `Escape closing parent dialog must restore focus to trigger at ${vpWidth}px`);
      }

      // Check SharedPayTaxProgressiveModal bottom sheet & safe area at 390px
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
      const payModal = page.locator('#shared-pay-tax-modal');
      await payModal.waitFor({ state: 'visible', timeout: 5000 });
      await page.waitForFunction(() => {
        const el = document.querySelector('#shared-pay-tax-modal');
        return Boolean(el) && getComputedStyle(el).transform === 'none';
      }, { timeout: 2000 });
      const paySheet = await payModal.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { width: Math.round(r.width), bottomGap: Math.round(window.innerHeight - r.bottom), safeStyle: el.getAttribute('style') || '' };
      });
      assert.ok(paySheet.width >= 388 && paySheet.width <= 390);
      assert.ok(paySheet.bottomGap <= 2);
      assert.match(paySheet.safeStyle, /safe-area-inset-bottom/);
      return 'Verified keyboard Tab/Escape focus containment, nested modal LIFO stack, 650/651 sheet boundary & safe-area layout';
    });

    await recordCheck('M04-en-bn-light-dark-200pct-zoom-and-reload-recovery', async () => {
      // Test EN/BN and Light/Dark across key routes at mobile/tablet (<=900px) and desktop (>=901px)
      for (const route of ['/dashboard', '/history']) {
        await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
        for (const width of [320, 768]) {
          await page.setViewportSize({ width, height: viewportHeightFor(width) });
          await setThemeMode(page, 'dark');
          await page.getByTestId('citizen-mobile-menu-trigger').click();
          await page.getByTestId('mobile-menu-lang-switch').click();
          await page.getByTestId('citizen-menu-close').click();
          const darkBn = await measureViewportHealth(page);
          assert.equal(darkBn.docOverflow, false, `${route} Dark+BN docOverflow at ${width}px`);
          await setThemeMode(page, 'light');
          await page.getByTestId('citizen-mobile-menu-trigger').click();
          await page.getByTestId('mobile-menu-lang-switch').click();
          await page.getByTestId('citizen-menu-close').click();
          const lightEn = await measureViewportHealth(page);
          assert.equal(lightEn.docOverflow, false, `${route} Light+EN docOverflow at ${width}px`);
        }
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
        await setThemeMode(page, 'dark');
        for (const width of [1440, 1920]) {
          await page.setViewportSize({ width, height: viewportHeightFor(width) });
          await page.getByTestId('rail-lang-switch').click();
          const darkBn = await measureViewportHealth(page);
          assert.equal(darkBn.docOverflow, false, `${route} Dark+BN docOverflow at ${width}px`);
          await page.getByTestId('rail-lang-switch').click();
        }
        await setThemeMode(page, 'light');
      }

      // 200% Zoom reflow (640x450 effective viewport matching 1280x900 @ 200% zoom)
      await page.setViewportSize({ width: 640, height: 450 });
      for (const route of ['/', '/dashboard', '/history']) {
        await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
        const zoom200 = await measureViewportHealth(page);
        assert.equal(zoom200.docOverflow, false, `200% zoom reflow failed (overflow) on ${route}`);
        assert.equal(zoom200.clippedControls, 0, `200% zoom clipped header controls on ${route}`);
      }

      // Reload recovery preserves signed-in state & current route cleanly
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
      await page.reload({ waitUntil: 'networkidle' });
      await page.locator('tbody tr').first().waitFor({ state: 'visible' });
      assert.match(page.url(), /\/history/);
      assert.equal((await measureViewportHealth(page)).docOverflow, false);
      return 'Verified EN/BN, Light/Dark, 200% zoom reflow, and reload recovery across core routes';
    });

    await recordCheck('M05-dashboard-profile-beneficiaries-matrix', async () => {
      const keyWidths = [320, 390, 650, 651, 768, 900, 901, 1024, 1199, 1200, 1439, 1440, 1535, 1536, 1920, 2048];
      await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      await page.getByTestId('taxpayer-overview-bento').waitFor({ state: 'visible', timeout: 5000 });
      for (const width of keyWidths) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `/dashboard docOverflow at ${width}px (scrollWidth=${health.sw})`);
        assert.equal(health.headerOverflow, false, `/dashboard headerOverflow at ${width}px`);
        assert.equal(health.clippedControls, 0, `/dashboard clippedControls at ${width}px`);
        const shellGeom = await page.evaluate(() => {
          const rail = document.querySelector('[data-testid="taxpayer-reference-rail"]');
          const main = document.querySelector('main');
          return {
            railW: rail ? Math.round(rail.getBoundingClientRect().width) : 0,
            mainLeft: main ? Math.round(main.getBoundingClientRect().left) : 0,
            mobileHdr: Boolean(document.querySelector('[data-testid="citizen-mobile-header"]')),
            mobileDock: Boolean(document.querySelector('[data-testid="citizen-mobile-bottom-nav"]')),
          };
        });
        if (width <= 900) {
          assert.equal(shellGeom.railW, 0, `Rail must be hidden at ${width}px`);
          assert.equal(shellGeom.mobileHdr, true, `Mobile header must render at ${width}px`);
          assert.equal(shellGeom.mobileDock, true, `Mobile bottom dock must render at ${width}px`);
        } else {
          assert.equal(shellGeom.mobileHdr, false, `Mobile header must not render >=901px (${width}px)`);
          assert.equal(shellGeom.mobileDock, false, `Mobile bottom dock must not render >=901px (${width}px)`);
          assert.equal(shellGeom.mainLeft, shellGeom.railW, `Main offset must match rail width at ${width}px`);
          if (width >= 1536) assert.equal(shellGeom.railW, 250);
          else if (width >= 1440) assert.equal(shellGeom.railW, 240);
          else if (width === 1439) assert.equal(shellGeom.railW, 239);
          else if (width === 1024 || width === 901) assert.equal(shellGeom.railW, 180);
        }
      }

      // Check Dark+BN dashboard at mobile 320px and desktop 1280px, then restore Light+EN
      await page.setViewportSize({ width: 320, height: viewportHeightFor(320) });
      await setThemeMode(page, 'dark');
      await page.getByTestId('citizen-mobile-menu-trigger').click();
      await page.getByTestId('mobile-menu-lang-switch').click();
      await page.getByTestId('citizen-menu-close').click();
      assert.equal((await measureViewportHealth(page)).docOverflow, false, '/dashboard Dark+BN docOverflow at 320px');
      await setThemeMode(page, 'light');
      await page.getByTestId('citizen-mobile-menu-trigger').click();
      await page.getByTestId('mobile-menu-lang-switch').click();
      await page.getByTestId('citizen-menu-close').click();

      await page.setViewportSize({ width: 1280, height: viewportHeightFor(1280) });
      await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      await setThemeMode(page, 'dark');
      await page.getByTestId('rail-lang-switch').click();
      assert.equal((await measureViewportHealth(page)).docOverflow, false, '/dashboard Dark+BN docOverflow at 1280px');
      await page.getByTestId('rail-lang-switch').click();
      await setThemeMode(page, 'light');

      await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
      await page.getByTestId('profile-summary-bar').waitFor({ state: 'visible', timeout: 5000 });
      const profileFieldCount = await page.locator('[data-testid^="profile-field-"]').count();
      assert.ok(profileFieldCount >= 24, `Expected >=24 profile fields on /profile, got ${profileFieldCount}`);
      for (const width of [320, 650, 651, 1280, 1920]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `/profile docOverflow at ${width}px`);
        assert.equal(health.clippedControls, 0, `/profile clippedControls at ${width}px`);
      }

      await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      for (const width of [1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const dashGeom = await inspectTableGeometry(page, '[data-testid="dashboard-unified-table"]', { checkDesktopNoOverflow: true });
        assert.ok(dashGeom.tableCount >= 1, `/dashboard must render RecentPaymentsTable (T01) at ${width}px`);
        assert.deepEqual(dashGeom.issues, [], `/dashboard table geometry issues at ${width}px: ${dashGeom.issues.join('; ')}`);
      }
      tableConsumerResults['T01'] = { status: 'PASS', checkId: 'M05-dashboard-profile-beneficiaries-matrix', detail: 'Dashboard RecentPaymentsTable T01 verified at 1024px & 1280px' };
      tableConsumerResults['T02'] = { status: 'SSR_RECONCILED', checkId: 'M05-dashboard-profile-beneficiaries-matrix', detail: 'DashboardAccountServiceRecords T02 is intentionally retained test-only SSR component replaced on live /dashboard by RecentPaymentsTable + TaxLedgerSection per Milestone 01 disposition' };

      await page.goto(`${baseUrl}/beneficiaries`, { waitUntil: 'networkidle' });
      await page.getByTestId('beneficiaries-shared-toolbar').waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [320, 390, 650, 651, 768, 1280, 1920]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `/beneficiaries docOverflow at ${width}px`);
        assert.equal(health.clippedControls, 0, `/beneficiaries clippedControls at ${width}px`);
        if (width >= 1024) {
          const benGeom = await inspectTableGeometry(page, '[data-testid="beneficiaries-unified-table"]', { checkDesktopNoOverflow: true });
          assert.ok(benGeom.tableCount >= 1, `/beneficiaries must render beneficiary table (T08) at ${width}px`);
          assert.deepEqual(benGeom.issues, [], `/beneficiaries table geometry issues at ${width}px: ${benGeom.issues.join('; ')}`);
          if (width === 1280) {
            tableConsumerResults['T08'] = { status: 'PASS', checkId: 'M05-dashboard-profile-beneficiaries-matrix', detail: 'Beneficiaries directory table T08 verified across desktop breakpoints' };
          }
        }
      }
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.locator('tbody tr').first().locator('[data-testid^="beneficiary-profile-link-"]').click();
      const timelineDlg = page.locator('#beneficiary-timeline-dialog');
      await timelineDlg.waitFor({ state: 'visible', timeout: 5000 });
      await timelineDlg.getByRole('button', { name: /^Table$/i }).click();
      const timelineGeom = await inspectTableGeometry(page, '#beneficiary-timeline-dialog', { checkDesktopNoOverflow: true });
      assert.ok(timelineGeom.tableCount >= 1, '#beneficiary-timeline-dialog (T09) must render AppTable at 1280px');
      assert.deepEqual(timelineGeom.issues, [], `#beneficiary-timeline-dialog table geometry issues at 1280px: ${timelineGeom.issues.join('; ')}`);
      tableConsumerResults['T09'] = { status: 'PASS', checkId: 'M05-dashboard-profile-beneficiaries-matrix', detail: 'BeneficiaryTimelineDialog table T09 verified at 1280px' };
      await page.keyboard.press('Escape');
      await timelineDlg.waitFor({ state: 'detached', timeout: 4000 });

      for (const vpWidth of [390, 1280]) {
        await page.setViewportSize({ width: vpWidth, height: viewportHeightFor(vpWidth) });
        await page.getByRole('button', { name: /Add (?:New )?Beneficiary/i }).click();
        const addDlg = page.locator('#add-beneficiary-dialog');
        await addDlg.waitFor({ state: 'visible', timeout: 5000 });
        const box = await addDlg.boundingBox();
        assert.ok(box && box.x >= -1 && box.x + box.width <= vpWidth + 1, `#add-beneficiary-dialog exceeds ${vpWidth}px`);
        await page.keyboard.press('Escape');
        await addDlg.waitFor({ state: 'detached', timeout: 4000 });
      }

      const routeTableIds = {
        '/drafts': 'T10',
        '/corrections': 'T11',
        '/certificates': 'T12',
        '/legal': 'T22',
      };
      for (const route of ['/drafts', '/corrections', '/certificates', '/legal']) {
        await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
        for (const width of [1024, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          assert.equal((await measureViewportHealth(page)).docOverflow, false, `${route} docOverflow at ${width}px`);
          const routeGeom = await inspectTableGeometry(page, 'main', { checkDesktopNoOverflow: true });
          assert.ok(routeGeom.tableCount >= 1, `${route} must render ${routeTableIds[route]} table at ${width}px`);
          assert.deepEqual(routeGeom.issues, [], `${route} table geometry issues at ${width}px: ${routeGeom.issues.join('; ')}`);
        }
        tableConsumerResults[routeTableIds[route]] = {
          status: 'PASS',
          checkId: route === '/legal' ? 'P05-rendered-pdf-raster-inspection' : 'M02-history-14-viewports-table-scroll-and-pagination',
          detail: `${route} table ${routeTableIds[route]} verified across 1024px & 1280px`,
        };
        if (route === '/certificates') {
          await page.setViewportSize({ width: 1280, height: 900 });
          const viewCertBtn = page.locator('[data-testid="payment-certificates-section"] tbody tr').first().getByRole('button', { name: /^View$/i });
          await viewCertBtn.click();
          const certDlg = page.locator('#payment-certificate-dialog');
          await certDlg.waitFor({ state: 'visible', timeout: 5000 });
          for (const width of [1024, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            const certTableGeom = await inspectTableGeometry(page, '#payment-certificate-dialog [data-testid="payment-certificate-allocation-table"]', {
              checkDesktopNoOverflow: true,
              checkCellGeometry: true,
              checkTypography: false,
            });
            assert.ok(certTableGeom.tableCount >= 1, `#payment-certificate-dialog (T24) must render allocation table at ${width}px`);
            assert.deepEqual(certTableGeom.issues, [], `#payment-certificate-dialog (T24) geometry issues at ${width}px: ${certTableGeom.issues.join('; ')}`);
          }
          tableConsumerResults['T24'] = { status: 'PASS', checkId: 'P05-rendered-pdf-raster-inspection', detail: 'Combined Payment Certificate dialog allocation table T24 verified across 1024px & 1280px' };
          await page.keyboard.press('Escape');
          await certDlg.waitFor({ state: 'detached', timeout: 4000 });
        }
      }
      return 'Verified /dashboard, /profile (24 fields), /beneficiaries, /drafts, /corrections, /certificates (#payment-certificate-dialog T24) & /legal across breakpoints, M17 table geometry (incl T02 SSR_RECONCILED), Dark+BN & dialog geometry';
    });

    await recordCheck('M06-payment-forms-previews-dropdowns-matrix', async () => {
      await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
      const allTaxModal = page.locator('#shared-pay-tax-modal');
      await allTaxModal.waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [320, 390, 1280, 1920]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `/all-taxes docOverflow at ${width}px`);
        const dlgBox = await allTaxModal.boundingBox();
        assert.ok(dlgBox && dlgBox.width <= width + 1, `#shared-pay-tax-modal overflows ${width}px`);
      }

      // Advance through Stages 1 -> 2 -> 3 Preview with multiline EN/BN remarks and check 320px/1280px wrapping
      await page.setViewportSize({ width: 1280, height: 900 });
      const allTaxStartNew = page.getByTestId('alltax-start-new-btn');
      if (await allTaxStartNew.isVisible({ timeout: 2000 }).catch(() => false)) {
        await allTaxStartNew.click();
      }
      await page.getByTestId('alltax-own-taxpayer-checkbox').click();
      await page.getByTestId('alltax-continue-heads-btn').click();
      await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('head-checkbox-125').click();
      await page.getByTestId('head-amount-input-125').fill('2500');
      await page.getByTestId('alltax-parent-remarks-input').fill('Viewport wrap note\nবাংলা প্রিভিউ মন্তব্য লাইন');
      await page.getByTestId('alltax-continue-preview-btn').click();
      await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [320, 1024, 1280]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `AllTax Stage 3 preview docOverflow at ${width}px`);
        const remarksBox = await page.getByTestId('alltax-preview-remarks').boundingBox();
        assert.ok(remarksBox && remarksBox.width <= width, `AllTax preview remarks overflows at ${width}px`);
        if (width >= 1024) {
          const previewTableGeom = await inspectTableGeometry(page, '[data-testid="all-tax-preview-step"]', { checkDesktopNoOverflow: true });
          assert.ok(previewTableGeom.tableCount >= 2, `AllTax Stage 3 preview must render allocation (T13) & remarks KV (T14) tables at ${width}px`);
          assert.deepEqual(previewTableGeom.issues, [], `AllTax Stage 3 preview table geometry issues at ${width}px: ${previewTableGeom.issues.join('; ')}`);
        }
      }
      tableConsumerResults['T13'] = { status: 'PASS', checkId: 'P05-rendered-pdf-raster-inspection', detail: 'AllTax Stage 3 allocations preview table T13 verified across 1024px & 1280px' };
      tableConsumerResults['T14'] = { status: 'PASS', checkId: 'P05-rendered-pdf-raster-inspection', detail: 'AllTax Stage 3 remarks KV table T14 verified across 1024px & 1280px' };

      // Gift Tax layout check across 320, 390, 1280, 1920 + Stage 4 tables (T17, T18, T19, T21) + Sample Document table (T25)
      await page.goto(`${baseUrl}/gift-tax`, { waitUntil: 'networkidle' });
      const giftModal = page.locator('#shared-pay-tax-modal');
      await giftModal.waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [320, 390, 1280, 1920]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `/gift-tax docOverflow at ${width}px`);
        const dlgBox = await giftModal.boundingBox();
        assert.ok(dlgBox && dlgBox.width <= width + 1, `/gift-tax modal overflows ${width}px`);
      }
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.getByTestId('gift-donor-confirmed').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByRole('combobox', { name: /Relationship/i }).click();
      await page.getByRole('option', { name: /^Mother$/i }).click();
      await page.getByTestId('gift-donee-tin-input').fill('992384102938');
      await page.getByRole('button', { name: /Search Donee TIN/i }).click();
      await page.getByTestId('gift-add-donee-btn').click();
      await page.getByTestId('gift-stage1-next-btn').click();
      await page.getByTestId('gift-stage-2').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('gift-amount-input').fill('520001');
      const vpGiftDateGroup = page.locator('[data-testid="gift-stage-2"] [role="group"]').first();
      await vpGiftDateGroup.locator('[role="spinbutton"]').first().click();
      await page.keyboard.type('10042026');
      await page.getByTestId('gift-stage2-next-btn').click();
      await page.getByTestId('gift-tax-payer-stage').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('gift-final-remarks-textarea').fill('Viewport matrix T21 remarks');
      await page.getByTestId('gift-stage3-next-btn').click();
      await page.getByTestId('gift-stage-4').waitFor({ state: 'visible', timeout: 5000 });
      const giftStage4TableSpecs = [
        { tid: 'T17', testId: 'gift-preview-parties-table', expectedPattern: /Donor.*Donee|Masked name/i, minRows: 4 },
        { tid: 'T18', testId: 'gift-preview-info-table', expectedPattern: /Date of gift.*Gift amount/is, minRows: 6 },
        { tid: 'T19', testId: 'gift-preview-calculation-table', expectedPattern: /Exemption Status.*Taxable Amount/is, minRows: 5 },
        { tid: 'T21', testId: 'gift-preview-remarks-table', expectedPattern: /Viewport matrix T21 remarks/i, minRows: 1 },
      ];
      for (const width of [1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        for (const spec of giftStage4TableSpecs) {
          const tableSelector = `[data-testid="${spec.testId}"]`;
          const geom = await inspectTableGeometry(page, tableSelector, { checkDesktopNoOverflow: true });
          assert.equal(geom.tableCount, 1, `GiftTax Stage 4 ${spec.tid} (${spec.testId}) must render exactly 1 table at ${width}px, got ${geom.tableCount}`);
          assert.deepEqual(geom.issues, [], `GiftTax Stage 4 ${spec.tid} (${spec.testId}) geometry issues at ${width}px: ${geom.issues.join('; ')}`);
          const rowCount = await page.locator(`${tableSelector} tbody tr`).count();
          assert.ok(rowCount >= spec.minRows, `GiftTax Stage 4 ${spec.tid} expected >= ${spec.minRows} rows at ${width}px, got ${rowCount}`);
          assert.match(await page.locator(tableSelector).innerText(), spec.expectedPattern, `GiftTax Stage 4 ${spec.tid} missing expected data at ${width}px`);
        }
      }
      for (const spec of giftStage4TableSpecs) {
        tableConsumerResults[spec.tid] = { status: 'PASS', checkId: 'M06-payment-forms-previews-dropdowns-matrix', detail: `GiftTax Stage 4 preview table ${spec.tid} (${spec.testId}) verified individually across 1024px & 1280px` };
      }
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.getByTestId('gift-edit-valuation-btn').click();
      await page.getByTestId('gift-stage-2').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('gift-amount-input').fill('18000');
      await page.getByTestId('gift-stage2-next-btn').click();
      await page.getByTestId('gift-proceed-channel-btn').click();
      await page.getByTestId('gift-simulated-no-tax-view').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('gift-tax-sample-certificate-action').click();
      const vpGiftSampleDoc = page.getByTestId('gift-tax-sample-certificate');
      await vpGiftSampleDoc.waitFor({ state: 'visible', timeout: 5000 });
      const t25Geom = await inspectTableGeometry(page, '[data-testid="gift-tax-sample-certificate"]', {
        checkDesktopNoOverflow: true,
        checkCellGeometry: true,
        checkTypography: false,
      });
      assert.ok(t25Geom.tableCount >= 1, 'GiftTaxSampleDocument (T25) must render breakdown table at 1280px');
      assert.deepEqual(t25Geom.issues, [], `GiftTaxSampleDocument (T25) geometry issues at 1280px: ${t25Geom.issues.join('; ')}`);
      tableConsumerResults['T25'] = { status: 'PASS', checkId: 'P05-rendered-pdf-raster-inspection', detail: 'GiftTaxSampleDocument breakdown table T25 verified at 1280px' };
      await page.keyboard.press('Escape');
      await vpGiftSampleDoc.waitFor({ state: 'detached', timeout: 4000 });

      // Travel Tax modal + passport autocomplete dropdown bounds across 390px and 1280px + Stage 3 preview tables (T15, T16)
      await page.goto(`${baseUrl}/travel-tax`, { waitUntil: 'networkidle' });
      const travelModal = page.locator('#shared-pay-tax-modal');
      await travelModal.waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const passportInput = page.getByRole('combobox', { name: /Passport Number/i });
        await passportInput.click();
        await passportInput.fill('TEST23');
        const listbox = page.locator('#bd-passport-suggestions');
        await listbox.waitFor({ state: 'visible', timeout: 4000 });
        const box = await listbox.boundingBox();
        assert.ok(box && box.x >= -1 && box.x + box.width <= width + 1, `Travel Tax listbox overflows ${width}px`);
        await page.keyboard.press('Escape');
        await listbox.waitFor({ state: 'hidden', timeout: 3000 });
      }
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST123456');
      await page.getByRole('button', { name: /Check Passport/i }).click();
      await page.getByRole('button', { name: /Confirm Passenger/i }).click();
      await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
      await page.getByTestId('travel-stage-2').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByRole('combobox', { name: /Land Port/i }).click();
      await page.getByRole('option', { name: /Benapole/i }).click();
      await page.getByLabel(/Travel Destination/i).fill('Kolkata, India');
      const vpTravelDateGroup = page.locator('[data-testid="travel-stage-2"] [role="group"]').first();
      await vpTravelDateGroup.locator('[role="spinbutton"]').first().click();
      await page.keyboard.type('15012027');
      await page.getByRole('button', { name: /Proceed to Preview/i }).click();
      await page.getByTestId('travel-stage-3').waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const travelStage3Geom = await inspectTableGeometry(page, '[data-testid="travel-stage-3"]', { checkDesktopNoOverflow: true });
        assert.ok(travelStage3Geom.tableCount >= 2, `TravelTax Stage 3 must render details (T15) & passenger (T16) tables at ${width}px, got ${travelStage3Geom.tableCount}`);
        assert.deepEqual(travelStage3Geom.issues, [], `TravelTax Stage 3 table geometry issues at ${width}px: ${travelStage3Geom.issues.join('; ')}`);
      }
      tableConsumerResults['T15'] = { status: 'PASS', checkId: 'P05-rendered-pdf-raster-inspection', detail: 'TravelTax Stage 3 travel details KV table T15 verified across 1024px & 1280px' };
      tableConsumerResults['T16'] = { status: 'PASS', checkId: 'P05-rendered-pdf-raster-inspection', detail: 'TravelTax Stage 3 passenger breakdown table T16 verified across 1024px & 1280px' };
      return 'Verified AllTax/Gift/Travel modal geometries, Stage 3/4 preview tables (T13-T19, T21, T25), multiline preview wrapping & dropdown listbox bounds';
    });

    await recordCheck('M07-loading-error-empty-states-matrix', async () => {
      // Home2 search validation / error states (too_short, invalid, not_found) at 320px & 1280px
      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
        for (const query of ['abc', '@@bad@@', 'SOHO-9999-MISSING']) {
          const searchField = page.getByTestId('home2-reference').first();
          await searchField.fill(query);
          await searchField.press('Enter');
          const alertDlg = page.locator('[role="dialog"]').first();
          await alertDlg.waitFor({ state: 'visible', timeout: 4000 });
          const dlgBox = await alertDlg.boundingBox();
          assert.ok(dlgBox && dlgBox.width <= width + 1, `Search error dialog for '${query}' overflows ${width}px`);
          const health = await measureViewportHealth(page);
          assert.equal(health.docOverflow, false, `Search error docOverflow at ${width}px`);
          await page.keyboard.press('Escape');
          await alertDlg.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
        }
      }

      // Sign out of User1, verify walk-in Gift Tax payer summary KV table (T20) across [1024, 1280], then sign into clean secondary account (user3)
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
      const logoutBtn = page.locator('#citizen-login-modal').getByRole('button', { name: /Logout|লগআউট/i });
      if ((await logoutBtn.count()) > 0 && (await logoutBtn.isVisible().catch(() => false))) {
        await logoutBtn.click();
      }
      await page.goto(`${baseUrl}/gift-tax`, { waitUntil: 'networkidle' });
      await page.getByTestId('payment-access-walkin-btn').click();
      await page.getByTestId('gift-donor-tin-input').fill('882349102384');
      await page.getByRole('button', { name: /Search Donor TIN/i }).click();
      await page.getByTestId('gift-add-donor-btn').click();
      await page.getByTestId('gift-donor-confirmed').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByRole('combobox', { name: /Relationship/i }).click();
      await page.getByRole('option', { name: /^Mother$/i }).click();
      await page.getByTestId('gift-donee-tin-input').fill('992384102938');
      await page.getByRole('button', { name: /Search Donee TIN/i }).click();
      await page.getByTestId('gift-add-donee-btn').click();
      await page.getByTestId('gift-stage1-next-btn').click();
      await page.getByTestId('gift-stage-2').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('gift-amount-input').fill('520001');
      const walkinGiftDateGroup = page.locator('[data-testid="gift-stage-2"] [role="group"]').first();
      await walkinGiftDateGroup.locator('[role="spinbutton"]').first().click();
      await page.keyboard.type('10042026');
      await page.getByTestId('gift-stage2-next-btn').click();
      await page.getByTestId('gift-tax-payer-stage').waitFor({ state: 'visible', timeout: 5000 });
      await page.getByTestId('gift-payer-name-input').fill('Md. Karim Uddin');
      await page.getByTestId('gift-payer-mobile-input').fill('01711223344');
      await page.getByTestId('gift-payer-email-input').fill('karim@example.com');
      await page.getByTestId('gift-payer-tin-input').fill('554487213600');
      await page.getByTestId('gift-stage3-next-btn').click();
      await page.getByTestId('gift-stage-4').waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const t20Geom = await inspectTableGeometry(page, '[data-testid="gift-preview-payer-summary"]', { checkDesktopNoOverflow: true });
        assert.ok(t20Geom.tableCount >= 1, `Walk-in GiftTax Stage 4 must render payer summary table (T20) at ${width}px`);
        assert.deepEqual(t20Geom.issues, [], `Walk-in GiftTax T20 geometry issues at ${width}px: ${t20Geom.issues.join('; ')}`);
      }
      tableConsumerResults['T20'] = { status: 'PASS', checkId: 'P05-rendered-pdf-raster-inspection', detail: 'Walk-in GiftTax Stage 4 payer summary KV table T20 verified across 1024px & 1280px' };

      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
      const accInput = page.locator('#demo-account-autocomplete');
      await accInput.waitFor({ state: 'visible', timeout: 8000 });
      await accInput.click();
      await accInput.fill('user3');
      const user3Opt = page.locator('[role="option"]').filter({ hasText: /user3/i }).first();
      await user3Opt.waitFor({ state: 'visible', timeout: 5000 });
      await user3Opt.click();
      await page.getByLabel(/^Password/i).fill('user3');
      await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
      await page.getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill('123456');
      await page.getByRole('button', { name: /Verify code/i }).click();
      await page.waitForURL((u) => u.pathname.endsWith('/dashboard'), { timeout: 10000 });
      const noticeDlg = page.locator('#first-login-notice-dialog');
      if (await noticeDlg.isVisible().catch(() => false)) {
        await noticeDlg.getByRole('button', { name: /Acknowledge|Close notification/i }).first().click();
      }

      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
        await page.getByTestId('registration-not-linked').waitFor({ state: 'visible', timeout: 5000 });
        assert.equal((await measureViewportHealth(page)).docOverflow, false, `user3 /profile docOverflow at ${width}px`);

        await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
        assert.equal(await page.locator('tbody tr').count(), 0, 'Fresh user3 /history must render empty state with 0 rows');
        assert.equal((await measureViewportHealth(page)).docOverflow, false, `user3 empty /history docOverflow at ${width}px`);

        await page.goto(`${baseUrl}/beneficiaries`, { waitUntil: 'networkidle' });
        assert.equal((await measureViewportHealth(page)).docOverflow, false, `user3 empty /beneficiaries docOverflow at ${width}px`);

        await page.goto(`${baseUrl}/notifications`, { waitUntil: 'networkidle' });
        assert.equal((await measureViewportHealth(page)).docOverflow, false, `user3 /notifications docOverflow at ${width}px`);
      }
      return 'Verified Home2 lookup error dialogs, secondary unlinked profile banner, and empty /history, /beneficiaries & /notifications states across 320px/1280px';
    });

    assert.deepEqual(errors, [], `Unexpected console/page errors: ${errors.join(' | ')}`);
    return `14-Viewport Matrix Verification PASS (${VIEWPORTS_14.length} viewports, ${checks.length}/7 checks, 0 overflow, 0 errors)`;
  } finally {
    const reportPayload = {
      sourceSha: options.sourceSha || process.env.GITHUB_SHA || process.env.SOURCE_SHA || null,
      sourceDigest: options.sourceDigest || process.env.SOURCE_DIGEST || null,
      generatedAt: new Date().toISOString(),
      viewportsCovered: VIEWPORTS_14,
      totalConsoleErrors: errors.length,
      checks,
      viewportMeasurements: viewportResults,
      tableConsumerResults,
    };
    const jsonOutPath = options.jsonOutPath || process.env.CI_VIEWPORT_REPORT_PATH;
    if (jsonOutPath) {
      fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
      fs.writeFileSync(jsonOutPath, `${JSON.stringify(reportPayload, null, 2)}\n`, 'utf8');
    }
    page.off('pageerror', onPageError);
    page.off('console', onConsole);
  }
}

module.exports = { VIEWPORTS_14, runViewportMatrixVerification };

if (require.main === module) {
  const { chromium, launchOptions } = loadPlaywrightChromium();
  const baseUrlArg = process.argv.find((a) => a.startsWith('--base-url='));
  const jsonArg = process.argv.find((a) => a.startsWith('--json-out='));
  const shaArg = process.argv.find((a) => a.startsWith('--source-sha='));
  const digestArg = process.argv.find((a) => a.startsWith('--source-digest='));
  const jsonOutPath = jsonArg ? jsonArg.slice('--json-out='.length) : undefined;
  const sourceSha = shaArg ? shaArg.slice('--source-sha='.length) : undefined;
  const sourceDigest = digestArg ? digestArg.slice('--source-digest='.length) : undefined;
  (async () => {
    let viteServer = null;
    let targetUrl = baseUrlArg ? baseUrlArg.slice('--base-url='.length) : '';
    if (!targetUrl) {
      const { createServer } = await import('vite');
      viteServer = await createServer({ server: { host: '127.0.0.1', port: 4176, strictPort: true } });
      await viteServer.listen();
      targetUrl = 'http://127.0.0.1:4176';
    }
    const browser = await chromium.launch(launchOptions);
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const summary = await runViewportMatrixVerification(page, targetUrl, { jsonOutPath, sourceSha, sourceDigest });
      console.log(summary);
    } finally {
      await browser.close();
      if (viteServer) await viteServer.close();
    }
  })().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
