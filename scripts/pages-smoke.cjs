const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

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

async function assertNoMobileNavbarOverflow(page, routeLabel) {
  for (const vp of [
    { width: 320, height: 568 },
    { width: 375, height: 812 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    // Home switches React layouts asynchronously after matchMedia changes.
    if (routeLabel === 'home') {
      await page.locator('[data-testid="home2-root"][data-viewport="mobile"]').waitFor({ state: 'visible' });
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const metrics = await page.evaluate(() => {
      const vw = window.innerWidth;
      const docOverflow = document.documentElement.scrollWidth > vw;
      const header = document.querySelector('header');
      const headerOverflow = header ? header.scrollWidth > vw : false;
      const clippedControls = Array.from(document.querySelectorAll('header a, header button')).filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && (rect.left < -1 || rect.right > vw + 1);
      }).length;
      const offenders = docOverflow || headerOverflow || clippedControls
        ? Array.from(document.querySelectorAll('body *')).map(el => {
            const rect = el.getBoundingClientRect();
            return { tag: el.tagName, testId: el.getAttribute('data-testid'), className: el.getAttribute('class'),
              left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width),
              scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, overflowX: getComputedStyle(el).overflowX };
          }).filter(el => el.width > 0 && (el.right > vw + 1 || el.left < -1)).slice(0, 40)
        : [];
      return { vw, docOverflow, headerOverflow, clippedControls, documentWidth: document.documentElement.scrollWidth,
        homeViewport: document.querySelector('[data-testid="home2-root"]')?.getAttribute('data-viewport'), offenders };
    });
    if (metrics.docOverflow || metrics.headerOverflow || metrics.clippedControls) {
      console.error('Viewport diagnostics:', routeLabel, JSON.stringify(metrics));
    }
    assert.equal(metrics.docOverflow, false, `${routeLabel} overflowX at ${vp.width}px`);
    assert.equal(metrics.headerOverflow, false, `${routeLabel} header overflow at ${vp.width}px`);
    assert.equal(metrics.clippedControls, 0, `${routeLabel} clipped header control at ${vp.width}px`);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  if (routeLabel === 'home') {
    await page.locator('[data-testid="home2-root"][data-viewport="desktop"]').waitFor({ state: 'visible' });
  }
}

(async () => {
  const { chromium, launchOptions } = loadPlaywrightChromium();
  const browser = await chromium.launch(launchOptions);
  try {
    const page = await browser.newPage();
    await page.addInitScript(() =>
      localStorage.setItem('sohojkor_user', JSON.stringify({ name: 'PRIVATE_SENTINEL', tin: 'PRIVATE_SENTINEL' }))
    );
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('response', (response) => {
      if (response.url().startsWith('http://127.0.0.1:4173/') && response.status() >= 400) {
        errors.push(`${response.status()} ${response.url()}`);
      }
    });

    const base = 'http://127.0.0.1:4173/Nbr-taxpay-v2/';
    const BUSINESS_BACKEND_ORIGIN = 'https://gmuhitmaynfhipcvbvkh.supabase.co';
    let forbiddenBusinessCmsReads = 0;
    page.on('request', (request) => {
      try {
        const reqUrl = new URL(request.url());
        if (
          reqUrl.origin === BUSINESS_BACKEND_ORIGIN &&
          /\/rest\/v1\/(?:taxpay_site_banners|taxpay_site_logo|taxpay_cms_publication_notices)/.test(reqUrl.pathname)
        ) {
          forbiddenBusinessCmsReads += 1;
        }
      } catch {
        // ignore non-http URLs
      }
    });

    const expectedCmsBackend = process.env.EXPECTED_PUBLIC_CMS_SUPABASE_URL;
    const expectedCmsKey = process.env.EXPECTED_PUBLIC_CMS_SUPABASE_KEY;
    const expectedBackend = process.env.EXPECTED_PUBLIC_SUPABASE_URL;
    const expectedKey = process.env.EXPECTED_PUBLIC_SUPABASE_KEY;
    const cmsOriginToVerify = expectedCmsBackend || (expectedBackend && expectedBackend !== BUSINESS_BACKEND_ORIGIN ? expectedBackend : '');
    const cmsKeyToVerify = expectedCmsBackend ? expectedCmsKey : (cmsOriginToVerify ? expectedKey : '');

    if (cmsOriginToVerify || expectedCmsKey) {
      assert.ok(cmsOriginToVerify && cmsKeyToVerify && cmsKeyToVerify.startsWith('sb_publishable_'), 'Incomplete Original CMS connected-preview verification configuration');
      const routes = ['/rest/v1/taxpay_site_banners', '/rest/v1/taxpay_site_logo'];
      const responses = routes.map(path => page.waitForResponse(response => {
        const url = new URL(response.url());
        return url.origin === cmsOriginToVerify && url.pathname === path && response.request().method() === 'GET' && response.ok();
      }, {timeout: 30000}));
      const [, ...reads] = await Promise.all([page.goto(base, { waitUntil: 'networkidle' }), ...responses]);
      for (const response of reads) {
        const headers = await response.request().allHeaders();
        assert.ok(headers.apikey === cmsKeyToVerify, 'Browser used an unexpected public CMS key');
        const payload = await response.json();
        assert.ok(Array.isArray(payload), 'Public CMS response must be an array');
      }
      assert.equal(forbiddenBusinessCmsReads, 0, 'CMS branding must never query the business database');
      console.log(`Connected preview: verified actual browser GET responses for banner and logo CMS on ${cmsOriginToVerify} (0 business-DB CMS reads)`);
    } else {
      await page.goto(base, { waitUntil: 'networkidle' });
      assert.equal(forbiddenBusinessCmsReads, 0, 'CMS branding must never query the business database');
    }
    await page.locator('main h1').first().waitFor({ state: 'visible' });
    await page.getByText('Experimental read-only UI preview', { exact: false }).waitFor({ state: 'visible' });
    assert.equal(await page.getByText('PRIVATE_SENTINEL', { exact: false }).count(), 0);
    await assertNoMobileNavbarOverflow(page, 'home');

    const heroPrimaryBtn = page.getByTestId('home2-pay');
    await heroPrimaryBtn.waitFor({ state: 'visible' });
    assert.equal((await heroPrimaryBtn.innerText()).trim(), 'Pay income tax');
    await heroPrimaryBtn.click();
    await page.waitForURL('**/#/all-taxes');
    await page.locator('main h1').first().waitFor({ state: 'visible' });
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('main h1').first().waitFor({ state: 'visible' });
    await assertNoMobileNavbarOverflow(page, 'all-taxes-en');

    await page.goto(base + '#/history', { waitUntil: 'networkidle' });
    await page.locator('main h1').first().waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('toggle-filters-btn').isDisabled(), true);
    assert.equal(await page.getByTestId('history-export-btn').isDisabled(), true);
    assert.equal(await page.locator('main input').first().isDisabled(), true);
    await assertNoMobileNavbarOverflow(page, 'history-en');

    // Verify both directions using the shared control ID, not an English-only tooltip.
    await page.setViewportSize({ width: 320, height: 568 });
    const langSwitch = page.getByTestId('navbar-lang-switch');
    await langSwitch.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    assert.match(await langSwitch.getAttribute('aria-label'), /Switch Language/);
    await langSwitch.click();
    await page.waitForFunction(() => document.documentElement.lang === 'bn');
    assert.match(await langSwitch.getAttribute('aria-label'), /ভাষা পরিবর্তন করুন/);
    await assertNoMobileNavbarOverflow(page, 'history-bn');
    await page.setViewportSize({ width: 320, height: 568 });
    await langSwitch.waitFor({ state: 'visible' });
    await langSwitch.click();
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    assert.match(await langSwitch.getAttribute('aria-label'), /Switch Language/);

    await page.goto(base + '#/gift-tax', { waitUntil: 'networkidle' });
    await page.locator('main h1').first().waitFor({ state: 'visible' });
    assert.equal(await page.locator('main input').first().isDisabled(), true);
    const giftNextBtn = page.getByTestId('gift-stage1-next-btn');
    assert.equal(await giftNextBtn.count(), 1);
    assert.equal(await giftNextBtn.isVisible(), true);
    assert.equal(await giftNextBtn.isDisabled(), true);
    assert.match((await giftNextBtn.innerText()).trim(), /^Continue to Gift & Tax Information$/);
    await assertNoMobileNavbarOverflow(page, 'gift-tax-en');

    await page.goto(base + '#/travel-tax', { waitUntil: 'networkidle' });
    await page.locator('main h1').first().waitFor({ state: 'visible' });
    assert.equal(await page.locator('main input').first().isDisabled(), true);

    await page.goto(base + '#/profile', { waitUntil: 'networkidle' });
    await page.getByTestId('profile-auth-gate').waitFor({ state: 'visible' });
    assert.match(await page.getByTestId('profile-auth-gate').innerText(), /Log in to view your profile\./);
    assert.equal(await page.locator('[data-testid^="profile-field-"]').count(), 0);
    assert.equal(await page.getByText('PRIVATE_SENTINEL', { exact: false }).count(), 0);
    assert.equal(await page.getByText('882349102384', { exact: false }).count(), 0);
    await assertNoMobileNavbarOverflow(page, 'profile-en');

    await page.goto(base + '#/certificates', { waitUntil: 'networkidle' });
    await page.getByTestId('tax-credit-certificates-section').waitFor({ state: 'visible' });
    await page.getByTestId('payment-certificates-section').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-testid="payment-certificates-section"] tbody tr').count(), 0);
    assert.equal(await page.getByText('882349102384', { exact: false }).count(), 0);

    await page.goto(base + '#/login', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('main input').first().isDisabled(), true);
    const loginBackBtn = page.getByRole('button', { name: /Back to Home/i });
    assert.equal(await loginBackBtn.isDisabled(), false);
    await loginBackBtn.click();
    await page.getByTestId('home2-other').waitFor({ state: 'visible' });

    // A03 preview-safe Back: Home2 Other Tax -> Travel Tax -> Back to Other Tax -> Gift Tax -> Back to Other Tax while form body stays locked
    await page.getByTestId('home2-other').click();
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Travel Tax/i }).click();
    await page.waitForURL('**/#/travel-tax');
    await page.locator('#shared-pay-tax-modal').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#shared-pay-tax-modal input').first().isDisabled(), true);
    const travelBackOther = page.getByRole('button', { name: /Back to Other Tax/i });
    assert.equal(await travelBackOther.isDisabled(), false);
    await travelBackOther.click();
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Gift Tax/i }).click();
    await page.waitForURL('**/#/gift-tax');
    await page.locator('#shared-pay-tax-modal').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#shared-pay-tax-modal input').first().isDisabled(), true);
    assert.equal(await page.getByTestId('gift-stage1-next-btn').isDisabled(), true);
    const giftBackOther = page.getByRole('button', { name: /Back to Other Tax/i });
    assert.equal(await giftBackOther.isDisabled(), false);
    await giftBackOther.click();
    await page.getByTestId('other-tax-chooser').waitFor({ state: 'visible' });

    // Public read-only guidance remains interactive in PUBLIC_PREVIEW while ticket writes remain blocked
    await page.goto(base + '#/guides?guide=travel-tax', { waitUntil: 'networkidle' });
    await page.getByTestId('user-guide-detail-travel-tax').waitFor({ state: 'visible' });
    await page.goto(base + '#/faq', { waitUntil: 'networkidle' });
    await page.getByTestId('support-faq-list').waitFor({ state: 'visible' });
    await page.getByTestId('faq-item-faq-guest-access').waitFor({ state: 'visible' });
    await page.getByRole('combobox', { name: /Topic Category/i }).click();
    await page.getByRole('option', { name: /Tax Payments/i }).click();
    await page.getByTestId('faq-item-faq-otc-vs-pay-now').waitFor({ state: 'visible' });
    await page.goto(base + '#/security', { waitUntil: 'networkidle' });
    await page.getByTestId('legal-document-security').waitFor({ state: 'visible' });
    await page.goto(base + '#/nonexistent-route-xyz', { waitUntil: 'networkidle' });
    await page.getByTestId('route-not-found').waitFor({ state: 'visible' });

    assert.equal(await page.evaluate(() => localStorage.getItem('sohojkor_domain_walkin')), null);
    assert.equal(await page.evaluate(() => localStorage.getItem('sohojkor_domain_acct_882349102384')), null);
    const distRoot = path.join(process.cwd(), 'dist');
    assert.equal(fs.existsSync(path.join(distRoot, 'assets', 'aistudio')), false, 'dist/assets/aistudio must never leak into built bundle');
    const leakedTxt = [];
    const scanDist = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) scanDist(abs);
        else if (/\.txt$/i.test(entry.name) && /aistudio|Master_Rev|Prompt/i.test(entry.name)) leakedTxt.push(abs);
      }
    };
    if (fs.existsSync(distRoot)) scanDist(distRoot);
    assert.deepEqual(leakedTxt, [], `Found leaked prompt .txt files in dist: ${leakedTxt.join(', ')}`);
    assert.deepEqual(errors, []);
    console.log('Compiled Pages homepage, navigation, preview-policy, public guidance/legal, profile auth gate, isolated certificates, mobile Navbar 320/390px, zero prompt leak, and route smoke PASS');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
