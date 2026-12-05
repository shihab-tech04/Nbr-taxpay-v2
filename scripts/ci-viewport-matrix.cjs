const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const VIEWPORTS_14 = [320, 360, 390, 414, 480, 650, 651, 767, 768, 1023, 1024, 1280, 1440, 1920];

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
  await page.getByRole('button', { name: /Continue with OTP/i }).click();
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

async function runViewportMatrixVerification(page, baseUrl = 'http://127.0.0.1:4176', options = {}) {
  const errors = [];
  const checks = [];
  const viewportResults = [];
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
      return `Verified Home2 across all ${VIEWPORTS_14.length} viewports + 650px/651px modal boundary`;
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
        if (width <= 650) {
          const tableMetrics = await page.evaluate(() => {
            const container = document.querySelector('.MuiTableContainer-root');
            if (!container) return { exists: false, overflowsInsideContainer: false, canScroll: false };
            const prev = container.scrollLeft;
            container.scrollLeft = 40;
            const moved = container.scrollLeft > prev;
            container.scrollLeft = 0;
            return {
              exists: true,
              overflowsInsideContainer: container.scrollWidth > container.clientWidth,
              canScroll: moved,
            };
          });
          assert.equal(tableMetrics.exists, true);
          assert.equal(tableMetrics.overflowsInsideContainer, true, `AppTable container must contain wide table at ${width}px`);
          assert.equal(tableMetrics.canScroll, true, `AppTable container must scroll horizontally at ${width}px`);
        }
        viewportResults.push({ width, route: '/history', ...health });
      }

      await page.setViewportSize({ width: 1280, height: 900 });
      assert.equal(await page.locator('tbody tr').count(), 10, 'Default pagination page 1 must show 10 rows');
      await page.getByRole('button', { name: /Go to next page/i }).click();
      assert.equal(await page.locator('tbody tr').count(), totalSeeded - 10, 'Page 2 must show remaining rows');
      await page.getByRole('combobox', { name: /Rows per page/i }).click();
      await page.getByRole('option', { name: '25' }).click();
      assert.equal(await page.locator('tbody tr').count(), totalSeeded, 'Rows per page = 25 must show all rows');
      await page.getByRole('combobox', { name: /Rows per page/i }).click();
      await page.getByRole('option', { name: '10' }).click();
      assert.equal(await page.locator('tbody tr').count(), 10);
      return `Verified /history across all ${VIEWPORTS_14.length} viewports, horizontal AppTable scroll, and pagination (10/page -> p2 -> 25/page)`;
    });

    await recordCheck('M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area', async () => {
      // Check 650px bottom sheet + safe area vs 651px centered dialog on ReceiptModal + nested CorrectionRequestModal LIFO
      for (const vpWidth of [390, 650, 651, 1280]) {
        await page.setViewportSize({ width: vpWidth, height: viewportHeightFor(vpWidth) });
        const targetBtn = page.locator('tbody tr').filter({ hasText: 'SOHO-2026-98124' }).getByRole('button', { name: /^Details$/i });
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
          await page.getByTestId('citizen-mobile-menu-trigger').click();
          await page.getByTestId('mobile-menu-theme-toggle').click();
          await page.getByTestId('mobile-menu-lang-switch').click();
          await page.getByTestId('citizen-menu-close').click();
          const darkBn = await measureViewportHealth(page);
          assert.equal(darkBn.docOverflow, false, `${route} Dark+BN docOverflow at ${width}px`);
          await page.getByTestId('citizen-mobile-menu-trigger').click();
          await page.getByTestId('mobile-menu-theme-toggle').click();
          await page.getByTestId('mobile-menu-lang-switch').click();
          await page.getByTestId('citizen-menu-close').click();
          const lightEn = await measureViewportHealth(page);
          assert.equal(lightEn.docOverflow, false, `${route} Light+EN docOverflow at ${width}px`);
        }
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
        await page.getByTestId('profile-theme-toggle').click();
        await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
        for (const width of [1440, 1920]) {
          await page.setViewportSize({ width, height: viewportHeightFor(width) });
          await page.getByTestId('rail-lang-switch').click();
          const darkBn = await measureViewportHealth(page);
          assert.equal(darkBn.docOverflow, false, `${route} Dark+BN docOverflow at ${width}px`);
          await page.getByTestId('rail-lang-switch').click();
        }
        await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
        await page.getByTestId('profile-theme-toggle').click();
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
      await page.getByTestId('citizen-mobile-menu-trigger').click();
      await page.getByTestId('mobile-menu-theme-toggle').click();
      await page.getByTestId('mobile-menu-lang-switch').click();
      await page.getByTestId('citizen-menu-close').click();
      assert.equal((await measureViewportHealth(page)).docOverflow, false, '/dashboard Dark+BN docOverflow at 320px');
      await page.getByTestId('citizen-mobile-menu-trigger').click();
      await page.getByTestId('mobile-menu-theme-toggle').click();
      await page.getByTestId('mobile-menu-lang-switch').click();
      await page.getByTestId('citizen-menu-close').click();

      await page.setViewportSize({ width: 1280, height: viewportHeightFor(1280) });
      await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
      await page.getByTestId('profile-theme-toggle').click();
      await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      await page.getByTestId('rail-lang-switch').click();
      assert.equal((await measureViewportHealth(page)).docOverflow, false, '/dashboard Dark+BN docOverflow at 1280px');
      await page.getByTestId('rail-lang-switch').click();
      await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
      await page.getByTestId('profile-theme-toggle').click();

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

      await page.goto(`${baseUrl}/beneficiaries`, { waitUntil: 'networkidle' });
      await page.getByTestId('beneficiaries-shared-toolbar').waitFor({ state: 'visible', timeout: 5000 });
      for (const width of [320, 390, 650, 651, 768, 1280, 1920]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `/beneficiaries docOverflow at ${width}px`);
        assert.equal(health.clippedControls, 0, `/beneficiaries clippedControls at ${width}px`);
      }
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
      return 'Verified /dashboard, /profile (24 fields), and /beneficiaries across key breakpoints, Dark+BN & dialog geometry';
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
      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: viewportHeightFor(width) });
        const health = await measureViewportHealth(page);
        assert.equal(health.docOverflow, false, `AllTax Stage 3 preview docOverflow at ${width}px`);
        const remarksBox = await page.getByTestId('alltax-preview-remarks').boundingBox();
        assert.ok(remarksBox && remarksBox.width <= width, `AllTax preview remarks overflows at ${width}px`);
      }

      // Gift Tax layout check across 320, 390, 1280, 1920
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

      // Travel Tax modal + passport autocomplete dropdown bounds across 390px and 1280px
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
      return 'Verified AllTax/Gift/Travel modal geometries, Stage 3 multiline preview wrapping & dropdown listbox bounds';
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

      // Sign out of User1 and sign into clean secondary account (user3) to verify unlinked profile & empty states across 320px & 1280px
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
      const logoutBtn = page.locator('#citizen-login-modal').getByRole('button', { name: /Logout|লগআউট/i });
      if ((await logoutBtn.count()) > 0 && (await logoutBtn.isVisible().catch(() => false))) {
        await logoutBtn.click();
      }
      const accInput = page.locator('#demo-account-autocomplete');
      await accInput.waitFor({ state: 'visible', timeout: 8000 });
      await accInput.click();
      await accInput.fill('user3');
      const user3Opt = page.locator('[role="option"]').filter({ hasText: /user3/i }).first();
      await user3Opt.waitFor({ state: 'visible', timeout: 5000 });
      await user3Opt.click();
      await page.getByLabel(/^Password/i).fill('user3');
      await page.getByRole('button', { name: /Continue with OTP/i }).click();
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
