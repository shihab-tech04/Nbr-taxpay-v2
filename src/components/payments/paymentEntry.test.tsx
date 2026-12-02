import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { getTheme } from '../../design-system/theme';
import i18n from '../../i18n/i18n';
import { PaymentAccessStep } from './PaymentAccessStep';
import {
  buildPaymentLoginReturnPath,
  canReturnToPaymentEntry,
  getPaymentAccessCopy,
  resolveInitialPaymentEntryMode,
} from './paymentEntryLogic';

function renderAccess(node: React.ReactElement, lang: 'en' | 'bn' = 'en') {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>{node}</ThemeProvider>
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

test('A03 PaymentAccessStep renders approved bilingual Login/Walk-in options for All Tax, Travel Tax, and Gift Tax', () => {
  for (const service of ['all_taxes', 'travel_tax', 'gift_tax'] as const) {
    const enHtml = renderAccess(<PaymentAccessStep service={service} onLoginToPay={() => {}} onContinueWalkIn={() => {}} />, 'en');
    assert.match(enHtml, new RegExp(`data-service="${service}"`));
    assert.match(enHtml, /payment-access-login-btn/);
    assert.match(enHtml, /payment-access-walkin-btn/);
    assert.match(enHtml, /Login to Pay/);
    assert.match(enHtml, /Continue as Walk-In Taxpayer/);
    assert.doesNotMatch(enHtml, /Sign in/i);

    const bnCopy = getPaymentAccessCopy(service, true);
    const bnHtml = renderAccess(<PaymentAccessStep service={service} onLoginToPay={() => {}} onContinueWalkIn={() => {}} />, 'bn');
    assert.match(bnHtml, new RegExp(bnCopy.loginTitle));
    assert.match(bnHtml, new RegExp(bnCopy.walkInTitle));
  }
  void i18n.changeLanguage('en');
});
