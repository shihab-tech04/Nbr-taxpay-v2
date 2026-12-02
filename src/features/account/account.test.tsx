import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { getTheme } from '../../design-system/theme';
import { AppProvider } from '../../shared/AppContext';
import {
  getNoticesForTin,
  ISOLATED_SECONDARY_USER,
  lookupTinIdentity,
  resolveAccountStorageScope,
  resolveWalkInPaymentTarget,
  sanitizeReturnPath,
  verifyDemoCredentials,
  verifySimulationOtp,
} from './accountAdapter';
import { LoginView } from './LoginView';
import { FirstLoginNoticeDialog } from '../../components/account/FirstLoginNoticeDialog';

test('lookupTinIdentity fails closed on unknown TINs and restores * and @****.*** masks', () => {
  assert.equal(lookupTinIdentity('12345'), null);
  assert.equal(lookupTinIdentity('998877665544'), null);
  assert.deepEqual(getNoticesForTin('998877665544'), []);

  const primary = lookupTinIdentity('user1');
  assert.ok(primary);
  assert.equal(primary.tin, '882349102384');
  assert.equal(primary.maskedSms, '+880**********');
  assert.equal(primary.maskedEmail, 'ra***********@****.***');
  assert.doesNotMatch(primary.maskedNameHint, /Rafiqul/);

  const secondary = lookupTinIdentity(ISOLATED_SECONDARY_USER.tin);
  assert.ok(secondary);
  assert.equal(secondary.profile.name, 'Tasnim Chowdhury');
  assert.notDeepEqual(getNoticesForTin('882349102384'), getNoticesForTin(ISOLATED_SECONDARY_USER.tin));

  assert.ok(verifyDemoCredentials('user1', 'user1'));
  assert.ok(verifyDemoCredentials('user2', 'user2'));
  assert.equal(verifyDemoCredentials('user1', 'wrong'), null);
  assert.equal(verifyDemoCredentials('998877665544', '998877665544'), null);
});

test('resolveAccountStorageScope isolates signed-in users and walk-in session completely', () => {
  assert.equal(resolveAccountStorageScope(false, '882349102384'), 'walkin');
  assert.equal(resolveAccountStorageScope(true, '882349102384'), 'acct_882349102384');
  assert.equal(resolveAccountStorageScope(true, '112233445566'), 'acct_112233445566');
  assert.notEqual(
    resolveAccountStorageScope(true, '882349102384'),
    resolveAccountStorageScope(true, '112233445566')
  );
});

test('verifySimulationOtp and sanitizeReturnPath enforce validation and open-redirect protection', () => {
  assert.deepEqual(verifySimulationOtp('123'), { valid: false, reason: 'format' });
  assert.deepEqual(verifySimulationOtp('999999'), { valid: false, reason: 'mismatch' });
  assert.deepEqual(verifySimulationOtp('123456'), { valid: true });
  assert.deepEqual(verifySimulationOtp('111111'), { valid: true });

  assert.equal(sanitizeReturnPath('/profile'), '/profile');
  assert.equal(sanitizeReturnPath('/certificates'), '/certificates');
  assert.equal(sanitizeReturnPath('/history?claimRef=SOHO-2026-98124'), '/history?claimRef=SOHO-2026-98124');
  assert.equal(sanitizeReturnPath('/history?activityView=received'), '/history?activityView=received');
  assert.equal(sanitizeReturnPath('/office'), '/dashboard');
  assert.equal(sanitizeReturnPath('/admin'), '/dashboard');
  assert.equal(sanitizeReturnPath('/nadia'), '/dashboard');
  assert.equal(sanitizeReturnPath('/unknown-route'), '/dashboard');
  assert.equal(sanitizeReturnPath('https://evil.example.com'), '/dashboard');
  assert.equal(sanitizeReturnPath('//evil.example.com'), '/dashboard');
  assert.equal(sanitizeReturnPath('/login'), '/dashboard');
  assert.equal(sanitizeReturnPath(null), '/dashboard');
  assert.equal(sanitizeReturnPath('/all-taxes?draftId=d1&beneficiaryId=b-1'), '/all-taxes?draftId=d1&beneficiaryId=b-1');
  assert.equal(sanitizeReturnPath('/travel-tax?draftId=d1&reuseRef=SOHO-2026-001'), '/travel-tax?draftId=d1&reuseRef=SOHO-2026-001');
  assert.equal(sanitizeReturnPath('/gift-tax?draftId=d1&reuseRef=ref_1'), '/gift-tax?reuseRef=ref_1');
  assert.equal(sanitizeReturnPath('/profile?draftId=d1&reuseRef=r1&beneficiaryId=b1'), '/profile');
  assert.equal(sanitizeReturnPath('/travel-tax?beneficiaryId=b1'), '/travel-tax');
  for (const value of ['%2F%2Fevil.example.com', '%3Cscript%3E', '%2E%2E%2Fd1', 'x'.repeat(129)]) {
    assert.equal(sanitizeReturnPath('/all-taxes?draftId=' + value), '/all-taxes');
  }
});

test('walk-in continuation preserves the requested service without opening account-only routes', () => {
  for (const path of ['/all-taxes', '/travel-tax', '/gift-tax']) {
    assert.equal(resolveWalkInPaymentTarget(path), path);
    assert.equal(resolveWalkInPaymentTarget(`${path}?ref=sample`), path);
  }
  for (const path of [null, '/profile', '/certificates', '/history', '/travel-tax/invalid', '/login', '//example.com/gift-tax']) {
    assert.equal(resolveWalkInPaymentTarget(path), '/all-taxes');
  }
});

test('LoginView starts unprefilled with password/recovery/walk-in inside V1 modal and FirstLoginNoticeDialog queues notices', async () => {
  await i18n.changeLanguage('en');
  const loginHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/login?returnTo=/profile']}>
            <LoginView />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.doesNotMatch(loginHtml, /value="882349102384"/);
  assert.match(loginHtml, /citizen-login-modal/);
  assert.match(loginHtml, /Login to your sohojkor account/);
  assert.match(loginHtml, /TIN or User ID/);
  assert.match(loginHtml, /Recover account/);
  assert.match(loginHtml, /Continue with OTP/);
  assert.match(loginHtml, /Continue as Walk-In Taxpayer/);

  const notices = getNoticesForTin('882349102384');
  const noticeHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <FirstLoginNoticeDialog disablePortal notices={notices} onAcknowledge={() => {}} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(noticeHtml, /First-Login Account Notice/);
  assert.match(noticeHtml, /Acknowledge &amp; Next/);

  const systemHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <FirstLoginNoticeDialog
          disablePortal
          notices={[
            {
              id: 'sys-1',
              titleEn: 'Verified Jurisdiction Sync',
              titleBn: 'যাচাইকৃত এখতিয়ার তথ্য',
              bodyEn: 'Tax Zone-05 verified.',
              bodyBn: 'কর অঞ্চল-০৫ যাচাইকৃত।',
              kind: 'system',
              badgeEn: 'Verified Account Event',
              badgeBn: 'যাচাইকৃত অ্যাকাউন্ট তথ্য',
              issuedAt: '2026-08-14',
            },
          ]}
          onAcknowledge={() => {}}
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(systemHtml, /Verified Account Event/);
  assert.match(systemHtml, />Acknowledge</);

  const recipientNotices = Array.from({ length: 5 }, (_, idx) => ({
    id: `notif-recv-${idx + 1}`,
    titleEn: `Payment Received from Karim Chowdhury #${idx + 1}`,
    titleBn: 'পেমেন্ট প্রাপ্তি',
    bodyEn: 'Allocated: ৳ 8,500 · Ref: SOHO-2026-66201',
    bodyBn: 'বরাদ্দকৃত পরিমাণ: ৳ ৮,৫০০',
    kind: 'recipient' as const,
    badgeEn: 'Received Payment Notice',
    badgeBn: 'প্রাপ্ত পেমেন্ট বিজ্ঞপ্তি',
    issuedAt: '2026-07-18',
    notificationId: `notif-recv-${idx + 1}`,
    isUnread: idx === 0,
  }));
  const queuedHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <FirstLoginNoticeDialog
          disablePortal
          notices={recipientNotices}
          onAcknowledge={() => {}}
          onReportPayment={() => {}}
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(queuedHtml, /received-notice-scroll-list/);
  assert.match(queuedHtml, /Payment Received from Karim Chowdhury #1/);
  assert.match(queuedHtml, /Payment Received from Karim Chowdhury #5/);
  assert.match(queuedHtml, /received-notice-view-cert/);
  assert.match(queuedHtml, /View Certificate/);
  assert.match(queuedHtml, /Close notification/);
  assert.doesNotMatch(queuedHtml, /received-notice-close/);
});

test('All 30 demo accounts have strictly unique TINs/IDs/contacts, distinct scopes, and fail-closed cross-account profile isolation', async () => {
  const { AUTHORIZED_DIRECTORY_RECORDS, getAllApprovedAccounts } = await import('../../shared/taxpayerAccountsDirectory');
  const { matchAutocompleteOptions } = await import('../../design-system/forms/autocompleteUtils');
  const { resolveTaxpayerProfile } = await import('../profile/profileUtils');

  assert.equal(AUTHORIZED_DIRECTORY_RECORDS.length, 30);
  const userIds = AUTHORIZED_DIRECTORY_RECORDS.map((r) => r.userId);
  const tins = AUTHORIZED_DIRECTORY_RECORDS.map((r) => r.profile.tin);
  const phones = AUTHORIZED_DIRECTORY_RECORDS.map((r) => r.profile.phone);
  const emails = AUTHORIZED_DIRECTORY_RECORDS.map((r) => r.profile.email);

  assert.equal(new Set(userIds).size, 30);
  assert.equal(new Set(tins).size, 30);
  assert.equal(new Set(phones).size, 30);
  assert.equal(new Set(emails).size, 30);

  for (let i = 1; i <= 30; i += 1) {
    const uid = `user${i}`;
    const byId = lookupTinIdentity(uid);
    assert.ok(byId, `Expected lookupTinIdentity('${uid}') to succeed`);
    assert.match(byId.tin, /^\d{12}$/);
    const byTin = lookupTinIdentity(byId.tin);
    assert.equal(byTin?.userId, uid);
    assert.ok(verifyDemoCredentials(uid, uid));
  }

  // P0: User4 must never collide with User1
  const u1 = lookupTinIdentity('user1')!;
  const u2 = lookupTinIdentity('user2')!;
  const u4 = lookupTinIdentity('user4')!;
  assert.equal(u1.tin, '882349102384');
  assert.equal(u4.tin, '882349102404');
  assert.notEqual(u4.tin, u1.tin);
  assert.notEqual(resolveAccountStorageScope(true, u4.tin), resolveAccountStorageScope(true, u1.tin));
  assert.notEqual(resolveAccountStorageScope(true, u4.tin), resolveAccountStorageScope(true, u2.tin));

  // Cross-account profile isolation: User4 does not inherit User1's sample profile fields
  const u1Profile = resolveTaxpayerProfile(u1.profile, true, false);
  const u4Profile = resolveTaxpayerProfile(u4.profile, true, false);
  assert.equal(u1Profile?.registrationNotLinked, false);
  assert.equal(u4Profile?.registrationNotLinked, true);
  assert.equal(u4Profile?.isSampleIdentity, false);
  assert.equal(u4Profile?.profile.tin, u4.tin);
  assert.equal(resolveTaxpayerProfile(u1.profile, true, true), null);

  // Original User1 & User2 notice IDs, order, and content preserved
  const u1Notices = getNoticesForTin(u1.tin);
  assert.deepEqual(u1Notices.map((n) => n.id), ['notice-welcome-2026', 'notice-ay2526-review']);
  assert.match(u1Notices[0].bodyEn, /Tax Credit Certificates require live NBR backend verification/);
  const u2Notices = getNoticesForTin(u2.tin);
  assert.deepEqual(u2Notices.map((n) => n.id), ['notice-tasnim-welcome']);
  assert.match(u2Notices[0].bodyEn, /No data from other sample profiles is merged/);

  // Searchable bilingual account autocomplete options (AUTH-D01)
  const enOptions = getAllApprovedAccounts(false);
  const bnOptions = getAllApprovedAccounts(true);
  assert.equal(enOptions.length, 30);
  assert.equal(bnOptions.length, 30);
  assert.equal(matchAutocompleteOptions(enOptions, '882349102404')[0]?.value, 'user4');
  assert.equal(matchAutocompleteOptions(enOptions, 'Tasnim')[0]?.value, 'user2');
  assert.ok(matchAutocompleteOptions(bnOptions, 'চট্টগ্রাম').length >= 1);

  await i18n.changeLanguage('bn');
  const loginBnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/login']}>
            <LoginView />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.match(loginBnHtml, /demo-account-autocomplete/);
  assert.match(loginBnHtml, /৩০টি অনুমোদিত ডেমো অ্যাকাউন্ট/);
  await i18n.changeLanguage('en');
});

test('OTP challenge state machine enforces 750ms timings, single-flight lock, stale timer cancellation, and preview gate', async () => {
  const {
    createOtpChallengeState,
    invalidateOtpChallenge,
    OTP_AUTO_VERIFY_DELAY_MS,
    OTP_CONTINUATION_DELAY_MS,
    releaseOtpSingleFlightLock,
    rotateOtpChallenge,
    tryAcquireOtpSingleFlightLock,
  } = await import('./otpChallengeLogic');

  assert.equal(OTP_AUTO_VERIFY_DELAY_MS, 750);
  assert.equal(OTP_CONTINUATION_DELAY_MS, 750);

  let state = createOtpChallengeState();
  // Cannot run before credential verification activates challengeId >= 1
  assert.equal(tryAcquireOtpSingleFlightLock({ state, expectedChallengeId: 0, previewAllowed: true }).acquired, false);

  state = rotateOtpChallenge(state);
  const firstId = state.challengeId;
  assert.equal(firstId, 1);

  // Preview mode blocked at execution boundary
  assert.equal(tryAcquireOtpSingleFlightLock({ state, expectedChallengeId: firstId, previewAllowed: false }).acquired, false);

  // Single-flight lock: first acquires, concurrent duplicate call rejected
  const firstLock = tryAcquireOtpSingleFlightLock({ state, expectedChallengeId: firstId, previewAllowed: true });
  assert.equal(firstLock.acquired, true);
  state = firstLock.nextState;
  const dupLock = tryAcquireOtpSingleFlightLock({ state, expectedChallengeId: firstId, previewAllowed: true });
  assert.equal(dupLock.acquired, false);

  // Resend / OTP edit rotates challengeId so stale timer from firstId cannot fire
  state = rotateOtpChallenge(releaseOtpSingleFlightLock(state));
  assert.equal(tryAcquireOtpSingleFlightLock({ state, expectedChallengeId: firstId, previewAllowed: true }).acquired, false);
  const secondId = state.challengeId;
  assert.equal(tryAcquireOtpSingleFlightLock({ state, expectedChallengeId: secondId, previewAllowed: true }).acquired, true);

  // Back / SignOut / Unmount invalidates active challenge so pending continuation timer aborts
  state = invalidateOtpChallenge(state);
  assert.equal(tryAcquireOtpSingleFlightLock({ state, expectedChallengeId: secondId, previewAllowed: true }).acquired, false);
  assert.equal(state.invalidated, true);
});

test('All 30 directory accounts use authoritative V1 fixture names/emails with bilingual BN names and explicit 12/13-digit TIN reconciliation', async () => {
  const { AUTHORIZED_DIRECTORY_RECORDS, getAllApprovedAccounts } = await import('../../shared/taxpayerAccountsDirectory');
  const { isValidSimulationTin, normalizeSimulationTin } = await import('../../design-system/forms/tinInputUtils');
  const { resolveAccountStorageScope } = await import('../../shared/accountSession');

  for (const rec of AUTHORIZED_DIRECTORY_RECORDS) {
    assert.doesNotMatch(rec.profile.name, /^Citizen Taxpayer \d+$/);
    assert.doesNotMatch(rec.profile.email, /@sohojkor\.gov\.bd$/i);
  }
  assert.equal(lookupTinIdentity('user3')?.profile.name, 'Rupali Textiles Ltd.');
  assert.equal(lookupTinIdentity('user3')?.profile.circle, 'circle-3');
  assert.equal(lookupTinIdentity('user3')?.profile.taxpayerType, 'Company');
  assert.equal(lookupTinIdentity('user4')?.profile.name, 'Nusrat Jahan');
  assert.equal(lookupTinIdentity('user30')?.profile.name, 'Taxpayer Account 30');
  assert.equal(lookupTinIdentity('user30')?.profile.circle, 'circle-30');
  assert.equal(lookupTinIdentity('user30')?.profile.taxpayerType, 'Company');

  for (const rec of AUTHORIZED_DIRECTORY_RECORDS) {
    assert.doesNotMatch(rec.profile.name, /Nadia/i);
  }

  const bnOpts = getAllApprovedAccounts(true);
  assert.ok(bnOpts.some((o) => o.label.includes('রূপালী টেক্সটাইলস লিমিটেড')));
  assert.ok(bnOpts.some((o) => o.keywords?.includes('3333333333333')));
  assert.ok(bnOpts.some((o) => o.keywords?.includes('WITHHOLDING_AGENT')));
  assert.ok(bnOpts.some((o) => o.keywords?.includes('1111111111111')));
  assert.ok(bnOpts.some((o) => o.keywords?.includes('2222222222222')));

  // 12- and 13-digit simulation identifier reconciliation
  assert.equal(isValidSimulationTin('882349102384', false), true);
  assert.equal(isValidSimulationTin('8823491023841', false), false);
  assert.equal(isValidSimulationTin('8823491023841', true), true);
  assert.equal(normalizeSimulationTin('8823-4910-2384-1'), '8823491023841');
  assert.equal(resolveAccountStorageScope(true, '8823491023841'), 'acct_8823491023841');
});

test('OTP single-flight lock rejects duplicate submit without clearing active challenge timer', async () => {
  const { createOtpChallengeState, rotateOtpChallenge, tryAcquireOtpSingleFlightLock } = await import('./otpChallengeLogic');
  const timers = rotateOtpChallenge(createOtpChallengeState());
  const acquired = tryAcquireOtpSingleFlightLock({ state: timers, expectedChallengeId: timers.challengeId, previewAllowed: true });
  assert.equal(acquired.acquired, true);
  const dup = tryAcquireOtpSingleFlightLock({ state: acquired.nextState, expectedChallengeId: timers.challengeId, previewAllowed: true });
  assert.equal(dup.acquired, false);
  assert.equal(dup.nextState.challengeId, timers.challengeId);
  assert.equal(dup.nextState.inFlight, true);
  assert.equal(dup.nextState.invalidated, false);
});

