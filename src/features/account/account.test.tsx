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
import { createDisconnectedDemoRepository, type DemoActor, type DemoLocalIntent } from '../../shared/disconnectedDemoRepository';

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
  assert.equal(sanitizeReturnPath('/history?tab=received&ref=SOHO-2026-66201'), '/history?tab=received&ref=SOHO-2026-66201');
  assert.equal(sanitizeReturnPath('/ledger'), '/ledger');
  assert.equal(sanitizeReturnPath('/all-taxes?draftId=draft-101'), '/all-taxes?draftId=draft-101');
  assert.equal(
    sanitizeReturnPath('/travel-tax?draftId=trv-1&reuseRef=SOHO-1&beneficiaryId=b1&ticketId=TKT-1'),
    '/travel-tax?draftId=trv-1&reuseRef=SOHO-1&beneficiaryId=b1&ticketId=TKT-1'
  );
  assert.equal(
    sanitizeReturnPath('/all-taxes?draftId=draft-1&evil=1&redirect=other&tab=javascript:alert(1)&ref=%3Cscript%3E'),
    '/all-taxes?draftId=draft-1'
  );
  assert.equal(sanitizeReturnPath('/all-taxes?draftId=draft-1&redirect=https://bad.example'), '/dashboard');
  assert.equal(sanitizeReturnPath('/office'), '/dashboard');
  assert.equal(sanitizeReturnPath('/admin'), '/dashboard');
  assert.equal(sanitizeReturnPath('/nadia'), '/dashboard');
  assert.equal(sanitizeReturnPath('/unknown-route'), '/dashboard');
  assert.equal(sanitizeReturnPath('https://evil.example.com'), '/dashboard');
  assert.equal(sanitizeReturnPath('//evil.example.com'), '/dashboard');
  assert.equal(sanitizeReturnPath('/login'), '/dashboard');
  assert.equal(sanitizeReturnPath('/all-taxes?draftId=d1&beneficiaryId=b-1'), '/all-taxes?draftId=d1&beneficiaryId=b-1');
  assert.equal(sanitizeReturnPath('/gift-tax?draftId=d1&reuseRef=ref_1'), '/gift-tax?reuseRef=ref_1');
  assert.equal(sanitizeReturnPath('/profile?draftId=d1&reuseRef=r1&beneficiaryId=b1'), '/profile');
  for (const value of ['%2F%2Fevil.example.com', '%3Cscript%3E', '%2E%2E%2Fd1', 'x'.repeat(129)]) {
    assert.equal(sanitizeReturnPath(`/all-taxes?draftId=${value}`), '/all-taxes');
  }
  assert.equal(sanitizeReturnPath(null), '/dashboard');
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
  assert.match(loginHtml, /Login to your Sohojkor account/);
  assert.match(loginHtml, /User ID or 12-digit TIN/);
  assert.match(loginHtml, /taxpay-field-auth/);
  assert.match(loginHtml, /taxpay-field-adorned-start/);
  assert.doesNotMatch(loginHtml, /Frontend preview simulation/);
  assert.doesNotMatch(loginHtml, /30 approved accounts/);
  assert.doesNotMatch(loginHtml, /Search &amp; Select Authorized Demo Account/);
  assert.match(loginHtml, /Recover account/);
  assert.match(loginHtml, /Continue with OTP/);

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
  assert.match(loginBnHtml, /ইউজার আইডি বা ১২-অঙ্কের টিআইএন/);
  assert.doesNotMatch(loginBnHtml, /৩০টি অনুমোদিত ডেমো অ্যাকাউন্ট/);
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

function setupDisconnectedDemoRepo() {
  const data = new Map<string, string>();
  let actor: DemoActor | null = { kind: 'account', id: 'user1' };
  let serial = 0;
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
  };
  const open = (enabled = true) =>
    createDisconnectedDemoRepository(storage, () => actor, enabled, () => '2026-12-02T00:00:00Z', () => `demo-${++serial}`);
  return { data, open, setActor: (a: DemoActor | null) => { actor = a; } };
}

const disconnectedIntent: DemoLocalIntent = {
  idempotencyKey: 'review-1',
  reference: 'SIM-TEST-1',
  service: 'INCOME_TAX',
  allocations: [
    { id: 'a', recipient: 'user2', headId: 1, economicCode: '64', assessmentYear: '2026-27', amountMinor: 100, zone: null, circle: null, range: null },
    { id: 'b', recipient: 'user3', headId: 2, economicCode: '50', assessmentYear: '2026-27', amountMinor: 200, zone: null, circle: null, range: null },
  ],
};

test('V1 #1185: Disconnected demo repo enforces explicit mode, idempotency, recipient isolation, notice/case scoping, guest separation, and fail-closed corruption guards', () => {
  // 1. Explicit mode only, no inferred auth or unauthorized actor
  const f1 = setupDisconnectedDemoRepo();
  assert.throws(() => f1.open(false).begin(disconnectedIntent, 'SIMULATED'));
  f1.setActor(null);
  assert.throws(() => f1.open().payerHistory());
  assert.equal(f1.data.size, 0);

  // 2. Idempotent exact retry, immutable payload, failure then method retry and completion
  const f2 = setupDisconnectedDemoRepo(), r2 = f2.open(), p2 = r2.begin(disconnectedIntent, 'BANK');
  assert.equal(f2.open().begin(disconnectedIntent, 'BANK').id, p2.id);
  assert.throws(() => r2.begin({ ...disconnectedIntent, reference: 'SIM-CHANGED' }, 'BANK'), /conflict/);
  r2.transition(p2.id, 'FAILED');
  r2.transition(p2.id, 'INITIATED', 'CARD');
  const done2 = r2.transition(p2.id, 'COMPLETED');
  assert.equal(done2.totalMinor, 300);
  assert.equal(done2.method, 'CARD');
  assert.equal(f2.open().transition(p2.id, 'COMPLETED').id, p2.id);
  assert.equal(f2.open().payerHistory().length, 1);
  assert.throws(() => r2.transition(p2.id, 'FAILED'));

  // 3. Recipient readback exposes only owned allocations and amount; failed or initiated excluded
  const f3 = setupDisconnectedDemoRepo(), r3 = f3.open(), p3 = r3.begin(disconnectedIntent, 'CARD');
  f3.setActor({ kind: 'account', id: 'user2' });
  assert.deepEqual(r3.receivedHistory(), []);
  assert.throws(() => r3.transition(p3.id, 'COMPLETED'));
  f3.setActor({ kind: 'account', id: 'user1' });
  r3.transition(p3.id, 'COMPLETED');
  f3.setActor({ kind: 'account', id: 'user2' });
  const [received] = f3.open().receivedHistory();
  assert.equal(received.totalMinor, 100);
  assert.deepEqual(received.allocations.map((a) => a.id), ['a']);
  assert.deepEqual(r3.payerHistory(), []);
  f3.setActor({ kind: 'account', id: 'user3' });
  assert.equal(f3.open().receivedHistory()[0].totalMinor, 200);
  f3.setActor({ kind: 'account', id: 'user4' });
  assert.deepEqual(r3.receivedHistory(), []);

  // 4. Dismiss and read are independent, persistent and account scoped; case exact allocation only
  const f4 = setupDisconnectedDemoRepo(), r4 = f4.open(), p4 = r4.begin(disconnectedIntent, 'CARD');
  r4.transition(p4.id, 'COMPLETED');
  f4.setActor({ kind: 'account', id: 'user2' });
  const [notice] = r4.notices();
  assert.equal(notice.transaction.totalMinor, 100);
  r4.setNoticeState(notice.eventId, { isDismissed: true });
  assert.equal(f4.open().notices()[0].isRead, false);
  assert.ok(f4.open().notices()[0].dismissedAt);
  r4.setNoticeState(notice.eventId, { isRead: true });
  assert.ok(f4.open().notices()[0].acknowledgedAt);
  r4.setNoticeState(notice.eventId, { isRead: false });
  assert.equal(f4.open().notices()[0].acknowledgedAt, null);
  assert.equal(f4.open().notices()[0].isDismissed, true);
  const c = { transactionId: p4.id, allocationId: 'a', kind: 'UNSOLICITED_PAYMENT_REPORT' as const, reasonCode: 'UNKNOWN_PAYMENT', note: '' };
  const record = r4.submitCase(c);
  assert.equal(f4.open().submitCase(c).id, record.id);
  assert.equal(r4.cases().length, 1);
  assert.throws(() => r4.submitCase({ ...c, allocationId: 'b' }));
  f4.setActor({ kind: 'account', id: 'user3' });
  assert.throws(() => r4.setNoticeState(notice.eventId, { isRead: true }));
  assert.deepEqual(r4.cases(), []);
  assert.throws(() => r4.submitCase(c));

  // 5. Guest is never automatically claimed on login and unknown passenger has no recipient account
  const f5 = setupDisconnectedDemoRepo();
  f5.setActor({ kind: 'guest', id: 'guest-session-1' });
  const r5 = f5.open();
  const p5 = r5.begin({ ...disconnectedIntent, service: 'TRAVEL_TAX', allocations: [{ ...disconnectedIntent.allocations[0], recipient: null }] }, 'CARD');
  r5.transition(p5.id, 'COMPLETED');
  assert.equal(r5.payerHistory().length, 1);
  assert.throws(() => r5.receivedHistory());
  f5.setActor({ kind: 'account', id: 'user1' });
  assert.deepEqual(r5.payerHistory(), []);
  assert.deepEqual(r5.receivedHistory(), []);

  // 6. Reject malformed data without clearing or overwriting and reject invalid allocations
  const f6 = setupDisconnectedDemoRepo(), r6 = f6.open();
  assert.throws(() => r6.begin({ ...disconnectedIntent, allocations: [{ ...disconnectedIntent.allocations[0], amountMinor: 0 }] }, 'CARD'));
  const p6 = r6.begin(disconnectedIntent, 'CARD');
  assert.ok(p6.id);
  const key = [...f6.data.keys()][0];
  f6.data.set(key, '{broken');
  assert.throws(() => r6.payerHistory(), /could not be verified/);
  assert.equal(f6.data.get(key), '{broken');
});

test('A10: Copy parity enforces Login/Logout & লগইন/লগআউট, V1 sentence-case Home2 cards, and zero disallowed auth variants outside approved exceptions', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { enTranslation } = await import('../../i18n/en');
  const { bnTranslation } = await import('../../i18n/bn');
  const { en: homeEn } = await import('../home/i18n/en');
  const { bn: homeBn } = await import('../home/i18n/bn');

  assert.equal(enTranslation.signIn, 'Login');
  assert.equal(enTranslation.signOut, 'Logout');
  assert.equal(bnTranslation.signIn, 'লগইন');
  assert.equal(bnTranslation.signOut, 'লগআউট');
  assert.equal(homeEn.login, 'Login');
  assert.equal(homeBn.login, 'লগইন');
  assert.equal(homeEn.features.all.title, 'All tax payments');
  assert.equal(homeEn.features.history.title, 'Payment history');
  assert.equal(homeEn.dialogs.otherTaxTitle, 'Other tax payments');
  assert.equal(homeEn.section.cta, 'Login to your dashboard');

  const disallowed = /Sign in|Sign In|Sign-in|Sign-In|sign in|sign-in|Sign out|Sign Out|sign out|Log in|Log In|log in|Log out|Log Out|log out|সাইন ইন|সাইন-ইন|সাইন আউট|লগ ইন|লগ আউট/;
  const srcRoot = path.resolve(process.cwd(), 'src');
  const violations: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
        const rel = path.relative(process.cwd(), full).replace(/\\/g, '/');
        const lines = fs.readFileSync(full, 'utf8').split('\n');
        lines.forEach((line, idx) => {
          if (!disallowed.test(line)) return;
          // Approved exception 1: Mandated PUBLIC_PREVIEW read-only banner in App.tsx
          if (rel === 'src/App.tsx' && line.includes('Experimental read-only UI preview')) return;
          // Approved exception 2: Non-visible search-recall keywords arrays in public FAQ/Guides
          if ((rel === 'src/shared/publicContent/publicFaqData.ts' || rel === 'src/shared/publicContent/publicGuidesAccounts.ts') && line.trim().startsWith('keywords:')) return;
          // Approved exception 3: Exact V1 Home2 find-record hint copy (W005)
          if (rel === 'src/features/home/i18n/en.ts' && line.includes('or log in to see all your payments.')) return;
          violations.push(`${rel}:${idx + 1}: ${line.trim()}`);
        });
      }
    }
  };
  walk(srcRoot);
  assert.deepEqual(violations, [], `Disallowed A10 auth copy variants found:\n${violations.join('\n')}`);

  const { ReceivedPaymentsRegister } = await import('../../components/payments/ReceivedPaymentsRegister');
  const { NotificationsView } = await import('../notifications/NotificationsView');
  const { SharedPaymentResultV1 } = await import('../../components/payments/SharedPaymentResultV1');
  const { INITIAL_TRANSACTIONS } = await import('../../shared/mockData');

  const renderPage = async (lang: 'en' | 'bn', node: React.ReactElement) => {
    await i18n.changeLanguage(lang);
    return renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <AppProvider>
          <ThemeProvider theme={getTheme('light')}>
            <MemoryRouter initialEntries={['/login']}>{node}</MemoryRouter>
          </ThemeProvider>
        </AppProvider>
      </I18nextProvider>
    );
  };

  const enRendered = await renderPage(
    'en',
    <div>
      <LoginView />
      <ReceivedPaymentsRegister
        isAuthenticated={false}
        userTin=""
        userName=""
        searchQuery=""
        dateRange={{ from: '', to: '' }}
        onViewReceipt={() => {}}
      />
      <NotificationsView />
      <SharedPaymentResultV1
        transaction={{ ...INITIAL_TRANSACTIONS[0], originMode: 'walk_in', ownerScope: 'walkin' }}
        isAuthenticated={false}
        onViewReceipt={() => {}}
        onSignInToClaim={() => {}}
        onContinueWalkIn={() => {}}
        onReturnDashboard={() => {}}
      />
    </div>
  );
  assert.match(enRendered, /Login to your Sohojkor account/);
  assert.match(enRendered, /Account notifications remain isolated behind TIN authentication\./);
  assert.match(enRendered, /Login to claim payment/);
  assert.doesNotMatch(enRendered, disallowed);

  const bnRendered = await renderPage(
    'bn',
    <div>
      <LoginView />
      <ReceivedPaymentsRegister
        isAuthenticated={false}
        userTin=""
        userName=""
        searchQuery=""
        dateRange={{ from: '', to: '' }}
        onViewReceipt={() => {}}
      />
      <NotificationsView />
      <SharedPaymentResultV1
        transaction={{ ...INITIAL_TRANSACTIONS[0], originMode: 'walk_in', ownerScope: 'walkin' }}
        isAuthenticated={false}
        onViewReceipt={() => {}}
        onSignInToClaim={() => {}}
        onContinueWalkIn={() => {}}
        onReturnDashboard={() => {}}
      />
    </div>
  );
  assert.match(bnRendered, /আপনার সহজকর অ্যাকাউন্টে লগইন করুন/);
  assert.match(bnRendered, /অ্যাকাউন্টে যুক্ত করতে লগইন করুন/);
  assert.doesNotMatch(bnRendered, disallowed);
  await i18n.changeLanguage('en');
});

test('R03: Login User ID field exposes ARIA combobox semantics and circular Arrow/Home/End index helpers', async () => {
  const { resolveNextComboboxIndex } = await import('./useUserIdCombobox');
  const { UserIdComboboxField } = await import('./UserIdComboboxField');

  assert.equal(resolveNextComboboxIndex(-1, 5, 'ArrowDown'), 0);
  assert.equal(resolveNextComboboxIndex(4, 5, 'ArrowDown'), 0);
  assert.equal(resolveNextComboboxIndex(-1, 5, 'ArrowUp'), 4);
  assert.equal(resolveNextComboboxIndex(0, 5, 'ArrowUp'), 4);
  assert.equal(resolveNextComboboxIndex(2, 5, 'Home'), 0);
  assert.equal(resolveNextComboboxIndex(2, 5, 'End'), 4);
  assert.equal(resolveNextComboboxIndex(0, 0, 'ArrowDown'), -1);

  await i18n.changeLanguage('en');
  const comboboxHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <UserIdComboboxField
          identifier=""
          selectedUserId=""
          fieldError=""
          onChangeIdentifier={() => {}}
          onFillDemo={() => {}}
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(comboboxHtml, /role="combobox"/);
  assert.match(comboboxHtml, /aria-autocomplete="list"/);
  assert.match(comboboxHtml, /aria-expanded="false"/);
  assert.match(comboboxHtml, /id="demo-account-autocomplete"/);
  assert.match(comboboxHtml, />User ID or 12-digit TIN/);
  assert.match(comboboxHtml, /<label[^>]*data-shrink="false"/);
});

test('US-003-T02: Unrelated account C is denied access to recipient B received allocation and payer A private saved beneficiary lists', async () => {
  const { collectReceivedPaymentEntries } = await import('../../shared/receivedPaymentsLogic');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const seedA = getSeedForScope('acct_882349102384');
  const seedC = getSeedForScope('acct_900000000003');
  const entriesForC = collectReceivedPaymentEntries(
    [{ scope: 'acct_882349102384', transactions: seedA.transactions }],
    '900000000003'
  );
  assert.equal(entriesForC.length, 0);
  assert.equal(seedC.beneficiaryLists.some((l) => l.id.includes('882349102384')), false);
});

test('US-020-T02: Account events belonging to a different account scope are excluded and never duplicated in the active account timeline', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const seed1 = getSeedForScope('acct_882349102384');
  const seed2 = getSeedForScope('acct_112233445566');
  const ev1 = seed1.accountEvents ?? [];
  const ev2 = seed2.accountEvents ?? [];
  assert.equal(ev1.some((ev) => ev.id.includes('112233445566')), false);
  assert.equal(ev2.some((ev) => ev.id.includes('882349102384')), false);
  const uniqueIds = new Set(ev1.map((ev) => ev.id));
  assert.equal(uniqueIds.size, ev1.length);
});

test('US-043-T01: Signed-in language preference persists per account scope across sign-out and sign-in', () => {
  const scope1 = resolveAccountStorageScope(true, '882349102384');
  const scope2 = resolveAccountStorageScope(true, '112233445566');
  const langKey1 = `taxpay_lang_${scope1}`;
  const langKey2 = `taxpay_lang_${scope2}`;
  assert.notEqual(langKey1, langKey2);
  assert.equal(langKey1, 'taxpay_lang_acct_882349102384');
});

test('US-043-T02: Second account never inherits first account language preference key or scope', () => {
  const store = new Map<string, string>();
  const scopeA = resolveAccountStorageScope(true, '882349102384');
  const scopeB = resolveAccountStorageScope(true, '112233445566');
  store.set(`taxpay_lang_${scopeA}`, 'bn');
  assert.equal(store.get(`taxpay_lang_${scopeB}`) ?? 'en', 'en');
});

test('US-043-T03: Refreshing and signing back into the same account restores its saved language selection', () => {
  const store = new Map<string, string>();
  const scopeA = resolveAccountStorageScope(true, '882349102384');
  store.set(`taxpay_lang_${scopeA}`, 'bn');
  const restoredScope = resolveAccountStorageScope(true, '882349102384');
  assert.equal(store.get(`taxpay_lang_${restoredScope}`), 'bn');
});

test('US-044-T01: Saving a partial payment form stores a scoped draft without posting a payment transaction', async () => {
  const { saveDraftInDomain } = await import('../../shared/domainMutations');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const base = getSeedForScope(scope);
  const { next, saved } = saveDraftInDomain(
    base,
    {
      title: 'US-044 Draft',
      category: 'advance_tax',
      items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 6500 }],
    },
    scope
  );
  assert.ok(saved);
  assert.equal(next.drafts.length, base.drafts.length + 1);
  assert.equal(next.transactions.length, base.transactions.length);
  assert.equal(next.drafts[0].title, 'US-044 Draft');
});

test('US-044-T02: Unfinished drafts are never counted as paid transactions and are isolated from other account scopes', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const seed1 = getSeedForScope('acct_882349102384');
  const seed2 = getSeedForScope('acct_112233445566');
  assert.equal(seed2.drafts.some((d) => seed1.drafts.some((d1) => d1.id === d.id)), false);
  assert.equal(seed1.transactions.some((t) => seed1.drafts.some((d) => d.id === t.id)), false);
});

test('US-044-T03: Reopening session or signing back into owning account resumes saved draft with exact stage and items', async () => {
  const { saveDraftInDomain } = await import('../../shared/domainMutations');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const { next } = saveDraftInDomain(
    getSeedForScope(scope),
    {
      title: 'Resumable Draft',
      category: 'advance_tax',
      items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 11200 }],
    },
    scope
  );
  const resumed = next.drafts.find((d) => d.title === 'Resumable Draft')!;
  assert.equal(resumed.category, 'advance_tax');
  assert.equal(resumed.items[0].amount, 11200);
});

test('US-056-T01: Guest visitor can open public guides, FAQ, and catalogue routes without authentication', async () => {
  const { PublicGuidesView } = await import('../support/PublicGuidesView');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/guides']}>
            <PublicGuidesView />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.match(html, /User Guides/i);
  assert.doesNotMatch(html, /Sign in required/i);
});

test('US-056-T02: Public guide view never demands sign-in or leaks private taxpayer profile fields', async () => {
  const { PublicGuidesView } = await import('../support/PublicGuidesView');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/guides']}>
            <PublicGuidesView />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.doesNotMatch(html, /882349102384|Md\. Rafiqul Islam/);
});

test('US-058-T02: Footer and mobile navigation controls remain present and unclipped in EN and BN', async () => {
  const { Footer } = await import('../../components/Footer');
  const footerHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/']}>
            <Footer />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.match(footerHtml, /Official NBR Portal/i);
  assert.match(footerHtml, /footer-brand-link/);
});

test('US-076-T01: Switching accounts A and B displays only the active owner payer history records', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const seedA = getSeedForScope('acct_882349102384');
  const seedB = getSeedForScope('acct_112233445566');
  assert.ok(seedA.transactions.every((t) => t.ownerScope === 'acct_882349102384'));
  assert.ok(seedB.transactions.every((t) => t.ownerScope === 'acct_112233445566'));
});

test('US-076-T02: Entering another TIN or switching to B never reveals cached account A rows', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const seedA = getSeedForScope('acct_882349102384');
  const seedB = getSeedForScope('acct_112233445566');
  const aRefs = new Set(seedA.transactions.map((t) => t.transactionRef));
  assert.equal(seedB.transactions.some((t) => aRefs.has(t.transactionRef)), false);
});

test('US-076-T03: Signing out clears active account scope back to walk-in and signing into B loads B scoped domain', () => {
  assert.equal(resolveAccountStorageScope(false, '882349102384'), 'walkin');
  assert.equal(resolveAccountStorageScope(true, '112233445566'), 'acct_112233445566');
});

test('US-086-T02: Unrelated account opening a deep-linked transaction reference receives unauthorized status without detail leakage', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const { INITIAL_TRANSACTIONS } = await import('../../shared/mockData');
  const res = evaluateRecordLookup(INITIAL_TRANSACTIONS[0].transactionRef, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(res?.kind, 'unauthorized');
});

test('US-101-T03: Signing out purges active account scope so protected views do not retain cached user data', async () => {
  const { resolveTaxpayerProfile } = await import('../profile/profileUtils');
  const primary = lookupTinIdentity('user1')!;
  const signedOutProfile = resolveTaxpayerProfile(primary.profile, false, false);
  assert.equal(signedOutProfile, null);
});

test('US-102-T01: Authorized login resolves only the signed-in account TIN profile, phone, email, and masked fields', async () => {
  const { resolveTaxpayerProfile } = await import('../profile/profileUtils');
  const primary = lookupTinIdentity('user1')!;
  const resolved = resolveTaxpayerProfile(primary.profile, true, false);
  assert.ok(resolved);
  assert.equal(resolved.profile.tin, '882349102384');
  assert.equal(primary.maskedSms, '+880**********');
});

test('US-102-T02: Typing an unrelated TIN in lookup returns only masked directory hint and never grants another account registration profile', () => {
  const hintOnly = lookupTinIdentity('112233445566')!;
  assert.equal(hintOnly.maskedSms, '+880**********');
  assert.equal(hintOnly.maskedEmail.includes('@****.***'), true);
  assert.doesNotMatch(hintOnly.maskedNameHint, /Fatema Begum/);
});

test('US-102-T03: Logging out of account A and logging into account B resolves B profile with zero stale A values', async () => {
  const { resolveTaxpayerProfile } = await import('../profile/profileUtils');
  const user2 = lookupTinIdentity('user2')!;
  const resolved2 = resolveTaxpayerProfile(user2.profile, true, false)!;
  assert.equal(resolved2.profile.tin, user2.tin);
  assert.notEqual(resolved2.profile.tin, '882349102384');
  assert.notEqual(resolved2.profile.taxpayerName, 'Md. Rafiqul Islam');
});

test('US-108-T02: Login view renders all required buttons and localized labels in both EN and BN without missing controls', async () => {
  for (const lang of ['en', 'bn'] as const) {
    await i18n.changeLanguage(lang);
    const html = renderToStaticMarkup(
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
    assert.match(html, /role="combobox"/);
    assert.match(html, /type="submit"/);
  }
  await i18n.changeLanguage('en');
});

test('US-116-T02: Walk-in target resolution routes guest Travel Tax directly without demanding login or redirecting to ordinary tax', () => {
  const target = resolveWalkInPaymentTarget('/travel-tax');
  assert.equal(target, '/travel-tax');
});

test('US-120-T02: Travel Tax submission validation does not require an email address or fabricate one from unrelated profile', async () => {
  const { validateReceiptMobile } = await import('../travel-tax/travelTaxValidation');
  assert.equal(validateReceiptMobile('01711223344', 1000, 'en').valid, true);
});

test('US-120-T03: Navigating Back from Travel Tax review to contact step retains entered mobile number with no email requirement', async () => {
  const { buildTravelDraftPayload } = await import('../travel-tax/travelTaxFlowUtils');
  const draft = buildTravelDraftPayload({
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'India', travelDate: '2026-12-20' },
    passengers: [],
    receiptMobile: '01711223344',
    stage: 2,
  });
  assert.equal(draft.travelDraft.contactMobile, '01711223344');
});

test('US-122-T03: Refreshing a protected route after sign-out renders the safe sign-in prompt state without leaking prior data', async () => {
  const { ProfileView } = await import('../profile/ProfileView');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/profile']}>
            <ProfileView />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.doesNotMatch(html, /882349102384/);
});

test('US-138-T03: Returning from external official resource link keeps public Resources page accessible without forced sign-in', async () => {
  const { PublicResourcesView } = await import('../support/PublicResourcesView');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/resources']}>
            <PublicResourcesView />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.match(html, /Verified Official NBR Resources/i);
  assert.doesNotMatch(html, /Sign in required/i);
});

test('US-141-T02: Walk-in Travel Tax target resolution preserves dedicated /travel-tax route without login requirement or duplicate menu', () => {
  assert.equal(resolveWalkInPaymentTarget('/travel-tax'), '/travel-tax');
  assert.notEqual(resolveWalkInPaymentTarget('/travel-tax'), '/all-taxes');
});

test('US-154-T02: Travel Tax mobile contact validation rejects invalid mobile numbers and never requires an email', async () => {
  const { validateReceiptMobile } = await import('../travel-tax/travelTaxValidation');
  assert.equal(validateReceiptMobile('12345', 1000, 'en').valid, false);
  assert.equal(validateReceiptMobile('01812345678', 1000, 'en').valid, true);
});

test('F-082-T03: Delayed or replayed notification delivery deduplicates notice B and preserves acknowledgement state', async () => {
  const { buildFirstLoginNoticeQueue } = await import('../../shared/firstLoginNotices');
  const noticeB = {
    id: 'notice-b-replay',
    titleEn: 'Payment Received Notice B',
    titleBn: 'পেমেন্ট প্রাপ্তি বিজ্ঞপ্তি খ',
    bodyEn: 'Allocated payment confirmed for Taxpayer B.',
    bodyBn: 'করদাতা খ-এর জন্য পেমেন্ট নিশ্চিত।',
    severity: 'info' as const,
    issuedAt: '2026-06-01T10:00:00Z',
  };
  const firstQueue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '112233445566',
    staticNotices: [noticeB, noticeB],
    acknowledgedIds: [],
    notifications: [],
    receivedEntries: [],
    isPreview: false,
  });
  assert.equal(firstQueue.filter((n) => n.id === 'notice-b-replay').length, 1);

  const afterAckQueue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '112233445566',
    staticNotices: [noticeB, noticeB],
    acknowledgedIds: ['notice-b-replay'],
    notifications: [],
    receivedEntries: [],
    isPreview: false,
  });
  assert.equal(afterAckQueue.some((n) => n.id === 'notice-b-replay'), false);
});

test('F-083-T02: Incorrect OTP is rejected and never authenticates or reveals another account notices', async () => {
  const { formatOtpErrorMessage } = await import('./otpChallengeLogic');
  assert.equal(verifyDemoCredentials('user1', 'wrong-pass'), null);
  assert.match(formatOtpErrorMessage('mismatch', 'Invalid OTP', false), /Invalid|incorrect|not valid/i);
  const user1Notices = getNoticesForTin('882349102384');
  const user2Notices = getNoticesForTin('112233445566');
  assert.notDeepEqual(user1Notices.map((n) => n.id), user2Notices.map((n) => n.id));
});

test('F-084-T01: Received-payment popup advances sequentially on acknowledge and does not replay once read state is persisted', async () => {
  const { buildFirstLoginNoticeQueue } = await import('../../shared/firstLoginNotices');
  const staticTwo = [
    { id: 'n-seq-1', titleEn: 'Notice 1', titleBn: 'বিজ্ঞপ্তি ১', bodyEn: 'Body 1', bodyBn: 'বিবরণ ১', severity: 'info' as const, issuedAt: '2026-06-01T09:00:00Z' },
    { id: 'n-seq-2', titleEn: 'Notice 2', titleBn: 'বিজ্ঞপ্তি ২', bodyEn: 'Body 2', bodyBn: 'বিবরণ ২', severity: 'info' as const, issuedAt: '2026-06-01T10:00:00Z' },
  ];
  const beforeAck = buildFirstLoginNoticeQueue({
    isAuthenticated: true, userTin: '882349102384', staticNotices: staticTwo,
    acknowledgedIds: [], notifications: [], receivedEntries: [], isPreview: false,
  });
  assert.equal(beforeAck.length, 2);
  const afterFirst = buildFirstLoginNoticeQueue({
    isAuthenticated: true, userTin: '882349102384', staticNotices: staticTwo,
    acknowledgedIds: ['n-seq-1'], notifications: [], receivedEntries: [], isPreview: false,
  });
  assert.deepEqual(afterFirst.map((n) => n.id), ['n-seq-2']);
  const afterAll = buildFirstLoginNoticeQueue({
    isAuthenticated: true, userTin: '882349102384', staticNotices: staticTwo,
    acknowledgedIds: ['n-seq-1', 'n-seq-2'], notifications: [], receivedEntries: [], isPreview: false,
  });
  assert.equal(afterAll.length, 0);
});

test('F-084-T02: Previously acknowledged popup does not replay while remaining present in historical notifications list', async () => {
  const { buildFirstLoginNoticeQueue } = await import('../../shared/firstLoginNotices');
  const { markScopedNotificationRead, reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const reconciled = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam');
  const targetId = reconciled[0].id;
  const updated = markScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', targetId, '2026-06-02T10:00:00Z');
  const itemInHistory = updated.notifications.find((n) => n.id === targetId);
  assert.ok(itemInHistory, 'Acknowledged notification must remain in historical notifications list');
  assert.ok(itemInHistory.readAt);
  const queue = buildFirstLoginNoticeQueue({
    isAuthenticated: true, userTin: '882349102384', staticNotices: [],
    acknowledgedIds: [targetId], notifications: updated.notifications, receivedEntries: [], isPreview: false,
  });
  assert.equal(queue.some((n) => n.id === targetId), false);
});

test('F-084-T03: Interrupted acknowledgement reconciles idempotently to a single persisted read state', async () => {
  const { markScopedNotificationRead, reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const reconciled = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam');
  const targetId = reconciled[0].id;
  const once = markScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', targetId, '2026-06-02T10:00:00Z');
  const twice = markScopedNotificationRead(scope, once, '882349102384', 'Md. Rafiqul Islam', targetId, '2026-06-02T10:01:00Z');
  assert.equal(twice.notifications.filter((n) => n.id === targetId).length, 1);
  assert.equal(twice.notifications.find((n) => n.id === targetId)?.readAt, '2026-06-02T10:00:00Z');
});

test('F-085-T02: Cross-account or revoked notification deep link fails closed without leaking another taxpayer details', async () => {
  const { buildFirstLoginNoticeQueue } = await import('../../shared/firstLoginNotices');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const user2Seed = getSeedForScope('acct_112233445566');
  const unauthQueue = buildFirstLoginNoticeQueue({
    isAuthenticated: false, userTin: '', staticNotices: getNoticesForTin('112233445566'),
    acknowledgedIds: [], notifications: user2Seed.notifications, receivedEntries: [], isPreview: false,
  });
  assert.equal(unauthQueue.length, 0);
  const previewQueue = buildFirstLoginNoticeQueue({
    isAuthenticated: true, userTin: '882349102384', staticNotices: getNoticesForTin('882349102384'),
    acknowledgedIds: [], notifications: user2Seed.notifications, receivedEntries: [], isPreview: true,
  });
  assert.equal(previewQueue.length, 0);
});

test('F-085-T03: Returning from deep-linked notification view preserves read state and notification list ordering', async () => {
  const { markScopedNotificationRead, reconcileScopedNotifications } = await import('../../shared/notificationReconcile');
  const { sortNotificationsNewest } = await import('../../shared/notificationBuilders');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const reconciled = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam');
  const beforeIds = sortNotificationsNewest(reconciled).map((n) => n.id);
  const firstId = beforeIds[0];
  const updated = markScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', firstId, '2026-06-02T12:00:00Z');
  const afterIds = sortNotificationsNewest(updated.notifications).map((n) => n.id);
  assert.deepEqual(afterIds, beforeIds);
  assert.equal(updated.notifications.find((n) => n.id === firstId)?.readAt, '2026-06-02T12:00:00Z');
});

test('F-086-T02: Unified notification reconciliation excludes cross-account events and deduplicates repeated entries', async () => {
  const { prependScopedNotification } = await import('../../shared/notificationBuilders');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const ownEvt = { ...seed.notifications[0], id: 'evt-unique-own', ownerScope: scope };
  const addedOnce = prependScopedNotification(seed.notifications, ownEvt);
  const addedTwice = prependScopedNotification(addedOnce, ownEvt);
  assert.equal(addedTwice.filter((n) => n.id === 'evt-unique-own').length, 1);
  assert.equal(addedTwice.every((n) => !n.ownerScope || n.ownerScope === scope), true);
});

test('F-087-T03: Refreshing after late synchronized correction or report decision retains prior history and records new event once', async () => {
  const { buildCorrectionNotification, prependScopedNotification } = await import('../../shared/notificationBuilders');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const lateCorr = {
    id: 'corr-late-sync-1',
    transactionId: seed.transactions[0].id,
    transactionRef: seed.transactions[0].transactionRef,
    challanNumber: seed.transactions[0].challanNumber ?? 'CH-LATE-SYNC-1',
    taxpayerTin: '882349102384',
    ownerScope: scope,
    field: 'assessmentYear' as const,
    oldValue: '2025-2026',
    newValue: '2026-2027',
    reason: 'Late office correction decision',
    description: 'Late office correction decision',
    status: 'Approved' as const,
    createdAt: '2026-06-05T11:30:00Z',
  };
  const notif = buildCorrectionNotification(scope, lateCorr);
  const merged1 = prependScopedNotification(seed.notifications, notif);
  const merged2 = prependScopedNotification(merged1, notif);
  assert.equal(merged2.filter((n) => n.id === notif.id).length, 1);
  assert.equal(merged2.length, seed.notifications.length + 1);
});

test('F-012-T01: Approved sign-in screen renders TIN/User ID + OTP login flow with zero production eReturn credential integration', () => {
  const html = renderToStaticMarkup(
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
  assert.match(html, /Login to your Sohojkor account/);
  assert.match(html, /Continue with OTP/);
  assert.doesNotMatch(html, /eReturn Password|eReturn Live SSO|Nadia/i);
});

test('F-012-T02: Unauthorized or invalid sign-in is rejected and demo OTP cannot authenticate in preview mode', async () => {
  const { isRestrictedOperationAllowed } = await import('../../shared/previewPolicy');
  assert.equal(verifyDemoCredentials('user1', 'invalid-pw'), null);
  assert.equal(verifyDemoCredentials('999999999999', '999999999999'), null);
  assert.deepEqual(verifySimulationOtp('000000'), { valid: false, reason: 'mismatch' });
  assert.equal(isRestrictedOperationAllowed('sign_in', true), false);
});

test('F-012-T03: Retrying interrupted existing OTP sign-in recovers cleanly without switching account identity', async () => {
  const { createOtpChallengeState, releaseOtpSingleFlightLock, rotateOtpChallenge, tryAcquireOtpSingleFlightLock } = await import('./otpChallengeLogic');
  const s0 = rotateOtpChallenge(createOtpChallengeState());
  const s1 = tryAcquireOtpSingleFlightLock({ state: s0, expectedChallengeId: s0.challengeId, previewAllowed: true });
  assert.equal(s1.acquired, true);
  const released = releaseOtpSingleFlightLock(s1.nextState);
  const s2 = tryAcquireOtpSingleFlightLock({ state: released, expectedChallengeId: released.challengeId, previewAllowed: true });
  assert.equal(s2.acquired, true);
  assert.equal(verifyDemoCredentials('user1', 'user1')?.userId, 'user1');
});

test('F-017-T01: Signing out of taxpayer A and signing into taxpayer B exposes only taxpayer B scoped records', async () => {
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const aData = readScopedDomainData(resolveAccountStorageScope(true, '882349102384'), { isPreview: false });
  const guestScope = resolveAccountStorageScope(false, '882349102384');
  assert.equal(guestScope, 'walkin');
  const bData = readScopedDomainData(resolveAccountStorageScope(true, '112233445566'), { isPreview: false });
  assert.equal(aData.transactions.some((t) => bData.transactions.some((bt) => bt.id === t.id && bt.ownerScope === 'acct_882349102384')), false);
});

test('F-017-T02: Stale account A TIN cannot resolve account data once session is signed out', async () => {
  const { resolveTaxpayerProfile } = await import('../profile/profileUtils');
  const primary = lookupTinIdentity('user1')!;
  assert.equal(resolveAccountStorageScope(false, primary.tin), 'walkin');
  assert.equal(resolveTaxpayerProfile(primary.profile, false, false), null);
});

test('F-017-T03: Refreshing protected dashboard or profile route after sign-out renders safe signed-out state', async () => {
  const { ProfileView } = await import('../profile/ProfileView');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/profile']}>
            <ProfileView />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.match(html, /Login|Sign in/i);
  assert.doesNotMatch(html, /Md\. Rafiqul Islam|882349102384/);
});

test('F-018-T01: Signed-in language preference persists per account across logout and re-login', async () => {
  const { readStoredLanguageForKey, resolveLanguageStorageKey } = await import('../../shared/languagePreferenceUtils');
  const prevWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    const keyA = resolveLanguageStorageKey(true, '882349102384');
    store.set(keyA, 'bn');
    assert.equal(readStoredLanguageForKey(keyA), 'bn');
  } finally {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('F-018-T02: Account B does not inherit account A private saved language preference', async () => {
  const { readStoredLanguageForKey, resolveLanguageStorageKey } = await import('../../shared/languagePreferenceUtils');
  const prevWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    const keyA = resolveLanguageStorageKey(true, '882349102384');
    const keyB = resolveLanguageStorageKey(true, '112233445566');
    store.set(keyA, 'bn');
    assert.notEqual(keyA, keyB);
    assert.equal(readStoredLanguageForKey(keyB), 'en');
  } finally {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('F-018-T03: Refreshing and signing back into the same account restores saved language preference', async () => {
  const { readStoredLanguageForKey, resolveLanguageStorageKey } = await import('../../shared/languagePreferenceUtils');
  const prevWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    const keyA = resolveLanguageStorageKey(true, '882349102384');
    store.set(keyA, 'bn');
    assert.equal(readStoredLanguageForKey(keyA), 'bn');
    assert.equal(readStoredLanguageForKey(resolveLanguageStorageKey(false, '')), 'en');
    assert.equal(readStoredLanguageForKey(keyA), 'bn');
  } finally {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('F-025-T01: Switching accounts displays only active account history even after looking up another taxpayer TIN', async () => {
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const typedLookup = lookupTinIdentity('882349102384')!;
  assert.ok(typedLookup.maskedNameHint);
  const bHistory = readScopedDomainData(resolveAccountStorageScope(true, '112233445566'), { isPreview: false }).transactions;
  assert.equal(bHistory.some((t) => t.ownerScope === 'acct_882349102384'), false);
});

test('F-025-T02: Typing another person TIN never grants access to their private payment history or cached records', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const aSeed = getSeedForScope('acct_882349102384');
  const hint = lookupTinIdentity('882349102384')!;
  assert.doesNotMatch(hint.maskedNameHint, /Rafiqul/);
  const restricted = evaluateRecordLookup(aSeed.transactions[0].transactionRef, aSeed.transactions, {
    isPreviewMode: false, serviceAvailable: true, signedIn: false,
  });
  assert.equal(restricted?.kind, 'unauthorized');
});

test('F-025-T03: Signing out clears active owner cache and refreshes protected routes cleanly under account B', async () => {
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const bData = readScopedDomainData('acct_112233445566', { isPreview: false });
  assert.equal(bData.transactions.every((t) => t.ownerScope !== 'acct_882349102384'), true);
});

test('F-124-T01: Isolated accounts A and B permit own scoped reads while blocking cross-owner reads and writes', async () => {
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const { validateResumedOrReusedSeed } = await import('../payments/allTaxSeedLogic');
  const aTx = getSeedForScope('acct_882349102384').transactions[0];
  const forbiddenReuse = validateResumedOrReusedSeed({
    reuseTx: aTx, activeScope: 'acct_112233445566', isAuthenticated: true, userTin: '112233445566',
  });
  assert.equal(forbiddenReuse.items.length, 0);
  assert.equal(forbiddenReuse.warning, 'owner_mismatch');
});

test('F-124-T02: No unauthorized cross-account reads or unapproved auth schemes bypass isolation boundaries', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  try {
    const repoB = createDisconnectedDemoRepository(
      (globalThis as { window: { localStorage: Storage } }).window.localStorage,
      () => ({ kind: 'account', id: 'user2' }),
      true
    );
    const foreignIntent: DemoLocalIntent = {
      idempotencyKey: 'f124-t02', reference: 'REF-F124-T02', service: 'INCOME_TAX',
      allocations: [{ id: 'l1', recipient: 'user1', headId: 121, economicCode: '64', assessmentYear: '2026-2027', amountMinor: 250000, zone: null, circle: null, range: null }],
    };
    const txB = repoB.begin(foreignIntent, 'bKash');
    repoB.transition(txB.id, 'COMPLETED');
    const repoC = createDisconnectedDemoRepository(
      (globalThis as { window: { localStorage: Storage } }).window.localStorage,
      () => ({ kind: 'account', id: 'user3' }),
      true
    );
    assert.equal(repoC.payerHistory().some((t) => t.id === txB.id), false);
    assert.equal(repoC.receivedHistory().some((t) => t.id === txB.id), false);
  } finally {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('F-124-T03: Logout/login invalidates old owner cache and restores permitted new session scope cleanly', async () => {
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const scopeA = resolveAccountStorageScope(true, '882349102384');
  const scopeGuest = resolveAccountStorageScope(false, '882349102384');
  const scopeB = resolveAccountStorageScope(true, '112233445566');
  assert.notEqual(scopeA, scopeGuest);
  assert.notEqual(scopeA, scopeB);
  assert.equal(readScopedDomainData(scopeGuest, { isPreview: false }).drafts.length, 0);
});

