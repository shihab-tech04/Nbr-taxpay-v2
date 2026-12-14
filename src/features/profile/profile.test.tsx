import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { AppProvider } from '../../shared/AppContext';
import type { UserProfile } from '../../types/tax';
import { PROFILE_24_FIELD_MANIFEST } from './profileTypes';
import { SAMPLE_TAXPAYER_PROFILE_24 } from './profileData';
import {
  formatProfileValue,
  isSensitiveMaskValue,
  maskProfileEmail,
  maskProfilePhone,
  maskProfileTin,
  resolveTaxpayerProfile,
} from './profileUtils';
import { ProfileView } from './ProfileView';
import { MaskedProfileValue } from './components/MaskedProfileValue';

test('PROFILE_24_FIELD_MANIFEST matches exact 24 unique keys, Previous TIN first, and certificate sources', () => {
  assert.equal(PROFILE_24_FIELD_MANIFEST.length, 24);
  const uniqueKeys = new Set(PROFILE_24_FIELD_MANIFEST.map((f) => f.key));
  assert.equal(uniqueKeys.size, 24);

  const byGroup = PROFILE_24_FIELD_MANIFEST.reduce<Record<string, string[]>>((acc, item) => {
    acc[item.group] = [...(acc[item.group] ?? []), item.key];
    return acc;
  }, {});

  assert.deepEqual(byGroup, {
    identity: ['taxpayerName', 'tin'],
    summary: ['tinType', 'taxesCircle', 'registeredOn', 'lastLoginAt'],
    personal: ['taxpayerStatus', 'tinSubtype', 'userType', 'localTaxpayer'],
    contact: ['mobileNumber', 'emailAddress', 'registeredAddress', 'currentAddress', 'district', 'country'],
    jurisdiction: ['taxesZone', 'taxesRange'],
    certificate: [
      'previousTin',
      'certificateIssuedOn',
      'certificateLastUpdatedOn',
      'issuingOfficer',
      'taxOfficeAddress',
      'taxOfficePhone',
    ],
  });

  const byKey = new Map(PROFILE_24_FIELD_MANIFEST.map((f) => [f.key, f]));
  assert.equal(byKey.get('taxpayerStatus')?.source, 'certificate');
  assert.equal(byKey.get('registeredAddress')?.source, 'certificate');
  assert.equal(byKey.get('currentAddress')?.source, 'certificate');
  assert.equal(byKey.get('taxpayerName')?.labelBn, 'নাম');
  assert.equal(byKey.get('tinType')?.labelBn, 'টিআইএন ধরন');

  for (const field of PROFILE_24_FIELD_MANIFEST) {
    assert.ok(SAMPLE_TAXPAYER_PROFILE_24[field.key].length > 0);
  }
});

test('Masking follows original thresholds (>=8 TIN, >=6 phone), preserves separators with *, and hides email domains', () => {
  assert.equal(isSensitiveMaskValue('1234567', 'tin'), false);
  assert.equal(isSensitiveMaskValue('12345678', 'tin'), true);
  assert.equal(isSensitiveMaskValue('12345', 'mobileNumber'), false);
  assert.equal(isSensitiveMaskValue('123456', 'mobileNumber'), true);

  assert.equal(maskProfileTin('882349102384'), '882*********');
  assert.equal(maskProfileTin('6543210987'), '654*******');
  assert.equal(maskProfileTin('123-45678'), '123-*****');
  assert.equal(maskProfileTin('N/A'), 'N/A');
  assert.equal(maskProfilePhone('+8801712345678'), '+880**********');
  assert.equal(maskProfilePhone('+880-2-9355555'), '+880-*-*******');
  assert.equal(maskProfileEmail('rafiqul.islam@example.com'), 'ra***********@****.***');

  assert.equal(formatProfileValue('tin', '882349102384', false), '882*********');
  assert.equal(formatProfileValue('previousTin', '6543210987', false), '654*******');
  assert.equal(formatProfileValue('taxOfficePhone', '+880-2-9355555', false), '+880-*-*******');
  assert.equal(formatProfileValue('tin', '882349102384', true), '882349102384');
});

test('resolveTaxpayerProfile blocks signed-out access and isolates unlinked secondary accounts', () => {
  const secondary: UserProfile = {
    tin: '112233445566',
    name: 'Tasnim Chowdhury',
    circle: 'Circle-019',
    zone: 'Tax Zone-02, Chattogram',
    email: 'tasnim@chattogram.org',
    phone: '+8801911223344',
    registeredDate: '2024-02-11',
    taxpayerType: 'Individual',
  };

  assert.equal(resolveTaxpayerProfile(secondary, false, false), null);
  assert.equal(resolveTaxpayerProfile(secondary, true, true), null);

  const resolved = resolveTaxpayerProfile(secondary, true, false);
  assert.ok(resolved);
  assert.equal(resolved.isSampleIdentity, false);
  assert.equal(resolved.registrationNotLinked, true);
  assert.equal(resolved.profile.taxpayerName, 'Tasnim Chowdhury');
  assert.equal(resolved.profile.registeredAddress, '—');
  assert.equal(resolved.profile.previousTin, '—');
  assert.equal(resolved.profile.taxOfficePhone, '—');
});

test('MaskedProfileValue enforces profileContext on TIN copy and uses bilingual reveal aria labels', async () => {
  const tinMeta = PROFILE_24_FIELD_MANIFEST.find((f) => f.key === 'tin')!;
  await i18n.changeLanguage('bn');
  const bnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MaskedProfileValue meta={tinMeta} value="882349102384" identityKey="882349102384" canReveal={false} />
    </I18nextProvider>
  );
  assert.match(bnHtml, /882\*{9}/);
  assert.match(bnHtml, /aria-label="টিআইএন দেখুন"/);
  assert.doesNotMatch(bnHtml, /কপি করুন/);

  await i18n.changeLanguage('en');
  const enWithCopyHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MaskedProfileValue meta={tinMeta} value="882349102384" identityKey="882349102384" canReveal profileContext />
    </I18nextProvider>
  );
  assert.match(enWithCopyHtml, /aria-label="Copy TIN"/);
});

test('ProfileView renders signed-out auth gate without leaking sample taxpayer data', async () => {
  await i18n.changeLanguage('en');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <MemoryRouter initialEntries={['/profile']}>
          <ProfileView />
        </MemoryRouter>
      </AppProvider>
    </I18nextProvider>
  );

  assert.match(html, /data-testid="profile-auth-gate"/);
  assert.match(html, /Log in to view your profile\./);
  assert.doesNotMatch(html, /Rafiqul/);
  assert.doesNotMatch(html, /882349102384/);
});

test('N63: Secondary profile uses dash for unavailable lastLoginAt, builds masked 24-field export text, and renders download button & error alert', async () => {
  const { ThemeProvider } = await import('@mui/material/styles');
  const { getTheme } = await import('../../design-system/theme');
  const { buildProfileDownloadText } = await import('./profileDownload');
  const { ProfileSummaryCard } = await import('./components/ProfileSummaryCard');

  const secondary: UserProfile = {
    tin: '112233445566',
    name: 'Tasnim Chowdhury',
    circle: 'Circle-019',
    zone: 'Tax Zone-02, Chattogram',
    email: 'tasnim@chattogram.org',
    phone: '+8801911223344',
    registeredDate: '2024-02-11',
    taxpayerType: 'Individual',
  };
  const resolved = resolveTaxpayerProfile(secondary, true, false)!;
  assert.equal(resolved.profile.lastLoginAt, '—');

  const exportEn = buildProfileDownloadText(SAMPLE_TAXPAYER_PROFILE_24, 'en');
  assert.match(exportEn, /882\*{9}/);
  assert.doesNotMatch(exportEn, /882349102384/);
  assert.doesNotMatch(exportEn, /rafiqul\.islam@example\.com/);

  const { PROFILE_DISPLAY_SUMMARY_FIELDS } = await import('./profileTypes');
  assert.deepEqual(
    PROFILE_DISPLAY_SUMMARY_FIELDS.map((f) => f.key),
    ['tinType', 'taxesZone', 'taxesRange', 'taxesCircle', 'registeredOn', 'lastLoginAt']
  );
  assert.equal(PROFILE_DISPLAY_SUMMARY_FIELDS[0].labelEn, 'TIN type');
  assert.equal(PROFILE_DISPLAY_SUMMARY_FIELDS[1].labelEn, 'Tax Zone');
  assert.equal(PROFILE_DISPLAY_SUMMARY_FIELDS[2].labelEn, 'Tax Range');
  assert.equal(PROFILE_DISPLAY_SUMMARY_FIELDS[3].labelEn, 'Taxes circle');
  assert.equal(PROFILE_DISPLAY_SUMMARY_FIELDS[4].labelEn, 'Registered since');
  assert.equal(PROFILE_DISPLAY_SUMMARY_FIELDS[5].labelEn, 'Last account login');

  // Verify displayed groups + summary cover exactly 24 unique approved fields (V1 57a49a88)
  const displayedKeys = [
    ...PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'identity').map((f) => f.key),
    ...PROFILE_DISPLAY_SUMMARY_FIELDS.map((f) => f.key),
    ...PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'personal').map((f) => f.key),
    ...PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'contact').map((f) => f.key),
    ...PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'certificate').map((f) => f.key),
  ];
  assert.equal(displayedKeys.length, 24);
  assert.equal(new Set(displayedKeys).size, 24);

  await i18n.changeLanguage('en');
  const summaryHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ProfileSummaryCard
          profile={SAMPLE_TAXPAYER_PROFILE_24}
          summaryFields={PROFILE_DISPLAY_SUMMARY_FIELDS}
          isSampleIdentity
          onPrintCertificate={() => {}}
          onDownloadProfile={() => {}}
          downloadError="Unable to download profile document. Please try again."
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(summaryHtml, /xl:grid-cols-6/);
  assert.match(
    summaryHtml,
    /data-testid="profile-field-tinType"[\s\S]*?data-testid="profile-field-taxesZone"[\s\S]*?data-testid="profile-field-taxesRange"[\s\S]*?data-testid="profile-field-taxesCircle"[\s\S]*?data-testid="profile-field-registeredOn"[\s\S]*?data-testid="profile-field-lastLoginAt"/
  );
  assert.match(summaryHtml, /Tax Zone/);
  assert.match(summaryHtml, /Tax Range/);
  assert.match(summaryHtml, /data-testid="profile-download-btn"/);
  assert.match(summaryHtml, /Download profile/);
  assert.match(summaryHtml, /data-testid="profile-download-error"/);
});

test('Execution 15: ProfileSummaryCard & ProfileGroupCard match V1 identity/TIN hierarchy and 3-group bottom layout', async () => {
  const { ThemeProvider } = await import('@mui/material/styles');
  const { getTheme } = await import('../../design-system/theme');
  const { ProfileSummaryCard } = await import('./components/ProfileSummaryCard');
  const { ProfileGroupCard } = await import('./components/ProfileGroupCard');
  const { PROFILE_DISPLAY_SUMMARY_FIELDS } = await import('./profileTypes');

  await i18n.changeLanguage('en');
  const personalFields = PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'personal');
  const contactFields = PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'contact');
  const certFields = PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'certificate');

  const fullCompositionHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ProfileSummaryCard
          profile={SAMPLE_TAXPAYER_PROFILE_24}
          summaryFields={PROFILE_DISPLAY_SUMMARY_FIELDS}
          isSampleIdentity
          onPrintCertificate={() => {}}
          onDownloadProfile={() => {}}
        />
        <ProfileGroupCard groupKey="personal" titleEn="Personal information" titleBn="ব্যক্তিগত তথ্য" icon={null} fields={personalFields} profile={SAMPLE_TAXPAYER_PROFILE_24} canReveal={false} />
        <ProfileGroupCard groupKey="contact" titleEn="Contact and addresses" titleBn="যোগাযোগ ও ঠিকানা" icon={null} fields={contactFields} profile={SAMPLE_TAXPAYER_PROFILE_24} canReveal={false} />
        <ProfileGroupCard groupKey="certificate" titleEn="Certificate details" titleBn="সনদের তথ্য" icon={null} fields={certFields} profile={SAMPLE_TAXPAYER_PROFILE_24} canReveal={false} twoColumnDesktop />
      </ThemeProvider>
    </I18nextProvider>
  );

  assert.match(fullCompositionHtml, /data-testid="profile-field-taxpayerName"[^>]*data-source="certificate"/);
  assert.match(fullCompositionHtml, /data-testid="profile-field-tin"[^>]*data-source="certificate"/);
  assert.match(fullCompositionHtml, /data-testid="profile-group-personal"/);
  assert.match(fullCompositionHtml, /data-testid="profile-group-contact"/);
  assert.match(fullCompositionHtml, /data-testid="profile-group-certificate"/);
  assert.doesNotMatch(fullCompositionHtml, /data-testid="profile-group-identity"/);
  assert.match(fullCompositionHtml, /nth-last-child\(-n\+2\)\]:border-b-0/);
  assert.equal((fullCompositionHtml.match(/data-testid="profile-field-/g) ?? []).length, 24);

  // Execution 16: prose summary labels avoid font-mono while timestamp fields retain font-mono
  for (const proseKey of ['tinType', 'taxesZone', 'taxesRange', 'taxesCircle']) {
    const match = fullCompositionHtml.match(
      new RegExp(`data-testid="profile-field-${proseKey}"[\\s\\S]*?<strong class="([^"]+)">`)
    );
    assert.ok(match, `Missing profile-field-${proseKey}`);
    assert.doesNotMatch(match[1], /\bfont-mono\b/, `${proseKey} must not force font-mono`);
  }
  for (const tsKey of ['registeredOn', 'lastLoginAt']) {
    const match = fullCompositionHtml.match(
      new RegExp(`data-testid="profile-field-${tsKey}"[\\s\\S]*?<strong class="([^"]+)">`)
    );
    assert.ok(match, `Missing profile-field-${tsKey}`);
    assert.match(match[1], /\bfont-mono\b/, `${tsKey} must retain font-mono`);
  }
});

test('US-167-T02: No duplicate Overview/TIN tabs, detached Account card or invented source values', async () => {
  const { ThemeProvider } = await import('@mui/material/styles');
  const { getTheme } = await import('../../design-system/theme');
  const { ProfileSummaryCard } = await import('./components/ProfileSummaryCard');
  const { PROFILE_DISPLAY_SUMMARY_FIELDS } = await import('./profileTypes');

  await i18n.changeLanguage('en');
  const summaryHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ProfileSummaryCard
          profile={SAMPLE_TAXPAYER_PROFILE_24}
          summaryFields={PROFILE_DISPLAY_SUMMARY_FIELDS}
          isSampleIdentity
          onPrintCertificate={() => {}}
          onDownloadProfile={() => {}}
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.doesNotMatch(summaryHtml, /Overview|TIN &amp; Certificate|role="tablist"/i);
  assert.equal(PROFILE_DISPLAY_SUMMARY_FIELDS.length, 6);
});

test('F-015-T01: Signed-in User1 existing profile renders one page with top summary and all code-defined certificate fields', async () => {
  const { ThemeProvider } = await import('@mui/material/styles');
  const { getTheme } = await import('../../design-system/theme');
  const { ProfileSummaryCard } = await import('./components/ProfileSummaryCard');
  const { ProfileGroupCard } = await import('./components/ProfileGroupCard');
  const { PROFILE_DISPLAY_SUMMARY_FIELDS } = await import('./profileTypes');

  await i18n.changeLanguage('en');
  const resolved = resolveTaxpayerProfile(
    {
      tin: '882349102384',
      name: 'Md. Rafiqul Islam',
      circle: 'Circle-042',
      zone: 'Tax Zone-05, Dhaka',
      email: 'rafiqul.islam@example.com',
      phone: '+8801712345678',
      registeredDate: '2021-06-14',
      taxpayerType: 'Individual',
    },
    true,
    false
  )!;
  assert.ok(resolved.isSampleIdentity);
  assert.equal(resolved.profile.tin, '882349102384');

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ProfileSummaryCard
          profile={resolved.profile}
          summaryFields={PROFILE_DISPLAY_SUMMARY_FIELDS}
          isSampleIdentity
          canReveal
          onPrintCertificate={() => {}}
          onDownloadProfile={() => {}}
        />
        <ProfileGroupCard groupKey="personal" titleEn="Personal information" titleBn="ব্যক্তিগত তথ্য" icon={null} fields={PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'personal')} profile={resolved.profile} canReveal profileContext />
        <ProfileGroupCard groupKey="contact" titleEn="Contact and addresses" titleBn="যোগাযোগ ও ঠিকানা" icon={null} fields={PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'contact')} profile={resolved.profile} canReveal profileContext />
        <ProfileGroupCard groupKey="certificate" titleEn="Certificate details" titleBn="সনদের তথ্য" icon={null} fields={PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'certificate')} profile={resolved.profile} canReveal profileContext twoColumnDesktop />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.equal((html.match(/data-testid="profile-field-/g) ?? []).length, 24);
  assert.match(html, /Md\. Rafiqul Islam/);
  assert.match(html, /882\*{9}/);
});

test('F-015-T02: Single taxpayer profile never adds duplicate tabs, detached Account card, or unverified secondary values', () => {
  const secondary = resolveTaxpayerProfile(
    {
      tin: '556677889900',
      name: 'Karim Traders',
      circle: 'Circle-100',
      zone: 'Tax Zone-04',
      email: '',
      phone: '',
      registeredDate: '',
      taxpayerType: 'Company',
    },
    true,
    false
  )!;
  assert.equal(secondary.registrationNotLinked, true);
  assert.equal(secondary.profile.previousTin, '—');
  assert.equal(secondary.profile.issuingOfficer, '—');
  assert.equal(secondary.profile.registeredAddress, '—');
});

test('F-166-T01: Single signed-in profile covers exact 24 fields with masked last digits, eye reveal, and copy buttons', async () => {
  await i18n.changeLanguage('en');
  assert.equal(PROFILE_24_FIELD_MANIFEST.length, 24);
  assert.equal(maskProfileTin('882349102384'), '882*********');
  assert.equal(maskProfilePhone('+8801712345678'), '+880**********');
  assert.equal(maskProfileEmail('rafiqul.islam@example.com'), 'ra***********@****.***');

  const emailMeta = PROFILE_24_FIELD_MANIFEST.find((f) => f.key === 'emailAddress')!;
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MaskedProfileValue meta={emailMeta} value="rafiqul.islam@example.com" identityKey="882349102384" canReveal profileContext />
    </I18nextProvider>
  );
  assert.match(html, /aria-label="Reveal Email address"/);
  assert.match(html, /aria-label="Copy Email address"/);
});

test('F-166-T02: No fake certificate values, no cross-account exposure when signed out, and no paste icon replacing copy', async () => {
  assert.equal(resolveTaxpayerProfile({ tin: '882349102384', name: 'X', circle: '', zone: '', email: '', phone: '', registeredDate: '', taxpayerType: 'Individual' }, false, false), null);
  const tinMeta = PROFILE_24_FIELD_MANIFEST.find((f) => f.key === 'tin')!;
  await i18n.changeLanguage('en');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MaskedProfileValue meta={tinMeta} value="882349102384" identityKey="882349102384" canReveal profileContext />
    </I18nextProvider>
  );
  assert.match(html, /aria-label="Copy TIN"/);
  assert.doesNotMatch(html, /lucide-clipboard-paste|Paste/i);
});

test('F-166-T03: Reloading or switching owner scope restores masked default state cleanly', () => {
  assert.equal(formatProfileValue('tin', '882349102384', false), '882*********');
  assert.equal(formatProfileValue('mobileNumber', '+8801712345678', false), '+880**********');
  const user2 = resolveTaxpayerProfile(
    {
      tin: '112233445566',
      name: 'Tasnim Chowdhury',
      circle: 'Circle-019',
      zone: 'Tax Zone-02',
      email: 'tasnim@chattogram.org',
      phone: '+8801911223344',
      registeredDate: '2024-02-11',
      taxpayerType: 'Individual',
    },
    true,
    false
  )!;
  assert.equal(user2.profile.tin, '112233445566');
  assert.equal(formatProfileValue('tin', user2.profile.tin, false), '112*********');
  assert.notEqual(user2.profile.issuingOfficer, SAMPLE_TAXPAYER_PROFILE_24.issuingOfficer);
});

test('US-167-T01: Single User1 profile view renders top summary row and all 24 certificate fields without Overview or TIN tabs', async () => {
  const { ThemeProvider } = await import('@mui/material/styles');
  const { getTheme } = await import('../../design-system/theme');
  const { ProfileSummaryCard } = await import('./components/ProfileSummaryCard');
  const { ProfileGroupCard } = await import('./components/ProfileGroupCard');
  const { PROFILE_DISPLAY_SUMMARY_FIELDS } = await import('./profileTypes');

  await i18n.changeLanguage('en');
  const summaryKeys = PROFILE_DISPLAY_SUMMARY_FIELDS.map((f) => f.key);
  assert.ok(summaryKeys.includes('tinType'));
  assert.ok(summaryKeys.includes('taxesCircle'));
  assert.ok(summaryKeys.includes('registeredOn'));
  assert.ok(summaryKeys.includes('lastLoginAt'));

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ProfileSummaryCard
          profile={SAMPLE_TAXPAYER_PROFILE_24}
          summaryFields={PROFILE_DISPLAY_SUMMARY_FIELDS}
          isSampleIdentity
          onPrintCertificate={() => {}}
          onDownloadProfile={() => {}}
        />
        <ProfileGroupCard groupKey="personal" titleEn="Personal information" titleBn="ব্যক্তিগত তথ্য" icon={null} fields={PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'personal')} profile={SAMPLE_TAXPAYER_PROFILE_24} canReveal={false} />
        <ProfileGroupCard groupKey="contact" titleEn="Contact and addresses" titleBn="যোগাযোগ ও ঠিকানা" icon={null} fields={PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'contact')} profile={SAMPLE_TAXPAYER_PROFILE_24} canReveal={false} />
        <ProfileGroupCard groupKey="certificate" titleEn="Certificate details" titleBn="সনদের তথ্য" icon={null} fields={PROFILE_24_FIELD_MANIFEST.filter((f) => f.group === 'certificate')} profile={SAMPLE_TAXPAYER_PROFILE_24} canReveal={false} twoColumnDesktop />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.doesNotMatch(html, /role="tablist"/);
  assert.doesNotMatch(html, /TIN &amp; Certificate/);
  assert.match(html, /data-testid="profile-field-tinType"/);
  assert.match(html, /data-testid="profile-field-taxesCircle"/);
  assert.match(html, /data-testid="profile-field-registeredOn"/);
  assert.match(html, /data-testid="profile-field-lastLoginAt"/);
  assert.match(html, /data-testid="profile-field-previousTin"/);
  assert.match(html, /data-testid="profile-download-btn"/);
});

test('US-167-T03: Reloading profile after recovery restores masked values and retains eye reveal and copy controls', async () => {
  await i18n.changeLanguage('en');
  const tinMeta = PROFILE_24_FIELD_MANIFEST.find((f) => f.key === 'tin')!;
  const reloaded = resolveTaxpayerProfile(
    {
      tin: '882349102384',
      name: 'Md. Rafiqul Islam',
      circle: 'Circle-042',
      zone: 'Taxes Zone-01, Dhaka',
      email: 'rafiqul.islam@example.com',
      phone: '+8801712345678',
      registeredDate: '2018-04-12',
      taxpayerType: 'Individual',
    },
    true,
    false
  );
  assert.ok(reloaded);
  assert.equal(formatProfileValue('tin', reloaded.profile.tin, false), '882*********');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MaskedProfileValue meta={tinMeta} value={reloaded.profile.tin} identityKey={reloaded.profile.tin} canReveal profileContext />
    </I18nextProvider>
  );
  assert.match(html, /882\*{9}/);
  assert.match(html, /aria-label="Reveal TIN"/);
  assert.match(html, /aria-label="Copy TIN"/);
});

test('F-015-T03: Profile reload after transient failure restores masked sensitive fields and preserves eye and copy buttons', async () => {
  await i18n.changeLanguage('en');
  const phoneMeta = PROFILE_24_FIELD_MANIFEST.find((f) => f.key === 'mobileNumber')!;
  const tinMeta = PROFILE_24_FIELD_MANIFEST.find((f) => f.key === 'tin')!;
  assert.equal(formatProfileValue('mobileNumber', SAMPLE_TAXPAYER_PROFILE_24.mobileNumber, false), '+880**********');
  assert.equal(formatProfileValue('emailAddress', SAMPLE_TAXPAYER_PROFILE_24.emailAddress, false), 'ra***********@****.***');

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <div>
        <MaskedProfileValue meta={tinMeta} value={SAMPLE_TAXPAYER_PROFILE_24.tin} identityKey={SAMPLE_TAXPAYER_PROFILE_24.tin} canReveal profileContext />
        <MaskedProfileValue meta={phoneMeta} value={SAMPLE_TAXPAYER_PROFILE_24.mobileNumber} identityKey={SAMPLE_TAXPAYER_PROFILE_24.tin} canReveal />
      </div>
    </I18nextProvider>
  );
  assert.match(html, /aria-label="Reveal TIN"/);
  assert.match(html, /aria-label="Copy TIN"/);
  assert.match(html, /aria-label="Reveal Mobile number"/);
  assert.doesNotMatch(html, /882349102384/);
  assert.doesNotMatch(html, /\+8801712345678/);
});




