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
});

test('A03 PaymentAccessStep embeds V1 bilingual Login / OR / Walk-in Payment without 2-card detour for All Tax, Travel Tax, Gift Tax, and Other Tax', async () => {
  for (const service of ['all_taxes', 'travel_tax', 'gift_tax', 'other_tax'] as const) {
    const enHtml = renderAccess(service, 'en');
    assert.match(enHtml, new RegExp(`data-service="${service}"`));
    assert.match(enHtml, /demo-account-autocomplete/);
    assert.match(enHtml, /TIN or User ID/);
    assert.match(enHtml, /Password/);
    assert.match(enHtml, /Recover account/);
    assert.match(enHtml, /payment-access-login-btn/);
    assert.match(enHtml, />Login</);
    assert.match(enHtml, />OR</);
    assert.match(enHtml, /payment-access-walkin-btn/);
    assert.match(enHtml, />Walk-in Payment</);
    assert.doesNotMatch(enHtml, /How would you like to pay\?/);
    assert.doesNotMatch(enHtml, /Continue with OTP/);
    assert.doesNotMatch(enHtml, /Sign in/i);

    const bnCopy = getPaymentAccessCopy(service, true);
    const bnHtml = renderAccess(service, 'bn');
    assert.match(bnHtml, new RegExp(bnCopy.loginSubmitLabel));
    assert.match(bnHtml, new RegExp(bnCopy.orLabel));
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
  const { getHomeCopy } = await import('../../features/home/i18n/home.copy');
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
              <OtherTaxDialog open disablePortal onClose={() => {}} onBack={() => {}} c={getHomeCopy('en')} onNavigate={() => {}} />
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
              <OtherTaxAccessDialog open disablePortal onClose={() => {}} onContinueWalkIn={() => {}} onAuthenticated={() => {}} c={getHomeCopy('bn')} />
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
