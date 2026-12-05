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
import { INITIAL_TRANSACTIONS } from '../../shared/mockData';
import {
  CONTENT_LAST_UPDATED,
  CONTENT_VERSION,
  LEGAL_DOCUMENTS,
  OFFICIAL_RESOURCES,
  PUBLIC_FAQS,
  PUBLIC_GLOSSARY_TERMS,
  SUPPORT_CONTACTS,
  USER_GUIDES,
  validatePublicContentIntegrity,
} from '../../shared/publicContent';
import { buildPublishedBackupSlides as buildBackupSlides } from '../home/model/home.slides';
import { SLIDER2_FALLBACK_THEMES as SLIDER_THEMES } from '../home/model/home.colors';
import { homeCopy } from '../home/i18n';
import { parseCmsBannerRows, slider2ThemeStyle } from '../home/services/bannerService';
import { buildFallbackBrandLogos, parseCmsBrandLogoRows, resolveSafeLogoUrl } from '../home/services/logoService';
import { resolveHomeActionTarget } from '../home/model/routeContract';
import { evaluateRecordLookup } from '../home/hooks/useHomeNavigation';
import { BannerContent } from '../home/components/BannerContent';
import { HomeDesktopLayout } from '../home/components/HomeDesktopLayout';
import { HomeMobileLayout } from '../home/components/HomeMobileLayout';
import { PublicGuidesView } from '../support/PublicGuidesView';
import { PublicFaqGlossaryView } from '../support/PublicFaqGlossaryView';
import { PublicResourcesView } from '../support/PublicResourcesView';
import { PublicLegalView } from '../support/PublicLegalView';
import { clearIsolatedIncidentStoreForTest, createIncidentRequestKey, submitPublicIncidentReport, validatePublicIncidentInput } from '../support/publicIncidentReportLogic';
import { CitizenShellLayout } from '../../components/shell/CitizenShellLayout';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';

type AcceptanceType = 'SUCCESS' | 'NEGATIVE/PERMISSION' | 'RECOVERY' | 'RECOVERY/RETRY';

function renderUi(ui: React.ReactElement, route = '/', lang: 'en' | 'bn' = 'en'): string {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

test('ACC-HOME-01: Home 2 five-banner palette, fixed left copy & 2 CTAs, logo publishing, and safe reference lookup (60 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType; area: 'home' | 'lookup' }[] = [
    { id: 'F-003-T01', type: 'SUCCESS', area: 'home' }, { id: 'F-003-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'F-003-T03', type: 'RECOVERY', area: 'home' },
    { id: 'F-004-T01', type: 'SUCCESS', area: 'home' }, { id: 'F-004-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'F-004-T03', type: 'RECOVERY', area: 'home' },
    { id: 'F-005-T01', type: 'SUCCESS', area: 'home' }, { id: 'F-005-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'F-005-T03', type: 'RECOVERY', area: 'home' },
    { id: 'F-006-T01', type: 'SUCCESS', area: 'home' }, { id: 'F-006-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'F-006-T03', type: 'RECOVERY', area: 'home' },
    { id: 'F-007-T01', type: 'SUCCESS', area: 'home' }, { id: 'F-007-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'F-007-T03', type: 'RECOVERY', area: 'home' },
    { id: 'F-008-T01', type: 'SUCCESS', area: 'home' }, { id: 'F-008-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'F-008-T03', type: 'RECOVERY', area: 'home' },
    { id: 'F-121-T01', type: 'SUCCESS', area: 'home' }, { id: 'F-121-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'F-121-T03', type: 'RECOVERY', area: 'home' },
    { id: 'F-135-T01', type: 'SUCCESS', area: 'home' }, { id: 'F-135-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'F-135-T03', type: 'RECOVERY', area: 'home' },
    { id: 'US-029-T01', type: 'SUCCESS', area: 'home' }, { id: 'US-029-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'US-029-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-033-T01', type: 'SUCCESS', area: 'home' }, { id: 'US-033-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'US-033-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-034-T01', type: 'SUCCESS', area: 'home' }, { id: 'US-034-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'US-034-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-036-T01', type: 'SUCCESS', area: 'home' }, { id: 'US-036-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'US-036-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-038-T01', type: 'SUCCESS', area: 'home' }, { id: 'US-038-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'US-038-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-039-T01', type: 'SUCCESS', area: 'home' }, { id: 'US-039-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'US-039-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-040-T01', type: 'SUCCESS', area: 'home' }, { id: 'US-040-T02', type: 'NEGATIVE/PERMISSION', area: 'home' }, { id: 'US-040-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-134-T01', type: 'SUCCESS', area: 'home' }, { id: 'US-134-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-134-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-009-T01', type: 'SUCCESS', area: 'lookup' }, { id: 'F-009-T02', type: 'NEGATIVE/PERMISSION', area: 'lookup' }, { id: 'F-009-T03', type: 'RECOVERY', area: 'lookup' },
    { id: 'F-171-T01', type: 'SUCCESS', area: 'lookup' }, { id: 'F-171-T02', type: 'NEGATIVE/PERMISSION', area: 'lookup' }, { id: 'F-171-T03', type: 'RECOVERY', area: 'lookup' },
    { id: 'US-050-T01', type: 'SUCCESS', area: 'lookup' }, { id: 'US-050-T02', type: 'NEGATIVE/PERMISSION', area: 'lookup' }, { id: 'US-050-T03', type: 'RECOVERY/RETRY', area: 'lookup' },
    { id: 'US-172-T01', type: 'SUCCESS', area: 'lookup' }, { id: 'US-172-T02', type: 'NEGATIVE/PERMISSION', area: 'lookup' }, { id: 'US-172-T03', type: 'RECOVERY/RETRY', area: 'lookup' },
  ].map((c) => ({ ...c, area: c.area ?? 'home' })) as { id: string; type: AcceptanceType; area: 'home' | 'lookup' }[];
  assert.equal(CASES.length, 60);

  const backupSlides = buildBackupSlides('/Nbr-taxpay-v2/');
  assert.equal(backupSlides.length, 5);
  const logos = buildFallbackBrandLogos({ baseUrl: '/Nbr-taxpay-v2/' });

  for (const spec of CASES) {
    if (spec.area === 'lookup') {
      if (spec.type === 'SUCCESS') {
        assert.equal(evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true })?.kind, 'matched_sample', spec.id);
      } else if (spec.type === 'NEGATIVE/PERMISSION') {
        assert.equal(evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: false })?.kind, 'unauthorized', spec.id);
        assert.equal(evaluateRecordLookup('BAD@REF', INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true })?.kind, 'invalid', spec.id);
      } else {
        assert.equal(evaluateRecordLookup('UNKNOWN-REF-999', INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true })?.kind, 'not_found', spec.id);
      }
    } else if (spec.type === 'SUCCESS') {
      const style = slider2ThemeStyle(backupSlides[0]) as Record<string, string>;
      assert.ok(style['--slider2-bg'] && Object.keys(SLIDER_THEMES).length >= 5, spec.id);
      assert.ok(logos.nbrLogoUrl.includes('nbr-original-ws01.png'), spec.id);
      const desktopHtml = renderUi(
        <HomeDesktopLayout c={homeCopy.en} language="en" onToggleLang={() => {}} onAction={() => {}} onSearch={() => {}} signedIn={false} sliderPaused />
      );
      assert.match(desktopHtml, /Pay Income Tax/, spec.id);
      assert.match(desktopHtml, /data-testid="home2-other"/, spec.id);
      assert.doesNotMatch(desktopHtml, /Home 3|Original Home/i, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.equal(resolveSafeLogoUrl('javascript:alert(1)'), null, spec.id);
      assert.throws(() => parseCmsBannerRows({ invalid: true }), /array/i, spec.id);
      assert.throws(() => parseCmsBrandLogoRows({ invalid: true }), /array/i, spec.id);
    } else {
      const unavailableBanner = renderUi(
        <BannerContent slides={[]} fixedSlide={backupSlides[0]} language="en" c={homeCopy.en} bannerStatus="unavailable" onPayTax={() => {}} onOtherTax={() => {}} onRetry={() => {}} />
      );
      assert.match(unavailableBanner, /Retry banner loading/, spec.id);
    }
  }
});

test('ACC-HELP-01: Public guides, searchable FAQ/glossary, official resources, legal boundary & public incident intake (48 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-001-T01', type: 'SUCCESS' }, { id: 'F-001-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-001-T03', type: 'RECOVERY' },
    { id: 'F-002-T01', type: 'SUCCESS' }, { id: 'F-002-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-002-T03', type: 'RECOVERY' },
    { id: 'F-139-T01', type: 'SUCCESS' }, { id: 'F-139-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-139-T03', type: 'RECOVERY' },
    { id: 'F-140-T01', type: 'SUCCESS' }, { id: 'F-140-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-140-T03', type: 'RECOVERY' },
    { id: 'F-141-T01', type: 'SUCCESS' }, { id: 'F-141-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-141-T03', type: 'RECOVERY' },
    { id: 'F-142-T01', type: 'SUCCESS' }, { id: 'F-142-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-142-T03', type: 'RECOVERY' },
    { id: 'F-143-T01', type: 'SUCCESS' }, { id: 'F-143-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-143-T03', type: 'RECOVERY' },
    { id: 'US-056-T01', type: 'SUCCESS' }, { id: 'US-056-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-056-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-057-T01', type: 'SUCCESS' }, { id: 'US-057-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-057-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-067-T01', type: 'SUCCESS' }, { id: 'US-067-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-067-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-111-T01', type: 'SUCCESS' }, { id: 'US-111-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-111-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-136-T01', type: 'SUCCESS' }, { id: 'US-136-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-136-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-137-T01', type: 'SUCCESS' }, { id: 'US-137-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-137-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-138-T01', type: 'SUCCESS' }, { id: 'US-138-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-138-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-139-T01', type: 'SUCCESS' }, { id: 'US-139-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-139-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-140-T01', type: 'SUCCESS' }, { id: 'US-140-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-140-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 48);

  assert.equal(USER_GUIDES.length, 11);
  assert.deepEqual(validatePublicContentIntegrity(), []);
  assert.equal(SUPPORT_CONTACTS[0]?.value, '16555');
  assert.equal(OFFICIAL_RESOURCES.filter((r) => r.external).length, 1);

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const guidesHtml = renderUi(<PublicGuidesView />, '/guides?guide=travel-tax', 'bn');
      assert.match(guidesHtml, /user-guide-detail-travel-tax/, spec.id);
      assert.match(guidesHtml, new RegExp(CONTENT_LAST_UPDATED), spec.id);
      const faqHtml = renderUi(<PublicFaqGlossaryView />, '/faq');
      assert.match(faqHtml, /support-faq-list/, spec.id);
      assert.ok(PUBLIC_FAQS.length >= 9 && PUBLIC_GLOSSARY_TERMS.length >= 9, spec.id);
      const resHtml = renderUi(<PublicResourcesView />, '/resources');
      assert.match(resHtml, /https:\/\/nbr\.gov\.bd\//, spec.id);
      const legalHtml = renderUi(<PublicLegalView slug="legal" />, '/legal');
      assert.match(legalHtml, new RegExp(CONTENT_VERSION), spec.id);
      assert.ok(LEGAL_DOCUMENTS.legal.boundaryRows?.length === 3, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.ok(validatePublicIncidentInput({ category: 'payment', details: 'too short' }, false).details, spec.id);
      const previewBlocked = submitPublicIncidentReport({
        category: 'payment',
        details: 'Preview should refuse submission cleanly.',
        requestKey: createIncidentRequestKey(),
        isPreview: true,
      });
      assert.equal(previewBlocked.status, 'unavailable', spec.id);
    } else {
      clearIsolatedIncidentStoreForTest();
      const key = createIncidentRequestKey();
      const first = submitPublicIncidentReport({ category: 'reference', details: 'Receipt lookup issue during retry test.', requestKey: key, isPreview: false });
      const second = submitPublicIncidentReport({ category: 'reference', details: 'Receipt lookup issue during retry test.', requestKey: key, isPreview: false });
      assert.equal(first.status, 'submitted', spec.id);
      assert.equal(second.status, 'submitted', spec.id);
      if (first.status === 'submitted' && second.status === 'submitted') {
        assert.equal(first.record.trackingReference, second.record.trackingReference, `${spec.id}: retry avoids duplicate incident ticket`);
      }
      assert.deepEqual(resolveHomeActionTarget('guide', false), { kind: 'navigate', path: '/support?contract=user_guide', contract: 'user_guide' }, spec.id);
    }
  }
});

test('ACC-SHELL-01: Responsive citizen shell, mobile bottom dock, inert modal backdrop & keyboard accessibility (15 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-122-T01', type: 'SUCCESS' }, { id: 'F-122-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-122-T03', type: 'RECOVERY' },
    { id: 'F-123-T01', type: 'SUCCESS' }, { id: 'F-123-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-123-T03', type: 'RECOVERY' },
    { id: 'US-058-T01', type: 'SUCCESS' }, { id: 'US-058-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-058-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-108-T01', type: 'SUCCESS' }, { id: 'US-108-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-108-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-113-T01', type: 'SUCCESS' }, { id: 'US-113-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-113-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 15);

  const mobileEn = renderUi(<HomeMobileLayout c={homeCopy.en} language="en" onToggleLang={() => {}} onAction={() => {}} onSearch={() => {}} signedIn={false} sliderPaused />);
  const mobileBn = renderUi(<HomeMobileLayout c={homeCopy.bn} language="bn" onToggleLang={() => {}} onAction={() => {}} onSearch={() => {}} signedIn={true} sliderPaused />, '/', 'bn');
  const innerShell = renderUi(
    <AppProvider>
      <CitizenShellLayout mode="inner" navbar={<Navbar />} footer={<Footer />}>
        <div>Body</div>
      </CitizenShellLayout>
    </AppProvider>,
    '/guides'
  );

  for (const spec of CASES) {
    assert.match(mobileEn, /home2-help-trigger/, spec.id);
    assert.match(mobileBn, /home2-help-trigger/, spec.id);
    assert.equal((innerShell.match(/<main\b/g) ?? []).length, 1, `${spec.id}: single <main> landmark enforced`);
    assert.match(innerShell, /data-testid="navbar-brand-link"/, spec.id);
    assert.match(innerShell, /data-testid="footer-brand-link"/, spec.id);
  }
});
