import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { getTheme } from '../../design-system/theme';
import { AppDateLocalizationProvider } from '../../design-system/dates';
import i18n from '../../i18n/i18n';
import { AppProvider } from '../../shared/AppContext';
import { resolveLanguageStorageKey, readStoredLanguageForKey } from '../../shared/languagePreferenceUtils';
import {
  ISOLATED_SECONDARY_USER,
  VALID_DEMO_OTPS,
  getAllApprovedAccounts,
  getNoticesForTin,
  lookupTinIdentity,
  maskFirstThreeDigits,
  maskHiddenEmailDomain,
  resolveAccountStorageScope,
  sanitizeReturnPath,
  verifyDemoCredentials,
  verifySimulationOtp,
} from '../../shared/accountSession';
import { buildFirstLoginNoticeQueue } from '../../shared/firstLoginNotices';
import { getSeedForScope } from '../../shared/scopedDomainSeeds';
import { isFieldLockedByPreviewPolicy, isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { LoginView } from '../account/LoginView';
import { FirstLoginNoticeDialog } from '../../components/account/FirstLoginNoticeDialog';
import { PROFILE_24_FIELD_MANIFEST } from '../profile/profileTypes';
import { SAMPLE_TAXPAYER_PROFILE_24 } from '../profile/profileData';
import { formatProfileValue, resolveTaxpayerProfile } from '../profile/profileUtils';
import { ProfileView } from '../profile/ProfileView';
import { MaskedProfileValue } from '../profile/components/MaskedProfileValue';

type AcceptanceType = 'SUCCESS' | 'NEGATIVE/PERMISSION' | 'RECOVERY' | 'RECOVERY/RETRY';

function renderUi(ui: React.ReactElement, lang: 'en' | 'bn' = 'en', mode: 'light' | 'dark' = 'light', initialEntry = '/'): string {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme(mode)}>
        <AppDateLocalizationProvider>
          <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
        </AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

function createMemoryWindow() {
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  const makeStorage = (map: Map<string, string>) => ({
    get length() { return map.size; },
    clear() { map.clear(); },
    getItem(k: string) { return map.get(k) ?? null; },
    setItem(k: string, v: string) { map.set(k, String(v)); },
    removeItem(k: string) { map.delete(k); },
    key(i: number) { return Array.from(map.keys())[i] ?? null; },
  });
  return { localStorage: makeStorage(localMap), sessionStorage: makeStorage(sessionMap) } as unknown as Window & typeof globalThis;
}

function withMockStorage(fn: () => void) {
  const prev = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = createMemoryWindow();
  try {
    fn();
  } finally {
    if (prev === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prev;
  }
}

test('ACC-AUTH-01: 30 demo accounts, OTP auth, preview blocks, and single-page 24-field masked Taxpayer Profile (15 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType; area: 'login' | 'profile' }[] = [
    { id: 'F-012-T01', type: 'SUCCESS', area: 'login' },
    { id: 'F-012-T02', type: 'NEGATIVE/PERMISSION', area: 'login' },
    { id: 'F-012-T03', type: 'RECOVERY', area: 'login' },
    { id: 'US-102-T01', type: 'SUCCESS', area: 'login' },
    { id: 'US-102-T02', type: 'NEGATIVE/PERMISSION', area: 'login' },
    { id: 'US-102-T03', type: 'RECOVERY/RETRY', area: 'login' },
    { id: 'F-015-T01', type: 'SUCCESS', area: 'profile' },
    { id: 'F-015-T02', type: 'NEGATIVE/PERMISSION', area: 'profile' },
    { id: 'F-015-T03', type: 'RECOVERY', area: 'profile' },
    { id: 'F-166-T01', type: 'SUCCESS', area: 'profile' },
    { id: 'F-166-T02', type: 'NEGATIVE/PERMISSION', area: 'profile' },
    { id: 'F-166-T03', type: 'RECOVERY', area: 'profile' },
    { id: 'US-167-T01', type: 'SUCCESS', area: 'profile' },
    { id: 'US-167-T02', type: 'NEGATIVE/PERMISSION', area: 'profile' },
    { id: 'US-167-T03', type: 'RECOVERY/RETRY', area: 'profile' },
  ];
  assert.equal(CASES.length, 15);

  const accounts = getAllApprovedAccounts();
  assert.equal(accounts.length, 30);

  for (const spec of CASES) {
    if (spec.area === 'login') {
      if (spec.type === 'SUCCESS') {
        const user1 = verifyDemoCredentials('882349102384', '882349102384');
        assert.ok(user1, spec.id);
        assert.equal(verifySimulationOtp('111111').valid, true, spec.id);
        assert.equal(verifySimulationOtp('123456').valid, true, spec.id);
        const loginHtml = renderUi(<AppProvider><LoginView /></AppProvider>);
        assert.match(loginHtml, /Login to your sohojkor account/, spec.id);
        const paymentLoginHtml = renderUi(<AppProvider><LoginView /></AppProvider>, 'en', 'light', '/login?returnTo=/all-taxes');
        assert.match(paymentLoginHtml, /Continue as Walk-In Taxpayer/, spec.id);
      } else if (spec.type === 'NEGATIVE/PERMISSION') {
        assert.equal(verifyDemoCredentials('882349102384', 'wrong-pass'), null, spec.id);
        assert.equal(verifySimulationOtp('999999').valid, false, spec.id);
        assert.equal(isRestrictedOperationAllowed('sign_in', true), false, `${spec.id}: PUBLIC_PREVIEW blocks real sign-in`);
        assert.equal(isFieldLockedByPreviewPolicy({ publicCapability: 'none' }, true), true, spec.id);
        assert.equal(sanitizeReturnPath('https://evil.example/steal'), '/dashboard', spec.id);
      } else {
        assert.equal(sanitizeReturnPath('/history?tab=received'), '/history?tab=received', spec.id);
        assert.equal(maskFirstThreeDigits('+8801712345678', 6), '+880**********', spec.id);
        assert.equal(maskHiddenEmailDomain('rafiqul@example.com'), 'ra*****@****.***', spec.id);
      }
    } else {
      assert.equal(PROFILE_24_FIELD_MANIFEST.length, 24, spec.id);
      if (spec.type === 'SUCCESS') {
        const user1 = lookupTinIdentity('user1')!.profile;
        const resolved = resolveTaxpayerProfile(user1, true, false);
        assert.ok(resolved, spec.id);
        assert.equal(resolved.isSampleIdentity, true, spec.id);
        assert.equal(resolved.profile.previousTin, SAMPLE_TAXPAYER_PROFILE_24.previousTin, spec.id);
        assert.equal(formatProfileValue('tin', user1.tin, false), '882*********', spec.id);
        assert.equal(formatProfileValue('tin', user1.tin, true), '882349102384', spec.id);
        const tinMeta = PROFILE_24_FIELD_MANIFEST.find((f) => f.key === 'tin')!;
        const fieldHtml = renderUi(
          <MaskedProfileValue meta={tinMeta} value={user1.tin} identityKey={user1.tin} canReveal profileContext />
        );
        assert.match(fieldHtml, /882\*{9}/, spec.id);
        assert.match(fieldHtml, /Copy TIN/, spec.id);
        assert.doesNotMatch(fieldHtml, /882349102384/, `${spec.id}: default state stays masked`);
      } else if (spec.type === 'NEGATIVE/PERMISSION') {
        assert.equal(resolveTaxpayerProfile(ISOLATED_SECONDARY_USER, false, false), null, spec.id);
        const isolated = resolveTaxpayerProfile(ISOLATED_SECONDARY_USER, true, false);
        assert.ok(isolated && isolated.registrationNotLinked === true && isolated.isSampleIdentity === false, `${spec.id}: unlinked account never borrows User1 certificate values`);
        const signedOutHtml = renderUi(<AppProvider><ProfileView /></AppProvider>);
        assert.doesNotMatch(signedOutHtml, /Overview|TIN &amp; Certificate/i, `${spec.id}: no duplicate Overview or TIN tabs`);
      } else {
        const secondarySeed = resolveTaxpayerProfile(ISOLATED_SECONDARY_USER, true, false);
        assert.equal(secondarySeed?.profile.tin, ISOLATED_SECONDARY_USER.tin, spec.id);
        assert.equal(formatProfileValue('mobileNumber', ISOLATED_SECONDARY_USER.phone, false), '+880**********', spec.id);
      }
    }
  }
});

test('ACC-AUTH-02: First-login demo OTP sequential welcome + unread notice queue with interrupt resume (6 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-013-T01', type: 'SUCCESS' }, { id: 'F-013-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-013-T03', type: 'RECOVERY' },
    { id: 'US-004-T01', type: 'SUCCESS' }, { id: 'US-004-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-004-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 6);

  const user1 = lookupTinIdentity('user1')!.profile;
  const staticNotices = getNoticesForTin(user1.tin);
  const seed = getSeedForScope('acct_882349102384');

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      assert.equal(VALID_DEMO_OTPS.has('111111'), true, spec.id);
      const queue = buildFirstLoginNoticeQueue({
        isAuthenticated: true,
        userTin: user1.tin,
        staticNotices,
        acknowledgedIds: [],
        notifications: seed.notifications,
        isPreview: false,
      });
      assert.ok(queue.length >= 1, `${spec.id}: first login builds unseen notice queue`);
      assert.equal(queue[0]?.kind, 'welcome', `${spec.id}: welcome notice shown first`);
      const dialogHtml = renderUi(
        <FirstLoginNoticeDialog disablePortal notices={queue} onAcknowledge={() => {}} />
      );
      assert.match(dialogHtml, /data-testid="first-login-notice-body"|data-testid="received-notice-close"/, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.deepEqual(verifySimulationOtp('000000'), { valid: false, reason: 'mismatch' }, spec.id);
      const blockedPreview = buildFirstLoginNoticeQueue({
        isAuthenticated: true,
        userTin: user1.tin,
        staticNotices,
        acknowledgedIds: [],
        notifications: seed.notifications,
        isPreview: true,
      });
      assert.deepEqual(blockedPreview, [], `${spec.id}: preview mode never authenticates or surfaces account notices`);
    } else {
      const fullQueue = buildFirstLoginNoticeQueue({
        isAuthenticated: true,
        userTin: user1.tin,
        staticNotices,
        acknowledgedIds: [],
        notifications: seed.notifications,
        isPreview: false,
      });
      const firstId = fullQueue[0]?.id;
      assert.ok(firstId, spec.id);
      const resumed = buildFirstLoginNoticeQueue({
        isAuthenticated: true,
        userTin: user1.tin,
        staticNotices,
        acknowledgedIds: [firstId!],
        notifications: seed.notifications,
        isPreview: false,
      });
      assert.equal(resumed.some((n) => n.id === firstId), false, `${spec.id}: acknowledged notice stays dismissed on resume`);
      assert.equal(resumed.length, fullQueue.length - 1, spec.id);
    }
  }
});

test('ACC-AUTH-03: Strict cross-account storage isolation across sign-out and sign-in recovery (12 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-017-T01', type: 'SUCCESS' }, { id: 'F-017-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-017-T03', type: 'RECOVERY' },
    { id: 'F-025-T01', type: 'SUCCESS' }, { id: 'F-025-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-025-T03', type: 'RECOVERY' },
    { id: 'US-076-T01', type: 'SUCCESS' }, { id: 'US-076-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-076-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-124-T01', type: 'SUCCESS' }, { id: 'F-124-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-124-T03', type: 'RECOVERY' },
  ];
  assert.equal(CASES.length, 12);

  const accounts = getAllApprovedAccounts();
  const user1Tin = accounts[0].code;
  const user2Tin = accounts[1].code;
  const user1Seed = getSeedForScope(`acct_${user1Tin}`);
  const user2Seed = getSeedForScope(`acct_${user2Tin}`);

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const s1 = resolveAccountStorageScope(true, user1Tin);
      const s2 = resolveAccountStorageScope(true, user2Tin);
      assert.notEqual(s1, s2, spec.id);
      assert.equal(user1Seed.transactions.every((tx) => tx.ownerScope === s1), true, spec.id);
      assert.equal(user2Seed.transactions.every((tx) => tx.ownerScope === s2), true, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.equal(resolveAccountStorageScope(false, user1Tin), 'walkin', `${spec.id}: signed-out user cannot claim acct scope by TIN`);
      assert.equal(user2Seed.transactions.some((tx) => user1Seed.transactions.some((u1) => u1.transactionRef === tx.transactionRef)), false, `${spec.id}: User2 never sees User1 transactions`);
      assert.equal(user2Seed.beneficiaries.some((b) => user1Seed.beneficiaries.some((u1b) => u1b.tin === b.tin)), false, `${spec.id}: User2 never inherits User1 beneficiary list`);
    } else {
      assert.equal(resolveAccountStorageScope(false, ''), 'walkin', spec.id);
      assert.equal(resolveAccountStorageScope(true, user2Tin), `acct_${user2Tin}`, spec.id);
    }
  }
});

test('ACC-AUTH-04: Bilingual EN/BN runtime parity and per-account language storage isolation (9 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-018-T01', type: 'SUCCESS' }, { id: 'F-018-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-018-T03', type: 'RECOVERY' },
    { id: 'US-042-T01', type: 'SUCCESS' }, { id: 'US-042-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-042-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-043-T01', type: 'SUCCESS' }, { id: 'US-043-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-043-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 9);

  for (const spec of CASES) {
    withMockStorage(() => {
      const kUser1 = resolveLanguageStorageKey(true, '882349102384');
      const kUser2 = resolveLanguageStorageKey(true, '112233445566');
      const kGuest = resolveLanguageStorageKey(false, '');

      if (spec.type === 'SUCCESS') {
        assert.notEqual(kUser1, kUser2, spec.id);
        window.localStorage.setItem(kUser1, 'bn');
        assert.equal(readStoredLanguageForKey(kUser1), 'bn', spec.id);
        const bnHtml = renderUi(<AppProvider><LoginView /></AppProvider>, 'bn');
        assert.match(bnHtml, /আপনার সহজকর অ্যাকাউন্টে লগইন করুন/, spec.id);
      } else if (spec.type === 'NEGATIVE/PERMISSION') {
        window.localStorage.setItem(kUser1, 'bn');
        assert.equal(readStoredLanguageForKey(kUser2), 'en', `${spec.id}: Account B must not inherit Account A language selection`);
        assert.equal(readStoredLanguageForKey(kGuest), 'en', spec.id);
      } else {
        window.localStorage.setItem(kUser1, 'bn');
        assert.equal(readStoredLanguageForKey(kUser1), 'bn', `${spec.id}: reload restores Account A language without cross-user leakage`);
        assert.equal(readStoredLanguageForKey(resolveLanguageStorageKey(true, '882349102384')), 'bn', spec.id);
      }
    });
  }
});
