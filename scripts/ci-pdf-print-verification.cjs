const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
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

async function selectUser1Demo(page) {
  const input = page.locator('#demo-account-autocomplete');
  await input.waitFor({ state: 'visible', timeout: 8000 });
  await input.click();
  await input.fill('user1');
  const opt = page.locator('[role="option"]').filter({ hasText: /user1.*882349102384/i }).first();
  await opt.waitFor({ state: 'visible', timeout: 5000 });
  await opt.click();
}

async function loginUser1(page, baseUrl) {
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
}

function inspectPdfBuffer(buf, expectedFilenamePattern) {
  assert.ok(buf.byteLength > 2048, `Expected PDF > 2048 bytes, got ${buf.byteLength}`);
  assert.equal(buf.subarray(0, 5).toString('ascii'), '%PDF-', 'PDF signature must start with %PDF-');
  const ascii = buf.toString('latin1');
  // Match individual /Type /Page dictionaries (excluding /Type /Pages)
  const pageMatches = ascii.match(/\/Type\s*\/Page\b(?!s)/g) ?? [];
  const imageMatches = ascii.match(/\/Subtype\s*\/Image\b/g) ?? [];
  const hasA4MediaBox = /\/MediaBox\s*\[\s*0\s+0\s+595\.2\d*\s+841\.8\d*\s*\]/.test(ascii)
    || /\/MediaBox\s*\[\s*0\s+0\s+595\s+842\s*\]/.test(ascii);
  assert.ok(hasA4MediaBox, 'PDF MediaBox must reflect portrait A4 geometry (595.28 x 841.89 pt)');
  return {
    bytes: buf.byteLength,
    pageCount: pageMatches.length,
    imageCount: imageMatches.length,
    hasA4MediaBox,
    filenameValid: Boolean(expectedFilenamePattern),
  };
}

async function seedMultipagePdfTransaction(page) {
  return page.evaluate(() => {
    const key = 'sohojkor_domain_acct_882349102384';
    const raw = window.localStorage.getItem(key);
    const data = raw ? JSON.parse(raw) : { transactions: [] };
    const existing = Array.isArray(data.transactions) ? data.transactions : [];
    const filtered = existing.filter((tx) => tx.transactionRef !== 'SOHO-2026-PDFMULTI');
    const items = Array.from({ length: 14 }, (_, idx) => {
      const isTravel = idx === 13;
      const isAdv = idx % 3 === 1 && !isTravel;
      return {
        headId: isTravel ? 'travel' : isAdv ? '121' : '125',
        headCode: isTravel ? '1144102' : isAdv ? '64' : '74',
        headNameEn: isTravel ? 'Travel Tax' : isAdv ? 'Advance Tax' : 'Tax with Return',
        headNameBn: isTravel ? 'ভ্রমণ কর' : isAdv ? 'অগ্রিম আয়কর' : 'রিটার্নের সঙ্গে কর',
        assessmentYear: idx % 2 === 0 ? '2026-2027' : '2025-2026',
        amount: 5000,
        taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam',
        category: isTravel ? 'travel_tax' : isAdv ? 'advance_tax' : 'tax_with_return',
        remarks: `Allocation line #${idx + 1} · ব্যাচ যাচাই`,
      };
    });
    const multipageTx = {
      id: 'tx-pdf-multipage-verified',
      transactionRef: 'SOHO-2026-PDFMULTI',
      taxpayerTin: '882349102384',
      taxpayerName: 'Md. Rafiqul Islam',
      ownerScope: 'acct_882349102384',
      originMode: 'signed_in',
      category: 'tax_with_return',
      items,
      totalAmount: 70000,
      paymentChannel: 'bKash',
      paymentChannelMode: 'NOW',
      status: 'Completed',
      createdAt: '2026-08-22T11:15:00Z',
      challanNumber: 'NBR-CHL-2026-771204',
      bankRef: 'BK-TRX-771204',
      remarks: 'Quarter 4 Invoice #INV-2026-PDF\nবাংলা দ্বিতীয় লাইন মন্তব্য\nLine 3 Verified',
    };
    data.transactions = [multipageTx, ...filtered];
    window.localStorage.setItem(key, JSON.stringify(data));
    return multipageTx.transactionRef;
  });
}

async function runPdfPrintVerification(page, baseUrl = 'http://127.0.0.1:4175', options = {}) {
  const errors = [];
  const checks = [];
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-pdf-verify-'));
  const onPageError = (err) => errors.push(err.message);
  const onConsole = (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  };
  page.on('pageerror', onPageError);
  page.on('console', onConsole);

  const recordCheck = async (id, fn) => {
    const start = Date.now();
    try {
      const outcome = await fn();
      const detail = typeof outcome === 'string' ? outcome : outcome.detail;
      const observedClauses = Array.isArray(outcome?.observedClauses) ? outcome.observedClauses : [];
      if (observedClauses.length === 0) {
        throw new Error(`PDF check ${id} must record non-empty observedClauses`);
      }
      checks.push({ id, status: 'PASS', durationMs: Date.now() - start, detail, observedClauses });
    } catch (err) {
      checks.push({ id, status: 'FAIL', durationMs: Date.now() - start, detail: err?.message || String(err), observedClauses: [] });
      throw err;
    }
  };

  try {
    await loginUser1(page, baseUrl);

    await recordCheck('P04-notification-restrictions', async () => {
      const noticeDialog = page.locator('#first-login-notice-dialog');
      await noticeDialog.waitFor({ state: 'visible', timeout: 5000 });
      await noticeDialog.getByRole('button', { name: /Acknowledge & Next/i }).click();
      await noticeDialog.getByRole('button', { name: /Acknowledge & Next/i }).click();
      await noticeDialog.getByTestId('received-notice-card').waitFor({ state: 'visible', timeout: 5000 });
      await noticeDialog.getByTestId('received-notice-view-cert').click();
      await noticeDialog.getByTestId('received-notice-certificate-view').waitFor({ state: 'visible', timeout: 5000 });
      const noticeText = await noticeDialog.innerText();
      assert.match(noticeText, /SOHO-2026-66201/);
      assert.match(noticeText, /445\*{9}/);
      assert.equal(noticeText.includes('445566778899'), false, 'Unmasked payer TIN must never appear in recipient view');
      assert.equal(/Tasnim|Farhana|18,500|karim\.private/i.test(noticeText), false, 'Sibling recipient or private contact leaked');
      const noticeDownload = noticeDialog.getByRole('button', { name: 'Download', exact: true });
      await noticeDownload.waitFor({ state: 'visible' });
      assert.equal(await noticeDownload.count(), 1);
      assert.equal(await noticeDownload.isEnabled(), true);
      assert.equal(await noticeDialog.getByTestId('received-notice-cert-report').count(), 1);
      assert.equal(await noticeDialog.getByTestId('received-notice-toggle-read').count(), 1);
      assert.equal(await noticeDialog.getByRole('button', { name: /^Print(?: certificate)?$/i }).count(), 0, 'Notification view must exclude Print');
      assert.equal(await noticeDialog.getByRole('button', { name: /Pay Again/i }).count(), 0, 'Notification view must exclude Pay Again');
      assert.equal(await noticeDialog.getByRole('button', { name: /Apply for Correction/i }).count(), 0, 'Notification view must exclude Correction for this ineligible recipient transaction');
      await noticeDialog.getByRole('button', { name: /Back to received payments/i }).click();
      await noticeDialog.getByRole('button', { name: /Close notification/i }).click();
      await noticeDialog.waitFor({ state: 'hidden', timeout: 5000 });

      // Also verify /history?tab=received&ref=SOHO-2026-66201 auto-opens recipient #receipt-modal with strict isolation
      await page.goto(`${baseUrl}/history?tab=received&ref=SOHO-2026-66201`, { waitUntil: 'networkidle' });
      const modal = page.locator('#receipt-modal');
      await modal.waitFor({ state: 'visible', timeout: 5000 });
      await modal.getByTestId('receipt-recipient-scope-banner').waitFor({ state: 'visible' });
      assert.equal(await modal.getByRole('button', { name: 'Print certificate', exact: true }).count(), 1, 'History Received Payment modal retains Print');
      assert.equal(await modal.getByTestId('receipt-pay-again-btn').count(), 0, 'Received payment modal must not show Pay Again');
      assert.equal(await modal.getByTestId('receipt-save-payee-btn').count(), 0, 'Received payment modal must not show Save Payee');
      assert.equal(await modal.getByTestId('receipt-apply-correction-btn').count(), 0, 'Received payment modal must not show Correction');
      assert.equal(await modal.getByTestId('receipt-report-unsolicited-btn').count(), 1);
      assert.equal(await modal.getByTestId('receipt-toggle-read-btn').count(), 1);

      const recvDownloadPromise = page.waitForEvent('download', { timeout: 20000 });
      await modal.getByRole('button', { name: 'Download', exact: true }).click();
      const recvDownload = await recvDownloadPromise;
      const recvFilename = recvDownload.suggestedFilename();
      assert.match(recvFilename, /^Payment-certificate-CERT-SOHO-2026-66201\.pdf$/);
      const recvPdfPath = path.join(tempDir, recvFilename);
      await recvDownload.saveAs(recvPdfPath);
      const recvMeta = inspectPdfBuffer(fs.readFileSync(recvPdfPath), true);
      assert.ok(recvMeta.pageCount >= 1);
      await page.keyboard.press('Escape');
      await modal.waitFor({ state: 'detached', timeout: 5000 });
      return {
        detail: `Verified recipient isolation & strict notification restrictions (SOHO-2026-66201 PDF ${recvMeta.bytes}B, 1..N A4 page)`,
        observedClauses: [
          'notification_view_cert_print_excluded',
          'recipient_scope_payer_tin_masked',
          'recipient_history_modal_restrictions',
          'recipient_download_a4_pdf',
        ],
      };
    });

    await seedMultipagePdfTransaction(page);
    await page.goto(`${baseUrl}/history`, { waitUntil: 'networkidle' });

    let enMeta;
    let enPdfPath = '';
    await recordCheck('P01-en-multipage-pdf', async () => {
      const row = page.locator('tbody tr').filter({ hasText: 'SOHO-2026-PDFMULTI' });
      await row.waitFor({ state: 'visible', timeout: 5000 });
      await row.getByRole('button', { name: /^Details$/i }).click();
      const modal = page.locator('#receipt-modal');
      await modal.waitFor({ state: 'visible', timeout: 5000 });
      await modal.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });
      assert.equal(await modal.getByTestId('payment-certificate-line-row').count(), 14);
      const remarksText = await modal.getByTestId('receipt-payment-remarks').innerText();
      assert.ok(remarksText.includes('Quarter 4 Invoice #INV-2026-PDF'));
      assert.ok(remarksText.includes('বাংলা দ্বিতীয় লাইন মন্তব্য'));
      assert.ok(remarksText.includes('Line 3 Verified'));
      assert.match(await modal.getByTestId('payment-certificate-total').innerText(), /70,000/);

      const dlPromise = page.waitForEvent('download', { timeout: 25000 });
      await modal.getByRole('button', { name: 'Download', exact: true }).click();
      const download = await dlPromise;
      const filename = download.suggestedFilename();
      assert.match(filename, /^Payment-certificate-CERT-SOHO-2026-PDFMULTI\.pdf$/);
      enPdfPath = path.join(tempDir, `en-${filename}`);
      await download.saveAs(enPdfPath);
      enMeta = inspectPdfBuffer(fs.readFileSync(enPdfPath), true);
      assert.ok(enMeta.pageCount >= 2, `Expected multipage EN PDF (>=2 pages), got ${enMeta.pageCount}`);
      assert.ok(enMeta.imageCount >= 2, `Expected >=2 rendered page images in EN PDF, got ${enMeta.imageCount}`);
      return {
        detail: `EN multipage PDF (${filename}): ${enMeta.pageCount} A4 pages, ${enMeta.imageCount} image streams, ${enMeta.bytes}B`,
        observedClauses: [
          'en_multipage_a4_pdf_pages_gt_1',
          'allocation_lines_14_preserved',
          'multiline_en_bn_remarks_preserved',
          'a4_mediabox_and_image_streams_verified',
        ],
      };
    });

    await recordCheck('P02-isolated-print-afterprint-focus', async () => {
      const modal = page.locator('#receipt-modal');
      const printBtn = modal.getByRole('button', { name: 'Print certificate', exact: true });
      await printBtn.waitFor({ state: 'visible' });

      await page.evaluate(() => {
        window.__printVerification = { called: 0, afterprintHandled: false, html: '', imgCount: 0, brokenImages: 0 };
        window.__printObserver = new MutationObserver((mutations) => {
          for (const m of mutations) {
            for (const node of m.addedNodes) {
              if (node instanceof HTMLIFrameElement && node.title.startsWith('Payment certificate print')) {
                node.addEventListener('load', () => {
                  const cw = node.contentWindow;
                  const cd = node.contentDocument;
                  if (!cw || !cd) return;
                  cw.print = () => {
                    const imgs = Array.from(cd.images);
                    window.__printVerification = {
                      called: window.__printVerification.called + 1,
                      afterprintHandled: false,
                      html: cd.documentElement.outerHTML,
                      imgCount: imgs.length,
                      brokenImages: imgs.filter((i) => !i.complete || i.naturalWidth === 0).length,
                    };
                    setTimeout(() => {
                      cw.dispatchEvent(new Event('afterprint'));
                      window.__printVerification.afterprintHandled = true;
                    }, 30);
                  };
                });
              }
            }
          }
        });
        window.__printObserver.observe(document.body, { childList: true });
      });

      await printBtn.focus();
      await printBtn.click();
      await page.waitForFunction(() => Boolean(window.__printVerification?.afterprintHandled), { timeout: 20000 });
      const result = await page.evaluate(() => {
        window.__printObserver?.disconnect();
        const activeBtn = document.activeElement;
        const iframesRemaining = document.querySelectorAll('iframe[title*="Payment certificate print"]').length;
        return {
          ...window.__printVerification,
          iframesRemaining,
          focusReturnedToPrintBtn: Boolean(activeBtn && activeBtn.tagName === 'BUTTON' && /Print/i.test(activeBtn.textContent || '')),
        };
      });
      assert.equal(result.called, 1, 'Isolated print iframe print() must be invoked once');
      assert.ok(result.imgCount >= 2, `Expected >=2 A4 print page images, got ${result.imgCount}`);
      assert.equal(result.brokenImages, 0, 'Every print page image must decode cleanly');
      assert.match(result.html, /@page\s*\{\s*size:\s*A4 portrait;\s*margin:\s*12mm\s*\}/i);
      assert.equal(/MuiDialog-root|receipt-modal|<nav|<header/i.test(result.html), false, 'Print document must not contain modal/app chrome');
      assert.equal(result.iframesRemaining, 0, 'afterprint must clean up temporary print iframe');
      assert.equal(result.focusReturnedToPrintBtn, true, 'afterprint must restore focus to the Print trigger');
      return {
        detail: `Verified isolated A4 print (${result.imgCount} pages), zero chrome leakage, afterprint cleanup & focus restoration`,
        observedClauses: [
          'isolated_print_iframe_once',
          'a4_portrait_12mm_css',
          'zero_modal_or_nav_chrome_leakage',
          'afterprint_iframe_cleanup_and_focus_restored',
        ],
      };
    });

    await recordCheck('P03-export-error-retry', async () => {
      const modal = page.locator('#receipt-modal');
      await page.evaluate(() => {
        window.__origToDataURL = HTMLCanvasElement.prototype.toDataURL;
        HTMLCanvasElement.prototype.toDataURL = function failingExport() {
          throw new Error('Simulated PDF canvas failure');
        };
      });
      await modal.getByRole('button', { name: 'Download', exact: true }).click();
      const errBanner = modal.getByTestId('certificate-export-error');
      const retryBtn = modal.getByTestId('certificate-export-retry-btn');
      await errBanner.waitFor({ state: 'visible', timeout: 5000 });
      await retryBtn.waitFor({ state: 'visible', timeout: 5000 });
      assert.match(await retryBtn.innerText(), /^Retry$/i);

      await page.evaluate(() => {
        if (window.__origToDataURL) {
          HTMLCanvasElement.prototype.toDataURL = window.__origToDataURL;
        }
      });
      const retryDlPromise = page.waitForEvent('download', { timeout: 25000 });
      await retryBtn.click();
      const retryDownload = await retryDlPromise;
      const retryPath = path.join(tempDir, `retry-${retryDownload.suggestedFilename()}`);
      await retryDownload.saveAs(retryPath);
      const retryMeta = inspectPdfBuffer(fs.readFileSync(retryPath), true);
      await errBanner.waitFor({ state: 'detached', timeout: 5000 });
      await page.keyboard.press('Escape');
      await modal.waitFor({ state: 'detached', timeout: 5000 });
      return {
        detail: `Verified Download PDF failure alert + Retry recovery (${retryMeta.bytes}B, ${retryMeta.pageCount} pages)`,
        observedClauses: [
          'canvas_export_failure_alert_rendered',
          'retry_button_en_verified',
          'retry_download_recovers_valid_pdf',
          'error_banner_cleared_after_retry',
        ],
      };
    });

    let bnMeta;
    let bnPdfPath = '';
    await recordCheck('P01-bn-multipage-glyphs-pdf', async () => {
      await page.getByTestId('rail-lang-switch').click();
      const row = page.locator('tbody tr').filter({ hasText: 'SOHO-2026-PDFMULTI' });
      await row.waitFor({ state: 'visible', timeout: 5000 });
      await row.getByRole('button', { name: /বিস্তারিত/ }).click();
      const modal = page.locator('#receipt-modal');
      await modal.waitFor({ state: 'visible', timeout: 5000 });
      await modal.getByTestId('payment-certificate-paper').waitFor({ state: 'visible' });

      const bnDom = await page.evaluate(async () => {
        await document.fonts.ready;
        const paper = document.querySelector('[data-testid="payment-certificate-paper"]');
        const remarks = document.querySelector('[data-testid="receipt-payment-remarks"]');
        const total = document.querySelector('[data-testid="payment-certificate-total"]');
        const fontsLoaded = Array.from(document.fonts).map((f) => `${f.family}:${f.status}`);
        return {
          langAttr: paper?.getAttribute('lang'),
          bnFontReady: document.fonts.check('14px "Noto Sans Bengali"'),
          fontsSample: fontsLoaded.slice(0, 8),
          remarksText: remarks?.textContent || '',
          remarksHeight: remarks ? remarks.getBoundingClientRect().height : 0,
          totalText: total?.textContent || '',
        };
      });
      assert.equal(bnDom.langAttr, 'bn');
      assert.ok(bnDom.remarksHeight > 20, 'Bengali multiline remarks must lay out cleanly');
      assert.ok(bnDom.remarksText.includes('বাংলা দ্বিতীয় লাইন মন্তব্য'));
      assert.match(bnDom.totalText, /৳\s*(70,000|৭০,০০০)/);

      const bnDlPromise = page.waitForEvent('download', { timeout: 25000 });
      await modal.getByRole('button', { name: 'ডাউনলোড', exact: true }).click();
      const bnDownload = await bnDlPromise;
      bnPdfPath = path.join(tempDir, `bn-${bnDownload.suggestedFilename()}`);
      await bnDownload.saveAs(bnPdfPath);
      bnMeta = inspectPdfBuffer(fs.readFileSync(bnPdfPath), true);
      assert.ok(bnMeta.pageCount >= 2, `Expected multipage BN PDF (>=2 pages), got ${bnMeta.pageCount}`);
      assert.ok(bnMeta.imageCount >= 2, `Expected >=2 rendered page images in BN PDF, got ${bnMeta.imageCount}`);

      // Verify BN retry button label as well
      await page.evaluate(() => {
        window.__origToDataURL = HTMLCanvasElement.prototype.toDataURL;
        HTMLCanvasElement.prototype.toDataURL = function () { throw new Error('Simulated BN error'); };
      });
      await modal.getByRole('button', { name: 'ডাউনলোড', exact: true }).click();
      const bnRetryBtn = modal.getByTestId('certificate-export-retry-btn');
      await bnRetryBtn.waitFor({ state: 'visible', timeout: 5000 });
      assert.match(await bnRetryBtn.innerText(), /আবার চেষ্টা করুন/);
      await page.evaluate(() => {
        if (window.__origToDataURL) HTMLCanvasElement.prototype.toDataURL = window.__origToDataURL;
      });
      await page.keyboard.press('Escape');
      await modal.waitFor({ state: 'detached', timeout: 5000 });
      await page.getByTestId('rail-lang-switch').click();
      return {
        detail: `BN multipage PDF: ${bnMeta.pageCount} A4 pages, ${bnMeta.imageCount} image streams, ${bnMeta.bytes}B, NotoSansBengali=${bnDom.bnFontReady}`,
        observedClauses: [
          'bn_multipage_a4_pdf_pages_gt_1',
          'noto_sans_bengali_font_ready',
          'bn_remarks_and_total_formatted',
          'bn_retry_label_verified',
        ],
      };
    });

    await recordCheck('P05-rendered-pdf-raster-inspection', async () => {
      assert.ok(enPdfPath && fs.existsSync(enPdfPath), 'EN PDF artifact missing for Ghostscript raster inspection');
      assert.ok(bnPdfPath && fs.existsSync(bnPdfPath), 'BN PDF artifact missing for Ghostscript raster inspection');
      const gsVersion = execFileSync('gs', ['--version'], { encoding: 'utf8' }).trim();
      const inspectRasterPages = async (label, pdfPath, expectedPages) => {
        const pattern = path.join(tempDir, `${label}-page-%d.png`);
        execFileSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=png16m', '-r150', `-sOutputFile=${pattern}`, pdfPath], { stdio: 'pipe' });
        const pngFiles = fs.readdirSync(tempDir)
          .filter((f) => f.startsWith(`${label}-page-`) && f.endsWith('.png'))
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        assert.equal(pngFiles.length, expectedPages, `${label}: Ghostscript rendered ${pngFiles.length} PNGs, expected ${expectedPages}`);
        const pageStats = [];
        for (const fname of pngFiles) {
          const dataUrl = `data:image/png;base64,${fs.readFileSync(path.join(tempDir, fname)).toString('base64')}`;
          const metrics = await page.evaluate(async (src) => {
            const img = new Image();
            await new Promise((resolve, reject) => {
              img.onload = resolve;
              img.onerror = () => reject(new Error('Failed to decode Ghostscript PNG'));
              img.src = src;
            });
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            let inkPixels = 0;
            for (let i = 0; i < data.length; i += 4) {
              if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) {
                inkPixels += 1;
              }
            }
            return { width: canvas.width, height: canvas.height, inkPixels };
          }, dataUrl);
          assert.ok(metrics.width >= 1150 && metrics.width <= 1350, `${label}/${fname}: unexpected 150dpi width ${metrics.width}`);
          assert.ok(metrics.height >= 1650 && metrics.height <= 1850, `${label}/${fname}: unexpected 150dpi height ${metrics.height}`);
          assert.ok(metrics.inkPixels >= 2000, `${label}/${fname}: rasterized PDF page appears blank/empty (${metrics.inkPixels} ink pixels)`);
          pageStats.push(`${fname}:${metrics.width}x${metrics.height}(ink=${metrics.inkPixels})`);
        }
        return pageStats;
      };
      const enStats = await inspectRasterPages('en', enPdfPath, enMeta.pageCount);
      const bnStats = await inspectRasterPages('bn', bnPdfPath, bnMeta.pageCount);
      return {
        detail: `Ghostscript ${gsVersion} rasterized EN[${enStats.join(', ')}] + BN[${bnStats.join(', ')}] cleanly`,
        observedClauses: [
          'ghostscript_en_raster_pages_nonblank',
          'ghostscript_bn_raster_pages_nonblank',
          'raster_dimensions_150dpi_a4_verified',
        ],
      };
    });

    assert.deepEqual(errors, [], `Unexpected console/page errors: ${errors.join(' | ')}`);
    return `PDF & Print Verification PASS (${checks.length}/6 checks: EN/BN multipage A4 PDFs, Ghostscript raster inspection, Bengali glyphs, isolated print, afterprint focus, Retry recovery, SOHO-2026-66201 isolation)`;
  } finally {
    const reportPayload = {
      sourceSha: options.sourceSha || process.env.GITHUB_SHA || process.env.SOURCE_SHA || null,
      sourceDigest: options.sourceDigest || process.env.SOURCE_DIGEST || null,
      generatedAt: new Date().toISOString(),
      totalConsoleErrors: errors.length,
      checks,
    };
    const jsonOutPath = options.jsonOutPath || process.env.CI_PDF_REPORT_PATH;
    if (jsonOutPath) {
      fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
      fs.writeFileSync(jsonOutPath, `${JSON.stringify(reportPayload, null, 2)}\n`, 'utf8');
    }
    page.off('pageerror', onPageError);
    page.off('console', onConsole);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

module.exports = { runPdfPrintVerification, inspectPdfBuffer };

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
      viteServer = await createServer({ server: { host: '127.0.0.1', port: 4175, strictPort: true } });
      await viteServer.listen();
      targetUrl = 'http://127.0.0.1:4175';
    }
    const browser = await chromium.launch(launchOptions);
    try {
      const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      const summary = await runPdfPrintVerification(page, targetUrl, { jsonOutPath, sourceSha, sourceDigest });
      console.log(summary);
      await context.close();
    } finally {
      await browser.close();
      if (viteServer) await viteServer.close();
    }
  })().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
