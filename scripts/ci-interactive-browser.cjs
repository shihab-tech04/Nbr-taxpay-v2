process.env.DISABLE_HMR = 'true';
const assert = require('node:assert/strict');
const TYPOGRAPHY_EXCEPTIONS = require('../src/design-system/theme/typographyExceptions.json');

async function assertMobileNavbar(page, routeLabel) {
  const prevVp = page.viewportSize();
  try {
    for (const vp of [
      { width: 320, height: 568 },
      { width: 375, height: 812 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      const metrics = await page.evaluate(async () => {
        // Responsive state updates and font reflow must settle before measuring
        // the layout. Do not poll for a passing measurement or hide overflow.
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const vw = window.innerWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        const docOverflow = scrollWidth > vw;
        const header = document.querySelector('header');
        const headerOverflow = header ? header.scrollWidth > vw : false;
        const clipped = Array.from(document.querySelectorAll('header a, header button')).filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && (rect.left < -1 || rect.right > vw + 1);
        }).length;
        const dialogClipped = Array.from(document.querySelectorAll('[role="dialog"]')).some((el) => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && (rect.left < -1 || rect.right > vw + 1);
        });
        const overflowElements = docOverflow ? Array.from(document.querySelectorAll('body *'))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.right > vw || r.left < 0);
          })
          .slice(0, 24)
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { tag: el.tagName, id: el.id, testId: el.getAttribute('data-testid'), className: el.getAttribute('class')?.slice(0, 160), left: r.left, right: r.right };
          }) : [];
        return { docOverflow, headerOverflow, clipped, dialogClipped, scrollWidth, vw, overflowElements };
      });
      assert.equal(metrics.docOverflow, false, `${routeLabel} docOverflow at ${vp.width}: ${JSON.stringify(metrics)}`);
      assert.equal(metrics.headerOverflow, false, `${routeLabel} headerOverflow at ${vp.width}`);
      assert.equal(metrics.clipped, 0, `${routeLabel} clipped header at ${vp.width}`);
      assert.equal(metrics.dialogClipped, false, `${routeLabel} dialogClipped at ${vp.width}`);
    }
  } finally {
    if (prevVp) await page.setViewportSize(prevVp);
  }
}

async function setThemeMode(page, mode) {
  await page.evaluate((m) => {
    window.localStorage.setItem('sohojkor_theme', m);
  }, mode);
  await page.reload({ waitUntil: 'networkidle' });
}

async function toggleHomeMobileLang(page) {
  const inlineLang = page.getByTestId('home-mobile-lang-switch');
  if (await inlineLang.isVisible().catch(() => false)) {
    await inlineLang.click();
    return;
  }
  await page.locator('[data-mobile-dock-more="true"]').first().click();
  await page.getByTestId('citizen-menu-dialog').waitFor({ state: 'visible' });
  await page.getByTestId('mobile-menu-lang-switch').click();
  await page.getByTestId('citizen-menu-close').click();
}

async function submitValidOtp(targetPage, code = '123456') {
  await targetPage.getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill(code);
  const verifyBtn = targetPage.getByRole('button', { name: /Verify code/i });
  if (await verifyBtn.isVisible().catch(() => false)) {
    await verifyBtn.click({ timeout: 2500 }).catch(() => {});
  }
}

async function readScopedLedgerStats(page, scope) {
  return page.evaluate((s) => {
    const raw = window.localStorage.getItem(`sohojkor_domain_${s}`);
    if (!raw) return { exists: false, txCount: 0, completedCount: 0, notifCount: 0, refs: [] };
    const parsed = JSON.parse(raw);
    const txs = Array.isArray(parsed?.transactions) ? parsed.transactions : [];
    const notifs = Array.isArray(parsed?.notifications) ? parsed.notifications : [];
    return {
      exists: true,
      txCount: txs.length,
      completedCount: txs.filter((t) => t.status === 'Completed').length,
      notifCount: notifs.length,
      refs: txs.map((t) => t.transactionRef),
    };
  }, scope);
}

async function assertFocusRestored(page, locator, label) {
  await locator.waitFor({ state: 'visible', timeout: 3000 });
  const handle = await locator.elementHandle();
  assert.ok(handle, `Expected trigger element for focus restoration (${label})`);
  await page.waitForFunction((el) => document.activeElement === el, handle, { timeout: 3000 });
  assert.equal(await locator.evaluate((el) => document.activeElement === el), true, `Focus did not return to ${label}`);
}

async function withConnectedBrowserPage(parentPage, port, fn, options = {}) {
  const { createServer } = await import('vite');
  const connectedUrl = 'https://connected-test.supabase.local';
  const connectedKey = 'sb_publishable_local_browser_test_key_0001';
  const server = await createServer({
    cacheDir: `node_modules/.vite-connected-${port}`,
    server: { host: '127.0.0.1', port, strictPort: true, hmr: false, watch: null },
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(connectedUrl),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(connectedKey),
    },
  });
  await server.listen();
  const baseUrl = `http://127.0.0.1:${port}`;
  const context = await parentPage.context().browser().newContext({ viewport: { width: 1280, height: 900 } });
  const cPage = await context.newPage();
  const cErrors = [];
  const allowConsolePattern = options.allowConsolePattern || null;
  cPage.on('pageerror', (err) => cErrors.push(err.message));
  cPage.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (allowConsolePattern && allowConsolePattern.test(txt)) return;
      cErrors.push(txt);
    }
  });
  try {
    const res = await fn({ page: cPage, baseUrl, connectedUrl, connectedKey });
    assert.deepEqual(cErrors, [], `Connected browser page errors: ${cErrors.join(' | ')}`);
    return res;
  } finally {
    await context.close();
    await server.close();
  }
}

async function selectDemoAccount(page, query, optionMatch) {
  const input = page.locator('#demo-account-autocomplete');
  await input.waitFor({ state: 'visible' });
  await input.click();
  await input.fill(query);
  const opt = page.locator('[role="option"]').filter({ hasText: optionMatch }).first();
  await opt.waitFor({ state: 'visible', timeout: 5000 });
  await opt.click();
}

async function collectTypographyViolations(page) {
  return page.evaluate((exceptions) => {
    const vw = window.innerWidth;
    const isPrint = typeof window.matchMedia === 'function' && window.matchMedia('print').matches;
    const matchesException = (el, fs) => {
      for (const ex of exceptions) {
        if (ex.viewport === '>=960px' && vw < 960) continue;
        if (ex.viewport === '<960px' && vw >= 960) continue;
        if (ex.viewport === '<=360px' && vw > 360) continue;
        if (ex.viewport === 'print/A4' && !isPrint) continue;
        if (el.matches(ex.selector) && fs >= ex.minPx - 0.1 && fs <= ex.maxPx + 0.1) return true;
      }
      return false;
    };
    const bad = [];
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('[inert]') || el.closest('[aria-hidden="true"]')) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const isFormControl = el.matches('input:not([type="hidden"]), textarea, select');
      const ownText = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
      if (!ownText && !isFormControl) continue;
      const fs = parseFloat(st.fontSize);
      if (fs < 13.99 && !matchesException(el, fs)) {
        const label = ownText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.name || el.id || 'control';
        bad.push(`${el.tagName}:${fs}px:${label.slice(0, 24)}`);
      }
      if (el.matches('input:not([type="hidden"]), textarea') && el.getAttribute('placeholder')) {
        const phFs = parseFloat(getComputedStyle(el, '::placeholder').fontSize);
        if (Number.isFinite(phFs) && phFs < 13.99 && !matchesException(el, phFs)) {
          bad.push(`${el.tagName}::placeholder:${phFs}px:${(el.getAttribute('placeholder') || '').slice(0, 24)}`);
        }
      }
    }
    return bad;
  }, TYPOGRAPHY_EXCEPTIONS);
}

async function runInteractiveChecks(page, baseUrl = 'http://127.0.0.1:4174', options = {}) {
  const errors = [];
  const scenarioEvidence = [];
  const consumerProofs = {};
  let firstFailure = null;
  const onPageError = (err) => errors.push(err.message);
  const onConsole = (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (/^WebSocket connection to 'ws:\/\/127\.0\.0\.1:\d+\//.test(txt)) return;
      errors.push(txt);
    }
  };
  page.on('pageerror', onPageError);
  page.on('console', onConsole);
  const origGoto = page.goto.bind(page);
  page.goto = async (url, gotoOpts) => {
    try {
      return await origGoto(url, gotoOpts && gotoOpts.waitUntil === 'networkidle' ? { ...gotoOpts, timeout: 12000 } : gotoOpts);
    } catch (err) {
      if (gotoOpts && gotoOpts.waitUntil === 'networkidle' && /Timeout/i.test(String(err && err.message))) {
        const res = await origGoto(url, { ...gotoOpts, waitUntil: 'load', timeout: 15000 });
        await page.waitForTimeout(250);
        return res;
      }
      throw err;
    }
  };
  const origReload = page.reload.bind(page);
  page.reload = async (reloadOpts) => {
    try {
      return await origReload(reloadOpts && reloadOpts.waitUntil === 'networkidle' ? { ...reloadOpts, timeout: 12000 } : reloadOpts);
    } catch (err) {
      if (reloadOpts && reloadOpts.waitUntil === 'networkidle' && /Timeout/i.test(String(err && err.message))) {
        const res = await origReload({ ...reloadOpts, waitUntil: 'load', timeout: 15000 });
        await page.waitForTimeout(250);
        return res;
      }
      throw err;
    }
  };

  const ensureSignedInDashboard = async () => {
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    if ((await page.locator('[data-testid="taxpayer-rail-pay-trigger"], [data-testid="citizen-mobile-menu-trigger"]').count()) === 0) {
      await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
      const logoutBtn = page.locator('#citizen-login-modal').getByRole('button', { name: /Logout|লগআউট/i });
      if ((await logoutBtn.count()) > 0 && (await logoutBtn.isVisible().catch(() => false))) {
        await logoutBtn.click();
      }
      await selectDemoAccount(page, 'user2', /user2.*112233445566/i);
      await page.getByLabel(/^Password/i).fill('user2');
      await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
      await submitValidOtp(page, '123456');
      await page.waitForURL('**/dashboard');
    }
    for (let i = 0; i < 6; i += 1) {
      const dlg = page.locator('#first-login-notice-dialog');
      if (i === 0) await dlg.waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
      if (!(await dlg.isVisible().catch(() => false))) break;
      await dlg.getByRole('button', { name: /Acknowledge|Close notification/i }).first().click();
      await page.waitForTimeout(100);
    }
  };

  const onlyScenarios = options.onlyScenarios instanceof Set && options.onlyScenarios.size > 0 ? options.onlyScenarios : null;
  const scenarioStatusById = new Map();
  const runScenario = async (id, fn, { requires = [] } = {}) => {
    if (onlyScenarios && !onlyScenarios.has(id)) {
      scenarioStatusById.set(id, 'UNVERIFIED');
      scenarioEvidence.push({
        id,
        status: 'UNVERIFIED',
        durationMs: 0,
        consoleErrors: 0,
        detail: 'Skipped by explicit --only filter (not a release-gate pass)',
        observedAssertions: [],
      });
      return;
    }
    const missingDeps = requires.filter((dep) => scenarioStatusById.get(dep) !== 'PASS' && (!onlyScenarios || onlyScenarios.has(dep)));
    if (missingDeps.length > 0) {
      scenarioStatusById.set(id, 'UNVERIFIED');
      scenarioEvidence.push({
        id,
        status: 'UNVERIFIED',
        durationMs: 0,
        consoleErrors: 0,
        detail: `Unreached: prerequisite checkpoint(s) did not pass (${missingDeps.join(', ')})`,
        observedAssertions: [],
      });
      return;
    }
    const startedAt = Date.now();
    const errBaseline = errors.length;
    try {
      const outcome = await fn();
      const detail = typeof outcome === 'string' ? outcome : outcome.detail;
      const observedAssertions = Array.isArray(outcome?.observedAssertions) ? outcome.observedAssertions : [];
      if (observedAssertions.length === 0) {
        throw new Error(`Scenario ${id} must record non-empty observedAssertions`);
      }
      const newErrs = errors.slice(errBaseline);
      if (newErrs.length > 0) {
        throw new Error(`Console/page errors during ${id}: ${newErrs.join(' | ')}`);
      }
      scenarioStatusById.set(id, 'PASS');
      const dur = Date.now() - startedAt;
      console.log(`[SCENARIO] PASS ${id} (${dur}ms)`);
      scenarioEvidence.push({ id, status: 'PASS', durationMs: dur, consoleErrors: 0, detail, observedAssertions });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const dur = Date.now() - startedAt;
      console.error(`[SCENARIO] FAIL ${id} (${dur}ms): ${msg}`);
      let screenshotPath = null;
      try {
        const fs = require('node:fs');
        fs.mkdirSync('reports/browser-failures', { recursive: true });
        screenshotPath = `reports/browser-failures/${id}.png`;
        await page.screenshot({ path: screenshotPath, fullPage: false });
      } catch { /* ignore screenshot error */ }
      scenarioStatusById.set(id, 'FAIL');
      scenarioEvidence.push({
        id,
        status: 'FAIL',
        durationMs: dur,
        consoleErrors: errors.length - errBaseline,
        detail: msg,
        observedAssertions: [],
        ...(screenshotPath ? { screenshotPath } : {}),
      });
      if (!firstFailure) firstFailure = err;
      await page.evaluate(() => {
        window.localStorage.setItem('sohojkor_lang', 'en');
        window.localStorage.setItem('sohojkor_theme', 'light');
      }).catch(() => {});
      await page.setViewportSize({ width: 1280, height: 900 }).catch(() => {});
    }
  };

  const zeroFuture = new Date(Date.now() + 6 * 3600 * 1000 + 3 * 86400 * 1000);
  const zeroDdmmyyyy = `${String(zeroFuture.getUTCDate()).padStart(2, '0')}${String(zeroFuture.getUTCMonth() + 1).padStart(2, '0')}${zeroFuture.getUTCFullYear()}`;
  let guestClaimRefMatch = null;
  let guestClaimChallan = null;
  const noticeDialog = page.locator('#first-login-notice-dialog');
  const receiptDialog = page.locator('#receipt-modal');
  const historyGroups = page.locator('main [role="group"]');

  try {
    await page.setViewportSize({ width: 1280, height: 900 });
    await runScenario('B01-forms-access-i18n-isolation', async () => {

    // 1. Isolated interactive harness: TIN A->B->A, masking, paste caret, suggestions, helper, Autocomplete clear, Date bounds
    await page.goto(`${baseUrl}/scripts/ci-harness.html`, { waitUntil: 'networkidle' });
    const card = page.getByTestId('ci-tin-result-card');
    await card.waitFor({ state: 'visible' });

    // Record A starts masked; reveal -> visible -> B resets -> back to A resets (A -> B -> A)
    assert.match(await card.innerText(), /012\*{9}/);
    await card.getByRole('button', { name: /Reveal TIN/i }).click();
    assert.match(await card.innerText(), /012345678901/);

    await page.getByTestId('rec-b-auth').click();
    assert.match(await card.innerText(), /987\*{9}/);
    assert.doesNotMatch(await card.innerText(), /987654321098/);

    await page.getByTestId('rec-a-auth').click();
    assert.match(await card.innerText(), /012\*{9}/);
    assert.doesNotMatch(await card.innerText(), /012345678901/);

    // Permission revocation: unauthorized payload hides Reveal button and omits raw TIN
    await card.getByRole('button', { name: /Reveal TIN/i }).click();
    assert.match(await card.innerText(), /012345678901/);
    await page.getByTestId('rec-a-locked').click();
    assert.match(await card.innerText(), /012\*{9}/);
    assert.doesNotMatch(await card.innerText(), /012345678901/);
    assert.equal(await card.getByRole('button', { name: /Reveal TIN|Hide TIN/i }).count(), 0);

    // Masking parity between segmented and plain inputs
    const segInput = page.getByTestId('taxpayer-tin-digits');
    const plainInput = page.getByTestId('ci-plain-tin');
    assert.equal(await segInput.getAttribute('type'), 'password');
    assert.equal(await plainInput.getAttribute('type'), 'password');
    assert.equal(await segInput.getAttribute('aria-describedby'), 'ci-tin-lookup-helper');
    assert.match(await page.getByTestId('shared-taxpayer-tin-lookup').innerText(), /•/);

    // Paste + caret restoration and suggestion filtering + Escape dismissal
    await page.getByTestId('toggle-tin-mask').click();
    assert.equal(await segInput.getAttribute('type'), 'text');
    await segInput.focus();
    await segInput.evaluate((el) => el.setSelectionRange(2, 12));
    await page.keyboard.type('9');
    assert.equal(await segInput.inputValue(), '019');
    await segInput.evaluate((el) => {
      const dt = new DataTransfer();
      dt.setData('text/plain', '34-56');
      el.setSelectionRange(3, 3);
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    });
    assert.equal(await segInput.inputValue(), '0193456');
    const caretAfterPaste = await segInput.evaluate((el) => el.selectionStart);
    assert.equal(caretAfterPaste, 7);

    // Non-numeric / wrong-length suggestions excluded
    await segInput.fill('0123');
    await page.getByRole('listbox').waitFor({ state: 'visible' });
    const suggestionTexts = await page.getByRole('option').allInnerTexts();
    assert.deepEqual(suggestionTexts, ['012345678901']);
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('listbox').count(), 0);

    // AppAutocomplete keyboard navigation, Escape overlay dismissal, nullable Clear
    const combo = page.getByRole('combobox', { name: /Tax Zone/i });
    await combo.click();
    await page.getByRole('listbox').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('listbox').count(), 0);
    await combo.press('ArrowDown');
    await page.getByRole('listbox').waitFor({ state: 'visible' });
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.equal(await page.getByTestId('auto-selected-value').innerText(), '22901');
    await page.locator('[data-testid="harness-autocomplete"] button[aria-label="Clear"]').click();
    assert.equal(await page.getByTestId('auto-selected-value').innerText(), '__EMPTY__');

    // AppDateField empty vs invalid vs valid and min/max checks
    const boundedInput = page.getByTestId('ci-bounded-date');
    const boundedGroup = page.locator('[data-testid="harness-dates"] [role="group"]').first();
    await boundedGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('30022026');
    assert.equal(await page.getByTestId('bound-date-value').innerText(), '__INVALID_DATE__');
    assert.equal(await boundedInput.getAttribute('aria-invalid'), null);
    assert.equal(await boundedGroup.getAttribute('aria-invalid'), 'true');
    await boundedGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('05012026');
    assert.equal(await page.getByTestId('bound-date-value').innerText(), '2026-01-05');
    assert.equal(await page.getByTestId('bound-date-validity').innerText(), 'invalid:min');
    await page.getByTestId('harness-dates').getByRole('button', { name: 'Clear' }).first().click();
    assert.equal(await page.getByTestId('bound-date-value').innerText(), '__EMPTY__');

    // 2. Real routes: Language switching EN <-> BN & zero overflow at 320px and 390px across All Taxes, History, Gift Tax, Travel Tax, and Home
    for (const route of ['/all-taxes', '/history', '/gift-tax', '/travel-tax']) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
      await assertMobileNavbar(page, `${route}-en`);
      const dialog = page.locator('#shared-pay-tax-modal');
      const expectsPaymentModal = route !== '/history';

      if (expectsPaymentModal) {
        await dialog.waitFor({ state: 'visible' });
        await dialog.getByTestId('payment-access-step').waitFor({ state: 'visible' });
        const expectedAccessServiceBn = route === '/gift-tax' ? 'দানকর' : route === '/travel-tax' ? 'ভ্রমণ কর' : 'সকল কর প্রদান';
        const expectedAccessServiceEn = route === '/gift-tax' ? 'Gift Tax' : route === '/travel-tax' ? 'Travel Tax' : 'All Tax Payments';
        assert.equal(await dialog.getByTestId('progressive-lang-switch').count(), 0, `${route} modal must not render an in-modal language switch button`);
        assert.equal(await dialog.locator('[data-testid^="contextual-guide-link-"]').count(), 0, `${route} modal must not render an in-modal Guide button`);
        for (const vp of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
          await page.setViewportSize(vp);
          await dialog.getByRole('heading', { level: 1, name: 'Login to your sohojkor account', exact: true }).waitFor({ state: 'visible' });
          await dialog.getByText(`Account or Walk-in Access · ${expectedAccessServiceEn}`, { exact: true }).waitFor({ state: 'visible' });
          await assertMobileNavbar(page, `${route}-modal-en-${vp.width}`);
        }
        await page.goto(`${baseUrl}${route}?lang=bn`, { waitUntil: 'networkidle' });
        await dialog.waitFor({ state: 'visible' });
        assert.equal(await dialog.getByTestId('progressive-lang-switch').count(), 0, `${route} BN modal must not render an in-modal language switch button`);
        for (const vp of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
          await page.setViewportSize(vp);
          await dialog.getByRole('heading', { level: 1, name: 'আপনার সহজকর অ্যাকাউন্টে লগইন করুন', exact: true }).waitFor({ state: 'visible' });
          await dialog.getByText(`অ্যাকাউন্ট বা ওয়াক-ইন প্রবেশ · ${expectedAccessServiceBn}`, { exact: true }).waitFor({ state: 'visible' });
          await assertMobileNavbar(page, `${route}-modal-bn-${vp.width}`);
        }
        await page.goto(`${baseUrl}${route}?lang=en`, { waitUntil: 'networkidle' });
        await dialog.waitFor({ state: 'visible' });
        await dialog.getByRole('heading', { level: 1, name: 'Login to your sohojkor account', exact: true }).waitFor({ state: 'visible' });
        const dismissBtn = dialog.getByRole('button', { name: /Close|Cancel|বন্ধ করুন|বাতিল/i }).first();
        await dismissBtn.click();
        await dialog.waitFor({ state: 'hidden', timeout: 3000 });
      } else {
        assert.equal(await dialog.count(), 0, '/history must not open #shared-pay-tax-modal');
      }

      const expectedPostDismissPath = route === '/history' ? '/history' : '/';
      assert.equal(new URL(page.url()).pathname, expectedPostDismissPath);

      for (const vp of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(vp);
        await assertMobileNavbar(page, `${route}-landing-en-${vp.width}`);
        const postDismissLangBtn =
          expectedPostDismissPath === '/history'
            ? page.getByTestId('navbar-lang-switch')
            : page.getByTestId('home-mobile-lang-switch');
        await postDismissLangBtn.click();
        const bnNeedle = route === '/history' ? /লেনদেনসমূহ|পেমেন্ট ও কার্যকলাপ|আমার পেমেন্ট/ : /আয়কর|পেমেন্ট|টিন|কর প্রদান/;
        await page.locator('main :visible').filter({ hasText: bnNeedle }).first().waitFor({ state: 'visible' });
        await assertMobileNavbar(page, `${route}-landing-bn-${vp.width}`);
        await postDismissLangBtn.click();
        const enNeedle = route === '/history' ? /Transactions|Payments & Activity|My Payments/ : /Income Tax|Payment|Pay Tax|TIN/i;
        await page.locator('main :visible').filter({ hasText: enNeedle }).first().waitFor({ state: 'visible' });
      }
      await page.setViewportSize({ width: 1280, height: 900 });
    }

    // 3. Signed-out isolation checks before signing in: Profile auth gate & isolated empty Certificates
    await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
    await page.getByTestId('profile-auth-gate').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('profile-auth-gate').innerText(), /Log in to view your profile\./);
    assert.equal(await page.locator('[data-testid^="profile-field-"]').count(), 0);
    assert.equal(await page.getByText('882349102384', { exact: false }).count(), 0);

    await page.goto(`${baseUrl}/certificates`, { waitUntil: 'networkidle' });
    await page.getByTestId('tax-credit-certificates-section').waitFor({ state: 'visible' });
    await page.getByTestId('payment-certificates-section').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-testid="payment-certificates-section"] tbody tr').count(), 0);
    assert.equal(await page.getByText('882349102384', { exact: false }).count(), 0);
    return {
      detail: 'Verified form/TIN/date harness, payment-access EN/BN state copy across 320/390px, and signed-out profile/certificates isolation',
      observedAssertions: ['form_tin_date_harness', 'payment_access_en_bn_320_390', 'signed_out_profile_and_certificates_isolation'],
    };
    });

    await runScenario('B02-gift-tax-walkin', async () => {
    await page.setViewportSize({ width: 1280, height: 900 });
    // 4. Gift Tax route (walk-in, A03 Login/Walk-In access -> Stage 1 -> Back to access -> Walk-in): empty initial parties, Donor/Donee distinct TIN lookup, Edit/Cancel preservation, grouped relationship, Stage 2 (4 fields, 20001 -> 0.05 & 520001 -> 25000.10), Stage 3 synced remarks & Close preview
    await page.goto(`${baseUrl}/gift-tax`, { waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByRole('button', { name: /Back to payment access/i }).click();
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    await page.getByTestId('payment-access-walkin-btn').click();
    assert.equal(await page.getByTestId('gift-donor-confirmed').count(), 0);
    assert.equal(await page.getByTestId('gift-donee-confirmed').count(), 0);
    await page.getByTestId('gift-donor-tin-input').fill('882349102384');
    await page.getByRole('button', { name: /Search Donor TIN/i }).click();
    await page.getByTestId('gift-add-donor-btn').click();
    await page.getByTestId('gift-donor-confirmed').waitFor({ state: 'visible' });
    await page.getByTestId('gift-edit-donor-btn').click();
    await page.getByTestId('gift-cancel-edit-donor-btn').click();
    await page.getByTestId('gift-donor-confirmed').waitFor({ state: 'visible' });

    await page.getByRole('combobox', { name: /Relationship/i }).click();
    await page.getByRole('option', { name: /^Mother$/i }).click();
    await page.getByTestId('gift-donee-tin-input').fill('992384102938');
    await page.getByRole('button', { name: /Search Donee TIN/i }).click();
    await page.getByTestId('gift-add-donee-btn').click();
    await page.getByTestId('gift-donee-confirmed').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('gift-donor-confirmed').getAttribute('data-identity-card'), 'canonical');
    assert.equal(await page.getByTestId('gift-donor-confirmed').getAttribute('data-identity-domain'), 'gift-tax');
    assert.equal(await page.getByTestId('gift-donee-confirmed').getAttribute('data-identity-card'), 'canonical');
    assert.equal(await page.getByTestId('gift-donee-confirmed').getAttribute('data-identity-domain'), 'gift-tax');
    assert.equal(await page.getByTestId('gift-rail-donor-card').getAttribute('data-identity-card'), 'canonical');
    assert.equal(await page.getByTestId('gift-rail-donee-card').getAttribute('data-identity-card'), 'canonical');
    await page.getByTestId('gift-stage1-next-btn').click();
    await page.getByTestId('gift-stage-2').waitFor({ state: 'visible' });

    await page.getByTestId('gift-amount-input').fill('18000');
    const giftEstimate = page.getByTestId('progressive-summary-total');
    await giftEstimate.waitFor({ state: 'visible' });
    assert.equal((await giftEstimate.innerText()).trim(), 'Pending validation', 'A missing gift date must not be presented as a validated zero-tax estimate');
    const giftGroup = page.locator('[data-testid="gift-stage-2"] [role="group"]').first();
    await giftGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('30022026');
    await page.getByTestId('gift-stage2-next-btn').click();
    await page.getByTestId('gift-stage-2').waitFor({ state: 'visible' });
    await page.getByText(/valid date|future/i).first().waitFor({ state: 'visible' });

    await giftGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('10042026');
    assert.equal((await giftEstimate.innerText()).trim(), '৳ 0', 'Validated zero-tax estimate must be visible in the unified summary');
    await page.getByTestId('gift-stage2-next-btn').click();
    await page.getByTestId('gift-stage-3').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('gift-actual-payer-section').count(), 0);
    assert.equal(await page.getByTestId('gift-preview-ack-checkbox').count(), 0);
    const walkInBeforeZeroGift = await readScopedLedgerStats(page, 'walkin');
    await page.getByTestId('gift-proceed-channel-btn').click();
    await page.getByTestId('gift-simulated-no-tax-view').waitFor({ state: 'visible' });
    assert.deepEqual(await readScopedLedgerStats(page, 'walkin'), walkInBeforeZeroGift);
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId('gift-simulated-no-tax-view').waitFor({ state: 'visible' });
    assert.deepEqual(await readScopedLedgerStats(page, 'walkin'), walkInBeforeZeroGift);
    await page.getByTestId('gift-no-tax-back-btn').click();
    await page.getByTestId('gift-stage-3').waitFor({ state: 'visible' });
    await page.getByTestId('gift-proceed-channel-btn').click();
    await page.getByTestId('gift-simulated-no-tax-view').waitFor({ state: 'visible' });
    assert.deepEqual(await readScopedLedgerStats(page, 'walkin'), walkInBeforeZeroGift);
    await page.getByTestId('gift-no-tax-back-btn').click();
    await page.getByTestId('gift-stage-3').waitFor({ state: 'visible' });
    await page.getByTestId('gift-edit-valuation-btn').click();
    await page.getByTestId('gift-stage-2').waitFor({ state: 'visible' });

    await page.getByTestId('gift-amount-input').fill('20001');
    await giftEstimate.waitFor({ state: 'visible' });
    assert.equal((await giftEstimate.innerText()).trim(), '৳ 0.05');
    await page.getByTestId('gift-amount-input').fill('520001');
    assert.equal((await giftEstimate.innerText()).trim(), '৳ 25,000.10');
    assert.equal(await page.getByTestId('gift-remarks-input').count(), 0);
    await page.getByTestId('gift-stage2-next-btn').click();
    await page.getByTestId('gift-tax-payer-stage').waitFor({ state: 'visible' });
    await page.getByTestId('gift-final-remarks-textarea').fill('  Deed #441\nLine 2  ');
    await page.getByTestId('gift-payer-name-input').fill('Md. Karim Uddin');
    await page.getByTestId('gift-payer-mobile-input').fill('01711223344');
    await page.getByTestId('gift-payer-email-input').fill('karim@example.com');
    await page.getByTestId('gift-payer-reference-input').fill('BANK-REF-88');
    await page.getByTestId('gift-payer-tin-input').fill('554487213600');
    await page.getByTestId('gift-stage3-next-btn').click();
    await page.getByTestId('gift-stage-4').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('gift-preview-tax-total').innerText(), /25,000\.10/);
    assert.match(await page.locator('main').innerText(), /10 Apr 2026/);
    assert.match(await page.getByTestId('gift-preview-payer-summary').innerText(), /Md\. Karim Uddin/);
    const giftPayerKvMetrics = await page.getByTestId('gift-preview-payer-table').evaluate((container) => {
      const table = container.tagName === 'TABLE' ? container : container.querySelector('table');
      if (!table) return { exists: false };
      const tCs = getComputedStyle(table);
      const th = table.querySelector('tbody th, thead th');
      const td = table.querySelector('tbody td');
      const thCs = th ? getComputedStyle(th) : null;
      const tdCs = td ? getComputedStyle(td) : null;
      return {
        exists: true,
        rowCount: table.querySelectorAll('tbody tr').length,
        borderCollapse: tCs.borderCollapse,
        borderSpacing: tCs.borderSpacing,
        thPadding: thCs ? `${thCs.paddingTop}/${thCs.paddingRight}/${thCs.paddingBottom}/${thCs.paddingLeft}` : '',
        tdPadding: tdCs ? `${tdCs.paddingTop}/${tdCs.paddingRight}/${tdCs.paddingBottom}/${tdCs.paddingLeft}` : '',
        thFont: thCs ? `${thCs.fontSize}/${thCs.fontWeight}` : '',
        tdFont: tdCs ? `${tdCs.fontSize}/${tdCs.fontWeight}` : '',
      };
    });
    assert.equal(giftPayerKvMetrics.exists, true, 'T20 walk-in Gift Tax payer KV table must render on gift-stage-4');
    assert.ok(giftPayerKvMetrics.rowCount >= 4, `T20 must render populated payer rows, got ${giftPayerKvMetrics.rowCount}`);
    assert.equal(giftPayerKvMetrics.borderCollapse, 'separate', 'T20 must use border-collapse: separate');
    assert.ok(giftPayerKvMetrics.borderSpacing === '2px 2px' || giftPayerKvMetrics.borderSpacing === '2px', `T20 border-spacing mismatch: ${giftPayerKvMetrics.borderSpacing}`);
    assert.equal(giftPayerKvMetrics.thPadding, '4px/4px/4px/4px', `T20 th padding mismatch: ${giftPayerKvMetrics.thPadding}`);
    assert.equal(giftPayerKvMetrics.tdPadding, '4px/4px/4px/4px', `T20 td padding mismatch: ${giftPayerKvMetrics.tdPadding}`);
    consumerProofs['T20'] = { status: 'PASS', scenarioId: 'B02-gift-tax-walkin', detail: 'Verified walk-in Gift Tax payer summary KV table T20 by exact testid gift-preview-payer-table computed cell geometry and data' };
    assert.equal(await page.getByTestId('gift-payer-name-input').count(), 0);
    assert.equal(await page.getByTestId('gift-close-preview-btn').count(), 0);
    await page.getByTestId('gift-proceed-channel-btn').click();
    await page.getByTestId('gift-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /bKash/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByRole('button', { name: /Confirm & Pay/i }).click();
    const walkinGiftResult = page.getByTestId('walkin-payment-result');
    await walkinGiftResult.waitFor({ state: 'visible' });
    const walkinGiftRef = (await walkinGiftResult.innerText()).match(/SOHO-2026-\d+/)?.[0];
    assert.ok(walkinGiftRef, 'Completed walk-in Gift Tax should show transactionRef');
    const walkInAfterGift = await readScopedLedgerStats(page, 'walkin');
    assert.equal(walkInAfterGift.txCount, walkInBeforeZeroGift.txCount + 1);
    assert.equal(await walkinGiftResult.getByRole('button', { name: /View Payment Certificate/i }).count(), 0);
    // G6A: Reload on completed Gift result resolves to the exact same immutable tx without creating a duplicate
    await page.reload({ waitUntil: 'networkidle' });
    await walkinGiftResult.waitFor({ state: 'visible' });
    assert.match(await walkinGiftResult.innerText(), new RegExp(walkinGiftRef));
    assert.equal((await readScopedLedgerStats(page, 'walkin')).txCount, walkInAfterGift.txCount);
    const sampleCertBtn = walkinGiftResult.getByRole('button', { name: /View sample certificate/i });
    await sampleCertBtn.click();
    const walkinSampleCert = page.getByTestId('gift-tax-sample-certificate');
    await walkinSampleCert.waitFor({ state: 'visible' });
    assert.match(await walkinSampleCert.innerText(), /Sample Gift Tax certificate/);
    assert.match(await walkinSampleCert.getByTestId('gift-tax-sample-disclosure').innerText(), /SIMULATION ONLY — NOT AN OFFICIAL CERTIFICATE/);
    assert.match(await walkinSampleCert.innerText(), /No official verification QR is issued for this sample\./);
    assert.match(await walkinSampleCert.innerText(), /10 Apr 2026/);
    assert.match(await walkinSampleCert.innerText(), /Deed #441/);
    assert.equal(await walkinSampleCert.getByRole('button', { name: /Download sample/i }).isDisabled(), false);
    assert.equal(await walkinSampleCert.getByRole('button', { name: /Print sample/i }).isDisabled(), false);

    await page.keyboard.press('Escape');
    await walkinSampleCert.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, sampleCertBtn, 'walk-in Gift View sample certificate');
    assert.match(await walkinGiftResult.innerText(), new RegExp(walkinGiftRef));
    consumerProofs['M16-gift-tax-modal'] = { status: 'PASS', scenarioId: 'B02-gift-tax-walkin', detail: 'Verified walk-in Gift Tax progressive modal stages, valuation, T20 table, reload recovery, and sample certificate' };
    return {
      detail: 'Verified walk-in Gift Tax access, Stage 1-3, Payment Channel, sample certificate, and reload recovery',
      observedAssertions: ['gift_access_walkin_roundtrip', 'gift_zero_tax_and_slab_calculation', 'gift_t20_payer_table_geometry', 'gift_sample_cert_and_reload_recovery'],
    };
    });

    await runScenario('B03-travel-other-tax-walkin', async () => {
    await page.setViewportSize({ width: 1280, height: 900 });
    // 4B. Travel Tax & Other Tax route (A03 V1 unified entry: Home2 Other Tax opens access BEFORE Travel/Gift chooser, supports refresh + Back + direct Walk-in, and embedded in-modal Login)
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByTestId('home2-other').click();
    await page.waitForURL('**/?contract=other_tax');
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('payment-access-step').getAttribute('data-service'), 'other_tax');
    assert.equal(await page.getByTestId('other-tax-chooser').count(), 0);
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.waitForURL('**/?contract=other_tax&access=walkin');
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Back to payment access/i }).click();
    await page.waitForURL('**/?contract=other_tax');
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Travel Tax/i }).click();
    await page.waitForURL('**/travel-tax');
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Back to Other Tax/i }).click();
    await page.waitForURL('**/?contract=other_tax&access=walkin');
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });
    // Direct /travel-tax signed-out entry opens unified modal; Walk-in enters Stage 1 with exact V1 travelTaxModalContract EN/BN copy
    await page.goto(`${baseUrl}/travel-tax`, { waitUntil: 'networkidle' });
    const travelDialog = page.locator('#shared-pay-tax-modal');
    await travelDialog.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    assert.equal(await travelDialog.getByTestId('payment-access-step').getAttribute('data-service'), 'travel_tax');
    await travelDialog.getByRole('heading', { level: 1, name: 'Login to your sohojkor account', exact: true }).waitFor({ state: 'visible' });
    await travelDialog.getByText('Account or Walk-in Access · Travel Tax', { exact: true }).waitFor({ state: 'visible' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
    await travelDialog.getByRole('heading', { level: 1, name: 'Travel tax', exact: true }).waitFor({ state: 'visible' });
    await travelDialog.getByRole('heading', { level: 2, name: 'Passenger information', exact: true }).waitFor({ state: 'visible' });
    assert.equal(await travelDialog.getByTestId('progressive-lang-switch').count(), 0, 'Travel Tax Stage 1 modal must not render an in-modal language switcher');
    // Verify BN Stage 1 headings via external language preference (?lang=bn) then return to EN
    await page.goto(`${baseUrl}/travel-tax?lang=bn`, { waitUntil: 'networkidle' });
    await travelDialog.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
    assert.equal(await travelDialog.getByTestId('progressive-lang-switch').count(), 0, 'Travel Tax Stage 1 BN modal must not render an in-modal language switcher');
    await travelDialog.getByRole('heading', { level: 1, name: 'ভ্রমণ কর', exact: true }).waitFor({ state: 'visible' });
    await travelDialog.getByRole('heading', { level: 2, name: 'যাত্রীর তথ্য', exact: true }).waitFor({ state: 'visible' });
    await page.goto(`${baseUrl}/travel-tax?lang=en`, { waitUntil: 'networkidle' });
    await travelDialog.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
    await travelDialog.getByRole('heading', { level: 1, name: 'Travel tax', exact: true }).waitFor({ state: 'visible' });
    await travelDialog.getByRole('heading', { level: 2, name: 'Passenger information', exact: true }).waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('travel-taxpayer-context').innerText(), /Guest \/ Walk-In Entry/i);
    assert.equal(await page.getByTestId('travel-taxpayer-context').getAttribute('data-identity-card'), 'canonical');
    assert.equal(await page.getByTestId('travel-taxpayer-context').getAttribute('data-identity-domain'), 'travel-tax');

    // Embedded in-modal Login + OTP check inside /all-taxes and Home2 Other Tax -> Gift Tax (with clean Sign Out afterward)
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    const accessModal = page.locator('#shared-pay-tax-modal');
    await accessModal.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    await accessModal.getByLabel(/TIN or User ID|User ID/i).fill('user1');
    await accessModal.getByLabel(/^Password/i).fill('wrongpass');
    await accessModal.getByTestId('payment-access-login-btn').click();
    await accessModal.getByRole('alert').filter({ hasText: /Incorrect User ID\/TIN or password/i }).waitFor({ state: 'visible' });
    await accessModal.getByLabel(/^Password/i).fill('user1');
    await accessModal.getByTestId('payment-access-login-btn').click();
    await accessModal.getByLabel(/One-Time Password|OTP|Demo one-time code/i).waitFor({ state: 'visible' });
    await accessModal.getByTestId('payment-access-step').getByRole('button', { name: /Back to Login/i }).click();
    await accessModal.getByLabel(/^Password/i).waitFor({ state: 'visible' });
    await accessModal.getByLabel(/^Password/i).fill('user1');
    await accessModal.getByTestId('payment-access-login-btn').click();
    await accessModal.getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill('123456');
    await accessModal.getByTestId('payment-access-login-btn').click();
    await accessModal.getByTestId('alltax-entry-step').waitFor({ state: 'visible' });
    assert.equal(new URL(page.url()).pathname, '/all-taxes');
    // Returning to Home2 Other Tax while signed in transitions directly to chooser -> Gift Tax
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByTestId('home2-other').click();
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });
    assert.equal(await page.getByRole('button', { name: /Back to payment access/i }).count(), 0);
    await page.getByRole('button', { name: /Gift Tax/i }).click();
    await page.waitForURL('**/gift-tax');
    await page.getByTestId('gift-donor-confirmed').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Back to Other Tax/i }).click();
    await page.waitForURL('**/?contract=other_tax');
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    // Sign out cleanly so remaining Section 4B/5 tests execute as walk-in guest
    await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' });
    await page.locator('#citizen-login-modal').getByRole('button', { name: /Logout/i }).click();
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).waitFor({ state: 'visible' });

    await page.goto(`${baseUrl}/travel-tax`, { waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });

    const bdPassportInput = page.getByRole('combobox', { name: /Passport Number/i });
    // Mobile 390x844 combobox geometry & keyboard navigation check: listbox must not obscure Check Passport button and Escape must only close listbox
    await page.setViewportSize({ width: 390, height: 844 });
    await bdPassportInput.click();
    await bdPassportInput.fill('TEST23');
    const passportListbox = page.locator('#bd-passport-suggestions');
    await passportListbox.waitFor({ state: 'visible' });
    const checkBtn = page.getByRole('button', { name: /Check Passport/i });
    const checkBox = await checkBtn.boundingBox();
    const inputBox = await bdPassportInput.boundingBox();
    const listBox = await passportListbox.boundingBox();
    const nonOverlapping = (a, b) => a.y + a.height <= b.y + 4 || a.y >= b.y + b.height - 4;
    assert.ok(checkBox && inputBox && listBox, 'Passport combobox elements must be visible on mobile');
    assert.ok(nonOverlapping(listBox, checkBox), 'Passport listbox must not obscure Check Passport button on mobile');
    assert.ok(nonOverlapping(listBox, inputBox), 'Passport listbox must not obscure Passport input on mobile');
    assert.ok(listBox.y >= 4 && listBox.y + listBox.height <= 840, 'Passport listbox must stay within mobile viewport bounds');
    await page.keyboard.press('Escape');
    await passportListbox.waitFor({ state: 'hidden', timeout: 3000 });
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
    await page.keyboard.press('ArrowDown');
    await passportListbox.waitFor({ state: 'visible' });
    await page.keyboard.press('Enter');
    await passportListbox.waitFor({ state: 'hidden', timeout: 3000 });
    assert.match(await bdPassportInput.inputValue(), /^TEST23/);
    await page.setViewportSize({ width: 1280, height: 900 });

    // Pre-click keyboard ArrowRight/ArrowLeft test on AppSegmentedTabs (before any mouse click on a tab)
    const preClickBdTab = page.getByRole('tab', { name: /Bangladeshi/i });
    const preClickForeignTab = page.getByRole('tab', { name: /Foreign/i });
    await preClickBdTab.focus();
    assert.equal(await preClickBdTab.getAttribute('aria-selected'), 'true');
    await page.keyboard.press('ArrowRight');
    assert.equal(await preClickForeignTab.getAttribute('aria-selected'), 'true', 'ArrowRight before any mouse click must switch Travel tab to Foreign');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await preClickBdTab.getAttribute('aria-selected'), 'true', 'ArrowLeft before any mouse click must switch Travel tab back to Bangladeshi');

    await bdPassportInput.fill('AB12');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByText(/Valid Bangladeshi passport/i).waitFor({ state: 'visible' });

    await bdPassportInput.fill('EF1234567');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByText(/Passport lookup unavailable/i).waitFor({ state: 'visible' });

    await bdPassportInput.fill('TEST123456');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    assert.equal(await page.getByLabel(/Passenger Name/i).inputValue(), 'Md. Rafiqul Islam');

    const medCheckbox = page.getByRole('checkbox', { name: /medical exemption assessment/i });
    await medCheckbox.click();
    await page.getByTestId('medical-assessment-block').waitFor({ state: 'visible' });
    assert.equal(await page.getByRole('button', { name: /Confirm Passenger/i }).isDisabled(), true);
    const openMedBtn = page.getByTestId('open-medical-guidance-btn');
    await openMedBtn.focus();
    await openMedBtn.click();
    await page.getByTestId('medical-referral-guidance').waitFor({ state: 'visible' });
    await page.getByTestId('return-from-medical-guidance-btn').click();
    await page.getByTestId('medical-referral-guidance').waitFor({ state: 'hidden', timeout: 3000 });
    await assertFocusRestored(page, openMedBtn, 'US-153-T03 open-medical-guidance-btn after Return click');
    assert.equal(await bdPassportInput.inputValue(), 'TEST123456', 'US-153-T03: Passport input must remain preserved');
    assert.equal(await page.getByLabel(/Passenger Name/i).inputValue(), 'Md. Rafiqul Islam');
    // Also verify Escape close preserves inputs and restores focus to open-medical-guidance-btn
    await openMedBtn.click();
    await page.getByTestId('medical-referral-guidance').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.getByTestId('medical-referral-guidance').waitFor({ state: 'hidden', timeout: 3000 });
    await assertFocusRestored(page, openMedBtn, 'US-153-T03 open-medical-guidance-btn after Escape');
    assert.equal(await page.getByLabel(/Passenger Name/i).inputValue(), 'Md. Rafiqul Islam');
    consumerProofs['US-153-T03'] = {
      status: 'PASS',
      scenarioId: 'B03-travel-other-tax-walkin',
      verifiedClauses: [
        'medical_guidance_return_button_restores_focus_and_inputs',
        'medical_guidance_escape_restores_focus_and_inputs',
      ],
      detail: 'Verified Medical Guidance open/close (button + Escape) preserves entered passenger inputs and restores focus to open-medical-guidance-btn',
    };
    await medCheckbox.click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    await page.getByTestId('confirmed-passengers-list').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('travel-rail-passenger-0').getAttribute('data-identity-card'), 'canonical');
    assert.equal(await page.getByTestId('travel-rail-passenger-0').getAttribute('data-identity-domain'), 'travel-tax');

    // Removal cancel restores passenger intact (F-153)
    await page.getByRole('button', { name: /Remove passenger Md\. Rafiqul Islam/i }).click();
    const removeDialog = page.getByRole('dialog', { name: /Remove Passenger/i });
    await removeDialog.waitFor({ state: 'visible' });
    await removeDialog.getByRole('button', { name: /Cancel/i }).click();
    await removeDialog.waitFor({ state: 'hidden', timeout: 3000 });
    assert.match(await page.getByTestId('confirmed-passengers-list').innerText(), /Confirmed Passengers \(1\)/);

    // Removing the only confirmed passenger while editing it (1->0) must close dialog, clear edit state, and open empty entry form cleanly
    await page.getByRole('button', { name: /Edit passenger Md\. Rafiqul Islam/i }).click();
    await page.getByTestId('cancel-edit-passenger-btn').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Remove passenger Md\. Rafiqul Islam/i }).click();
    const removeOnlyEditedDialog = page.getByRole('dialog', { name: /Remove Passenger/i });
    await removeOnlyEditedDialog.waitFor({ state: 'visible' });
    await removeOnlyEditedDialog.getByRole('button', { name: /^Remove$/i }).click();
    await removeOnlyEditedDialog.waitFor({ state: 'hidden', timeout: 3000 });
    assert.match(await page.getByTestId('confirmed-passengers-list').innerText(), /No confirmed passengers added yet/i, 'Removing sole edited passenger (1->0) must show empty rail state');
    assert.equal(await page.getByTestId('cancel-edit-passenger-btn').count(), 0, 'Removing sole edited passenger must clear editingId');
    await bdPassportInput.waitFor({ state: 'visible' });
    assert.equal(await bdPassportInput.inputValue(), '', 'Removing sole edited passenger must open clean empty entry form');
    await bdPassportInput.fill('TEST123456');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    await page.getByTestId('confirmed-passengers-list').waitFor({ state: 'visible' });

    await page.getByRole('button', { name: /Add Another Passenger/i }).click();
    await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST123456');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    await page.getByText(/Duplicate passport number: this passenger is already confirmed/i).waitFor({ state: 'visible' });

    await page.getByRole('tab', { name: /Foreign/i }).click();
    await page.getByLabel(/Passport Number/i).fill('ABCDEFG');
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    await page.getByText(/including at least one digit/i).waitFor({ state: 'visible' });
    await page.getByLabel(/Passport Number/i).fill('US991122');
    await page.getByLabel(/Passport Name/i).fill('Elena Vance');
    const foreignDobGroup = page.locator('[data-testid="travel-stage-1"] [role="group"]').first();
    await foreignDobGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('01011890');
    const natCombo = page.getByRole('combobox', { name: /Nationality/i });
    await natCombo.click();
    assert.equal(await page.getByRole('option', { name: 'Bangladesh', exact: true }).count(), 0);
    await page.getByRole('option', { name: 'United States', exact: true }).click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    await page.getByText(/under 130 years/i).waitFor({ state: 'visible' });

    await foreignDobGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('10031992');
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    assert.match(await page.getByTestId('confirmed-passengers-list').innerText(), /Confirmed Passengers \(2\)/);

    // Rev18/Rev23 real browser proof: US-150-T03 Edit/Cancel preserves confirmed passenger + AppSegmentedTabs selectionFollowsFocus + editing-passenger removal resets edit state cleanly
    await page.getByRole('button', { name: /Edit passenger Elena Vance/i }).click();
    await page.getByTestId('cancel-edit-passenger-btn').waitFor({ state: 'visible' });
    await page.getByLabel(/Passport Name/i).fill('Unsaved Edited Name');
    await page.getByTestId('cancel-edit-passenger-btn').click();
    const afterCancelList = await page.getByTestId('confirmed-passengers-list').innerText();
    assert.match(afterCancelList, /Confirmed Passengers \(2\)/);
    assert.match(afterCancelList, /Elena Vance/);
    assert.match(afterCancelList, /••••1122/);
    assert.match(afterCancelList, /United States/);
    assert.doesNotMatch(afterCancelList, /Unsaved Edited Name/);
    consumerProofs['US-150-T03'] = {
      status: 'PASS',
      scenarioId: 'B03-travel-other-tax-walkin',
      verifiedClauses: [
        'edit_confirmed_passenger_cancel_discards_unsaved_name',
        'confirmed_passenger_original_name_mask_nationality_preserved',
      ],
      detail: 'Verified editing a confirmed passenger and clicking Cancel preserves original passenger data without applying unsaved edits',
    };
    consumerProofs['F-153-T03'] = {
      status: 'PASS',
      scenarioId: 'B03-travel-other-tax-walkin',
      verifiedClauses: [
        'remove_passenger_cancel_retains_confirmed_list',
        'edit_passenger_cancel_restores_prior_fields_intact',
      ],
      detail: 'Verified both removal Cancel and edit Cancel restore prior valid passenger fields intact',
    };

    await page.getByRole('button', { name: /Add Another Passenger/i }).click();
    const bdTab = page.getByRole('tab', { name: /Bangladeshi/i });
    const foreignTab = page.getByRole('tab', { name: /Foreign/i });
    await bdTab.focus();
    assert.equal(await bdTab.getAttribute('aria-selected'), 'true');
    await page.keyboard.press('ArrowRight');
    assert.equal(await foreignTab.getAttribute('aria-selected'), 'true', 'ArrowRight must switch AppSegmentedTabs selection via selectionFollowsFocus');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await bdTab.getAttribute('aria-selected'), 'true', 'ArrowLeft must switch AppSegmentedTabs selection back cleanly');
    await page.keyboard.press('ArrowRight');
    assert.equal(await foreignTab.getAttribute('aria-selected'), 'true');
    await page.getByLabel(/Passport Number/i).fill('UK778899');
    await page.getByLabel(/Passport Name/i).fill('Temp Companion');
    const tempDobGroup = page.locator('[data-testid="travel-stage-1"] [role="group"]').first();
    await tempDobGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('15051990');
    await page.getByRole('combobox', { name: /Nationality/i }).click();
    await page.getByRole('option', { name: 'United Kingdom', exact: true }).click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    assert.match(await page.getByTestId('confirmed-passengers-list').innerText(), /Confirmed Passengers \(3\)/);
    await page.getByRole('button', { name: /Edit passenger Temp Companion/i }).click();
    await page.getByTestId('cancel-edit-passenger-btn').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Remove passenger Temp Companion/i }).click();
    const removeEditDialog = page.getByRole('dialog', { name: /Remove Passenger/i });
    await removeEditDialog.waitFor({ state: 'visible' });
    await removeEditDialog.getByRole('button', { name: /^Remove$/i }).click();
    await removeEditDialog.waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(await page.getByTestId('cancel-edit-passenger-btn').count(), 0, 'Removing currently edited passenger must clear edit state cleanly');
    assert.match(await page.getByTestId('confirmed-passengers-list').innerText(), /Confirmed Passengers \(2\)/);

    await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
    await page.getByTestId('travel-stage-2').waitFor({ state: 'visible' });
    await travelDialog.getByRole('heading', { level: 2, name: 'Travel details', exact: true }).waitFor({ state: 'visible' });
    assert.equal(await travelDialog.getByTestId('progressive-lang-switch').count(), 0, 'Travel Tax Stage 2 modal must not render an in-modal language switcher');
    await page.getByTestId('travel-port-zone-notice').waitFor({ state: 'visible' });

    const landPortCombo = page.getByRole('combobox', { name: /Land Port/i });
    await landPortCombo.click();
    assert.equal(await page.getByRole('option').count(), 16);
    await page.getByRole('option', { name: /Benapole/i }).click();

    await page.getByRole('radio', { name: /By Water/i }).click();
    assert.equal(await page.getByRole('combobox', { name: /Water/i }).count(), 0);
    const waterPortInput = page.getByRole('textbox', { name: /Water Departure Port|Departure water port/i });
    assert.equal(await waterPortInput.inputValue(), '');
    await waterPortInput.fill('Benapole');
    await page.getByLabel(/Travel Destination/i).fill('Kolkata, India');
    const travelDateGroup = page.locator('[data-testid="travel-stage-2"] [role="group"]').first();
    await travelDateGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('15012027');
    await page.getByRole('button', { name: /Proceed to Preview/i }).click();
    await page.getByText(/not a land-only port/i).waitFor({ state: 'visible' });

    await waterPortInput.fill('Sadarghat River Terminal');
    await page.getByTestId('travel-calculated-breakdown').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('travel-calculated-breakdown').innerText(), /2,000/);

    await page.getByRole('radio', { name: /By Land/i }).click();
    assert.equal(await page.getByRole('combobox', { name: /Land Port/i }).inputValue(), '');
    await page.getByRole('combobox', { name: /Land Port/i }).click();
    await page.getByRole('option', { name: /Benapole/i }).click();
    await page.getByTestId('travel-calculated-breakdown').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('travel-calculated-breakdown').innerText(), /2,000/);
    assert.doesNotMatch(await page.getByTestId('travel-calculated-breakdown').innerText(), /Temp Companion/);

    // Rev23 US-146-T01 / US-146-T03 / US-156-T03: Navigate Stage 2 -> Back to Stage 1 -> add 3rd passenger -> verify live recalculated total 2,000 -> 3,000 -> Back -> remove 3rd passenger -> verify recalculated total returns to 2,000
    await page.getByTestId('travel-stage-2').getByRole('button', { name: /Passengers/i }).click();
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Add Another Passenger/i }).click();
    await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST230002');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    assert.match(await page.getByTestId('confirmed-passengers-list').innerText(), /Confirmed Passengers \(3\)/);
    await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
    await page.getByTestId('travel-stage-2').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('travel-calculated-breakdown').innerText(), /2,500/, 'US-156-T03: Adding 3rd child passenger (half rate 500) must live-recalculate total to 2,500');
    await page.getByTestId('travel-stage-2').getByRole('button', { name: /Passengers/i }).click();
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Remove passenger Tanvir Ahmed/i }).click();
    const removeThirdDialog = page.getByRole('dialog', { name: /Remove Passenger/i });
    await removeThirdDialog.waitFor({ state: 'visible' });
    await removeThirdDialog.getByRole('button', { name: /^Remove$/i }).click();
    await removeThirdDialog.waitFor({ state: 'hidden', timeout: 3000 });
    assert.match(await page.getByTestId('confirmed-passengers-list').innerText(), /Confirmed Passengers \(2\)/);
    await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
    await page.getByTestId('travel-stage-2').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('travel-calculated-breakdown').innerText(), /2,000/, 'US-156-T03: Removing 3rd passenger must live-recalculate total back to 2,000');
    consumerProofs['US-156-T03'] = {
      status: 'PASS',
      scenarioId: 'B03-travel-other-tax-walkin',
      verifiedClauses: [
        'stage1_stage2_add_child_recalculates_2000_to_2500',
        'stage1_stage2_remove_child_recalculates_2500_to_2000',
      ],
      detail: 'Verified Stage 1 <-> Stage 2 passenger add/remove live age-band recalculation (2,000 -> 2,500 -> 2,000) and Stage 3 edit destination recalculation',
    };
    consumerProofs['F-153-T02'] = {
      status: 'PASS',
      scenarioId: 'B03-travel-other-tax-walkin',
      verifiedClauses: [
        'remove_third_passenger_leaves_two_confirmed_intact',
        'live_recalc_total_2500_to_2000_no_stale_total',
      ],
      detail: 'Verified removing 3rd passenger leaves remaining 2 confirmed passengers intact and live-recalculates total from 2,500 back to 2,000 without stale total',
    };

    // Rev25 Package 3 (US-146-T01 / US-146-T03): Back from Stage 2 to Stage 1 identity step -> literally correct foreign passenger nationality & passport and verify updated values flow into Stage 3 Preview
    await page.getByTestId('travel-stage-2').getByRole('button', { name: /Passengers/i }).click();
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Edit passenger Elena Vance/i }).click();
    await page.getByLabel(/Passport Number/i).fill('CA445566');
    const editNatCombo = page.getByRole('combobox', { name: /Nationality/i });
    await editNatCombo.click();
    await page.getByRole('option', { name: 'Canada', exact: true }).click();
    await page.getByRole('button', { name: /Save Changes|Confirm Passenger|Update Passenger/i }).click();
    const afterForeignFixList = await page.getByTestId('confirmed-passengers-list').innerText();
    assert.match(afterForeignFixList, /Elena Vance/);
    assert.match(afterForeignFixList, /Canada/);
    assert.match(afterForeignFixList, /••••5566/);
    assert.doesNotMatch(afterForeignFixList, /••••1122/);
    await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
    await page.getByTestId('travel-stage-2').waitFor({ state: 'visible' });
    consumerProofs['US-146-T01'] = {
      status: 'PASS',
      scenarioId: 'B03-travel-other-tax-walkin',
      verifiedClauses: [
        'foreign_passport_digit_and_dob_age_validation',
        'foreign_nationality_excludes_bangladesh',
        'foreign_passenger_retained_across_stage1_stage2',
      ],
      detail: 'Verified foreign passenger required field validation (nationality, passport with digit, name, DOB) and retention across Stage 1 <-> Stage 2 navigation',
    };
    consumerProofs['US-146-T03'] = {
      status: 'PASS',
      scenarioId: 'B03-travel-other-tax-walkin',
      verifiedClauses: [
        'back_stage2_to_stage1_edits_foreign_nationality_and_passport',
        'updated_foreign_canada_ca445566_carried_to_stage3_preview',
      ],
      detail: 'Verified Back from Stage 2 to Stage 1 identity step literally corrects foreign nationality (United States -> Canada) and passport (US991122 -> CA445566) and carries updated values into Stage 3 Preview',
    };

    await page.getByRole('button', { name: /Proceed to Preview/i }).click();
    await page.getByTestId('travel-stage-3').waitFor({ state: 'visible' });
    await travelDialog.getByRole('heading', { level: 2, name: 'Final preview', exact: true }).waitFor({ state: 'visible' });
    assert.equal(await travelDialog.getByTestId('progressive-lang-switch').count(), 0, 'Travel Tax Stage 3 modal must not render an in-modal language switcher');
    assert.match(await page.getByTestId('travel-stage-3').innerText(), /Elena Vance/);
    assert.match(await page.getByTestId('travel-stage-3').innerText(), /Canada/);
    assert.match(await page.getByTestId('travel-stage-3').innerText(), /CA445566|••••5566/);
    // Rev18-UI Stage 3 Edit details recalculation & update verification
    await page.getByTestId('travel-stage-3').getByRole('button', { name: /^Edit$/i }).click();
    await page.getByTestId('travel-stage-2').waitFor({ state: 'visible' });
    await page.getByLabel(/Travel Destination/i).fill('Kolkata Express, India');
    await page.getByRole('button', { name: /Proceed to Preview/i }).click();
    await page.getByTestId('travel-stage-3').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('travel-stage-3').innerText(), /Kolkata Express, India/);
    assert.match(await page.getByTestId('travel-preview-total').innerText(), /2,000/);
    await page.getByLabel(/Receipt Mobile Number/i).fill('01712345678');
    // F-155: Only checking 1 of 2 passengers blocks proceeding without losing mobile
    await page.getByTestId('confirm-passenger-0').click();
    await page.getByRole('button', { name: /Proceed to Payment Channel/i }).click();
    await page.getByTestId('travel-presubmit-error').waitFor({ state: 'visible' });
    assert.equal(await page.getByLabel(/Receipt Mobile Number/i).inputValue(), '01712345678');

    await page.getByTestId('confirm-passenger-1').click();
    await page.getByRole('button', { name: /Proceed to Payment Channel/i }).click();
    await page.getByTestId('travel-tax-channel-step').waitFor({ state: 'visible' });
    await travelDialog.getByText(/Payment channel ·/).waitFor({ state: 'visible' });
    assert.equal(await travelDialog.getByTestId('progressive-lang-switch').count(), 0, 'Travel Tax Payment Channel modal must not render an in-modal language switcher');
    // F-158: Initially unselected channel/method + review summary + Back preserves individual confirmations
    await page.getByTestId('channel-method-prompt').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('travel-channel-review-summary').innerText(), /01712345678/);
    assert.match(await page.getByTestId('travel-channel-review-summary').innerText(), /Benapole/);
    await page.getByTestId('confirm-channel-payment-btn').click();
    await page.getByTestId('channel-selection-error').waitFor({ state: 'visible' });
    await page.locator('#shared-pay-tax-modal .MuiDialogActions-root').getByRole('button', { name: /^Back$/i }).click();
    await page.getByTestId('travel-stage-3').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('confirm-passenger-0').isChecked(), true);
    assert.equal(await page.getByTestId('confirm-passenger-1').isChecked(), true);
    assert.equal(await page.getByLabel(/Receipt Mobile Number/i).inputValue(), '01712345678', 'US-152-T03: Back from channel must preserve mobile number');
    const stage3AfterBack = await page.getByTestId('travel-stage-3').innerText();
    assert.match(stage3AfterBack, /Kolkata Express, India/, 'US-152-T03: Back from channel must preserve edited destination');
    assert.match(stage3AfterBack, /Benapole/, 'US-152-T03: Back from channel must preserve port');
    assert.match(await page.getByTestId('travel-preview-total').innerText(), /2,000/, 'US-152-T03: Back from channel must preserve calculated total');
    consumerProofs['US-152-T03'] = {
      status: 'PASS',
      scenarioId: 'B03-travel-other-tax-walkin',
      verifiedClauses: [
        'back_from_channel_preserves_individual_confirmations',
        'back_from_channel_preserves_mobile_destination_port_and_2000_total',
      ],
      detail: 'Verified Back from Payment Channel to Stage 3 Preview preserves passenger confirmations, edited destination, port, mobile, and 2,000 total',
    };

    await page.getByRole('button', { name: /Proceed to Payment Channel/i }).click();
    await page.getByTestId('travel-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /Rocket/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByTestId('confirm-channel-payment-btn').click();
    const walkinTravelResult = page.getByTestId('walkin-payment-result');
    await walkinTravelResult.waitFor({ state: 'visible' });
    await travelDialog.getByText(/Complete ·/).waitFor({ state: 'visible' });
    assert.equal(await travelDialog.getByTestId('progressive-lang-switch').count(), 0, 'Travel Tax Result modal must not render an in-modal language switcher');
    const recoveredRefMatch = (await walkinTravelResult.innerText()).match(/SOHO-2026-\d+/);
    assert.ok(recoveredRefMatch, 'Completed walk-in Travel Tax should display transactionRef');
    // Completed Travel Tax result recovery across page reload uses only immutable transactionRef + active session, never restores unfinished form
    await page.reload({ waitUntil: 'networkidle' });
    await walkinTravelResult.waitFor({ state: 'visible' });
    assert.match(await walkinTravelResult.innerText(), new RegExp(recoveredRefMatch[0]));
    // Verify the restored result details and the immutable recovered certificate.
    assert.equal(await page.getByTestId('progressive-modal-summary-rail').count(), 0);
    const recoveredResultManifest = walkinTravelResult.getByTestId('result-travel-details');
    await recoveredResultManifest.waitFor({ state: 'visible' });
    assert.match(await recoveredResultManifest.innerText(), /Md\. Rafiqul Islam/);
    assert.match(await recoveredResultManifest.innerText(), /Elena Vance/);
    assert.match(await recoveredResultManifest.innerText(), /Benapole/);
    assert.match(await walkinTravelResult.innerText(), /Pay Now · Rocket/);
    assert.match(await walkinTravelResult.innerText(), /01712345678/);
    await walkinTravelResult.getByRole('button', { name: /View Payment Certificate/i }).click();
    const recoveredTravelCertificate = page.getByRole('dialog', { name: /Payment Certificate/i });
    await recoveredTravelCertificate.waitFor({ state: 'visible' });
    assert.match(await recoveredTravelCertificate.innerText(), new RegExp(recoveredRefMatch[0]));
    const recoveredManifest = recoveredTravelCertificate.getByTestId('certificate-travel-manifest');
    await recoveredManifest.waitFor({ state: 'visible' });
    const recoveredPassengers = recoveredManifest.getByTestId('certificate-travel-manifest-passengers');
    await recoveredPassengers.waitFor({ state: 'visible' });
    assert.match(await recoveredPassengers.innerText(), /Md\. Rafiqul Islam/);
    assert.match(await recoveredPassengers.innerText(), /Elena Vance/);
    assert.match(await recoveredManifest.innerText(), /Benapole/);
    assert.match(await recoveredManifest.innerText(), /01712345678/);
    assert.match(await recoveredPassengers.innerText(), /2,000/);
    await page.keyboard.press('Escape');
    await walkinTravelResult.getByRole('button', { name: /Continue without Login/i }).click();
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });

    // Zero-Tax Travel Tax walk-in (infant DOB <= 5 years): must not fabricate challan/settlement/tax credit
    await page.goto(`${baseUrl}/travel-tax`, { waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST230003');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
    await page.getByRole('combobox', { name: /Land Port/i }).click();
    await page.getByRole('option', { name: /Benapole/i }).click();
    await page.getByLabel(/Travel Destination/i).fill('Kolkata');
    const zeroTravelGroup = page.locator('[data-testid="travel-stage-2"] [role="group"]').first();
    await zeroTravelGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type(zeroDdmmyyyy);
    await page.getByRole('button', { name: /Proceed to Preview/i }).click();
    await page.getByTestId('travel-zero-tax-preview-notice').waitFor({ state: 'visible' });
    await page.getByTestId('confirm-passenger-0').click();
    await page.getByRole('button', { name: /Complete Zero-Tax Assessment/i }).click();
    await page.getByTestId('walkin-payment-result').waitFor({ state: 'visible' });
    const zeroWalkinText = await page.getByTestId('walkin-payment-result').innerText();
    assert.match(zeroWalkinText, /Not Issued \(Zero-Tax Assessment\)/);
    assert.doesNotMatch(zeroWalkinText, /NBR-CHL-/);
    consumerProofs['M16-travel-tax-modal'] = { status: 'PASS', scenarioId: 'B03-travel-other-tax-walkin', detail: 'Verified Other Tax chooser, Travel Tax V1 EN/BN progressive modal stages, Land/Water ports, OTC, Zero-Tax, and reload recovery' };
    return {
      detail: 'Verified Other Tax chooser, Travel Tax V1 EN/BN stage contract, Land/Water ports, OTC/Zero-Tax, and reload recovery',
      observedAssertions: ['other_tax_chooser_navigation', 'travel_medical_guidance_focus_return', 'travel_foreign_back_correction', 'travel_edit_remove_recalc_and_otc_zero_tax'],
    };
    });

    await runScenario('B04-all-tax-walkin', async () => {
    await page.setViewportSize({ width: 1280, height: 900 });
    // 5. All Tax Payments (Priority 01 walk-in): A03 Login/Walk-In access -> Stage 1 directly (no legacy category grid/manual scope), segmented TIN search, masked right rail, Stage 2 tabs + 7 expandable head groups + checkboxes + allocation-aware remove confirm, Stage 3 payer info + contact + breakdown
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByRole('button', { name: /Back to payment access/i }).click();
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('alltax-taxpayer-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('all-tax-category-grid').count(), 0);
    assert.equal(await page.getByRole('radio', { name: /Own Liability|Facilitation/i }).count(), 0);

    // F-020-T03: Controlled transient TIN lookup failure shows inline error + Retry without phantom selection or auto-saved beneficiary contact, then retry succeeds cleanly
    const benBeforeF020 = await page.evaluate(() => window.localStorage.getItem('sohojkor_beneficiaries_v1'));
    await page.evaluate(() => window.sessionStorage.setItem('__sohojkor_sim_tin_lookup_fail_once', '1'));
    await page.getByTestId('alltax-tin-input').fill('882349102384');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-tin-unavailable-alert').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[role="alert"]').count(), 1, 'F-020-T03: unavailable TIN lookup must announce single role="alert"');
    assert.equal(await page.getByTestId('alltax-tin-input').inputValue(), '882349102384');
    assert.equal(await page.getByTestId('alltax-tin-result-card').count(), 0);
    assert.equal(await page.getByTestId('selected-taxpayers-list').count(), 0, 'F-020-T03: failed TIN lookup must not create a phantom selected taxpayer');
    assert.equal(await page.evaluate(() => window.localStorage.getItem('sohojkor_beneficiaries_v1')), benBeforeF020, 'F-020-T03: failed TIN lookup must not auto-save a beneficiary contact');
    await page.getByTestId('alltax-tin-retry-btn').click();
    await page.getByTestId('alltax-add-taxpayer-btn').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-tin-unavailable-alert').count(), 0);
    assert.equal(await page.evaluate(() => window.localStorage.getItem('sohojkor_beneficiaries_v1')), benBeforeF020, 'F-020-T03: one-time TIN retry must not auto-save a beneficiary contact');
    consumerProofs['F-020-T03'] = {
      status: 'PASS',
      scenarioId: 'B04-all-tax-walkin',
      verifiedClauses: [
        'transient_lookup_single_alert',
        'input_preserved_on_failure',
        'no_phantom_profile_or_autosaved_contact',
        'retry_recovers_lookup_cleanly',
      ],
      detail: 'Verified transient TIN lookup failure with single role="alert", input preservation, zero phantom selection, zero auto-saved contact, and Retry recovery',
    };
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('alltax-tin-input').fill('992384102938');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    assert.match(await page.getByTestId('alltax-auto-scope-badge').innerText(), /Facilitation \/ Multi-Taxpayer/);
    assert.match(await page.getByTestId('alltax-rail-taxpayers').innerText(), /882\*{9}/);
    assert.match(await page.getByTestId('alltax-rail-taxpayers').innerText(), /992\*{9}/);
    assert.equal(await page.getByTestId('alltax-rail-tp-882349102384').getAttribute('data-identity-card'), 'canonical');
    assert.equal(await page.getByTestId('alltax-rail-tp-882349102384').getAttribute('data-identity-domain'), 'all-tax');

    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    const groupIds = await page.locator('[data-testid^="tax-group-"]:not([data-testid^="tax-group-toggle-"])').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
    assert.deepEqual(groupIds, [
      'tax-group-tax_with_return',
      'tax-group-advance_tax',
      'tax-group-assessed_demand',
      'tax-group-penalty',
      'tax-group-appellate_tribunal',
      'tax-group-other_tax',
      'tax-group-source_tax',
    ]);
    assert.match(await page.getByTestId('alltax-head-catalogue-status').innerText(), /168 available payment heads/);
    assert.equal(await page.getByTestId('frequent-tax-heads').count(), 0);
    assert.equal(await page.getByRole('button', { name: /Save as Draft/i }).count(), 0);
    assert.equal(await page.locator('[data-testid^="head-remarks-input-"]').count(), 0);

    // Blocked V1 head #5 [19AAAAA] is searchable, visibly blocked, and disabled; Select All Matching + Clear selection work cleanly
    await page.getByTestId('alltax-head-search').fill('19AAAAA');
    assert.equal(await page.getByTestId('head-checkbox-5').isDisabled(), true);
    assert.match(await page.getByTestId('head-blocked-note-5').innerText(), /omitted in 2022/i);
    await page.getByTestId('alltax-head-search').fill('Advance');
    await page.getByTestId('alltax-select-all-matching-btn').click();
    assert.match(await page.getByTestId('alltax-allocation-limit').innerText(), /\/ 256/);
    await page.getByTestId('alltax-clear-selection-btn').click();
    await page.getByTestId('alltax-head-search').fill('');

    // Check [74] Tax with return (head 125) for Taxpayer A + verify walk-in guests never receive suggested chips/info + single parent remarks with exact whitespace & Bengali multiline content
    await page.getByTestId('head-checkbox-125').click();
    assert.equal(await page.locator('[data-testid^="suggested-amount-"]').count(), 0);
    assert.equal(await page.getByTestId('payment-amount-suggestion-info').count(), 0);
    assert.equal(await page.getByTestId('head-amount-input-125').inputValue(), '');
    await page.getByTestId('head-amount-input-125').fill('5000');
    assert.equal(await page.getByTestId('head-amount-input-125').inputValue(), '5000');
    await page.getByTestId('alltax-parent-remarks-input').fill('  Line 1 note  \nবাংলা চালান মন্তব্য  ');
    await page.getByTestId('alltax-toggle-calculations').click();
    await page.getByTestId('alltax-calculations-breakdown').waitFor({ state: 'visible' });

    // F-031-T02: Tax with Return (125) blocks a second AY on the same head, blocks mixing a second non-Return head (121) AND blocks Select All Matching from adding other heads to Taxpayer A before submission
    const walkInCountBeforeF031T02 = (await readScopedLedgerStats(page, 'walkin')).txCount;
    assert.equal(await page.getByTestId('add-ay-125').count(), 0, 'F-031-T02: Tax with Return must block adding a second AY before submission');
    await page.getByTestId('tax-group-toggle-advance_tax').click();
    await page.getByTestId('head-checkbox-121').click();
    await page.getByRole('alert').first().waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('head-row-config-121').count(), 0);
    await page.getByTestId('alltax-head-search').fill('Advance');
    await page.getByTestId('alltax-select-all-matching-btn').click();
    await page.getByRole('alert').first().waitFor({ state: 'visible' });
    await page.getByTestId('alltax-head-search').fill('');
    assert.equal(await page.getByTestId('head-row-config-121').count(), 0);
    assert.equal(await page.getByTestId('head-amount-input-125').inputValue(), '5000');
    assert.equal((await readScopedLedgerStats(page, 'walkin')).txCount, walkInCountBeforeF031T02, 'F-031-T02: rejected attempts must never create a financial submission');
    consumerProofs['F-031-T02'] = {
      status: 'PASS',
      scenarioId: 'B04-all-tax-walkin',
      verifiedClauses: [
        'second_ay_blocked_before_submit',
        'second_head_rejected_before_submit',
        'select_all_matching_blocked_for_return_taxpayer',
        'no_premature_financial_submission',
      ],
      detail: 'Verified Tax with Return blocks second AY (add-ay-125 absent), rejects same-taxpayer second head and Select All Matching additions before submission while preserving active allocation 5000 with 0 premature submissions',
    };

    // Switching to Taxpayer B tab allows Taxpayer A Return + Taxpayer B Advance in same transaction
    await page.getByTestId('taxpayer-tab-992384102938').click();
    await page.getByTestId('head-checkbox-121').click();
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('show-first-incomplete-btn').waitFor({ state: 'visible' });
    await page.getByTestId('show-first-incomplete-btn').click();
    await page.getByTestId('head-amount-input-121').fill('1500');
    assert.match(await page.getByTestId('alltax-stage2-grand-total').innerText(), /6,500/);

    // Stage 2 is calculation-only; the visible Edit Taxpayers action returns to the identity rail. Preserve allocations and remarks on both round trips.
    await page.getByTestId('alltax-edit-taxpayers-btn').click();
    await page.getByTestId('alltax-taxpayer-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-rail-remove-992384102938').click();
    const rmDialog = page.locator('#alltax-remove-taxpayer-confirm');
    await rmDialog.waitFor({ state: 'visible' });
    assert.match(await rmDialog.innerText(), /1,500/);
    await rmDialog.getByRole('button', { name: /Keep Taxpayer/i }).click();
    await rmDialog.waitFor({ state: 'hidden' });
    await page.getByTestId('alltax-rail-tp-992384102938').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('alltax-stage2-grand-total').innerText(), /6,500/);
    assert.equal(await page.getByTestId('head-amount-input-121').inputValue(), '1500');

    await page.getByTestId('alltax-edit-taxpayers-btn').click();
    await page.getByTestId('alltax-taxpayer-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-rail-remove-992384102938').click();
    await rmDialog.waitFor({ state: 'visible' });
    assert.match(await rmDialog.innerText(), /1,500/);
    await rmDialog.getByRole('button', { name: /Remove Taxpayer/i }).click();
    await rmDialog.waitFor({ state: 'hidden' });
    assert.equal(await page.getByTestId('alltax-rail-tp-992384102938').count(), 0);
    await page.getByTestId('alltax-rail-tp-882349102384').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('alltax-stage2-grand-total').innerText(), /5,000/);
    assert.equal(await page.getByTestId('taxpayer-tab-992384102938').count(), 0);
    assert.equal(await page.getByTestId('head-amount-input-125').inputValue(), '5000');
    assert.equal(await page.getByTestId('alltax-parent-remarks-input').inputValue(), '  Line 1 note  \nবাংলা চালান মন্তব্য  ');

    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('alltax-preview-total-words').innerText(), /Five Thousand Taka only/i);
    await page.evaluate(() => window.sessionStorage.setItem('__sohojkor_sim_tin_lookup_fail_once', '1'));
    await page.getByTestId('alltax-guest-payer-tin-input').fill('992384102938');
    await page.getByRole('button', { name: /Search payer TIN/i }).click();
    await page.getByTestId('alltax-guest-payer-tin-unavailable-alert').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[role="alert"]').count(), 1, 'Guest payer TIN unavailable lookup must announce single role="alert"');
    assert.equal(await page.getByTestId('alltax-guest-payer-tin-input').inputValue(), '992384102938', 'F-020-T03: guest payer TIN input must be retained across transient lookup error');
    await page.getByTestId('alltax-guest-payer-tin-retry-btn').click();
    await page.getByTestId('alltax-confirm-guest-payer-btn').click();
    await page.getByTestId('alltax-guest-payer-confirmed').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-guest-payer-confirmed').getAttribute('data-identity-card'), 'canonical');
    assert.equal(await page.getByTestId('alltax-guest-payer-confirmed').getAttribute('data-identity-domain'), 'guest-payer');
    assert.equal(await page.getByTestId('alltax-payer-name-input').evaluate((el) => el.hasAttribute('readonly')), true);
    await page.getByTestId('alltax-clear-guest-payer-btn').click();
    assert.equal(await page.getByTestId('alltax-payer-name-input').inputValue(), '');
    assert.equal(await page.getByTestId('alltax-payer-name-input').evaluate((el) => el.hasAttribute('readonly')), false);
    await page.getByTestId('alltax-guest-payer-tin-input').fill('992384102938');
    await page.getByRole('button', { name: /Search payer TIN/i }).click();
    await page.getByTestId('alltax-confirm-guest-payer-btn').click();
    await page.getByTestId('alltax-guest-payer-confirmed').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-payer-phone-input').fill('01712345678');
    await page.getByTestId('alltax-payer-email-input').fill('guest@nbr.gov.bd');
    assert.equal(await page.getByTestId('alltax-preview-remarks').textContent(), '  Line 1 note  \nবাংলা চালান মন্তব্য  ');
    // F-022-T03: Stage 3 -> Stage 2 Back -> Forward retains exact recipient, selection context, confirmed guest payer, phone, email, amounts & multiline remarks
    const recipientsTagBeforeBack = await page.getByTestId('alltax-preview-recipients-tag').innerText();
    const totalWordsBeforeBack = await page.getByTestId('alltax-preview-total-words').innerText();
    assert.match(await page.getByTestId('all-tax-preview-step').innerText(), /882\*{9}/);
    await page.locator('#shared-pay-tax-modal .MuiDialogActions-root').getByRole('button', { name: /^Back$/i }).click();
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('head-amount-input-125').inputValue(), '5000');
    assert.equal(await page.getByTestId('alltax-parent-remarks-input').inputValue(), '  Line 1 note  \nবাংলা চালান মন্তব্য  ');
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-guest-payer-confirmed').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-preview-recipients-tag').innerText(), recipientsTagBeforeBack);
    assert.equal(await page.getByTestId('alltax-preview-total-words').innerText(), totalWordsBeforeBack);
    assert.match(await page.getByTestId('all-tax-preview-step').innerText(), /882\*{9}/);
    assert.equal(await page.getByTestId('alltax-payer-phone-input').inputValue(), '01712345678');
    assert.equal(await page.getByTestId('alltax-payer-email-input').inputValue(), 'guest@nbr.gov.bd');
    assert.equal(await page.getByTestId('alltax-preview-remarks').textContent(), '  Line 1 note  \nবাংলা চালান মন্তব্য  ');
    consumerProofs['F-022-T03'] = {
      status: 'PASS',
      scenarioId: 'B04-all-tax-walkin',
      verifiedClauses: [
        'back_to_heads_preserves_allocations_and_remarks',
        'forward_to_preview_preserves_recipient_and_selection_context',
        'confirmed_guest_payer_and_contact_retained',
      ],
      detail: 'Verified Stage 3 -> Stage 2 Back and forward retains exact recipient, selection context, allocations, remarks, confirmed guest payer, phone, and email',
    };
    await page.getByTestId('alltax-preview-continue-btn').click();

    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /Nagad/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByRole('button', { name: /Confirm & Pay/i }).click();
    const walkinResult = page.getByTestId('walkin-payment-result');
    await walkinResult.waitFor({ state: 'visible' });
    const guestAllTaxRefMatch = (await walkinResult.innerText()).match(/SOHO-2026-\d+/);
    assert.ok(guestAllTaxRefMatch, 'Completed walk-in All Tax should display transactionRef');
    assert.equal(await walkinResult.getByRole('button', { name: /Challan Details & Print/i }).count(), 0);
    assert.equal(await walkinResult.getByRole('button', { name: /View Receipt|View Sample Receipt/i }).count(), 0);
    const walkinCertBtn = walkinResult.getByRole('button', { name: /View Payment Certificate/i });
    await walkinCertBtn.waitFor({ state: 'visible' });
    await walkinCertBtn.click();
    const walkinCertDialog = page.locator('#receipt-modal');
    await walkinCertDialog.waitFor({ state: 'visible' });
    await walkinCertDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    await walkinCertDialog.getByTestId('universal-certificate-header').waitFor({ state: 'visible' });
    await walkinCertDialog.getByTestId('certificate-record-type').waitFor({ state: 'visible' });
    assert.equal(await walkinCertDialog.getByTestId('certificate-simulation-disclaimer').count(), 0);
    assert.match(await walkinCertDialog.getByTestId('payment-certificate-total').innerText(), /৳/);
    assert.equal(await walkinCertDialog.getByTestId('receipt-payment-remarks').textContent(), '  Line 1 note  \nবাংলা চালান মন্তব্য  ');
    assert.match(await walkinCertDialog.innerText(), /guest@nbr\.gov\.bd/);
    await walkinCertDialog.getByRole('button', { name: /^Print( certificate)?$/i }).waitFor({ state: 'visible' });
    await walkinCertDialog.getByRole('button', { name: /^Download( PDF)?$/i }).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await walkinCertDialog.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, walkinCertBtn, 'walk-in All Tax View Payment Certificate');
    await walkinResult.getByRole('button', { name: /Continue without Login/i }).waitFor({ state: 'visible' });
    // F-178-T01 (Guest Return reopen via VerifyRecordDialog in active walk-in session before session rotation)
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Tax certificates/i }).click();
    const guestReturnVerifyDialog = page.locator('[role="dialog"][aria-labelledby="home2-verify-dialog-title"]');
    await guestReturnVerifyDialog.waitFor({ state: 'visible' });
    await guestReturnVerifyDialog.getByTestId('verify-modal-reference').fill(guestAllTaxRefMatch[0]);
    await guestReturnVerifyDialog.getByTestId('verify-modal-mobile').fill('01712345678');
    await guestReturnVerifyDialog.getByRole('button', { name: /Search records/i }).click();
    await guestReturnVerifyDialog.getByRole('button', { name: /Open receipt/i }).click();
    const reopenedGuestReturnCert = page.locator('#receipt-modal');
    await reopenedGuestReturnCert.waitFor({ state: 'visible' });
    assert.equal(
      await reopenedGuestReturnCert.getByTestId('receipt-payment-remarks').textContent(),
      '  Line 1 note  \nবাংলা চালান মন্তব্য  ',
      'F-178-T01 reopen exact remarks mismatch for Guest Return multiline EN/BN >20 chars'
    );
    await page.keyboard.press('Escape');
    await reopenedGuestReturnCert.waitFor({ state: 'detached', timeout: 3000 });

    // F-178-T01 (Guest Other Tax quadrant): multiline EN/BN >20 chars remarks through Stage 3 review, isolated submit, and reopened certificate
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-walkin-btn').click();
    const guestOtherRemarks = 'Guest Other Tax Line 1\nঅন্যান্য কর চালান মন্তব্য লাইন ২';
    await page.getByTestId('alltax-tin-input').fill('992384102938');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('tax-group-toggle-advance_tax').click();
    await page.getByTestId('head-checkbox-121').click();
    await page.getByTestId('head-amount-input-121').fill('2200');
    await page.getByTestId('alltax-parent-remarks-input').fill(guestOtherRemarks);
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-preview-remarks').textContent(), guestOtherRemarks);
    await page.getByTestId('alltax-payer-phone-input').fill('01712345678');
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /Nagad/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByRole('button', { name: /Confirm & Pay/i }).click();
    await walkinResult.waitFor({ state: 'visible' });
    const guestOtherRefMatch = (await walkinResult.innerText()).match(/SOHO-2026-\d+/);
    assert.ok(guestOtherRefMatch, 'F-178-T01: Guest Other Tax must emit transactionRef for reopen verification');
    const guestOtherCertBtn = walkinResult.getByRole('button', { name: /View Payment Certificate/i });
    await guestOtherCertBtn.click();
    const guestOtherCertDialog = page.locator('#receipt-modal');
    await guestOtherCertDialog.waitFor({ state: 'visible' });
    assert.equal(await guestOtherCertDialog.getByTestId('receipt-payment-remarks').textContent(), guestOtherRemarks);
    await page.keyboard.press('Escape');
    await guestOtherCertDialog.waitFor({ state: 'detached', timeout: 3000 });
    // F-031-T03 (Guest post-confirmation interrupt): Reload after completed walk-in returns cleanly to access gate without duplicating payment
    const walkInBeforeReload = await readScopedLedgerStats(page, 'walkin');
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-walkin-btn').waitFor({ state: 'visible' });
    assert.equal((await readScopedLedgerStats(page, 'walkin')).txCount, walkInBeforeReload.txCount, 'F-031-T03: post-confirmation reload must not duplicate walk-in payment');
    // F-178-T01 (Guest Other Tax reopen via VerifyRecordDialog after reload in active walk-in session)
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Tax certificates/i }).click();
    const guestOtherVerifyDialog = page.locator('[role="dialog"][aria-labelledby="home2-verify-dialog-title"]');
    await guestOtherVerifyDialog.waitFor({ state: 'visible' });
    await guestOtherVerifyDialog.getByTestId('verify-modal-reference').fill(guestOtherRefMatch[0]);
    await guestOtherVerifyDialog.getByTestId('verify-modal-mobile').fill('01712345678');
    await guestOtherVerifyDialog.getByRole('button', { name: /Search records/i }).click();
    await guestOtherVerifyDialog.getByRole('button', { name: /Open receipt/i }).click();
    const reopenedGuestOtherCert = page.locator('#receipt-modal');
    await reopenedGuestOtherCert.waitFor({ state: 'visible' });
    assert.equal(
      await reopenedGuestOtherCert.getByTestId('receipt-payment-remarks').textContent(),
      guestOtherRemarks,
      'F-178-T01 reopen exact remarks mismatch for Guest Other Tax multiline EN/BN >20 chars'
    );
    await page.keyboard.press('Escape');
    await reopenedGuestOtherCert.waitFor({ state: 'detached', timeout: 3000 });

    // F-078 & F-076 (Guest): Reload recovers All Tax guest session without drafts; Dirty Close shows Discard + Cancel only (no Save Draft)
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('alltax-tin-input').fill('992384102938');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('tax-group-toggle-advance_tax').click();
    await page.getByTestId('head-checkbox-121').click();
    await page.getByTestId('head-amount-input-121').fill('3300');
    await page.reload({ waitUntil: 'networkidle' });
    assert.match(await page.getByTestId('alltax-stage2-grand-total').innerText(), /3,300/);
    await page.getByTestId('alltax-continue-preview-btn').click();
    assert.equal(await page.getByTestId('alltax-payer-phone-input').inputValue(), '');
    await page.keyboard.press('Escape');
    await page.getByTestId('modal-dirty-guard').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('dirty-guard-save-draft').count(), 0);
    await page.getByTestId('dirty-guard-cancel').click();
    assert.match(await page.getByTestId('alltax-preview-total-words').innerText(), /Three Thousand Three Hundred Taka only/i);
    await page.keyboard.press('Escape');
    await page.getByTestId('dirty-guard-discard').click();
    await page.waitForURL('**/');
    consumerProofs['M16-all-tax-modal'] = { status: 'PASS', scenarioId: 'B04-all-tax-walkin', detail: 'Verified All Tax walk-in progressive modal, TIN lookup retry, group rules, preview, channel, certificate, and dirty guard' };

    // Walk-in V11 guest TIN (123456789012) & notice taxpayer/category match vs mismatch, then guest receipt claim setup
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('alltax-tin-input').fill('123456789012');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('tax-group-toggle-assessed_demand').click();
    await page.getByTestId('head-checkbox-145').click();
    await page.getByTestId('head-amount-input-145').fill('80000');
    await page.getByTestId('alltax-continue-preview-btn').click();
    assert.equal(await page.getByTestId('alltax-nbr-notice-input').count(), 0);
    assert.match(await page.getByTestId('alltax-preview-jurisdiction-123456789012').innerText(), /Tax Zone:.*Tax Circle:/);
    await page.getByTestId('alltax-payer-phone-input').fill('01712345678');
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.locator('#shared-pay-tax-modal .MuiDialogActions-root').getByRole('button', { name: /^Back$/i }).click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.getByTestId('dirty-guard-discard').click();
    await page.waitForURL('**/');

    // US-001-T01 Part 1: From public home (/) click Pay Income Tax -> Walk-in -> confirmed TIN (882349102384) & AY (2026-2027) Tax with Return
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Pay Income Tax/i }).first().click();
    await page.waitForURL('**/all-taxes');
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('alltax-tin-input').fill('882349102384');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('head-checkbox-125').click();
    await page.getByTestId('head-amount-input-125').fill('5000');
    assert.equal(await page.getByTestId('alltax-parent-remarks-input').inputValue(), '');
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('alltax-payer-phone-input').fill('01712345678');
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /Nagad/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    // Rev29/Rev31 Step 2: Mounted Chromium post-write guest recovery cleanup failure -> Back/forward (channel -> preview -> channel) + reload + retry reconciles same committed tx (0 duplicates, recovery cleared)
    const preGuestCleanupStats = await readScopedLedgerStats(page, 'walkin');
    await page.evaluate(() => {
      const proto = Object.getPrototypeOf(window.sessionStorage);
      const origRemove = proto.removeItem;
      let trips = 0;
      proto.removeItem = function patchedRemove(k) {
        if (trips < 2 && String(k) === 'sohojkor_guest_alltax_recovery_v1') {
          trips += 1;
          if (trips >= 2) proto.removeItem = origRemove;
          throw new Error('Simulated guest recovery cleanup error');
        }
        return origRemove.apply(this, arguments);
      };
    });
    await page.getByTestId('confirm-channel-payment-btn').click();
    const postCleanupAlert = page.getByTestId('payment-submit-error');
    await postCleanupAlert.filter({ hasText: /was recorded, but post-payment cleanup failed/i }).waitFor({ state: 'visible' });
    const postCleanupAlertText = await postCleanupAlert.innerText();
    assert.doesNotMatch(postCleanupAlertText, /Payment submission failed/i, 'Post-commit cleanup failure must never report Payment submission failed');
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('walkin-payment-result').count(), 0);
    const midGuestCleanupStats = await readScopedLedgerStats(page, 'walkin');
    assert.equal(midGuestCleanupStats.txCount, preGuestCleanupStats.txCount + 1, 'Post-write cleanup throw must leave single committed guest tx');
    // Rev31: Exercise Back (channel -> preview) and forward (preview -> channel) while post-commit cleanup is pending
    await page.locator('#shared-pay-tax-modal .MuiDialogActions-root').getByRole('button', { name: /^Back$/i }).click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByTestId('confirm-channel-payment-btn').click();
    await postCleanupAlert.filter({ hasText: /was recorded, but post-payment cleanup failed/i }).waitFor({ state: 'visible' });
    assert.equal((await readScopedLedgerStats(page, 'walkin')).txCount, preGuestCleanupStats.txCount + 1, 'Back/forward + retry while cleanup fails must create 0 duplicate transactions');
    // Rev31: Exercise reload after failed cleanup -> reconciles original committed tx on mount once storage is available
    await page.reload({ waitUntil: 'networkidle' });
    await walkinResult.waitFor({ state: 'visible' });
    const afterRetryGuestStats = await readScopedLedgerStats(page, 'walkin');
    assert.equal(afterRetryGuestStats.txCount, preGuestCleanupStats.txCount + 1, 'Reload/retry after guest post-commit cleanup failure must create 0 duplicate transactions');
    assert.equal(await page.evaluate(() => window.sessionStorage.getItem('sohojkor_guest_alltax_recovery_v1')), null, 'Retry/reload must finish clearing guest recovery state');
    consumerProofs['Rev29-guest-cleanup-recovery'] = {
      status: 'PASS',
      scenarioId: 'B04-all-tax-walkin',
      verifiedClauses: ['post_write_cleanup_recovery_no_duplicate', 'recoverable_notice_without_false_failure', 'guest_recovery_cleared_on_retry'],
      detail: 'Verified guest walk-in Confirm post-write sessionStorage.removeItem failure across Back/forward, retry, and reload keeps committed tx once, shows recoverable notice without false payment-failure wording, and completes cleanly with 0 duplicates and cleared recovery',
    };
    const guestClaimResultText = await walkinResult.innerText();
    guestClaimRefMatch = guestClaimResultText.match(/SOHO-2026-\d+/);
    const guestClaimChallanMatch = guestClaimResultText.match(/NBR-CHL-\d{4}-\d+/);
    assert.ok(guestClaimRefMatch, 'F-031-T03: Saved guest Tax with Return must emit transactionRef');
    assert.ok(guestClaimChallanMatch, 'F-031-T03: Saved guest Tax with Return must emit challanNumber');
    guestClaimChallan = guestClaimChallanMatch[0];
    const guestBlankCertBtn = walkinResult.getByRole('button', { name: /View Payment Certificate/i });
    await guestBlankCertBtn.click();
    const guestBlankCertDialog = page.locator('#receipt-modal');
    await guestBlankCertDialog.waitFor({ state: 'visible' });
    await guestBlankCertDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    const guestCertInitialText = await guestBlankCertDialog.innerText();
    assert.match(guestCertInitialText, new RegExp(guestClaimRefMatch[0]));
    assert.match(guestCertInitialText, new RegExp(guestClaimChallan));
    assert.match(guestCertInitialText, /Md\. Rafiqul Islam/);
    assert.match(guestCertInitialText, /Tax with return/i);
    assert.match(guestCertInitialText, /2026-2027/);
    assert.match(guestCertInitialText, /5,000/);
    await guestBlankCertDialog.getByRole('button', { name: /^Print( certificate)?$/i }).waitFor({ state: 'visible' });
    await guestBlankCertDialog.getByRole('button', { name: /^Download( PDF)?$/i }).waitFor({ state: 'visible' });
    assert.equal(await guestBlankCertDialog.getByTestId('receipt-payment-remarks').count(), 0, 'Optional blank guest Return remarks must be omitted cleanly');
    await page.keyboard.press('Escape');
    await guestBlankCertDialog.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, guestBlankCertBtn, 'walk-in blank remarks View Payment Certificate');

    // F-031-T03 Part 1 (on the EXACT saved guest Tax with Return transaction): interrupt via reload -> verify no duplicate -> reopen THAT SAME transaction by saved reference + verified receipt mobile (and fail closed on wrong mobile)
    const walkInStatsAfterGuestReturn = await readScopedLedgerStats(page, 'walkin');
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-walkin-btn').waitFor({ state: 'visible' });
    assert.equal((await readScopedLedgerStats(page, 'walkin')).txCount, walkInStatsAfterGuestReturn.txCount, 'F-031-T03: reload after guest confirmation must not duplicate transaction');

    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Tax certificates/i }).click();
    const guestVerifyDialog = page.locator('[role="dialog"][aria-labelledby="home2-verify-dialog-title"]');
    await guestVerifyDialog.waitFor({ state: 'visible' });
    // Wrong mobile must fail closed and never expose the saved guest receipt
    await guestVerifyDialog.getByTestId('verify-modal-reference').fill(guestClaimRefMatch[0]);
    await guestVerifyDialog.getByTestId('verify-modal-mobile').fill('01700000000');
    await guestVerifyDialog.getByRole('button', { name: /Search records/i }).click();
    await guestVerifyDialog.getByTestId('receipt-session-only-notice').waitFor({ state: 'visible' });
    assert.equal(await guestVerifyDialog.getByRole('button', { name: /Open receipt/i }).count(), 0, 'F-031-T03: wrong guest receipt mobile must fail closed');
    // Exact saved reference + matching receipt mobile reopens THAT SAME transaction
    await guestVerifyDialog.getByTestId('verify-modal-mobile').fill('01712345678');
    await guestVerifyDialog.getByRole('button', { name: /Search records/i }).click();
    const guestLookupSummary = await guestVerifyDialog.getByTestId('receipt-session-only-notice').innerText();
    assert.match(guestLookupSummary, new RegExp(guestClaimRefMatch[0]));
    assert.match(guestLookupSummary, new RegExp(guestClaimChallan));
    assert.match(guestLookupSummary, /5,000/);
    await guestVerifyDialog.getByRole('button', { name: /Open receipt/i }).click();
    const reopenedGuestCert = page.locator('#receipt-modal');
    await reopenedGuestCert.waitFor({ state: 'visible' });
    const reopenedGuestCertText = await reopenedGuestCert.innerText();
    assert.match(reopenedGuestCertText, new RegExp(guestClaimRefMatch[0]));
    assert.match(reopenedGuestCertText, new RegExp(guestClaimChallan));
    assert.match(reopenedGuestCertText, /Md\. Rafiqul Islam/);
    assert.match(reopenedGuestCertText, /Tax with return/i);
    assert.match(reopenedGuestCertText, /2026-2027/);
    assert.match(reopenedGuestCertText, /5,000/);
    await page.keyboard.press('Escape');
    await reopenedGuestCert.waitFor({ state: 'detached', timeout: 3000 });
    assert.equal((await readScopedLedgerStats(page, 'walkin')).txCount, walkInStatsAfterGuestReturn.txCount, 'F-031-T03: reopening by saved reference must not duplicate transaction');

    consumerProofs['F-178-T01-guest'] = {
      status: 'PASS',
      scenarioId: 'B04-all-tax-walkin',
      verifiedClauses: [
        'guest_return_multiline_en_bn_gt20_review_submit_reopen',
        'guest_return_optional_blank_omitted',
        'guest_other_tax_multiline_en_bn_gt20_review_submit_reopen',
        'no_20char_error_or_silent_truncation',
      ],
      detail: `Verified walk-in guest Tax with Return (multiline EN/BN >20 chars reopened via ${guestAllTaxRefMatch[0]} + blank omission) and Guest Other Tax (multiline EN/BN >20 chars reopened via ${guestOtherRefMatch[0]}) with exact full text and zero 20-char error or truncation`,
    };

    // F-078 & G6C (Guest Gift Tax): Reload recovers valid walk-in Gift session, tampered SIMULATED_NO_TAX recovery fails closed, and Discard clears cleanly
    await page.goto(`${baseUrl}/gift-tax`, { waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-walkin-btn').click();
    await page.getByTestId('gift-donor-tin-input').fill('882349102384');
    await page.getByRole('button', { name: /Search Donor TIN/i }).click();
    await page.getByTestId('gift-add-donor-btn').click();
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId('gift-donor-confirmed').waitFor({ state: 'visible' });
    await page.evaluate(() => {
      const raw = window.sessionStorage.getItem('sohojkor_guest_gift_recovery_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.stage = 3;
        parsed.step = 'SIMULATED_NO_TAX';
        parsed.donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };
        parsed.relationship = 'Mother';
        parsed.relationshipTag = 'Mother';
        parsed.giftAmountInput = '520001';
        parsed.giftDate = '2026-04-10';
        window.sessionStorage.setItem('sohojkor_guest_gift_recovery_v1', JSON.stringify(parsed));
      }
    });
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.getByTestId('gift-simulated-no-tax-view').count(), 0);
    await page.getByRole('alert').filter({ hasText: /unavailable for this account/i }).waitFor({ state: 'visible' });
    await page.getByTestId('gift-donor-tin-input').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.waitForURL('**/');

    // Forged/unknown TIN in localStorage session must fail closed on reload
    await page.evaluate(() => {
      window.localStorage.setItem('sohojkor_user', JSON.stringify({ tin: '998877665544', name: 'Forged User' }));
    });
    await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
    await page.getByTestId('profile-auth-gate').waitFor({ state: 'visible' });
    return {
      detail: 'Verified walk-in All Tax stages, guest claim seed, post-write guest cleanup recovery, walk-in Gift recovery, and forged-user profile gate',
      observedAssertions: ['alltax_tin_lookup_retry', 'alltax_return_exclusivity_before_submit', 'alltax_back_forward_retains_guest_context', 'guest_post_write_cleanup_retry_no_duplicate', 'guest_return_reload_and_verify_dialog_lookup'],
    };
    });

    await runScenario('B05-auth-otp-notices', async () => {
    await page.setViewportSize({ width: 1280, height: 900 });
    // 6. Auth & Account journey (User1 / Rafiqul): unknown TIN fail-closed, wrong password, masked contacts, Resend, OTP, ?returnTo=, sequential FirstLoginNoticeDialog
    await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
    assert.equal(await page.getByLabel(/TIN or User ID|User ID/i).inputValue(), '');
    const loginFieldStyle = await page.getByLabel(/TIN or User ID|User ID/i).evaluate((el) => {
      const root = el.closest('.MuiOutlinedInput-root') || el;
      const cs = window.getComputedStyle(root);
      return { height: Math.round(root.getBoundingClientRect().height), borderRadius: cs.borderRadius };
    });
    assert.equal(loginFieldStyle.height, 56, 'IF02/IF12: Login input must be 56px tall');
    assert.equal(loginFieldStyle.borderRadius, '12px', 'IF02/IF12: Login input must preserve 12px border radius');
    assert.equal(await page.getByTestId('login-masked-contacts').count(), 0);

    // M15 Synthetic autofill animation proof (AnimationEvent dispatch, not native browser credential manager): mui-auto-fill shrinks label & expands notched outline legend; mui-auto-fill-cancel unshrinks
    const autofillStates = await page.evaluate(async () => {
      const input = document.querySelector('#demo-account-autocomplete');
      const root = input?.closest('.MuiFormControl-root');
      const label = root?.querySelector('.MuiInputLabel-root');
      const legend = root?.querySelector('.MuiOutlinedInput-notchedOutline legend');
      if (!input || !label || !legend) return { ready: false };
      const initialShrink = label.getAttribute('data-shrink');
      input.dispatchEvent(new AnimationEvent('animationstart', { animationName: 'mui-auto-fill', bubbles: true }));
      await new Promise((r) => setTimeout(r, 30));
      const autofillShrink = label.getAttribute('data-shrink');
      const autofillLegendMaxWidth = getComputedStyle(legend).maxWidth;
      input.dispatchEvent(new AnimationEvent('animationstart', { animationName: 'mui-auto-fill-cancel', bubbles: true }));
      await new Promise((r) => setTimeout(r, 30));
      const cancelShrink = label.getAttribute('data-shrink');
      return { ready: true, initialShrink, autofillShrink, autofillLegendMaxWidth, cancelShrink };
    });
    assert.equal(autofillStates.ready, true, 'Login User ID autocomplete DOM elements required for autofill animation check');
    assert.equal(autofillStates.initialShrink, 'false', 'Empty unfocused User ID label must start unshrunk');
    assert.equal(autofillStates.autofillShrink, 'true', 'mui-auto-fill animationstart must float User ID label');
    assert.notEqual(autofillStates.autofillLegendMaxWidth, '0.01px', 'mui-auto-fill must open notched outline legend gap');
    assert.equal(autofillStates.cancelShrink, 'false', 'mui-auto-fill-cancel must restore unshrunk label when empty');

    await page.getByLabel(/TIN or User ID|User ID/i).fill('998877665544');
    await page.getByLabel(/^Password/i).fill('badpass');
    assert.equal(await page.getByTestId('login-masked-contacts').count(), 0);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await page.getByRole('alert').filter({ hasText: /Unknown TIN or User ID/i }).waitFor({ state: 'visible' });

    // AUTH-D01..07: Check searchable bilingual account autocomplete finds user30 & user4 (882349102404) distinctly before selecting user1
    await selectDemoAccount(page, 'Taxpayer Account 30', /user30.*Taxpayer Account 30.*882349102430/i);
    assert.equal(await page.getByLabel(/TIN or User ID|User ID/i).inputValue(), 'user30');
    await selectDemoAccount(page, '882349102404', /user4.*Nusrat Jahan.*882349102404/i);
    assert.equal(await page.getByLabel(/TIN or User ID|User ID/i).inputValue(), 'user4');
    await selectDemoAccount(page, 'user1', /user1.*882349102384/i);
    await page.getByTestId('login-masked-contacts').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('login-masked-contacts').innerText(), /\+880\*{10}/);
    assert.match(await page.getByTestId('login-masked-contacts').innerText(), /ra\*{11}@\*{4}\.\*{3}/);

    // Typography check on /login helper/notice text >= 14px
    const loginSubMinFont = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('main p, [role="status"], [role="alert"], form p'));
      const sizes = els.map((el) => parseFloat(getComputedStyle(el).fontSize)).filter((n) => Number.isFinite(n));
      return sizes.length ? Math.min(...sizes) : 14;
    });
    assert.ok(loginSubMinFont >= 13.9, `Expected Login copy >= 14px, got ${loginSubMinFont}px`);

    await page.getByLabel(/^Password/i).fill('wrongpass');
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await page.getByRole('alert').filter({ hasText: /Incorrect User ID\/TIN or password/i }).waitFor({ state: 'visible' });

    await page.getByLabel(/^Password/i).fill('user1');
    await page.getByRole('radio', { name: /Email/i }).click();
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();

    // OTP race check: entering 6 digits and clicking Back to Login before 750ms must cancel stale continuation/auto-verify timers
    await page.getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill('123456');
    await page.getByRole('button', { name: /^Back to Login$/i }).click();
    await page.waitForTimeout(900);
    assert.match(page.url(), /\/login/);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();

    // Editing OTP before 750ms cancels stale auto-verify timer cleanly
    await page.getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill('123456');
    await page.getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill('12345');
    await page.waitForTimeout(850);
    assert.match(page.url(), /\/login/);

    await page.getByRole('button', { name: /Resend OTP/i }).click();
    await page.getByTestId('otp-resent-status').waitFor({ state: 'visible' });
    await page.getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill('999999');
    await page.getByRole('button', { name: /Verify code/i }).click();
    await page.getByRole('alert').filter({ hasText: /Incorrect OTP code/i }).waitFor({ state: 'visible' });

    await submitValidOtp(page, '123456');
    await page.waitForURL((u) => u.pathname.endsWith('/dashboard'));

    // F-083 & F-084: First-login queued notice 1 -> Acknowledge & Next -> notice 2 -> Acknowledge & Next -> recipient notice 3 -> Acknowledge (persists across reload)
    await noticeDialog.waitFor({ state: 'visible' });
    assert.match(await noticeDialog.innerText(), /First-Login Account Notice/);
    await noticeDialog.getByRole('button', { name: /Acknowledge & Next/i }).click();
    assert.match(await noticeDialog.innerText(), /Verify Assessment Year/);
    await noticeDialog.getByRole('button', { name: /Acknowledge & Next/i }).click();
    const recvPopupText = await noticeDialog.innerText();
    assert.match(recvPopupText, /Payment Received.*Facilitated by Karim Chowdhury/);
    assert.match(recvPopupText, /Facilitated by/i);
    assert.match(recvPopupText, /Assessment Year/i);
    assert.match(recvPopupText, /SOHO-2026-66201/);
    assert.match(recvPopupText, /8,500/);
    assert.match(recvPopupText, /64/);
    assert.match(recvPopupText, /2026-2027/);
    assert.equal(await noticeDialog.getByRole('button', { name: /Apply for Correction/i }).count(), 0);
    assert.equal(await noticeDialog.getByTestId('received-notice-close').count(), 0);
    await noticeDialog.getByTestId('received-notice-scroll-list').waitFor({ state: 'visible' });
    assert.equal(await noticeDialog.getByTestId('received-notice-card').getAttribute('data-unread'), 'true');
    await noticeDialog.getByTestId('received-notice-report').waitFor({ state: 'visible' });
    assert.equal(/Tasnim|Farhana|18,500/.test(recvPopupText), false);
    await noticeDialog.getByTestId('received-notice-view-cert').click();
    await noticeDialog.getByTestId('received-notice-certificate-view').waitFor({ state: 'visible' });
    await noticeDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    assert.equal(await noticeDialog.getByRole('button', { name: /Apply for Correction/i }).count(), 0);
    assert.equal(await noticeDialog.getByRole('button', { name: /^Print$/i }).count(), 0);
    assert.equal(await noticeDialog.getByRole('button', { name: /Pay Again/i }).count(), 0);
    assert.match(await noticeDialog.getByTestId('received-notice-toggle-read').innerText(), /Mark as Unread/i);
    await noticeDialog.getByTestId('received-notice-toggle-read').click();
    assert.match(await noticeDialog.getByTestId('received-notice-toggle-read').innerText(), /Mark as Read/i);
    await noticeDialog.getByTestId('received-notice-toggle-read').click();
    assert.match(await noticeDialog.getByTestId('received-notice-toggle-read').innerText(), /Mark as Unread/i);
    await noticeDialog.getByRole('button', { name: /Back to received payments/i }).click();
    await noticeDialog.getByTestId('received-notice-scroll-list').waitFor({ state: 'visible' });
    assert.equal(await noticeDialog.getByTestId('received-notice-card').getAttribute('data-unread'), 'false');
    await noticeDialog.getByRole('button', { name: /Close notification/i }).click();
    await noticeDialog.waitFor({ state: 'hidden', timeout: 3000 });
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('[role="dialog"]').count(), 0);
    return {
      detail: 'Verified User1 Auth/OTP, unknown TIN guard, returnTo redirect, and FirstLoginNoticeDialog PR #1195 actions',
      observedAssertions: ['login_unknown_tin_fail_closed', 'otp_resend_and_return_to_redirect', 'first_login_notice_sequential_and_received_actions'],
    };
    });

    await runScenario('B06-history-receipts', async () => {
    // 7. Signed-in User1 History (isolated from walk-in records), Batch 06 unified 8-col table, collapsible filters, inclusive date bounds, sort, Receipt modal actions (Save Payee, Pay Again, Correction)
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    const initialRows = await page.locator('tbody tr').count();
    assert.equal(initialRows, 2);
    const historyHeadText = await page.locator('thead').innerText();
    for (const col of ['Payment head', 'AY / Date & time', 'Facilitated by', 'Facilitated for', 'Status', 'Amount (৳)']) {
      assert.ok(historyHeadText.includes(col), `Expected unified table header "${col}" in: ${historyHeadText}`);
    }
    const historyBodyText = await page.locator('tbody').innerText();
    assert.match(historyBodyText, /882\*{9}|992\*{9}/);
    assert.equal(historyBodyText.includes('992384102938'), false);
    assert.equal(await page.locator('tbody tr').first().locator('button').count(), 1);
    assert.equal(await page.locator('tbody tr').nth(1).locator('button').count(), 1);

    const toggleFiltersBtn = page.getByTestId('toggle-filters-btn');
    assert.equal(await toggleFiltersBtn.getAttribute('aria-expanded'), 'false');
    await toggleFiltersBtn.click();
    assert.equal(await toggleFiltersBtn.getAttribute('aria-expanded'), 'true');
    await page.getByTestId('history-filters-panel').waitFor({ state: 'visible' });

    await historyGroups.nth(0).locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('10042026');
    await historyGroups.nth(1).locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('10042026');
    assert.equal(await page.locator('tbody tr').count(), 1);
    assert.match(await page.locator('tbody').innerText(), /SOHO-2026-98124/);

    await historyGroups.nth(0).locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('20042026');
    assert.equal(await page.locator('tbody tr').count(), 0);
    await page.getByText('End date cannot be earlier than start date.').waitFor({ state: 'visible' });

    await historyGroups.nth(0).locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('30022026');
    assert.equal(await page.locator('tbody tr').count(), 0);

    await page.getByTestId('date-range-clear').click();
    assert.equal(await page.locator('tbody tr').count(), initialRows);

    await page.locator('main button[aria-label*="Choose date"]').first().click();
    const calendar = page.locator('.MuiDateCalendar-root').first();
    await calendar.waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await calendar.waitFor({ state: 'hidden', timeout: 2000 });

    const amountHeaderBtn = page.locator('thead th', { hasText: /Amount/i }).locator('[role="button"]');
    await amountHeaderBtn.click(); // asc: 12,500 first
    assert.match(await page.locator('tbody tr').first().innerText(), /SOHO-2026-88342/);
    await amountHeaderBtn.click(); // desc: 25,000 first
    assert.match(await page.locator('tbody tr').first().innerText(), /SOHO-2026-98124/);
    await page.getByText(/1–2 of 2/).waitFor({ state: 'visible' });

    await page.getByTestId('rail-lang-switch').click();
    await page.getByText(/প্রতি পৃষ্ঠায় সারি:/).waitFor({ state: 'visible' });
    await page.getByTestId('rail-lang-switch').click();

    const firstDetailsBtn = page.locator('tbody tr').first().getByRole('button').first();
    await firstDetailsBtn.click();
    await receiptDialog.waitFor({ state: 'visible' });
    await receiptDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    const firstCertText = await receiptDialog.innerText();
    assert.match(firstCertText, /Taxpayers and payment allocations/);
    assert.match(firstCertText, /CERT-SOHO-2026-98124/);
    assert.match(firstCertText, /NBR-CHL-2026-881920/);
    assert.equal(await receiptDialog.getByRole('button', { name: /^Certificate$/i }).count(), 0);
    assert.equal(await receiptDialog.getByRole('button', { name: /View Receipt|View Sample Receipt/i }).count(), 0);
    const nestedCorrBtn = receiptDialog.getByRole('button', { name: /Apply for Correction/i });
    await nestedCorrBtn.waitFor({ state: 'visible' });
    await nestedCorrBtn.click();
    const nestedCorrDialog = page.locator('#correction-request-modal');
    await nestedCorrDialog.waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await nestedCorrDialog.waitFor({ state: 'detached', timeout: 3000 });
    assert.equal(await receiptDialog.isVisible(), true);
    await assertFocusRestored(page, nestedCorrBtn, 'nested Correction trigger inside Certificate modal');
    await page.keyboard.press('Escape');
    await receiptDialog.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, firstDetailsBtn, 'History first row Details button');

    // US-173-T03: Reloading /history via live route retrieves the exact same immutable document without creating duplicates
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('tbody tr').count(), initialRows);
    const reloadedRowDetailsBtn = page.locator('tbody tr').filter({ hasText: 'SOHO-2026-98124' }).getByRole('button').first();
    await reloadedRowDetailsBtn.click();
    await receiptDialog.waitFor({ state: 'visible' });
    await receiptDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    const reloadedCertText = await receiptDialog.innerText();
    assert.match(reloadedCertText, /CERT-SOHO-2026-98124/);
    assert.match(reloadedCertText, /NBR-CHL-2026-881920/);
    assert.match(reloadedCertText, /25,000/);
    await page.keyboard.press('Escape');
    await receiptDialog.waitFor({ state: 'detached', timeout: 3000 });
    consumerProofs['US-173-T03'] = {
      status: 'PASS',
      scenarioId: 'B06-history-receipts',
      verifiedClauses: [
        'history_reload_row_count_unchanged_no_duplicates',
        'reloaded_receipt_modal_matches_cert_challan_and_25000_amount',
      ],
      detail: 'Verified reload on /history retrieves exact existing immutable document (CERT-SOHO-2026-98124 / NBR-CHL-2026-881920 / 25,000) without creating duplicates',
    };

    await page.getByTestId('history-tab-received').click();
    await page.getByTestId('received-payments-section').waitFor({ state: 'visible' });
    const receivedRow = page.locator('tbody tr').filter({ hasText: 'SOHO-2026-66201' }).first();
    assert.equal(await receivedRow.locator('button').count(), 1);
    const receivedBodyText = await page.locator('tbody').innerText();
    assert.match(receivedBodyText, /SOHO-2026-66201/);
    assert.match(receivedBodyText, /8,500/);
    assert.match(receivedBodyText, /445\*{9}/);
    assert.equal(receivedBodyText.includes('445566778899'), false);
    assert.equal(/\bUnread\b|\bRead\b/.test(receivedBodyText), false);
    assert.equal(await page.getByText(/Read Status/i).count(), 0);
    assert.equal(await page.getByText('SOHO-2026-66202').count(), 0);
    assert.equal(await page.getByText('Farhana Rahman').count(), 0);
    await receivedRow.getByRole('button').first().click();
    await page.getByTestId('receipt-recipient-scope-banner').waitFor({ state: 'visible' });
    await page.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    assert.equal(await page.getByText('Farhana Rahman').count(), 0);
    const toggleReadBtn = page.getByTestId('receipt-toggle-read-btn');
    await toggleReadBtn.waitFor({ state: 'visible' });
    assert.match(await toggleReadBtn.innerText(), /Mark as Unread/i);
    await toggleReadBtn.click();
    assert.match(await toggleReadBtn.innerText(), /Mark as Read/i);
    await page.keyboard.press('Escape');
    await page.locator('#receipt-modal').waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(await receivedRow.getAttribute('data-unread'), 'true');
    // Re-opening Details automatically marks the record read again (Gmail-style behavior)
    await receivedRow.getByRole('button').first().click();
    await page.getByTestId('receipt-toggle-read-btn').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('receipt-toggle-read-btn').innerText(), /Mark as Unread/i);
    await page.keyboard.press('Escape');
    await page.locator('#receipt-modal').waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(await receivedRow.getAttribute('data-unread'), 'false');
    await page.getByTestId('history-tab-mine').click();

    await page.locator('tbody tr').filter({ hasText: 'SOHO-2026-88342' }).getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    await receiptDialog.getByTestId('receipt-save-payee-btn').click();
    const savePayeeDialog = page.locator('#save-payee-from-history-dialog');
    await savePayeeDialog.waitFor({ state: 'visible' });
    assert.match(await savePayeeDialog.innerText(), /already saved in your Beneficiaries list/i);
    await savePayeeDialog.getByRole('button', { name: /Cancel/i }).click();
    await savePayeeDialog.waitFor({ state: 'hidden', timeout: 3000 });
    await page.keyboard.press('Escape');
    await receiptDialog.waitFor({ state: 'detached', timeout: 3000 });

    // F-072 & F-073: Pay Again (inside Details modal) clones editable lines, preserves original amount (25000), requires explicit non-current AY reconfirmation, submits new payment, preserves original SOHO-2026-98124
    await page.locator('tbody tr').filter({ hasText: 'SOHO-2026-98124' }).getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    await receiptDialog.getByTestId('receipt-pay-again-btn').click();
    await page.waitForURL('**/all-taxes');
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('head-amount-input-125').inputValue(), '25000');
    assert.equal(await page.getByTestId('alltax-parent-remarks-input').inputValue(), 'Regular annual return submission');
    await page.getByTestId('alltax-parent-remarks-input').fill('');
    await page.getByTestId('alltax-edit-taxpayers-btn').click();
    await page.getByTestId('alltax-taxpayer-step').waitFor({ state: 'visible' });
    // F-023-T03: Back to taxpayer selection retains original 882********* before, during, and after one-time TIN 445566778899 add/remove/re-entry
    await page.getByTestId('selected-taxpayers-list').getByText(/882\*{9}/).waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-rail-tp-882349102384').getAttribute('data-identity-card'), 'canonical');
    await page.getByTestId('alltax-tin-input').fill('445566778899');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('selected-taxpayers-list').getByText(/445\*{9}/).waitFor({ state: 'visible' });
    await page.getByTestId('selected-taxpayers-list').getByText(/882\*{9}/).waitFor({ state: 'visible' });
    await page.getByTestId('alltax-rail-remove-445566778899').click();
    assert.equal(await page.getByTestId('alltax-rail-tp-445566778899').count(), 0);
    await page.getByTestId('selected-taxpayers-list').getByText(/882\*{9}/).waitFor({ state: 'visible' });
    // F-023-T03: Literally re-enter the one-time TIN recipient after removal, confirm both 445********* and original 882********* remain intact, then remove before Pay Again submit
    await page.getByTestId('alltax-tin-input').fill('445566778899');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('selected-taxpayers-list').getByText(/445\*{9}/).waitFor({ state: 'visible' });
    await page.getByTestId('selected-taxpayers-list').getByText(/882\*{9}/).waitFor({ state: 'visible' });
    await page.getByTestId('alltax-rail-remove-445566778899').click();
    assert.equal(await page.getByTestId('alltax-rail-tp-445566778899').count(), 0);
    await page.getByTestId('selected-taxpayers-list').getByText(/882\*{9}/).waitFor({ state: 'visible' });
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('head-amount-input-125').inputValue(), '25000');
    assert.equal(await page.getByTestId('alltax-parent-remarks-input').inputValue(), '');
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByText(/Please explicitly confirm cloned non-current Assessment Year/i).waitFor({ state: 'visible' });
    await page.getByTestId('confirm-cloned-ay-0').click();
    await page.getByTestId('head-amount-input-125').fill('27500');
    assert.match(await page.getByTestId('alltax-stage2-grand-total').innerText(), /27,500/);
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    const allTaxFacCard = page.getByTestId('signed-in-facilitator-details');
    await allTaxFacCard.waitFor({ state: 'visible' });
    assert.match(await allTaxFacCard.innerText(), /882\*{9}/);
    assert.match(await allTaxFacCard.innerText(), /\+8801712345678/);
    assert.equal(await page.getByTestId('alltax-payer-phone-input').count(), 0);
    assert.doesNotMatch(await page.getByTestId('all-tax-preview-step').innerText(), /Confirmed from your account profile/);
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /bKash/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByRole('button', { name: /Confirm & Pay/i }).click();
    const payAgainReceipt = page.locator('#receipt-modal');
    await payAgainReceipt.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    assert.match(await payAgainReceipt.getByTestId('payment-certificate-total').innerText(), /27,500/);
    assert.equal(await payAgainReceipt.getByTestId('receipt-payment-remarks').count(), 0, 'Cleared Pay Again Return remarks must omit remarks section');
    await page.keyboard.press('Escape');
    await payAgainReceipt.waitFor({ state: 'hidden', timeout: 3000 });
    await page.getByText(/Sample Payment Preview Recorded/i).waitFor({ state: 'visible' });

    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    assert.match(await page.locator('tbody tr').filter({ hasText: 'SOHO-2026-98124' }).innerText(), /25,000/);
    assert.match(await page.locator('tbody').innerText(), /27,500/);
    // Reopen original completed payment SOHO-2026-98124 after Pay Again to prove record and allocations stayed untouched
    await page.locator('tbody tr').filter({ hasText: 'SOHO-2026-98124' }).getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    await receiptDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    const reopenedOrigPayText = await receiptDialog.innerText();
    assert.match(reopenedOrigPayText, /CERT-SOHO-2026-98124/);
    assert.match(reopenedOrigPayText, /NBR-CHL-2026-881920/);
    assert.match(reopenedOrigPayText, /25,000/);
    assert.match(reopenedOrigPayText, /882349102384/);
    assert.match(reopenedOrigPayText, /Regular annual return submission/);
    await page.keyboard.press('Escape');
    await receiptDialog.waitFor({ state: 'detached', timeout: 3000 });
    consumerProofs['F-023-T03'] = {
      status: 'PASS',
      scenarioId: 'B06-history-receipts',
      verifiedClauses: [
        'back_to_recipient_choice_keeps_original_selected',
        'same_onetime_tin_reentered_cleanly',
        'original_completed_payment_reopened_immutable',
      ],
      detail: 'Verified Pay Again cloned lines, Back to Stage 1 keeps original 882********* selected through one-time TIN 445566778899 add/remove/re-entry roundtrip, AY reconfirm, and reopened original SOHO-2026-98124 remains immutable at 25,000 / NBR-CHL-2026-881920',
    };

    // F-024 + Signed-in Entry screen (starts empty!) + Manage Beneficiary roundtrip + Frequent heads focus-without-select + combined facilitation batch
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('alltax-entry-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-start-new-btn').click();
    await page.getByTestId('alltax-own-taxpayer-card').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-own-taxpayer-card').getAttribute('data-identity-card'), 'canonical');
    assert.equal(await page.getByTestId('alltax-own-taxpayer-card').getAttribute('data-identity-domain'), 'all-tax');
    await page.getByTestId('alltax-saved-beneficiaries-card').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-manage-beneficiary-btn').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('selected-taxpayers-list').count(), 0);
    await page.getByTestId('alltax-own-taxpayer-checkbox').click();
    await page.getByTestId('selected-taxpayers-list').getByText(/882\*{9}/).waitFor({ state: 'visible' });
    await page.evaluate(() => window.sessionStorage.setItem('__sohojkor_sim_tin_lookup_fail_once', '1'));
    await page.getByTestId('alltax-tin-input').fill('556677889900');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-tin-unavailable-alert').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-tin-retry-btn').click();
    await page.getByTestId('alltax-add-taxpayer-btn').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('frequent-tax-heads').waitFor({ state: 'visible' });
    const freqButtons = page.locator('[data-testid^="frequent-head-btn-"]');
    const freqCount = await freqButtons.count();
    assert.ok(freqCount > 0 && freqCount <= 5);
    const firstFreqTestId = await freqButtons.first().getAttribute('data-testid');
    const firstFreqHeadId = firstFreqTestId.replace('frequent-head-btn-', '');
    await freqButtons.first().click();
    assert.equal(await page.getByTestId(`head-checkbox-${firstFreqHeadId}`).isChecked(), false);
    assert.equal(await page.getByTestId(`head-checkbox-${firstFreqHeadId}`).evaluate((el) => document.activeElement === el), true);
    await page.getByTestId('alltax-head-search').fill('Advance');
    assert.equal(await page.getByTestId('frequent-tax-heads').count(), 0);
    await page.getByTestId('alltax-head-search').fill('');
    await page.getByTestId('frequent-tax-heads').waitFor({ state: 'visible' });

    if (await page.getByTestId('tax-group-toggle-advance_tax').getAttribute('aria-expanded') !== 'true') {
      await page.getByTestId('tax-group-toggle-advance_tax').click();
    }
    await page.getByTestId('head-checkbox-121').click();
    assert.equal(await page.getByTestId('head-amount-input-121').inputValue(), '4500');
    const sugInfo = page.getByTestId('payment-amount-suggestion-info');
    await sugInfo.waitFor({ state: 'visible' });
    await sugInfo.getByRole('button', { name: 'Why was this amount filled automatically?' }).click();
    await sugInfo.getByRole('note').waitFor({ state: 'visible' });
    assert.match(await sugInfo.getByRole('note').innerText(), /U1-AMT-02/);
    await page.getByTestId('head-row-config-121').getByRole('combobox', { name: /Assessment Year/i }).click();
    await page.getByRole('option', { name: '2024-2025' }).click();
    assert.equal(await page.getByTestId('head-amount-input-121').inputValue(), '3200');
    await page.getByTestId('head-row-config-121').getByRole('combobox', { name: /Assessment Year/i }).click();
    await page.getByRole('option', { name: '2025-2026' }).click();
    assert.equal(await page.getByTestId('head-amount-input-121').inputValue(), '');
    await page.getByTestId('head-row-config-121').getByRole('combobox', { name: /Assessment Year/i }).click();
    await page.getByRole('option', { name: '2026-2027' }).click();
    assert.equal(await page.getByTestId('head-amount-input-121').inputValue(), '4500');
    await page.getByTestId('head-amount-input-121').fill('6000');
    assert.equal(await page.getByTestId('payment-amount-suggestion-info').count(), 0);
    await page.getByTestId('taxpayer-tab-556677889900').click();
    await page.getByTestId('head-checkbox-121').click();
    assert.equal(await page.getByTestId('head-amount-input-121').inputValue(), '');
    assert.equal(await page.getByTestId('payment-amount-suggestion-info').count(), 0);
    await page.getByTestId('head-amount-input-121').fill('4000');

    // F-039-T03: Manage Beneficiary roundtrip + new lookup transient fail/retry abandoned without adding preserves existing saved-recipient lines and totals
    await page.getByTestId('alltax-edit-taxpayers-btn').click();
    await page.getByTestId('alltax-manage-beneficiary-btn').click();
    await page.waitForURL('**/beneficiaries');
    await page.getByTestId('beneficiaries-return-to-payment-btn').click();
    await page.waitForURL('**/all-taxes');
    await page.getByTestId('selected-taxpayers-list').getByText(/882\*{9}/).waitFor({ state: 'visible' });
    await page.getByTestId('selected-taxpayers-list').getByText(/556\*{9}/).waitFor({ state: 'visible' });
    await page.evaluate(() => window.sessionStorage.setItem('__sohojkor_sim_tin_lookup_fail_once', '1'));
    await page.getByTestId('alltax-tin-input').fill('123456789012');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-tin-unavailable-alert').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-tin-retry-btn').click();
    await page.getByTestId('alltax-add-taxpayer-btn').waitFor({ state: 'visible' });
    // Cancel/clear new lookup without adding third taxpayer; existing saved-recipient lines remain intact
    await page.getByTestId('alltax-tin-input').fill('');
    await page.getByTestId('alltax-continue-heads-btn').click();
    assert.match(await page.getByTestId('alltax-stage2-grand-total').innerText(), /10,000/);
    consumerProofs['F-039-T03'] = {
      status: 'PASS',
      scenarioId: 'B06-history-receipts',
      verifiedClauses: [
        'manage_beneficiary_roundtrip_retains_saved_recipients',
        'new_lookup_failure_and_retry_isolated',
        'cancelled_lookup_preserves_existing_lines_and_total',
      ],
      detail: 'Verified signed-in TIN lookup retry, Manage Beneficiary roundtrip, and abandoned/cancelled new lookup retry preserving both taxpayers and 10,000 allocation',
    };
    const signedInBatchRemarks = '  Signed-in note Line 1  \nবাংলা অনুমোদন মন্তব্য  ';
    await page.getByTestId('alltax-parent-remarks-input').fill(signedInBatchRemarks);

    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('alltax-preview-recipients-tag').innerText(), /Recipient\(s\): 1/);
    assert.match(await page.getByTestId('alltax-preview-total-words').innerText(), /Ten Thousand Taka only/i);
    assert.equal(await page.getByTestId('alltax-preview-remarks').textContent(), signedInBatchRemarks);
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /bKash/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByRole('button', { name: /Confirm & Pay/i }).click();
    const batchReceipt = page.locator('#receipt-modal');
    await batchReceipt.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    assert.match(await batchReceipt.getByTestId('payment-certificate-total').innerText(), /10,000/);
    assert.equal(await batchReceipt.getByTestId('receipt-payment-remarks').textContent(), signedInBatchRemarks);
    await page.keyboard.press('Escape');
    await batchReceipt.waitFor({ state: 'hidden', timeout: 3000 });
    await page.getByText(/Sample Payment Preview Recorded/i).waitFor({ state: 'visible' });

    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    const batchRow = page.locator('tbody tr').filter({ hasText: '10,000' }).first();
    await batchRow.waitFor({ state: 'visible' });
    assert.match(await batchRow.innerText(), /\+1 more/);
    assert.equal(await batchRow.locator('button').count(), 1);
    await batchRow.getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    assert.equal(await receiptDialog.getByTestId('receipt-payment-remarks').textContent(), signedInBatchRemarks);
    await receiptDialog.getByTestId('receipt-save-payee-btn').click();
    const historySaveDialog = page.locator('#save-payee-from-history-dialog');
    await historySaveDialog.waitFor({ state: 'visible' });
    await historySaveDialog.getByLabel(/Name \(Optional\)/i).fill('');
    assert.equal(await historySaveDialog.getByLabel(/Name \(Optional\)/i).inputValue(), '');
    await historySaveDialog.getByLabel(/Relationship/i).click();
    await page.getByRole('option', { name: /^Others$/i }).click();
    await historySaveDialog.getByLabel(/Custom Relationship Tag/i).fill('Tax Advisor');
    await historySaveDialog.getByRole('button', { name: /Save Beneficiary/i }).click();
    await historySaveDialog.waitFor({ state: 'hidden', timeout: 3000 });
    await page.keyboard.press('Escape');
    await receiptDialog.waitFor({ state: 'detached', timeout: 3000 });

    // F-178-T01 (Signed-in Tax with Return quadrant): multiline EN/BN >20 chars through review, submit, and reopened original document in /history
    const signedInReturnRemarks = 'Signed-in Return Line 1\nরিটার্ন কর চালান মন্তব্য লাইন ২';
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('alltax-entry-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-start-new-btn').click();
    await page.getByTestId('alltax-own-taxpayer-checkbox').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('head-checkbox-125').click();
    await page.getByTestId('head-amount-input-125').fill('7777');
    await page.getByTestId('alltax-parent-remarks-input').fill(signedInReturnRemarks);
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-preview-remarks').textContent(), signedInReturnRemarks);
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /bKash/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByRole('button', { name: /Confirm & Pay/i }).click();
    const signedReturnReceipt = page.locator('#receipt-modal');
    await signedReturnReceipt.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    assert.equal(await signedReturnReceipt.getByTestId('receipt-payment-remarks').textContent(), signedInReturnRemarks);
    await page.keyboard.press('Escape');
    await signedReturnReceipt.waitFor({ state: 'hidden', timeout: 3000 });
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    const signedReturnRow = page.locator('tbody tr').filter({ hasText: '7,777' }).first();
    await signedReturnRow.waitFor({ state: 'visible' });
    await signedReturnRow.getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    assert.equal(await receiptDialog.getByTestId('receipt-payment-remarks').textContent(), signedInReturnRemarks);
    await page.keyboard.press('Escape');
    await receiptDialog.waitFor({ state: 'detached', timeout: 3000 });
    consumerProofs['F-178-T01'] = {
      status: 'PASS',
      scenarioId: 'B06-history-receipts',
      verifiedClauses: [
        'signed_in_return_multiline_en_bn_gt20_review_submit_reopen',
        'signed_in_return_optional_blank_omitted',
        'signed_in_other_tax_multiline_en_bn_gt20_review_submit_reopen',
        'no_20char_error_or_silent_truncation',
      ],
      detail: 'Verified all 4 remarks quadrants: Guest Return (multiline + blank), Guest Other Tax (multiline), Signed-in Return (blank + multiline EN/BN >20 chars), and Signed-in Other Tax (multiline EN/BN >20 chars) in reopened original documents',
    };

    // F-178-T03 Live Mounted Flow: Back/Edit/Review -> Save Draft & owner-scoped Resume -> interrupted retry (0 duplicates) -> Pay Again edit ONLY new copy (original paid challan immutable)
    const f178InitialRemarks = 'Initial Alpha Remark\nপ্রাথমিক মন্তব্য';
    const f178EditedRemarks = 'Edited After Back Remark\nপুনরায় সম্পাদিত মন্তব্য';
    const f178CopyOnlyRemarks = 'Pay Again Copy Only Remark\nনতুন কপি মন্তব্য';
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('alltax-entry-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-start-new-btn').click();
    await page.getByTestId('alltax-own-taxpayer-checkbox').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('head-checkbox-125').click();
    await page.getByTestId('head-amount-input-125').fill('5432');
    await page.getByTestId('alltax-parent-remarks-input').fill(f178InitialRemarks);
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-preview-remarks').textContent(), f178InitialRemarks);
    // Back -> Edit remarks -> Review -> Back -> Save Draft
    await page.getByRole('button', { name: /^Back$/i }).last().click();
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-parent-remarks-input').fill(f178EditedRemarks);
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-preview-remarks').textContent(), f178EditedRemarks);
    await page.getByRole('button', { name: /^Back$/i }).last().click();
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await page.waitForURL('**/drafts');
    const f178DraftRow = page.locator('tbody tr').filter({ hasText: /Tax with return/i }).first();
    await f178DraftRow.waitFor({ state: 'visible' });
    await f178DraftRow.getByRole('button', { name: /Continue|Resume/i }).click();
    await page.waitForURL('**/all-taxes');
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-parent-remarks-input').inputValue(), f178EditedRemarks);
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /bKash/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    // Simulate (1) 1-shot pre-write storage interrupt, then (2) 1-shot post-commit draft deletion failure, then clean retry with 0 duplicate transactions
    const f178PreStats = await page.evaluate(() => {
      const raw = window.localStorage.getItem('sohojkor_domain_acct_882349102384');
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        txCount: Array.isArray(parsed.transactions) ? parsed.transactions.length : 0,
        draftCount: Array.isArray(parsed.drafts) ? parsed.drafts.length : 0,
      };
    });
    const f178PreCount = f178PreStats.txCount;
    await page.evaluate(() => {
      const proto = Object.getPrototypeOf(window.localStorage);
      const origSet = proto.setItem;
      let tripped = false;
      proto.setItem = function patchedSetItem(k, v) {
        if (!tripped && String(k).includes('sohojkor_domain_acct_')) {
          tripped = true;
          proto.setItem = origSet;
          throw new Error('Simulated storage interruption');
        }
        return origSet.apply(this, arguments);
      };
    });
    await page.getByTestId('confirm-channel-payment-btn').click();
    await page.getByRole('alert').filter({ hasText: /Simulated storage interruption/i }).waitFor({ state: 'visible' });
    const f178DuringErrCount = await page.evaluate(() => {
      const raw = window.localStorage.getItem('sohojkor_domain_acct_882349102384');
      return raw ? JSON.parse(raw).transactions.length : 0;
    });
    assert.equal(f178DuringErrCount, f178PreCount, 'Interrupted submit must not write partial transaction');
    // Post-write cleanup failure: allow addTransaction (drafts unchanged) then throw ONCE on deleteDraft (drafts shrunk)
    await page.evaluate((expectedDraftCount) => {
      const proto = Object.getPrototypeOf(window.localStorage);
      const origSet = proto.setItem;
      proto.setItem = function patchedPostCommitSetItem(k, v) {
        if (String(k).includes('sohojkor_domain_acct_')) {
          const parsed = JSON.parse(v);
          if (Array.isArray(parsed.drafts) && parsed.drafts.length < expectedDraftCount) {
            proto.setItem = origSet;
            throw new Error('Simulated post-commit draft cleanup failure');
          }
        }
        return origSet.apply(this, arguments);
      };
    }, f178PreStats.draftCount);
    await page.getByTestId('confirm-channel-payment-btn').click();
    const postDraftFailAlert = page.getByTestId('payment-submit-error');
    await postDraftFailAlert.filter({ hasText: /was recorded, but post-payment cleanup failed/i }).waitFor({ state: 'visible' });
    const postDraftFailAlertText = await postDraftFailAlert.innerText();
    assert.doesNotMatch(postDraftFailAlertText, /Payment submission failed/i, 'Post-commit cleanup failure must never display Payment submission failed');
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    const f178PostCommitMidStats = await page.evaluate(() => {
      const raw = window.localStorage.getItem('sohojkor_domain_acct_882349102384');
      const parsed = raw ? JSON.parse(raw) : {};
      return { txCount: parsed.transactions.length, draftCount: parsed.drafts.length };
    });
    assert.equal(f178PostCommitMidStats.txCount, f178PreCount + 1, 'Post-commit draft cleanup failure must preserve single committed tx');
    assert.equal(f178PostCommitMidStats.draftCount, f178PreStats.draftCount, 'Failed deleteDraft must leave draft until cleanup retry succeeds');
    // Rev31: Exercise Back (channel -> preview) and forward (preview -> channel), then close/reopen via /drafts owned draft Resume
    await page.locator('#shared-pay-tax-modal .MuiDialogActions-root').getByRole('button', { name: /^Back$/i }).click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.goto(`${baseUrl}/drafts`, { waitUntil: 'networkidle' });
    await page.evaluate((expectedDraftCount) => {
      const proto = Object.getPrototypeOf(window.localStorage);
      const origSet = proto.setItem;
      proto.setItem = function patchedResumePostCommitSetItem(k, v) {
        if (String(k).includes('sohojkor_domain_acct_')) {
          const parsed = JSON.parse(v);
          if (Array.isArray(parsed.drafts) && parsed.drafts.length < expectedDraftCount) {
            proto.setItem = origSet;
            throw new Error('Simulated post-commit draft cleanup failure on resume');
          }
        }
        return origSet.apply(this, arguments);
      };
    }, f178PreStats.draftCount);
    const f178RetainedDraftRow = page.locator('tbody tr').filter({ hasText: /Tax with return/i }).first();
    await f178RetainedDraftRow.waitFor({ state: 'visible' });
    await f178RetainedDraftRow.getByRole('button', { name: /Continue|Resume/i }).click();
    await page.waitForURL('**/all-taxes');
    // Mount reconciliation triggers 2nd deleteDraft trip -> retains draft on channel step with accessible retry
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await postDraftFailAlert.filter({ hasText: /was recorded, but post-payment cleanup failed/i }).waitFor({ state: 'visible' });
    // Retry Confirm after post-commit cleanup failure -> completes receipt with 0 duplicates and finishes draft cleanup
    await page.getByTestId('confirm-channel-payment-btn').click();
    const f178OrigReceipt = page.locator('#receipt-modal');
    await f178OrigReceipt.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    assert.equal(await f178OrigReceipt.getByTestId('receipt-payment-remarks').textContent(), f178EditedRemarks);
    const f178PostRetryStats = await page.evaluate(() => {
      const raw = window.localStorage.getItem('sohojkor_domain_acct_882349102384');
      const parsed = raw ? JSON.parse(raw) : {};
      return { txCount: parsed.transactions.length, draftCount: parsed.drafts.length };
    });
    assert.equal(f178PostRetryStats.txCount, f178PreCount + 1, 'Retry after interrupted submit and post-commit cleanup fail must create exactly one transaction');
    assert.equal(f178PostRetryStats.draftCount, f178PreStats.draftCount - 1, 'Retry after post-commit failure must delete resumed draft');
    const f178OrigModalText = await f178OrigReceipt.innerText();
    const f178OrigRef = (f178OrigModalText.match(/SOHO-\d{4}-[A-Z0-9]+/) || [])[0];
    const f178OrigChallan = (f178OrigModalText.match(/NBR-CHL-\d+-[A-Z0-9-]+/) || [])[0];
    assert.ok(f178OrigRef && f178OrigChallan, 'F-178-T03 original payment ref and challan must be issued');
    await page.keyboard.press('Escape');
    await f178OrigReceipt.waitFor({ state: 'hidden', timeout: 3000 });
    // Pay Again from original payment on /history -> edit ONLY new copy -> verify original stays immutable
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    const f178OrigRow = page.locator('tbody tr').filter({ hasText: f178OrigRef });
    assert.equal(await f178OrigRow.count(), 1, 'F-178-T03 original transaction must appear once in History');
    await f178OrigRow.first().getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    await receiptDialog.getByTestId('receipt-pay-again-btn').click();
    await page.waitForURL('**/all-taxes');
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-parent-remarks-input').inputValue(), f178EditedRemarks);
    await page.getByTestId('alltax-parent-remarks-input').fill(f178CopyOnlyRemarks);
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-preview-remarks').textContent(), f178CopyOnlyRemarks);
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /Nagad/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByTestId('confirm-channel-payment-btn').click();
    const f178CopyReceipt = page.locator('#receipt-modal');
    await f178CopyReceipt.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    assert.equal(await f178CopyReceipt.getByTestId('receipt-payment-remarks').textContent(), f178CopyOnlyRemarks);
    const f178CopyRef = ((await f178CopyReceipt.innerText()).match(/SOHO-\d{4}-[A-Z0-9]+/) || [])[0];
    assert.ok(f178CopyRef && f178CopyRef !== f178OrigRef, 'Pay Again must issue a new distinct transactionRef');
    await page.keyboard.press('Escape');
    await f178CopyReceipt.waitFor({ state: 'hidden', timeout: 3000 });
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    const f178OrigReopenedRow = page.locator('tbody tr').filter({ hasText: f178OrigRef });
    await f178OrigReopenedRow.first().getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    assert.equal(await receiptDialog.getByTestId('receipt-payment-remarks').textContent(), f178EditedRemarks);
    assert.match(await receiptDialog.innerText(), new RegExp(f178OrigChallan));
    assert.match(await receiptDialog.innerText(), /5,432/);
    await page.keyboard.press('Escape');
    await receiptDialog.waitFor({ state: 'detached', timeout: 3000 });
    consumerProofs['F-178-T03'] = {
      status: 'PASS',
      scenarioId: 'B06-history-receipts',
      verifiedClauses: [
        'back_edit_review',
        'save_draft_resume',
        'pre_write_interrupt_retry_no_duplicate',
        'post_write_cleanup_recovery_no_duplicate',
        'pay_again_copy_only_original_immutable',
      ],
      detail: `Verified Back/Edit/Review remarks (${f178OrigRef}), Save Draft & owner-scoped Resume exact recovery, pre-write & post-write cleanup retry (0 duplicates), and Pay Again copy-only remarks (${f178CopyRef}) leaving original paid challan (${f178OrigChallan}) immutable`,
    };

    // F-031-T03 Part 2 (on THAT SAME saved guest Tax with Return transaction): after verified sign-in, claim THAT SAME transaction, confirm unchanged identity/allocation/amount/challan, reload /history, and confirm exactly 1 row (assigned ONCE ONLY)
    assert.ok(guestClaimRefMatch && guestClaimChallan, 'F-031-T03 requires saved guest Tax with Return transaction from B04-all-tax-walkin');
    const sameGuestRef = guestClaimRefMatch[0];
    await page.getByTestId('eligible-guest-claims-banner').waitFor({ state: 'visible' });
    const claimSameGuestBtn = page.getByTestId(`claim-guest-tx-${sameGuestRef}`);
    await claimSameGuestBtn.waitFor({ state: 'visible' });
    await claimSameGuestBtn.click();
    await page.getByText(new RegExp(`Claimed ${sameGuestRef} into your account`)).waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId(`eligible-guest-tx-${sameGuestRef}`).count(), 0);
    await page.getByTestId('history-tab-mine').click();
    const claimedSameRows = page.locator('tbody tr').filter({ hasText: sameGuestRef });
    await claimedSameRows.first().waitFor({ state: 'visible' });
    assert.equal(await claimedSameRows.count(), 1, 'F-031-T03: claimed guest Tax with Return must appear exactly once');
    assert.match(await claimedSameRows.first().innerText(), /Tax with return/i);
    assert.match(await claimedSameRows.first().innerText(), /5,000/);
    await claimedSameRows.first().getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    await receiptDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    await receiptDialog.getByRole('button', { name: /^Print( certificate)?$/i }).waitFor({ state: 'visible' });
    await receiptDialog.getByRole('button', { name: /^Download( PDF)?$/i }).waitFor({ state: 'visible' });
    const claimedCertText = await receiptDialog.innerText();
    assert.match(claimedCertText, new RegExp(sameGuestRef));
    assert.match(claimedCertText, new RegExp(guestClaimChallan));
    assert.match(claimedCertText, /Md\. Rafiqul Islam/);
    assert.match(claimedCertText, /Tax with return/i);
    assert.match(claimedCertText, /2026-2027/);
    assert.match(claimedCertText, /5,000/);
    await page.keyboard.press('Escape');
    await receiptDialog.waitFor({ state: 'detached', timeout: 3000 });
    await page.reload({ waitUntil: 'networkidle' });
    const claimedRowsAfterReload = page.locator('tbody tr').filter({ hasText: sameGuestRef });
    await claimedRowsAfterReload.first().waitFor({ state: 'visible' });
    assert.equal(await claimedRowsAfterReload.count(), 1, 'F-031-T03: claimed guest Tax with Return must remain exactly 1 row after reload');
    assert.match(await claimedRowsAfterReload.first().innerText(), /5,000/);
    consumerProofs['US-001-T01'] = {
      status: 'PASS',
      scenarioId: 'B06-history-receipts',
      verifiedClauses: [
        'public_home_to_guest_return_confirmation',
        'original_certificate_verified_on_confirmation',
        'verified_matching_account_login_and_same_history_record',
        'verified_account_opens_exact_original_certificate',
      ],
      detail: `Verified end-to-end mounted journey from public home (/) -> guest Tax with Return confirmation (${sameGuestRef} / ${guestClaimChallan}, 5,000, AY 2026-2027) -> original Combined Payment Certificate -> verified matching User1 (882349102384) login -> same transaction in /history reopening exact original Combined Payment Certificate with Print & Download PDF`,
    };
    consumerProofs['F-031-T03'] = {
      status: 'PASS',
      scenarioId: 'B06-history-receipts',
      verifiedClauses: [
        'post_confirmation_reload_no_duplicate',
        'wrong_mobile_rejected_fail_closed',
        'reopened_by_saved_reference_and_verified_mobile',
        'verified_signin_claim_single_immutable_history_row',
      ],
      detail: `Verified single saved guest Tax with Return (${sameGuestRef} / ${guestClaimChallan}, 5,000, AY 2026-2027, Md. Rafiqul Islam): guest confirmation -> reload interrupt (0 duplicates) -> reopen by saved reference + verified mobile (wrong mobile rejected) -> verified sign-in claim -> unchanged identity/challan/allocation/amount -> exact 1 row after reload`,
    };
    return {
      detail: 'Verified User1 History table, filters, date bounds, Receipt actions, Save Payee, F-178-T03 cleanup recovery, and end-to-end US-001-T01 / F-031-T03 guest Return claim continuity',
      observedAssertions: ['history_filters_and_date_bounds', 'pay_again_copy_and_original_immutability', 'f178_t03_draft_resume_pre_and_post_write_recovery', 'f031_t03_guest_return_claim_continuity'],
    };
    }, { requires: ['B04-all-tax-walkin', 'B05-auth-otp-notices'] });

    await runScenario('B07-beneficiaries-drafts-corrections', async () => {
    // 8. Signed-in Beneficiaries (F-055-F-063, F-134, F-067-F-070), List CRUD, Reload Persistence, Corrections, & Drafts Resume
    await page.goto(`${baseUrl}/beneficiaries`, { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('table').waitFor({ state: 'visible' });
    assert.equal(await page.locator('tbody tr').count(), 4);
    assert.match(await page.locator('tbody').innerText(), /Tax Advisor/);
    assert.match(await page.locator('tbody tr').first().innerText(), /GreenCorp Ltd\./);
    assert.doesNotMatch(await page.locator('tbody').innerText(), /TIN:/);

    // Individual batch allocation vs whole-batch context + timeline filters/reset + nested receipt retains filters
    await page.locator('tbody tr').filter({ hasText: 'Tax Advisor' }).locator('[data-testid^="beneficiary-profile-link-"]').click();
    const advisorProfile = page.getByTestId('beneficiary-profile-summary');
    await advisorProfile.waitFor({ state: 'visible' });
    assert.match(await advisorProfile.innerText(), /Tax Advisor/);
    assert.match(await advisorProfile.innerText(), /4,000/);
    const advisorDialog = page.getByRole('dialog', { name: /556677889900/i });
    await advisorDialog.getByRole('button', { name: /^Table$/i }).click();
    assert.match(await advisorDialog.locator('tbody').innerText(), /4,000/);
    assert.match(await advisorDialog.locator('tbody').innerText(), /Batch:\s*৳\s*10,000/);
    await advisorDialog.getByLabel(/Assessment Year/i).click();
    await page.getByRole('option', { name: '2026-2027' }).click();
    await advisorDialog.getByTestId('beneficiary-timeline-reset-filters').waitFor({ state: 'visible' });
    await advisorDialog.locator('tbody tr').first().getByRole('button', { name: /^Details$/i }).click();
    await page.getByTestId('receipt-beneficiary-allocation-banner').waitFor({ state: 'visible' });
    await page.locator('#receipt-modal').getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('receipt-beneficiary-allocation-banner').innerText(), /4,000/);
    assert.match(await page.getByTestId('receipt-beneficiary-allocation-banner').innerText(), /10,000/);
    await page.keyboard.press('Escape');
    await page.getByTestId('receipt-beneficiary-allocation-banner').waitFor({ state: 'hidden', timeout: 3000 });
    await advisorDialog.getByTestId('beneficiary-timeline-reset-filters').click();
    await advisorDialog.getByRole('button', { name: /Close dialog/i }).click();
    await advisorProfile.waitFor({ state: 'hidden', timeout: 3000 });

    await page.locator('tbody tr').filter({ hasText: 'Mrs. Fatema Begum' }).locator('[data-testid^="beneficiary-profile-link-"]').click();
    await page.getByTestId('beneficiary-profile-summary').waitFor({ state: 'visible' });
    await page.getByTestId('beneficiary-timeline-filters').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('beneficiary-profile-summary').innerText(), /Mrs\. Fatema Begum · Mother/);
    assert.match(await page.getByTestId('beneficiary-profile-summary').innerText(), /12,500/);
    const timelineDialog = page.getByRole('dialog', { name: /Mrs\. Fatema Begum/i });
    await timelineDialog.getByRole('button', { name: /^Table$/i }).click();
    await timelineDialog.locator('tbody tr').first().getByRole('button', { name: /^Details$/i }).click();
    await page.getByTestId('receipt-beneficiary-allocation-banner').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#receipt-modal').getByTestId('payment-certificate-paper').count(), 0);
    await page.keyboard.press('Escape');
    await page.getByTestId('receipt-beneficiary-allocation-banner').waitFor({ state: 'hidden', timeout: 3000 });
    await timelineDialog.getByRole('button', { name: /Close dialog/i }).click();
    await page.getByTestId('beneficiary-profile-summary').waitFor({ state: 'hidden', timeout: 3000 });

    // List CRUD + 5-list cap check + cancel stale input clear check
    await page.getByTestId('beneficiary-filter-trigger').click();
    const listDialog = page.locator('#choose-beneficiary-list-dialog');
    await listDialog.waitFor({ state: 'visible' });
    assert.match(await listDialog.innerText(), /Lists used: 5 \/ 5/);
    assert.equal(await listDialog.getByRole('button', { name: /Create List/i }).isDisabled(), true);
    await listDialog.getByRole('combobox').click();
    await page.getByRole('option', { name: /Other Contacts/i }).click();
    await listDialog.getByRole('button', { name: /Delete List/i }).click();
    await listDialog.getByRole('button', { name: /^Delete$/i }).click();
    await listDialog.getByRole('button', { name: /Create List/i }).click();
    await listDialog.getByLabel(/List Label/i).fill('Stale Cancel Draft');
    await listDialog.getByRole('button', { name: /Cancel/i }).click();
    await listDialog.getByRole('button', { name: /Create List/i }).click();
    assert.equal(await listDialog.getByLabel(/List Label/i).inputValue(), '');
    await listDialog.getByLabel(/List Label/i).fill('Audit List');
    await listDialog.getByRole('button', { name: /^Save$/i }).click();
    await listDialog.getByRole('button', { name: /Edit List/i }).click();
    await listDialog.getByLabel(/List Label/i).fill('Tax Clients');
    await listDialog.getByRole('button', { name: /^Save$/i }).click();
    await listDialog.getByRole('button', { name: /Delete List/i }).click();
    await listDialog.getByRole('button', { name: /^Delete$/i }).click();
    await listDialog.getByRole('button', { name: /Create List/i }).click();
    await listDialog.getByLabel(/List Label/i).fill('Other Contacts');
    await listDialog.getByRole('button', { name: /^Save$/i }).click();
    await listDialog.getByRole('combobox').click();
    await page.getByRole('option', { name: /All Lists/i }).click();
    await listDialog.getByRole('button', { name: /Done/i }).click();
    await listDialog.waitFor({ state: 'hidden', timeout: 3000 });

    // Dark mode check & responsive overflow check on Beneficiaries
    await setThemeMode(page, 'dark');
    await page.locator('table').waitFor({ state: 'visible' });
    await assertMobileNavbar(page, 'beneficiaries-dark');
    await setThemeMode(page, 'light');
    await page.locator('table').waitFor({ state: 'visible' });

    await page.locator('thead th', { hasText: /Beneficiary/i }).locator('[role="button"]').click();
    assert.match(await page.locator('tbody tr').first().innerText(), /Tax Advisor/);

    const benSearch = page.getByLabel(/Search Beneficiaries/i);
    await benSearch.fill('Fatema');
    assert.equal(await page.locator('tbody tr').count(), 1);
    assert.match(await page.locator('tbody tr').first().innerText(), /Mrs\. Fatema Begum/);
    await page.getByRole('button', { name: /Clear search/i }).click();
    assert.equal(await page.locator('tbody tr').count(), 4);

    // US-125 & US-053: Relation/Tag filter in unified toolbar + Delete inside Edit dialog
    await page.getByTestId('beneficiary-tag-filter').click();
    await page.getByRole('option', { name: /^Mother$/i }).click();
    assert.equal(await page.locator('tbody tr').count(), 1);
    assert.match(await page.locator('tbody tr').first().innerText(), /Mrs\. Fatema Begum/);
    await page.getByTestId('beneficiaries-reset-filters-btn').click();
    assert.equal(await page.locator('tbody tr').count(), 4);

    await page.getByRole('button', { name: 'Edit Mrs. Fatema Begum' }).click();
    const editBenDialog = page.locator('#add-beneficiary-dialog');
    await editBenDialog.waitFor({ state: 'visible' });
    await editBenDialog.getByTestId('edit-beneficiary-delete-btn').waitFor({ state: 'visible' });
    await editBenDialog.getByRole('button', { name: /Cancel/i }).click();
    await editBenDialog.waitFor({ state: 'detached', timeout: 3000 });

    const addBenBtn = page.getByRole('button', { name: /Add (New )?Beneficiary/i });
    await addBenBtn.click();
    const benDialog = page.locator('#add-beneficiary-dialog');
    await benDialog.waitFor({ state: 'visible' });
    const benFieldStyle = await benDialog.getByLabel(/12-Digit TIN/i).evaluate((el) => {
      const root = el.closest('.MuiOutlinedInput-root') || el;
      const cs = window.getComputedStyle(root);
      return { height: Math.round(root.getBoundingClientRect().height), borderRadius: cs.borderRadius };
    });
    assert.equal(benFieldStyle.height, 56, 'IF01/IF13: Standard citizen input must be 56px tall');
    assert.equal(benFieldStyle.borderRadius, '8px', 'IF01/IF03: Standard citizen input must use 8px border radius');
    // F-055/F-056: relationship starts unselected (empty), no default 'Father'; validation requires explicit selection & rejects 81 chars without truncation
    await benDialog.getByLabel(/12-Digit TIN/i).fill('554433221100');
    await benDialog.getByRole('button', { name: /^(Save|Add beneficiary)$/i }).click();
    await benDialog.getByText(/Relationship selection is required/i).waitFor({ state: 'visible' });
    await benDialog.getByRole('combobox', { name: /Relationship/i }).click();
    await page.getByRole('option', { name: /^Others$/i }).click();
    await benDialog.getByLabel(/Custom Relationship/i).fill('x'.repeat(81));
    await benDialog.getByRole('button', { name: /^(Save|Add beneficiary)$/i }).click();
    await benDialog.getByText(/1 and 80 characters/i).waitFor({ state: 'visible' });
    await benDialog.getByRole('combobox', { name: /Relationship/i }).click();
    await page.getByRole('option', { name: /^Siblings$/i }).click();
    await benDialog.getByRole('combobox', { name: /Relationship/i }).click();
    await page.getByRole('option', { name: /^Others$/i }).click();
    assert.equal(await benDialog.getByLabel(/Custom Relationship/i).inputValue(), '');

    await benDialog.getByLabel(/Name/i).fill('Unsaved Person');
    await page.keyboard.press('Escape');
    await page.getByTestId('modal-dirty-guard').waitFor({ state: 'visible' });
    await page.getByTestId('dirty-guard-cancel').click();
    assert.equal(await benDialog.isVisible(), true);
    await benDialog.getByRole('button', { name: /Close dialog/i }).click();
    await page.getByTestId('modal-dirty-guard').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Discard/i }).click();
    await benDialog.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, addBenBtn, 'Add New Beneficiary');

    const editTanvirBtn = page.getByRole('button', { name: 'Edit Tanvir Islam' });
    await editTanvirBtn.click();
    await page.locator('#add-beneficiary-dialog').waitFor({ state: 'visible' });
    await page.locator('#add-beneficiary-dialog').getByTestId('edit-beneficiary-delete-btn').click();
    const confirmDialog = page.getByRole('dialog', { name: /Delete Beneficiary\?/i });
    await confirmDialog.waitFor({ state: 'visible' });
    assert.match(await confirmDialog.innerText(), /Delete Beneficiary\?/);
    await page.keyboard.press('Escape');
    await confirmDialog.waitFor({ state: 'detached', timeout: 3000 });
    assert.equal(await page.locator('tbody tr').count(), 4);
    await editTanvirBtn.click();
    await page.locator('#add-beneficiary-dialog').waitFor({ state: 'visible' });
    await page.locator('#add-beneficiary-dialog').getByTestId('edit-beneficiary-delete-btn').click();
    await confirmDialog.waitFor({ state: 'visible' });
    await confirmDialog.getByRole('button', { name: /^Delete$/i }).click();
    await confirmDialog.waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(await page.locator('tbody tr').count(), 3);
    await page.getByText('Beneficiary removed').waitFor({ state: 'visible' });

    // US-013 & Filtered Select All: Check AllTax list filter + filtered Select All + Reset Filters without clobbering unfiltered beneficiaries
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('alltax-start-new-btn').click();
    await page.getByTestId('alltax-beneficiary-list-filter').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-beneficiary-checkbox-112938475601').and(page.getByRole('checkbox')).click();
    await page.getByTestId('alltax-beneficiary-list-filter').getByRole('combobox').click();
    await page.getByRole('option', { name: /Parents & Siblings/i }).click();
    assert.equal(await page.getByTestId('alltax-beneficiary-checkbox-992384102938').count(), 1);
    assert.equal(await page.getByTestId('alltax-beneficiary-checkbox-112938475601').count(), 0);
    await page.getByTestId('facilitation-select-all-beneficiaries').and(page.getByRole('checkbox')).click();
    await page.getByTestId('alltax-beneficiary-reset-filters').click();
    assert.equal(await page.getByTestId('alltax-beneficiary-checkbox-112938475601').and(page.getByRole('checkbox')).isChecked(), true);
    assert.equal(await page.getByTestId('alltax-beneficiary-checkbox-992384102938').and(page.getByRole('checkbox')).isChecked(), true);
    await page.getByTestId('alltax-beneficiary-list-filter').getByRole('combobox').click();
    await page.getByRole('option', { name: /Parents & Siblings/i }).click();
    await page.getByTestId('facilitation-select-all-beneficiaries').and(page.getByRole('checkbox')).click();
    assert.equal(await page.getByTestId('alltax-beneficiary-checkbox-992384102938').and(page.getByRole('checkbox')).isChecked(), false);
    await page.getByTestId('alltax-beneficiary-reset-filters').click();
    assert.equal(await page.getByTestId('alltax-beneficiary-checkbox-112938475601').and(page.getByRole('checkbox')).isChecked(), true);

    // US-181 + F-079/F-080: Save All-Tax draft with multiline EN/BN remarks -> verify Drafts detail modal -> resume -> trigger & resolve revision conflict -> submit payment & confirm consumed draft is deleted
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('tax-group-toggle-advance_tax').click();
    await page.getByTestId('head-checkbox-121').click();
    await page.getByTestId('head-amount-input-121').fill('4200');
    const us181Multiline = 'US-181 Batch Note Line 1\nদ্বিতীয় লাইন বাংলা মন্তব্য';
    await page.getByTestId('alltax-parent-remarks-input').fill(us181Multiline);
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await page.waitForURL('**/drafts');

    const savedBatchDraftRow = page.locator('tbody tr').filter({ hasText: /advance tax - AY 2026-2027/i }).first();
    await savedBatchDraftRow.waitFor({ state: 'visible' });
    const draftIdForTest = await page.evaluate(() => {
      const raw = window.localStorage.getItem('sohojkor_domain_acct_882349102384');
      const parsed = raw ? JSON.parse(raw) : { drafts: [] };
      const match = (parsed.drafts || []).find((d) => String(d.remarks || '').includes('US-181 Batch Note Line 1'));
      return match?.id || '';
    });
    assert.ok(draftIdForTest, 'Saved All-Tax draft ID must exist with multiline remarks');
    await page.goto(`${baseUrl}/drafts?draftId=${encodeURIComponent(draftIdForTest)}`, { waitUntil: 'networkidle' });
    assert.equal(await page.getByTestId('draft-detail-remarks').textContent(), us181Multiline);
    await page.locator('#draft-detail-dialog').getByRole('button', { name: /Resume|Continue/i }).click();
    await page.waitForURL('**/all-taxes');
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-parent-remarks-input').inputValue(), us181Multiline);

    // Simulate concurrent draft edit in storage -> Save Draft triggers DraftConflictBanner -> explicit overwrite succeeds
    await page.evaluate((did) => {
      const raw = window.localStorage.getItem('sohojkor_domain_acct_882349102384');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      parsed.drafts = (parsed.drafts || []).map((d) =>
        d.id === did ? { ...d, revision: (d.revision ?? 1) + 1, title: `${d.title} (Remote Tab)` } : d
      );
      window.localStorage.setItem('sohojkor_domain_acct_882349102384', JSON.stringify(parsed));
    }, draftIdForTest);
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await page.getByTestId('draft-conflict-banner').waitFor({ state: 'visible' });
    await page.getByTestId('draft-conflict-overwrite-btn').click();
    await page.waitForURL('**/drafts');
    await page.goto(`${baseUrl}/drafts?draftId=${encodeURIComponent(draftIdForTest)}`, { waitUntil: 'networkidle' });
    await page.locator('#draft-detail-dialog').getByRole('button', { name: /Resume|Continue/i }).click();
    await page.waitForURL('**/all-taxes');
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('alltax-preview-remarks').textContent(), us181Multiline);
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /bKash/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByRole('button', { name: /Confirm & Pay/i }).click();
    await page.locator('#receipt-modal').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.locator('#receipt-modal').waitFor({ state: 'hidden', timeout: 3000 });

    await page.goto(`${baseUrl}/drafts?draftId=${encodeURIComponent(draftIdForTest)}`, { waitUntil: 'networkidle' });
    await page.getByTestId('drafts-ref-inaccessible').waitFor({ state: 'visible' });
    await page.getByTestId('drafts-ref-inaccessible').getByRole('button', { name: /Dismiss/i }).click();

    await page.goto(`${baseUrl}/corrections`, { waitUntil: 'networkidle' });
    await page.locator('table').waitFor({ state: 'visible' });
    assert.ok((await page.locator('tbody tr').count()) >= 1);
    await page.getByRole('button', { name: /Apply for Correction/i }).click();
    const corrDialog = page.locator('#correction-request-modal');
    await corrDialog.waitFor({ state: 'visible' });
    const challanSelect = corrDialog.getByRole('combobox', { name: /Payment \/ Challan Reference/i });
    await challanSelect.waitFor({ state: 'visible' });
    await challanSelect.click();
    await page.getByRole('option', { name: /SOHO-2026-\d+ · ৳ 10,000/i }).click();
    const allocSelect = corrDialog.getByRole('combobox', { name: /Combined Payment Allocation/i });
    await allocSelect.waitFor({ state: 'visible' });
    await allocSelect.click();
    await page.getByRole('option', { name: /#1:/i }).click();
    await corrDialog.getByLabel(/Reason for Correction/i).fill('Need assessment circle update');
    await corrDialog.getByRole('button', { name: /Close dialog/i }).click();
    await page.getByTestId('modal-dirty-guard').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Discard/i }).click();
    await corrDialog.waitFor({ state: 'hidden', timeout: 3000 });

    // Rev25 Package 3 (US-008-T01): Capture FULL original payment record + ReceiptModal BEFORE correction, submit with validation error + retry + evidence ref, verify linked CorrectionDetailDialog, verify 100% unchanged original record + ReceiptModal AFTER reload, and verify ticket-specific notification card status transition on /notifications
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    const beforeTargetRow = page.locator('tbody tr').filter({ hasText: /10,000/ }).first();
    await beforeTargetRow.waitFor({ state: 'visible' });
    const beforeRowText = (await beforeTargetRow.innerText()).replace(/\s+/g, ' ').trim();
    const beforeTxRefMatch = beforeRowText.match(/SOHO-2026-\d+/);
    assert.ok(beforeTxRefMatch, `US-008-T01: Expected original SOHO-2026-* ref in /history row, got: ${beforeRowText}`);
    const targetOriginalTxRef = beforeTxRefMatch[0];
    await beforeTargetRow.getByRole('button').first().click();
    const immReceiptDialog = page.locator('#receipt-modal');
    await immReceiptDialog.waitFor({ state: 'visible' });
    const beforeReceiptText = (await immReceiptDialog.getByTestId('payment-certificate-paper').innerText()).replace(/\s+/g, ' ').trim();
    assert.match(beforeReceiptText, new RegExp(targetOriginalTxRef));
    assert.match(beforeReceiptText, /10,000/);
    await page.keyboard.press('Escape');
    await immReceiptDialog.waitFor({ state: 'detached', timeout: 3000 });

    await page.goto(`${baseUrl}/corrections`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Apply for Correction/i }).click();
    await corrDialog.waitFor({ state: 'visible' });
    const challanSelectSubmit = corrDialog.getByRole('combobox', { name: /Payment \/ Challan Reference/i });
    await challanSelectSubmit.click();
    await page.getByRole('option', { name: new RegExp(`${targetOriginalTxRef}.*10,000`, 'i') }).click();
    const allocSelectSubmit = corrDialog.getByRole('combobox', { name: /Combined Payment Allocation/i });
    await allocSelectSubmit.click();
    await page.getByRole('option', { name: /#1:/i }).click();
    // Step 1: Trigger validation error (no change + short reason) -> canonical AppAlert error renders
    await corrDialog.getByLabel(/Reason for Correction/i).fill('Too short');
    await corrDialog.getByRole('button', { name: /^Submit$/i }).click();
    await corrDialog.getByTestId('correction-form-error').waitFor({ state: 'visible' });
    // Step 2: Provide valid proposed circle + evidence-backed reason -> Submit succeeds
    await corrDialog.getByLabel(/Proposed Tax Circle/i).fill('Circle-118 (Dhaka)');
    await corrDialog.getByLabel(/Reason for Correction/i).fill('Evidence ref BANK-SLIP-2026-88: tax circle was recorded under prior zone and requires update to Circle-118 (Dhaka).');
    await corrDialog.getByRole('button', { name: /^Submit$/i }).click();
    await corrDialog.getByTestId('correction-confirmation').waitFor({ state: 'visible' });
    const submittedCorrTicket = (await corrDialog.getByTestId('correction-ticket-number').innerText()).trim();
    assert.match(submittedCorrTicket, /^CORR-/, `US-008-T01: Expected correction ticket number, got ${submittedCorrTicket}`);
    await corrDialog.getByRole('button', { name: /View Correction Requests/i }).click();
    await page.waitForURL(/\/corrections\?ticketId=/);
    const corrDetailDialog = page.locator('#correction-detail-dialog');
    await corrDetailDialog.waitFor({ state: 'visible' });
    const corrDetailText = await corrDetailDialog.getByTestId('correction-detail-body').innerText();
    assert.match(corrDetailText, new RegExp(submittedCorrTicket));
    assert.match(corrDetailText, /Circle-118 \(Dhaka\)/);
    assert.match(corrDetailText, /Submitted/);
    assert.match(corrDetailText, /BANK-SLIP-2026-88/);
    await page.keyboard.press('Escape');
    await corrDetailDialog.waitFor({ state: 'hidden', timeout: 3000 });
    await page.reload({ waitUntil: 'networkidle' });
    assert.match(await page.locator('tbody').innerText(), new RegExp(submittedCorrTicket));

    // Verify original payment in /history AND reopened ReceiptModal remain 100% immutable (exact before/after match)
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    const afterTargetRow = page.locator('tbody tr').filter({ hasText: targetOriginalTxRef }).first();
    await afterTargetRow.waitFor({ state: 'visible' });
    const afterRowText = (await afterTargetRow.innerText()).replace(/\s+/g, ' ').trim();
    assert.match(afterRowText, /Correction: Submitted/, 'US-008-T01: /history row must display linked Correction: Submitted badge');
    assert.equal(
      afterRowText.replace(/\s*Correction: Submitted\b/, ''),
      beforeRowText,
      'US-008-T01: All original /history payment fields (ref, challan, channel, payer, allocations, AY, tax head, amount, timestamp, Completed status) must remain 100% identical after correction submission'
    );
    assert.doesNotMatch(afterRowText, /Circle-118 \(Dhaka\)/, 'US-008-T01: Original /history row must not contain proposed circle');
    await afterTargetRow.getByRole('button').first().click();
    await immReceiptDialog.waitFor({ state: 'visible' });
    const afterReceiptText = (await immReceiptDialog.getByTestId('payment-certificate-paper').innerText()).replace(/\s+/g, ' ').trim();
    assert.equal(afterReceiptText, beforeReceiptText, 'US-008-T01: Reopened original payment certificate must remain 100% identical (ref, challan, date, tax head/allocation, amount, status) after correction submission');
    const afterFullModalText = (await immReceiptDialog.innerText()).replace(/\s+/g, ' ').trim();
    assert.match(afterFullModalText, new RegExp(`Status timeline.*${submittedCorrTicket}`));
    assert.doesNotMatch(afterFullModalText, /Circle-118 \(Dhaka\)/, 'US-008-T01: Original ReceiptModal must remain immutable');
    await page.keyboard.press('Escape');
    await immReceiptDialog.waitFor({ state: 'detached', timeout: 3000 });

    // Verify ticket-specific linked notification card on /notifications starts as Submitted and updates to Under Review for THIS exact ticket
    await page.goto(`${baseUrl}/notifications`, { waitUntil: 'networkidle' });
    const ticketNotifBefore = page.locator('[data-testid^="notification-card-"]').filter({ hasText: submittedCorrTicket }).first();
    await ticketNotifBefore.waitFor({ state: 'visible' });
    const ticketNotifBeforeText = await ticketNotifBefore.innerText();
    assert.match(ticketNotifBeforeText, new RegExp(submittedCorrTicket));
    assert.match(ticketNotifBeforeText, /Submitted/);
    await page.evaluate((ticket) => {
      const key = 'sohojkor_domain_acct_882349102384';
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      parsed.corrections = (parsed.corrections || []).map((c) =>
        c.ticketNumber === ticket ? { ...c, status: 'Under Review' } : c
      );
      window.localStorage.setItem(key, JSON.stringify(parsed));
    }, submittedCorrTicket);
    await page.reload({ waitUntil: 'networkidle' });
    const ticketNotifAfter = page.locator('[data-testid^="notification-card-"]').filter({ hasText: submittedCorrTicket }).first();
    await ticketNotifAfter.waitFor({ state: 'visible' });
    const ticketNotifAfterText = await ticketNotifAfter.innerText();
    assert.match(ticketNotifAfterText, new RegExp(submittedCorrTicket));
    assert.match(ticketNotifAfterText, /Under Review/, `US-008-T01: Ticket-specific notification card for ${submittedCorrTicket} must reflect Under Review, got: ${ticketNotifAfterText}`);
    await page.goto(`${baseUrl}/corrections`, { waitUntil: 'networkidle' });
    const updatedCorrRow = page.locator('tbody tr').filter({ hasText: submittedCorrTicket }).first();
    await updatedCorrRow.waitFor({ state: 'visible' });
    assert.match(await updatedCorrRow.innerText(), /Under Review/);
    consumerProofs['US-008-T01'] = {
      status: 'PASS',
      scenarioId: 'B07-beneficiaries-drafts-corrections',
      verifiedClauses: [
        'correction_validation_error_and_evidence_backed_submit',
        'linked_correction_detail_dialog_and_reload_persistence',
        'original_history_row_and_receipt_modal_exact_immutable',
        'ticket_notification_status_transition_submitted_to_under_review',
      ],
      detail: `Verified before/after full immutability of ${targetOriginalTxRef} (/history row + reopened ReceiptModal exact match), mounted Correction submission (${submittedCorrTicket}) with validation error retry & evidence ref BANK-SLIP-2026-88, CorrectionDetailDialog, and ticket-specific notification card status transition (Submitted -> Under Review) on /notifications`,
    };

    // Rev23 Package A (Draft isolation): Save 2 distinct drafts (tax_with_return + advance_tax) -> Delete Draft A -> verify sibling Draft B survives reload & resumes with exact values
    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('alltax-start-new-btn').click();
    await page.getByTestId('alltax-own-taxpayer-checkbox').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('head-checkbox-125').click();
    await page.getByTestId('head-amount-input-125').fill('3300');
    await page.getByTestId('alltax-parent-remarks-input').fill('Rev23 Draft A To Delete');
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await page.waitForURL('**/drafts');

    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('alltax-start-new-btn').click();
    await page.getByTestId('alltax-own-taxpayer-checkbox').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('tax-group-toggle-advance_tax').click();
    await page.getByTestId('head-checkbox-121').click();
    await page.getByTestId('head-amount-input-121').fill('4400');
    await page.getByTestId('alltax-parent-remarks-input').fill('Rev23 Draft B Sibling Kept');
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await page.waitForURL('**/drafts');

    await page.locator('table').waitFor({ state: 'visible' });
    const initialDrafts = await page.locator('tbody tr').count();
    assert.ok(initialDrafts >= 2, `Expected >=2 drafts before delete isolation check, got ${initialDrafts}`);
    const draftARow = page.locator('tbody tr').filter({ hasText: /tax with return - AY 2026-2027/i }).first();
    const draftBRow = page.locator('tbody tr').filter({ hasText: /advance tax - AY 2026-2027/i }).first();
    await draftARow.waitFor({ state: 'visible' });
    await draftBRow.waitFor({ state: 'visible' });
    await draftARow.getByRole('button', { name: /Delete draft/i }).click();
    const draftConfirm = page.getByRole('dialog', { name: /Delete Draft\?/i });
    await draftConfirm.waitFor({ state: 'visible' });
    await draftConfirm.getByRole('button', { name: /Cancel/i }).click();
    await draftConfirm.waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(await page.locator('tbody tr').count(), initialDrafts);
    // Actually delete Draft A and verify sibling Draft B persists intact across reload & resumes
    await draftARow.getByRole('button', { name: /Delete draft/i }).click();
    await draftConfirm.waitFor({ state: 'visible' });
    await draftConfirm.getByRole('button', { name: /^Delete$/i }).click();
    await draftConfirm.waitFor({ state: 'hidden', timeout: 3000 });
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('tbody tr').count(), initialDrafts - 1, 'Deleting Draft A must reduce count by exactly 1');
    assert.equal(await page.locator('tbody tr').filter({ hasText: /tax with return - AY 2026-2027/i }).count(), 0, 'Deleted Draft A must not reappear after reload');
    await page.locator('tbody tr').filter({ hasText: /advance tax - AY 2026-2027/i }).first().getByRole('button', { name: /Resume|Continue/i }).click();
    await page.waitForURL('**/all-taxes');
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('head-amount-input-121').inputValue(), '4400', 'Sibling Draft B must resume with exact amount 4400');
    assert.equal(await page.getByTestId('alltax-parent-remarks-input').inputValue(), 'Rev23 Draft B Sibling Kept', 'Sibling Draft B must resume with exact remarks');
    assert.match(await page.getByTestId('alltax-stage2-grouped-summary').innerText(), /Advance Tax/i);
    consumerProofs['Rev23-draft-isolation'] = {
      status: 'PASS',
      scenarioId: 'B07-beneficiaries-drafts-corrections',
      verifiedClauses: [
        'save_two_distinct_drafts_and_cancel_delete_preserves_count',
        'delete_draft_a_persists_across_reload_and_sibling_draft_b_resumes_4400',
      ],
      detail: 'Verified Save Draft -> Delete Draft A (tax with return) -> sibling Draft B (advance tax) survives reload & resumes with exact amount (4400) and remarks',
    };

    // Rev33 Step 1 Browser Proof: Draft A post-commit cleanup_pending never marks Draft B paid or deletes Draft B on /all-taxes?draftId=draftB, and recovering Draft A deletes ONLY Draft A
    const rev33Seed = await page.evaluate(() => {
      const scope = 'acct_882349102384';
      const domainKey = `sohojkor_domain_${scope}`;
      const raw = window.localStorage.getItem(domainKey);
      const parsed = raw ? JSON.parse(raw) : { transactions: [], drafts: [], beneficiaries: [], corrections: [], notifications: [] };
      const draftAId = 'draft-rev33-browser-a';
      const draftB = (parsed.drafts || []).find((d) => d.remarks === 'Rev23 Draft B Sibling Kept') || parsed.drafts[0];
      const draftBId = draftB.id;
      const idemKeyA = `alltax-draft:${draftAId}:rev33-browser-uuid`;
      const txRefA = 'SOHO-2026-993301';
      const draftAObj = {
        ...draftB,
        id: draftAId,
        title: 'Rev33 Browser Draft A (Cleanup Pending)',
        remarks: 'Rev33 Browser Draft A Remarks',
      };
      const committedTxA = {
        id: 'tx-rev33-browser-a',
        transactionRef: txRefA,
        challanNumber: 'NBR-CHL-2026-993301',
        bankRef: 'BK-REV33-993301',
        createdAt: '2026-12-10T08:00:00.000Z',
        taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam',
        ownerScope: scope,
        originMode: 'signed_in',
        idempotencyKey: idemKeyA,
        category: draftAObj.category || 'advance_tax',
        items: draftAObj.items,
        totalAmount: 4400,
        paymentChannelMode: 'NOW',
        paymentChannel: 'bKash',
        status: 'Completed',
        remarks: 'Rev33 Browser Draft A Remarks',
      };
      parsed.drafts = [draftAObj, ...(parsed.drafts || []).filter((d) => d.id !== draftAId)];
      parsed.transactions = [committedTxA, ...(parsed.transactions || []).filter((t) => t.transactionRef !== txRefA)];
      window.localStorage.setItem(domainKey, JSON.stringify(parsed));
      const recA = {
        idempotencyKey: idemKeyA,
        ownerScope: scope,
        activeDraftId: draftAId,
        payloadSignature: 'rev33-sig-a',
        status: 'cleanup_pending',
        txRef: txRefA,
        updatedAt: '2026-12-10T08:00:01.000Z',
      };
      window.sessionStorage.setItem(`sohojkor_alltax_submission_v1_${scope}`, JSON.stringify(recA));
      window.sessionStorage.setItem(`sohojkor_alltax_submission_v1_${scope}__draft__${draftAId}`, JSON.stringify(recA));
      return { draftAId, draftBId, txRefA, txCountBefore: parsed.transactions.length };
    });
    // Navigate explicitly to Draft B while Draft A has cleanup_pending -> Draft B must open on editable heads step and NOT be deleted
    await page.goto(`${baseUrl}/all-taxes?draftId=${encodeURIComponent(rev33Seed.draftBId)}`, { waitUntil: 'networkidle' });
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('head-amount-input-121').inputValue(), '4400', 'Rev33: Draft B must remain editable on heads step while Draft A has pending cleanup');
    assert.equal(await page.locator('#receipt-modal').count(), 0, 'Rev33: Draft B must not display Draft A receipt modal');
    const afterDraftBVisit = await page.evaluate((s) => {
      const parsed = JSON.parse(window.localStorage.getItem('sohojkor_domain_acct_882349102384') || '{}');
      return {
        draftIds: (parsed.drafts || []).map((d) => d.id),
        txCount: (parsed.transactions || []).length,
        pendingA: Boolean(window.sessionStorage.getItem(`sohojkor_alltax_submission_v1_acct_882349102384__draft__${s.draftAId}`)),
      };
    }, rev33Seed);
    assert.ok(afterDraftBVisit.draftIds.includes(rev33Seed.draftBId), 'Rev33: Visiting Draft B must NOT delete Draft B');
    assert.ok(afterDraftBVisit.draftIds.includes(rev33Seed.draftAId), 'Rev33: Visiting Draft B must leave Draft A pending its own recovery');
    assert.equal(afterDraftBVisit.pendingA, true, 'Rev33: Visiting Draft B must preserve Draft A cleanup_pending marker');
    assert.equal(afterDraftBVisit.txCount, rev33Seed.txCountBefore, 'Rev33: Visiting Draft B must create 0 duplicate transactions');

    // Now navigate to Draft A (/all-taxes?draftId=draftAId) -> Draft A reconciles its pending commit once, shows receipt SOHO-2026-993301, and deletes ONLY Draft A
    await page.goto(`${baseUrl}/all-taxes?draftId=${encodeURIComponent(rev33Seed.draftAId)}`, { waitUntil: 'networkidle' });
    await page.locator('#receipt-modal').waitFor({ state: 'visible' });
    assert.match(await page.locator('#receipt-modal').innerText(), new RegExp(rev33Seed.txRefA));
    await page.keyboard.press('Escape');
    await page.locator('#receipt-modal').waitFor({ state: 'hidden', timeout: 3000 });
    const afterDraftARecovery = await page.evaluate((s) => {
      const parsed = JSON.parse(window.localStorage.getItem('sohojkor_domain_acct_882349102384') || '{}');
      return {
        draftIds: (parsed.drafts || []).map((d) => d.id),
        txCount: (parsed.transactions || []).length,
        pendingA: Boolean(window.sessionStorage.getItem(`sohojkor_alltax_submission_v1_acct_882349102384__draft__${s.draftAId}`)),
      };
    }, rev33Seed);
    assert.equal(afterDraftARecovery.draftIds.includes(rev33Seed.draftAId), false, 'Rev33: Recovering Draft A must delete Draft A');
    assert.equal(afterDraftARecovery.draftIds.includes(rev33Seed.draftBId), true, 'Rev33: Recovering Draft A must keep Draft B intact');
    assert.equal(afterDraftARecovery.pendingA, false, 'Rev33: Recovering Draft A must clear Draft A cleanup_pending marker');
    assert.equal(afterDraftARecovery.txCount, rev33Seed.txCountBefore, 'Rev33: Recovering Draft A must create 0 duplicate transactions');
    await page.evaluate((s) => {
      const domainKey = 'sohojkor_domain_acct_882349102384';
      const parsed = JSON.parse(window.localStorage.getItem(domainKey) || '{}');
      parsed.transactions = (parsed.transactions || []).filter((t) => t.transactionRef !== s.txRefA);
      window.localStorage.setItem(domainKey, JSON.stringify(parsed));
    }, rev33Seed);
    consumerProofs['Rev33-draft-ab-recovery-safety'] = {
      status: 'PASS',
      scenarioId: 'B07-beneficiaries-drafts-corrections',
      verifiedClauses: [
        'draft_b_unmarked_and_retained_while_draft_a_cleanup_pending',
        'draft_a_recovery_reconciles_once_and_deletes_only_draft_a',
      ],
      detail: `Verified Draft A (${rev33Seed.draftAId}) post-commit cleanup_pending never marks Draft B (${rev33Seed.draftBId}) paid or deletes Draft B on /all-taxes?draftId=${rev33Seed.draftBId}, and recovering Draft A reconciles ${rev33Seed.txRefA} once and deletes ONLY Draft A`,
    };

    // Rev23 Package B (US-169-T03): Live mounted connected /history error state -> Retry fail-closed rejection of foreign user2 record -> Retry authorized user1 recovery
    await withConnectedBrowserPage(
      page,
      4176,
      async ({ page: cPage, baseUrl: cBaseUrl, connectedUrl }) => {
        let historyPhase = 'error_503';
        let payerAttempts = 0;
        const corsHeaders = {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': 'GET, POST, OPTIONS',
          'access-control-expose-headers': 'content-range',
        };
        await cPage.route(`${connectedUrl}/**`, async (route) => {
          const req = route.request();
          if (req.method() === 'OPTIONS') {
            await route.fulfill({ status: 204, headers: corsHeaders });
            return;
          }
          const url = req.url();
          if (url.includes('/auth/v1/user')) {
            await route.fulfill({
              status: 200,
              headers: { ...corsHeaders, 'content-type': 'application/json' },
              body: JSON.stringify({
                id: 'auth-uid-user1',
                app_metadata: { taxpayer_tin: '882349102384' },
                user_metadata: { taxpay_display_name: 'Md. Rafiqul Islam' },
              }),
            });
            return;
          }
          if (url.includes('/rest/v1/rpc/sim_my_taxpayer_profile')) {
            await route.fulfill({
              status: 200,
              headers: { ...corsHeaders, 'content-type': 'application/json' },
              body: JSON.stringify('user1'),
            });
            return;
          }
          if (url.includes('/rest/v1/rpc/sim_my_payment_history')) {
            const body = req.postDataJSON?.() || {};
            if (body.p_view === 'beneficiary') {
              await route.fulfill({
                status: 200,
                headers: { ...corsHeaders, 'content-type': 'application/json' },
                body: JSON.stringify([]),
              });
              return;
            }
            payerAttempts += 1;
            if (historyPhase === 'error_503') {
              await route.fulfill({
                status: 503,
                headers: { ...corsHeaders, 'content-type': 'application/json' },
                body: JSON.stringify({ message: 'Connected history service temporarily unavailable' }),
              });
              return;
            }
            const user1Row = {
              id: 'sim-u1-9001',
              transactionId: 'SIM-USER1-CONN-9001',
              payer: 'user1',
              state: 'COMPLETED',
              createdAt: '2026-10-15T09:30:00Z',
              totalMinor: 1500000,
              simulationOnly: true,
              paymentChannel: 'bKash',
              paymentChannelMode: 'NOW',
              allocations: [
                {
                  id: 'alloc-u1-1',
                  lineNo: 1,
                  beneficiary: 'user1',
                  category: 'ADVANCE_TAX',
                  assessmentYear: '2026-2027',
                  amountMinor: 1500000,
                },
              ],
            };
            const foreignUser2Row = {
              id: 'sim-u2-9999',
              transactionId: 'SIM-FOREIGN-U2-9999',
              payer: 'user2',
              state: 'COMPLETED',
              createdAt: '2026-10-16T09:30:00Z',
              totalMinor: 9999900,
              simulationOnly: true,
              paymentChannel: 'Nagad',
              paymentChannelMode: 'NOW',
              allocations: [
                {
                  id: 'alloc-u2-1',
                  lineNo: 1,
                  beneficiary: 'user2',
                  category: 'ADVANCE_TAX',
                  assessmentYear: '2026-2027',
                  amountMinor: 9999900,
                },
              ],
            };
            const payload = historyPhase === 'foreign_leak' ? [user1Row, foreignUser2Row] : [user1Row];
            await route.fulfill({
              status: 200,
              headers: { ...corsHeaders, 'content-type': 'application/json' },
              body: JSON.stringify(payload),
            });
            return;
          }
          await route.fulfill({
            status: 200,
            headers: { ...corsHeaders, 'content-type': 'application/json', 'content-range': '0-0/0' },
            body: JSON.stringify([]),
          });
        });

        await cPage.goto(`${cBaseUrl}/login?returnTo=/history`, { waitUntil: 'networkidle' });
        await selectDemoAccount(cPage, 'user1', /user1.*882349102384/i);
        await cPage.getByLabel(/^Password/i).fill('user1');
        await cPage.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
        await submitValidOtp(cPage, '123456');
        await cPage.waitForURL('**/history');
        for (let i = 0; i < 6; i += 1) {
          const dlg = cPage.locator('#first-login-notice-dialog');
          if (i === 0) await dlg.waitFor({ state: 'visible', timeout: 1200 }).catch(() => {});
          if (!(await dlg.isVisible().catch(() => false))) break;
          await dlg.getByRole('button', { name: /Acknowledge|Close notification/i }).first().click();
        }
        // Seed V1 connected access token and navigate to /history to mount ConnectedSourceStateView error state
        await cPage.evaluate(() => {
          window.localStorage.setItem('sb-connected-test-auth-token', JSON.stringify({ access_token: 'test-connected-jwt-user1' }));
        });
        await cPage.reload({ waitUntil: 'networkidle' });
        const errState = cPage.getByTestId('connected-source-state-error');
        await errState.waitFor({ state: 'visible' });
        assert.equal(await errState.getAttribute('data-resource'), 'payments');
        assert.equal(await cPage.locator('tbody tr').count(), 0, 'US-169-T03: Error state must not render fake empty or local fallback table');
        // Phase 2: Retry receives foreign user2 record mixed with user1 -> fail-closed guard must reject & render zero foreign data
        historyPhase = 'foreign_leak';
        await errState.getByRole('button', { name: /Retry/i }).click();
        await errState.waitFor({ state: 'visible' });
        await cPage.waitForFunction(() => document.body.innerText.includes('Payer history contains a different account'), { timeout: 5000 });
        assert.equal(await cPage.getByText('SIM-FOREIGN-U2-9999').count(), 0, 'US-169-T03: Foreign user2 transaction must never render');
        assert.equal(await cPage.getByText('99,999').count(), 0, 'US-169-T03: Foreign user2 amount must never render');
        // Phase 3: Retry receives clean authorized user1 record -> ConnectedSourceStateView clears and authorized document restores
        historyPhase = 'authorized';
        await errState.getByRole('button', { name: /Retry/i }).click();
        await errState.waitFor({ state: 'hidden', timeout: 5000 });
        const restoredRow = cPage.locator('tbody tr').filter({ hasText: 'SIM-USER1-CONN-9001' }).first();
        await restoredRow.waitFor({ state: 'visible' });
        assert.match(await restoredRow.innerText(), /15,000/);
        assert.equal(await cPage.getByText('SIM-FOREIGN-U2-9999').count(), 0, 'US-169-T03: Foreign user2 record must remain excluded after recovery');
        await restoredRow.getByRole('button').first().click();
        await cPage.locator('#receipt-modal').waitFor({ state: 'visible' });
        assert.match(await cPage.locator('#receipt-modal').innerText(), /SIM-USER1-CONN-9001/);
        assert.match(await cPage.locator('#receipt-modal').innerText(), /15,000/);
        assert.ok(payerAttempts >= 3, `US-169-T03: Expected >=3 connected payer RPC calls across initial + 2 retries, got ${payerAttempts}`);
      },
      { allowConsolePattern: /status of 503/i }
    );
    consumerProofs['US-169-T03'] = {
      status: 'PASS',
      scenarioId: 'B07-beneficiaries-drafts-corrections',
      verifiedClauses: [
        'connected_503_error_renders_zero_fallback_rows',
        'retry_rejects_foreign_user2_record_fail_closed',
        'retry_recovers_authorized_user1_record_and_receipt',
      ],
      detail: 'Verified live mounted ConnectedSourceStateView 503 error -> Retry fail-closed rejection of foreign user2 record -> Retry recovery of authorized user1 payment SIM-USER1-CONN-9001 (15,000)',
    };

    // 8B. Signed-in User1 Travel Tax: authenticated TIN context, Water free-text Draft Save/Resume, multi-passenger breakdown & Pay Again passport revalidation
    await page.goto(`${baseUrl}/travel-tax`, { waitUntil: 'networkidle' });
    await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('travel-taxpayer-context').innerText(), /Md\. Rafiqul Islam/);
    assert.match(await page.getByTestId('travel-taxpayer-context').innerText(), /882\*{9}/);
    assert.doesNotMatch(await page.getByTestId('travel-taxpayer-context').innerText(), /882349102384/);
    await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST123456');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
    await page.getByRole('radio', { name: /By Water/i }).click();
    await page.getByRole('textbox', { name: /Water Departure Port|Departure water port/i }).fill('Mongla River Jetty');
    await page.getByLabel(/Travel Destination/i).fill('Kolkata');
    const draftTravelDateGroup = page.locator('[data-testid="travel-stage-2"] [role="group"]').first();
    await draftTravelDateGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type(zeroDdmmyyyy);
    await page.getByRole('button', { name: /Save as Draft/i }).click();
    await page.waitForURL('**/drafts');
    await page.locator('tbody tr').filter({ hasText: /Travel Tax/i }).first().getByRole('button', { name: /Resume|Continue/i }).click();
    await page.waitForURL('**/travel-tax');
    await page.getByTestId('travel-revalidation-notice').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Edit passenger Md\. Rafiqul Islam/i }).click();
    await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST123456');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Update & Confirm Passenger/i }).click();
    await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
    assert.equal(await page.getByRole('radio', { name: /By Water/i }).isChecked(), true);
    assert.equal(await page.getByRole('textbox', { name: /Water Departure Port|Departure water port/i }).inputValue(), 'Mongla River Jetty');
    await page.getByRole('button', { name: /Proceed to Preview/i }).click();
    assert.match(await page.getByTestId('travel-stage-3').innerText(), /Mongla River Jetty/);
    const travelFac1 = page.getByTestId('signed-in-facilitator-details');
    await travelFac1.waitFor({ state: 'visible' });
    assert.match(await travelFac1.innerText(), /882\*{9}/);
    assert.match(await travelFac1.innerText(), /01712345678/);
    assert.equal(await page.getByLabel(/Receipt Mobile Number/i).count(), 0);
    await page.getByTestId('confirm-passenger-0').click();
    await page.getByRole('button', { name: /Proceed to Payment Channel/i }).click();
    // Changing method or channel mode resets explicit acknowledgement
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /bKash/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    assert.equal(await page.getByTestId('channel-acknowledgement-checkbox').isChecked(), true);
    await page.getByRole('radio', { name: /Nagad/i }).click();
    assert.equal(await page.getByTestId('channel-acknowledgement-checkbox').isChecked(), false);
    await page.getByRole('radio', { name: /Over the Counter \(OTC/i }).click();
    await page.getByRole('radio', { name: /Sonali Bank/i }).click();
    assert.equal(await page.getByTestId('channel-acknowledgement-checkbox').isChecked(), false);
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByTestId('confirm-channel-payment-btn').click();
    // OTC stays Pending (no Completed Payment Certificate, no fabricated challan, explicit deposit slip)
    await page.getByText(/OTC Deposit Pending Confirmation/i).waitFor({ state: 'visible' });
    assert.equal(await page.locator('[role="dialog"][aria-labelledby="receipt-modal-title"]').count(), 0);
    assert.equal(await page.getByRole('button', { name: /View Payment Certificate/i }).count(), 0);
    const viewOtcSlipBtn = page.getByRole('button', { name: /View OTC Deposit Slip/i });
    await viewOtcSlipBtn.click();
    const travelReceiptDialog = page.locator('[role="dialog"][aria-labelledby="receipt-modal-title"]');
    await travelReceiptDialog.getByText(/OTC Deposit Slip — Pending Confirmation/i).waitFor({ state: 'visible' });
    assert.match(await travelReceiptDialog.innerText(), /OTC · Sonali Bank/);
    assert.match(await travelReceiptDialog.innerText(), /Pending Bank Confirmation/);
    assert.match(await travelReceiptDialog.getByTestId('receipt-travel-mobile').innerText(), /01712345678/);
    assert.doesNotMatch(await travelReceiptDialog.innerText(), /NBR-CHL-/);
    await page.keyboard.press('Escape');
    await travelReceiptDialog.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, viewOtcSlipBtn, 'Travel OTC Deposit Slip');

    // Multi-passenger Completed Pay Now flow -> Receipt & Certificate list all passengers + History Pay Again reconstructs batch
    await page.goto(`${baseUrl}/travel-tax`, { waitUntil: 'networkidle' });
    await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST123456');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    await page.getByRole('button', { name: /Add Another Passenger/i }).click();
    await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST230002');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Confirm Passenger/i }).click();
    await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
    await page.getByRole('combobox', { name: /Land Port/i }).click();
    await page.getByRole('option', { name: /Benapole/i }).click();
    await page.getByLabel(/Travel Destination/i).fill('Kolkata');
    const multiTravelDateGroup = page.locator('[data-testid="travel-stage-2"] [role="group"]').first();
    await multiTravelDateGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type(zeroDdmmyyyy);
    await page.getByRole('button', { name: /Proceed to Preview/i }).click();
    const travelFac2 = page.getByTestId('signed-in-facilitator-details');
    await travelFac2.waitFor({ state: 'visible' });
    assert.match(await travelFac2.innerText(), /01712345678/);
    assert.equal(await page.getByLabel(/Receipt Mobile Number/i).count(), 0);
    await page.getByTestId('confirm-passenger-0').click();
    await page.getByTestId('confirm-passenger-1').click();
    await page.getByRole('button', { name: /Proceed to Payment Channel/i }).click();
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /bKash/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByTestId('confirm-channel-payment-btn').click();
    await travelReceiptDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    const multiReceiptText = await travelReceiptDialog.innerText();
    assert.match(multiReceiptText, /Md\. Rafiqul Islam/);
    assert.match(multiReceiptText, /Tanvir Ahmed/);
    await page.keyboard.press('Escape');
    await travelReceiptDialog.waitFor({ state: 'hidden', timeout: 3000 });
    const viewTravelCertBtn = page.getByRole('button', { name: /View Payment Certificate/i });
    await viewTravelCertBtn.click();
    const multiCertDialog = page.getByRole('dialog', { name: /Payment Certificate/i });
    await multiCertDialog.waitFor({ state: 'visible' });
    await multiCertDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    const multiCertText = await multiCertDialog.innerText();
    assert.match(multiCertText, /Md\. Rafiqul Islam/);
    assert.match(multiCertText, /Tanvir Ahmed/);
    await page.keyboard.press('Escape');
    await multiCertDialog.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, viewTravelCertBtn, 'Travel View Payment Certificate');

    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    const pendingTravelRow = page.locator('tbody tr').filter({ hasText: /Mongla River Jetty/i }).first();
    assert.match(await pendingTravelRow.innerText(), /Pending/i);
    assert.equal(await pendingTravelRow.locator('button').count(), 1);
    await pendingTravelRow.getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    assert.equal(await receiptDialog.getByTestId('receipt-pay-again-btn').count(), 0);
    await page.keyboard.press('Escape');
    await receiptDialog.waitFor({ state: 'detached', timeout: 3000 });

    const completedTravelRow = page.locator('tbody tr').filter({ hasText: /Benapole/i }).first();
    assert.match(await completedTravelRow.innerText(), /Completed/i);
    const originalBenapoleRef = (await completedTravelRow.innerText()).match(/SOHO-2026-\d+/)?.[0];
    assert.ok(originalBenapoleRef);
    await completedTravelRow.getByRole('button').first().click();
    await receiptDialog.waitFor({ state: 'visible' });
    await receiptDialog.getByTestId('receipt-pay-again-btn').click();
    await page.waitForURL('**/travel-tax');
    await page.getByTestId('travel-revalidation-notice').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('confirmed-passengers-list').innerText(), /Confirmed Passengers \(2\)/);

    // F-076 (Signed-In): Travel Tax dirty close shows Save Draft, Discard & Cancel; Cancel preserves batch
    await page.keyboard.press('Escape');
    await page.getByTestId('modal-dirty-guard').waitFor({ state: 'visible' });
    await page.getByTestId('dirty-guard-save-draft').waitFor({ state: 'visible' });
    await page.getByTestId('dirty-guard-cancel').click();
    assert.match(await page.getByTestId('confirmed-passengers-list').innerText(), /Confirmed Passengers \(2\)/);

    // F-163: Revalidate passports on Pay Again and complete a distinct second Travel Tax payment without mutating original
    await page.getByRole('button', { name: /Edit passenger Md\. Rafiqul Islam/i }).click();
    await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST123456');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Update & Confirm Passenger/i }).click();
    await page.getByRole('button', { name: /Edit passenger Tanvir Ahmed/i }).click();
    await page.getByRole('combobox', { name: /Passport Number/i }).fill('TEST230002');
    await page.getByRole('button', { name: /Check Passport/i }).click();
    await page.getByRole('button', { name: /Update & Confirm Passenger/i }).click();
    await page.getByRole('button', { name: /Proceed to Travel Details/i }).click();
    const payAgainDateGroup = page.locator('[data-testid="travel-stage-2"] [role="group"]').first();
    await payAgainDateGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type(zeroDdmmyyyy);
    await page.getByRole('button', { name: /Proceed to Preview/i }).click();
    await page.getByTestId('confirm-passenger-0').click();
    await page.getByTestId('confirm-passenger-1').click();
    await page.getByRole('button', { name: /Proceed to Payment Channel/i }).click();
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /Nagad/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByTestId('confirm-channel-payment-btn').click();
    await travelReceiptDialog.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    const payAgainRef = (await travelReceiptDialog.innerText()).match(/SOHO-2026-\d+/)?.[0];
    assert.ok(payAgainRef && payAgainRef !== originalBenapoleRef, 'Pay Again must create a new immutable reference');
    await page.keyboard.press('Escape');
    await travelReceiptDialog.waitFor({ state: 'hidden', timeout: 3000 });
    await page.getByRole('button', { name: /Return to Dashboard/i }).click();
    await page.waitForURL('**/dashboard');

    // F-136, G6A, G6B, G6C: Signed-in Gift Tax locks own Donor while role is Donor, unlocks on Facilitator switch, prioritizes saved beneficiaries, allows 0-tax review + sample cert without ledger writes, accepts third-party 12-digit payer TIN, and enforces reload idempotency
    await page.goto(`${baseUrl}/gift-tax`, { waitUntil: 'networkidle' });
    const user1BeforeGift = await readScopedLedgerStats(page, 'acct_882349102384');
    await page.getByTestId('gift-donor-confirmed').waitFor({ state: 'visible' });
    await page.getByTestId('gift-change-role-donor-btn').click();
    await page.getByTestId('gift-donor-tin-input').fill('992384102938');
    await page.getByRole('button', { name: /Search Donor TIN/i }).click();
    assert.match(await page.locator('main').innerText(), /Saved Beneficiary/);
    await page.getByTestId('gift-add-donor-btn').click();
    await page.getByRole('combobox', { name: /Relationship/i }).click();
    await page.getByRole('option', { name: /^Mother$/i }).click();
    await page.getByTestId('gift-donee-tin-input').fill('882349102384');
    await page.getByRole('button', { name: /Search Donee TIN/i }).click();
    await page.getByTestId('gift-add-donee-btn').click();
    await page.getByTestId('gift-stage1-next-btn').click();
    await page.getByTestId('gift-tax-slab-breakdown').waitFor({ state: 'attached' });
    await page.getByTestId('gift-amount-input').fill('18000');
    const signedGiftDate = page.locator('[data-testid="gift-stage-2"] [role="group"]').first();
    await signedGiftDate.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('10042026');
    await page.getByTestId('gift-stage2-next-btn').click();
    await page.getByTestId('gift-proceed-channel-btn').click();
    await page.getByTestId('gift-simulated-no-tax-view').waitFor({ state: 'visible' });
    await page.getByTestId('gift-tax-sample-certificate-action').click();
    await page.getByTestId('gift-tax-sample-certificate').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('gift-tax-sample-disclosure').innerText(), /SIMULATION ONLY/);
    await page.keyboard.press('Escape');
    await page.getByTestId('gift-tax-sample-certificate').waitFor({ state: 'detached', timeout: 3000 });
    assert.deepEqual(await readScopedLedgerStats(page, 'acct_882349102384'), user1BeforeGift);
    await page.getByTestId('gift-no-tax-back-btn').click();
    await page.getByTestId('gift-edit-valuation-btn').click();
    await page.getByTestId('gift-amount-input').fill('520001');
    await page.getByTestId('gift-stage2-next-btn').click();
    // V1 #1165: Signed-in Gift Tax Stage 3 & Stage 4 Final Preview render owner-bound read-only Facilitator Details without editable payer inputs
    await page.getByTestId('gift-tax-payer-stage').waitFor({ state: 'visible' });
    await page.getByTestId('gift-stage3-next-btn').click();
    await page.getByTestId('gift-stage-4').waitFor({ state: 'visible' });
    const giftFacCard = page.getByTestId('signed-in-facilitator-details');
    await giftFacCard.waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('gift-stage-4').innerText(), /Facilitator Details/);
    assert.match(await giftFacCard.innerText(), /882\*{9}/);
    assert.match(await giftFacCard.innerText(), /01712345678/);
    assert.equal(await page.getByTestId('gift-payer-tin-input').count(), 0);
    await page.getByTestId('gift-proceed-channel-btn').click();
    await page.getByTestId('gift-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /bKash/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByRole('button', { name: /Confirm & Pay/i }).click();
    const signedGiftResult = page.getByTestId('signedin-payment-result');
    await signedGiftResult.waitFor({ state: 'visible' });
    await signedGiftResult.getByRole('button', { name: /View sample certificate/i }).click();
    await page.getByTestId('gift-tax-sample-certificate').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.getByTestId('gift-tax-sample-certificate').waitFor({ state: 'detached', timeout: 3000 });
    const signedGiftStats = await readScopedLedgerStats(page, 'acct_882349102384');
    assert.equal(signedGiftStats.txCount, user1BeforeGift.txCount + 1);
    assert.equal(signedGiftStats.notifCount, user1BeforeGift.notifCount + 1);
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal((await readScopedLedgerStats(page, 'acct_882349102384')).txCount, signedGiftStats.txCount);
    await page.getByRole('button', { name: /Return to Dashboard/i }).click();
    await page.waitForURL('**/dashboard');

    // F-065, F-074 & F-094: Live UI History filtering across Search, Date, Tax Head, AY, Beneficiary, Relationship/Tag, Status + CSV export + Unsolicited Report & Notification
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    await page.getByTestId('history-filters-bar').waitFor({ state: 'visible' });
    await page.getByTestId('toggle-filters-btn').click();
    await page.getByTestId('history-filters-panel').waitFor({ state: 'visible' });
    assert.ok(await page.locator('tbody tr').filter({ hasText: originalBenapoleRef }).count() >= 1);
    assert.ok(await page.locator('tbody tr').filter({ hasText: payAgainRef }).count() >= 1);

    await page.getByLabel(/Search Payments/i).fill(payAgainRef);
    assert.match(await page.getByTestId('history-export-btn').innerText(), /Export CSV \(1\)/);
    await page.getByRole('button', { name: /Clear search/i }).click();

    await page.getByLabel(/Status/i).click();
    await page.getByRole('option', { name: /^Pending$/i }).click();
    assert.match(await page.locator('tbody').innerText(), /Mongla River Jetty/);
    assert.match(await page.getByTestId('history-export-btn').innerText(), /Export CSV \(1\)/);
    await page.getByLabel(/Tax Head/i).click();
    await page.getByRole('option', { name: /1144102/i }).click();
    assert.match(await page.getByTestId('history-export-btn').innerText(), /Export CSV \(1\)/);
    await page.getByTestId('history-reset-filters-btn').click();

    await historyGroups.nth(0).locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('02052026');
    await historyGroups.nth(1).locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('02052026');
    await page.getByLabel(/Status/i).click();
    await page.getByRole('option', { name: /^Completed$/i }).click();
    await page.getByLabel(/Tax Head/i).click();
    await page.getByRole('option', { name: /0130/i }).click();
    await page.getByLabel(/Assessment Year/i).click();
    await page.getByRole('option', { name: '2025-2026' }).click();
    await page.getByLabel(/Beneficiary \/ Party/i).click();
    await page.getByRole('option', { name: /Mrs\. Fatema Begum/i }).click();
    await page.getByLabel(/Relationship \/ Tag/i).click();
    await page.getByRole('option', { name: /^Mother$/i }).click();
    assert.match(await page.locator('tbody').innerText(), /SOHO-2026-88342/);
    assert.equal(await page.locator('tbody tr').filter({ hasText: 'SOHO-2026-88342' }).getByRole('button', { name: /Certificate/i }).count(), 0);
    assert.match(await page.getByTestId('history-export-btn').innerText(), /Export CSV \(1\)/);
    await page.getByTestId('history-export-btn').click();
    await page.getByText(/Exported 1 filtered record\(s\) to CSV/).waitFor({ state: 'visible' });
    await page.getByTestId('history-reset-filters-btn').click();

    await page.getByTestId('history-tab-received').click();
    const firstReceivedDetailsBtn = page.locator('tbody tr').filter({ hasText: 'SOHO-2026-66201' }).first().getByRole('button').first();
    await firstReceivedDetailsBtn.click();
    await page.locator('#receipt-modal').getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    const reportUnsolicitedBtn = page.getByTestId('receipt-report-unsolicited-btn');
    await reportUnsolicitedBtn.click();
    const unsolicitedDialog = page.locator('#unsolicited-report-dialog');
    await unsolicitedDialog.waitFor({ state: 'visible' });
    await unsolicitedDialog.getByTestId('received-payment-notice-details').waitFor({ state: 'visible' });
    await unsolicitedDialog.getByTestId('unsolicited-submit-btn').click();
    await unsolicitedDialog.getByText(/Please select a reason/i).waitFor({ state: 'visible' });
    await unsolicitedDialog.getByLabel(/Reason for Report(ing)?/i).click();
    await page.getByRole('option', { name: /I did not authorize this payment\./i }).click();
    await unsolicitedDialog.getByLabel(/Additional details \(optional\)/i).fill('Unauthorized advance tax deposit submitted under my TIN.');
    await unsolicitedDialog.getByTestId('unsolicited-submit-btn').click();
    await unsolicitedDialog.getByTestId('unsolicited-report-status-card').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await unsolicitedDialog.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, reportUnsolicitedBtn, 'nested Report Unsolicited trigger inside Certificate modal');
    await page.keyboard.press('Escape');
    await page.locator('#receipt-modal').waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, firstReceivedDetailsBtn, 'History Received first row Details button');
    await page.getByTestId('unsolicited-reports-followup').waitFor({ state: 'visible' });
    return {
      detail: 'Verified Beneficiaries CRUD/lists, Drafts Save/Resume, Corrections/Unsolicited reports, and signed-in Travel/Gift flows',
      observedAssertions: [
        'beneficiaries_list_crud_and_timeline',
        'drafts_save_conflict_delete_isolation',
        'rev33_draft_ab_post_commit_cleanup_isolation',
        'corrections_and_unsolicited_report_lifecycle',
        'signed_in_travel_and_gift_submission',
      ],
    };
    }, { requires: ['B06-history-receipts'] });

    await runScenario('B08-ledger-profile-certificates', async () => {
    // R11 + V1 2ebed7bd: Financial Ledger default (6 columns, pagination, User1 Simulation toggle) & Payment lifecycle
    await page.goto(`${baseUrl}/ledger`, { waitUntil: 'networkidle' });
    const eventLedger = page.getByTestId('event-tax-ledger');
    await eventLedger.waitFor({ state: 'visible' });
    await eventLedger.getByTestId('ledger-source-toggle').waitFor({ state: 'visible' });
    await eventLedger.getByTestId('table-pagination').waitFor({ state: 'visible' });
    assert.match(await eventLedger.getByTestId('table-pagination').innerText(), /Rows per page/i);

    await eventLedger.getByTestId('ledger-source-simulation').click();
    await eventLedger.getByTestId('simulation-ledger-notice').waitFor({ state: 'visible' });
    const financialTable = eventLedger.getByTestId('financial-ledger-table');
    await financialTable.waitFor({ state: 'visible' });
    assert.equal(await financialTable.locator('thead th').count(), 6);
    assert.match(await financialTable.locator('tbody tr').first().locator('[data-column-key="payment"]').innerText(), /Income Tax/);
    assert.match(await financialTable.locator('tbody tr').first().locator('[data-column-key="paid-by"]').innerText(), /8823••••2384/);
    // Payment lifecycle in simulation strictly separates the 7 non-financial events from the 17 financial postings
    await eventLedger.getByTestId('ledger-filter-payments').click();
    await eventLedger.getByTestId('event-ledger-table').waitFor({ state: 'visible' });
    assert.equal(await eventLedger.getByTestId('event-ledger-table').locator('tbody tr').count(), 7);
    await eventLedger.getByTestId('ledger-filter-all').click();
    await financialTable.waitFor({ state: 'visible' });
    assert.equal(await financialTable.locator('tbody tr').count(), 10);
    const simFirstHeadBtn = financialTable.locator('tbody tr').first().getByRole('button', { name: /Details for /i });
    await simFirstHeadBtn.click();
    const simDetails = page.getByTestId('tax-event-details');
    await simDetails.waitFor({ state: 'visible' });
    const simDetailsText = await simDetails.innerText();
    assert.match(simDetailsText, /Simulation only — no official financial effect\./);
    assert.match(simDetailsText, /Simulated posting/);
    assert.match(simDetailsText, /Income Tax/);
    assert.match(simDetailsText, /Debit \(৳\)/);
    assert.match(simDetailsText, /Credit \(৳\)/);
    assert.match(simDetailsText, /Running balance \(৳\)/);
    assert.match(simDetailsText, /Recorded payer/);
    assert.match(simDetailsText, /Recorded taxpayer/);
    await page.keyboard.press('Escape');
    await simDetails.waitFor({ state: 'detached' });

    await eventLedger.getByTestId('ledger-source-recorded').click();
    assert.equal(await eventLedger.getByTestId('simulation-ledger-notice').count(), 0);
    const paymentCategory = eventLedger.getByTestId('ledger-filter-payments');
    await paymentCategory.click();
    assert.equal(await paymentCategory.getAttribute('aria-pressed'), 'true');
    const ledgerTable = eventLedger.getByTestId('event-ledger-table');
    await ledgerTable.waitFor({ state: 'visible' });
    const recordedPayment = ledgerTable.getByRole('button', { name: /Details for Payment recorded \(/i }).first();
    await recordedPayment.waitFor({ state: 'visible' });
    await recordedPayment.click();
    const eventDetails = page.getByTestId('tax-event-details');
    await eventDetails.waitFor({ state: 'visible' });
    assert.match(await eventDetails.innerText(), /Not verified by this record/);
    await page.locator('#tax-event-details-dialog').getByRole('button', { name: 'Open payment', exact: true }).click();
    await eventDetails.waitFor({ state: 'detached' });
    await page.getByTestId('payment-lifecycle-details').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.getByTestId('payment-lifecycle-details').waitFor({ state: 'hidden', timeout: 3000 });
    await page.goto(`${baseUrl}/notifications`, { waitUntil: 'networkidle' });
    const unsolicitedCard = page.locator('[data-testid="notifications-list"] article', { hasText: /Unsolicited Payment Reported/i }).first();
    await unsolicitedCard.waitFor({ state: 'visible' });
    await unsolicitedCard.getByRole('button', { name: /View Details/i }).click();
    await page.waitForURL('**/history?tab=received&ref=SOHO-2026-66201');
    await page.getByTestId('received-payments-section').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');

    // F-016, F-081, F-085, F-086 & F-087: Verify already-claimed guest payment cannot be double-claimed, forged claimRef fails closed, plus Unified Activity & Notification idempotency
    const claimedRef = guestClaimRefMatch[0];
    assert.equal(await page.getByTestId(`eligible-guest-tx-${claimedRef}`).count(), 0, 'Already-claimed guest payment must not reappear as eligible');
    await page.goto(`${baseUrl}/history?claimRef=${claimedRef}`, { waitUntil: 'networkidle' });
    await page.getByTestId('walkin-claim-error').waitFor({ state: 'visible' });
    await page.getByTestId('walkin-claim-error').getByRole('button', { name: /Cancel/i }).click();
    await page.getByRole('combobox', { name: /Rows per page/i }).first().click();
    await page.getByRole('option', { name: /^25$/ }).click();
    const claimedRows = page.locator('tbody tr').filter({ hasText: claimedRef });
    await claimedRows.first().waitFor({ state: 'visible' });
    assert.equal(await claimedRows.count(), 1, 'F-031-T03: duplicate claim attempt must keep exactly 1 row');

    // Invalid / non-existent guest claim reference must fail closed without adding duplicate or unowned transactions
    await page.goto(`${baseUrl}/history?claimRef=SOHO-FORGED-99999`, { waitUntil: 'networkidle' });
    await page.getByTestId('walkin-claim-error').waitFor({ state: 'visible' });
    await page.getByTestId('walkin-claim-error').getByRole('button', { name: /Cancel/i }).click();

    // F-086: Unified Activity chronological feed + type filter + mobile parity
    await page.getByTestId('history-tab-activity').click();
    await page.getByTestId('unified-activity-section').waitFor({ state: 'visible' });
    await page.getByTestId('unified-activity-section').getByRole('combobox', { name: /Rows per page/i }).click();
    await page.getByRole('option', { name: /^25$/ }).click();
    const activityBodyText = await page.locator('[data-testid="unified-activity-section"] tbody').innerText();
    assert.match(activityBodyText, new RegExp(claimedRef));
    assert.match(activityBodyText, /SOHO-2026-88342/);
    assert.match(activityBodyText, /SOHO-2026-66201/);
    assert.match(activityBodyText, /UNS-/);
    assert.match(activityBodyText, /EXT-2026-11042/);
    await page.getByTestId('unified-activity-type-filter').click();
    await page.getByRole('option', { name: /^Correction Requests$/i }).click();
    assert.match(await page.locator('[data-testid="unified-activity-section"] tbody').innerText(), /CORR-2026-881920/);
    await page.getByTestId('unified-activity-type-filter').click();
    await page.getByRole('option', { name: /^Self-Paid$/i }).click();
    assert.match(await page.locator('[data-testid="unified-activity-section"] tbody').innerText(), /SOHO-2026-98124|SOHO-2026-/);
    await page.getByTestId('unified-activity-type-filter').click();
    await page.getByRole('option', { name: /^Received Payments$/i }).click();
    const recvActText = await page.locator('[data-testid="unified-activity-section"] tbody').innerText();
    assert.match(recvActText, /SOHO-2026-66201/);
    assert.match(recvActText, /8,500/);
    assert.equal(/Farhana|18,500/.test(recvActText), false);
    await page.getByTestId('unified-activity-type-filter').click();
    await page.getByRole('option', { name: /^All Activity$/i }).click();
    await assertMobileNavbar(page, 'history-activity-en');

    // F-081, F-082, F-084 & F-085: Notification idempotency, acknowledged persistence, All/Unread, Type & Date filters, mark read, Retry recovery
    await page.goto(`${baseUrl}/notifications`, { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    const claimedNotifs = page.locator('[data-testid="notifications-list"] article').filter({ hasText: claimedRef });
    assert.equal(await claimedNotifs.count(), 1);
    const ackedRecvCard = page.getByTestId('notification-card-notif-recv-SOHO-2026-66201-882349102384');
    await ackedRecvCard.waitFor({ state: 'visible' });
    assert.equal(await ackedRecvCard.getAttribute('data-unread'), 'false');
    assert.equal(await ackedRecvCard.getByText(/^Read$|^Unread$/).count(), 0);
    assert.equal(await ackedRecvCard.getByRole('button', { name: /Mark as read/i }).count(), 0);
    assert.equal(await ackedRecvCard.getByRole('button', { name: /Mark as unread/i }).count(), 1);

    await page.getByTestId('notifications-filter-unread').click();
    assert.equal(await page.getByTestId('notification-card-notif-user1-tx101').count(), 0);
    await page.getByTestId('notifications-filter-all').click();
    await page.getByTestId('notifications-filter-type').click();
    await page.getByRole('option', { name: /^Corrections$/i }).click();
    await page.getByTestId('notification-card-notif-user1-cor1').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('notification-card-notif-user1-tx101').count(), 0);
    await page.getByTestId('notifications-reset-filters').click();

    const notifDateGroups = page.getByTestId('notifications-filters-bar').locator('[role="group"]');
    await notifDateGroups.nth(0).locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('01012020');
    await notifDateGroups.nth(1).locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('01012020');
    await page.getByText(/No matching notifications/i).waitFor({ state: 'visible' });
    await page.getByTestId('notifications-reset-filters').click();

    await page.getByTestId('notification-card-notif-user1-cor1').getByRole('button', { name: /Mark as read/i }).click();
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.getByTestId('notification-card-notif-user1-cor1').getByRole('button', { name: /Mark as read/i }).count(), 0);
    await page.getByTestId('notification-card-notif-user1-cor1').getByRole('button', { name: /Mark as unread/i }).click();
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.getByTestId('notification-card-notif-user1-cor1').getByRole('button', { name: /Mark as read/i }).count(), 1);
    await page.getByTestId('notification-card-notif-user1-cor1').getByRole('button', { name: /Mark as read/i }).click();
    assert.equal(await page.getByTestId('notification-card-notif-user1-cor1').getByRole('button', { name: /Mark as read/i }).count(), 0);

    await page.getByTestId('notification-card-notif-user1-cor1').getByRole('button', { name: /View Details/i }).click();
    await page.waitForURL('**/corrections?ticketId=cor-1');

    // F-087 + Batch 06: Dashboard Follow-ups & unified My Payments / Received Payments tabs
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    const dashUnified = page.getByTestId('dashboard-unified-payments');
    await dashUnified.waitFor({ state: 'visible' });
    assert.equal(await dashUnified.locator('tbody tr').first().locator('button').count(), 1);
    await page.getByTestId('dashboard-tab-received').click();
    await page.getByTestId('dashboard-received-ay-summary').waitFor({ state: 'visible' });
    assert.match(await dashUnified.locator('tbody').innerText(), /SOHO-2026-66201/);
    assert.match(await dashUnified.locator('tbody').innerText(), /445\*{9}/);
    await page.getByTestId('dashboard-tab-mine').click();
    const followUps = page.getByTestId('dashboard-follow-ups');
    await followUps.waitFor({ state: 'visible' });
    assert.match(await followUps.innerText(), /CORR-2026-881920/);
    assert.match(await followUps.innerText(), /EXT-2026-11042/);
    assert.match(await followUps.innerText(), /UNS-/);
    await page.getByTestId('followup-continue-corr-cor-1').click();
    await page.waitForURL('**/corrections?ticketId=cor-1');
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid^="followup-continue-report-"]').first().click();
    await page.waitForURL('**/history?tab=received&ref=SOHO-2026-66201');
    await page.keyboard.press('Escape');

    // Corrupt storage error state & Retry recovery on Notifications (save and restore User1 JSON after recovery assertion)
    const savedUser1Domain = await page.evaluate(() => window.localStorage.getItem('sohojkor_domain_acct_882349102384'));
    await page.evaluate(() => window.localStorage.setItem('sohojkor_domain_acct_882349102384', '{broken-json'));
    await page.goto(`${baseUrl}/notifications`, { waitUntil: 'networkidle' });
    await page.getByText(/Could not load notifications/i).waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /^Retry$/i }).click();
    await page.getByTestId('notifications-list').waitFor({ state: 'visible' });
    await page.getByTestId('notifications-mark-all').click();
    assert.equal(await page.getByTestId('notifications-unread-badge').count(), 0);
    if (savedUser1Domain) {
      await page.evaluate((raw) => window.localStorage.setItem('sohojkor_domain_acct_882349102384', raw), savedUser1Domain);
    }
    await assertMobileNavbar(page, 'notifications-en');



    // 9. Signed-in 24-Field Profile parity & Certificates Unicode PDF export
    await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
    for (const key of ['taxpayerName', 'tin', 'tinType', 'taxesCircle', 'taxesZone', 'taxesRange', 'registeredOn', 'lastLoginAt', 'mobileNumber', 'emailAddress', 'taxOfficePhone', 'previousTin']) {
      await page.getByTestId(`profile-field-${key}`).waitFor({ state: 'visible' });
    }
    assert.equal(await page.locator('[data-testid^="profile-field-"]').count(), 24);
    assert.equal(await page.locator('[data-testid="profile-group-contact"] [data-testid="profile-field-district"]').count(), 1);
    assert.equal(await page.locator('[data-testid="profile-group-contact"] [data-testid="profile-field-country"]').count(), 1);
    assert.equal(await page.locator('[data-testid="profile-group-jurisdiction"]').count(), 0);
    assert.equal(await page.locator('[data-testid="profile-summary-bar"] [data-testid="profile-field-taxesZone"]').count(), 1);
    assert.equal(await page.locator('[data-testid="profile-summary-bar"] [data-testid="profile-field-taxesRange"]').count(), 1);
    assert.match(await page.getByTestId('profile-field-taxesRange').innerText(), /Tax Range/i);
    assert.equal(await page.locator('[data-testid="profile-field-taxesCircle"]').count(), 1);
    assert.equal(await page.getByTestId('profile-field-taxesCircle').getAttribute('data-source'), 'certificate');
    assert.equal(await page.getByTestId('profile-field-taxpayerStatus').getAttribute('data-source'), 'certificate');
    assert.equal(await page.locator('[data-testid="profile-group-certificate"] [data-testid^="profile-field-"]').first().getAttribute('data-testid'), 'profile-field-previousTin');
    assert.match(await page.getByTestId('profile-field-tin').innerText(), /882\*{9}/);
    assert.match(await page.getByTestId('profile-field-previousTin').innerText(), /654\*{7}/);
    assert.match(await page.getByTestId('profile-field-emailAddress').innerText(), /ra\*{11}@\*{4}\.\*{3}/);
    assert.match(await page.getByTestId('profile-field-taxOfficePhone').innerText(), /\+?880-\*-\*{7}/);

    await page.getByRole('button', { name: /Reveal TIN/i }).click();
    assert.match(await page.getByTestId('profile-field-tin').innerText(), /882349102384/);
    await page.getByRole('button', { name: /Copy TIN/i }).click();
    await page.getByText(/Copied TIN to clipboard/i).waitFor({ state: 'visible' });
    // Rev16 US-167-T03 / F-015-T03 real browser reload recovery: revealed TIN resets back to masked state cleanly on reload
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId('profile-field-tin').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('profile-field-tin').innerText(), /882\*{9}/);
    assert.doesNotMatch(await page.getByTestId('profile-field-tin').innerText(), /882349102384/);

    const certBtn = page.getByRole('button', { name: /View Sample Certificate/i });
    await certBtn.click();
    const certDialog = page.locator('#sample-etin-certificate-dialog');
    await certDialog.waitFor({ state: 'visible' });
    assert.match(await certDialog.innerText(), /Sample e-TIN Certificate Preview/);
    await page.keyboard.press('Escape');
    await certDialog.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, certBtn, 'Profile View Sample Certificate (desktop)');
    // Mobile bottom sheet focus restoration check (<= 650px AppBottomSheet)
    await page.setViewportSize({ width: 390, height: 844 });
    await certBtn.click();
    await certDialog.waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await certDialog.waitFor({ state: 'detached', timeout: 3000 });
    await assertFocusRestored(page, certBtn, 'Profile View Sample Certificate (mobile bottom sheet)');
    await page.setViewportSize({ width: 1280, height: 900 });
    await assertMobileNavbar(page, 'profile-en');

    await page.goto(`${baseUrl}/certificates`, { waitUntil: 'networkidle' });
    await page.getByTestId('tax-credit-certificates-section').waitFor({ state: 'visible' });
    await page.getByTestId('payment-certificates-section').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('tax-credit-certificates-section').innerText(), /No issuer-verified tax credit certificates are available for this account/);
    await page.locator('[data-testid="payment-certificates-section"] tbody tr').filter({ hasText: 'SOHO-2026-98124' }).first().getByRole('button', { name: /^View$/i }).click();
    const payCertDialog = page.locator('#payment-certificate-dialog');
    await payCertDialog.waitFor({ state: 'visible' });
    assert.match(await payCertDialog.innerText(), /Sohojkor Payment Certificate/);
    assert.match(await payCertDialog.innerText(), /Sec\.\s*74/);
    assert.doesNotMatch(await payCertDialog.innerText(), /Economic code:\s*74/);
    await payCertDialog.getByTestId('universal-certificate-header').waitFor({ state: 'visible' });
    await payCertDialog.getByTestId('certificate-record-type').waitFor({ state: 'visible' });
    assert.equal(await payCertDialog.getByTestId('certificate-simulation-disclaimer').count(), 0);
    await payCertDialog.getByRole('button', { name: /^Print( certificate)?$/i }).waitFor({ state: 'visible' });
    await payCertDialog.getByRole('button', { name: /^Download( PDF)?$/i }).click();
    await page.getByText(/Downloaded CERT-/i).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await payCertDialog.waitFor({ state: 'hidden', timeout: 3000 });
    return {
      detail: 'Verified Financial Ledger, Guest Claim linkage, 24-Field Profile masking/reveal, and A4 Unicode PDF certificates',
      observedAssertions: ['ledger_financial_and_event_details', 'forged_and_duplicate_claim_rejected', 'notifications_filters_and_corrupt_retry', 'profile_24_fields_mask_reveal_reload', 'certificates_unicode_a4_pdf'],
    };
    }, { requires: ['B04-all-tax-walkin', 'B07-beneficiaries-drafts-corrections'] });

    await runScenario('B09-account-isolation-notice-deferral', async () => {
    // 10. User1 -> User2 -> User1 Account Isolation, Reveal Reset, Switching Guard, & Acknowledged Notice Retention
    // Signed-out /dashboard access guard renders isolation prompt without leaking User1 sample data
    await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' });
    await page.locator('#citizen-login-modal [role="status"]').filter({ hasText: /Logged in as Md\. Rafiqul Islam\./ }).waitFor({ state: 'visible' });
    assert.equal(await page.getByRole('button', { name: /^(Login|লগইন)$/i }).isDisabled(), true);
    await page.getByRole('main').getByRole('button', { name: /Logout/i }).click();
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    await page.getByText(/Login to view your account dashboard/i).waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('taxpayer-overview-bento').count(), 0, 'Signed-out /dashboard must not expose taxpayer overview');
    await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });

    await selectDemoAccount(page, 'user2', /user2.*112233445566/i);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await submitValidOtp(page, '111111');
    await page.waitForURL('**/dashboard');
    await noticeDialog.waitFor({ state: 'visible' });
    // V1 PR #1196: Active payment modal & nested OtherTaxDialog -> GiftTaxView defer unseen first-login notices without auto-acknowledging
    await page.goto(`${baseUrl}/?contract=other_tax`, { waitUntil: 'networkidle' });
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });
    assert.equal(await noticeDialog.count(), 0, 'OtherTaxDialog must defer incoming first-login notices');
    await page.getByRole('button', { name: /Gift Tax/i }).click();
    await page.waitForURL('**/gift-tax');
    await page.locator('#shared-pay-tax-modal').waitFor({ state: 'visible' });
    assert.equal(await noticeDialog.count(), 0, 'Active payment modal must maintain notice deferral across modal transitions');
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    await noticeDialog.waitFor({ state: 'visible' });
    assert.match(await noticeDialog.innerText(), /Chattogram Zone Notice/);
    await noticeDialog.getByRole('button', { name: /Acknowledge & Next/i }).click();
    const user2RecvText = await noticeDialog.innerText();
    assert.match(user2RecvText, /Payment Received.*Facilitated by Karim Chowdhury/);
    assert.match(user2RecvText, /Facilitated by/i);
    assert.match(user2RecvText, /SOHO-2026-66201/);
    assert.match(user2RecvText, /6,000/);
    assert.match(user2RecvText, /64/);
    assert.equal(/Rafiqul|Farhana|8,500/.test(user2RecvText), false);
    await noticeDialog.getByTestId('received-notice-view-cert').waitFor({ state: 'visible' });
    await noticeDialog.getByRole('button', { name: /Close notification/i }).click();
    await noticeDialog.waitFor({ state: 'hidden', timeout: 3000 });
    await page.getByTestId('taxpayer-overview-bento').waitFor({ state: 'visible' });
    assert.match(await page.getByRole('main').innerText(), /112\*{9}/);
    assert.match(await page.getByRole('main').innerText(), /SOHO-2026-44109/);
    assert.equal(await page.getByText(/SOHO-2026-98124|Md\. Rafiqul Islam/).count(), 0, 'User2 /dashboard must isolate from User1');

    // User2 isolation across Notifications and Unified Activity (no EXT-2026-11042 or User1 data)
    await page.goto(`${baseUrl}/notifications`, { waitUntil: 'networkidle' });
    assert.equal(await page.getByText('EXT-2026-11042').count(), 0);
    assert.equal(await page.getByText('SOHO-2026-98124').count(), 0);
    await page.goto(`${baseUrl}/history?tab=activity`, { waitUntil: 'networkidle' });
    assert.equal(await page.getByText('EXT-2026-11042').count(), 0);

    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('tbody tr').count(), 1);
    assert.match(await page.locator('tbody').innerText(), /SOHO-2026-44109/);
    assert.equal(await page.getByText('SOHO-2026-98124').count(), 0);
    await page.goto(`${baseUrl}/ledger`, { waitUntil: 'networkidle' });
    await page.getByTestId('event-tax-ledger').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('ledger-source-toggle').count(), 0);

    await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
    await page.getByTestId('registration-not-linked').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('profile-field-tin').innerText(), /112\*{9}/);
    assert.equal(await page.getByText('882349102384', { exact: false }).count(), 0);

    // P0: Sign into User4 and confirm complete TIN/profile/history isolation from User1 (882349102384)
    await page.getByTestId('rail-logout-btn').click();
    await page.goto(`${baseUrl}/login?returnTo=/profile`, { waitUntil: 'networkidle' });
    await selectDemoAccount(page, 'user4', /user4.*882349102404/i);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await submitValidOtp(page, '123456');
    await page.waitForURL((u) => u.pathname.endsWith('/profile'));
    await noticeDialog.waitFor({ state: 'visible' });
    await noticeDialog.getByRole('button', { name: /^Acknowledge$/i }).click();
    await page.getByTestId('registration-not-linked').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('profile-field-tin').innerText(), /882\*{9}/);
    assert.equal(await page.getByText('882349102384', { exact: false }).count(), 0);
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('tbody tr').count(), 0);

    // M02-M04: Non-User1 (user5) completes multi-beneficiary payment (self + user12 + user20), reloads, and proves exact recipient/unrelated isolation
    const dismissQueuedNotices = async () => {
      for (let i = 0; i < 4; i += 1) {
        const visible = await noticeDialog.isVisible().catch(() => false);
        if (!visible) break;
        const nextBtn = noticeDialog.getByRole('button', { name: /Acknowledge & Next/i });
        const ackBtn = noticeDialog.getByRole('button', { name: /^Acknowledge$/i });
        const closeBtn = noticeDialog.getByRole('button', { name: /Close notification/i });
        if ((await nextBtn.count()) > 0) await nextBtn.click();
        else if ((await ackBtn.count()) > 0) await ackBtn.click();
        else if ((await closeBtn.count()) > 0) await closeBtn.click();
        else break;
        await page.waitForTimeout(150);
      }
      await noticeDialog.waitFor({ state: 'hidden', timeout: 3000 });
    };

    await page.getByTestId('rail-logout-btn').click();
    await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
    await selectDemoAccount(page, 'user5', /user5.*882349102405/i);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await submitValidOtp(page, '123456');
    await page.waitForURL((u) => u.pathname.endsWith('/dashboard'));
    await noticeDialog.waitFor({ state: 'visible' });
    await dismissQueuedNotices();

    await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'networkidle' });
    await page.getByTestId('alltax-entry-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-start-new-btn').click();
    await page.getByTestId('alltax-own-taxpayer-checkbox').click();
    await page.getByTestId('alltax-tin-input').fill('882349102412');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('alltax-tin-input').fill('882349102420');
    await page.getByRole('button', { name: /Search TIN/i }).click();
    await page.getByTestId('alltax-add-taxpayer-btn').click();
    await page.getByTestId('alltax-continue-heads-btn').click();
    await page.getByTestId('alltax-heads-step').waitFor({ state: 'visible' });
    await page.getByTestId('head-checkbox-125').click();
    await page.getByTestId('head-amount-input-125').fill('4000');
    await page.getByTestId('taxpayer-tab-882349102412').click();
    await page.getByTestId('tax-group-toggle-advance_tax').click();
    await page.getByTestId('head-checkbox-121').click();
    await page.getByTestId('head-amount-input-121').fill('7500');
    await page.getByTestId('taxpayer-tab-882349102420').click();
    await page.getByTestId('head-checkbox-121').click();
    await page.getByTestId('head-amount-input-121').fill('2500');
    assert.match(await page.getByTestId('alltax-stage2-grand-total').innerText(), /14,000/);
    await page.getByTestId('alltax-continue-preview-btn').click();
    await page.getByTestId('all-tax-preview-step').waitFor({ state: 'visible' });
    await page.getByTestId('alltax-preview-continue-btn').click();
    await page.getByTestId('all-tax-channel-step').waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: /Pay Now/i }).click();
    await page.getByRole('radio', { name: /Nagad/i }).click();
    await page.getByTestId('channel-acknowledgement-checkbox').click();
    await page.getByRole('button', { name: /Confirm & Pay/i }).click();
    const u5Receipt = page.locator('#receipt-modal');
    await u5Receipt.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
    assert.match(await u5Receipt.getByTestId('payment-certificate-total').innerText(), /14,000/);
    await page.keyboard.press('Escape');
    await u5Receipt.waitFor({ state: 'hidden', timeout: 3000 });

    // Payer User5 reload readback on Dashboard & History (exact total 14,000, no 3x duplication)
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    const u5DashText = await page.getByRole('main').innerText();
    assert.match(u5DashText, /14,000/);
    assert.equal(/42,000/.test(u5DashText), false, 'Combined 3-taxpayer payment must never be tripled');
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('tbody tr').count(), 1);
    assert.match(await page.locator('tbody').innerText(), /14,000/);

    // Recipient User12 relogin readback: sees only its 7,500 allocation, zero User20/total leakage
    await page.getByTestId('rail-logout-btn').click();
    await page.goto(`${baseUrl}/login?returnTo=/history?tab=received`, { waitUntil: 'networkidle' });
    await selectDemoAccount(page, 'user12', /user12.*882349102412/i);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await submitValidOtp(page, '123456');
    await page.waitForURL((u) => u.pathname.endsWith('/history'));
    await noticeDialog.waitFor({ state: 'visible' });
    await dismissQueuedNotices();
    await page.goto(`${baseUrl}/history?tab=received`, { waitUntil: 'networkidle' });
    const u12RecvText = await page.locator('tbody').innerText();
    assert.match(u12RecvText, /7,500/);
    assert.equal(/2,500|14,000|882349102420/.test(u12RecvText), false, 'User12 must not see User20 allocation or full parent total');

    // Recipient User20 relogin readback: sees only its 2,500 allocation, zero User12/total leakage
    await page.getByTestId('rail-logout-btn').click();
    await page.goto(`${baseUrl}/login?returnTo=/history?tab=received`, { waitUntil: 'networkidle' });
    await selectDemoAccount(page, 'user20', /user20.*882349102420/i);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await submitValidOtp(page, '123456');
    await page.waitForURL((u) => u.pathname.endsWith('/history'));
    await noticeDialog.waitFor({ state: 'visible' });
    await dismissQueuedNotices();
    await page.goto(`${baseUrl}/history?tab=received`, { waitUntil: 'networkidle' });
    const u20RecvText = await page.locator('tbody').innerText();
    assert.match(u20RecvText, /2,500/);
    assert.equal(/7,500|14,000|882349102412/.test(u20RecvText), false, 'User20 must not see User12 allocation or full parent total');

    // Unrelated User30 relogin readback: zero payer rows, zero received rows, clean empty /dashboard EN/BN desktop+mobile
    await page.getByTestId('rail-logout-btn').click();
    await page.goto(`${baseUrl}/login?returnTo=/history`, { waitUntil: 'networkidle' });
    await selectDemoAccount(page, 'user30', /user30.*882349102430/i);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await submitValidOtp(page, '123456');
    await page.waitForURL((u) => u.pathname.endsWith('/history'));
    await noticeDialog.waitFor({ state: 'visible' });
    await dismissQueuedNotices();
    assert.equal(await page.locator('tbody tr').count(), 0);
    await page.goto(`${baseUrl}/history?tab=received`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('tbody tr').count(), 0);
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    const emptyBento = page.getByTestId('taxpayer-overview-bento');
    await emptyBento.waitFor({ state: 'visible' });
    assert.equal(await emptyBento.getAttribute('data-dashboard-empty'), 'true');
    assert.equal(await page.locator('table').count(), 1, 'Empty User30 /dashboard must render strictly 1 table');
    assert.equal(await page.getByText(/SOHO-2026-98124|Md\. Rafiqul Islam|NBR-CHL-2026-881920/).count(), 0);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('citizen-mobile-menu-trigger').click();
    await page.getByTestId('mobile-menu-lang-switch').click();
    await page.getByTestId('citizen-menu-close').click();
    assert.equal(await emptyBento.getAttribute('data-dashboard-empty'), 'true');
    await page.getByTestId('citizen-mobile-menu-trigger').click();
    await page.getByTestId('mobile-menu-lang-switch').click();
    await page.getByTestId('citizen-menu-close').click();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByTestId('dashboard-hero-first-payment-cta').click();
    await page.waitForURL('**/all-taxes');
    await page.locator('#shared-pay-tax-modal').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.waitForURL('**/dashboard');
    await page.getByTestId('taxpayer-overview-bento').waitFor({ state: 'visible' });

    await page.getByTestId('rail-logout-btn').click();
    await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
    await selectDemoAccount(page, 'user1', /user1.*882349102384/i);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await submitValidOtp(page, '123456');
    await page.waitForURL((u) => u.pathname.endsWith('/dashboard'));
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('[role="dialog"]').count(), 0);

    // Mounted User1 /dashboard interactions (EN/BN desktop + mobile 390px, tabs, service breakdown, drilldown) & HomeHeader Dashboard CTA
    assert.equal(await page.getByTestId('taxpayer-overview-bento').getAttribute('data-dashboard-empty'), 'false');
    assert.equal(await page.locator('table').count(), 1, 'Populated User1 /dashboard must render strictly 1 table');
    await page.getByTestId('followups-tab-drafts').click();
    assert.equal(await page.getByTestId('followups-tab-drafts').getAttribute('aria-pressed'), 'true');
    await page.getByTestId('followups-tab-requests').click();
    assert.equal(await page.getByTestId('followups-tab-requests').getAttribute('aria-pressed'), 'true');
    await page.getByTestId('dashboard-tab-received').click();
    await page.getByTestId('dashboard-received-ay-summary').waitFor({ state: 'visible' });
    await page.getByTestId('dashboard-tab-mine').click();
    const u1MetricsCard = page.getByTestId('dashboard-metrics-summary').first();
    await u1MetricsCard.waitFor({ state: 'visible' }).catch(() => {});
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const homeDashBtnDesktop = page.locator('header[role="banner"]').getByRole('button', { name: /^Dashboard$/i });
    await homeDashBtnDesktop.waitFor({ state: 'visible' });
    await homeDashBtnDesktop.click();
    await page.waitForURL('**/dashboard');
    await page.getByTestId('taxpayer-overview-bento').waitFor({ state: 'visible' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const homeDashBtnMobile = page.locator('header[role="banner"]').getByRole('button', { name: /^Dashboard$/i });
    await homeDashBtnMobile.waitFor({ state: 'visible' });
    await homeDashBtnMobile.click();
    await page.waitForURL('**/dashboard');
    await page.getByTestId('taxpayer-overview-bento').waitFor({ state: 'visible' });
    await page.setViewportSize({ width: 1280, height: 900 });

    // Package A: Mounted Chromium connected-mode /dashboard lifecycle (503 -> foreign fail-closed -> partial received 503 -> ready + unavailable Requests -> unlinked -> unauthorized)
    await withConnectedBrowserPage(
      page,
      4178,
      async ({ page: cPage, baseUrl: cBaseUrl, connectedUrl }) => {
        let dashMode = 'error_503';
        const corsHeaders = {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': 'GET, POST, OPTIONS',
          'access-control-expose-headers': 'content-range',
        };
        await cPage.route(`${connectedUrl}/**`, async (route) => {
          const req = route.request();
          if (req.method() === 'OPTIONS') {
            await route.fulfill({ status: 204, headers: corsHeaders });
            return;
          }
          const url = req.url();
          if (url.includes('/auth/v1/user')) {
            if (dashMode === 'unauthorized') {
              await route.fulfill({ status: 401, headers: { ...corsHeaders, 'content-type': 'application/json' }, body: JSON.stringify({ error: 'expired' }) });
              return;
            }
            await route.fulfill({
              status: 200,
              headers: { ...corsHeaders, 'content-type': 'application/json' },
              body: JSON.stringify({ id: 'auth-u1', app_metadata: { taxpayer_tin: '882349102384' }, user_metadata: { taxpay_display_name: 'Md. Rafiqul Islam' } }),
            });
            return;
          }
          if (url.includes('/rest/v1/rpc/sim_my_taxpayer_profile')) {
            await route.fulfill({
              status: 200,
              headers: { ...corsHeaders, 'content-type': 'application/json' },
              body: JSON.stringify(dashMode === 'unlinked' ? null : 'user1'),
            });
            return;
          }
          if (url.includes('/rest/v1/rpc/sim_my_payment_history')) {
            const body = req.postDataJSON?.() || {};
            if (body.p_view === 'beneficiary') {
              if (dashMode === 'partial_received_error') {
                await route.fulfill({ status: 503, headers: { ...corsHeaders, 'content-type': 'application/json' }, body: JSON.stringify({ message: 'Received service outage' }) });
                return;
              }
              await route.fulfill({ status: 200, headers: { ...corsHeaders, 'content-type': 'application/json' }, body: JSON.stringify([]) });
              return;
            }
            if (dashMode === 'error_503') {
              await route.fulfill({ status: 503, headers: { ...corsHeaders, 'content-type': 'application/json' }, body: JSON.stringify({ message: 'Dashboard outage' }) });
              return;
            }
            const u1Row = {
              id: 'conn-d1', transactionId: 'SIM-DASH-CONN-1', payer: 'user1', state: 'COMPLETED',
              createdAt: '2026-10-15T09:30:00Z', totalMinor: 1500000, simulationOnly: true, paymentChannel: 'bKash', paymentChannelMode: 'NOW',
              allocations: [{ id: 'ad1', lineNo: 1, beneficiary: 'user1', category: 'ADVANCE_TAX', assessmentYear: '2026-2027', amountMinor: 1500000 }],
            };
            const u2Row = {
              id: 'conn-d2', transactionId: 'SIM-DASH-FOREIGN-U2', payer: 'user2', state: 'COMPLETED',
              createdAt: '2026-10-16T09:30:00Z', totalMinor: 8888800, simulationOnly: true,
              allocations: [{ id: 'ad2', lineNo: 1, beneficiary: 'user2', category: 'ADVANCE_TAX', assessmentYear: '2026-2027', amountMinor: 8888800 }],
            };
            await route.fulfill({
              status: 200,
              headers: { ...corsHeaders, 'content-type': 'application/json' },
              body: JSON.stringify(dashMode === 'foreign_leak' ? [u1Row, u2Row] : [u1Row]),
            });
            return;
          }
          await route.fulfill({ status: 200, headers: { ...corsHeaders, 'content-type': 'application/json', 'content-range': '0-0/0' }, body: JSON.stringify([]) });
        });

        await cPage.goto(`${cBaseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
        await selectDemoAccount(cPage, 'user1', /user1.*882349102384/i);
        await cPage.getByLabel(/^Password/i).fill('user1');
        await cPage.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
        await submitValidOtp(cPage, '123456');
        await cPage.waitForURL('**/dashboard');
        const dismissFirstLoginNotices = async () => {
          for (let i = 0; i < 6; i += 1) {
            const dlg = cPage.locator('#first-login-notice-dialog');
            await dlg.waitFor({ state: 'visible', timeout: i === 0 ? 2500 : 400 }).catch(() => {});
            if (!(await dlg.isVisible().catch(() => false))) break;
            await dlg.getByRole('button', { name: /Acknowledge|Close notification/i }).first().click();
            await cPage.waitForTimeout(150);
          }
        };
        await dismissFirstLoginNotices();
        await cPage.evaluate(() => {
          window.localStorage.setItem('sb-connected-test-auth-token', JSON.stringify({ access_token: 'test-connected-jwt-dashboard' }));
        });
        await cPage.reload({ waitUntil: 'networkidle' });
        await dismissFirstLoginNotices();
        // 1) Full 503 error state -> dashboard-metrics-retry
        await cPage.getByTestId('dashboard-metrics-retry').waitFor({ state: 'visible' });
        assert.match(await cPage.getByTestId('dashboard-overview-total').innerText(), /—/);
        // 2) Foreign leak fail-closed rejection
        dashMode = 'foreign_leak';
        await cPage.getByTestId('dashboard-metrics-retry').click();
        await cPage.getByTestId('dashboard-metrics-retry').waitFor({ state: 'visible' });
        assert.equal(await cPage.getByText(/SIM-DASH-FOREIGN-U2|88,888/).count(), 0);
        // 3) Partial received 503 -> summary total 15,000 ready while recent table shows Retry + followups Requests unavailable
        dashMode = 'partial_received_error';
        await cPage.getByTestId('dashboard-metrics-retry').click();
        await cPage.waitForFunction(() => document.querySelector('[data-testid="dashboard-overview-total"]')?.textContent?.includes('15,000'), { timeout: 5000 });
        await cPage.getByTestId('dashboard-recent-table-state').getByRole('button', { name: /Retry/i }).waitFor({ state: 'visible' });
        await cPage.getByTestId('dashboard-followups-unavailable').waitFor({ state: 'visible' });
        // 4) Clean ready recovery
        dashMode = 'ready';
        await cPage.getByTestId('dashboard-recent-table-state').getByRole('button', { name: /Retry/i }).click();
        await cPage.getByTestId('dashboard-unified-table').waitFor({ state: 'visible' });
        assert.match(await cPage.locator('tbody').innerText(), /SIM-DASH-CONN-1/);
        // 5) Unlinked state
        dashMode = 'unlinked';
        await cPage.reload({ waitUntil: 'networkidle' });
        await cPage.getByTestId('dashboard-relationships-state').filter({ hasText: /No taxpayer profile linked/i }).waitFor({ state: 'visible' });
        // 6) Unauthorized state
        dashMode = 'unauthorized';
        await cPage.reload({ waitUntil: 'networkidle' });
        await cPage.getByTestId('dashboard-metrics-relogin').waitFor({ state: 'visible' });
      },
      { allowConsolePattern: /status of (503|401)/i }
    );

    await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
    assert.match(await page.getByTestId('profile-field-tin').innerText(), /882\*{9}/);
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    await page.getByRole('combobox', { name: /Rows per page/i }).click();
    await page.getByRole('option', { name: /^25$/ }).click();
    assert.match(await page.locator('tbody').innerText(), /SOHO-2026-98124/);
    assert.equal(await page.getByText('SOHO-2026-44109').count(), 0);
    return {
      detail: 'Verified User1/User2/User4/User5/User12/User20/User30 multi-taxpayer payment readback, mounted /dashboard + connected lifecycle, signed-in HomeHeader Dashboard CTA, account isolation, nested notice deferral, and acknowledged notice retention',
      observedAssertions: ['multi_account_tin_and_history_isolation', 'mounted_dashboard_parity_and_connected_lifecycle', 'notice_deferral_across_nested_modals', 'multi_beneficiary_allocation_privacy_across_recipients', 'acknowledged_notice_retention_on_relogin'],
    };
    }, { requires: ['B05-auth-otp-notices'] });

    await runScenario('B10-home2-guidance-mobile-backdrop', async () => {
    // 11. Public Content & Guidance + Home 2 V1 Parity (exact NBR PNG 793x157, 2-button desktop header, footer links, floating Help, Slider2)
    await ensureSignedInDashboard();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByTestId('home2-dual-logo').waitFor({ state: 'visible' });
    const nbrLogoGeom = await page.getByTestId('home2-nbr-logo').evaluate((el) => ({
      loaded: el.complete && el.naturalWidth > 0,
      natRatio: el.naturalHeight > 0 ? el.naturalWidth / el.naturalHeight : 0,
    }));
    assert.equal(nbrLogoGeom.loaded, true, 'V1 NBR PNG logo must render with naturalWidth > 0');
    assert.ok(Math.abs(nbrLogoGeom.natRatio - 793 / 157) < 0.08, `Expected 793:157 aspect ratio, got ${nbrLogoGeom.natRatio}`);
    await page.getByTestId('home2-brand-divider').waitFor({ state: 'visible' });
    await page.getByTestId('home2-sohojkor-logo').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('home2-desktop-nav').count(), 0);
    assert.equal(await page.locator('header[role="banner"] button').count(), 2);
    await page.getByTestId('home2-footer-report').waitFor({ state: 'visible' });
    await page.getByTestId('home2-footer-logo').waitFor({ state: 'visible' });
    await page.getByTestId('home2-all-payments-copy').click();
    await page.waitForURL('**/all-taxes');
    await page.locator('#shared-pay-tax-modal').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const floatingHelp = page.getByTestId('home2-help-trigger');
    await floatingHelp.waitFor({ state: 'visible' });
    const helpBtnStyle = await floatingHelp.evaluate((el) => {
      const s = getComputedStyle(el);
      const icon = el.querySelector('svg');
      const r = el.getBoundingClientRect();
      return {
        height: Math.round(r.height),
        bg: s.backgroundColor,
        color: s.color,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        borderColor: s.borderColor,
        borderRadius: s.borderRadius,
        iconW: icon ? Math.round(icon.getBoundingClientRect().width) : 0,
      };
    });
    assert.equal(helpBtnStyle.height, 44);
    assert.equal(helpBtnStyle.bg, 'rgb(255, 255, 255)');
    assert.equal(helpBtnStyle.color, 'rgb(28, 61, 112)');
    assert.equal(helpBtnStyle.fontSize, '14px');
    assert.equal(helpBtnStyle.iconW, 18);

    await floatingHelp.focus();
    await floatingHelp.click();
    assert.equal(await floatingHelp.getAttribute('aria-expanded'), 'true');
    await page.getByTestId('home2-guide-action').waitFor({ state: 'visible' });
    await page.getByTestId('home2-chat-action').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    assert.equal(await floatingHelp.getAttribute('aria-expanded'), 'false');
    await assertFocusRestored(page, floatingHelp, 'floating Help trigger');

    await floatingHelp.click();
    await page.getByTestId('home2-chat-action').click();
    const helpDialog = page.locator('[role="dialog"][aria-labelledby="public-help-title"]');
    await helpDialog.waitFor({ state: 'visible' });
    assert.equal(await helpDialog.getAttribute('aria-modal'), 'false');
    await helpDialog.getByRole('button', { name: /^Travel tax$/i }).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await helpDialog.waitFor({ state: 'hidden' });
    await assertFocusRestored(page, floatingHelp, 'floating Help button');

    await floatingHelp.click();
    await page.getByTestId('home2-chat-action').click();
    await helpDialog.waitFor({ state: 'visible' });
    await helpDialog.getByRole('button', { name: /^Travel tax$/i }).click();
    await helpDialog.getByTestId('guide-topic-answer').waitFor({ state: 'visible' });
    await helpDialog.getByRole('button', { name: /Open user guide/i }).click();
    await page.waitForURL('**/support?contract=user_guide&category=travel');
    await page.getByTestId('user-guide-detail-travel-tax').waitFor({ state: 'visible' });

    // Check 960px desktop & 651px vs 650px Help threshold + focus trap + 250 char input + Escape + scroll lock
    await page.setViewportSize({ width: 960, height: 900 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const metrics960 = await page.evaluate(() => {
      const heroEl = document.querySelector('[data-testid="home2-desktop-hero"]');
      const payEl = document.querySelector('[data-testid="home2-pay"]');
      const otherEl = document.querySelector('[data-testid="home2-other"]');
      const cardGuideEl = document.querySelector('[data-testid="home2-card-guide-action"]');
      const cardChatEl = document.querySelector('[data-testid="home2-card-chat-action"]');
      const heroRect = heroEl?.getBoundingClientRect();
      const payRect = payEl?.getBoundingClientRect();
      const otherRect = otherEl?.getBoundingClientRect();
      return {
        otherInHero: Boolean(heroEl && otherEl && heroEl.contains(otherEl)),
        cardGuideH: Math.round(cardGuideEl?.getBoundingClientRect().height || 0),
        cardChatH: Math.round(cardChatEl?.getBoundingClientRect().height || 0),
        cardGuideOverflow: cardGuideEl ? cardGuideEl.scrollWidth - cardGuideEl.clientWidth > 2 : true,
        cardChatOverflow: cardChatEl ? cardChatEl.scrollWidth - cardChatEl.clientWidth > 2 : true,
        sideBySideOk: Boolean(
          heroRect && payRect && otherRect &&
          otherRect.x >= payRect.x + payRect.width - 1 &&
          Math.abs(otherRect.y - payRect.y) <= 2 &&
          otherRect.y + otherRect.height <= heroRect.y + heroRect.height + 1
        ),
        heroHeading: heroEl?.querySelector('h1 .home2-slider2__desktop-copy')?.textContent?.trim() || '',
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        bodyText: document.body.innerText,
      };
    });
    assert.equal(metrics960.otherInHero, true, 'Other Tax must be rendered beside Pay Income Tax inside hero (#1166)');
    assert.equal(metrics960.sideBySideOk, true, 'Pay Income Tax and Other Tax must sit side-by-side inside hero bounds');
    assert.equal(metrics960.cardGuideH, 44);
    assert.equal(metrics960.cardChatH, 44);
    assert.equal(metrics960.cardGuideOverflow, false);
    assert.equal(metrics960.cardChatOverflow, false);
    assert.equal(metrics960.heroHeading, 'Pay and Manage Your Taxes Digitally');
    assert.match(metrics960.bodyText, /New to paying online\?/);
    assert.match(metrics960.bodyText, /Tax certificates/);
    assert.equal(metrics960.overflow, 0);

    // Help card Read the guide & Chat with us keyboard activation (#1166)
    await page.getByTestId('home2-card-guide-action').focus();
    await page.keyboard.press('Enter');
    await page.waitForURL('**/support?contract=user_guide');
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByTestId('home2-card-chat-action').focus();
    await page.keyboard.press('Enter');
    await helpDialog.waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await helpDialog.waitFor({ state: 'hidden' });

    // Slider2 manual controls & keyboard navigation
    const sliderFrame = page.getByTestId('home2-desktop-hero');
    await sliderFrame.focus();
    assert.equal(await sliderFrame.getAttribute('data-active-slide'), '0');
    await page.keyboard.press('ArrowRight');
    assert.equal(await sliderFrame.getAttribute('data-active-slide'), '1');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await sliderFrame.getAttribute('data-active-slide'), '0');

    await page.setViewportSize({ width: 651, height: 800 });
    await page.waitForTimeout(100);
    await page.getByTestId('home2-card-chat-action').click();
    await helpDialog.waitFor({ state: 'visible' });
    assert.equal(await helpDialog.getAttribute('aria-modal'), 'false');
    assert.notEqual(await page.evaluate(() => document.body.style.overflow), 'hidden');
    await page.keyboard.press('Escape');
    await helpDialog.waitFor({ state: 'hidden' });

    await page.setViewportSize({ width: 650, height: 800 });
    await page.waitForTimeout(100);
    await page.getByTestId('home2-card-chat-action').click();
    await helpDialog.waitFor({ state: 'visible' });
    assert.equal(await helpDialog.getAttribute('aria-modal'), 'true');
    assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden');
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press('Tab');
      const insidePanel = await page.evaluate(() => Boolean(document.activeElement?.closest('#public-help-panel')));
      assert.equal(insidePanel, true, 'Mobile Help modal must trap Tab focus inside panel');
    }
    const helpInput = page.locator('#taxpay-help-message');
    await helpInput.fill('x'.repeat(275));
    assert.equal((await helpInput.inputValue()).length, 250);
    await page.keyboard.press('Escape');
    await helpDialog.waitFor({ state: 'hidden' });
    assert.notEqual(await page.evaluate(() => document.body.style.overflow), 'hidden');

    // Responsive 959px, 430px, 390px, 320px EN/BN overflow + R07/#1166 hero CTA readability/no-clipping + Home1/Home3 exclusion
    for (const width of [959, 430, 390, 320]) {
      await page.setViewportSize({ width, height: 760 });
      await page.waitForTimeout(80);
      const mobileMetrics = await page.evaluate(() => {
        const payEl = document.querySelector('[data-testid="home2-pay"]');
        const otherEl = document.querySelector('[data-testid="home2-other"]');
        const heroEl = document.querySelector('[data-testid="home2-desktop-hero"]');
        return {
          otherInHero: Boolean(heroEl && otherEl && heroEl.contains(otherEl)),
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          payText: payEl?.textContent?.trim() || '',
          otherText: otherEl?.textContent?.trim() || '',
          payOverflow: payEl ? payEl.scrollWidth - payEl.clientWidth > 2 : true,
          otherOverflow: otherEl ? otherEl.scrollWidth - otherEl.clientWidth > 2 : true,
          bodyText: document.body.innerText,
        };
      });
      assert.equal(mobileMetrics.otherInHero, true, `Expected Other Tax inside mobile hero at ${width}px`);
      assert.equal(mobileMetrics.overflow, 0, `Unexpected horizontal overflow at ${width}px`);
      assert.equal(mobileMetrics.payText, 'Pay income tax', `Expected R07 EN hero CTA at ${width}px`);
      assert.equal(mobileMetrics.otherText, 'Other Tax', `Expected Other Tax preserved at ${width}px`);
      assert.equal(mobileMetrics.payOverflow, false, `Pay Income Tax CTA clipped/overflowed at ${width}px`);
      assert.equal(mobileMetrics.otherOverflow, false, `Other Tax CTA clipped/overflowed at ${width}px`);
      assert.equal(/Home 3|Original Home|মূল পাতা/.test(mobileMetrics.bodyText), false);
    }
    await toggleHomeMobileLang(page);
    await page.waitForTimeout(80);
    const bnHeroMetrics = await page.evaluate(() => {
      const payEl = document.querySelector('[data-testid="home2-pay"]');
      const otherEl = document.querySelector('[data-testid="home2-other"]');
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        payText: payEl?.textContent?.trim() || '',
        otherText: otherEl?.textContent?.trim() || '',
        payOverflow: payEl ? payEl.scrollWidth - payEl.clientWidth > 2 : true,
        otherOverflow: otherEl ? otherEl.scrollWidth - otherEl.clientWidth > 2 : true,
      };
    });
    assert.equal(bnHeroMetrics.overflow, 0);
    assert.equal(bnHeroMetrics.payText, 'আয়কর পরিশোধ করুন');
    assert.equal(bnHeroMetrics.otherText, 'অন্যান্য কর');
    assert.equal(bnHeroMetrics.payOverflow, false);
    assert.equal(bnHeroMetrics.otherOverflow, false);
    await toggleHomeMobileLang(page);

    // R07 hero CTA navigates cleanly to All Tax Payments chooser (/all-taxes) and Other Tax opens dialog
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByTestId('home2-other').click();
    await page.locator('[aria-labelledby="home2-other-tax-dialog-title"]').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.getByTestId('home2-pay').click();
    await page.waitForURL('**/all-taxes');
    await page.locator('#shared-pay-tax-modal').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');

    // Signed-in Tax Certificates -> /certificates; then sign out -> test VerifyRecordDialog reset & returnTo
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Tax Certificates/i }).click();
    await page.waitForURL('**/certificates');
    await page.getByTestId('tax-credit-certificates-section').waitFor({ state: 'visible' });

    await page.getByTestId('rail-logout-btn').click();
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });

    await page.getByRole('button', { name: /Tax certificates/i }).click();
    const verifyDialog = page.locator('[role="dialog"][aria-labelledby="home2-verify-dialog-title"]');
    await verifyDialog.waitFor({ state: 'visible' });
    await verifyDialog.getByTestId('verify-modal-reference').fill('BAD@REF');
    await verifyDialog.getByTestId('verify-modal-mobile').fill('01700000000');
    await verifyDialog.getByRole('button', { name: /Search records/i }).click();
    await verifyDialog.getByTestId('receipt-session-only-notice').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await verifyDialog.waitFor({ state: 'hidden' });

    // Reopen VerifyRecordDialog via Tax certificates (signed-out) -> inputs reset + Go to Login targets /login?returnTo=/certificates
    await page.getByRole('button', { name: /Tax certificates/i }).click();
    await verifyDialog.waitFor({ state: 'visible' });
    assert.match(await verifyDialog.locator('#home2-verify-dialog-title').innerText(), /Tax certificates/);
    assert.equal(await verifyDialog.getByTestId('verify-modal-reference').inputValue(), '');
    assert.equal(await verifyDialog.getByTestId('verify-modal-mobile').inputValue(), '');
    await verifyDialog.getByRole('button', { name: /Go to Login/i }).click();
    await page.waitForURL('**/login?returnTo=/certificates');

    await page.goto(`${baseUrl}/guides?guide=bad-guide-id`, { waitUntil: 'networkidle' });
    await page.getByTestId('invalid-guide-notice').waitFor({ state: 'visible' });
    await page.getByTestId('user-guide-detail-all-tax-payments').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('user-guide-detail-all-tax-payments').innerText(), /Updated 2026-11-29.*v2026\.11-r1/);
    await page.getByTestId('invalid-guide-notice').getByRole('button', { name: /View Default Guide/i }).click();
    await page.getByTestId('invalid-guide-notice').waitFor({ state: 'detached', timeout: 3000 });
    assert.match(await page.getByTestId('user-guide-detail-all-tax-payments').innerText(), /Updated 2026-11-29.*v2026\.11-r1/);
    await page.getByTestId('guide-nav-gift-tax').click();
    await page.getByTestId('user-guide-detail-gift-tax').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('user-guide-detail-gift-tax').innerText(), /Updated 2026-11-29.*v2026\.11-r1/);
    await page.reload({ waitUntil: 'networkidle' });
    assert.match(await page.getByTestId('user-guide-detail-gift-tax').innerText(), /Updated 2026-11-29.*v2026\.11-r1/);
    consumerProofs['US-140-T03'] = {
      status: 'PASS',
      scenarioId: 'B10-home2-guidance-mobile-backdrop',
      verifiedClauses: [
        'invalid_guide_notice_recovery_preserves_published_version_and_date',
        'guide_navigation_retains_published_metadata_2026_11_29_v2026_11_r1',
      ],
      detail: 'Verified guest /guides?guide=bad-guide-id -> View Default Guide -> Gift Tax guide navigation preserves published 2026-11-29 v2026.11-r1 metadata locally (Office CMS conflict/publish remains external)',
    };

    // F-140-T03: Full guest FAQ sequence: no-match search -> empty state -> Reset -> full catalogue restored -> expand/collapse -> guest service link navigation
    await page.goto(`${baseUrl}/faq`, { waitUntil: 'networkidle' });
    const faqSearchInput = page.getByLabel(/Search FAQ & Glossary/i);
    await faqSearchInput.fill('nonexistent-faq-query-rev29');
    await page.getByText(/No matching FAQ or glossary terms/i).waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-testid="faq-item-faq-guest-access"]').count(), 0, 'F-140-T03: unmatched search must filter out catalogue items');
    await page.getByTestId('faq-reset-btn').click();
    assert.equal(await faqSearchInput.inputValue(), '', 'F-140-T03: Reset must clear search input');
    await page.getByText(/No matching FAQ or glossary terms/i).waitFor({ state: 'detached', timeout: 3000 });
    const firstFaqBtn = page.locator('[data-testid="faq-item-faq-guest-access"] button').first();
    await firstFaqBtn.waitFor({ state: 'visible' });
    assert.equal(await firstFaqBtn.getAttribute('aria-expanded'), 'true');
    await firstFaqBtn.click();
    assert.equal(await firstFaqBtn.getAttribute('aria-expanded'), 'false');
    await firstFaqBtn.click();
    assert.equal(await firstFaqBtn.getAttribute('aria-expanded'), 'true');
    await page.locator('#faq-panel-faq-guest-access a[href*="/all-taxes"]').click();
    await page.waitForURL('**/all-taxes');
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    consumerProofs['F-140-T03'] = {
      status: 'PASS',
      scenarioId: 'B10-home2-guidance-mobile-backdrop',
      verifiedClauses: [
        'guest_faq_no_match_search_empty_state',
        'guest_faq_reset_restores_full_catalogue',
        'guest_faq_recovered_item_expand_collapse',
        'guest_faq_service_link_navigation',
      ],
      detail: 'Verified guest /faq no-match search -> Reset -> restored catalogue -> expand/collapse toggle -> guest service navigation to /all-taxes without sign-in',
    };

    await page.goto(`${baseUrl}/security`, { waitUntil: 'networkidle' });
    await page.getByTestId('legal-document-security').waitFor({ state: 'visible' });
    await page.goto(`${baseUrl}/legal`, { waitUntil: 'networkidle' });
    await page.getByTestId('legal-document-legal').waitFor({ state: 'visible' });
    // Rev16 F-141-T03 real browser proof: external NBR resource links enforce target="_blank" + noopener noreferrer and back navigation restores /resources cleanly
    await page.goto(`${baseUrl}/resources`, { waitUntil: 'networkidle' });
    const nbrResourceLinks = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="https://nbr.gov.bd"]')].map((a) => ({
        href: a.getAttribute('href'),
        target: a.getAttribute('target'),
        rel: a.getAttribute('rel') || '',
      }))
    );
    assert.ok(nbrResourceLinks.length > 0, '/resources must expose verified external NBR portal link');
    for (const link of nbrResourceLinks) {
      assert.equal(link.target, '_blank', 'External NBR link must open in new tab');
      assert.match(link.rel, /noopener/i, 'External NBR link must include noopener');
      assert.match(link.rel, /noreferrer/i, 'External NBR link must include noreferrer');
    }
    await page.goto(`${baseUrl}/guides`, { waitUntil: 'networkidle' });
    await page.goBack({ waitUntil: 'networkidle' });
    assert.equal(new URL(page.url()).pathname, '/resources', 'Browser back from /guides must restore /resources cleanly');

    await page.goto(`${baseUrl}/missing-path-check`, { waitUntil: 'networkidle' });
    await page.getByTestId('route-not-found').waitFor({ state: 'visible' });
    await page.getByRole('link', { name: /Home Portal|হোম পেজ/i }).click();
    await page.waitForURL(`${baseUrl}/`);
    await page.getByTestId('home2-reference').waitFor({ state: 'visible' });

    const browserInstance = page.context().browser();
    if (browserInstance) {
      const directCtx = await browserInstance.newContext();
      const directNotFoundPage = await directCtx.newPage();
      try {
        await directNotFoundPage.goto(`${baseUrl}/missing-path-direct`, { waitUntil: 'networkidle' });
        await directNotFoundPage.getByTestId('route-not-found').waitFor({ state: 'visible' });
        await directNotFoundPage.getByRole('button', { name: /Go Back|পেছনে যান/i }).click();
        await directNotFoundPage.waitForURL(`${baseUrl}/`);
        await directNotFoundPage.getByTestId('home2-reference').waitFor({ state: 'visible' });
      } finally {
        await directCtx.close();
      }
    }

    // PR #1171: Signed-out inner page navbar & footer brand links navigate to Homepage 2
    await page.goto(`${baseUrl}/support`, { waitUntil: 'networkidle' });
    await page.getByTestId('navbar-brand-link').click();
    await page.waitForURL(`${baseUrl}/`);
    await page.getByTestId('home2-reference').waitFor({ state: 'visible' });

    await page.goto(`${baseUrl}/support`, { waitUntil: 'networkidle' });
    await page.getByTestId('footer-brand-link').click();
    await page.waitForURL(`${baseUrl}/`);
    await page.getByTestId('home2-reference').waitFor({ state: 'visible' });

    // Home 2 desktop & mobile header/footer logos keep canonical Homepage 2
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByTestId('home2-dual-logo').click();
    assert.equal(new URL(page.url()).pathname, '/');
    await page.getByTestId('home2-footer-logo').click();
    assert.equal(new URL(page.url()).pathname, '/');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('home2-dual-logo').click();
    assert.equal(new URL(page.url()).pathname, '/');
    await page.getByTestId('home2-footer-logo').click();
    assert.equal(new URL(page.url()).pathname, '/');
    await page.setViewportSize({ width: 1280, height: 900 });

    // Signed-in inner page navbar/footer brand links also return to Homepage 2 (not Dashboard / Home 1)
    await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
    await selectDemoAccount(page, 'user1', /user1.*882349102384/i);
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
    await submitValidOtp(page, '123456');
    await page.waitForURL('**/dashboard');
    for (let i = 0; i < 6; i += 1) {
      const dlg = page.locator('#first-login-notice-dialog');
      if (i === 0) await dlg.waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
      if (!(await dlg.isVisible().catch(() => false))) break;
      await dlg.getByRole('button', { name: /Acknowledge|Close notification/i }).first().click();
      await page.waitForTimeout(120);
    }
    await page.locator('#first-login-notice-dialog').waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
    await page.getByTestId('taxpayer-rail-brand').click();
    await page.waitForURL(`${baseUrl}/`);
    await page.getByTestId('home2-reference').waitFor({ state: 'visible' });

    await page.goto(`${baseUrl}/guides`, { waitUntil: 'networkidle' });
    await page.getByTestId('footer-brand-link').click();
    await page.waitForURL(`${baseUrl}/`);
    await page.getByTestId('home2-reference').waitFor({ state: 'visible' });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('home2-dual-logo').click();
    assert.equal(new URL(page.url()).pathname, '/');
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });
    const unifiedTable = page.getByTestId('history-unified-table');
    await unifiedTable.waitFor({ state: 'visible' });
    assert.equal(await unifiedTable.locator('table').count(), 1, 'A07 mobile /history must render unified <table>');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'A07 mobile /history must avoid page-level horizontal overflow');
    const unifiedPager = page.getByTestId('history-unified-table-pagination');
    await unifiedPager.waitFor({ state: 'visible' });
    await unifiedPager.getByRole('combobox').click();
    await page.getByRole('option', { name: '25', exact: true }).click();
    assert.equal((await unifiedPager.getByRole('combobox').innerText()).trim(), '25');
    await unifiedPager.getByRole('combobox').click();
    await page.getByRole('option', { name: '5', exact: true }).click();
    assert.equal((await unifiedPager.getByRole('combobox').innerText()).trim(), '5');
    await unifiedPager.getByRole('combobox').click();
    await page.getByRole('option', { name: '10', exact: true }).click();
    assert.equal((await unifiedPager.getByRole('combobox').innerText()).trim(), '10');
    // Verify Details modal opens cleanly from unified table row at 390px
    await unifiedTable.locator('tbody tr').first().getByRole('button').first().click();
    await page.getByRole('dialog').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    // Verify Activity and Beneficiaries unified tables on 390px with zero page overflow
    await page.getByTestId('history-tab-activity').click();
    await page.getByTestId('unified-activity-table').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('unified-activity-table').locator('table').count(), 1, 'Mobile Activity must render unified <table>');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'Mobile Activity must avoid page-level horizontal overflow');
    await page.goto(`${baseUrl}/beneficiaries`, { waitUntil: 'networkidle' });
    await page.getByTestId('beneficiaries-unified-table').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('beneficiaries-unified-table').locator('table').count(), 1, 'Mobile Beneficiaries must render unified <table>');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'Mobile Beneficiaries must avoid page-level horizontal overflow');

    // Verify real HomePage inert modal backdrop renders behind /all-taxes, /travel-tax, /gift-tax, and /login across desktop and mobile
    for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      for (const modalRoute of ['/all-taxes', '/travel-tax', '/gift-tax', '/login']) {
        await page.goto(`${baseUrl}${modalRoute}`, { waitUntil: 'networkidle' });
        const backdrop = page.getByTestId('home2-modal-backdrop');
        await backdrop.waitFor({ state: 'visible' });
        assert.equal(await backdrop.getAttribute('aria-hidden'), 'true', `${modalRoute} backdrop must set aria-hidden="true"`);
        assert.equal(await backdrop.evaluate((el) => el.hasAttribute('inert')), true, `${modalRoute} backdrop must be inert`);
        await backdrop.getByTestId('home2-root').waitFor({ state: 'visible' });
        await backdrop.getByTestId('home2-reference').waitFor({ state: 'visible' });
        const mainCount = await page.locator('main').count();
        assert.equal(mainCount, 1, `${modalRoute} (${vp.width}px) must expose exactly one <main> landmark`);
      }
    }
    return {
      detail: 'Verified Public Guidance (F-140-T03, US-140-T03), Home2 V1 parity, VerifyRecordDialog, mobile pagination, and inert Home2 modal backdrop',
      observedAssertions: ['home2_v1_branding_and_help_threshold', 'verify_record_dialog_reset_and_return_to', 'us140_t03_guest_guide_metadata_recovery', 'f140_t03_guest_faq_search_reset_expand_nav', 'mobile_unified_tables_and_inert_backdrop'],
    };
    }, { requires: ['B09-account-isolation-notice-deferral'] });

    await runScenario('B11-a03-other-tax-otp-v1-delta', async () => {
    // A03.2/A03.4/A03.5/A03.6/A03.7 + V1 1fd46c4b post-logout private-route denial + V1 PR #1196 Gift Tax delta parity
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' });
    const preLogoutBtn = page.locator('#citizen-login-modal').getByRole('button', { name: /Logout/i });
    if (await preLogoutBtn.isVisible().catch(() => false)) {
      await preLogoutBtn.click();
    }
    await page.getByRole('button', { name: /^(Login|লগইন)$/i }).waitFor({ state: 'visible' });
    // V1 1fd46c4b: After logout, private routes deny access with empty auth state and zero leaked user data
    await page.goto(`${baseUrl}/profile`, { waitUntil: 'networkidle' });
    await page.getByTestId('profile-auth-gate').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-testid^="profile-field-"]').count(), 0);
    assert.equal(await page.getByText('882349102384', { exact: false }).count(), 0);
    await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
    assert.equal(await page.getByTestId('taxpayer-reference-rail').count(), 0);
    assert.equal(await page.getByText('882349102384', { exact: false }).count(), 0);

    await page.goto(`${baseUrl}/?contract=other_tax`, { waitUntil: 'networkidle' });
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    // Responsive modal geometry check across 320, 375, 390, 430, 768, 1280px with zero horizontal overflow or dialog clipping
    for (const width of [320, 375, 390, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const geom = await page.evaluate(() => {
        const vw = window.innerWidth;
        const docOverflow = document.documentElement.scrollWidth > vw;
        const dlg = document.querySelector('[role="dialog"]');
        const rect = dlg ? dlg.getBoundingClientRect() : null;
        return { docOverflow, clipped: Boolean(rect && (rect.left < -1 || rect.right > vw + 1)) };
      });
      assert.equal(geom.docOverflow, false, `OtherTaxAccessDialog overflow at ${width}px`);
      assert.equal(geom.clipped, false, `OtherTaxAccessDialog clipped at ${width}px`);
    }
    await page.setViewportSize({ width: 1280, height: 900 });

    // Embedded OTP invalid retry, resend cooldown, and Escape cancel mid-OTP must leave user signed out
    await page.getByTestId('payment-access-step').getByLabel(/TIN or User ID|User ID/i).fill('user2');
    await page.getByTestId('payment-access-step').getByLabel(/^Password/i).fill('user2');
    await page.getByTestId('payment-access-login-btn').click();
    await page.getByTestId('payment-access-step').getByLabel(/One-Time Password|OTP|Demo one-time code/i).waitFor({ state: 'visible' });
    await page.getByTestId('payment-access-step').getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill('000000');
    await page.getByTestId('payment-access-login-btn').click();
    await page.getByRole('alert').filter({ hasText: /Incorrect OTP code/i }).waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Resend OTP/i }).click();
    await page.getByTestId('otp-resent-status').waitFor({ state: 'visible' });
    assert.equal(await page.getByRole('button', { name: /^\d+s$/ }).isDisabled(), true);
    await page.keyboard.press('Escape');
    assert.notEqual(await page.evaluate(() => localStorage.getItem('sohojkor_auth')), 'true', 'Canceling mid-OTP must keep user signed out');

    // Embedded login inside OtherTaxAccessDialog as user2 -> opens OtherTaxDialog -> Gift Tax isolates user2 (not user1)
    await page.getByTestId('home2-other').click();
    await page.getByTestId('payment-access-step').waitFor({ state: 'visible' });
    await page.getByTestId('payment-access-step').getByLabel(/TIN or User ID|User ID/i).fill('user2');
    await page.getByTestId('payment-access-step').getByLabel(/^Password/i).fill('user2');
    await page.getByTestId('payment-access-login-btn').click();
    await page.getByTestId('payment-access-step').getByLabel(/One-Time Password|OTP|Demo one-time code/i).fill('123456');
    await page.getByTestId('payment-access-login-btn').click();
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Gift Tax/i }).click();
    await page.waitForURL('**/gift-tax');
    await page.getByTestId('gift-donor-confirmed').waitFor({ state: 'visible' });
    const u2ModalText = await page.locator('#shared-pay-tax-modal').innerText();
    assert.match(u2ModalText, /112\*{9}/, 'Signed-in user2 Gift Tax must bind to user2 TIN');
    assert.doesNotMatch(u2ModalText, /882\*{9}/, 'Signed-in user2 Gift Tax must not leak user1 TIN');
    // V1 PR #1196: Gift Tax masks selected donor name in Stage 1, omits duplicate AY in Stage 2 editor, and dynamically recomputes AY in desktop + mobile summary
    const donorMaskedText = (await page.getByTestId('gift-confirmed-name-donor').innerText()).trim();
    assert.match(donorMaskedText, /^T\*+ C\*+$/, 'Gift Tax Stage 1 must mask confirmed donor name');
    assert.doesNotMatch(donorMaskedText, /Tasnim Chowdhury/, 'Gift Tax Stage 1 must not show unmasked donor name');
    await page.getByRole('combobox', { name: /Relationship/i }).click();
    await page.getByRole('option', { name: /^Mother$/i }).click();
    await page.getByTestId('gift-donee-tin-input').fill('992384102938');
    await page.getByRole('button', { name: /Search Donee TIN/i }).click();
    await page.getByTestId('gift-add-donee-btn').click();
    await page.getByTestId('gift-donee-confirmed').waitFor({ state: 'visible' });
    await page.getByTestId('gift-stage1-next-btn').click();
    await page.getByTestId('gift-stage-2').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('gift-stage2-ay-badge').count(), 0, 'Gift Tax Stage 2 editor must not duplicate Assessment Year');
    const u2GiftDateGroup = page.locator('[data-testid="gift-stage-2"] [role="group"]').first();
    await u2GiftDateGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('30062026');
    assert.match(await page.getByTestId('gift-details-assessment-year').innerText(), /2026-27/);
    await u2GiftDateGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('01072026');
    assert.match(await page.getByTestId('gift-details-assessment-year').innerText(), /2027-28/);
    // Verify the mobile disclosure and preserve the exact detailed AY and amount assertions.
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileGiftDisclosure = page.getByTestId('mobile-summary-disclosure');
    const mobileGiftToggle = page.getByTestId('mobile-summary-toggle');
    const collapsedGiftTotal = page.getByTestId('progressive-mobile-summary-total');
    const mobileGiftAy = page.getByTestId('gift-details-assessment-year');
    await mobileGiftToggle.waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('progressive-modal-summary-rail').count(), 0);
    assert.equal(await mobileGiftDisclosure.count(), 1);
    assert.equal(await mobileGiftDisclosure.evaluate(el => el.open), false);
    assert.match(await mobileGiftToggle.innerText(), /2027-28/);
    await collapsedGiftTotal.waitFor({ state: 'visible' });
    assert.equal(await mobileGiftAy.isVisible(), false);
    await mobileGiftToggle.click();
    assert.equal(await mobileGiftDisclosure.evaluate(el => el.open), true);
    await mobileGiftAy.waitFor({ state: 'visible' });
    await mobileGiftAy.scrollIntoViewIfNeeded();
    assert.equal(await mobileGiftAy.count(), 1);
    assert.equal((await mobileGiftAy.innerText()).trim(), '2027-28');
    assert.equal(await mobileGiftAy.evaluate((el) => el.tagName), 'OUTPUT');
    await u2GiftDateGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('30062026');
    assert.equal((await mobileGiftAy.innerText()).trim(), '2026-27');
    assert.match(await mobileGiftToggle.innerText(), /2026-27/);
    await u2GiftDateGroup.locator('[role="spinbutton"]').first().click();
    await page.keyboard.type('01072026');
    assert.equal((await mobileGiftAy.innerText()).trim(), '2027-28');
    await page.getByTestId('gift-amount-input').fill('18000');
    const mobileGiftTotal = page.getByTestId('progressive-summary-total');
    await mobileGiftTotal.waitFor({ state: 'visible' });
    assert.equal(await mobileGiftTotal.count(), 1);
    assert.equal((await mobileGiftTotal.innerText()).trim(), '৳ 0');
    assert.equal((await collapsedGiftTotal.innerText()).trim(), '৳ 0');
    assert.match(await mobileGiftToggle.innerText(), /2027-28/);
    await mobileGiftToggle.click();
    assert.equal(await mobileGiftDisclosure.evaluate(el => el.open), false);
    assert.equal(await mobileGiftAy.isVisible(), false);
    assert.equal((await collapsedGiftTotal.innerText()).trim(), '৳ 0');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByTestId('progressive-modal-summary-rail').waitFor({ state: 'visible' });
    assert.equal(await mobileGiftDisclosure.count(), 0);
    assert.equal(await mobileGiftAy.count(), 1);
    assert.equal((await mobileGiftAy.innerText()).trim(), '2027-28');
    return {
      detail: 'Verified harness, 6 payment journeys, OTP isolation, V1 PR #1196 delta parity, and disconnected demo runtime checks',
      observedAssertions: ['other_tax_entry_and_otp_isolation', 'v1_pr1196_gift_and_mobile_disclosure_parity', 'disconnected_demo_runtime_isolation'],
    };
    });

    await runScenario('A01-tokens-contrast', async () => {
      await ensureSignedInDashboard();
      const primaryBtnLoc = page.getByTestId('taxpayer-rail-pay-trigger');
      await primaryBtnLoc.waitFor({ state: 'visible' });
      const a01Normal = await primaryBtnLoc.evaluate((btn) => {
        const rootStyle = getComputedStyle(document.documentElement);
        const btnStyle = getComputedStyle(btn);
        return {
          primaryVar: rootStyle.getPropertyValue('--color-taxpay-primary').trim().toUpperCase(),
          hoverVar: rootStyle.getPropertyValue('--color-taxpay-primary-hover').trim().toUpperCase(),
          activeVar: rootStyle.getPropertyValue('--color-taxpay-primary-active').trim().toUpperCase(),
          refFocusVar: rootStyle.getPropertyValue('--reference-focus').trim().toUpperCase(),
          controlFocusVar: rootStyle.getPropertyValue('--sobaike-control-focus').trim().toUpperCase(),
          btnBg: btnStyle.backgroundColor,
          btnColor: btnStyle.color,
          mains: document.querySelectorAll('main').length,
          headers: document.querySelectorAll('header').length,
          rails: document.querySelectorAll('[data-testid="taxpayer-reference-rail"]').length,
          footers: document.querySelectorAll('footer').length,
          rootFontPx: parseFloat(rootStyle.fontSize),
          bodyFont: getComputedStyle(document.body).fontFamily,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      assert.equal(a01Normal.primaryVar, '#2C5EAD');
      assert.equal(a01Normal.hoverVar, '#1E4484');
      assert.equal(a01Normal.activeVar, '#1B427D');
      assert.equal(a01Normal.refFocusVar, '#5CA8D8');
      assert.equal(a01Normal.controlFocusVar, '#3A7CA5');
      assert.equal(a01Normal.btnBg, 'rgb(44, 94, 173)');
      assert.equal(a01Normal.btnColor, 'rgb(255, 255, 255)');
      assert.equal(a01Normal.mains, 1, 'A02 desktop workspace must render exactly 1 <main>');
      assert.equal(a01Normal.headers, 0, 'A02 desktop left-rail workspace must not render a duplicate top <header>');
      assert.equal(a01Normal.rails, 1, 'A02 desktop workspace must render fixed V1 left rail');
      assert.equal(a01Normal.footers, 0, 'A02 desktop left-rail workspace must omit public Footer');
      assert.equal(a01Normal.overflow, false, 'A02 inner shell must not overflow horizontally at 1280px');
      assert.equal(a01Normal.rootFontPx, 16, 'A06 root base font size must be 16px');
      assert.match(a01Normal.bodyFont, /Poppins/);
      assert.match(a01Normal.bodyFont, /Noto Sans Bengali/);

      await primaryBtnLoc.hover();
      await page.waitForFunction(
        () => {
          const el = document.querySelector('[data-testid="taxpayer-rail-pay-trigger"]');
          return Boolean(el && getComputedStyle(el).backgroundColor === 'rgb(30, 68, 132)');
        },
        { timeout: 3000 }
      );
      return {
        detail: 'Verified canonical #2C5EAD/#1E4484/#1B427D/#5CA8D8/#3A7CA5 tokens and V1 left-rail workspace',
        observedAssertions: ['css_token_contrast_palette', 'hover_color_and_poppins_noto_fonts', 'left_rail_single_main_landmark'],
      };
    });

    await runScenario('A02-A06-inner-shell-320-1280', async () => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await ensureSignedInDashboard();
      assert.deepEqual(await collectTypographyViolations(page), [], 'A06 dashboard must have zero unauthorized sub-14px text or inputs');

      // Signed-in /dashboard -> left-rail Pay tax menu -> /all-taxes, Escape returns to originating workspace cleanly
      await page.getByTestId('taxpayer-rail-pay-trigger').click();
      await page.getByTestId('rail-pay-option-income-tax').click();
      await page.waitForURL('**/all-taxes');
      await page.locator('#shared-pay-tax-modal').waitFor({ state: 'visible' });
      assert.equal(await page.locator('main').count(), 1, 'Signed-in modal route must expose single <main>');
      await page.keyboard.press('Escape');
      await page.locator('#shared-pay-tax-modal').waitFor({ state: 'hidden', timeout: 3000 });
      await page.waitForURL('**/dashboard');

      // Verify signed-in /guides PublicHomeHeader at 1024px EN/BN + Profile menu handoff to /dashboard
      await page.setViewportSize({ width: 1024, height: 800 });
      await page.goto(`${baseUrl}/guides`, { waitUntil: 'networkidle' });
      for (const langLabel of ['EN', 'BN']) {
        const pubCheck = await page.evaluate(() => {
          const header = document.querySelector('[data-testid="public-home-header"]');
          const links = header ? [...header.querySelectorAll('nav a')] : [];
          const rows = new Set(links.map((el) => Math.round(el.getBoundingClientRect().top / 6))).size;
          return {
            hasHeader: Boolean(header),
            linkCount: links.length,
            rows,
            overflow: document.documentElement.scrollWidth > window.innerWidth,
          };
        });
        assert.equal(pubCheck.hasHeader, true, `PublicHomeHeader (${langLabel}) must render on /guides`);
        assert.equal(pubCheck.linkCount, 2, `PublicHomeHeader (${langLabel}) must render Home + User guide links`);
        assert.equal(pubCheck.rows, 1, `PublicHomeHeader (${langLabel}) nav must stay single-row at 1024px`);
        assert.equal(pubCheck.overflow, false, `/guides (${langLabel}) must not overflow at 1024px`);
        if (langLabel === 'EN') await page.getByTestId('navbar-lang-switch').click();
      }
      await page.getByTestId('navbar-lang-switch').click();
      await page.getByTestId('public-profile-menu-trigger').click();
      await page.getByTestId('public-profile-dashboard').click();
      await page.waitForURL('**/dashboard');

      // Retired /home-3 canonicalizes cleanly to /
      await page.goto(`${baseUrl}/home-3`, { waitUntil: 'networkidle' });
      await page.getByTestId('home2-root').waitFor({ state: 'visible' });
      assert.equal(new URL(page.url()).pathname, '/');
      await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });

      const innerRoutes = ['/dashboard', '/certificates', '/drafts', '/history', '/profile', '/login', '/all-taxes', '/travel-tax', '/gift-tax'];
      for (const vp of [{ width: 320, height: 844 }, { width: 1280, height: 900 }]) {
        await page.setViewportSize(vp);
        for (const innerRoute of innerRoutes) {
          await page.goto(`${baseUrl}${innerRoute}`, { waitUntil: 'networkidle' });
          for (let i = 0; i < 5; i += 1) {
            const dlg = page.locator('#first-login-notice-dialog');
            if (!(await dlg.isVisible().catch(() => false))) break;
            await dlg.getByRole('button', { name: /Acknowledge|Close notification/i }).first().click();
          }
          const metrics = await page.evaluate(() => {
            const vw = window.innerWidth;
            const overflow = document.documentElement.scrollWidth > vw;
            const clippedList = [...document.querySelectorAll('button, a, h1, h2')].filter((el) => {
              const st = getComputedStyle(el);
              if (st.display === 'none' || st.visibility === 'hidden' || el.closest('[inert]')) return false;
              if (vw < 1024 && el.closest('.MuiTableContainer-root')) return false;
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && (r.left < -1 || r.right > vw + 1);
            }).map((el) => `${el.tagName}:${el.getAttribute('data-testid') || el.className}:${Math.round(el.getBoundingClientRect().left)}..${Math.round(el.getBoundingClientRect().right)}/${vw}`);
            return { overflow, clippedBtns: clippedList.length, clippedList, mains: document.querySelectorAll('main').length };
          });
          assert.equal(metrics.overflow, false, `A02 ${innerRoute} must not overflow at ${vp.width}px`);
          assert.equal(metrics.clippedBtns, 0, `A02 ${innerRoute} controls must not clip at ${vp.width}px: ${JSON.stringify(metrics.clippedList)}`);
          assert.equal(metrics.mains, 1, `A02 ${innerRoute} (${vp.width}px) must expose single <main>`);
          const routeSub14 = await collectTypographyViolations(page);
          assert.deepEqual(routeSub14, [], `A06 ${innerRoute} at ${vp.width}px must have zero unauthorized sub-14px text/controls`);
        }
      }

      // Verify V1 desktop left rail at 901, 1024, 1440, 1536 (EN & BN) + mobile <=900 header/dock/menu dialog
      await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      for (const width of [901, 1024, 1440, 1536]) {
        await page.setViewportSize({ width, height: 900 });
        for (const langLabel of ['EN', 'BN']) {
          const railCheck = await page.evaluate(() => {
            const rail = document.querySelector('[data-testid="taxpayer-reference-rail"]');
            const main = document.querySelector('main');
            const links = rail ? [...rail.querySelectorAll('nav button')] : [];
            return {
              railW: rail ? Math.round(rail.getBoundingClientRect().width) : 0,
              mainLeft: main ? Math.round(main.getBoundingClientRect().left) : 0,
              linkCount: links.length,
              overflow: document.documentElement.scrollWidth > window.innerWidth,
            };
          });
          assert.equal(railCheck.linkCount, 6, `Left rail (${langLabel} ${width}px) must have 6 primary links`);
          assert.equal(railCheck.mainLeft, railCheck.railW, `Main offset must equal rail width at ${width}px`);
          assert.equal(railCheck.overflow, false, `Workspace (${langLabel} ${width}px) must not overflow horizontally`);
          if (langLabel === 'EN') await page.getByTestId('rail-lang-switch').click();
        }
        await page.getByTestId('rail-lang-switch').click();
      }

      // Verify mobile <=900px header, bottom dock, Services & menu dialog, and Dark+BN at 320px
      for (const width of [900, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const mob = await page.evaluate(() => ({
          header: Boolean(document.querySelector('[data-testid="citizen-mobile-header"]')),
          dockCount: document.querySelectorAll('[data-testid="citizen-mobile-bottom-nav"] a, [data-testid="citizen-mobile-bottom-nav"] button').length,
          rail: document.querySelectorAll('[data-testid="taxpayer-reference-rail"]').length,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
        }));
        assert.equal(mob.header, true, `Mobile header must render at ${width}px`);
        assert.equal(mob.dockCount, 4, `Mobile bottom dock must render 4 items (3 pill tabs + Pay tax CTA) at ${width}px`);
        assert.equal(mob.rail, 0, `Desktop rail must unmount <=900px (${width}px)`);
        assert.equal(mob.overflow, false, `Mobile workspace must not overflow at ${width}px`);
      }

      await setThemeMode(page, 'dark');
      await page.getByTestId('citizen-mobile-menu-trigger').click();
      await page.getByTestId('citizen-menu-dialog').waitFor({ state: 'visible' });
      await page.getByTestId('mobile-menu-lang-switch').click();
      await page.getByTestId('citizen-menu-close').click();
      assert.deepEqual(await collectTypographyViolations(page), [], 'A06 dark+BN dashboard at 320px must have zero sub-14px text/controls');
      await page.getByTestId('citizen-mobile-menu-trigger').click();
      await page.getByTestId('mobile-menu-lang-switch').click();
      await page.getByTestId('citizen-menu-close').click();
      await setThemeMode(page, 'light');
      // Rev16 F-122-T02 / F-123-T03 real browser proof: mobile dock geometry stays inside viewport and CitizenMenuDialog Escape returns focus to trigger
      await page.setViewportSize({ width: 390, height: 844 });
      const dockGeom = await page.evaluate(() => {
        const dock = document.querySelector('[data-testid="citizen-mobile-bottom-nav"]');
        if (!dock) return null;
        const r = dock.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, vw: window.innerWidth, vh: window.innerHeight };
      });
      assert.ok(dockGeom, 'Mobile bottom dock must be mounted at 390x844');
      assert.ok(dockGeom.left >= -1 && dockGeom.right <= dockGeom.vw + 1 && dockGeom.top >= 0 && dockGeom.bottom <= dockGeom.vh + 1, `Mobile dock must stay within viewport bounds: ${JSON.stringify(dockGeom)}`);
      const mobileMenuTrigger = page.getByTestId('citizen-mobile-menu-trigger');
      await mobileMenuTrigger.focus();
      await mobileMenuTrigger.click();
      await page.getByTestId('citizen-menu-dialog').waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await page.getByTestId('citizen-menu-dialog').waitFor({ state: 'hidden', timeout: 3000 });
      await assertFocusRestored(page, mobileMenuTrigger, 'CitizenMenuDialog Escape focus return');
      // Rapid reopen/close cycle leaves zero leftover [inert] backdrops
      await mobileMenuTrigger.click();
      await page.getByTestId('citizen-menu-dialog').waitFor({ state: 'visible' });
      await page.getByTestId('citizen-menu-close').click();
      await page.getByTestId('citizen-menu-dialog').waitFor({ state: 'hidden', timeout: 3000 });
      assert.equal(await page.locator('[inert]').count(), 0, 'Rapid CitizenMenuDialog close must leave zero leftover [inert] nodes');

      // Rev16 F-122-T03 real browser proof: resizing across desktop/mobile breakpoint preserves entered form input
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`${baseUrl}/travel-tax`, { waitUntil: 'networkidle' });
      await page.getByTestId('travel-stage-1').waitFor({ state: 'visible' });
      const resizePassportInput = page.getByRole('combobox', { name: /Passport Number/i });
      await resizePassportInput.fill('TEST123456');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(80);
      assert.equal(await resizePassportInput.inputValue(), 'TEST123456', 'Form input must survive desktop->mobile breakpoint switch');
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.waitForTimeout(80);
      assert.equal(await resizePassportInput.inputValue(), 'TEST123456', 'Form input must survive mobile->desktop breakpoint switch');

      await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      return {
        detail: 'Verified V1 left rail (901-1536px), mobile header/dock/dialog (320-900px), PublicHomeHeader, modal origins, resize preservation, focus return, EN/BN/Light/Dark & strict typography',
        observedAssertions: ['desktop_rail_and_mobile_dock_geometry', 'menu_dialog_escape_focus_return_no_inert', 'breakpoint_resize_preserves_input', 'strict_sub14_typography_audit_320_1280'],
      };
    });

    await runScenario('A10-Home2-copy-A06', async () => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      await page.getByTestId('home2-root').waitFor({ state: 'visible' });
      const home2Shell = await page.evaluate(() => ({
        mains: document.querySelectorAll('main').length,
        headers: document.querySelectorAll('header[role="banner"]').length,
        footers: document.querySelectorAll('footer[role="contentinfo"]').length,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      }));
      assert.equal(home2Shell.mains, 1);
      assert.equal(home2Shell.headers, 1);
      assert.equal(home2Shell.footers, 1);
      assert.equal(home2Shell.overflow, false);

      const home2Copy = await page.getByTestId('home2-root').innerText();
      assert.match(home2Copy, /All tax payments/);
      assert.match(home2Copy, /Payment history/);
      assert.match(home2Copy, /Tax certificates/);
      assert.match(home2Copy, /Corrections & requests/);
      assert.match(home2Copy, /Pay again/);
      assert.match(home2Copy, /Saved drafts/);
      const assertHome2BannerGeometry = async (label) => {
        await page.waitForFunction(
          () => {
            const activeImg = document.querySelector('.home2-slider2__layer[data-active="true"] img');
            if (!activeImg) return false;
            const r = activeImg.getBoundingClientRect();
            return activeImg.complete && activeImg.naturalWidth > 0 && r.width > 0 && r.height > 0;
          },
          { timeout: 5000 }
        );
        const geom = await page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll('.home2-slider2__layer img'));
          const activeImg = document.querySelector('.home2-slider2__layer[data-active="true"] img');
          const activeRect = activeImg ? activeImg.getBoundingClientRect() : null;
          const objectFits = imgs.map((img) => getComputedStyle(img).objectFit);
          const rangeControls = document.querySelectorAll('input[type="range"]').length;
          const visibleBtn = (testId) => {
            const matches = Array.from(document.querySelectorAll(`[data-testid="${testId}"]`));
            const el = matches.find((n) => {
              const r = n.getBoundingClientRect();
              return r.width > 0 && r.height > 0;
            });
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { height: r.height, width: r.width, right: r.right, left: r.left, vw: window.innerWidth };
          };
          return {
            imgCount: imgs.length,
            allCover: imgs.length > 0 && objectFits.every((v) => v === 'cover'),
            activeDecoded: Boolean(activeImg && activeImg.complete && activeImg.naturalWidth > 0 && activeImg.naturalHeight > 0),
            activeRect: activeRect ? { width: Math.round(activeRect.width), height: Math.round(activeRect.height) } : null,
            rangeControls,
            pay: visibleBtn('home2-pay'),
            other: visibleBtn('home2-other'),
          };
        });
        assert.ok(geom.imgCount >= 1 && geom.allCover, `${label}: expected banner images with computed object-fit: cover, got ${JSON.stringify(geom)}`);
        assert.ok(
          geom.activeDecoded && geom.activeRect && geom.activeRect.width > 0 && geom.activeRect.height > 0,
          `${label}: expected active banner image to decode with non-zero bounding rect, got ${JSON.stringify(geom)}`
        );
        assert.equal(geom.rangeControls, 0, `${label}: public Home2 must not render zoom/crop range controls`);
        assert.ok(geom.pay && geom.pay.height >= 44 && geom.pay.right <= geom.pay.vw + 1 && geom.pay.left >= -1, `${label}: home2-pay CTA invalid geometry ${JSON.stringify(geom.pay)}`);
        assert.ok(geom.other && geom.other.height >= 44 && geom.other.right <= geom.other.vw + 1 && geom.other.left >= -1, `${label}: home2-other CTA invalid geometry ${JSON.stringify(geom.other)}`);
      };
      await assertHome2BannerGeometry('US-034-T02 Home2 desktop 1280px');
      assert.deepEqual(await collectTypographyViolations(page), [], 'A06 Home2 EN desktop must have zero unauthorized sub-14px text/controls');
      await page.getByTestId('home-desktop-lang-switch').click();
      await assertHome2BannerGeometry('US-034-T02 Home2 desktop BN 1280px');
      assert.deepEqual(await collectTypographyViolations(page), [], 'A06 Home2 BN desktop must have zero unauthorized sub-14px text/controls');
      await page.getByTestId('home-desktop-lang-switch').click();

      await page.setViewportSize({ width: 320, height: 844 });
      await assertHome2BannerGeometry('US-034-T02 Home2 mobile 320px');
      assert.deepEqual(await collectTypographyViolations(page), [], 'A06 Home2 EN 320px must have zero unauthorized sub-14px text/controls');
      await toggleHomeMobileLang(page);
      await assertHome2BannerGeometry('US-034-T02 Home2 mobile BN 320px');
      assert.deepEqual(await collectTypographyViolations(page), [], 'A06 Home2 BN 320px must have zero unauthorized sub-14px text/controls');
      await toggleHomeMobileLang(page);
      await page.setViewportSize({ width: 1280, height: 900 });

      await page.getByTestId('home2-card-chat-action').click();
      await page.locator('#taxpay-help-message').waitFor({ state: 'visible' });
      const helpChatPx = await page.evaluate(() => ({
        inputPx: parseFloat(getComputedStyle(document.querySelector('#taxpay-help-message')).fontSize),
        morePx: parseFloat(getComputedStyle(document.querySelector('.public-help-more')).fontSize),
        limitPx: parseFloat(getComputedStyle(document.querySelector('.public-help-limit')).fontSize),
      }));
      assert.ok(helpChatPx.inputPx >= 14, `HelpChatDialog input fontSize ${helpChatPx.inputPx}px must be >= 14px`);
      assert.ok(helpChatPx.morePx >= 14, `HelpChatDialog guide button fontSize ${helpChatPx.morePx}px must be >= 14px`);
      assert.ok(helpChatPx.limitPx >= 14, `HelpChatDialog limit note fontSize ${helpChatPx.limitPx}px must be >= 14px`);
      await page.keyboard.press('Escape');

      // Rev50 (US-034-T02 / V1 Slider2): Hidden-by-default edge prev/next/pause controls (zero dots), hover/focus reveal, non-overlapping hit targets, decoded imagery, stationary left copy, both CTAs, and reduced motion
      const sliderWrap = page.getByTestId('slider2').first();
      const heroSection = sliderWrap.getByTestId('home2-desktop-hero');
      await heroSection.waitFor({ state: 'visible' });
      assert.equal(await sliderWrap.locator('.home2-slider2__dot, .home2-slider2__dots').count(), 0, 'Obsolete pagination dots must be removed from Slider2');
      const prevArrow = sliderWrap.locator('.home2-slider2__arrow--prev');
      const nextArrow = sliderWrap.locator('.home2-slider2__arrow--next');
      const pauseToggle = sliderWrap.getByTestId('home2-slider-pause');
      assert.equal(await prevArrow.isVisible(), false, 'Slider2 prev arrow must be hidden by default');
      assert.equal(await nextArrow.isVisible(), false, 'Slider2 next arrow must be hidden by default');
      assert.equal(await pauseToggle.isVisible(), false, 'Slider2 pause toggle must be hidden by default');

      await sliderWrap.hover();
      await nextArrow.waitFor({ state: 'visible', timeout: 3000 });
      await prevArrow.waitFor({ state: 'visible', timeout: 3000 });
      await pauseToggle.waitFor({ state: 'visible', timeout: 3000 });

      const edgeOverlapAudit = await sliderWrap.evaluate((root) => {
        const prev = root.querySelector('.home2-slider2__arrow--prev').getBoundingClientRect();
        const surface = root.querySelector('.home2-slider2__arrow--prev .home2-slider2__control-surface').getBoundingClientRect();
        const h1 = root.querySelector('h1').getBoundingClientRect();
        const p = root.querySelector('.home2-slider2__copy p').getBoundingClientRect();
        const pay = root.querySelector('[data-testid="home2-pay"]').getBoundingClientRect();
        return {
          prevHitW: Math.round(prev.width),
          prevHitH: Math.round(prev.height),
          surfaceW: Math.round(surface.width),
          surfaceH: Math.round(surface.height),
          prevRight: prev.right,
          headingLeft: h1.left,
          descLeft: p.left,
          payLeft: pay.left,
        };
      });
      assert.ok(edgeOverlapAudit.prevHitW >= 44 && edgeOverlapAudit.prevHitH >= 44, `Edge prev hit target expected >=44x44, got ${JSON.stringify(edgeOverlapAudit)}`);
      assert.ok(edgeOverlapAudit.surfaceW >= 28 && edgeOverlapAudit.surfaceW <= 32, `Edge control surface width expected 28-32px, got ${edgeOverlapAudit.surfaceW}`);
      assert.ok(edgeOverlapAudit.prevRight <= edgeOverlapAudit.headingLeft + 1, 'Prev arrow must not overlap hero heading');
      assert.ok(edgeOverlapAudit.prevRight <= edgeOverlapAudit.descLeft + 1, 'Prev arrow must not overlap hero description');
      assert.ok(edgeOverlapAudit.prevRight <= edgeOverlapAudit.payLeft + 1, 'Prev arrow must not overlap hero Pay CTA');

      const beforeSlide = await heroSection.getAttribute('data-active-slide');
      const leftCopyBefore = await heroSection.evaluate((el) => {
        const h1 = el.querySelector('.home2-slider2__copy h1');
        const hr = el.getBoundingClientRect();
        const r = h1 ? h1.getBoundingClientRect() : null;
        return { text: h1?.textContent?.trim() || '', x: r ? Math.round(r.left - hr.left) : -1, y: r ? Math.round(r.top - hr.top) : -1 };
      });
      await nextArrow.click();
      await page.waitForFunction(
        (prev) => {
          const el = document.querySelector('[data-testid="home2-desktop-hero"]');
          const img = document.querySelector('.home2-slider2__layer[data-active="true"] img');
          return Boolean(el && el.getAttribute('data-active-slide') !== prev && img && img.complete && img.naturalWidth > 0);
        },
        beforeSlide,
        { timeout: 5000 }
      );
      const afterNextSlide = await heroSection.getAttribute('data-active-slide');
      const leftCopyAfter = await heroSection.evaluate((el) => {
        const h1 = el.querySelector('.home2-slider2__copy h1');
        const hr = el.getBoundingClientRect();
        const r = h1 ? h1.getBoundingClientRect() : null;
        return { text: h1?.textContent?.trim() || '', x: r ? Math.round(r.left - hr.left) : -1, y: r ? Math.round(r.top - hr.top) : -1 };
      });
      assert.notEqual(afterNextSlide, beforeSlide, 'US-034-T02: Clicking Next slide control must change data-active-slide');
      assert.equal(leftCopyAfter.text, leftCopyBefore.text, 'US-034-T02: Fixed left hero copy must remain stationary across slide switches');
      assert.ok(Math.abs(leftCopyAfter.x - leftCopyBefore.x) <= 2 && Math.abs(leftCopyAfter.y - leftCopyBefore.y) <= 2, 'US-034-T02: Fixed left hero copy coordinates must stay stationary');
      await prevArrow.click();
      await page.waitForFunction(
        (orig) => {
          const el = document.querySelector('[data-testid="home2-desktop-hero"]');
          return Boolean(el && el.getAttribute('data-active-slide') === orig);
        },
        beforeSlide,
        { timeout: 3000 }
      );

      assert.equal(await pauseToggle.getAttribute('aria-pressed'), 'false', 'Pause toggle starts unpressed');
      await pauseToggle.click();
      assert.equal(await pauseToggle.getAttribute('aria-pressed'), 'true', 'Pause toggle updates aria-pressed to true');
      assert.equal(await heroSection.getAttribute('data-user-paused'), 'true', 'Hero updates data-user-paused to true');
      await pauseToggle.click();
      assert.equal(await pauseToggle.getAttribute('aria-pressed'), 'false', 'Resume toggle resets aria-pressed to false');

      await page.mouse.move(0, 0);
      await page.locator('body').click({ position: { x: 5, y: 5 } });
      await prevArrow.waitFor({ state: 'hidden', timeout: 3000 });
      await heroSection.focus();
      await prevArrow.waitFor({ state: 'visible', timeout: 3000 });
      // Verify prefers-reduced-motion: reduce disables hero slide transitions
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const reducedMotionStyles = await page.evaluate(() => {
        const frame = document.querySelector('.home2-slider2__frame');
        const layer = document.querySelector('.home2-slider2__layer');
        return {
          frameProp: frame ? getComputedStyle(frame).transitionProperty : '',
          frameDur: frame ? getComputedStyle(frame).transitionDuration : '',
          layerProp: layer ? getComputedStyle(layer).transitionProperty : '',
          layerDur: layer ? getComputedStyle(layer).transitionDuration : '',
        };
      });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      assert.ok(
        reducedMotionStyles.frameProp === 'none' || reducedMotionStyles.frameDur === '0s',
        `US-034-T02: Reduced motion must disable frame transition, got ${JSON.stringify(reducedMotionStyles)}`
      );
      assert.ok(
        reducedMotionStyles.layerProp === 'none' || reducedMotionStyles.layerDur === '0s',
        `US-034-T02: Reduced motion must disable slide layer transition, got ${JSON.stringify(reducedMotionStyles)}`
      );
      // Verify clicking both real Home2 hero CTAs (home2-pay & home2-other)
      await page.locator('[data-testid="home2-pay"]:visible').first().click();
      await page.waitForURL('**/all-taxes');
      await page.locator('#shared-pay-tax-modal').waitFor({ state: 'visible' });
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      await page.locator('[data-testid="home2-other"]:visible').first().click();
      await page.locator('[data-testid="payment-access-step"], [data-testid="other-tax-chooser"]').first().waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      consumerProofs['US-034-T02'] = {
        status: 'PASS',
        scenarioId: 'A10-Home2-copy-A06',
        verifiedClauses: [
          'decoded_cover_banners_and_zero_range_controls_1280_320_en_bn',
          'hidden_edge_controls_hover_focus_nonoverlap_and_pause_resume',
          'active_slide_switch_with_stationary_left_copy',
          'both_hero_ctas_ge44px_and_real_navigation',
          'prefers_reduced_motion_disables_slide_transitions',
        ],
        detail: 'Verified Home2 object-fit: cover + decoded active banner imagery, zero pagination dots, hover/focus edge prev/next/pause controls with >=44px hit box and zero copy overlap, active slide switching with stationary left copy, both real CTA clicks, and prefers-reduced-motion transition suppression',
      };

      // Rev25 Package 2 (US-029-T01): Real image bytes + controlled broken published URL -> fallback decode -> live BroadcastChannel recovery to valid v18 JPEG & v19 SVG without remount/reload, 0 banner refetches, deduplication, and desktop/mobile EN/BN decode verification
      const nodeFs = require('node:fs');
      const nodePath = require('node:path');
      const repoRoot = nodePath.resolve(__dirname, '..');
      const logoJpgBytes = nodeFs.readFileSync(nodePath.join(repoRoot, 'public/branding/published/sohojkor-logo-v18.jpg'));
      const logoSvgBytes = nodeFs.readFileSync(nodePath.join(repoRoot, 'public/branding/korbritto-brand-locked.svg'));
      await withConnectedBrowserPage(
        page,
        4177,
        async ({ page: cPage, baseUrl: cBaseUrl, connectedUrl }) => {
          let logoRequests = 0;
          let bannerRequests = 0;
          let brokenImageHits = 0;
          let validImageHits = 0;
          let currentLogo = { id: 'primary', image_path: 'logos/sohojkor-logo-v17-broken.jpg', version: 17 };
          const corsHeaders = {
            'access-control-allow-origin': '*',
            'access-control-allow-headers': '*',
            'access-control-allow-methods': 'GET, OPTIONS',
          };
          await cPage.route(`${connectedUrl}/**`, async (route) => {
            const req = route.request();
            if (req.method() === 'OPTIONS') {
              await route.fulfill({ status: 204, headers: corsHeaders });
              return;
            }
            const url = req.url();
            if (url.includes('/rest/v1/taxpay_site_logo')) {
              logoRequests += 1;
              await route.fulfill({
                status: 200,
                headers: { ...corsHeaders, 'content-type': 'application/json' },
                body: JSON.stringify([currentLogo]),
              });
              return;
            }
            if (url.includes('/rest/v1/taxpay_site_banners')) {
              bannerRequests += 1;
              await route.fulfill({
                status: 200,
                headers: { ...corsHeaders, 'content-type': 'application/json' },
                body: JSON.stringify([]),
              });
              return;
            }
            if (url.includes('/storage/v1/object/public/taxpay-branding/logos/sohojkor-logo-v17-broken.jpg')) {
              brokenImageHits += 1;
              await route.fulfill({
                status: 404,
                headers: { ...corsHeaders, 'content-type': 'text/plain' },
                body: 'Not Found',
              });
              return;
            }
            if (url.includes('/storage/v1/object/public/taxpay-branding/logos/sohojkor-logo-v18.jpg')) {
              validImageHits += 1;
              await route.fulfill({
                status: 200,
                headers: { ...corsHeaders, 'content-type': 'image/jpeg' },
                body: logoJpgBytes,
              });
              return;
            }
            if (url.includes('/storage/v1/object/public/taxpay-branding/logos/sohojkor-logo-v19.svg')) {
              validImageHits += 1;
              await route.fulfill({
                status: 200,
                headers: { ...corsHeaders, 'content-type': 'image/svg+xml' },
                body: logoSvgBytes,
              });
              return;
            }
            await route.fulfill({
              status: 404,
              headers: { ...corsHeaders, 'content-type': 'text/plain' },
              body: 'Unmatched connected test URL',
            });
          });

          const waitDecodedLogos = async (expectedSubstring, label) => {
            await cPage.waitForFunction(
              (sub) => {
                const visibleImgs = (testId) =>
                  [...document.querySelectorAll(`[data-testid="${testId}"]`)].filter((el) => {
                    const r = el.getBoundingClientRect();
                    return r.width > 0 && r.height > 0;
                  });
                const headers = visibleImgs('home2-sohojkor-logo');
                const footers = visibleImgs('home2-footer-logo');
                if (headers.length === 0 || footers.length === 0) return false;
                return [...headers, ...footers].every((el) => {
                  const src = el.getAttribute('src') || '';
                  return src.includes(sub) && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0;
                });
              },
              expectedSubstring,
              { timeout: 6000 }
            );
            const snapshot = await cPage.evaluate(() => {
              const read = (testId) =>
                [...document.querySelectorAll(`[data-testid="${testId}"]`)]
                  .filter((el) => {
                    const r = el.getBoundingClientRect();
                    return r.width > 0 && r.height > 0;
                  })
                  .map((el) => ({
                    src: el.getAttribute('src') || '',
                    complete: el.complete,
                    naturalWidth: el.naturalWidth,
                    naturalHeight: el.naturalHeight,
                    width: Math.round(el.getBoundingClientRect().width),
                    height: Math.round(el.getBoundingClientRect().height),
                  }));
              return { headers: read('home2-sohojkor-logo'), footers: read('home2-footer-logo') };
            });
            assert.ok(snapshot.headers.length >= 1 && snapshot.footers.length >= 1, `${label}: expected visible header & footer logos, got ${JSON.stringify(snapshot)}`);
            for (const item of [...snapshot.headers, ...snapshot.footers]) {
              assert.ok(
                item.src.includes(expectedSubstring) && item.complete && item.naturalWidth > 0 && item.naturalHeight > 0 && item.width > 0 && item.height > 0,
                `${label}: expected decoded image containing ${expectedSubstring}, got ${JSON.stringify(item)}`
              );
            }
          };

          // Step 1: Controlled broken published URL (HTTP 404) -> both header & footer fall back to korbritto-brand-locked.svg and decode cleanly
          await cPage.goto(`${cBaseUrl}/`, { waitUntil: 'networkidle' });
          await cPage.evaluate(() => {
            window.__rev25MountToken = 'same-mounted-page-instance';
          });
          await waitDecodedLogos('branding/korbritto-brand-locked.svg', 'US-029-T01 broken v17 -> fallback decode');
          assert.ok(brokenImageHits >= 1, `US-029-T01: Expected HTTP 404 hit on broken v17 logo URL, got ${brokenImageHits}`);
          assert.equal(logoRequests, 1, `US-029-T01: Expected single initial logo request, got ${logoRequests}`);
          const bannerCountBefore = bannerRequests;

          // Step 2: Publish valid JPEG v18 via BroadcastChannel -> BOTH header & footer recover from fallback without remount/reload and decode real JPEG bytes
          currentLogo = { id: 'primary', image_path: 'logos/sohojkor-logo-v18.jpg', version: 18 };
          await cPage.evaluate(() => {
            const ch = new BroadcastChannel('sohojkor-cms-publication');
            ch.postMessage({ resource: 'logos', version: 18, eventId: 'rev25-logo-pub-v18' });
            ch.close();
          });
          await waitDecodedLogos('sohojkor-logo-v18.jpg?v=18', 'US-029-T01 live recovery v17-broken -> v18 JPEG');
          assert.equal(await cPage.evaluate(() => window.__rev25MountToken), 'same-mounted-page-instance', 'US-029-T01: Recovery must occur without page reload/remount');
          assert.equal(logoRequests, 2, `US-029-T01: Expected exactly 1 targeted logo refetch on v18 publish, got ${logoRequests}`);
          assert.equal(bannerRequests, bannerCountBefore, 'US-029-T01: Logo publication v18 must trigger 0 banner refetches');

          // Step 3: Publish valid SVG v19 via BroadcastChannel -> live update without remount/reload + real SVG decode
          currentLogo = { id: 'primary', image_path: 'logos/sohojkor-logo-v19.svg', version: 19 };
          await cPage.evaluate(() => {
            const ch = new BroadcastChannel('sohojkor-cms-publication');
            ch.postMessage({ resource: 'logos', version: 19, eventId: 'rev25-logo-pub-v19' });
            ch.close();
          });
          await waitDecodedLogos('sohojkor-logo-v19.svg?v=19', 'US-029-T01 live update v18 -> v19 SVG');
          assert.equal(await cPage.evaluate(() => window.__rev25MountToken), 'same-mounted-page-instance', 'US-029-T01: v19 update must occur without page reload/remount');
          assert.equal(logoRequests, 3, `US-029-T01: Expected exactly 1 targeted logo refetch on v19 publish, got ${logoRequests}`);
          assert.equal(bannerRequests, bannerCountBefore, 'US-029-T01: Logo publication v19 must trigger 0 banner refetches');
          assert.ok(validImageHits >= 2, `US-029-T01: Expected real image byte fetches for v18 & v19, got ${validImageHits}`);

          // Step 4: Duplicate v19 & stale v18 events -> deduplication triggers 0 extra fetches
          await cPage.evaluate(() => {
            const ch = new BroadcastChannel('sohojkor-cms-publication');
            ch.postMessage({ resource: 'logos', version: 19, eventId: 'rev25-logo-pub-v19' });
            ch.postMessage({ resource: 'logos', version: 18, eventId: 'rev25-logo-pub-v18-stale' });
            ch.close();
          });
          await cPage.waitForTimeout(200);
          assert.equal(logoRequests, 3, `US-029-T01: Duplicate/stale publication events must trigger 0 extra logo fetches, got ${logoRequests}`);

          // Step 5: Verify EN & BN on desktop, reload persistence, and EN & BN on mobile (390px)
          await cPage.getByTestId('home-desktop-lang-switch').click();
          await waitDecodedLogos('sohojkor-logo-v19.svg?v=19', 'US-029-T01 desktop BN v19 decode');
          await cPage.getByTestId('home-desktop-lang-switch').click();

          await cPage.reload({ waitUntil: 'networkidle' });
          await waitDecodedLogos('sohojkor-logo-v19.svg?v=19', 'US-029-T01 reload desktop EN v19 decode');

          await cPage.setViewportSize({ width: 390, height: 844 });
          await waitDecodedLogos('sohojkor-logo-v19.svg?v=19', 'US-029-T01 mobile EN v19 decode');
          await cPage.getByTestId('home-mobile-lang-switch').click();
          await waitDecodedLogos('sohojkor-logo-v19.svg?v=19', 'US-029-T01 mobile BN v19 decode');

          // Step 6: Banner CMS BroadcastChannel publication triggers targeted banner refetch without refetching logos
          const logoCountBeforeBanner = logoRequests;
          const bannerCountBeforeEvt = bannerRequests;
          await cPage.evaluate(() => {
            const ch = new BroadcastChannel('sohojkor-cms-publication');
            ch.postMessage({ resource: 'banners', version: 22, eventId: 'rev36-banner-pub-v22' });
            ch.close();
          });
          await cPage.waitForTimeout(200);
          assert.equal(bannerRequests, bannerCountBeforeEvt + 1, 'Expected 1 targeted banner refetch on banner BroadcastChannel event');
          assert.equal(logoRequests, logoCountBeforeBanner, 'Banner publication must trigger 0 extra logo refetches');
        },
        { allowConsolePattern: /404 \(Not Found\)|Failed to load resource: the server responded with a status of 404/i }
      );
      consumerProofs['US-029-T01'] = {
        status: 'PASS',
        scenarioId: 'A10-Home2-copy-A06',
        verifiedClauses: [
          'broken_v17_404_fallback_svg_decoded_header_footer',
          'live_broadcast_recovery_v18_jpeg_and_v19_svg_without_remount',
          'zero_banner_refetches_and_duplicate_stale_dedup',
          'desktop_mobile_en_bn_and_reload_decoded_logos',
        ],
        detail: 'Verified real image bytes + broken v17 (404) -> fallback SVG decode -> live BroadcastChannel recovery to v18 JPEG & v19 SVG without remount/reload (complete && naturalWidth > 0 + visible rect) across header & footer, desktop & mobile, EN & BN, 0 banner refetches, and duplicate/stale deduplication',
      };

      // Rev39 M18 Client Transport: Two completely isolated Chromium BrowserContexts (Device A & Device B, zero shared localStorage/BroadcastChannel)
      // receiving live authoritative Supabase Realtime Phoenix v1 postgres_changes (logos) & broadcast (banners) without reload/polling
      const http = require('node:http');
      const nodeCrypto = require('node:crypto');
      const { createServer: createViteServer } = await import('vite');
      const rtJoinedSockets = new Set();
      const rtJoinTokens = [];
      const rtJoinSubscriptions = [];
      let rtRejectNextJoin = false;
      let rtRejectedJoins = 0;
      let rtDropNextInitialHandshake = false;
      let rtDroppedInitialHandshakes = 0;
      let rtInjectPreAuthOnce = false;
      let rtLogoRequests = 0;
      let rtBannerRequests = 0;
      let rtLogoRow = { id: 'primary', image_path: 'logos/sohojkor-logo-v18.jpg', version: 18 };
      let rtBannerRows = [
        {
          id: 'intro-v22',
          service_code: null,
          heading_en: 'Initial Connected Hero v22',
          heading_bn: 'প্রাথমিক হিরো ২২',
          mobile_heading_en: 'Initial Connected Hero v22',
          mobile_heading_bn: 'প্রাথমিক হিরো ২২',
          description_en: 'Initial published banner description',
          description_bn: 'প্রাথমিক প্রকাশিত ব্যানার বিবরণ',
          mobile_description_en: 'Initial published banner',
          mobile_description_bn: 'প্রাথমিক ব্যানার',
          action_en: 'Pay Income Tax',
          action_bn: 'আয়কর পরিশোধ করুন',
          desktop_image_path: 'banner-intro.jpg',
          mobile_image_path: 'banner-intro.jpg',
          background_color: '#1E4484',
          heading_color: '#FFFFFF',
          body_color: '#E2E8F0',
          outline_color: '#FFFFFF',
          sort_order: 1,
          published: true,
        },
      ];
      const sendWsText = (sock, text) => {
        const payload = Buffer.from(text, 'utf8');
        let header;
        if (payload.length < 126) header = Buffer.from([0x81, payload.length]);
        else {
          header = Buffer.alloc(4);
          header[0] = 0x81;
          header[1] = 126;
          header.writeUInt16BE(payload.length, 2);
        }
        sock.write(Buffer.concat([header, payload]));
      };
      const rtCors = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': 'GET, OPTIONS',
      };
      const rtBackendServer = http.createServer((req, res) => {
        if (req.method === 'OPTIONS') { res.writeHead(204, rtCors); res.end(); return; }
        const reqUrl = req.url || '';
        if (reqUrl.includes('/rest/v1/taxpay_site_logo')) {
          rtLogoRequests += 1;
          res.writeHead(200, { ...rtCors, 'content-type': 'application/json' });
          res.end(JSON.stringify([rtLogoRow]));
          return;
        }
        if (reqUrl.includes('/rest/v1/taxpay_site_banners')) {
          rtBannerRequests += 1;
          res.writeHead(200, { ...rtCors, 'content-type': 'application/json' });
          res.end(JSON.stringify(rtBannerRows));
          return;
        }
        if (reqUrl.includes('/storage/v1/object/public/taxpay-branding/logos/sohojkor-logo-v18.jpg')) {
          res.writeHead(200, { ...rtCors, 'content-type': 'image/jpeg' });
          res.end(logoJpgBytes);
          return;
        }
        if (reqUrl.includes('/storage/v1/object/public/taxpay-branding/logos/sohojkor-logo-v19.svg')) {
          res.writeHead(200, { ...rtCors, 'content-type': 'image/svg+xml' });
          res.end(logoSvgBytes);
          return;
        }
        if (reqUrl.includes('/storage/v1/object/public/taxpay-banners/')) {
          res.writeHead(200, { ...rtCors, 'content-type': 'image/jpeg' });
          res.end(nodeFs.readFileSync(nodePath.join(repoRoot, 'public/branding/published/banner-intro.jpg')));
          return;
        }
        res.writeHead(404, { ...rtCors, 'content-type': 'text/plain' });
        res.end('Not found');
      });
      rtBackendServer.on('upgrade', (req, socket) => {
        const wsKey = req.headers['sec-websocket-key'];
        if (!wsKey || !(req.url || '').includes('/realtime/v1/websocket')) { socket.destroy(); return; }
        const accept = nodeCrypto.createHash('sha1').update(`${wsKey}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
        socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
        let buf = Buffer.alloc(0);
        socket.on('data', (chunk) => {
          buf = Buffer.concat([buf, chunk]);
          while (buf.length >= 2) {
            const opcode = buf[0] & 0x0f;
            const masked = (buf[1] & 0x80) !== 0;
            let len = buf[1] & 0x7f;
            let offset = 2;
            if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); offset = 4; }
            else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); offset = 10; }
            const maskLen = masked ? 4 : 0;
            if (buf.length < offset + maskLen + len) return;
            const mask = masked ? buf.subarray(offset, offset + 4) : null;
            const rawPayload = Buffer.from(buf.subarray(offset + maskLen, offset + maskLen + len));
            buf = buf.subarray(offset + maskLen + len);
            if (opcode === 0x08) { rtJoinedSockets.delete(socket); socket.end(); return; }
            if (opcode !== 0x01) continue;
            if (mask) for (let i = 0; i < rawPayload.length; i += 1) rawPayload[i] ^= mask[i & 3];
            try {
              const msg = JSON.parse(rawPayload.toString('utf8'));
              if (msg.event === 'phx_join' && msg.topic === 'realtime:sohojkor-cms-publication') {
                rtJoinTokens.push(msg.payload?.access_token ?? null);
                rtJoinSubscriptions.push(msg.payload?.config?.postgres_changes ?? null);
                if (rtRejectNextJoin) {
                  rtRejectedJoins += 1;
                  sendWsText(socket, JSON.stringify({ topic: msg.topic, event: 'phx_reply', payload: { status: 'error', response: { reason: 'unauthorized' } }, ref: msg.ref }));
                } else if (rtDropNextInitialHandshake) {
                  rtDropNextInitialHandshake = false;
                  rtDroppedInitialHandshakes += 1;
                  sendWsText(socket, JSON.stringify({ topic: msg.topic, event: 'postgres_changes', payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', record: { resource: 'banner', revision: 999 } } } }));
                  setTimeout(() => { socket.destroy(); }, 30);
                } else if (rtInjectPreAuthOnce) {
                  rtInjectPreAuthOnce = false;
                  sendWsText(socket, JSON.stringify({ topic: msg.topic, event: 'postgres_changes', payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', record: { resource: 'banner', revision: 998 } } } }));
                  setTimeout(() => {
                    rtJoinedSockets.add(socket);
                    sendWsText(socket, JSON.stringify({ topic: msg.topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: msg.ref }));
                  }, 120);
                } else {
                  rtJoinedSockets.add(socket);
                  sendWsText(socket, JSON.stringify({ topic: msg.topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: msg.ref }));
                }
              } else if (msg.event === 'phx_leave') {
                rtJoinedSockets.delete(socket);
              } else if (msg.event === 'heartbeat') {
                sendWsText(socket, JSON.stringify({ topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: msg.ref }));
              }
            } catch { /* ignore */ }
          }
        });
        socket.on('close', () => { rtJoinedSockets.delete(socket); });
        socket.on('error', () => { rtJoinedSockets.delete(socket); });
      });
      await new Promise((resolve) => rtBackendServer.listen(0, '127.0.0.1', resolve));
      const rtBackendPort = rtBackendServer.address().port;
      const rtBackendUrl = `http://127.0.0.1:${rtBackendPort}`;
      const rtViteServer = await createViteServer({
        cacheDir: 'node_modules/.vite-connected-rt-4178',
        server: { host: '127.0.0.1', port: 4178, strictPort: true, hmr: false, watch: null },
        define: {
          'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(rtBackendUrl),
          'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_local_rt_test_key_0001'),
          'import.meta.env.VITE_CMS_REALTIME_ENABLED': JSON.stringify('true'),
        },
      });
      await rtViteServer.listen();
      const rtAppUrl = 'http://127.0.0.1:4178';
      const ctxA = await page.context().browser().newContext({ viewport: { width: 1280, height: 900 } });
      const ctxB = await page.context().browser().newContext({ viewport: { width: 1280, height: 900 } });
      const ctxC = await page.context().browser().newContext({ viewport: { width: 1280, height: 900 } });
      const ctxD = await page.context().browser().newContext({ viewport: { width: 1280, height: 900 } });
      const rtErrors = [];
      const devA = await ctxA.newPage();
      const devB = await ctxB.newPage();
      const devC = await ctxC.newPage();
      const devD = await ctxD.newPage();
      for (const [label, p] of [['devA', devA], ['devB', devB], ['devC', devC], ['devD', devD]]) {
        p.on('pageerror', (e) => rtErrors.push(`${label}: ${e.message}`));
        p.on('console', (m) => { if (m.type() === 'error') rtErrors.push(`${label}: ${m.text()}`); });
      }
      try {
        await devA.goto(`${rtAppUrl}/`, { waitUntil: 'networkidle' });
        const dA = Date.now() + 5000;
        while (rtJoinedSockets.size < 1 && Date.now() < dA) await new Promise((r) => setTimeout(r, 50));
        const sockA = [...rtJoinedSockets][0];
        await devB.goto(`${rtAppUrl}/`, { waitUntil: 'networkidle' });
        const dB = Date.now() + 5000;
        while (rtJoinedSockets.size < 2 && Date.now() < dB) await new Promise((r) => setTimeout(r, 50));
        const sockB = [...rtJoinedSockets].find((s) => s !== sockA);
        await devA.evaluate(() => { window.__rev39Mount = 'device-a'; });
        await devB.evaluate(() => { window.__rev39Mount = 'device-b'; });
        assert.equal(rtJoinedSockets.size, 2, `Rev39 M18: Expected 2 isolated devices joined to Realtime topic, got ${rtJoinedSockets.size}`);
        assert.deepEqual(rtJoinTokens, ['sb_publishable_local_rt_test_key_0001', 'sb_publishable_local_rt_test_key_0001']);
        assert.deepEqual(rtJoinSubscriptions, [
          [{ event: '*', schema: 'public', table: 'taxpay_cms_publication_notices' }],
          [{ event: '*', schema: 'public', table: 'taxpay_cms_publication_notices' }],
        ]);
        assert.equal(rtLogoRequests, 2, `Rev39 M18: Expected 2 initial logo fetches (1 per device), got ${rtLogoRequests}`);
        assert.equal(rtBannerRequests, 2, `Rev39 M18: Expected 2 initial banner fetches (1 per device), got ${rtBannerRequests}`);

        // Forged public broadcast frame must be rejected fail-closed with 0 refetches
        const forgedBroadcastFrame = JSON.stringify({
          topic: 'realtime:sohojkor-cms-publication',
          event: 'broadcast',
          payload: { event: 'cms_publication', payload: { resource: 'banners', version: 999, eventId: 'forged-public-broadcast' } },
        });
        for (const s of rtJoinedSockets) sendWsText(s, forgedBroadcastFrame);
        await new Promise((r) => setTimeout(r, 200));
        assert.equal(rtBannerRequests, 2, `Rev41 M18: Public broadcast frame must trigger 0 banner refetches, got ${rtBannerRequests}`);

        // Server pushes authoritative taxpay_cms_publication_notices UPDATE for logo v20 -> BOTH isolated devices update live without reload or banner refetch
        rtLogoRow = { id: 'primary', image_path: 'logos/sohojkor-logo-v19.svg', version: 20 };
        const logoPgFrame = JSON.stringify({
          topic: 'realtime:sohojkor-cms-publication',
          event: 'postgres_changes',
          payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', commit_timestamp: '2026-12-11T15:10:00Z', record: { resource: 'logo', revision: 20 } } },
        });
        for (const s of rtJoinedSockets) sendWsText(s, logoPgFrame);
        await Promise.all([devA, devB].map((p) => p.waitForFunction(() => {
          const el = [...document.querySelectorAll('[data-testid="home2-sohojkor-logo"]')].find((n) => n.getBoundingClientRect().width > 0);
          return Boolean(el && (el.getAttribute('src') || '').includes('sohojkor-logo-v19.svg?v=20') && el.complete && el.naturalWidth > 0);
        }, { timeout: 6000 })));
        assert.equal(rtLogoRequests, 4, `Rev39 M18: Logo publication notice push must trigger 1 logo refetch per device (4 total), got ${rtLogoRequests}`);
        assert.equal(rtBannerRequests, 2, `Rev39 M18: Logo push must trigger 0 banner refetches, got ${rtBannerRequests}`);

        // Server pushes authoritative taxpay_cms_publication_notices UPDATE for banner v23 -> BOTH isolated devices update Hero heading live without reload or logo refetch
        rtBannerRows = [{ ...rtBannerRows[0], id: 'intro-v23', heading_en: 'Authoritative Cross-Session Banner v23' }];
        const bannerNoticeFrame = JSON.stringify({
          topic: 'realtime:sohojkor-cms-publication',
          event: 'postgres_changes',
          payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', commit_timestamp: '2026-12-11T15:20:00Z', record: { resource: 'banner', revision: 23 } } },
        });
        for (const s of rtJoinedSockets) sendWsText(s, bannerNoticeFrame);
        await Promise.all([devA, devB].map((p) => p.waitForFunction(() => {
          const h1 = document.querySelector('[data-testid="home2-desktop-hero"] .home2-slider2__copy h1');
          return Boolean(h1 && (h1.textContent || '').includes('Authoritative Cross-Session Banner v23'));
        }, { timeout: 6000 })));
        assert.equal(rtBannerRequests, 4, `Rev39 M18: Banner publication notice push must trigger 1 banner refetch per device (4 total), got ${rtBannerRequests}`);
        assert.equal(rtLogoRequests, 4, `Rev39 M18: Banner push must trigger 0 logo refetches, got ${rtLogoRequests}`);

        // Duplicate v23 + stale v22 -> 0 extra fetches on either device
        const staleFrame = JSON.stringify({
          topic: 'realtime:sohojkor-cms-publication',
          event: 'postgres_changes',
          payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', commit_timestamp: '2026-12-11T15:21:00Z', record: { resource: 'banner', revision: 22 } } },
        });
        for (const s of rtJoinedSockets) { sendWsText(s, bannerNoticeFrame); sendWsText(s, staleFrame); }
        await new Promise((r) => setTimeout(r, 250));
        assert.equal(rtBannerRequests, 4, `Rev39 M18: Duplicate/stale Realtime pushes must trigger 0 extra fetches, got ${rtBannerRequests}`);

        // Reconnect Recovery: Drop Device B socket, commit banner v24 while Device B is offline -> Device B reconnects & recovers v24 without reload
        rtJoinedSockets.delete(sockB);
        sockB.destroy();
        await new Promise((r) => setTimeout(r, 120));
        rtBannerRows = [{ ...rtBannerRows[0], id: 'intro-v24', heading_en: 'Reconnect Recovered Hero v24' }];
        const v24Frame = JSON.stringify({
          topic: 'realtime:sohojkor-cms-publication',
          event: 'postgres_changes',
          payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', commit_timestamp: '2026-12-11T16:00:00Z', record: { resource: 'banner', revision: 24 } } },
        });
        sendWsText(sockA, v24Frame);
        await Promise.all([devA, devB].map((p) => p.waitForFunction(() => {
          const h1 = document.querySelector('[data-testid="home2-desktop-hero"] .home2-slider2__copy h1');
          return Boolean(h1 && (h1.textContent || '').includes('Reconnect Recovered Hero v24'));
        }, { timeout: 6000 })));
        assert.equal(await devA.evaluate(() => window.__rev39Mount), 'device-a');
        assert.equal(await devB.evaluate(() => window.__rev39Mount), 'device-b');

        // Numeric-string bigint revision (v25) followed by integer revision (v26) with commit_timestamp -> both accepted cleanly without watermark poisoning
        rtBannerRows = [{ ...rtBannerRows[0], id: 'intro-v25-str', heading_en: 'String Revision Hero v25' }];
        const strRevFrame = JSON.stringify({
          topic: 'realtime:sohojkor-cms-publication',
          event: 'postgres_changes',
          payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', commit_timestamp: '2026-12-11T17:00:00Z', record: { resource: 'banner', revision: '25' } } },
        });
        for (const s of rtJoinedSockets) sendWsText(s, strRevFrame);
        await Promise.all([devA, devB].map((p) => p.waitForFunction(() => {
          const h1 = document.querySelector('[data-testid="home2-desktop-hero"] .home2-slider2__copy h1');
          return Boolean(h1 && (h1.textContent || '').includes('String Revision Hero v25'));
        }, { timeout: 6000 })));

        rtBannerRows = [{ ...rtBannerRows[0], id: 'intro-v26', heading_en: 'Post-String Integer Hero v26' }];
        const v26Frame = JSON.stringify({
          topic: 'realtime:sohojkor-cms-publication',
          event: 'postgres_changes',
          payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', commit_timestamp: '2026-12-11T17:05:00Z', record: { resource: 'banner', revision: 26 } } },
        });
        for (const s of rtJoinedSockets) sendWsText(s, v26Frame);
        await Promise.all([devA, devB].map((p) => p.waitForFunction(() => {
          const h1 = document.querySelector('[data-testid="home2-desktop-hero"] .home2-slider2__copy h1');
          return Boolean(h1 && (h1.textContent || '').includes('Post-String Integer Hero v26'));
        }, { timeout: 6000 })));

        // Authorization fail-closed: Device C receives phx_reply status:error -> stops cleanly with 0 reconnect loops & 0 phantom refetches
        rtRejectNextJoin = true;
        const bannersBeforeC = rtBannerRequests;
        const logosBeforeC = rtLogoRequests;
        await devC.goto(`${rtAppUrl}/`, { waitUntil: 'networkidle' });
        await new Promise((r) => setTimeout(r, 1800));
        assert.equal(rtRejectedJoins, 1, `Rev39 M18: Unauthorized Device C must fail closed after 1 rejected join without reconnect loops, got ${rtRejectedJoins}`);
        assert.equal(rtBannerRequests, bannersBeforeC + 1, `Rev39 M18: Unauthorized Device C must only make initial banner fetch (0 polling/reconnect fetches)`);
        assert.equal(rtLogoRequests, logosBeforeC + 1, `Rev39 M18: Unauthorized Device C must only make initial logo fetch (0 polling/reconnect fetches)`);

        // Pre-authorization frame rejection + Initial connection failure recovery on isolated Device D:
        rtRejectNextJoin = false;
        rtDropNextInitialHandshake = true;
        rtInjectPreAuthOnce = true;
        const bannersBeforeD = rtBannerRequests;
        await devD.goto(`${rtAppUrl}/`, { waitUntil: 'networkidle' });
        await devD.evaluate(() => { window.__rev39Mount = 'device-d'; });
        const dDropDeadline = Date.now() + 5000;
        while (rtDroppedInitialHandshakes < 1 && Date.now() < dDropDeadline) await new Promise((r) => setTimeout(r, 40));
        assert.equal(rtDroppedInitialHandshakes, 1, 'Rev39 M18: Expected Device D initial handshake failure to be simulated');
        // Forged pre-auth v999 must NOT trigger a refetch; commit v27 while Device D initial socket is offline retrying
        await new Promise((r) => setTimeout(r, 150));
        assert.equal(rtBannerRequests, bannersBeforeD + 1, 'Rev39 M18: Forged pre-authorization frame must trigger 0 refetches on Device D');
        rtBannerRows = [{ ...rtBannerRows[0], id: 'intro-v27', heading_en: 'Initial Outage Recovered Hero v27' }];
        rtLogoRow = { id: 'primary', image_path: 'logos/sohojkor-logo-v18.jpg', version: 27 };
        await devD.waitForFunction(() => {
          const h1 = document.querySelector('[data-testid="home2-desktop-hero"] .home2-slider2__copy h1');
          const logoEl = [...document.querySelectorAll('[data-testid="home2-sohojkor-logo"]')].find((n) => n.getBoundingClientRect().width > 0);
          return Boolean(
            h1 &&
              (h1.textContent || '').includes('Initial Outage Recovered Hero v27') &&
              logoEl &&
              (logoEl.getAttribute('src') || '').includes('sohojkor-logo-v18.jpg?v=27')
          );
        }, { timeout: 8000 });
        assert.equal(await devD.evaluate(() => window.__rev39Mount), 'device-d');
        assert.equal(rtBannerRequests, bannersBeforeD + 2, 'Rev39 M18: Device D must issue only 1 initial fetch + 1 post-failure recovery fetch (pre-auth frames dropped)');
        assert.deepEqual(rtErrors, [], `Rev39 M18 cross-session Realtime errors: ${rtErrors.join(' | ')}`);
      } finally {
        await ctxA.close();
        await ctxB.close();
        await ctxC.close();
        await ctxD.close();
        await rtViteServer.close();
        for (const s of rtJoinedSockets) s.destroy();
        await new Promise((resolve) => rtBackendServer.close(resolve));
      }
      consumerProofs['M18-cms-realtime-client'] = {
        status: 'PASS',
        scenarioId: 'A10-Home2-copy-A06',
        verifiedClauses: [
          'two_isolated_browser_contexts_joined_phoenix_v1_realtime_with_access_token',
          'postgres_changes_logo_push_updates_both_devices_without_reload_or_banner_refetch',
          'postgres_changes_banner_notice_updates_both_devices_without_reload_or_logo_refetch',
          'public_broadcast_does_not_invalidate_authoritative_publication',
          'post_drop_reconnect_recovers_missed_publication_without_reload',
          'commit_timestamp_and_string_integer_revisions_do_not_poison_authoritative_watermark',
          'unauthorized_phx_reply_fails_closed_zero_reconnect_loops_zero_console_errors',
          'pre_authorization_frames_dropped_without_watermark_poisoning',
          'initial_connection_failure_recovers_missed_publications',
        ],
        detail: 'Verified Citizen cross-session Supabase Realtime client across isolated BrowserContexts (Device A, Device B, unauthorized Device C, initial-outage/pre-auth Device D) proving access_token join to public.taxpay_cms_publication_notices, forged public broadcast rejection, pre-authorization frame rejection, live postgres_changes (logo & banner notices), initial connection failure & post-drop reconnect catch-up, string/integer revision monotonicity, deduplication, and fail-closed authorization with zero polling; remote Office->SQL publisher remains Lane E external gate',
      };

      return {
        detail: 'Verified EN/BN sentence-case Home2 cards, desktop/mobile strict typography, decoded banner imagery, real-byte CMS logo broken->fallback->valid live recovery, two-device isolated WebSocket Realtime push, slide switching, CTAs, and reduced-motion compliance',
        observedAssertions: ['home2_copy_and_hero_geometry_en_bn', 'us034_t02_decoded_banners_and_reduced_motion', 'us029_t01_cms_logo_live_broadcast_recovery', 'm18_two_device_realtime_cms_client_push'],
      };
    });

    await runScenario('DS-phase1-design-system-closure', async () => {
      await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      const isUser1 = await page.evaluate(() => {
        try {
          const raw = window.localStorage.getItem('sohojkor_auth_session_v2') || '';
          return raw.includes('882349102384');
        } catch {
          return false;
        }
      });
      if (!isUser1 || (await page.locator('[data-testid="taxpayer-rail-pay-trigger"], [data-testid="citizen-mobile-menu-trigger"]').count()) === 0) {
        await page.goto(`${baseUrl}/login?returnTo=/dashboard`, { waitUntil: 'networkidle' });
        const logoutBtn = page.locator('#citizen-login-modal').getByRole('button', { name: /Logout|লগআউট/i });
        if ((await logoutBtn.count()) > 0 && (await logoutBtn.isVisible().catch(() => false))) {
          await logoutBtn.click();
        }
        await selectDemoAccount(page, 'user1', /user1.*882349102384/i);
        await page.getByLabel(/^Password/i).fill('user1');
        await page.getByRole('button', { name: /^(Login|লগইন)$/i }).click();
        await submitValidOtp(page, '123456');
        await page.waitForURL('**/dashboard');
      }
      for (let i = 0; i < 6; i += 1) {
        const dlg = page.locator('#first-login-notice-dialog');
        if (i === 0) await dlg.waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
        if (!(await dlg.isVisible().catch(() => false))) break;
        await dlg.getByRole('button', { name: /Acknowledge|Close notification/i }).first().click();
        await page.waitForTimeout(100);
      }

      const gotoInner = async (route) => {
        await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded' });
        await page.locator('[data-testid="app-page-container-inner"]').waitFor({ state: 'visible', timeout: 20000 });
        await page.waitForTimeout(80);
      };

      // 1. Consistent 1300px AppPageContainer width across signed-in workspace AND public inner pages at 1280/1440/1920
      for (const route of ['/dashboard', '/history', '/beneficiaries', '/ledger', '/support']) {
        await page.setViewportSize({ width: 1280, height: 900 });
        await gotoInner(route);
        for (const vpWidth of [1280, 1440, 1920]) {
          await page.setViewportSize({ width: vpWidth, height: 900 });
          await page.waitForTimeout(50);
          const geom = await page.evaluate(() => {
            const container = document.querySelector('[data-testid="app-page-container-inner"]');
            if (!container) return null;
            const cs = getComputedStyle(container);
            const rect = container.getBoundingClientRect();
            return {
              maxWidth: cs.maxWidth,
              width: Math.round(rect.width),
              docOverflow: document.documentElement.scrollWidth > window.innerWidth,
            };
          });
          assert.ok(geom, `AppPageContainer missing on ${route} at ${vpWidth}px`);
          assert.equal(geom.maxWidth, '1300px', `${route} AppPageContainer maxWidth must be 1300px at ${vpWidth}px, got ${geom.maxWidth}`);
          assert.ok(geom.width <= 1300, `${route} AppPageContainer rendered width ${geom.width}px exceeds 1300px at ${vpWidth}px`);
          assert.equal(geom.docOverflow, false, `${route} must not overflow horizontally at ${vpWidth}px`);
        }
      }

      // 2. Same-row desktop table toolbars (heading left, search/filter right) + zero desktop table horizontal overflow + 14px/400 th & 16px/400 td
      const tableRoutes = [
        { route: '/dashboard', expectSameRow: true },
        { route: '/history', expectSameRow: true },
        { route: '/history?tab=received', expectSameRow: true },
        { route: '/history?tab=activity', expectSameRow: true },
        { route: '/beneficiaries', expectSameRow: true },
        { route: '/ledger', expectSameRow: true },
        { route: '/corrections', expectSameRow: true },
        { route: '/drafts', expectSameRow: false },
        { route: '/certificates', expectSameRow: false },
      ];
      for (const entry of tableRoutes) {
        await page.setViewportSize({ width: 1280, height: 900 });
        await gotoInner(entry.route);
        for (const vpWidth of [1280, 1440]) {
          await page.setViewportSize({ width: vpWidth, height: 900 });
          await page.waitForTimeout(50);
          const check = await page.evaluate((expectSameRow) => {
            const tables = [...document.querySelectorAll('table')].filter((t) => {
              const r = t.getBoundingClientRect();
              return r.width > 0 && r.height > 0;
            });
            const overflowIssues = [];
            const fontIssues = [];
            for (const table of tables) {
              const scroller = table.closest('.MuiTableContainer-root, .overflow-x-auto') || table.parentElement;
              const sw = Math.round(scroller.scrollWidth);
              const cw = Math.round(scroller.clientWidth);
              if (sw > cw + 1) {
                overflowIssues.push(`${table.getAttribute('data-testid') || 'table'}:${sw}>${cw}`);
              }
              const th = table.querySelector('thead th');
              if (th) {
                const thCs = getComputedStyle(th);
                if (parseFloat(thCs.fontSize) !== 14 || Number(thCs.fontWeight) !== 400) {
                  fontIssues.push(`th:${thCs.fontSize}/${thCs.fontWeight}`);
                }
              }
              const td = table.querySelector('tbody td');
              if (td) {
                const tdCs = getComputedStyle(td);
                if (parseFloat(tdCs.fontSize) !== 16 || Number(tdCs.fontWeight) !== 400) {
                  fontIssues.push(`td:${tdCs.fontSize}/${tdCs.fontWeight}`);
                }
              }
            }
            let sameRowOk = true;
            let sameRowDebug = '';
            if (expectSameRow) {
              const toolbar =
                document.querySelector('[data-testid="beneficiaries-toolbar-primary-row"]') ||
                document.querySelector('[data-testid="history-toolbar-primary-row"]') ||
                document.querySelector('[data-testid="ledger-toolbar-primary-row"]') ||
                document.querySelector('[data-testid="app-table-toolbar-primary-row"]');
              const heading = toolbar?.querySelector('h2, h3');
              const control = toolbar?.querySelector('input, [role="combobox"], button');
              if (!toolbar || !heading || !control) {
                sameRowOk = false;
                sameRowDebug = 'missing toolbar/heading/control';
              } else {
                const headingBlock = heading.parentElement && heading.parentElement !== toolbar ? heading.parentElement : heading;
                const hr = headingBlock.getBoundingClientRect();
                const cr = control.getBoundingClientRect();
                sameRowOk = hr.bottom > cr.top && cr.bottom > hr.top && cr.left >= hr.right - 2;
                sameRowDebug = `h(${Math.round(hr.top)}..${Math.round(hr.bottom)},r=${Math.round(hr.right)}) c(${Math.round(cr.top)}..${Math.round(cr.bottom)},l=${Math.round(cr.left)})`;
              }
            }
            return { tableCount: tables.length, overflowIssues, fontIssues, sameRowOk, sameRowDebug };
          }, entry.expectSameRow);
          assert.deepEqual(check.overflowIssues, [], `${entry.route} desktop (${vpWidth}px) table horizontal overflow: ${check.overflowIssues.join(', ')}`);
          assert.deepEqual(check.fontIssues, [], `${entry.route} desktop (${vpWidth}px) table typography drift: ${check.fontIssues.join(', ')}`);
          assert.equal(check.sameRowOk, true, `${entry.route} desktop (${vpWidth}px) toolbar heading & search/filter must share row 1 (${check.sameRowDebug})`);
        }
      }

      // Check /ledger Financial, Payment Lifecycle (12 cols), and Simulation Lifecycle (10 cols) specifically for zero horizontal overflow at 1280px
      await page.setViewportSize({ width: 1280, height: 900 });
      await gotoInner('/ledger');
      const measureLedgerOverflow = async () => page.evaluate(() => {
        return [...document.querySelectorAll('[data-testid="event-ledger-table"], [data-testid="financial-ledger-table"]')]
          .map((t) => {
            const scroller = t.closest('.overflow-x-auto') || t.parentElement;
            return { id: t.getAttribute('data-testid'), cols: t.querySelectorAll('thead th').length, sw: Math.round(scroller.scrollWidth), cw: Math.round(scroller.clientWidth) };
          })
          .filter((x) => x.sw > x.cw + 1);
      });
      assert.deepEqual(await measureLedgerOverflow(), [], '/ledger financial table must have zero horizontal overflow on desktop');
      const paymentsFilterBtn = page.getByTestId('ledger-filter-payments');
      if (await paymentsFilterBtn.isVisible().catch(() => false)) {
        await paymentsFilterBtn.click();
        await page.getByTestId('event-ledger-table').waitFor({ state: 'visible', timeout: 4000 }).catch(() => {});
        assert.deepEqual(await measureLedgerOverflow(), [], '/ledger Payment Lifecycle (12 cols) must have zero horizontal overflow on desktop');
      }
      const simBtn = page.getByTestId('ledger-source-simulation');
      if (await simBtn.isVisible().catch(() => false)) {
        await simBtn.click();
        await page.waitForTimeout(100);
        assert.deepEqual(await measureLedgerOverflow(), [], '/ledger Simulation financial view must have zero horizontal overflow on desktop');
        if (await paymentsFilterBtn.isVisible().catch(() => false)) {
          await paymentsFilterBtn.click();
          await page.waitForTimeout(100);
          assert.deepEqual(await measureLedgerOverflow(), [], '/ledger Simulation lifecycle (10 cols) must have zero horizontal overflow on desktop');
        }
        const recBtn = page.getByTestId('ledger-source-recorded');
        if (await recBtn.isVisible().catch(() => false)) await recBtn.click();
      }

      // 3. Verify EN/BN fonts + Light/Dark semantic tokens (2 neutral text colors, <=3 status families, hover/selected states)
      const checkThemeTokens = async (modeLabel) => {
        const tokens = await page.evaluate(() => {
          const rs = getComputedStyle(document.documentElement);
          const get = (v) => rs.getPropertyValue(v).trim();
          return {
            bodyFont: getComputedStyle(document.body).fontFamily,
            rootPx: parseFloat(rs.fontSize),
            text: get('--citizen-text'),
            muted: get('--citizen-muted'),
            hover: get('--citizen-surface-hover'),
            selected: get('--citizen-surface-selected'),
            successText: get('--citizen-status-success-text'),
            warningText: get('--citizen-status-warning-text'),
            errorText: get('--citizen-status-error-text'),
          };
        });
        assert.equal(tokens.rootPx, 16, `${modeLabel}: root fontSize must be 16px`);
        assert.match(tokens.bodyFont, /Poppins/);
        assert.match(tokens.bodyFont, /Noto Sans Bengali/);
        assert.ok(tokens.text && tokens.muted && tokens.text !== tokens.muted, `${modeLabel}: two distinct neutral text tokens required`);
        assert.ok(tokens.hover && tokens.selected, `${modeLabel}: hover and selected surface tokens required`);
        assert.ok(tokens.successText && tokens.warningText && tokens.errorText, `${modeLabel}: semantic status tokens required`);
        return tokens;
      };
      const lightTokens = await checkThemeTokens('Light EN');
      await gotoInner('/profile');
      await setThemeMode(page, 'dark');
      await page.getByTestId('rail-lang-switch').click();
      const darkTokens = await checkThemeTokens('Dark BN');
      assert.notEqual(darkTokens.text, lightTokens.text, 'Dark mode must switch --citizen-text token');
      // Restore Light + EN
      await page.getByTestId('rail-lang-switch').click();
      await setThemeMode(page, 'light');

      // 4. Verify rendered Frequent Heads in /all-taxes Stage 2: isolated deterministic fixture (no cross-scenario contamination), 5-record max cap (6->5), frequency+recency ranking, 240px equal cards, 22-grapheme ellipsis + tooltip + Escape, keyboard nav, hidden scrollbar, outside scroll controls
      const prevDomainRaw = await page.evaluate(() => {
        const key = 'sohojkor_domain_acct_882349102384';
        const raw = window.localStorage.getItem(key);
        const data = raw ? JSON.parse(raw) : { transactions: [] };
        const mkTx = (id, headId, code, nameEn, nameBn, createdAt) => ({
          id,
          transactionRef: `SOHO-2026-DSFREQ-${id}`,
          taxpayerTin: '882349102384',
          taxpayerName: 'Md. Rafiqul Islam',
          ownerScope: 'acct_882349102384',
          originMode: 'signed_in',
          category: 'source_tax',
          items: [{
            headId,
            headCode: code,
            headNameEn: nameEn,
            headNameBn: nameBn,
            assessmentYear: '2026-2027',
            amount: 1500,
            taxpayerTin: '882349102384',
            taxpayerName: 'Md. Rafiqul Islam',
            category: 'source_tax',
          }],
          totalAmount: 1500,
          paymentChannel: 'bKash',
          paymentChannelMode: 'NOW',
          status: 'Completed',
          createdAt,
          challanNumber: `NBR-DSFREQ-${id}`,
          bankRef: `BK-DSFREQ-${id}`,
        });
        const seeded = [
          // Head 2 (34 chars > 22) used 4 times -> must rank #1
          mkTx('f1', '2', '16F', 'Distributing Excess Stock dividend', 'স্টক ডিভিডেন্ড কর', '2026-04-10T10:00:00Z'),
          mkTx('f2', '2', '16F', 'Distributing Excess Stock dividend', 'স্টক ডিভিডেন্ড কর', '2026-04-09T10:00:00Z'),
          mkTx('f3', '2', '16F', 'Distributing Excess Stock dividend', 'স্টক ডিভিডেন্ড কর', '2026-04-08T10:00:00Z'),
          mkTx('f4', '2', '16F', 'Distributing Excess Stock dividend', 'স্টক ডিভিডেন্ড কর', '2026-04-07T10:00:00Z'),
          // Head 4 (46 chars > 22) used 3 times -> must rank #2
          mkTx('f5', '4', '19AAAA', 'Tax for undisclosed investment in stock market', 'শেয়ারবাজারে অপ্রদর্শিত অর্থ বিনিয়োগে কর', '2026-04-06T10:00:00Z'),
          mkTx('f6', '4', '19AAAA', 'Tax for undisclosed investment in stock market', 'শেয়ারবাজারে অপ্রদর্শিত অর্থ বিনিয়োগে কর', '2026-04-05T10:00:00Z'),
          mkTx('f7', '4', '19AAAA', 'Tax for undisclosed investment in stock market', 'শেয়ারবাজারে অপ্রদর্শিত অর্থ বিনিয়োগে কর', '2026-04-04T10:00:00Z'),
          // Heads 8, 9, 11 used twice each -> recency breaks ties (#3=8, #4=9, #5=11); Head 13 used once -> excluded by 5-record cap
          mkTx('f8', '8', '50', 'Deduction from Salary', 'বেতন হতে উৎস কর', '2026-04-03T10:00:00Z'),
          mkTx('f9', '8', '50', 'Deduction from Salary', 'বেতন হতে উৎস কর', '2026-04-02T10:00:00Z'),
          mkTx('f10', '9', '50A', 'Deduction on discount of Bangladesh Bank Bill', 'বাংলাদেশ ব্যাংক বিল উৎস কর', '2026-04-01T10:00:00Z'),
          mkTx('f11', '9', '50A', 'Deduction on discount of Bangladesh Bank Bill', 'বাংলাদেশ ব্যাংক বিল উৎস কর', '2026-03-31T10:00:00Z'),
          mkTx('f12', '11', '51', 'Deduction on interest on securities', 'সিকিউরিটিস এর সুদের উপর উৎস কর', '2026-03-30T10:00:00Z'),
          mkTx('f13', '11', '51', 'Deduction on interest on securities', 'সিকিউরিটিস এর সুদের উপর উৎস কর', '2026-03-29T10:00:00Z'),
          mkTx('f14', '13', '52(1)(b)', 'Supply of Goods', 'পণ্য সরবরাহ উৎস কর', '2026-01-01T10:00:00Z'),
        ];
        window.localStorage.setItem(key, JSON.stringify({ ...data, transactions: seeded }));
        return raw;
      });
      try {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(`${baseUrl}/all-taxes`, { waitUntil: 'domcontentloaded' });
        await page.locator('#shared-pay-tax-modal').waitFor({ state: 'visible', timeout: 10000 });
        const startNewBtn = page.getByTestId('alltax-start-new-btn');
        if (await startNewBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
          await startNewBtn.click();
        }
        await page.getByTestId('alltax-own-taxpayer-checkbox').click();
        await page.getByTestId('alltax-continue-heads-btn').click();
        const freqContainer = page.getByTestId('frequent-tax-heads');
        await freqContainer.waitFor({ state: 'visible', timeout: 5000 });
        const freqMetrics = await freqContainer.evaluate((root) => {
          const track = root.querySelector('[role="group"]');
          const cards = [...root.querySelectorAll('[data-testid^="frequent-head-btn-"]')];
          const prev = root.querySelector('[data-testid="frequent-heads-prev"]');
          const next = root.querySelector('[data-testid="frequent-heads-next"]');
          return {
            count: cards.length,
            ids: cards.map((c) => c.getAttribute('data-testid')),
            widths: cards.map((c) => Math.round(c.getBoundingClientRect().width)),
            firstCardText: cards[0]?.textContent || '',
            scrollbarWidth: track ? getComputedStyle(track).scrollbarWidth : '',
            hasOverflow: track ? track.scrollWidth > track.clientWidth + 1 : false,
            prevExists: Boolean(prev),
            nextExists: Boolean(next),
            outsideTrack: Boolean(prev && next && track && !track.contains(prev) && !track.contains(next)),
          };
        });
        assert.equal(freqMetrics.count, 5, `Frequent heads must cap at 5 cards when >=6 distinct heads exist, got ${freqMetrics.count}`);
        assert.deepEqual(
          freqMetrics.ids,
          ['frequent-head-btn-2', 'frequent-head-btn-4', 'frequent-head-btn-8', 'frequent-head-btn-9', 'frequent-head-btn-11'],
          `Frequent heads must preserve exact frequency + recency ranking, got ${freqMetrics.ids.join(', ')}`
        );
        assert.equal(freqMetrics.ids.includes('frequent-head-btn-13'), false, 'Lowest-ranked 6th head (id 13) must be excluded by 5-record cap');
        for (const w of freqMetrics.widths) {
          assert.ok(Math.abs(w - 240) <= 2, `Frequent head card width must be 240px (±2px), got ${w}px`);
        }
        assert.match(freqMetrics.firstCardText, /…/, 'Long frequent head label (>22 graphemes) must truncate with ellipsis');
        assert.equal(freqMetrics.scrollbarWidth, 'none', 'Frequent heads track must hide scrollbar');
        assert.equal(freqMetrics.hasOverflow, true, '5 x 240px frequent head cards must overflow desktop left pane');
        assert.equal(freqMetrics.prevExists && freqMetrics.nextExists, true, 'Frequent heads prev/next controls must render when overflowing');
        assert.equal(freqMetrics.outsideTrack, true, 'Frequent heads prev/next controls must render outside the card track');

        // Focus -> full-text tooltip visible -> Escape dismisses tooltip WITHOUT closing modal -> ArrowRight/End/ArrowLeft/Home keyboard navigation
        const cards = freqContainer.locator('[data-testid^="frequent-head-btn-"]');
        await cards.first().focus();
        const tooltip = freqContainer.locator('[role="tooltip"]');
        await tooltip.waitFor({ state: 'visible', timeout: 3000 });
        assert.match(await tooltip.innerText(), /Distributing Excess Stock dividend/, 'Tooltip must expose full untruncated head label');
        await page.keyboard.press('Escape');
        await tooltip.waitFor({ state: 'hidden', timeout: 3000 });
        assert.equal(await page.locator('#shared-pay-tax-modal').isVisible(), true, 'Escape on frequent-head tooltip must not close parent modal');

        await cards.first().focus();
        await page.keyboard.press('ArrowRight');
        assert.equal(await cards.nth(1).evaluate((el) => document.activeElement === el), true, 'ArrowRight must focus card 2');
        await page.keyboard.press('End');
        assert.equal(await cards.nth(4).evaluate((el) => document.activeElement === el), true, 'End must focus card 5');
        await page.keyboard.press('ArrowLeft');
        assert.equal(await cards.nth(3).evaluate((el) => document.activeElement === el), true, 'ArrowLeft must focus card 4');
        await page.keyboard.press('Home');
        assert.equal(await cards.first().evaluate((el) => document.activeElement === el), true, 'Home must focus card 1');
      } finally {
        await page.evaluate((raw) => {
          const key = 'sohojkor_domain_acct_882349102384';
          if (raw === null) window.localStorage.removeItem(key);
          else window.localStorage.setItem(key, raw);
        }, prevDomainRaw);
      }

      return {
        detail: 'Verified 1300px AppPageContainer parity, same-row desktop toolbars, zero desktop table overflow, EN/BN typography, Light/Dark tokens, and Frequent Heads (5-cap, ranking, 240px cards, 22-grapheme ellipsis+tooltip, keyboard nav, hidden scrollbar, outside controls)',
        observedAssertions: ['app_page_container_1300px_parity', 'same_row_table_toolbars_and_zero_desktop_overflow', 'frequent_heads_5cap_ranking_keyboard_and_tooltip'],
      };
    });

    if (firstFailure) throw firstFailure;
    assert.deepEqual(errors, []);
    return 'CI interactive browser checks (15 Granular Checkpoints: B01-B11, A01, A02-A06, A10, DS-phase1) PASS';
  } finally {
    const resolvedSourceSha = options.sourceSha || process.env.GITHUB_SHA || process.env.SOURCE_SHA || null;
    const resolvedSourceDigest = options.sourceDigest || process.env.SOURCE_DIGEST || null;
    const reportPayload = {
      sourceSha: resolvedSourceSha,
      sourceDigest: resolvedSourceDigest,
      generatedAt: new Date().toISOString(),
      totalConsoleErrors: errors.length,
      scenarios: scenarioEvidence,
      consumerProofs,
    };
    const jsonOutPath = options.jsonOutPath || process.env.CI_BROWSER_REPORT_PATH;
    if (jsonOutPath) {
      const fs = require('node:fs');
      const path = require('node:path');
      fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
      fs.writeFileSync(jsonOutPath, `${JSON.stringify(reportPayload, null, 2)}\n`, 'utf8');
    }
    console.log(`[SCENARIO_EVIDENCE_JSON] ${JSON.stringify(reportPayload)}`);
    page.off('pageerror', onPageError);
    page.off('console', onConsole);
  }
}

module.exports = { runInteractiveChecks, collectTypographyViolations };

function loadPlaywrightChromium() {
  try {
    const pw = require('playwright');
    return { chromium: pw.chromium, launchOptions: {} };
  } catch {
    const fs = require('node:fs');
    const pw = require('/usr/local/share/bun-global/node_modules/playwright-core');
    const bundled = '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';
    const launchOptions = fs.existsSync(bundled) ? { executablePath: bundled, headless: true } : { headless: true };
    return { chromium: pw.chromium, launchOptions };
  }
}

if (require.main === module) {
  const { chromium, launchOptions } = loadPlaywrightChromium();
  const baseUrlArg = process.argv.find((a) => a.startsWith('--base-url='));
  const jsonArg = process.argv.find((a) => a.startsWith('--json-out='));
  const jsonOutPath = jsonArg ? jsonArg.slice('--json-out='.length) : undefined;
  const shaArg = process.argv.find((a) => a.startsWith('--source-sha='));
  const sourceSha = shaArg ? shaArg.slice('--source-sha='.length) : undefined;
  const digestArg = process.argv.find((a) => a.startsWith('--source-digest='));
  const sourceDigest = digestArg ? digestArg.slice('--source-digest='.length) : undefined;
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const onlyScenarios = onlyArg
    ? new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
    : undefined;
  (async () => {
    let viteServer = null;
    let targetUrl = baseUrlArg ? baseUrlArg.slice('--base-url='.length) : '';
    if (!targetUrl) {
      const { createServer } = await import('vite');
      viteServer = await createServer({
        cacheDir: 'node_modules/.vite-ci-browser',
        server: { host: '127.0.0.1', port: 4174, strictPort: true, hmr: false, watch: null },
      });
      await viteServer.listen();
      targetUrl = 'http://127.0.0.1:4174';
    }
    const browser = await chromium.launch(launchOptions);
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const summary = await runInteractiveChecks(page, targetUrl, { jsonOutPath, sourceSha, sourceDigest, onlyScenarios });
      console.log(summary);
    } finally {
      await browser.close();
      if (viteServer) await viteServer.close();
    }
  })()
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => {
      process.exit(process.exitCode || 0);
    });
}
