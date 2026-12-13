import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { getTheme } from '../../design-system/theme';
import i18n from '../../i18n/i18n';
import { AppProvider } from '../../shared/AppContext';
import { useLoginOtpFlow } from '../../features/account/useLoginOtpFlow';
import { PaymentAccessFooter, PaymentAccessStep } from './PaymentAccessStep';
import {
  buildPaymentLoginReturnPath,
  canReturnToPaymentEntry,
  getPaymentAccessCopy,
  resolveInitialPaymentEntryMode,
  type PaymentAccessKind,
} from './paymentEntryLogic';

const Harness: React.FC<{ service: PaymentAccessKind }> = ({ service }) => {
  const loginFlow = useLoginOtpFlow();
  const formId = `test-access-form-${service}`;
  return (
    <div>
      <PaymentAccessStep service={service} formId={formId} loginFlow={loginFlow} />
      <PaymentAccessFooter
        service={service}
        formId={formId}
        step={loginFlow.step}
        isSubmitting={loginFlow.isSubmitting}
        isAuthenticated={loginFlow.isAuthenticated}
        onContinueWalkIn={() => {}}
      />
    </div>
  );
};

function renderAccess(service: PaymentAccessKind, lang: 'en' | 'bn' = 'en') {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/all-taxes']}>
            <Harness service={service} />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
}

test('A03 payment entry logic resolves initial modes, sanitized login returnTo, and back guards across all 3 services', () => {
  for (const service of ['all_taxes', 'travel_tax', 'gift_tax'] as const) {
    assert.equal(resolveInitialPaymentEntryMode({ service, isAuthenticated: false }), 'access');
    assert.equal(resolveInitialPaymentEntryMode({ service, isAuthenticated: false, walkInConfirmed: true }), 'flow');
    assert.equal(resolveInitialPaymentEntryMode({ service, isAuthenticated: false, hasRecovery: true }), 'flow');
    assert.equal(resolveInitialPaymentEntryMode({ service, isAuthenticated: false, hasValidSeed: true }), 'flow');
    assert.equal(resolveInitialPaymentEntryMode({ service, isAuthenticated: false, hasSeedError: true }), 'flow');
    assert.equal(resolveInitialPaymentEntryMode({ service, isAuthenticated: false, isPreview: true }), 'flow');
    assert.equal(canReturnToPaymentEntry({ service, isAuthenticated: false, isStage1: true }), true);
    assert.equal(canReturnToPaymentEntry({ service, isAuthenticated: false, isStage1: false }), false);
    assert.equal(canReturnToPaymentEntry({ service, isAuthenticated: false, isStage1: true, hasSeedLock: true }), false);
    assert.equal(canReturnToPaymentEntry({ service, isAuthenticated: false, isStage1: true, isPreview: true }), false);
  }

  assert.equal(resolveInitialPaymentEntryMode({ service: 'all_taxes', isAuthenticated: true }), 'draft_entry');
  assert.equal(resolveInitialPaymentEntryMode({ service: 'all_taxes', isAuthenticated: true, fromRoundtripSnapshot: true }), 'flow');
  assert.equal(resolveInitialPaymentEntryMode({ service: 'travel_tax', isAuthenticated: true }), 'flow');
  assert.equal(resolveInitialPaymentEntryMode({ service: 'gift_tax', isAuthenticated: true }), 'flow');

  assert.equal(canReturnToPaymentEntry({ service: 'all_taxes', isAuthenticated: true, isStage1: true }), true);
  assert.equal(canReturnToPaymentEntry({ service: 'travel_tax', isAuthenticated: true, isStage1: true }), false);
  assert.equal(canReturnToPaymentEntry({ service: 'gift_tax', isAuthenticated: true, isStage1: true }), false);

  assert.equal(buildPaymentLoginReturnPath({ service: 'all_taxes' }), '/login?returnTo=%2Fall-taxes');
  assert.equal(buildPaymentLoginReturnPath({ service: 'travel_tax' }), '/login?returnTo=%2Ftravel-tax');
  assert.equal(buildPaymentLoginReturnPath({ service: 'gift_tax' }), '/login?returnTo=%2Fgift-tax');
  assert.equal(buildPaymentLoginReturnPath({ service: 'all_taxes', search: '?draftId=d1' }), '/login?returnTo=%2Fall-taxes%3FdraftId%3Dd1');
  assert.equal(buildPaymentLoginReturnPath({ service: 'travel_tax', search: '?draftId=d-2' }), '/login?returnTo=%2Ftravel-tax%3FdraftId%3Dd-2');
  assert.equal(buildPaymentLoginReturnPath({ service: 'gift_tax', search: '?reuseRef=REF-1' }), '/login?returnTo=%2Fgift-tax%3FreuseRef%3DREF-1');
  assert.equal(buildPaymentLoginReturnPath({ service: 'all_taxes', search: '?draftId=%2F%2Fevil.example.com' }), '/login?returnTo=%2Fall-taxes');
});

test('A03 PaymentAccessStep embeds V1 bilingual Login / OR / Walk-in Payment without 2-card detour for All Tax, Travel Tax, Gift Tax, and Other Tax', async () => {
  for (const service of ['all_taxes', 'travel_tax', 'gift_tax', 'other_tax'] as const) {
    const enHtml = renderAccess(service, 'en');
    assert.match(enHtml, new RegExp(`data-service="${service}"`));
    assert.match(enHtml, /demo-account-autocomplete/);
    assert.match(enHtml, /User ID/);
    assert.match(enHtml, /Password/);
    assert.match(enHtml, /Recover account/);
    assert.match(enHtml, /payment-access-footer/);
    assert.match(enHtml, /taxpay-unified-entry__actions/);
    assert.match(enHtml, /taxpay-unified-entry__divider/);
    assert.match(enHtml, /payment-access-login-btn/);
    assert.match(enHtml, />Login</);
    assert.match(enHtml, />OR</);
    assert.match(enHtml, /payment-access-walkin-btn/);
    assert.match(enHtml, />Walk-in payment</);
    assert.doesNotMatch(enHtml, /How would you like to pay\?/);
    assert.doesNotMatch(enHtml, /Continue with OTP/);
    assert.doesNotMatch(enHtml, /Sign in/i);

    const bnCopy = getPaymentAccessCopy(service, true);
    const bnHtml = renderAccess(service, 'bn');
    assert.match(bnHtml, new RegExp(bnCopy.loginSubmitLabel));
    assert.match(bnHtml, new RegExp(`>${bnCopy.orLabel}<`));
    assert.match(bnHtml, new RegExp(bnCopy.walkInLabel));
    assert.doesNotMatch(bnHtml, /আপনি কীভাবে পেমেন্ট করতে চান\?/);
  }
  assert.equal(getPaymentAccessCopy('all_taxes', false).otpSubmitLabel, 'Verify code');
  assert.equal(getPaymentAccessCopy('all_taxes', true).otpSubmitLabel, 'কোড যাচাই করুন');
  const { LoginOtpStep } = await import('../../features/account/LoginOtpStep');
  void i18n.changeLanguage('en');
  const otpEnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <LoginOtpStep channel="sms" mask="+880**********" otp="" otpError="" resendCount={0} cooldownSec={0} verifiedStatus="" isSubmitting={false} onOtpChange={() => {}} onResendOtp={() => {}} onBackToCredentials={() => {}} onSubmit={() => {}} />
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.match(otpEnHtml, />Verify code</);
  assert.doesNotMatch(otpEnHtml, /Verify &amp; Sign In/);

  const { AllTaxPaymentsView } = await import('../../features/payments/AllTaxPaymentsView');
  const { OtherTaxAccessDialog } = await import('../../features/home/components/dialogs/OtherTaxAccessDialog');
  const { OtherTaxDialog } = await import('../../features/home/components/dialogs/OtherTaxDialog');
  const { homeCopy } = await import('../../features/home/i18n');
  const { AppDateLocalizationProvider } = await import('../../design-system/dates');

  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>();
  localMap.set('sohojkor_auth', 'true');
  localMap.set('sohojkor_user', JSON.stringify({ tin: '882349102384', name: 'Md. Rafiqul Islam', circle: 'Circle-014', zone: 'Tax Zone-01, Dhaka', email: 'rafiq@example.com', phone: '+8801712345678', registeredDate: '2023-05-10', taxpayerType: 'Individual' }));
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => { localMap.set(k, v); },
      removeItem: (k: string) => { localMap.delete(k); },
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    void i18n.changeLanguage('en');
    const signedInEntryEn = renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <AppProvider>
          <ThemeProvider theme={getTheme('light')}>
            <AppDateLocalizationProvider>
              <MemoryRouter initialEntries={['/all-taxes']}>
                <AllTaxPaymentsView />
              </MemoryRouter>
            </AppDateLocalizationProvider>
          </ThemeProvider>
        </AppProvider>
      </I18nextProvider>
    );
    assert.match(signedInEntryEn, /Start \/ Resume/);
    assert.match(signedInEntryEn, /alltax-entry-step/);

    void i18n.changeLanguage('bn');
    const signedInEntryBn = renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <AppProvider>
          <ThemeProvider theme={getTheme('light')}>
            <AppDateLocalizationProvider>
              <MemoryRouter initialEntries={['/all-taxes']}>
                <AllTaxPaymentsView />
              </MemoryRouter>
            </AppDateLocalizationProvider>
          </ThemeProvider>
        </AppProvider>
      </I18nextProvider>
    );
    assert.match(signedInEntryBn, /শুরু করুন/);

    const otherTaxChooserEn = renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <AppProvider>
          <ThemeProvider theme={getTheme('light')}>
            <MemoryRouter>
              <OtherTaxDialog open disablePortal onClose={() => {}} onBack={() => {}} c={homeCopy.en} onNavigate={() => {}} />
            </MemoryRouter>
          </ThemeProvider>
        </AppProvider>
      </I18nextProvider>
    );
    assert.match(otherTaxChooserEn, /Back to payment access/);
    assert.match(otherTaxChooserEn, /other-tax-chooser/);

    void i18n.changeLanguage('bn');
    const otherTaxAccessBn = renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <AppProvider>
          <ThemeProvider theme={getTheme('light')}>
            <MemoryRouter>
              <OtherTaxAccessDialog open disablePortal onClose={() => {}} onContinueWalkIn={() => {}} onAuthenticated={() => {}} c={homeCopy.bn} />
            </MemoryRouter>
          </ThemeProvider>
        </AppProvider>
      </I18nextProvider>
    );
    assert.match(otherTaxAccessBn, /অন্যান্য কর পরিশোধ · লগইন বা ওয়াক-ইন পেমেন্ট/);
    assert.match(otherTaxAccessBn, /ওয়াক-ইন পেমেন্ট/);
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
    void i18n.changeLanguage('en');
  }
});

test('A03 previewLockBody disables modal body and footer controls while keeping header Back and Close enabled', async () => {
  const { SharedPayTaxProgressiveModal } = await import('./SharedPayTaxProgressiveModal');
  void i18n.changeLanguage('en');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <SharedPayTaxProgressiveModal
          open
          disablePortal
          previewLockBody
          onClose={() => {}}
          onBack={() => {}}
          backLabel="Back to Other Tax"
          title="Travel Tax"
          subtitle="Walk-in Payment"
          stepIndicator="Stage 1 of 3"
          summaryTitle="Summary"
          summaryLines={[]}
          summaryEmptyText="Empty"
          summaryTotalLabel="Total"
          summaryTotalAmount={0}
          footerActions={<button type="button">Continue</button>}
        >
          <input aria-label="Passport" />
        </SharedPayTaxProgressiveModal>
      </ThemeProvider>
    </I18nextProvider>
  );
  const firstFieldsetIdx = html.indexOf('<fieldset disabled=""');
  assert.ok(firstFieldsetIdx > 0, 'Expected disabled fieldset for preview-locked modal body');
  const beforeFieldset = html.slice(0, firstFieldsetIdx);
  assert.match(beforeFieldset, /aria-label="Back to Other Tax"/);
  assert.match(beforeFieldset, /aria-label="Close"/);
  assert.doesNotMatch(html, /data-testid="progressive-lang-switch"/);
  assert.doesNotMatch(html, /Switch Language|ভাষা পরিবর্তন/);
  assert.doesNotMatch(html, /data-testid="contextual-guide-link-/);
  const bodyFieldsetMatch = html.match(/<fieldset disabled=""[^>]*aria-label="Read-only prototype screen"[^>]*>[\s\S]*?<\/fieldset>/);
  assert.ok(bodyFieldsetMatch, 'Expected Read-only prototype screen fieldset');
  assert.match(bodyFieldsetMatch[0], /aria-label="Passport"/);
  const actionsFieldsetMatch = html.match(/<fieldset disabled=""[^>]*aria-label="Read-only prototype actions"[^>]*>[\s\S]*?<\/fieldset>/);
  assert.ok(actionsFieldsetMatch, 'Expected Read-only prototype actions fieldset');
  assert.match(actionsFieldsetMatch[0], />Continue</);
});

test('Slice 02 Remarks: preserves 450-char & 1800-byte limits, UTF-16 caret offset, paste clamping, historical over-limit values, and draft/receipt persistence', async () => {
  const {
    MAX_PAYMENT_REMARKS_CHARACTERS,
    MAX_PAYMENT_REMARKS_UTF8_BYTES,
    applyPaymentRemarksInput,
    clampPaymentRemarksToLimit,
    isPaymentRemarksValid,
    paymentRemarksCounter,
    paymentRemarksLength,
    paymentRemarksUtf8Bytes,
  } = await import('../../shared/challanRemarks');
  const { PaymentRemarksField } = await import('./PaymentRemarksField');
  const { codepointIndexToUtf16Offset, syncTextAreaDomState } = await import('./usePaymentRemarksField');
  const { saveDraftInDomain } = await import('../../shared/domainMutations');
  const { EMPTY_WALKIN_DATA } = await import('../../shared/scopedDomainSeeds');
  const { createExperimentalTransaction } = await import('../../shared/mockLedgerAdapter');
  const { ReceiptModal } = await import('../ReceiptModal');

  assert.equal(MAX_PAYMENT_REMARKS_CHARACTERS, 450);
  assert.equal(MAX_PAYMENT_REMARKS_UTF8_BYTES, 16000);

  // Surrogate-pair emoji (😀 is 1 codepoint, 2 UTF-16 code units, 4 UTF-8 bytes)
  const mixedText = 'বাং😀লা';
  assert.equal(paymentRemarksLength(mixedText), 6);
  assert.equal(codepointIndexToUtf16Offset(mixedText, 4), 5);
  assert.equal(paymentRemarksUtf8Bytes('😀'.repeat(450)), 1800);
  assert.equal(isPaymentRemarksValid('😀'.repeat(450)), true);
  assert.equal(clampPaymentRemarksToLimit('😀'.repeat(451)), '😀'.repeat(450));

  // Bengali 3-byte codepoints: 450 Bengali codepoints = 1350 bytes <= 1800 bytes
  const bn450 = 'ক'.repeat(450);
  assert.equal(isPaymentRemarksValid(bn450), true);
  const blockedAppend = applyPaymentRemarksInput(bn450, `${bn450}খ`);
  assert.equal(blockedAppend.prevented, true);
  assert.equal(blockedAppend.value, bn450);
  assert.equal(blockedAppend.caretCodepointIndex, 450);

  // Mid-string paste replacement clamps inserted slice cleanly and computes exact caret index
  const base448 = `${'A'.repeat(446)}YZ`;
  const midPaste = applyPaymentRemarksInput(base448, `${'A'.repeat(446)}😀😀😀YZ`);
  assert.equal(midPaste.prevented, true);
  assert.equal(midPaste.value, `${'A'.repeat(446)}😀😀YZ`);
  assert.equal(midPaste.caretCodepointIndex, 448);

  // syncTextAreaDomState sets DOM value and UTF-16 caret offset after clamping/surrogate paste
  const selectionCalls: Array<[number, number]> = [];
  const fakeTextarea = {
    value: `${'A'.repeat(446)}😀😀😀YZ`,
    setSelectionRange: (start: number, end: number) => {
      selectionCalls.push([start, end]);
    },
  } as unknown as HTMLTextAreaElement;
  syncTextAreaDomState(fakeTextarea, midPaste.value, midPaste.caretCodepointIndex);
  assert.equal(fakeTextarea.value, `${'A'.repeat(446)}😀😀YZ`);
  assert.deepEqual(selectionCalls[0], [450, 450]); // 446 + (2 * 2 UTF-16 units) = 450

  // Selection replacement at 450-char boundary succeeds when replacing >= inserted codepoints
  const replaced = applyPaymentRemarksInput(bn450, `${'ক'.repeat(445)}খগ`);
  assert.equal(replaced.prevented, false);
  assert.equal(paymentRemarksLength(replaced.value), 447);

  // Historical over-limit value is preserved without silent truncation; shortening allowed, additions blocked
  const historical460 = 'ক'.repeat(460);
  const tryAdd = applyPaymentRemarksInput(historical460, `${historical460}খ`);
  assert.equal(tryAdd.prevented, true);
  assert.equal(tryAdd.value, historical460);
  const tryShorten = applyPaymentRemarksInput(historical460, 'ক'.repeat(458));
  assert.equal(tryShorten.prevented, false);
  assert.equal(tryShorten.value, 'ক'.repeat(458));

  // PaymentRemarksField renders validation alert for historical over-limit value + BN counter + multiline persistence
  void i18n.changeLanguage('bn');
  const overLimitBnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentRemarksField
          id="remarks-over-test"
          language="bn"
          value={historical460}
          onChange={() => {}}
          rows={3}
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(overLimitBnHtml, /role="alert"/);
  assert.match(overLimitBnHtml, /aria-invalid="true"/);
  assert.match(overLimitBnHtml, new RegExp(paymentRemarksCounter(historical460, 'bn').replace('/', '\\/')));
  assert.match(overLimitBnHtml, new RegExp(historical460));

  // Draft restore & final document receipt persistence preserve multiline remarks verbatim
  void i18n.changeLanguage('en');
  const multilineRemarks = 'Invoice #2026-09\nচতুর্থ কিস্তি পরিশোধ';
  const draftSave = saveDraftInDomain(
    EMPTY_WALKIN_DATA,
    {
      title: 'Advance Tax Draft',
      category: 'advance_tax',
      remarks: multilineRemarks,
      items: [{
        headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম আয়কর',
        assessmentYear: '2026-2027', amount: 12000, taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam', category: 'advance_tax', remarks: multilineRemarks,
      }],
    },
    'walkin'
  );
  assert.ok(draftSave.saved);
  assert.equal(draftSave.saved.remarks, multilineRemarks);

  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384',
    taxpayerName: 'Md. Rafiqul Islam',
    ownerScope: 'acct_882349102384',
    originMode: 'signed_in',
    category: 'advance_tax',
    items: draftSave.saved.items,
    totalAmount: 12000,
    paymentChannelMode: 'NOW',
    paymentChannel: 'bKash',
    status: 'Completed',
    remarks: multilineRemarks,
  });
  const receiptHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <ReceiptModal open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.match(receiptHtml, /Invoice #2026-09/);
  assert.match(receiptHtml, /চতুর্থ কিস্তি পরিশোধ/);
});


