const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

async function runVisualAcceptance() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  const artifactDir = path.join(process.cwd(), '.playwright-cli');
  if (!fs.existsSync(artifactDir)) {
    fs.mkdirSync(artifactDir, { recursive: true });
  }

  const v2Base = 'http://localhost:3000';
  const v1RefUrl = process.env.V1_REF_URL || 'https://shihab-tech04.github.io/nbr-taxpay/';

  try {
    await page.goto(v2Base, { waitUntil: 'networkidle' });

    const viewports = [1920, 1440, 1024, 960, 959, 768, 430, 390, 320];
    for (const width of viewports) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(80);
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

      if (width < 960) {
        const header = await page.getByTestId('home-mobile-lang-switch').evaluate((switcher) => {
          const header = switcher.closest('header');
          const brand = header?.querySelector('[data-testid="home2-dual-logo"]');
          const controls = switcher.parentElement;
          if (!header || !brand || !controls) throw new Error('Mobile header elements missing');
          const outer = header.getBoundingClientRect();
          const logo = brand.getBoundingClientRect();
          const actions = controls.getBoundingClientRect();
          return {
            wraps: getComputedStyle(header).flexWrap === 'wrap',
            singleRowNonOverlapping: logo.right <= actions.left + 1,
            overlaps: logo.right > actions.left + 1 && actions.right > logo.left + 1 &&
              logo.bottom > actions.top + 1 && actions.bottom > logo.top + 1,
            inside: [logo, actions].every(rect => rect.left >= outer.left - 1 && rect.right <= outer.right + 1),
          };
        });
        assert.equal(header.wraps, false, `V1 #1161 single-row signed-out mobile header at ${width}`);
        assert.equal(header.singleRowNonOverlapping, true, `Mobile header single-row separation at ${width}`);
        assert.equal(header.overlaps, false, `Mobile header logo/control overlap at ${width}`);
        assert.equal(header.inside, true, `Mobile header content clipped at ${width}`);
      }

      await page.screenshot({ path: path.join(artifactDir, `v2-viewport-${width}.png`) });
    }

    // Test Help boundary at 651px (non-modal) and 650px (modal)
    for (const width of [651, 650]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(80);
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
      await page.screenshot({ path: path.join(artifactDir, `v2-help-${width}.png`) });
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
    }

    // Switch to Bengali and verify hero CTA
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${v2Base}/`, { waitUntil: 'networkidle' });
    await page.getByTestId('home-desktop-lang-switch').click();
    await page.waitForTimeout(80);
    const bnPayText = await page.getByTestId('home2-pay').innerText();
    assert.equal(bnPayText.trim(), 'আয়কর পরিশোধ করুন');
    await page.screenshot({ path: path.join(artifactDir, 'v2-bengali-hero.png') });

    assert.deepEqual(errors, [], `Unexpected console/page errors: ${errors.join(', ')}`);
    console.log('Executable V2 visual acceptance suite PASSED co-cleanly.');
  } finally {
    await browser.close();
  }
}

runVisualAcceptance().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
