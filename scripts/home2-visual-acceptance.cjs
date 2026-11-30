const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function runVisualAcceptance() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  const baseUrl = 'http://localhost:3000';
  await page.goto(baseUrl, { waitUntil: 'networkidle' });

  const viewports = [1920, 1440, 1024, 960, 959, 768, 430, 390, 320];
  for (const width of viewports) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(100);
    const metrics = await page.evaluate(() => {
      const vw = window.innerWidth;
      const docOverflow = document.documentElement.scrollWidth > vw;
      const payEl = document.querySelector('[data-testid="home2-pay"]');
      const helpBtn = document.querySelector('[data-testid="home2-floating-help"]');
      const helpCardGuide = document.querySelector('[data-testid="home2-guide-action"]');
      return {
        vw,
        docOverflow,
        payText: payEl?.textContent?.trim() || '',
        helpHeight: helpBtn ? Math.round(helpBtn.getBoundingClientRect().height) : 0,
        guideHeight: helpCardGuide ? Math.round(helpCardGuide.getBoundingClientRect().height) : 0,
      };
    });
    assert.equal(metrics.docOverflow, false, `Horizontal overflow at width ${width}`);
    assert.equal(metrics.payText, 'Pay Income Tax', `Expected EN hero CTA at width ${width}`);
    if (width >= 960) {
      assert.equal(metrics.helpHeight, 44, `Expected floating help button height 44px at ${width}`);
    }
    assert.equal(metrics.guideHeight, 40, `Expected help card button height 40px at ${width}`);
  }

  // Test Help at 651px (non-modal desktop panel) and 650px (modal bottom-sheet)
  for (const width of [651, 650]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(100);
    // Click floating help or help card chat button
    const chatBtn = page.getByTestId('home2-chat-action').first();
    await chatBtn.click();
    const dialog = page.locator('#public-help-panel');
    await dialog.waitFor({ state: 'visible' });
    const ariaModal = await dialog.getAttribute('aria-modal');
    if (width >= 651) {
      assert.equal(ariaModal, 'false', `Help panel at 651px must be non-modal (aria-modal=false)`);
    } else {
      assert.equal(ariaModal, 'true', `Help panel at 650px must be modal (aria-modal=true)`);
    }
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
  }

  // Switch to Bengali and test hero CTA
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.getByTestId('home-desktop-lang-switch').click();
  await page.waitForTimeout(100);
  const bnPayText = await page.getByTestId('home2-pay').innerText();
  assert.equal(bnPayText.trim(), 'আয়কর পরিশোধ করুন');

  assert.deepEqual(errors, [], `Unexpected console/page errors: ${errors.join(', ')}`);
  console.log('Home2 visual acceptance & computed style assertions PASSED successfully.');
  await browser.close();
}

runVisualAcceptance().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
