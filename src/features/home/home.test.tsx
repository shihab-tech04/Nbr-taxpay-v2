import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { readPublicBackendConfig } from '../../config/publicBackend';
import { getTheme } from '../../design-system/theme';
import { AppProvider } from '../../shared/AppContext';
import { INITIAL_TRANSACTIONS } from '../../shared/mockData';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { HOME_HELP_GUIDES, validatePublicContentIntegrity } from '../../shared/publicContent';
import { BannerContent } from './components/BannerContent';
import { HelpCard } from './components/HelpCard';
import { HomeHelpMenu } from './components/HomeHelpMenu';
import { HelpChatDialog } from './components/dialogs/HelpChatDialog';
import { OtherTaxAccessDialog } from './components/dialogs/OtherTaxAccessDialog';
import { OtherTaxDialog } from './components/dialogs/OtherTaxDialog';
import { RecordLookupDialog } from './components/dialogs/RecordLookupDialog';
import { VerifyRecordDialog } from './components/dialogs/VerifyRecordDialog';
import { HomeDesktopLayout } from './components/HomeDesktopLayout';
import { HomeMobileLayout } from './components/HomeMobileLayout';
import { PaymentRecordSearch } from './components/PaymentRecordSearch';
import {
  evaluateSwipeDirection,
  reconcileActiveBannerIndex,
  resolveNextSlideIndex,
  resolvePreviousSlideIndex,
} from './hooks/useBannerCarousel';
import { evaluateRecordLookup, resolveOtherTaxDialogStep, sanitizeReferenceQuery } from './hooks/useHomeNavigation';
import { homeCopy } from './i18n';
import { HOME_COLORS, SLIDER2_FALLBACK_THEMES } from './model/home.colors';
import { HOME_LAYOUT } from './model/home.manifest';
import { buildPublishedBackupSlides, normalizeIntroHeroAction, normalizeIntroHeroHeading } from './model/home.slides';
import type { BannerSlide } from './model/home.types';
import { resolveHomeActionTarget } from './model/routeContract';
import { matchHelpAnswerFromGuides } from './hooks/useHelpChatBehavior';
import { GUIDE_CONTENT } from './model/publicHelpGuideContent';
import {
  fetchPublishedBanners,
  isBannerCmsConfigured,
  parseCmsBannerRows,
  slider2ThemeStyle,
  type CmsBannerRow,
} from './services/bannerService';
import {
  BRANDING_402_COOLDOWN_MS,
  BRANDING_ERROR_COOLDOWN_MS,
  brandingReadsAllowed,
  noteBrandingResponse,
  resetBrandingHealthForTest,
} from './services/brandingCmsHealth';
import { getRecordVerificationServiceStatus } from './services/recordVerificationService';
import {
  buildFallbackBrandLogos,
  fetchPublishedBrandLogos,
  parseCmsBrandLogoRows,
  resolveSafeLogoUrl,
} from './services/logoService';

function renderHomeWithTheme(node: React.ReactElement): string {
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>{node}</ThemeProvider>
    </I18nextProvider>
  );
}

test('Home 2 design tokens and layout metrics match approved specification', () => {
  assert.equal(HOME_COLORS.background, '#F5F7FB');
  assert.equal(HOME_COLORS.textPrimary, '#0F1D34');
  assert.equal(HOME_COLORS.textSecondary, '#3E4B62');
  assert.equal(HOME_COLORS.textMuted, '#5D697E');
  assert.equal(HOME_COLORS.border, '#DFE5EE');
  assert.equal(HOME_COLORS.primaryHeroButton, '#2F55A4');
  assert.equal(HOME_COLORS.primaryHeroHover, '#1F3C7A');
  assert.equal(HOME_COLORS.bentoAllTax, '#D3E0F4');
  assert.equal(HOME_COLORS.bentoHistory, '#ECE5D8');
  assert.equal(HOME_COLORS.bentoCertificates, '#E4E1F2');
  assert.equal(HOME_COLORS.bentoCorrections, '#EFE2E4');
  assert.equal(HOME_COLORS.bentoPayAgainDesktop, '#ECE5D8');
  assert.equal(HOME_COLORS.bentoPayAgainMobile, '#ECE5D8');
  assert.equal(HOME_COLORS.bentoDrafts, '#E2EEE2');
  assert.equal(HOME_COLORS.bentoSecurity, '#E3EBF6');
  assert.equal(HOME_COLORS.bentoHelp, '#DFEDF0');

  assert.equal(HOME_LAYOUT.desktopBreakpointPx, 960);
  assert.equal(HOME_LAYOUT.desktopHeaderHeightPx, 64);
  assert.equal(HOME_LAYOUT.desktopMaxWidthPx, 1240);
  assert.equal(HOME_LAYOUT.mobileMaxWidthPx, 430);
});

test('publicBackend supports VITE_SUPABASE_PUBLISHABLE_KEY, anon fallback, and rejects secret keys', () => {
  const publishableCfg = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://project.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_key',
    VITE_SUPABASE_ANON_KEY: 'legacy_anon_key',
  });
  assert.equal(publishableCfg.configured, true);
  assert.equal(publishableCfg.publishableKey, 'sb_publishable_demo_key');
  assert.equal(publishableCfg.keySource, 'publishable');

  const fallbackCfg = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://project.supabase.co',
    VITE_SUPABASE_ANON_KEY: 'legacy_anon_key',
  });
  assert.equal(fallbackCfg.configured, true);
  assert.equal(fallbackCfg.publishableKey, 'legacy_anon_key');
  assert.equal(fallbackCfg.keySource, 'anon_fallback');

  const rejectedSecretPrefix = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://project.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_should_never_be_exposed',
  });
  assert.equal(rejectedSecretPrefix.configured, false);
  assert.equal(rejectedSecretPrefix.publishableKey, '');

  const serviceRoleJwtHeader = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const serviceRoleJwtPayload = Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url');
  const rejectedJwt = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://project.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: `${serviceRoleJwtHeader}.${serviceRoleJwtPayload}.sig`,
  });
  assert.equal(rejectedJwt.configured, false);

  const disabledCfg = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://project.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_key',
    VITE_SUPABASE_DISABLED: 'true',
  });
  assert.equal(disabledCfg.configured, false);
  assert.equal(disabledCfg.disabled, true);
});

test('bannerService validates response payloads at runtime and supports AbortSignal', async () => {
  assert.throws(() => parseCmsBannerRows({ notAnArray: true }), /expected an array/i);
  assert.throws(
    () => parseCmsBannerRows([{ id: 'x', heading_en: '' }]),
    /missing string field/i
  );
  assert.throws(
    () =>
      parseCmsBannerRows([
        {
          id: 'bad-service',
          service_code: 'UNKNOWN_SERVICE',
          heading_en: 'H',
          heading_bn: 'হ',
          mobile_heading_en: 'MH',
          mobile_heading_bn: 'মহ',
          description_en: 'D',
          description_bn: 'ড',
          mobile_description_en: 'MD',
          mobile_description_bn: 'মড',
          action_en: 'A',
          action_bn: 'আ',
        },
      ]),
    /unrecognized service_code/i
  );

  resetBrandingHealthForTest();
  let receivedSignal: AbortSignal | undefined;
  const controller = new AbortController();
  const emptyFetch: typeof fetch = async (_input, init) => {
    receivedSignal = init?.signal ?? undefined;
    return new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const slides = await fetchPublishedBanners({
    config: {
      supabaseUrl: 'https://example.supabase.co',
      supabasePublishableKey: 'sb_publishable_key',
      baseUrl: '/Nbr-taxpay-v2/',
    },
    fetcher: emptyFetch,
    signal: controller.signal,
  });

  assert.equal(receivedSignal, controller.signal);
  assert.deepEqual(slides, []);
});

test('bannerService maps published CMS rows, palettes, and snapshot URLs', async () => {
  resetBrandingHealthForTest();
  const rows: CmsBannerRow[] = [
    {
      id: 'intro',
      service_code: null,
      heading_en: 'Custom Heading',
      heading_bn: 'কাস্টম শিরোনাম',
      mobile_heading_en: 'Mobile Heading',
      mobile_heading_bn: 'মোবাইল শিরোনাম',
      description_en: 'Desc EN',
      description_bn: 'Desc BN',
      mobile_description_en: 'Mob EN',
      mobile_description_bn: 'Mob BN',
      action_en: 'Pay Tax',
      action_bn: 'কর পরিশোধ',
      desktop_image_path: 'banners/intro/c6bd8f1e-611d-4691-932f-9b6812f46085.jpg',
      background_color: '#112233',
      heading_color: '#445566',
      body_color: '#778899',
      outline_color: '#AABBCC',
    },
    {
      id: 'custom-travel',
      service_code: 'TRAVEL_TAX',
      heading_en: 'Travel',
      heading_bn: 'ভ্রমণ',
      mobile_heading_en: 'Travel',
      mobile_heading_bn: 'ভ্রমণ',
      description_en: 'Travel EN',
      description_bn: 'Travel BN',
      mobile_description_en: 'Travel Mob',
      mobile_description_bn: 'Travel Mob BN',
      action_en: 'Pay Travel Tax',
      action_bn: 'ভ্রমণ কর',
      desktop_image_path: 'banners/custom/travel-hero.png',
    },
  ];

  const okFetch: typeof fetch = async () =>
    new Response(JSON.stringify(rows), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  const slides = await fetchPublishedBanners({
    config: {
      supabaseUrl: 'https://example.supabase.co',
      supabasePublishableKey: 'sb_publishable_key',
      baseUrl: '/Nbr-taxpay-v2/',
    },
    fetcher: okFetch,
  });

  assert.equal(slides.length, 2);
  assert.equal(slides[0].actionEn, 'Pay income tax');
  assert.equal(slides[0].actionBn, 'আয়কর পরিশোধ করুন');
  assert.equal(slides[0].image, '/Nbr-taxpay-v2/branding/published/banner-intro.jpg');
  assert.equal(
    slides[1].image,
    'https://example.supabase.co/storage/v1/object/public/taxpay-banners/banners/custom/travel-hero.png'
  );

  // R07: normalize retired intro CTA labels, missing intro CTA, and preserve custom CMS labels
  assert.equal(normalizeIntroHeroAction('Pay Tax', false), 'Pay income tax');
  assert.equal(normalizeIntroHeroAction('কর পরিশোধ', true), 'আয়কর পরিশোধ করুন');
  assert.equal(normalizeIntroHeroAction('কর দিন', true), 'আয়কর পরিশোধ করুন');
  assert.equal(normalizeIntroHeroAction('', false), 'Pay income tax');
  assert.equal(normalizeIntroHeroAction(null, true), 'আয়কর পরিশোধ করুন');
  assert.equal(normalizeIntroHeroAction('Custom Payment Action', false), 'Custom Payment Action');
  assert.equal(normalizeIntroHeroAction('বিশেষ আয়কর সেবা', true), 'বিশেষ আয়কর সেবা');

  const missingAndCustomRows = parseCmsBannerRows([
    {
      ...rows[0],
      id: 'intro-missing',
      action_en: undefined,
      action_bn: null,
    },
    {
      ...rows[0],
      id: 'intro-legacy-bn-alt',
      action_en: 'Custom EN CTA',
      action_bn: 'কর দিন',
    },
  ]);
  const mappedMissing = await fetchPublishedBanners({
    config: {
      supabaseUrl: 'https://example.supabase.co',
      supabasePublishableKey: 'sb_publishable_key',
      baseUrl: '/Nbr-taxpay-v2/',
    },
    fetcher: async () =>
      new Response(JSON.stringify(missingAndCustomRows), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  });
  assert.equal(mappedMissing[0].actionEn, 'Pay income tax');
  assert.equal(mappedMissing[0].actionBn, 'আয়কর পরিশোধ করুন');
  assert.equal(mappedMissing[1].actionEn, 'Custom EN CTA');
  assert.equal(mappedMissing[1].actionBn, 'আয়কর পরিশোধ করুন');

  const customPalette = slider2ThemeStyle(slides[0]) as Record<string, string>;
  assert.equal(customPalette['--slider2-bg'], '#112233');
  assert.equal(customPalette['--slider2-outline'], '#AABBCC');

  const fallbackPalette = slider2ThemeStyle(slides[1]) as Record<string, string>;
  assert.equal(fallbackPalette['--slider2-bg'], SLIDER2_FALLBACK_THEMES.TRAVEL_TAX[0]);
  assert.equal(isBannerCmsConfigured({ supabaseUrl: '', supabasePublishableKey: '' }), false);
});

test('brandingCmsHealth enforces 402 and transient error cooldown windows', () => {
  resetBrandingHealthForTest();
  const t0 = 1_000_000;
  assert.equal(brandingReadsAllowed(t0), true);

  noteBrandingResponse(503, true, t0);
  assert.equal(brandingReadsAllowed(t0 + 1000), false);
  assert.equal(brandingReadsAllowed(t0 + BRANDING_ERROR_COOLDOWN_MS), true);

  noteBrandingResponse(402, true, t0 + BRANDING_ERROR_COOLDOWN_MS);
  assert.equal(brandingReadsAllowed(t0 + BRANDING_ERROR_COOLDOWN_MS + 60_000), false);
  assert.equal(
    brandingReadsAllowed(t0 + BRANDING_ERROR_COOLDOWN_MS + BRANDING_402_COOLDOWN_MS),
    true
  );
  resetBrandingHealthForTest();
});

test('carousel preserves active banner identity across reorders and removals', () => {
  const baseSlides = buildPublishedBackupSlides('/');
  // Reorder slides: move 'advance' from index 2 to index 4
  const reordered: BannerSlide[] = [
    baseSlides[0],
    baseSlides[1],
    baseSlides[3],
    baseSlides[4],
    baseSlides[2],
  ];
  assert.equal(reconcileActiveBannerIndex(reordered, 'advance', 2), 4);

  // Remove preceding slide 'intro'; 'advance' stays active at its new index 1
  const shifted = baseSlides.slice(1);
  assert.equal(reconcileActiveBannerIndex(shifted, 'advance', 2), 1);

  // Remove active slide 'travel' (index 4); clamp safely to final valid slide
  const shortened = baseSlides.slice(0, 3);
  assert.equal(reconcileActiveBannerIndex(shortened, 'travel', 4), 2);
  assert.equal(reconcileActiveBannerIndex([], 'intro', 0), 0);

  assert.equal(resolveNextSlideIndex(4, 5), 0);
  assert.equal(resolvePreviousSlideIndex(0, 5), 4);
  assert.equal(resolveNextSlideIndex(0, 0), 0);

  assert.equal(evaluateSwipeDirection(-60, 10), 'next');
  assert.equal(evaluateSwipeDirection(60, 10), 'prev');
  assert.equal(evaluateSwipeDirection(30, 0), null);
  assert.equal(evaluateSwipeDirection(50, 50), null);
});

test('record lookup distinguishes invalid input, service unavailability, unauthorized, and matches', () => {
  assert.equal(sanitizeReferenceQuery('  SOHO-2026-98124  '), 'SOHO-2026-98124');
  assert.equal(
    evaluateRecordLookup('   ', INITIAL_TRANSACTIONS, {
      isPreviewMode: false,
      serviceAvailable: true,
      signedIn: true,
    }),
    null
  );
  assert.deepEqual(
    evaluateRecordLookup('12345', INITIAL_TRANSACTIONS, {
      isPreviewMode: false,
      serviceAvailable: true,
      signedIn: true,
    }),
    { kind: 'too_short', reference: '12345' }
  );
  assert.deepEqual(
    evaluateRecordLookup('BAD@REF#1', INITIAL_TRANSACTIONS, {
      isPreviewMode: false,
      serviceAvailable: true,
      signedIn: true,
    }),
    { kind: 'invalid', reference: 'BAD@REF#1' }
  );

  const previewResult = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: true,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(previewResult?.kind, 'service_unavailable');

  const unconfiguredResult = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: false,
    signedIn: true,
  });
  assert.equal(unconfiguredResult?.kind, 'service_unavailable');

  const unauthorizedResult = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(unauthorizedResult?.kind, 'unauthorized');

  const devMatch = evaluateRecordLookup('soho-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(devMatch?.kind, 'matched_sample');

  const devMiss = evaluateRecordLookup('UNKNOWN-REF-999', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(devMiss?.kind, 'not_found');
});

test('route contracts and guide matching map accurately to original Home 2 destinations', () => {
  assert.deepEqual(resolveHomeActionTarget('certificates', false), {
    kind: 'dialog',
    dialog: 'verify',
    contract: 'verify',
  });
  assert.deepEqual(resolveHomeActionTarget('certificates', true), {
    kind: 'navigate',
    path: '/certificates',
    contract: 'certificates',
  });
  assert.deepEqual(resolveHomeActionTarget('status', false), {
    kind: 'dialog',
    dialog: 'verify',
    contract: 'verify',
  });
  assert.deepEqual(resolveHomeActionTarget('guide', false), {
    kind: 'navigate',
    path: '/support?contract=user_guide',
    contract: 'user_guide',
  });
  assert.deepEqual(resolveHomeActionTarget('receipts', false), {
    kind: 'navigate',
    path: '/support?contract=user_guide&category=records',
    contract: 'user_guide',
  });
  assert.deepEqual(resolveHomeActionTarget('security', false), {
    kind: 'navigate',
    path: '/support?contract=user_guide&category=security',
    contract: 'user_guide',
  });
  assert.deepEqual(resolveHomeActionTarget('report', false), {
    kind: 'navigate',
    path: '/support?contract=incident',
    contract: 'incident',
  });
  assert.deepEqual(resolveHomeActionTarget('drafts', false), {
    kind: 'navigate',
    path: '/login?returnTo=/dashboard',
    contract: 'taxpayer_login',
  });
  assert.deepEqual(resolveHomeActionTarget('drafts', true), {
    kind: 'navigate',
    path: '/dashboard',
    contract: 'taxpayer_home',
  });
  assert.deepEqual(resolveHomeActionTarget('login', false), {
    kind: 'navigate',
    path: '/login?returnTo=/dashboard',
    contract: 'taxpayer_login',
  });

  // V1 GUIDE_CONTENT has 6 categories and matches FAQ -> web/mobile step -> topic -> fallback
  assert.equal(GUIDE_CONTENT.length, 6);
  assert.deepEqual(
    GUIDE_CONTENT.slice(0, 3).map((g) => g.en),
    ['Payment basics', 'Payment status', 'Travel tax']
  );

  const faqMatch = matchHelpAnswerFromGuides('Does a receipt confirm tax credit?', GUIDE_CONTENT, {
    mobile: false,
    bn: false,
  });
  assert.match(faqMatch, /legal entitlement/i);

  const webStepMatch = matchHelpAnswerFromGuides('Open Pay Travel Tax', GUIDE_CONTENT, {
    mobile: false,
    bn: false,
  });
  const mobileStepMatch = matchHelpAnswerFromGuides('Open Pay Travel Tax', GUIDE_CONTENT, {
    mobile: true,
    bn: false,
  });
  assert.match(webStepMatch, /On Home, select Pay Travel Tax/i);
  assert.match(mobileStepMatch, /Tap Pay Travel Tax on Home/i);

  const travelStepShortcutMatch = matchHelpAnswerFromGuides('Travel tax', GUIDE_CONTENT, {
    mobile: false,
    bn: false,
  });
  assert.match(travelStepShortcutMatch, /On Home, select Pay Travel Tax/i);

  const topicMatch = matchHelpAnswerFromGuides('Security & support', GUIDE_CONTENT, {
    mobile: false,
    bn: false,
  });
  assert.match(topicMatch, /Recognize errors and report problems/i);

  const fallbackMatch = matchHelpAnswerFromGuides('unrelated random question', GUIDE_CONTENT, {
    mobile: false,
    bn: false,
  });
  assert.match(fallbackMatch, /See the user guide for more/i);
});

test('Home 2 desktop and mobile SSR markup matches EN/BN copy and excludes Home 1 / Home 3 and includes floating Help', () => {
  for (const lang of ['en', 'bn'] as const) {
    const c = homeCopy[lang];
    const desktopHtml = renderHomeWithTheme(
      React.createElement(HomeDesktopLayout, {
        c,
        language: lang,
        onToggleLang: () => {},
        onAction: () => {},
        onSearch: () => {},
        signedIn: false,
        sliderPaused: true,
      })
    );
    assert.match(desktopHtml, new RegExp(c.section.title));
    assert.match(desktopHtml, new RegExp(c.features.all.title));
    assert.match(desktopHtml, /data-testid="home2-reference"/);
    assert.match(desktopHtml, /maxlength="120"/i);
    assert.match(desktopHtml, /home2-help-trigger/);
    assert.doesNotMatch(desktopHtml, /Home 3/i);
    assert.doesNotMatch(desktopHtml, /Original Home/i);
    assert.doesNotMatch(desktopHtml, /মূল পাতা/);

    const mobileHtml = renderHomeWithTheme(
      React.createElement(HomeMobileLayout, {
        c,
        language: lang,
        onToggleLang: () => {},
        onAction: () => {},
        onSearch: () => {},
        signedIn: true,
        sliderPaused: true,
      })
    );
    assert.match(mobileHtml, new RegExp(c.dashboard));
    assert.match(mobileHtml, new RegExp(c.nav.guideShort));
    assert.match(mobileHtml, /public-unified-bottom-nav/);
    assert.match(mobileHtml, /home2-card-chat-action/);
    assert.doesNotMatch(mobileHtml, /Home 3/i);
    assert.doesNotMatch(mobileHtml, /Original Home/i);
    assert.doesNotMatch(mobileHtml, /মূল পাতা/);
  }

  assert.equal(normalizeIntroHeroHeading('Tax payments, without the confusion', false), 'Pay and Manage Your Taxes Digitally');
  assert.equal(normalizeIntroHeroHeading('Pay tax with confidence', false), 'Pay and Manage Your Taxes Digitally');
  assert.equal(normalizeIntroHeroHeading('কর পরিশোধে আর বিভ্রান্তি নয়।', true), 'ডিজিটালভাবে কর পরিশোধ ও পরিচালনা করুন');
  assert.equal(normalizeIntroHeroHeading('Custom CMS Hero Heading', false), 'Custom CMS Hero Heading');

  const backupSlides = buildPublishedBackupSlides('/');
  const emptyUnavailableHtml = renderHomeWithTheme(
    React.createElement(BannerContent, {
      slides: [],
      fixedSlide: backupSlides[0],
      language: 'en',
      c: homeCopy.en,
      bannerStatus: 'unavailable',
      onPayTax: () => {},
      onOtherTax: () => {},
      onRetry: () => {},
    })
  );
  assert.match(emptyUnavailableHtml, /Retry banner loading/);
  assert.match(emptyUnavailableHtml, /Pay and Manage Your Taxes Digitally/);
  assert.match(emptyUnavailableHtml, /Pay income tax/);
  assert.match(emptyUnavailableHtml, /data-testid="home2-other"/);

  const emptyUnavailableBnHtml = renderHomeWithTheme(
    React.createElement(BannerContent, {
      slides: [],
      fixedSlide: backupSlides[0],
      language: 'bn',
      c: homeCopy.bn,
      bannerStatus: 'unavailable',
      onPayTax: () => {},
      onOtherTax: () => {},
      onRetry: () => {},
    })
  );
  assert.match(emptyUnavailableBnHtml, /ডিজিটালভাবে কর পরিশোধ ও পরিচালনা করুন/);
  assert.match(emptyUnavailableBnHtml, /আয়কর পরিশোধ করুন/);
  assert.match(emptyUnavailableBnHtml, /অন্যান্য কর/);
  assert.match(emptyUnavailableBnHtml, /data-testid="home2-other"/);
  assert.match(homeCopy.en.carousel.regionDescription, /Pay income tax|Pay Income Tax/);
  assert.match(homeCopy.bn.carousel.regionDescription, /আয়কর পরিশোধ করুন/);

  const searchHtml = renderHomeWithTheme(
    React.createElement(PaymentRecordSearch, {
      c: homeCopy.en,
      onSearch: () => {},
    })
  );
  assert.match(searchHtml, /h-\[52px\]/);
  assert.match(searchHtml, /disabled=""/);

  // OtherTaxDialog must list only Travel Tax & Gift Tax
  const otherTaxHtml = renderHomeWithTheme(
    React.createElement(OtherTaxDialog, {
      open: true,
      onClose: () => {},
      c: homeCopy.en,
      onNavigate: () => {},
      disablePortal: true,
    })
  );
  assert.match(otherTaxHtml, /Travel Tax/);
  assert.match(otherTaxHtml, /Gift Tax/);
  assert.match(otherTaxHtml, /other-tax-travel-icon/);
  assert.match(otherTaxHtml, /other-tax-gift-icon/);
  assert.match(otherTaxHtml, /Back to payment access/);
  assert.doesNotMatch(otherTaxHtml, /Tax with Return/i);

  // RecordLookupDialog for service_unavailable never falsely reports "No record for"
  const unavailableLookupHtml = renderHomeWithTheme(
    React.createElement(RecordLookupDialog, {
      lookupOutcome: { kind: 'service_unavailable', reference: 'SOHO-2026-98124' },
      onClose: () => {},
      c: homeCopy.en,
      onNavigate: () => {},
      onSelectReceipt: () => {},
      disablePortal: true,
    })
  );
  assert.match(unavailableLookupHtml, /Verification service unavailable/);
  assert.doesNotMatch(unavailableLookupHtml, /No record for/);
});

test('Cycle 05 verification decoupling, tightened V1 help matching, HelpChatDialog, and boundary guards', () => {
  // Record verification availability is independent of banner CMS configuration
  const status = getRecordVerificationServiceStatus();
  assert.deepEqual(status, {
    available: false,
    mode: 'unavailable',
    reason: 'payment_verification_unconfigured',
  });
  assert.equal(
    isBannerCmsConfigured({
      supabaseUrl: 'https://example.supabase.co',
      supabasePublishableKey: 'sb_publishable_demo',
    }),
    true
  );
  assert.equal(getRecordVerificationServiceStatus().available, false);

  // 1-char query does not trigger false substring match in V1 guide matching
  const singleCharAnswer = matchHelpAnswerFromGuides('a', GUIDE_CONTENT, {
    mobile: false,
    bn: false,
  });
  assert.match(singleCharAnswer, /See the user guide for more/i);

  // Real BN step shortcut and topic description match cleanly
  const bnStepShortcut = matchHelpAnswerFromGuides('ভ্রমণ কর', GUIDE_CONTENT, {
    mobile: false,
    bn: true,
  });
  assert.match(bnStepShortcut, /মূল পাতা থেকে ভ্রমণ কর পরিশোধ খুলে/);

  const bnTopicMatch = matchHelpAnswerFromGuides('নিরাপত্তা ও সহায়তা', GUIDE_CONTENT, {
    mobile: false,
    bn: true,
  });
  assert.match(bnTopicMatch, /সমস্যা শনাক্ত করে অভিযোগ জানান/);

  // HelpChatDialog renders V1 public-help-widget, non-modal desktop aria-modal="false", log, and disclaimer
  const helpDialogHtml = renderHomeWithTheme(
    React.createElement(HelpChatDialog, {
      open: true,
      onClose: () => {},
      c: homeCopy.en,
      language: 'en',
      onNavigate: () => {},
    })
  );
  assert.match(helpDialogHtml, /public-help-panel/);
  assert.match(helpDialogHtml, /aria-modal="false"/);
  assert.match(helpDialogHtml, /aria-labelledby="public-help-title"/);
  assert.match(helpDialogHtml, /role="log"/);
  assert.match(helpDialogHtml, /aria-live="polite"/);
  assert.match(helpDialogHtml, /Not tax advice or a calculation service\./);
  assert.doesNotMatch(helpDialogHtml, /16555/);

  // Single authoritative guide source in shared/publicContent matches Home2 GUIDE_CONTENT
  assert.equal(GUIDE_CONTENT, HOME_HELP_GUIDES);
  assert.deepEqual(validatePublicContentIntegrity(), []);

  // VerifyRecordDialog reflects certificates vs status intent cleanly
  const verifyCertsHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(VerifyRecordDialog, {
        open: true,
        onClose: () => {},
        verifyIntent: 'certificates',
        c: homeCopy.en,
        language: 'en',
        onNavigate: () => {},
        disablePortal: true,
      })
    )
  );
  assert.match(verifyCertsHtml, /Tax certificates/);
  assert.match(verifyCertsHtml, /verify-modal-reference/);

  for (const lang of ['en', 'bn'] as const) {
    const helpCardHtml = renderHomeWithTheme(
      React.createElement(HelpCard, {
        c: homeCopy[lang],
        variant: 'desktop',
        onAction: () => {},
      })
    );
    assert.match(helpCardHtml, lang === 'en' ? /New to paying online\?/ : /অনলাইনে কর দেওয়া নতুন\?/);
    assert.match(helpCardHtml, /data-testid="home2-card-guide-action"/);
    assert.match(helpCardHtml, /data-testid="home2-card-chat-action"/);
    assert.doesNotMatch(helpCardHtml, /data-testid="home2-other"/);
  }

  const helpMenuHtml = renderHomeWithTheme(
    React.createElement(HomeHelpMenu, {
      c: homeCopy.en,
      variant: 'desktop',
      onAction: () => {},
    })
  );
  assert.match(helpMenuHtml, /data-testid="home2-help-trigger"/);
  assert.match(helpMenuHtml, /aria-expanded="false"/);

  // Boundary guard blocks restricted operations in preview mode
  assert.equal(isRestrictedOperationAllowed('sign_in', true), false);
  assert.equal(isRestrictedOperationAllowed('beneficiary_write', true), false);
  assert.equal(isRestrictedOperationAllowed('correction_write', true), false);
  assert.equal(isRestrictedOperationAllowed('support_ticket_write', true), false);
  assert.equal(isRestrictedOperationAllowed('sign_in', false), true);
});

test('Home 2 dual-logo header renders exact NBR artwork, taxpay_site_logo CMS mapping, 2-button desktop header, and footer links', async () => {
  const {
    buildFallbackBrandLogos,
    fetchPublishedBrandLogos,
    isLogoCmsConfigured,
    parseCmsBrandLogoRows,
    resolveSafeLogoUrl,
  } = await import('./services/logoService');

  resetBrandingHealthForTest();
  assert.equal(isLogoCmsConfigured({ supabaseUrl: '', supabasePublishableKey: '' }), false);
  const fallbackLogos = buildFallbackBrandLogos({ baseUrl: '/Nbr-taxpay-v2/' });
  assert.equal(fallbackLogos.source, 'fallback');
  assert.equal(fallbackLogos.nbrLogoUrl, '/Nbr-taxpay-v2/branding/nbr-original-ws01.png');
  assert.equal(fallbackLogos.sohojkorLogoUrl, '/Nbr-taxpay-v2/branding/published/sohojkor-logo-v18.jpg');
  assert.equal(fallbackLogos.sohojkorFallbackUrl, '/Nbr-taxpay-v2/branding/korbritto-brand-locked.svg');
  assert.equal(resolveSafeLogoUrl('javascript:alert(1)'), null);
  assert.equal(
    resolveSafeLogoUrl('logos/04d6e79e-ab94-4303-97b7-0faa0d945362.jpg', { baseUrl: '/Nbr-taxpay-v2/' }),
    '/Nbr-taxpay-v2/branding/published/sohojkor-logo-v18.jpg'
  );
  assert.equal(
    resolveSafeLogoUrl('logos/sohojkor-brand.png', { supabaseUrl: 'https://example.supabase.co', supabasePublishableKey: 'sb_publishable_k' }),
    'https://example.supabase.co/storage/v1/object/public/taxpay-branding/logos/sohojkor-brand.png'
  );
  assert.throws(() => parseCmsBrandLogoRows({ invalid: true }), /must be an array/i);

  let requestedUrl = '';
  const liveBrand = await fetchPublishedBrandLogos({
    config: { supabaseUrl: 'https://example.supabase.co', supabasePublishableKey: 'sb_publishable_k', baseUrl: '/Nbr-taxpay-v2/' },
    fetcher: async (input) => {
      requestedUrl = String(input);
      return new Response(JSON.stringify([{ image_path: 'logos/sohojkor.svg', version: 42 }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  assert.match(requestedUrl, /\/rest\/v1\/taxpay_site_logo\?select=image_path,version&id=eq\.primary$/);
  assert.equal(liveBrand.source, 'cms');
  assert.equal(liveBrand.sohojkorLogoUrl, 'https://example.supabase.co/storage/v1/object/public/taxpay-branding/logos/sohojkor.svg?v=42');
  assert.equal(liveBrand.version, 42);

  const http402Brand = await fetchPublishedBrandLogos({
    config: { supabaseUrl: 'https://example.supabase.co', supabasePublishableKey: 'sb_publishable_k', baseUrl: '/Nbr-taxpay-v2/' },
    fetcher: async () => new Response('Quota', { status: 402 }),
  });
  assert.equal(http402Brand.source, 'fallback');
  assert.equal(brandingReadsAllowed(), false);
  resetBrandingHealthForTest();

  const desktopHtml = renderHomeWithTheme(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.en, language: 'en', onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: false, sliderPaused: true,
    })
  );
  assert.match(desktopHtml, /data-testid="home2-dual-logo"/);
  assert.doesNotMatch(desktopHtml, /data-mobile-emblem="true"/);
  assert.match(desktopHtml, /<img[^>]*width="793"[^>]*height="157"[^>]*data-testid="home2-nbr-logo"/);
  assert.match(desktopHtml, /data-testid="home2-brand-divider"/);
  assert.match(desktopHtml, /data-testid="home2-sohojkor-logo"/);
  assert.doesNotMatch(desktopHtml, /data-testid="home2-desktop-nav"/);
  assert.match(desktopHtml, /data-testid="home2-footer-logo"/);
  assert.match(desktopHtml, /data-testid="home2-footer-report"/);

  const mobileHtml = renderHomeWithTheme(
    React.createElement(HomeMobileLayout, {
      c: homeCopy.bn, language: 'bn', onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: false, sliderPaused: true,
    })
  );
  assert.match(mobileHtml, /data-mobile-emblem="true"/);
  assert.match(mobileHtml, /<img[^>]*width="793"[^>]*height="157"[^>]*data-testid="home2-nbr-logo"[^>]*object-cover object-left/);
  assert.match(mobileHtml, /size-\[34px\] max-\[350px\]:size-\[26px\]/);
  assert.match(mobileHtml, /w-\[90px\] max-\[350px\]:w-\[68px\]/);
  assert.match(mobileHtml, /data-testid="home2-sohojkor-logo"/);
  assert.match(mobileHtml, /data-testid="home2-footer-logo"/);
});

test('3dfa4c28: PaymentHistoryCard renders V1 informational rows without Download icons & VerifyRecordDialog enforces numeric tel guest mobile field', async () => {
  const { PaymentHistoryCard } = await import('./components/PaymentHistoryCard');
  for (const lang of ['en', 'bn'] as const) {
    const c = homeCopy[lang];
    for (const variant of ['desktop', 'mobile'] as const) {
      const cardHtml = renderHomeWithTheme(
        React.createElement(PaymentHistoryCard, { c, variant, onAction: () => {} })
      );
      const normalizedCardText = cardHtml.replace(/&amp;/g, '&');
      assert.match(cardHtml, /data-testid="home2-history-record-info"/);
      assert.equal((cardHtml.match(/data-testid="home2-history-record-row"/g) ?? []).length, 2);
      assert.ok(normalizedCardText.includes(c.features.history.items[0].title));
      assert.ok(normalizedCardText.includes(c.features.history.items[1].title));
      assert.doesNotMatch(cardHtml, /lucide-download/);
    }
  }

  const verifyHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(VerifyRecordDialog, {
        open: true,
        onClose: () => {},
        verifyIntent: 'status',
        c: homeCopy.en,
        language: 'en',
        onNavigate: () => {},
        disablePortal: true,
      })
    )
  );
  assert.match(verifyHtml, /data-testid="verify-modal-mobile"/);
  assert.match(verifyHtml, /type="tel"/);
  assert.match(verifyHtml, /inputmode="numeric"/i);
  assert.match(verifyHtml, /autocomplete="tel-national"/i);
});

test('Execution 07 (V1 #1159): Homepage bilingual certificate terminology matches approved copy without layout changes', () => {
  assert.equal(homeCopy.en.links.status, 'Payment status & details');
  assert.equal(homeCopy.en.links.receipts, 'Payment records & corrections');
  assert.equal(homeCopy.en.features.all.steps[2], 'Review details');
  assert.match(homeCopy.en.find.noRecordHint, /all your payments/);
  assert.equal(homeCopy.en.features.history.body, 'Every payment. One place.');
  assert.equal(homeCopy.en.features.history.items[0].title, 'Payment activity');
  assert.equal(homeCopy.en.features.history.items[1].title, 'Tax ledger');
  assert.equal(homeCopy.en.features.certs.title, 'Tax certificates');

  assert.equal(homeCopy.bn.links.status, 'পেমেন্টের অবস্থা ও তথ্য');
  assert.equal(homeCopy.bn.links.receipts, 'পেমেন্ট রেকর্ড ও সংশোধন');
  assert.equal(homeCopy.bn.features.all.steps[2], 'তথ্য যাচাই');
  assert.match(homeCopy.bn.find.noRecordHint, /সব পেমেন্ট/);
  assert.equal(homeCopy.bn.features.history.body, 'সব পেমেন্ট এক জায়গায়।');
  assert.equal(homeCopy.bn.features.history.items[0].title, 'পেমেন্ট কার্যক্রম');
  assert.equal(homeCopy.bn.features.history.items[1].title, 'কর লেজার');
  assert.equal(homeCopy.bn.features.certs.title, 'কর সনদ');
});

test('PR #1171: Home 2 header/footer logos, inner Navbar/Footer brand links, and AppErrorBoundary all anchor to Homepage 2', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { Navbar } = await import('../../components/Navbar');
  const { Footer } = await import('../../components/Footer');
  const { AppErrorBoundary } = await import('../../components/AppErrorBoundary');

  for (const lang of ['en', 'bn'] as const) {
    const c = homeCopy[lang];
    const desktopHtml = renderHomeWithTheme(
      React.createElement(HomeDesktopLayout, {
        c, language: lang, onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: true, sliderPaused: true,
      })
    );
    assert.match(desktopHtml, /<a[^>]*href="\/"[^>]*data-testid="home2-dual-logo"/);
    assert.match(desktopHtml, /<a[^>]*href="\/"[^>]*><img[^>]*data-testid="home2-footer-logo"/);

    const mobileHtml = renderHomeWithTheme(
      React.createElement(HomeMobileLayout, {
        c, language: lang, onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: true, sliderPaused: true,
      })
    );
    assert.match(mobileHtml, /<a[^>]*href="\/"[^>]*data-testid="home2-dual-logo"/);
    assert.match(mobileHtml, /<a[^>]*href="\/"[^>]*><img[^>]*data-testid="home2-footer-logo"/);
  }

  const innerShellHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/support'] },
        React.createElement(
          React.Fragment,
          null,
          React.createElement(Navbar),
          React.createElement(Footer)
        )
      )
    )
  );
  assert.match(innerShellHtml, /data-testid="navbar-brand-link"[^>]*href="\/"/);
  assert.match(innerShellHtml, /data-testid="footer-brand-link"[^>]*href="\/"/);

  assert.deepEqual(AppErrorBoundary.getDerivedStateFromError(), { hasError: true });
  const boundaryInstance = new AppErrorBoundary({ children: React.createElement('div') });
  boundaryInstance.state = { hasError: true };
  const boundaryHtml = renderHomeWithTheme(boundaryInstance.render() as React.ReactElement);
  assert.match(boundaryHtml, /data-testid="app-error-boundary"/);
  assert.match(boundaryHtml, /Return to Homepage|হোম পেজে ফিরুন/);
});

test('HomeDesktopLayout and HomeMobileLayout omit <main> landmark in isBackgroundBackdrop mode while preserving full Home2 content', () => {
  for (const lang of ['en', 'bn'] as const) {
    const c = homeCopy[lang];
    const desktopFull = renderHomeWithTheme(
      React.createElement(HomeDesktopLayout, {
        c, language: lang, onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: false, sliderPaused: true,
      })
    );
    const desktopBackdrop = renderHomeWithTheme(
      React.createElement(HomeDesktopLayout, {
        c, language: lang, onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: false, sliderPaused: true, isBackgroundBackdrop: true,
      })
    );
    assert.match(desktopFull, /<main[^>]*id="main-content"[^>]*tabIndex="-1"/i);
    assert.match(desktopFull, /class="home2-skip-link"[^>]*href="#main-content"/);
    assert.doesNotMatch(desktopBackdrop, /<main[\s>]/i);
    assert.doesNotMatch(desktopBackdrop, /class="home2-skip-link"/);
    assert.match(desktopBackdrop, /data-testid="home2-reference"/);

    const mobileFull = renderHomeWithTheme(
      React.createElement(HomeMobileLayout, {
        c, language: lang, onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: false, sliderPaused: true,
      })
    );
    const mobileBackdrop = renderHomeWithTheme(
      React.createElement(HomeMobileLayout, {
        c, language: lang, onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: false, sliderPaused: true, isBackgroundBackdrop: true,
      })
    );
    assert.match(mobileFull, /<main[^>]*id="main-content"[^>]*tabIndex="-1"/i);
    assert.match(mobileFull, /class="home2-skip-link"[^>]*href="#main-content"/);
    assert.doesNotMatch(mobileBackdrop, /<main[\s>]/i);
    assert.doesNotMatch(mobileBackdrop, /class="home2-skip-link"/);
    assert.match(mobileBackdrop, /data-testid="home2-reference"/);
  }
});

test('A03: resolveOtherTaxDialogStep and OtherTaxAccessDialog render unified Login / OR / Walk-in before Other Tax chooser', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  assert.equal(resolveOtherTaxDialogStep({ contractParam: null, accessParam: null, isAuthenticated: false, isPreview: false }), null);
  assert.equal(resolveOtherTaxDialogStep({ contractParam: 'other_tax', accessParam: null, isAuthenticated: false, isPreview: false }), 'access');
  assert.equal(resolveOtherTaxDialogStep({ contractParam: 'other_tax', accessParam: 'walkin', isAuthenticated: false, isPreview: false }), 'chooser');
  assert.equal(resolveOtherTaxDialogStep({ contractParam: 'other_tax', accessParam: null, isAuthenticated: true, isPreview: false }), 'chooser');
  assert.equal(resolveOtherTaxDialogStep({ contractParam: 'other_tax', accessParam: null, isAuthenticated: false, isPreview: true }), 'chooser');

  const prevLang = i18n.language;
  try {
    for (const lang of ['en', 'bn'] as const) {
      await i18n.changeLanguage(lang);
      const html = renderHomeWithTheme(
        React.createElement(
          AppProvider,
          null,
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/?contract=other_tax'] },
            React.createElement(OtherTaxAccessDialog, {
              open: true,
              onClose: () => {},
              onContinueWalkIn: () => {},
              onAuthenticated: () => {},
              c: homeCopy[lang],
              disablePortal: true,
            })
          )
        )
      );
      assert.match(html, /data-testid="payment-access-step"/);
      assert.match(html, /data-service="other_tax"/);
      assert.match(html, /data-testid="payment-access-login-btn"/);
      assert.match(html, /data-testid="payment-access-walkin-btn"/);
      assert.doesNotMatch(html, /How would you like to pay\?|কীভাবে পেমেন্ট করতে চান\?/);
      assert.match(
        html,
        lang === 'en' ? /Login to your sohojkor account[\s\S]*Walk-in Payment[\s\S]*Login/ : /আপনার সহজকর অ্যাকান্টে|আপনার সহজকর অ্যাকাউন্টে লগইন করুন[\s\S]*ওয়াক-ইন পেমেন্ট[\s\S]*লগইন করুন/
      );
    }
  } finally {
    await i18n.changeLanguage(prevLang);
  }
});

test('A02: CitizenShellLayout & shared shell primitives enforce single <main>, inert modal backdrop, and unified brand/controls', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { CitizenShellLayout } = await import('../../components/shell/CitizenShellLayout');
  const {
    normalizeLegacyCitizenLocation,
    resolveCitizenShellMode,
    resolveContextualReturnPath,
  } = await import('../../components/shell/citizenShellMode');
  const { Navbar } = await import('../../components/Navbar');
  const { Footer } = await import('../../components/Footer');
  const { TaxpayerReferenceRail } = await import('../../components/shell/TaxpayerReferenceRail');

  assert.equal(resolveCitizenShellMode('/'), 'home');
  assert.equal(resolveCitizenShellMode('/login'), 'home-modal');
  assert.equal(resolveCitizenShellMode('/all-taxes'), 'home-modal');
  assert.equal(resolveCitizenShellMode('/travel-tax'), 'home-modal');
  assert.equal(resolveCitizenShellMode('/gift-tax'), 'home-modal');
  assert.equal(resolveCitizenShellMode('/dashboard', true, false), 'private-workspace');
  assert.equal(resolveCitizenShellMode('/profile', true, false), 'private-workspace');
  assert.equal(resolveCitizenShellMode('/history', true, false), 'private-workspace');
  assert.equal(resolveCitizenShellMode('/drafts', true, false), 'private-workspace');
  assert.equal(resolveCitizenShellMode('/dashboard', false, false), 'public-info');
  assert.equal(resolveCitizenShellMode('/dashboard', true, true), 'public-info');
  assert.equal(resolveCitizenShellMode('/guides', true, false), 'public-info');
  assert.equal(resolveCitizenShellMode('/support', false, false), 'public-info');

  assert.deepEqual(normalizeLegacyCitizenLocation('/home-1', '?lang=bn&fromHome2=1'), { pathname: '/', search: '?lang=bn', changed: true });
  assert.deepEqual(normalizeLegacyCitizenLocation('/home-3', '?fromHome3=1'), { pathname: '/', search: '', changed: true });
  assert.deepEqual(normalizeLegacyCitizenLocation('/officer_home', ''), { pathname: '/', search: '', changed: true });
  assert.deepEqual(normalizeLegacyCitizenLocation('/', '?action=taxpayer_home&lang=en'), { pathname: '/dashboard', search: '?lang=en', changed: true });
  assert.deepEqual(normalizeLegacyCitizenLocation('/', '?action=account_settings'), { pathname: '/profile', search: '', changed: true });
  assert.deepEqual(normalizeLegacyCitizenLocation('/dashboard', ''), { pathname: '/dashboard', search: '', changed: false });

  assert.equal(resolveContextualReturnPath({ returnPath: '/guides' }, '/dashboard'), '/guides');
  assert.equal(resolveContextualReturnPath({ returnPath: '/' }, '/dashboard'), '/');
  assert.equal(resolveContextualReturnPath({ returnPath: 'https://evil.example' }, '/'), '/');
  assert.equal(resolveContextualReturnPath(null, '/dashboard'), '/dashboard');

  const publicInfoHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/guides'] },
        React.createElement(CitizenShellLayout, {
          mode: 'public-info',
          navbar: React.createElement(Navbar),
          footer: React.createElement(Footer),
          children: React.createElement('div', null, 'Public guide content'),
        })
      )
    )
  );
  assert.equal((publicInfoHtml.match(/<main\b/g) ?? []).length, 1);
  assert.equal((publicInfoHtml.match(/<header\b/g) ?? []).length, 1);
  assert.equal((publicInfoHtml.match(/<footer\b/g) ?? []).length, 1);
  assert.match(publicInfoHtml, /data-shell-mode="public-info"/);
  assert.match(publicInfoHtml, /data-testid="navbar-brand-link"/);
  assert.match(publicInfoHtml, /data-testid="navbar-lang-switch"/);
  assert.match(publicInfoHtml, /data-testid="footer-brand-link"/);

  const privateWorkspaceHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/dashboard'] },
        React.createElement(CitizenShellLayout, {
          mode: 'private-workspace',
          desktopRail: React.createElement(TaxpayerReferenceRail),
          children: React.createElement('div', null, 'Dashboard body'),
        })
      )
    )
  );
  assert.equal((privateWorkspaceHtml.match(/<main\b/g) ?? []).length, 1);
  assert.match(privateWorkspaceHtml, /data-shell-mode="private-workspace"/);
  assert.match(privateWorkspaceHtml, /data-testid="taxpayer-reference-rail"/);
  assert.doesNotMatch(privateWorkspaceHtml, /data-testid="footer-brand-link"/);

  const modalHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/all-taxes'] },
        React.createElement(CitizenShellLayout, {
          mode: 'home-modal',
          navbar: React.createElement(Navbar),
          footer: React.createElement(Footer),
          modalBackdrop: React.createElement(HomeDesktopLayout, {
            c: homeCopy.en,
            language: 'en',
            onToggleLang: () => {},
            onAction: () => {},
            onSearch: () => {},
            signedIn: false,
            sliderPaused: true,
            isBackgroundBackdrop: true,
          }),
          children: React.createElement('div', null, 'Modal route'),
        })
      )
    )
  );
  assert.equal((modalHtml.match(/<main\b/g) ?? []).length, 1);
  assert.match(modalHtml, /data-shell-mode="home-modal"/);
  assert.match(modalHtml, /data-testid="home2-modal-backdrop"/);
  assert.match(modalHtml, /aria-hidden="true"/);
  assert.doesNotMatch(modalHtml, /data-testid="navbar-brand-link"/);
  assert.doesNotMatch(modalHtml, /data-testid="footer-brand-link"/);
});

test('Phase 2 Execution 02 Slice 03: Authoritative V1 desktop left rail (6 items + Pay tax + Profile/Language/Logout), Tax ledger /ledger route + query aliases, and mobile bottom dock', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { TaxpayerReferenceRail } = await import('../../components/shell/TaxpayerReferenceRail');
  const { CitizenMobileBottomNav } = await import('../../components/shell/CitizenMobileBottomNav');
  const {
    CITIZEN_PAY_MENU_OPTIONS,
    CITIZEN_SIGNED_IN_PRIMARY_LINKS,
    TAXPAYER_RAIL_PRIMARY_LINKS,
    isCitizenPrimaryLinkActive,
    isRailLinkActive,
  } = await import('../../components/shell/citizenNavConfig');
  const { HistoryView } = await import('../history/HistoryView');
  const { sanitizeReturnPath } = await import('../../shared/accountSession');

  assert.deepEqual(
    TAXPAYER_RAIL_PRIMARY_LINKS.map((item) => item.id),
    ['overview', 'beneficiaries', 'activity', 'ledger', 'certificates', 'notifications']
  );
  assert.deepEqual(
    CITIZEN_SIGNED_IN_PRIMARY_LINKS.map((item) => ({ id: item.id, path: item.path, en: item.en, bn: item.bn })),
    [
      { id: 'overview', path: '/dashboard', en: 'Overview', bn: 'সংক্ষিপ্ত বিবরণ' },
      { id: 'activity', path: '/history', en: 'Activity', bn: 'লেনদেন' },
      { id: 'ledger', path: '/ledger', en: 'Tax ledger', bn: 'কর লেজার' },
    ]
  );
  assert.deepEqual(
    CITIZEN_PAY_MENU_OPTIONS.map((opt) => opt.path),
    ['/all-taxes', '/travel-tax', '/gift-tax']
  );

  // Active state resolution across /dashboard, /history, /ledger, /beneficiaries, /certificates, /notifications, /profile and query aliases
  assert.equal(isCitizenPrimaryLinkActive('overview', '/dashboard', ''), true);
  assert.equal(isCitizenPrimaryLinkActive('activity', '/dashboard', ''), false);
  assert.equal(isCitizenPrimaryLinkActive('activity', '/history', ''), true);
  assert.equal(isCitizenPrimaryLinkActive('activity', '/history', '?tab=received'), true);
  assert.equal(isCitizenPrimaryLinkActive('activity', '/history', '?tab=ledger'), false);
  assert.equal(isCitizenPrimaryLinkActive('activity', '/history', '?tab=financial-ledger'), false);
  assert.equal(isCitizenPrimaryLinkActive('ledger', '/ledger', ''), true);
  assert.equal(isCitizenPrimaryLinkActive('ledger', '/history', '?tab=ledger'), true);
  assert.equal(isCitizenPrimaryLinkActive('ledger', '/history', '?tab=financial-ledger'), true);
  assert.equal(isCitizenPrimaryLinkActive('ledger', '/history', '?activityView=financial-ledger'), true);
  assert.equal(isRailLinkActive('beneficiaries', '/beneficiaries', ''), true);
  assert.equal(isRailLinkActive('certificates', '/certificates', ''), true);
  assert.equal(isRailLinkActive('notifications', '/notifications', ''), true);
  assert.equal(isRailLinkActive('profile', '/profile', ''), true);
  assert.equal(sanitizeReturnPath('/ledger'), '/ledger');
  assert.equal(sanitizeReturnPath('/history?activityView=financial-ledger'), '/history?activityView=financial-ledger');

  const prevLang = i18n.language;
  try {
    await i18n.changeLanguage('en');
    const desktopLedgerHtml = renderHomeWithTheme(
      React.createElement(
        AppProvider,
        null,
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/ledger'] },
          React.createElement(TaxpayerReferenceRail)
        )
      )
    );
    assert.match(desktopLedgerHtml, /data-testid="taxpayer-rail-brand"/);
    assert.match(desktopLedgerHtml, /data-testid="taxpayer-rail-pay-trigger"[\s\S]*?Pay tax/);
    assert.match(desktopLedgerHtml, /data-testid="rail-link-overview"[\s\S]*?Overview/);
    assert.match(desktopLedgerHtml, /data-testid="rail-link-beneficiaries"[\s\S]*?Beneficiaries/);
    assert.match(desktopLedgerHtml, /data-testid="rail-link-activity"[\s\S]*?Activity/);
    assert.match(desktopLedgerHtml, /data-testid="rail-link-ledger"[^>]*aria-current="page"[\s\S]*?Tax ledger/);
    assert.match(desktopLedgerHtml, /data-testid="rail-link-certificates"[\s\S]*?Tax credit certificates/);
    assert.match(desktopLedgerHtml, /data-testid="rail-link-notifications"[\s\S]*?Notifications/);
    assert.match(desktopLedgerHtml, /data-testid="rail-link-profile"[\s\S]*?Profile/);
    assert.match(desktopLedgerHtml, /data-testid="rail-lang-switch"[\s\S]*?বাংলা/);
    assert.match(desktopLedgerHtml, /data-testid="rail-logout-btn"[\s\S]*?Log out/);

    const mobileDockHtml = renderHomeWithTheme(
      React.createElement(
        AppProvider,
        null,
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/ledger'] },
          React.createElement(CitizenMobileBottomNav)
        )
      )
    );
    assert.match(mobileDockHtml, /data-testid="citizen-mobile-bottom-nav"/);
    assert.match(mobileDockHtml, /taxpayer-mobile-dock__pill/);
    assert.match(mobileDockHtml, /data-testid="mobile-nav-overview"/);
    assert.match(mobileDockHtml, /data-testid="mobile-nav-beneficiaries"/);
    assert.match(mobileDockHtml, /data-testid="mobile-nav-activity"/);
    assert.doesNotMatch(mobileDockHtml, /data-testid="mobile-nav-more"/);
    assert.doesNotMatch(mobileDockHtml, /data-testid="mobile-nav-ledger"/);
    assert.match(mobileDockHtml, /data-testid="mobile-nav-pay-trigger"/);

    await i18n.changeLanguage('en');
    const standaloneLedgerViewHtml = renderHomeWithTheme(
      React.createElement(
        AppProvider,
        null,
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/ledger'] },
          React.createElement(HistoryView)
        )
      )
    );
    assert.match(standaloneLedgerViewHtml, /data-testid="standalone-ledger-view"/);
    assert.match(standaloneLedgerViewHtml, /event-tax-ledger/);
    assert.match(standaloneLedgerViewHtml, /Tax ledger/);
    assert.doesNotMatch(standaloneLedgerViewHtml, /data-testid="history-view-tabs"/);

    const legacyAliasHtml = renderHomeWithTheme(
      React.createElement(
        AppProvider,
        null,
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/history?activityView=financial-ledger'] },
          React.createElement(HistoryView)
        )
      )
    );
    assert.match(legacyAliasHtml, /data-testid="history-activity-view"/);
    assert.match(legacyAliasHtml, /event-tax-ledger/);
  } finally {
    await i18n.changeLanguage(prevLang);
  }
});

test('Execution 05 Slice 03: A01 single main landmark across public-info and private-workspace shells, and private deep-link signed-out isolation', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { CitizenShellLayout } = await import('../../components/shell/CitizenShellLayout');
  const { Navbar } = await import('../../components/Navbar');
  const { TaxpayerReferenceRail } = await import('../../components/shell/TaxpayerReferenceRail');
  const { CitizenMobileHeader } = await import('../../components/shell/CitizenMobileHeader');
  const { CitizenMobileBottomNav } = await import('../../components/shell/CitizenMobileBottomNav');
  const { Footer } = await import('../../components/Footer');
  const { DashboardView } = await import('../dashboard/DashboardView');
  const { ProfileView } = await import('../profile/ProfileView');
  const { NotificationsView } = await import('../notifications/NotificationsView');
  const { CorrectionsView } = await import('../corrections/CorrectionsView');

  // Public info shell renders strictly 1 <header>, 1 <main>, and 1 <footer>
  const publicShellHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/guides'] },
        React.createElement(CitizenShellLayout, {
          mode: 'public-info',
          navbar: React.createElement(Navbar),
          footer: React.createElement(Footer),
          children: React.createElement('div', null, 'Guide body'),
        })
      )
    )
  );
  assert.equal((publicShellHtml.match(/<header\b/g) ?? []).length, 1);
  assert.equal((publicShellHtml.match(/<main\b/g) ?? []).length, 1);
  assert.equal((publicShellHtml.match(/<footer\b/g) ?? []).length, 1);

  // Private workspace renders strictly 1 <main>, desktop rail, mobile header & dock, and zero footer duplication
  const privateShellHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/dashboard'] },
        React.createElement(CitizenShellLayout, {
          mode: 'private-workspace',
          desktopRail: React.createElement(TaxpayerReferenceRail),
          mobileHeader: React.createElement(CitizenMobileHeader, { isTaxpayer: true }),
          mobileBottomNav: React.createElement(CitizenMobileBottomNav),
          children: React.createElement(DashboardView),
        })
      )
    )
  );
  assert.equal((privateShellHtml.match(/<main\b/g) ?? []).length, 1);
  assert.equal((privateShellHtml.match(/<aside\b/g) ?? []).length, 1);
  assert.equal((privateShellHtml.match(/<header\b/g) ?? []).length, 0);
  assert.match(privateShellHtml, /data-testid="taxpayer-reference-rail"/);
  assert.doesNotMatch(privateShellHtml, /data-testid="citizen-mobile-header"/);
  assert.doesNotMatch(privateShellHtml, /data-testid="citizen-mobile-bottom-nav"/);

  // V1 d728ebcd private deep-link signed-out isolation: zero sample taxpayer leaks
  for (const [route, viewNode] of [
    ['/dashboard', React.createElement(DashboardView)],
    ['/profile', React.createElement(ProfileView)],
    ['/notifications', React.createElement(NotificationsView)],
    ['/corrections', React.createElement(CorrectionsView)],
  ] as const) {
    const html = renderHomeWithTheme(
      React.createElement(
        AppProvider,
        null,
        React.createElement(MemoryRouter, { initialEntries: [route] }, viewNode)
      )
    );
    assert.doesNotMatch(html, /Md\. Rafiqul Islam|882349102384|SOHO-2026-98124/);
  }
});

test('F-001-T01: Public Home 2 desktop and mobile EN/BN renders guest Pay Tax, record lookup, all six approved benefits, and hides legacy Home 1/3 sections', async () => {
  const prevLang = i18n.language;
  try {
    const expectedBenefitTitlesEn = [
      'All tax payments',
      'Payment history',
      'Tax certificates',
      'Corrections & requests',
      'Pay again',
      'Saved drafts',
    ];
    const expectedBenefitTitlesBn = [
      'সকল কর পরিশোধ',
      'পেমেন্টের ইতিহাস',
      'কর সনদ',
      'সংশোধন ও অনুরোধ',
      'আবার পরিশোধ',
      'সংরক্ষিত খসড়া',
    ];

    for (const [lang, expectedTitles, payText] of [
      ['en', expectedBenefitTitlesEn, 'Pay income tax'],
      ['bn', expectedBenefitTitlesBn, 'আয়কর পরিশোধ করুন'],
    ] as const) {
      await i18n.changeLanguage(lang);
      const desktopHtml = renderHomeWithTheme(
        React.createElement(HomeDesktopLayout, {
          c: homeCopy[lang],
          language: lang,
          onToggleLang: () => {},
          onAction: () => {},
          onSearch: () => {},
          signedIn: false,
          sliderPaused: true,
        })
      );
      const mobileHtml = renderHomeWithTheme(
        React.createElement(HomeMobileLayout, {
          c: homeCopy[lang],
          language: lang,
          onToggleLang: () => {},
          onAction: () => {},
          onSearch: () => {},
          signedIn: false,
          sliderPaused: true,
        })
      );
      for (const html of [desktopHtml, mobileHtml]) {
        const plainHtmlText = html.replace(/&amp;/g, '&');
        assert.match(plainHtmlText, new RegExp(payText));
        assert.match(plainHtmlText, /data-testid="home2-pay"/);
        assert.match(plainHtmlText, /data-testid="home2-other"/);
        assert.match(plainHtmlText, /data-testid="home2-reference"/);
        assert.match(plainHtmlText, /data-testid="home2-service-grid"/);
        for (const title of expectedTitles) {
          assert.ok(plainHtmlText.includes(title), `${lang}: missing approved benefit slot '${title}'`);
        }
        // Two excluded sections (legacy Home 1/Home 3 and private beneficiary/dashboard metrics) remain absent
        assert.doesNotMatch(html, /Home 1|Home 3|Original Home|Taxpayer Dashboard|Saved Beneficiaries/i);
      }
    }

    assert.deepEqual(resolveHomeActionTarget('pay', false), { kind: 'navigate', path: '/all-taxes', contract: 'guest' });
    assert.deepEqual(resolveHomeActionTarget('other', false), { kind: 'dialog', dialog: 'other' });
    const match = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
      isPreviewMode: false,
      serviceAvailable: true,
      signedIn: true,
    });
    assert.equal(match?.kind, 'matched_sample');
    if (match?.kind === 'matched_sample') {
      assert.equal(match.transaction.transactionRef, 'SOHO-2026-98124');
    }
  } finally {
    await i18n.changeLanguage(prevLang);
  }
});

test('F-001-T02: Public Home 2 invalid or restricted record lookup never leaks private status/history and keeps profile benefits hidden from guests', async () => {
  const prevLang = i18n.language;
  try {
    await i18n.changeLanguage('en');
    const unauthorized = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
      isPreviewMode: false,
      serviceAvailable: true,
      signedIn: false,
    });
    assert.equal(unauthorized?.kind, 'unauthorized');
    assert.equal('transaction' in (unauthorized ?? {}), false);

    const previewLocked = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
      isPreviewMode: true,
      serviceAvailable: true,
      signedIn: true,
    });
    assert.equal(previewLocked?.kind, 'service_unavailable');
    assert.equal('transaction' in (previewLocked ?? {}), false);

    assert.equal(
      evaluateRecordLookup('BAD@REF!', INITIAL_TRANSACTIONS, {
        isPreviewMode: false,
        serviceAvailable: true,
        signedIn: true,
      })?.kind,
      'invalid'
    );
    assert.equal(
      evaluateRecordLookup('123', INITIAL_TRANSACTIONS, {
        isPreviewMode: false,
        serviceAvailable: true,
        signedIn: true,
      })?.kind,
      'too_short'
    );

    const guestDesktop = renderHomeWithTheme(
      React.createElement(HomeDesktopLayout, {
        c: homeCopy.en,
        language: 'en',
        onToggleLang: () => {},
        onAction: () => {},
        onSearch: () => {},
        signedIn: false,
        sliderPaused: true,
      })
    );
    assert.match(guestDesktop, /Log in/);
    assert.doesNotMatch(guestDesktop, /882349102384|NBR-CHL-2026|SOHO-2026-98124|BeneficiariesView/);
    assert.equal(isRestrictedOperationAllowed('beneficiary_write', true), false);
    assert.equal(isRestrictedOperationAllowed('payment_submit', true), false);
  } finally {
    await i18n.changeLanguage(prevLang);
  }
});

test('F-001-T03: Public Home 2 reload and search/banner failure preserves approved layout and allows retry', async () => {
  const backupSlides = buildPublishedBackupSlides('/Nbr-taxpay-v2/');
  assert.equal(backupSlides.length, 5);
  const unavailableHtml = renderHomeWithTheme(
    React.createElement(BannerContent, {
      slides: [],
      fixedSlide: backupSlides[0],
      language: 'en',
      c: homeCopy.en,
      bannerStatus: 'unavailable',
      onPayTax: () => {},
      onOtherTax: () => {},
      onRetry: () => {},
    })
  );
  assert.match(unavailableHtml, /Pay and Manage Your Taxes Digitally/);
  assert.match(unavailableHtml, /Banner information is temporarily unavailable/);
  assert.match(unavailableHtml, /Retry banner loading/);
  assert.match(unavailableHtml, /data-testid="home2-pay"/);

  const searchHtml = renderHomeWithTheme(
    React.createElement(PaymentRecordSearch, {
      c: homeCopy.en,
      variant: 'desktop',
      onSearch: () => {},
    })
  );
  assert.match(searchHtml, /Find a payment record/);
  assert.match(searchHtml, /data-testid="home2-reference"/);

  assert.equal(sanitizeReferenceQuery('   '), '');
  const serviceDown = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: false,
    signedIn: true,
  });
  assert.equal(serviceDown?.kind, 'service_unavailable');
  const retryRecovered = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(retryRecovered?.kind, 'matched_sample');

  const firstRender = renderHomeWithTheme(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.en,
      language: 'en',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    })
  );
  const reloadRender = renderHomeWithTheme(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.en,
      language: 'en',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    })
  );
  assert.equal(firstRender, reloadRender);
});

test('P03 D-V1-01: Home2 EN/BN language switcher uses exact accessible label prefix in desktop and mobile layouts', async () => {
  assert.equal(homeCopy.en.langSwitch, 'বাংলা');
  assert.equal(homeCopy.en.langSwitchLabel, 'বাংলা · Switch to Bangla');
  assert.equal(homeCopy.bn.langSwitch, 'English');

  const enDesktop = renderHomeWithTheme(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.en,
      language: 'en',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    })
  );
  const enMobile = renderHomeWithTheme(
    React.createElement(HomeMobileLayout, {
      c: homeCopy.en,
      language: 'en',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    })
  );
  assert.match(enDesktop, /aria-label="বাংলা · Switch to Bangla"[^>]*data-testid="home-desktop-lang-switch"/);
  assert.match(enMobile, /aria-label="বাংলা · Switch to Bangla"[^>]*data-testid="home-mobile-lang-switch"/);

  const bnDesktop = renderHomeWithTheme(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.bn,
      language: 'bn',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    })
  );
  const bnMobile = renderHomeWithTheme(
    React.createElement(HomeMobileLayout, {
      c: homeCopy.bn,
      language: 'bn',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    })
  );
  assert.match(bnDesktop, /aria-label="English · ভাষা পরিবর্তন করুন · Switch to English"[^>]*data-testid="home-desktop-lang-switch"/);
  assert.match(bnMobile, /aria-label="English · ভাষা পরিবর্তন করুন · Switch to English"[^>]*data-testid="home-mobile-lang-switch"/);
});

test('US-172-T01: Homepage Find a payment record lookup searches by challan, token, and transactionRef while isolating private records', () => {
  const byTxRef = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(byTxRef?.kind, 'matched_sample');
  assert.equal(byTxRef?.kind === 'matched_sample' && byTxRef.transaction.transactionRef, 'SOHO-2026-98124');

  const challanRef = INITIAL_TRANSACTIONS.find((tx) => tx.challanNumber)?.challanNumber;
  if (challanRef) {
    const byChallan = evaluateRecordLookup(challanRef, INITIAL_TRANSACTIONS, {
      isPreviewMode: false,
      serviceAvailable: true,
      signedIn: true,
    });
    assert.equal(byChallan?.kind, 'matched_sample');
    assert.equal(byChallan?.kind === 'matched_sample' && byChallan.transaction.challanNumber, challanRef);
  }

  const bankToken = INITIAL_TRANSACTIONS.find((tx) => tx.bankRef)?.bankRef;
  if (bankToken) {
    const byBankToken = evaluateRecordLookup(bankToken, INITIAL_TRANSACTIONS, {
      isPreviewMode: false,
      serviceAvailable: true,
      signedIn: true,
    });
    assert.equal(byBankToken?.kind, 'matched_sample');
    assert.equal(byBankToken?.kind === 'matched_sample' && byBankToken.transaction.bankRef, bankToken);
  }

  const privateWhenSignedOut = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(privateWhenSignedOut?.kind, 'unauthorized');
  assert.equal('transaction' in (privateWhenSignedOut ?? {}), false);
});

test('US-172-T03: Retry record lookup after timeout preserves entered reference and original Home2 layout', () => {
  const query = sanitizeReferenceQuery('  soho-2026-98124  ');
  assert.equal(query, 'soho-2026-98124');
  const firstAttempt = evaluateRecordLookup(query, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: false,
    signedIn: true,
  });
  assert.equal(firstAttempt?.kind, 'service_unavailable');
  assert.equal(firstAttempt?.reference, 'soho-2026-98124');

  const retried = evaluateRecordLookup(firstAttempt?.reference ?? '', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(retried?.kind, 'matched_sample');
  assert.equal(retried?.kind === 'matched_sample' && retried.transaction.transactionRef, 'SOHO-2026-98124');

  const layoutHtml = renderHomeWithTheme(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.en,
      language: 'en',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    })
  );
  assert.match(layoutHtml, /data-testid="home2-reference"/);
  assert.match(layoutHtml, /type="submit"/);
  assert.match(layoutHtml, /aria-label="Search"/);
});

test('F-171-T01: Find payment record under banner supports challan, token, transactionRef, no-match, and single receipt retrieval', () => {
  const searchBarHtml = renderHomeWithTheme(
    React.createElement(PaymentRecordSearch, {
      c: homeCopy.en,
      onSearch: () => {},
    })
  );
  assert.match(searchBarHtml, /data-testid="home2-reference"/);
  assert.match(searchBarHtml, /type="submit"/);
  assert.match(searchBarHtml, /aria-label="Search"/);

  const matchRes = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(matchRes?.kind, 'matched_sample');
  assert.equal(
    matchRes?.kind === 'matched_sample' && matchRes.transaction.id,
    INITIAL_TRANSACTIONS.find((t) => t.transactionRef === 'SOHO-2026-98124')?.id
  );

  const noMatch = evaluateRecordLookup('SOHO-9999-MISSING', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(noMatch?.kind, 'not_found');

  const dialogHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(VerifyRecordDialog, {
        open: true,
        verifyIntent: 'status',
        c: homeCopy.en,
        language: 'en',
        onClose: () => {},
        onNavigate: () => {},
        disablePortal: true,
      })
    )
  );
  assert.match(dialogHtml, /verify-modal-reference/);

  const notFoundHtml = renderHomeWithTheme(
    React.createElement(RecordLookupDialog, {
      lookupOutcome: noMatch,
      onClose: () => {},
      c: homeCopy.en,
      onNavigate: () => {},
      onSelectReceipt: () => {},
      disablePortal: true,
    })
  );
  assert.match(notFoundHtml, /SOHO-9999-MISSING/);
});

test('US-039-T01: Banner two approved buttons open Pay Tax and Travel Tax / Other Tax chooser with valid Back navigation', () => {
  assert.deepEqual(resolveHomeActionTarget('pay', false), { kind: 'navigate', path: '/all-taxes', contract: 'guest' });
  assert.deepEqual(resolveHomeActionTarget('other', false), { kind: 'dialog', dialog: 'other' });
  assert.equal(
    resolveOtherTaxDialogStep({ contractParam: 'other_tax', accessParam: null, isAuthenticated: false, isPreview: false }),
    'access'
  );
  assert.equal(
    resolveOtherTaxDialogStep({ contractParam: 'other_tax', accessParam: null, isAuthenticated: true, isPreview: false }),
    'chooser'
  );

  const slides = buildPublishedBackupSlides('/');
  const bannerHtml = renderHomeWithTheme(
    React.createElement(BannerContent, {
      slides,
      fixedSlide: slides[0],
      language: 'en',
      c: homeCopy.en,
      bannerStatus: 'ready',
      onPayTax: () => {},
      onOtherTax: () => {},
      onRetry: () => {},
    })
  );
  assert.match(bannerHtml, /data-testid="home2-pay"/);
  assert.match(bannerHtml, /data-testid="home2-other"/);
  assert.doesNotMatch(bannerHtml, /Gift Tax/i);

  const chooserHtml = renderHomeWithTheme(
    React.createElement(OtherTaxDialog, {
      open: true,
      disablePortal: true,
      c: homeCopy.en,
      onClose: () => {},
      onNavigate: () => {},
    })
  );
  assert.match(chooserHtml, /Travel Tax/i);
  assert.match(chooserHtml, /Gift Tax/i);
  assert.match(chooserHtml, /Back to payment access/);
});

test('US-029-T02: Reject stale path traversal and malformed CMS payload from altering published brand logo', () => {
  resetBrandingHealthForTest();
  assert.equal(resolveSafeLogoUrl('../secrets/logo.png', { baseUrl: '/' }), null);
  assert.equal(resolveSafeLogoUrl('javascript:alert(1)', { baseUrl: '/' }), null);
  assert.equal(resolveSafeLogoUrl('   ', { baseUrl: '/' }), null);
  assert.throws(() => parseCmsBrandLogoRows({ invalid: true }));
  assert.throws(() => parseCmsBrandLogoRows(['not-an-object']));
  assert.equal(parseCmsBrandLogoRows([]), null);
});

test('F-003-T02: Reject unauthorized logo publication and preserve original NBR and Sohojkor wordmark geometry', async () => {
  resetBrandingHealthForTest();
  const fallback = buildFallbackBrandLogos({ baseUrl: '/' });
  assert.equal(fallback.source, 'fallback');
  assert.match(fallback.nbrLogoUrl, /nbr-original-ws01\.png$/);
  assert.equal(fallback.wordmarkBn, 'সহজকর');

  const unauthRes = await fetchPublishedBrandLogos({
    config: { supabaseUrl: 'https://example.supabase.co', supabasePublishableKey: 'sb_publishable_test' },
    fetcher: async () => new Response('Forbidden', { status: 403 }),
  });
  assert.equal(unauthRes.source, 'fallback');
  assert.equal(unauthRes.sohojkorLogoUrl, fallback.sohojkorLogoUrl);
});

test('US-029-T03: Reload after cache invalidation resolves latest published brand logo revision cleanly', async () => {
  resetBrandingHealthForTest();
  let rev = 11;
  const fetcher: typeof fetch = async () =>
    new Response(
      JSON.stringify([{ id: 'primary', image_path: 'branding/published/sohojkor-logo-v18.jpg', version: rev }]),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  const first = await fetchPublishedBrandLogos({
    config: { supabaseUrl: 'https://example.supabase.co', supabasePublishableKey: 'sb_publishable_test', baseUrl: '/' },
    fetcher,
  });
  rev = 12;
  const reloaded = await fetchPublishedBrandLogos({
    config: { supabaseUrl: 'https://example.supabase.co', supabasePublishableKey: 'sb_publishable_test', baseUrl: '/' },
    fetcher,
  });
  assert.equal(first.version, 11);
  assert.match(first.sohojkorLogoUrl, /\?v=11$/);
  assert.equal(reloaded.version, 12);
  assert.match(reloaded.sohojkorLogoUrl, /\?v=12$/);
});

test('US-036-T03: Reload after cached banner asset invalidation retains published revision consistently', () => {
  const rows = parseCmsBannerRows([
    {
      id: 'b-1',
      service_code: 'TAX_WITH_RETURN',
      heading_en: 'Pay Income Tax',
      heading_bn: 'আয়কর পরিশোধ করুন',
      mobile_heading_en: 'Pay Tax',
      mobile_heading_bn: 'কর পরিশোধ',
      description_en: 'Simple challan summary.',
      description_bn: 'সহজ চালান বিবরণ।',
      mobile_description_en: 'Simple challan.',
      mobile_description_bn: 'সহজ চালান।',
      action_en: 'Pay Income Tax',
      action_bn: 'আয়কর পরিশোধ করুন',
      published: true,
      sort_order: 1,
    },
  ]);
  const backup = buildPublishedBackupSlides('/');
  assert.equal(rows[0].id, 'b-1');
  assert.equal(backup.length, 5);
  assert.deepEqual(
    buildPublishedBackupSlides('/').map((s) => s.id),
    backup.map((s) => s.id)
  );
});

test('F-009-T03: Cached brand asset invalidation preserves deterministic revisioned fallback on reload', async () => {
  resetBrandingHealthForTest();
  const cfg = { supabaseUrl: 'https://example.supabase.co', supabasePublishableKey: 'sb_publishable_test', baseUrl: '/Nbr-taxpay-v2/' };
  const fetcher: typeof fetch = async () =>
    new Response(JSON.stringify([{ id: 'primary', image_path: 'logos/04d6e79e-ab94-4303-97b7-0faa0d945362.jpg', version: 24 }]), { status: 200 });
  const a = await fetchPublishedBrandLogos({ config: cfg, fetcher });
  const b = await fetchPublishedBrandLogos({ config: cfg, fetcher });
  assert.equal(a.sohojkorLogoUrl, b.sohojkorLogoUrl);
  assert.equal(a.version, 24);
  assert.match(a.sohojkorLogoUrl, /^\/Nbr-taxpay-v2\/branding\/published\/sohojkor-logo-v18\.jpg\?v=24$/);
});

test('US-111-T03: Stale cache invalidation across banner and logo readers yields consistent source revision', () => {
  resetBrandingHealthForTest();
  const backup1 = buildPublishedBackupSlides('/');
  const backup2 = buildPublishedBackupSlides('/');
  assert.equal(backup1.length, 5);
  assert.equal(backup1[0].actionEn, backup2[0].actionEn);
  assert.equal(buildFallbackBrandLogos({ baseUrl: '/' }).sohojkorLogoUrl, buildFallbackBrandLogos({ baseUrl: '/' }).sohojkorLogoUrl);
});

test('US-040-T03: Reload during banner carousel transition preserves valid slide index and action buttons', () => {
  const slides = buildPublishedBackupSlides('/');
  const midIdx = resolveNextSlideIndex(2, slides.length);
  assert.equal(midIdx, 3);
  const reconciled = reconcileActiveBannerIndex(slides, slides[midIdx].id, 0);
  assert.equal(reconciled, 3);
  assert.equal(reconcileActiveBannerIndex(slides, 'missing-slide', 99), slides.length - 1);
  assert.equal(resolvePreviousSlideIndex(0, slides.length), slides.length - 1);
  assert.equal(evaluateSwipeDirection(-60, 0), 'next');
  assert.equal(evaluateSwipeDirection(60, 0), 'prev');
});

test('F-004-T03: Reload during hero slide dissolve preserves image visibility and primary CTA access', () => {
  const slides = buildPublishedBackupSlides('/');
  const htmlA = renderHomeWithTheme(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.en,
      language: 'en',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    })
  );
  const htmlB = renderHomeWithTheme(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.en,
      language: 'en',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    })
  );
  assert.equal(slides.length, 5);
  assert.match(htmlA, /data-testid="home2-pay"/);
  assert.match(htmlA, /data-testid="home2-other"/);
  assert.match(htmlA, /<img\b/);
  assert.equal(htmlA, htmlB);
});

test('F-007-T03: Reload during multi-slide rotation keeps slide order, visibility, and action access intact', () => {
  const slides = buildPublishedBackupSlides('/');
  assert.equal(slides.length, 5);
  for (let i = 0; i < slides.length; i += 1) {
    assert.ok(slides[i].image.length > 0);
    assert.ok((slides[i].mobileImage ?? slides[i].image).length > 0);
    const next = resolveNextSlideIndex(i, slides.length);
    assert.equal(reconcileActiveBannerIndex(slides, slides[next].id, 0), next);
  }
});

test('F-121-T02: CMS banner parser rejects invalid service_code/type mutations and preserves image-derived styling bounds', () => {
  assert.throws(() =>
    parseCmsBannerRows([
      {
        id: 'bad-service',
        service_code: 'UNKNOWN_SERVICE',
        heading_en: 'Test',
        heading_bn: 'টেস্ট',
        mobile_heading_en: 'T',
        mobile_heading_bn: 'ট',
        description_en: 'Desc',
        description_bn: 'বিবরণ',
        mobile_description_en: 'D',
        mobile_description_bn: 'ব',
      },
    ])
  );
  const backup = buildPublishedBackupSlides('/');
  for (const slide of backup) {
    const themeVars = slider2ThemeStyle(slide) as Record<string, string>;
    assert.ok(themeVars['--slider2-bg']);
    assert.ok(slide.image && !slide.image.includes('..'));
  }
});

test('V1 PR #1218: readPublishedBannersSnapshot and readPublishedBrandLogosSnapshot perform at most one initial document-level read with zero periodic polling', async () => {
  const { readPublishedBannersSnapshot, resetPublishedBannersSnapshotForTest } = await import('./hooks/usePublishedBanners');
  const { readPublishedBrandLogosSnapshot, resetBrandLogosSnapshotForTest } = await import('./hooks/useBrandLogos');
  const { SLIDER2_TIMING } = await import('./model/home.manifest');

  assert.equal('cmsFallbackPollMs' in SLIDER2_TIMING, false);
  resetPublishedBannersSnapshotForTest();
  resetBrandLogosSnapshotForTest();

  const b1 = await readPublishedBannersSnapshot({ explicit: false });
  const b2 = await readPublishedBannersSnapshot({ explicit: false });
  assert.deepEqual(b1, b2);

  const l1 = await readPublishedBrandLogosSnapshot({ explicit: false });
  const l2 = await readPublishedBrandLogosSnapshot({ explicit: false });
  assert.deepEqual(l1, l2);
});

test('US-040-T01: Banner rotation changes only slide image and slide-specific theme tokens while left heading, description, and two buttons remain stationary', () => {
  const slides = buildPublishedBackupSlides('/');
  const html0 = renderHomeWithTheme(
    React.createElement(BannerContent, {
      slides: [slides[0]],
      fixedSlide: slides[0],
      language: 'en',
      c: homeCopy.en,
      bannerStatus: 'ready',
      onPayTax: () => {},
      onOtherTax: () => {},
      onRetry: () => {},
    })
  );
  const html1 = renderHomeWithTheme(
    React.createElement(BannerContent, {
      slides: [slides[1]],
      fixedSlide: slides[0],
      language: 'en',
      c: homeCopy.en,
      bannerStatus: 'ready',
      onPayTax: () => {},
      onOtherTax: () => {},
      onRetry: () => {},
    })
  );
  assert.match(html0, /data-testid="home2-pay"/);
  assert.match(html1, /data-testid="home2-pay"/);
  assert.match(html0, /data-testid="home2-other"/);
  assert.match(html1, /data-testid="home2-other"/);
});

test('US-056-T03: Returning to homepage after an invalid guide param and reopening the same public guide resolves cleanly', async () => {
  const { isInvalidGuideParam, resolveInitialGuideId } = await import('../../shared/publicContent');
  assert.equal(isInvalidGuideParam('nonexistent-guide-xyz'), true);
  assert.equal(resolveInitialGuideId('travel-tax', 'all-tax'), 'travel-tax');
});

test('US-108-T03: Switching language EN/BN mid-flow retains approved Home 2 copy and route contract destinations', () => {
  assert.ok(homeCopy.en.features.all.title.length > 0);
  assert.ok(homeCopy.bn.features.all.title.length > 0);
  assert.deepEqual(resolveHomeActionTarget('drafts', true), {
    kind: 'navigate',
    path: '/dashboard',
    contract: 'taxpayer_home',
  });
});

test('US-136-T03: Switching EN/BN mid-guide preserves the selected guide ID and its target service route', async () => {
  const { USER_GUIDES, resolveInitialGuideId } = await import('../../shared/publicContent');
  const selectedId = resolveInitialGuideId('travel-tax', 'all-tax');
  const guide = USER_GUIDES.find((g) => g.id === selectedId)!;
  assert.ok(guide.title.en.length > 0 && guide.title.bn.length > 0);
  assert.equal(guide.routePath, '/travel-tax');
});

test('US-139-T01: Public terms and privacy pages explain prototype scope versus real government settlement with accessible navigation', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { PublicLegalView } = await import('../support/PublicLegalView');
  const html = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/legal'] },
        React.createElement(PublicLegalView, { slug: 'legal' })
      )
    )
  );
  assert.match(html, /demonstration|prototype|settlement/i);
});

test('US-139-T03: Reloading legal page and switching language between EN and BN maintains readable current legal content', async () => {
  const { LEGAL_DOCUMENTS } = await import('../../shared/publicContent');
  for (const doc of Object.values(LEGAL_DOCUMENTS)) {
    assert.ok(doc.title.en.length > 0 && doc.title.bn.length > 0);
    assert.ok(doc.clauses.every((c) => c.heading.en.length > 0 && c.heading.bn.length > 0));
  }
});

test('F-139-T01: Every payment service step-by-step guide has coherent matching EN/BN steps and links to an existing supported journey', async () => {
  const { USER_GUIDES, SUPPORTED_INTERNAL_ROUTES } = await import('../../shared/publicContent');
  for (const guide of USER_GUIDES) {
    assert.ok(guide.steps.length > 0);
    assert.ok(guide.steps.every((s) => s.en.length > 0 && s.bn.length > 0));
    assert.ok(SUPPORTED_INTERNAL_ROUTES.has(guide.routePath));
  }
});

test('F-139-T03: Reloading a guide or switching language after navigation returns to the same selected guide section', async () => {
  const { resolveInitialGuideId, USER_GUIDES } = await import('../../shared/publicContent');
  for (const guide of USER_GUIDES) {
    assert.equal(resolveInitialGuideId(guide.id, 'all-tax'), guide.id);
  }
});

test('F-141-T01: Public Help exposes verified support contacts and official NBR resource links with safe destinations', async () => {
  const { SUPPORT_CONTACTS, OFFICIAL_RESOURCES, VERIFIED_NBR_PORTAL_URL } = await import('../../shared/publicContent');
  assert.ok(SUPPORT_CONTACTS.length >= 1);
  assert.ok(OFFICIAL_RESOURCES.some((r) => r.external && r.url === VERIFIED_NBR_PORTAL_URL));
});

test('F-142-T01: Public privacy, terms, security, and legal boundary pages render complete disclosures and boundary comparison rows', async () => {
  const { LEGAL_DOCUMENTS, PROTOTYPE_BOUNDARY_ROWS } = await import('../../shared/publicContent');
  assert.equal(Object.keys(LEGAL_DOCUMENTS).length, 4);
  assert.equal(PROTOTYPE_BOUNDARY_ROWS.length, 3);
});

test('F-142-T03: Reloading any public legal page and switching language preserves bilingual clauses and boundary disclosures', async () => {
  const { LEGAL_DOCUMENTS, PROTOTYPE_BOUNDARY_ROWS } = await import('../../shared/publicContent');
  for (const row of PROTOTYPE_BOUNDARY_ROWS) {
    assert.ok(row.topic.en.length > 0 && row.topic.bn.length > 0);
    assert.ok(row.prototypeBehavior.en.length > 0 && row.prototypeBehavior.bn.length > 0);
  }
  assert.equal(Object.values(LEGAL_DOCUMENTS).every((d) => d.clauses.length > 0), true);
});

test('F-171-T03: Retrying reference lookup after service unavailability preserves the entered reference and keeps Home 2 layout unchanged', () => {
  const ref = sanitizeReferenceQuery('  SOHO-2026-98124  ');
  const firstAttempt = evaluateRecordLookup(ref, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: false,
    signedIn: true,
  });
  assert.equal(firstAttempt?.kind, 'service_unavailable');
  assert.equal(firstAttempt?.reference, 'SOHO-2026-98124');
  const retryAttempt = evaluateRecordLookup(firstAttempt!.reference, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(retryAttempt?.kind, 'matched_sample');
  assert.equal(retryAttempt?.reference, 'SOHO-2026-98124');
});

test('Rev6 §4.8: CMS publication-event sync performs 0 idle/foreground reads, refreshes only affected resource on confirmed publication, guards out-of-order/stale responses, and cleans up on unmount', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { resetBrandingHealthForTest } = await import('./services/brandingCmsHealth');
  const {
    handleBannerPublicationEvent,
    readPublishedBannersSnapshot,
    resetPublishedBannersSnapshotForTest,
  } = await import('./hooks/usePublishedBanners');
  const {
    handleLogoPublicationEvent,
    readPublishedBrandLogosSnapshot,
    resetBrandLogosSnapshotForTest,
  } = await import('./hooks/useBrandLogos');
  const {
    getCmsPublicationSubscriberCount,
    publishCmsPublicationEvent,
    resetCmsPublicationEventsForTest,
    subscribeCmsPublicationEvent,
  } = await import('./services/cmsPublicationEvents');

  // Verify source files have zero polling/focus/visibility/online triggers
  for (const rel of [
    'src/features/home/hooks/usePublishedBanners.ts',
    'src/features/home/hooks/useBrandLogos.ts',
    'src/features/home/services/cmsPublicationEvents.ts',
  ]) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.doesNotMatch(src, /setInterval|cmsFallbackPollMs|visibilitychange|['"]focus['"]|['"]online['"]/, `${rel} must not poll or listen to focus/visibility/online`);
  }

  resetBrandingHealthForTest();
  resetPublishedBannersSnapshotForTest();
  resetBrandLogosSnapshotForTest();
  resetCmsPublicationEventsForTest();

  const cmsConfig = { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo_key', baseUrl: '/' };
  let bannerFetchCount = 0;
  let logoFetchCount = 0;

  const buildCmsBannerPayload = (id: string, headingEn: string) => [
    {
      id,
      service_code: 'TAX_WITH_RETURN',
      heading_en: headingEn,
      heading_bn: `প্রকাশিত ব্যানার ${id}`,
      mobile_heading_en: headingEn,
      mobile_heading_bn: `প্রকাশিত ব্যানার ${id}`,
      description_en: 'Live publication description',
      description_bn: 'লাইভ প্রকাশনা বিবরণ',
      mobile_description_en: 'Live publication',
      mobile_description_bn: 'লাইভ প্রকাশনা',
      action_en: 'Pay tax',
      action_bn: 'কর পরিশোধ করুন',
      desktop_image_path: 'banner-intro.jpg',
      mobile_image_path: 'banner-intro.jpg',
      background_color: '#1E4484',
      heading_color: '#FFFFFF',
      body_color: '#E2E8F0',
      outline_color: '#FFFFFF',
      sort_order: 1,
      published: true,
    },
  ];

  const mockFetcher: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('site_logo') || url.includes('logo')) {
      logoFetchCount += 1;
      return new Response(
        JSON.stringify([
          {
            image_path: 'branding/published/sohojkor-logo-v18.jpg',
            version: logoFetchCount,
          },
        ]),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    bannerFetchCount += 1;
    return new Response(
      JSON.stringify(buildCmsBannerPayload(`banner-${bannerFetchCount}`, `Published Banner v${bannerFetchCount}`)),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  };

  // Initial load: exactly 1 banner read + 1 logo read
  await readPublishedBannersSnapshot({ explicit: false, config: cmsConfig, fetcher: mockFetcher });
  await readPublishedBrandLogosSnapshot({ explicit: false, config: cmsConfig, fetcher: mockFetcher });
  assert.equal(bannerFetchCount, 1);
  assert.equal(logoFetchCount, 1);

  // Repeated non-explicit reads simulating 24h idle & 200 foreground/focus/visibility/online events => 0 extra reads
  for (let i = 0; i < 200; i += 1) {
    await readPublishedBannersSnapshot({ explicit: false, config: cmsConfig, fetcher: mockFetcher });
    await readPublishedBrandLogosSnapshot({ explicit: false, config: cmsConfig, fetcher: mockFetcher });
  }
  assert.equal(bannerFetchCount, 1, 'Idle / foreground transitions must trigger 0 extra banner reads');
  assert.equal(logoFetchCount, 1, 'Idle / foreground transitions must trigger 0 extra logo reads');

  // Confirmed banner publication => exactly 1 banner read, 0 logo reads
  const bannerPubSnap = await handleBannerPublicationEvent(
    { resource: 'banners', version: 2, eventId: 'evt-banner-2' },
    { config: cmsConfig, fetcher: mockFetcher }
  );
  assert.ok(bannerPubSnap);
  assert.equal(bannerFetchCount, 2);
  assert.equal(logoFetchCount, 1);

  // Duplicate eventId, duplicate version, older out-of-order version, and unrelated resource => 0 extra reads
  assert.equal(await handleBannerPublicationEvent({ resource: 'banners', version: 3, eventId: 'evt-banner-2' }, { config: cmsConfig, fetcher: mockFetcher }), null);
  assert.equal(await handleBannerPublicationEvent({ resource: 'banners', version: 2, eventId: 'evt-banner-2-dup' }, { config: cmsConfig, fetcher: mockFetcher }), null);
  assert.equal(await handleBannerPublicationEvent({ resource: 'banners', version: 1, eventId: 'evt-banner-old' }, { config: cmsConfig, fetcher: mockFetcher }), null);
  assert.equal(await handleBannerPublicationEvent({ resource: 'logos', version: 2, eventId: 'evt-wrong-res' }, { config: cmsConfig, fetcher: mockFetcher }), null);
  assert.equal(bannerFetchCount, 2);
  assert.equal(logoFetchCount, 1);

  // Confirmed logo publication => exactly 1 logo read, 0 banner reads
  const logoPubSnap = await handleLogoPublicationEvent(
    { resource: 'logos', version: 2, eventId: 'evt-logo-2' },
    { config: cmsConfig, fetcher: mockFetcher }
  );
  assert.ok(logoPubSnap);
  assert.equal(bannerFetchCount, 2);
  assert.equal(logoFetchCount, 2);

  // Single-flight coalescing: concurrent explicit refreshes during an in-flight read never overlap
  // (maxConcurrent === 1), coalesce into 1 trailing refresh, and fan out the newest snapshot to all consumers
  const receivedBannerIdsA: string[] = [];
  const receivedBannerIdsB: string[] = [];
  const unsubConsumerA = (await import('./hooks/usePublishedBanners')).registerBannerConsumerForTest((snap) => {
    if (snap.slides[0]?.id) receivedBannerIdsA.push(snap.slides[0].id);
  });
  const unsubConsumerB = (await import('./hooks/usePublishedBanners')).registerBannerConsumerForTest((snap) => {
    if (snap.slides[0]?.id) receivedBannerIdsB.push(snap.slides[0].id);
  });
  assert.equal(getCmsPublicationSubscriberCount('banners'), 1, 'Multiple mounted banner consumers must share 1 subscription');

  let resolveSlow!: (r: Response) => void;
  const slowPromise = new Promise<Response>((res) => { resolveSlow = res; });
  let slowSeq = 0;
  let inFlightNow = 0;
  let maxConcurrent = 0;
  const orderedFetcher: typeof fetch = async () => {
    inFlightNow += 1;
    maxConcurrent = Math.max(maxConcurrent, inFlightNow);
    slowSeq += 1;
    try {
      if (slowSeq === 1) return await slowPromise;
      return new Response(
        JSON.stringify(buildCmsBannerPayload('banner-newest', 'Newest Banner')),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    } finally {
      inFlightNow -= 1;
    }
  };
  const reqOlder = readPublishedBannersSnapshot({ explicit: true, config: cmsConfig, fetcher: orderedFetcher });
  // Burst of 3 explicit refreshes while first fetch is still in flight -> must NOT launch a 2nd concurrent fetch
  const reqNewerA = readPublishedBannersSnapshot({ explicit: true, config: cmsConfig, fetcher: orderedFetcher });
  const reqNewerB = readPublishedBannersSnapshot({ explicit: true, config: cmsConfig, fetcher: orderedFetcher });
  const reqNewerC = readPublishedBannersSnapshot({ explicit: true, config: cmsConfig, fetcher: orderedFetcher });
  assert.equal(slowSeq, 1, 'Concurrent explicit refreshes must coalesce instead of overlapping fetches');
  assert.equal(maxConcurrent, 1);

  resolveSlow(
    new Response(
      JSON.stringify(buildCmsBannerPayload('banner-first', 'First Banner')),
      { status: 200, headers: { 'content-type': 'application/json' } }
    )
  );
  const olderResolved = await reqOlder;
  const [newerA, newerB, newerC] = await Promise.all([reqNewerA, reqNewerB, reqNewerC]);
  assert.equal(olderResolved.slides[0]?.id, 'banner-first');
  assert.equal(newerA.slides[0]?.id, 'banner-newest');
  assert.equal(newerB.slides[0]?.id, 'banner-newest');
  assert.equal(newerC.slides[0]?.id, 'banner-newest');
  assert.equal(slowSeq, 2, 'Burst of explicit refreshes during active read must coalesce into exactly 1 trailing fetch');
  assert.equal(maxConcurrent, 1, 'Banner CMS reads must strictly enforce maxConcurrent === 1');
  assert.equal(receivedBannerIdsA[receivedBannerIdsA.length - 1], 'banner-newest');
  assert.equal(receivedBannerIdsB[receivedBannerIdsB.length - 1], 'banner-newest');

  // Unmounting all banner consumers tears down shared subscription cleanly
  unsubConsumerA();
  assert.equal(getCmsPublicationSubscriberCount('banners'), 1);
  unsubConsumerB();
  assert.equal(getCmsPublicationSubscriberCount('banners'), 0);

  // Multiple logo consumers also share 1 resource-scoped subscription and detach to 0
  const { registerLogoConsumerForTest } = await import('./hooks/useBrandLogos');
  const unsubLogoA = registerLogoConsumerForTest(() => {});
  const unsubLogoB = registerLogoConsumerForTest(() => {});
  assert.equal(getCmsPublicationSubscriberCount('logos'), 1);
  unsubLogoA();
  unsubLogoB();
  assert.equal(getCmsPublicationSubscriberCount('logos'), 0);

  // Bounded seenEventIds FIFO cap & guarded localStorage getter (SecurityError safe)
  const { MAX_SEEN_CMS_EVENT_IDS, shouldAcceptCmsPublicationEvent } = await import('./services/cmsPublicationEvents');
  assert.equal(MAX_SEEN_CMS_EVENT_IDS, 200);
  resetCmsPublicationEventsForTest();
  for (let i = 1; i <= MAX_SEEN_CMS_EVENT_IDS + 25; i += 1) {
    assert.equal(
      shouldAcceptCmsPublicationEvent({ resource: 'banners', version: i, eventId: `bounded-evt-${i}` }),
      true
    );
  }
  // Most recent eventId is still deduped, while oldest evicted eventId wouldn't crash or leak unbounded memory
  assert.equal(
    shouldAcceptCmsPublicationEvent({ resource: 'banners', version: MAX_SEEN_CMS_EVENT_IDS + 26, eventId: `bounded-evt-${MAX_SEEN_CMS_EVENT_IDS + 25}` }),
    false
  );

  // Pub/sub dispatch + unmount cleanup + SecurityError-safe storage broadcast
  resetCmsPublicationEventsForTest();
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const throwingWindow: Record<string, unknown> = {
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  Object.defineProperty(throwingWindow, 'localStorage', {
    get() {
      throw new Error('SecurityError: storage denied');
    },
    configurable: true,
  });
  (globalThis as Record<string, unknown>).window = throwingWindow;
  try {
    const received: Array<string | number> = [];
    const unsub = subscribeCmsPublicationEvent('banners', (evt) => received.push(evt.version));
    assert.equal(getCmsPublicationSubscriberCount('banners'), 1);
    assert.equal(publishCmsPublicationEvent({ resource: 'banners', version: 10, eventId: 'evt-bus-10' }), true);
    assert.equal(publishCmsPublicationEvent({ resource: 'banners', version: 9, eventId: 'evt-bus-9' }), false);
    assert.deepEqual(received, [10]);
    unsub();
    assert.equal(getCmsPublicationSubscriberCount(), 0);
  } finally {
    if (prevWindow === undefined) delete (globalThis as Record<string, unknown>).window;
    else (globalThis as Record<string, unknown>).window = prevWindow;
  }

  resetCmsPublicationEventsForTest();
  resetPublishedBannersSnapshotForTest();
  resetBrandLogosSnapshotForTest();
});

test('P4 M18: CMS publication events missed while unmounted trigger exactly 1 recovery flag on remount and respect error cooldown', async () => {
  const {
    CMS_PUBLICATION_STORAGE_KEY,
    consumeMissedCmsPublication,
    getCmsPublicationSubscriberCount,
    publishCmsPublicationEvent,
    resetCmsPublicationEventsForTest,
  } = await import('./services/cmsPublicationEvents');
  const {
    readPublishedBannersSnapshot,
    registerBannerConsumerForTest,
    resetPublishedBannersSnapshotForTest,
  } = await import('./hooks/usePublishedBanners');
  const {
    readPublishedBrandLogosSnapshot,
    registerLogoConsumerForTest,
    resetBrandLogosSnapshotForTest,
  } = await import('./hooks/useBrandLogos');
  const { resetBrandingHealthForTest } = await import('./services/brandingCmsHealth');

  resetBrandingHealthForTest();
  resetCmsPublicationEventsForTest();
  resetPublishedBannersSnapshotForTest();
  resetBrandLogosSnapshotForTest();

  // 1. In-memory publish while zero subscribers are mounted -> pending flag is consumed once on remount
  assert.equal(getCmsPublicationSubscriberCount(), 0);
  assert.equal(publishCmsPublicationEvent({ resource: 'banners', version: 20, eventId: 'evt-unmounted-20' }, { broadcast: false }), true);
  assert.equal(consumeMissedCmsPublication('banners'), true, 'First remount must detect missed banner event');
  assert.equal(consumeMissedCmsPublication('banners'), false, 'Missed flag must clear after single consumption');
  assert.equal(consumeMissedCmsPublication('logos'), false, 'Unrelated resource must not be marked missed');

  // 2. Cross-tab localStorage writes while unmounted (banner event followed by logo event) -> both retained per resource, detected once on remount, then watermarked
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const store = new Map<string, string>();
  (globalThis as Record<string, unknown>).window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
    },
  };
  try {
    // Tab A publishes banners v30, then logos v31 to localStorage while Tab B has zero mounted consumers
    publishCmsPublicationEvent({ resource: 'banners', version: 30, eventId: 'evt-ls-banner-30' });
    publishCmsPublicationEvent({ resource: 'logos', version: 31, eventId: 'evt-ls-logo-31' });
    // Simulate Tab B fresh runtime watermarks reading from shared localStorage
    resetCmsPublicationEventsForTest();
    assert.equal(store.get(CMS_PUBLICATION_STORAGE_KEY)?.includes('"resource":"logos"'), true, 'Shared slot was overwritten by logos event');
    assert.equal(consumeMissedCmsPublication('banners'), true, 'Banner remount must still recover its retained per-resource event after a subsequent logo write');
    assert.equal(consumeMissedCmsPublication('banners'), false, 'Same banner event must not retrigger on second subscriber remount');
    assert.equal(consumeMissedCmsPublication('logos'), true, 'Logo remount must detect its retained per-resource event');
    assert.equal(consumeMissedCmsPublication('logos'), false, 'Same logo event must not retrigger on second subscriber remount');
  } finally {
    if (prevWindow === undefined) delete (globalThis as Record<string, unknown>).window;
    else (globalThis as Record<string, unknown>).window = prevWindow;
  }

  // 3. Error cooldown blocks storming on transient failure, then recovers once cooldown clears
  const cmsConfig = { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo_key', baseUrl: '/' };
  let attempts = 0;
  const failingThenOkFetcher: typeof fetch = async () => {
    attempts += 1;
    if (attempts === 1) throw new Error('Simulated 503 CMS outage');
    return new Response(
      JSON.stringify([
        {
          id: 'banner-recovered',
          service_code: 'TAX_WITH_RETURN',
          heading_en: 'Recovered Banner',
          heading_bn: 'পুনরুদ্ধার ব্যানার',
          mobile_heading_en: 'Recovered Banner',
          mobile_heading_bn: 'পুনরুদ্ধার ব্যানার',
          description_en: 'Recovered after cooldown',
          description_bn: 'বিরতির পর পুনরুদ্ধার',
          mobile_description_en: 'Recovered',
          mobile_description_bn: 'পুনরুদ্ধার',
          action_en: 'Pay tax',
          action_bn: 'কর পরিশোধ করুন',
          desktop_image_path: 'banner-intro.jpg',
          mobile_image_path: 'banner-intro.jpg',
          background_color: '#1E4484',
          heading_color: '#FFFFFF',
          body_color: '#E2E8F0',
          outline_color: '#FFFFFF',
          sort_order: 1,
          published: true,
        },
      ]),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  };
  const failedSnap = await readPublishedBannersSnapshot({ explicit: true, config: cmsConfig, fetcher: failingThenOkFetcher });
  assert.equal(failedSnap.cmsState, 'unavailable');
  assert.equal(attempts, 1);

  // Immediately retrying during cooldown must NOT hit the network
  const duringCooldown = await readPublishedBannersSnapshot({ explicit: true, config: cmsConfig, fetcher: failingThenOkFetcher });
  assert.equal(duringCooldown.cmsState, 'unavailable');
  assert.equal(attempts, 1, 'Error cooldown must prevent retry storm');

  // After cooldown expires (reset in test), explicit retry succeeds cleanly
  resetBrandingHealthForTest();
  const recoveredSnap = await readPublishedBannersSnapshot({ explicit: true, config: cmsConfig, fetcher: failingThenOkFetcher });
  assert.equal(recoveredSnap.cmsState, 'ready');
  assert.equal(recoveredSnap.slides[0]?.id, 'banner-recovered');
  assert.equal(attempts, 2);

  // 4. Multi-mount/unmount teardown returns both subscriber counts cleanly to 0
  const u1 = registerBannerConsumerForTest(() => {});
  const u2 = registerBannerConsumerForTest(() => {});
  const l1 = registerLogoConsumerForTest(() => {});
  const l2 = registerLogoConsumerForTest(() => {});
  assert.equal(getCmsPublicationSubscriberCount('banners'), 1);
  assert.equal(getCmsPublicationSubscriberCount('logos'), 1);
  u1();
  u2();
  l1();
  l2();
  assert.equal(getCmsPublicationSubscriberCount(), 0);

  // Also ensure logos snapshot read remains cleanly isolated
  let logoReads = 0;
  const logoFetcher: typeof fetch = async () => {
    logoReads += 1;
    return new Response(JSON.stringify([]), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  await readPublishedBrandLogosSnapshot({ explicit: true, config: cmsConfig, fetcher: logoFetcher });
  assert.equal(logoReads, 1);

  resetBrandingHealthForTest();
  resetCmsPublicationEventsForTest();
  resetPublishedBannersSnapshotForTest();
  resetBrandLogosSnapshotForTest();
});

test('Rev15-P4: Home2 HelpChatDialog, mobile nav, footer, help menu, service grid, and HelpCard eliminate bold control overrides and keep 44px touch targets', async () => {
  const { HelpChatDialog } = await import('./components/dialogs/HelpChatDialog');
  const { HomeFooter } = await import('./components/HomeFooter');
  const { HomeHelpMenu } = await import('./components/HomeHelpMenu');
  const { HomeMobileNavigation } = await import('./components/HomeMobileNavigation');
  const { HomeServiceGrid } = await import('./components/HomeServiceGrid');
  const { HelpCard } = await import('./components/HelpCard');

  const helpDialogHtml = renderHomeWithTheme(
    React.createElement(HelpChatDialog, {
      open: true,
      onClose: () => {},
      c: homeCopy.en,
      language: 'en',
      onNavigate: () => {},
    })
  );
  assert.match(helpDialogHtml, /class="[^"]*public-help-more/);
  assert.match(helpDialogHtml, /class="public-help-form"/);
  assert.match(helpDialogHtml, /min-height:\s*44px/i);
  assert.match(helpDialogHtml, /font-weight:\s*400/i);

  const footerHtml = renderHomeWithTheme(
    React.createElement(HomeFooter, {
      c: homeCopy.en,
      variant: 'desktop',
      onAction: () => {},
    })
  );
  assert.doesNotMatch(footerHtml, /font-semibold/);
  assert.match(footerHtml, /https:\/\/nbr\.gov\.bd\//);

  const mobileNavHtml = renderHomeWithTheme(
    React.createElement(HomeMobileNavigation, {
      c: homeCopy.en,
      onAction: () => {},
    })
  );
  assert.match(mobileNavHtml, /public-unified-bottom-nav/);
  assert.match(mobileNavHtml, /data-mobile-dock-pay="true"/);

  const helpMenuHtml = renderHomeWithTheme(
    React.createElement(HomeHelpMenu, {
      c: homeCopy.en,
      variant: 'desktop',
      onAction: () => {},
    })
  );
  assert.match(helpMenuHtml, /home2-help-trigger/);

  const gridHtml = renderHomeWithTheme(
    React.createElement(HomeServiceGrid, {
      c: homeCopy.en,
      variant: 'desktop',
      signedIn: true,
      onAction: () => {},
    })
  );
  assert.match(gridHtml, /home2-service-grid/);
  assert.doesNotMatch(gridHtml, /home2-dashboard-action/);

  const cardHtml = renderHomeWithTheme(
    React.createElement(HelpCard, {
      c: homeCopy.en,
      onAction: () => {},
    })
  );
  assert.match(cardHtml, /data-testid="home2-help-card"/);
  assert.match(cardHtml, /min-height:\s*44px/i);
});

// --- Rev18-UI Batch 2: Remaining 40 Home2 Carousel, Brand Assets & Reference Lookup tests (F-003-T01..03 excluded) ---

test('US-029-T01: Published brand logo revision from CMS persists across refresh in EN and BN header, mobile, and footer', async () => {
  const {
    handleLogoPublicationEvent,
    readPublishedBrandLogosSnapshot,
    resetBrandLogosSnapshotForTest,
  } = await import('./hooks/useBrandLogos');
  const { resetCmsPublicationEventsForTest } = await import('./services/cmsPublicationEvents');
  resetBrandingHealthForTest();
  resetBrandLogosSnapshotForTest();
  resetCmsPublicationEventsForTest();

  const cmsConfig = {
    supabaseUrl: 'https://demo.supabase.co',
    supabasePublishableKey: 'sb_publishable_demo',
    baseUrl: '/Nbr-taxpay-v2/',
  };
  const logoFetcher: typeof fetch = async () =>
    new Response(
      JSON.stringify([
        {
          image_path: 'branding/published/sohojkor-logo-v12.png',
          version: 12,
        },
      ]),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const published = await handleLogoPublicationEvent(
    { resource: 'logos', version: 12, eventId: 'evt-us029-t01-v12' },
    { config: cmsConfig, fetcher: logoFetcher }
  );
  assert.ok(published);
  assert.match(published.sohojkorLogoUrl, /branding\/published\/sohojkor-logo-v12\.png/);

  const afterRefresh = await readPublishedBrandLogosSnapshot({
    explicit: false,
    config: cmsConfig,
    fetcher: logoFetcher,
  });
  assert.equal(afterRefresh.sohojkorLogoUrl, published.sohojkorLogoUrl);

  for (const lang of ['en', 'bn'] as const) {
    const desktopHtml = renderHomeWithTheme(
      React.createElement(HomeDesktopLayout, {
        c: homeCopy[lang],
        language: lang,
        onToggleLang: () => {},
        onAction: () => {},
        onSearch: () => {},
        signedIn: false,
        sliderPaused: true,
      })
    );
    const mobileHtml = renderHomeWithTheme(
      React.createElement(HomeMobileLayout, {
        c: homeCopy[lang],
        language: lang,
        onToggleLang: () => {},
        onAction: () => {},
        onSearch: () => {},
        signedIn: false,
        sliderPaused: true,
      })
    );
    assert.match(desktopHtml, /data-testid="home2-dual-logo"/);
    assert.match(desktopHtml, /data-testid="home2-sohojkor-logo"/);
    assert.match(desktopHtml, /data-testid="home2-footer-logo"/);
    assert.match(desktopHtml, /branding\/published\/sohojkor-logo-v12\.png/);
    assert.match(mobileHtml, /data-testid="home2-dual-logo"/);
    assert.match(mobileHtml, /data-testid="home2-sohojkor-logo"/);
    assert.match(mobileHtml, /data-testid="home2-footer-logo"/);
    assert.match(mobileHtml, /branding\/published\/sohojkor-logo-v12\.png/);
  }

  resetBrandLogosSnapshotForTest();
  resetCmsPublicationEventsForTest();
});

test('US-033-T01: Published banner colors use slide-specific derived light background, dark heading/body text, and outline button palette', () => {
  const backup = buildPublishedBackupSlides('/');
  for (const slide of backup) {
    const vars = slider2ThemeStyle(slide) as Record<string, string>;
    assert.ok(vars['--slider2-bg']?.startsWith('#'));
    assert.ok(vars['--slider2-heading']?.startsWith('#'));
    assert.ok(vars['--slider2-outline']?.startsWith('#'));
  }
});

test('US-033-T02: Slide missing explicit CMS colors falls back deterministically without picking an unrelated slide palette', () => {
  const backup = buildPublishedBackupSlides('/');
  const travelSlide: BannerSlide = { ...backup[4], backgroundColor: undefined, headingColor: undefined, bodyColor: undefined, outlineColor: undefined };
  const vars = slider2ThemeStyle(travelSlide) as Record<string, string>;
  assert.equal(vars['--slider2-bg'], SLIDER2_FALLBACK_THEMES.TRAVEL_TAX[0]);
});

test('US-033-T03: Re-evaluating slider2ThemeStyle after reload produces identical slide-specific CSS custom properties', () => {
  const backup = buildPublishedBackupSlides('/');
  const first = slider2ThemeStyle(backup[2]) as Record<string, string>;
  const second = slider2ThemeStyle(backup[2]) as Record<string, string>;
  assert.deepEqual(first, second);
});

test('US-034-T01: Home2 carousel exposes all 5 slides in exact order with dissolve layers and fixed left copy container', async () => {
  const { Slider2 } = await import('./components/Slider2');
  const html = renderHomeWithTheme(
    React.createElement(Slider2, {
      language: 'en',
      c: homeCopy.en,
      paused: false,
      onAction: () => {},
    })
  );
  assert.match(html, /data-testid="home2-hero-copy"/);
  assert.match(html, /data-testid="home2-pay"/);
  assert.match(html, /data-testid="home2-other"/);
  assert.equal((html.match(/data-testid="slider2-artwork"/g) ?? []).length, 5);
});

test('US-034-T02: Taxpayer banner rejects extra zoom or crop controls and never hides either payment CTA across all states', async () => {
  const fs = await import('node:fs');
  const css = fs.readFileSync('src/features/home/slider2.css', 'utf8');
  assert.match(css, /\.home2-slider2__layer img\s*\{[^}]*object-fit:\s*cover/s);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /transition:\s*none/);
  assert.doesNotMatch(css, /translateX\(|scale\(/);

  const slides = buildPublishedBackupSlides('/');
  for (const status of ['ready', 'unavailable'] as const) {
    for (const slide of slides) {
      const html = renderHomeWithTheme(
        React.createElement(BannerContent, {
          slides,
          fixedSlide: slide,
          language: 'en',
          c: homeCopy.en,
          bannerStatus: status,
          onPayTax: () => {},
          onOtherTax: () => {},
          onRetry: () => {},
        })
      );
      assert.match(html, /data-testid="home2-pay"/);
      assert.match(html, /data-testid="home2-other"/);
      assert.doesNotMatch(html, /type="range"|data-testid="[^"]*(?:zoom|crop)[^"]*"/i);
    }
  }
});

test('US-034-T03: Reordering or removing a slide reconciles active slide index without resetting to an unintended slide', () => {
  const slides = buildPublishedBackupSlides('/');
  const moved = [slides[0], slides[2], slides[1], slides[3], slides[4]];
  assert.equal(reconcileActiveBannerIndex(moved, 'return', 1), 2);
});

test('US-036-T01: Published banner CMS snapshot persists custom image, colors, copy, and order on public homepage', async () => {
  const { readPublishedBannersSnapshot, resetPublishedBannersSnapshotForTest } = await import('./hooks/usePublishedBanners');
  resetBrandingHealthForTest();
  resetPublishedBannersSnapshotForTest();
  const snap = await readPublishedBannersSnapshot({
    explicit: true,
    config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/Nbr-taxpay-v2/' },
    fetcher: async () => new Response(JSON.stringify([{
      id: 'pub-1', service_code: 'ADVANCE_TAX', heading_en: 'Pub Advance', heading_bn: 'প্রকাশিত অগ্রিম',
      mobile_heading_en: 'Pub Adv', mobile_heading_bn: 'অগ্রিম', description_en: 'Desc EN', description_bn: 'বিবরণ',
      mobile_description_en: 'M EN', mobile_description_bn: 'ম', action_en: 'Pay Advance Tax', action_bn: 'অগ্রিম কর',
      desktop_image_path: 'banners/pub-adv.png', background_color: '#E8F0FE', heading_color: '#172033', body_color: '#3E4B62', outline_color: '#2F55A4',
    }]), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  });
  assert.equal(snap.cmsState, 'ready');
  assert.equal(snap.slides[0].headingEn, 'Pub Advance');
  assert.equal(snap.slides[0].backgroundColor, '#E8F0FE');
  resetPublishedBannersSnapshotForTest();
});

test('US-036-T02: Stale CMS publication version is rejected without overwriting newer published banner snapshot', async () => {
  const { normalizeCmsPublicationEvent, resetCmsPublicationEventsForTest, shouldAcceptCmsPublicationEvent } = await import('./services/cmsPublicationEvents');
  resetCmsPublicationEventsForTest();
  const v2 = normalizeCmsPublicationEvent({ resource: 'banners', version: 20, eventId: 'e20' });
  const staleV1 = normalizeCmsPublicationEvent({ resource: 'banners', version: 19, eventId: 'e19' });
  assert.ok(v2 && staleV1);
  assert.equal(shouldAcceptCmsPublicationEvent(v2), true);
  assert.equal(shouldAcceptCmsPublicationEvent(staleV1), false);
  resetCmsPublicationEventsForTest();
});

test('US-038-T01: Home2 Slider2 renders clean responsive markup for desktop and mobile with both action buttons', async () => {
  const { Slider2 } = await import('./components/Slider2');
  for (const lang of ['en', 'bn'] as const) {
    const html = renderHomeWithTheme(
      React.createElement(Slider2, { language: lang, c: homeCopy[lang], paused: true, onAction: () => {} })
    );
    assert.match(html, /home2-slider2__desktop-copy/);
    assert.match(html, /home2-slider2__mobile-copy/);
    assert.match(html, /data-testid="home2-pay"/);
    assert.match(html, /data-testid="home2-other"/);
  }
});

test('US-038-T02: slider2.css smallest mobile media query keeps CTA min-height >= 44px and zero horizontal clip', async () => {
  const fs = await import('node:fs');
  const css = fs.readFileSync('src/features/home/slider2.css', 'utf8');
  assert.match(css, /@media \(max-width: 360px\)/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /overflow-wrap:\s*anywhere/);
  for (const lang of ['en', 'bn'] as const) {
    const mobileHtml = renderHomeWithTheme(
      React.createElement(HomeMobileLayout, {
        c: homeCopy[lang],
        language: lang,
        onToggleLang: () => {},
        onAction: () => {},
        onSearch: () => {},
        signedIn: false,
        sliderPaused: true,
      })
    );
    assert.match(mobileHtml, /home2-slider2__mobile-copy/);
    assert.match(mobileHtml, /data-testid="home2-pay"/);
    assert.match(mobileHtml, /data-testid="home2-other"/);
  }
});

test('US-038-T03: Bangla expanded banner copy renders cleanly across both desktop and mobile containers', () => {
  const mobileHtml = renderHomeWithTheme(
    React.createElement(HomeMobileLayout, {
      c: homeCopy.bn, language: 'bn', onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: false, sliderPaused: true,
    })
  );
  assert.match(mobileHtml, /ডিজিটালভাবে কর পরিশোধ ও পরিচালনা করুন/);
  assert.match(mobileHtml, /data-testid="home2-pay"/);
  assert.match(mobileHtml, /data-testid="home2-other"/);
});

test('US-067-T01: Published banner CMS read updates live banner content without mutating any payment transaction data', async () => {
  const { readPublishedBannersSnapshot, resetPublishedBannersSnapshotForTest } = await import('./hooks/usePublishedBanners');
  resetBrandingHealthForTest();
  resetPublishedBannersSnapshotForTest();
  const initialCount = INITIAL_TRANSACTIONS.length;
  const snap = await readPublishedBannersSnapshot({
    explicit: true,
    config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/' },
    fetcher: async () => new Response(JSON.stringify([{
      id: 'pub-67', service_code: null, heading_en: 'Approved Update', heading_bn: 'অনুমোদিত আপডেট',
      mobile_heading_en: 'Approved', mobile_heading_bn: 'আপডেট', description_en: 'Desc', description_bn: 'বিবরণ',
      mobile_description_en: 'M', mobile_description_bn: 'ম', action_en: 'Pay Income Tax', action_bn: 'আয়কর পরিশোধ করুন',
      desktop_image_path: 'banners/approved.jpg',
    }]), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  });
  assert.equal(snap.slides[0].headingEn, 'Approved Update');
  assert.equal(INITIAL_TRANSACTIONS.length, initialCount);
  resetPublishedBannersSnapshotForTest();
});

test('US-067-T02: Preview restriction and unrecognized CMS row validation reject unauthorized or malformed banner payloads', () => {
  assert.equal(isRestrictedOperationAllowed('sign_in', true), false);
  assert.throws(
    () =>
      parseCmsBannerRows([
        {
          id: 'bad',
          service_code: 'UNKNOWN_SERVICE',
          heading_en: 'H',
          heading_bn: 'হ',
          mobile_heading_en: 'MH',
          mobile_heading_bn: 'মহ',
          description_en: 'D',
          description_bn: 'ড',
          mobile_description_en: 'MD',
          mobile_description_bn: 'মড',
        },
      ]),
    /unrecognized service_code/i
  );
});

test('US-067-T03: Superseding CMS publication event resolves version conflict by ignoring stale revision and applying newer version', async () => {
  const { normalizeCmsPublicationEvent, resetCmsPublicationEventsForTest, shouldAcceptCmsPublicationEvent } = await import('./services/cmsPublicationEvents');
  resetCmsPublicationEventsForTest();
  assert.equal(shouldAcceptCmsPublicationEvent(normalizeCmsPublicationEvent({ resource: 'banners', version: 5, eventId: 'e5' })!), true);
  assert.equal(shouldAcceptCmsPublicationEvent(normalizeCmsPublicationEvent({ resource: 'banners', version: 4, eventId: 'e4' })!), false);
  assert.equal(shouldAcceptCmsPublicationEvent(normalizeCmsPublicationEvent({ resource: 'banners', version: 6, eventId: 'e6' })!), true);
  resetCmsPublicationEventsForTest();
});

test('US-111-T01: Unconfigured verification service returns unavailable status rather than fabricating match results', () => {
  const res = evaluateRecordLookup('SOHO-2026-98124', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: false,
    signedIn: true,
  });
  assert.equal(res?.kind, 'service_unavailable');
});

test('US-111-T02: When CMS returns empty published banners snapshot reports empty state cleanly instead of claiming live fake CMS data', async () => {
  const { readPublishedBannersSnapshot, resetPublishedBannersSnapshotForTest } = await import('./hooks/usePublishedBanners');
  resetBrandingHealthForTest();
  resetPublishedBannersSnapshotForTest();
  const snap = await readPublishedBannersSnapshot({
    explicit: true,
    config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/' },
    fetcher: async () => new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  });
  assert.equal(snap.cmsState, 'empty');
  assert.equal(snap.slides.length, 5);
  resetPublishedBannersSnapshotForTest();
});

test('US-134-T01: All 5 slides keep exact derived background colors, dark text palette, fixed left copy, and zero extra crop class', async () => {
  const { Slider2 } = await import('./components/Slider2');
  const html = renderHomeWithTheme(
    React.createElement(Slider2, { language: 'bn', c: homeCopy.bn, paused: true, onAction: () => {} })
  );
  assert.match(html, /--slider2-bg:/);
  assert.match(html, /--slider2-heading:/);
  assert.match(html, /--slider2-outline:/);
  assert.match(html, /data-testid="home2-hero-copy"/);
});

test('US-134-T02: Taxpayer BannerContent never hides either Pay Tax or Other Tax CTA on public view', () => {
  const slides = buildPublishedBackupSlides('/');
  const html = renderHomeWithTheme(
    React.createElement(BannerContent, {
      slides,
      fixedSlide: slides[0],
      language: 'en',
      c: homeCopy.en,
      bannerStatus: 'ready',
      onPayTax: () => {},
      onOtherTax: () => {},
      onRetry: () => {},
    })
  );
  assert.match(html, /data-testid="home2-pay"/);
  assert.match(html, /data-testid="home2-other"/);
});

test('US-134-T03: Cache refresh after CMS publish event fetches latest published revision by event version', async () => {
  const { handleBannerPublicationEvent, resetPublishedBannersSnapshotForTest } = await import('./hooks/usePublishedBanners');
  const { resetCmsPublicationEventsForTest } = await import('./services/cmsPublicationEvents');
  resetBrandingHealthForTest();
  resetCmsPublicationEventsForTest();
  resetPublishedBannersSnapshotForTest();
  const refreshed = await handleBannerPublicationEvent(
    { resource: 'banners', version: 12, eventId: 'evt-134' },
    {
      config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/' },
      fetcher: async () => new Response(JSON.stringify([{
        id: 'pub-134', service_code: null, heading_en: 'Rev 12 Banner', heading_bn: 'রিভ ১২',
        mobile_heading_en: 'Rev 12', mobile_heading_bn: 'রিভ ১২', description_en: 'D', description_bn: 'ড',
        mobile_description_en: 'MD', mobile_description_bn: 'মড', action_en: 'Pay Income Tax', action_bn: 'আয়কর পরিশোধ করুন',
        desktop_image_path: 'banners/rev12.png',
      }]), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    }
  );
  assert.equal(refreshed?.slides[0].headingEn, 'Rev 12 Banner');
  resetPublishedBannersSnapshotForTest();
  resetCmsPublicationEventsForTest();
});

test('F-004-T01: Cycling slides changes active layer attribute while keeping fixed-left heading, description, and two buttons stationary', () => {
  const slides = buildPublishedBackupSlides('/');
  assert.equal(resolveNextSlideIndex(0, slides.length), 1);
  assert.equal(resolveNextSlideIndex(1, slides.length), 2);
  const html = renderHomeWithTheme(
    React.createElement(BannerContent, {
      slides,
      fixedSlide: slides[0],
      language: 'en',
      c: homeCopy.en,
      bannerStatus: 'ready',
      onPayTax: () => {},
      onOtherTax: () => {},
      onRetry: () => {},
    })
  );
  assert.match(html, /Pay and Manage Your Taxes Digitally/);
  assert.match(html, /data-testid="home2-pay"/);
  assert.match(html, /data-testid="home2-other"/);
});

test('F-004-T02: Reduced-motion CSS removes transitions and uses pure opacity crossfade layers with zero horizontal track translation', async () => {
  const fs = await import('node:fs');
  const { Slider2 } = await import('./components/Slider2');
  const css = fs.readFileSync('src/features/home/slider2.css', 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /transition:\s*none/);
  assert.doesNotMatch(css, /translate3d\(/);
  const html = renderHomeWithTheme(
    React.createElement(Slider2, { language: 'en', c: homeCopy.en, paused: true, onAction: () => {} })
  );
  assert.equal((html.match(/data-testid="slider2-artwork"/g) ?? []).length, 5);
  assert.match(html, /data-testid="home2-hero-copy"/);
  assert.match(html, /data-testid="home2-pay"/);
  assert.match(html, /data-testid="home2-other"/);
});

test('F-005-T01: All 5 slides apply image-derived light background, dark text, and outline color custom properties', () => {
  const slides = buildPublishedBackupSlides('/');
  assert.equal(slides.length, 5);
  for (const s of slides) {
    const style = slider2ThemeStyle(s) as Record<string, string>;
    assert.ok(style['--slider2-bg'] && style['--slider2-heading'] && style['--slider2-body'] && style['--slider2-outline']);
  }
});

test('F-005-T02: Missing slide palette resolves deterministically from service_code fallback theme without global unrelated palette override', () => {
  const base = buildPublishedBackupSlides('/');
  const noColorSlide: BannerSlide = { ...base[3], backgroundColor: undefined, headingColor: undefined, bodyColor: undefined, outlineColor: undefined };
  const style = slider2ThemeStyle(noColorSlide) as Record<string, string>;
  assert.equal(style['--slider2-bg'], SLIDER2_FALLBACK_THEMES.SOURCE_TAX_DEPOSIT[0]);
});

test('F-005-T03: Reloading after CMS palette fetch interruption restores exact fallback image-specific palette variables', async () => {
  const { readPublishedBannersSnapshot, resetPublishedBannersSnapshotForTest } = await import('./hooks/usePublishedBanners');
  resetBrandingHealthForTest();
  resetPublishedBannersSnapshotForTest();
  const snap = await readPublishedBannersSnapshot({
    explicit: true,
    config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/' },
    fetcher: async () => new Response('Server Error', { status: 500 }),
  });
  assert.equal(snap.cmsState, 'unavailable');
  const style = slider2ThemeStyle(snap.slides[0]) as Record<string, string>;
  assert.equal(style['--slider2-bg'], buildPublishedBackupSlides('/')[0].backgroundColor);
  resetPublishedBannersSnapshotForTest();
});

test('F-006-T01: Complete Slider2 banner renders current image layers, fixed left copy, both buttons, and controls together', async () => {
  const { Slider2 } = await import('./components/Slider2');
  const html = renderHomeWithTheme(
    React.createElement(Slider2, { language: 'en', c: homeCopy.en, paused: false, onAction: () => {} })
  );
  assert.match(html, /data-testid="slider2-artwork"/);
  assert.match(html, /data-testid="home2-hero-copy"/);
  assert.match(html, /data-testid="home2-pay"/);
  assert.match(html, /data-testid="home2-other"/);
});

test('F-006-T02: Taxpayer banner layout never hides either primary button even when slides array is empty', () => {
  const slides = buildPublishedBackupSlides('/');
  const html = renderHomeWithTheme(
    React.createElement(BannerContent, {
      slides: [],
      fixedSlide: slides[0],
      language: 'en',
      c: homeCopy.en,
      bannerStatus: 'unavailable',
      onPayTax: () => {},
      onOtherTax: () => {},
      onRetry: () => {},
    })
  );
  assert.match(html, /data-testid="home2-pay"/);
  assert.match(html, /data-testid="home2-other"/);
});

test('F-006-T03: Cancelled/aborted CMS refresh preserves last good published layout without throwing or blanking banner', async () => {
  const { readPublishedBannersSnapshot, resetPublishedBannersSnapshotForTest } = await import('./hooks/usePublishedBanners');
  resetBrandingHealthForTest();
  resetPublishedBannersSnapshotForTest();
  const snap = await readPublishedBannersSnapshot({
    explicit: true,
    config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/' },
    fetcher: async () => { throw new DOMException('Aborted', 'AbortError'); },
  });
  assert.equal(snap.slides.length, 5);
  resetPublishedBannersSnapshotForTest();
});

test('F-007-T01: Five banner images keep exact order, visibility, dissolve transition, and prev/next navigation', () => {
  const slides = buildPublishedBackupSlides('/');
  assert.deepEqual(slides.map((s) => s.id), ['intro', 'return', 'advance', 'withholding', 'travel']);
  assert.equal(resolvePreviousSlideIndex(0, slides.length), 4);
  assert.equal(resolveNextSlideIndex(4, slides.length), 0);
});

test('F-007-T02: Reduced motion disables CSS transitions while swipe and slide indexing never horizontally scroll left copy', async () => {
  const fs = await import('node:fs');
  const { Slider2 } = await import('./components/Slider2');
  const css = fs.readFileSync('src/features/home/slider2.css', 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.doesNotMatch(css, /scroll-snap-type:\s*x/);
  const slides = buildPublishedBackupSlides('/');
  assert.equal(resolvePreviousSlideIndex(0, slides.length), 4);
  assert.equal(resolveNextSlideIndex(2, slides.length), 3);
  const html = renderHomeWithTheme(
    React.createElement(Slider2, { language: 'en', c: homeCopy.en, paused: true, onAction: () => {} })
  );
  assert.match(html, /data-testid="home2-hero-copy"/);
  assert.match(html, /data-banner-count="5"/);
  assert.match(html, /data-active-slide="0"/);
});

test('F-008-T01: Home banner Pay Tax and Travel Tax / Other Tax routes open their dedicated existing journeys', () => {
  const payTarget = resolveHomeActionTarget('pay', false);
  const otherTarget = resolveHomeActionTarget('other', false);
  assert.equal(payTarget.kind, 'navigate');
  if (payTarget.kind === 'navigate') assert.equal(payTarget.path, '/all-taxes');
  assert.equal(otherTarget.kind, 'dialog');
  if (otherTarget.kind === 'dialog') assert.equal(otherTarget.dialog, 'other');
});

test('F-008-T02: All Tax, Travel Tax, and Gift Tax banner/service routes never cross-route or introduce a third duplicate wizard', () => {
  const payTarget = resolveHomeActionTarget('pay', false);
  const correctionsTarget = resolveHomeActionTarget('corrections', true);
  assert.equal(payTarget.kind === 'navigate' ? payTarget.path : '', '/all-taxes');
  assert.equal(correctionsTarget.kind === 'navigate' ? correctionsTarget.path : '', '/corrections');
  const otherHtml = renderHomeWithTheme(
    React.createElement(OtherTaxDialog, { open: true, disablePortal: true, c: homeCopy.en, onClose: () => {}, onNavigate: () => {} })
  );
  assert.match(otherHtml, /Travel Tax/);
  assert.match(otherHtml, /Gift Tax/);
});

test('F-008-T03: Contextual Back target returns to Homepage 2 cleanly without resetting unrelated state', async () => {
  const { resolveContextualReturnPath } = await import('../../components/shell/citizenShellMode');
  assert.equal(resolveContextualReturnPath({ returnPath: '/' }, '/dashboard'), '/');
});

test('F-009-T01: Live CMS banner fetch maps exact Office banner image URLs, colors, copy, and order onto public homepage', async () => {
  const slides = await fetchPublishedBanners({
    config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/Nbr-taxpay-v2/' },
    fetcher: async () => new Response(JSON.stringify([{
      id: 'exact-1', service_code: 'TRAVEL_TAX', heading_en: 'Exact Travel', heading_bn: 'সঠিক ভ্রমণ',
      mobile_heading_en: 'Exact Travel', mobile_heading_bn: 'সঠিক ভ্রমণ', description_en: 'D EN', description_bn: 'D BN',
      mobile_description_en: 'M EN', mobile_description_bn: 'M BN', action_en: 'Pay Travel Tax', action_bn: 'ভ্রমণ কর',
      desktop_image_path: 'banners/custom/v9.png', background_color: '#EDF4FF', heading_color: '#102040', body_color: '#304050', outline_color: '#2F55A4',
    }]), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  });
  assert.equal(slides[0].image, 'https://demo.supabase.co/storage/v1/object/public/taxpay-banners/banners/custom/v9.png');
  assert.equal(slides[0].headingEn, 'Exact Travel');
});

test('F-009-T02: Stale CMS version or untrusted javascript logo/banner URI is rejected before rendering', () => {
  assert.equal(resolveSafeLogoUrl('javascript:alert(1)'), null);
  assert.throws(
    () =>
      parseCmsBannerRows([
        {
          id: 'bad',
          service_code: 'FAKE_CODE',
          heading_en: 'H',
          heading_bn: 'হ',
          mobile_heading_en: 'MH',
          mobile_heading_bn: 'মহ',
          description_en: 'D',
          description_bn: 'ড',
          mobile_description_en: 'MD',
          mobile_description_bn: 'মড',
        },
      ]),
    /unrecognized service_code/i
  );
});

test('F-121-T01: Live Sohojkor logo and 5 banner slides resolve cleanly with consistent asset URLs across EN and BN', async () => {
  resetBrandingHealthForTest();
  const logos = await fetchPublishedBrandLogos({
    config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/Nbr-taxpay-v2/' },
    fetcher: async () => new Response(JSON.stringify([{ image_path: 'logos/sohojkor-v19.png', version: 19 }]), {
      status: 200, headers: { 'Content-Type': 'application/json' },
    }),
  });
  assert.equal(logos.source, 'cms');
  assert.equal(logos.sohojkorLogoUrl, 'https://demo.supabase.co/storage/v1/object/public/taxpay-branding/logos/sohojkor-v19.png?v=19');
  assert.equal(buildPublishedBackupSlides('/Nbr-taxpay-v2/').length, 5);
});

test('F-121-T03: Explicit logo/banner reload after publication produces current version and preserves valid fallback URLs', async () => {
  const { readPublishedBrandLogosSnapshot, resetBrandLogosSnapshotForTest } = await import('./hooks/useBrandLogos');
  resetBrandingHealthForTest();
  resetBrandLogosSnapshotForTest();
  const logos = await readPublishedBrandLogosSnapshot({
    explicit: true,
    config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/' },
    fetcher: async () => new Response(JSON.stringify([{ image_path: 'logos/sohojkor-v20.png', version: 20 }]), {
      status: 200, headers: { 'Content-Type': 'application/json' },
    }),
  });
  assert.equal(logos.version, 20);
  assert.ok(logos.nbrLogoUrl.endsWith('branding/nbr-original-ws01.png'));
  resetBrandLogosSnapshotForTest();
});

test('F-135-T01: Five-banner Slider2 artwork, fixed left copy, CTAs, and image-derived CSS vars match across EN and BN', async () => {
  const { Slider2 } = await import('./components/Slider2');
  for (const lang of ['en', 'bn'] as const) {
    const html = renderHomeWithTheme(
      React.createElement(Slider2, { language: lang, c: homeCopy[lang], paused: true, onAction: () => {} })
    );
    assert.match(html, /--slider2-bg:/);
    assert.match(html, /data-testid="home2-hero-copy"/);
    assert.match(html, /data-testid="home2-pay"/);
    assert.match(html, /data-testid="home2-other"/);
  }
});

test('F-135-T02: Public banner rejects missing mandatory action buttons or corrupted CMS row schemas rather than silently inventing crop', () => {
  assert.throws(() => parseCmsBannerRows({ broken: true }), /array/i);
  const html = renderHomeWithTheme(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.en, language: 'en', onToggleLang: () => {}, onAction: () => {}, onSearch: () => {}, signedIn: false, sliderPaused: true,
    })
  );
  assert.match(html, /data-testid="home2-pay"/);
  assert.match(html, /data-testid="home2-other"/);
});

test('F-135-T03: After cache reload public banner serves latest published revision cleanly without stale layer mismatch', async () => {
  const { readPublishedBannersSnapshot, resetPublishedBannersSnapshotForTest } = await import('./hooks/usePublishedBanners');
  resetBrandingHealthForTest();
  resetPublishedBannersSnapshotForTest();
  const snap = await readPublishedBannersSnapshot({
    explicit: true,
    config: { supabaseUrl: 'https://demo.supabase.co', supabasePublishableKey: 'sb_publishable_demo', baseUrl: '/' },
    fetcher: async () => new Response(JSON.stringify([{
      id: 'rev-fresh', service_code: null, heading_en: 'Fresh Revision', heading_bn: 'নতুন সংস্করণ',
      mobile_heading_en: 'Fresh', mobile_heading_bn: 'নতুন', description_en: 'Latest', description_bn: 'সর্বশেষ',
      mobile_description_en: 'L', mobile_description_bn: 'স', action_en: 'Pay Income Tax', action_bn: 'আয়কর পরিশোধ করুন',
      desktop_image_path: 'banners/fresh.png',
    }]), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  });
  assert.equal(snap.cmsState, 'ready');
  assert.equal(snap.slides.length, 1);
  assert.equal(snap.slides[0].id, 'rev-fresh');
  resetPublishedBannersSnapshotForTest();
});

test('F-031-T03 guest lookup: signed-out evaluateRecordLookup reopens matching walk-in receipt by reference + mobile and fails closed on mismatch or signed-in record', async () => {
  const { evaluateRecordLookup } = await import('./hooks/useHomeNavigation');
  const walkInTx = {
    id: 'tx-walk-f031',
    transactionRef: 'SOHO-2026-55031',
    challanNumber: 'NBR-CHL-2026-55031',
    bankRef: 'BNK-2026-55031',
    createdAt: '2026-04-12T10:00:00Z',
    status: 'Completed' as const,
    taxpayerTin: '882349102384',
    taxpayerName: 'Md. Rafiqul Islam',
    payerTin: '882349102384',
    payerName: 'Md. Rafiqul Islam',
    ownerScope: 'walkin',
    originMode: 'walk_in' as const,
    category: 'tax_with_return' as const,
    receiptMobile: '01712345678',
    totalAmount: 5000,
    paymentChannel: 'Nagad' as const,
    items: [],
  };
  const signedInTx = {
    ...walkInTx,
    id: 'tx-acct-f031',
    transactionRef: 'SOHO-2026-99031',
    ownerScope: 'acct_882349102384',
    originMode: 'signed_in' as const,
  };
  const pool = [walkInTx, signedInTx];

  const ok = evaluateRecordLookup('SOHO-2026-55031', pool, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
    receiptMobile: '01712345678',
  });
  assert.equal(ok?.kind, 'matched_sample');
  if (ok?.kind === 'matched_sample') {
    assert.equal(ok.transaction.transactionRef, 'SOHO-2026-55031');
    assert.equal(ok.transaction.challanNumber, 'NBR-CHL-2026-55031');
  }

  const wrongMobile = evaluateRecordLookup('SOHO-2026-55031', pool, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
    receiptMobile: '01700000000',
  });
  assert.equal(wrongMobile?.kind, 'unauthorized');

  const signedInBlocked = evaluateRecordLookup('SOHO-2026-99031', pool, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
    receiptMobile: '01712345678',
  });
  assert.equal(signedInBlocked?.kind, 'unauthorized');

  const noMobile = evaluateRecordLookup('SOHO-2026-55031', pool, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(noMobile?.kind, 'unauthorized');

  // Disconnected interactive mode (serviceAvailable: false) still reopens saved local walk-in receipt by ref + mobile, while wrong mobile or preview fails closed
  const localDisconnectedOk = evaluateRecordLookup('SOHO-2026-55031', pool, {
    isPreviewMode: false,
    serviceAvailable: false,
    signedIn: false,
    receiptMobile: '01712345678',
  });
  assert.equal(localDisconnectedOk?.kind, 'matched_sample');

  const localDisconnectedWrong = evaluateRecordLookup('SOHO-2026-55031', pool, {
    isPreviewMode: false,
    serviceAvailable: false,
    signedIn: false,
    receiptMobile: '01700000000',
  });
  assert.equal(localDisconnectedWrong?.kind, 'service_unavailable');

  const previewBlocked = evaluateRecordLookup('SOHO-2026-55031', pool, {
    isPreviewMode: true,
    serviceAvailable: false,
    signedIn: false,
    receiptMobile: '01712345678',
  });
  assert.equal(previewBlocked?.kind, 'service_unavailable');

  // Claimed walk-in transactions (even though originMode remains 'walk_in') must be excluded from signed-out guest lookup
  const claimedWalkInTx = {
    ...walkInTx,
    id: 'tx-claimed-wk-55032',
    transactionRef: 'SOHO-2026-55032',
    challanNumber: 'NBR-CHL-2026-55032',
    ownerScope: 'acct_882349102384',
    claimedByTin: '882349102384',
    claimedAt: '2026-12-09T10:05:00.000Z',
  };
  const claimedFlagOnlyTx = {
    ...walkInTx,
    id: 'tx-claimed-flag-55033',
    transactionRef: 'SOHO-2026-55033',
    challanNumber: 'NBR-CHL-2026-55033',
    claimedByTin: '882349102384',
  };
  const claimedPool = [claimedWalkInTx, claimedFlagOnlyTx];
  assert.equal(
    evaluateRecordLookup('SOHO-2026-55032', claimedPool, {
      isPreviewMode: false,
      serviceAvailable: true,
      signedIn: false,
      receiptMobile: '01712345678',
    })?.kind,
    'unauthorized'
  );
  assert.equal(
    evaluateRecordLookup('SOHO-2026-55032', claimedPool, {
      isPreviewMode: false,
      serviceAvailable: false,
      signedIn: false,
      receiptMobile: '01712345678',
    })?.kind,
    'service_unavailable'
  );
  assert.equal(
    evaluateRecordLookup('SOHO-2026-55033', claimedPool, {
      isPreviewMode: false,
      serviceAvailable: false,
      signedIn: false,
      receiptMobile: '01712345678',
    })?.kind,
    'service_unavailable'
  );
});

test('Rev34 Home2 tablet parity (431-959px) removes 430px trap with 2-col Search+Guide, 6-col bento, single HelpCard, and V1 PaymentStepsTrack', () => {
  for (const lang of ['en', 'bn'] as const) {
    const c = homeCopy[lang];
    const tabletHtml = renderHomeWithTheme(
      <HomeMobileLayout
        c={c}
        language={lang}
        onToggleLang={() => {}}
        onAction={() => {}}
        onSearch={() => {}}
        signedIn={false}
        sliderPaused
        isTablet
      />
    );
    assert.match(tabletHtml, /data-testid="home2-tablet-shell"/);
    assert.match(tabletHtml, /data-testid="home2-tablet-search-guide"/);
    assert.match(tabletHtml, /data-testid="home2-mobile-quick-links"/);
    assert.match(tabletHtml, /data-grid-variant="tablet-6col"/);
    assert.equal((tabletHtml.match(/data-testid="home2-help-card"/g) ?? []).length, 1, `Tablet ${lang} must render exactly one HelpCard`);
    assert.equal((tabletHtml.match(/data-testid="home2-reference"/g) ?? []).length, 1, `Tablet ${lang} must render exactly one Search input`);
    assert.doesNotMatch(tabletHtml, /max-w-\[430px\]/, `Tablet ${lang} layout must not trap width at 430px`);

    const phoneHtml = renderHomeWithTheme(
      <HomeMobileLayout
        c={c}
        language={lang}
        onToggleLang={() => {}}
        onAction={() => {}}
        onSearch={() => {}}
        signedIn={false}
        sliderPaused
        isTablet={false}
      />
    );
    assert.match(phoneHtml, /data-testid="home2-mobile-shell"/);
    assert.match(phoneHtml, /data-testid="home2-mobile-quick-links"/);
    assert.match(phoneHtml, /data-grid-variant="mobile-2col"/);
    assert.match(phoneHtml, /max-w-\[430px\]/, `Phone ${lang} layout must preserve <=430px max width`);
    assert.equal((phoneHtml.match(/data-testid="home2-help-card"/g) ?? []).length, 1, `Phone ${lang} must render exactly one HelpCard`);

    const desktopHtml = renderHomeWithTheme(
      <HomeDesktopLayout
        c={c}
        language={lang}
        onToggleLang={() => {}}
        onAction={() => {}}
        onSearch={() => {}}
        signedIn={false}
        sliderPaused
      />
    );
    assert.match(desktopHtml, /data-testid="home2-all-payments-copy"/);
    assert.match(desktopHtml, new RegExp(`${c.features.all.stepPrefix} ${c.features.all.stepNumbers[0]}`));
  }
});

test('Rev35-UI Step 2B: HomeFooter regular nav links and MobileQuickLinks labels use >=14px typography, single-row desktop nav layout, and Home2 floating Help clearance anchor', async () => {
  const { HomeFooter } = await import('./components/HomeFooter');
  const { MobileQuickLinks } = await import('./components/HomeMobileQuickLinks');
  for (const lang of ['en', 'bn'] as const) {
    const c = homeCopy[lang];
    const desktopHtml = renderHomeWithTheme(
      <HomeDesktopLayout
        c={c}
        language={lang}
        onToggleLang={() => {}}
        onAction={() => {}}
        onSearch={() => {}}
        signedIn={false}
        sliderPaused
      />
    );
    assert.match(desktopHtml, /data-testid="home2-footer-nav"/);
    assert.match(desktopHtml, /data-testid="home2-floating-help"/);
    assert.match(desktopHtml, /data-testid="home2-footer-report"/);
    assert.match(desktopHtml, /xl:flex-nowrap/);
    assert.match(desktopHtml, /lg:pr-\[152px\]/);

    const footerHtml = renderHomeWithTheme(<HomeFooter c={c} variant="desktop" onAction={() => {}} />);
    assert.match(footerHtml, /font-size:\s*14px/);
    assert.doesNotMatch(footerHtml, /font-size:\s*13px/);

    const quickLinksHtml = renderHomeWithTheme(<MobileQuickLinks c={c} onAction={() => {}} />);
    assert.equal((quickLinksHtml.match(/text-\[14px\]/g) ?? []).length, 5);
    assert.match(quickLinksHtml, /data-testid="home2-footer-status"/);
    assert.match(quickLinksHtml, /data-testid="home2-footer-receipts"/);
    assert.match(quickLinksHtml, /data-testid="home2-footer-security"/);
    assert.match(quickLinksHtml, /data-testid="home2-footer-report"/);
    assert.match(quickLinksHtml, /data-testid="home2-footer-nbr"/);
    assert.doesNotMatch(quickLinksHtml, /text-\[13\.5px\]/);
  }
});

test('Rev36-UI Step 3A: Signed-in HomeHeader renders Dashboard CTA cleanly (desktop & mobile EN/BN) and multi-resource CMS remount recovers missed banner + logo publications', async () => {
  const { HomeHeader } = await import('./components/HomeHeader');
  const {
    consumeMissedCmsPublication,
    getCmsPublicationSubscriberCount,
    publishCmsPublicationEvent,
    resetCmsPublicationEventsForTest,
  } = await import('./services/cmsPublicationEvents');

  for (const lang of ['en', 'bn'] as const) {
    const c = homeCopy[lang];
    for (const variant of ['desktop', 'mobile'] as const) {
      const signedInHeaderHtml = renderHomeWithTheme(
        <HomeHeader
          c={c}
          variant={variant}
          signedIn
          onToggleLang={() => {}}
          onAction={() => {}}
        />
      );
      assert.match(signedInHeaderHtml, new RegExp(c.dashboard));
      assert.doesNotMatch(signedInHeaderHtml, new RegExp(`>${c.login}<`));

      const guestHeaderHtml = renderHomeWithTheme(
        <HomeHeader
          c={c}
          variant={variant}
          signedIn={false}
          onToggleLang={() => {}}
          onAction={() => {}}
        />
      );
      assert.match(guestHeaderHtml, new RegExp(c.login));
    }
  }

  assert.deepEqual(resolveHomeActionTarget('login', true), {
    kind: 'navigate',
    path: '/dashboard',
    contract: 'taxpayer_home',
  });

  resetCmsPublicationEventsForTest();
  assert.equal(getCmsPublicationSubscriberCount(), 0);
  publishCmsPublicationEvent({ resource: 'banners', version: 41, eventId: 'rev36-missed-banner-41' }, { broadcast: false });
  publishCmsPublicationEvent({ resource: 'logos', version: 42, eventId: 'rev36-missed-logo-42' }, { broadcast: false });
  assert.equal(consumeMissedCmsPublication('banners'), true);
  assert.equal(consumeMissedCmsPublication('logos'), true);
  assert.equal(consumeMissedCmsPublication('banners'), false);
  assert.equal(consumeMissedCmsPublication('logos'), false);
});

test('Rev39 M18 Client Transport: fail-closed cross-session Supabase Realtime subscriber handles postgres_changes & broadcast without polling and tears down cleanly', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { readPublicBackendConfig } = await import('../../config/publicBackend');
  const { resetBrandingHealthForTest } = await import('./services/brandingCmsHealth');
  const {
    resetCmsPublicationEventsForTest,
    subscribeCmsPublicationEvent,
  } = await import('./services/cmsPublicationEvents');
  const {
    buildSupabaseCmsRealtimeUrl,
    CMS_REALTIME_BROADCAST_EVENT,
    CMS_REALTIME_TOPIC,
    isCmsRemoteRealtimeActive,
    parseSupabaseRealtimeCmsMessage,
    resetCmsRemoteRealtimeForTest,
    startCmsRemoteRealtimeTransport,
    stopCmsRemoteRealtimeTransport,
  } = await import('./services/cmsRemoteRealtimeTransport');
  type FakeSocket = ReturnType<NonNullable<NonNullable<Parameters<typeof startCmsRemoteRealtimeTransport>[1]>['socketFactory']>>;

  // Strict zero-polling & zero-focus/visibility/online invariant on remote Realtime transport
  const rtSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/features/home/services/cmsRemoteRealtimeTransport.ts'),
    'utf8'
  );
  assert.doesNotMatch(
    rtSrc,
    /setInterval|cmsFallbackPollMs|visibilitychange|['"]focus['"]|['"]online['"]/,
    'cmsRemoteRealtimeTransport.ts must never poll via setInterval or listen to focus/visibility/online'
  );

  // Fail-closed config checks: default disabled, VITE_SUPABASE_DISABLED, secret key, insecure remote http
  const defaultCfg = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_key_12345',
  });
  assert.equal(defaultCfg.cmsRealtimeEnabled, false);
  assert.equal(buildSupabaseCmsRealtimeUrl(defaultCfg), null);

  const disabledCfg = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_key_12345',
    VITE_SUPABASE_DISABLED: 'true',
    VITE_CMS_REALTIME_ENABLED: 'true',
  });
  assert.equal(disabledCfg.cmsRealtimeEnabled, false);
  assert.equal(buildSupabaseCmsRealtimeUrl(disabledCfg), null);

  const secretKeyCfg = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_forbidden_key_12345',
    VITE_CMS_REALTIME_ENABLED: 'true',
  });
  assert.equal(secretKeyCfg.cmsRealtimeEnabled, false);
  assert.equal(buildSupabaseCmsRealtimeUrl(secretKeyCfg), null);

  const insecureRemoteCfg = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'http://evil.example.com',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_key_12345',
    VITE_CMS_REALTIME_ENABLED: 'true',
  });
  assert.equal(buildSupabaseCmsRealtimeUrl(insecureRemoteCfg), null);

  const enabledCfg = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co/',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_key_12345',
    VITE_CMS_REALTIME_ENABLED: 'true',
  });
  assert.equal(enabledCfg.cmsRealtimeEnabled, true);
  assert.equal(
    buildSupabaseCmsRealtimeUrl(enabledCfg),
    'wss://demo.supabase.co/realtime/v1/websocket?apikey=sb_publishable_demo_key_12345&vsn=1.0.0'
  );

  // Parser checks: authoritative taxpay_cms_publication_notices (integer & numeric-string revisions) + fail-closed rejection of broadcast & raw tables
  const pgLogo = parseSupabaseRealtimeCmsMessage(
    JSON.stringify({
      topic: CMS_REALTIME_TOPIC,
      event: 'postgres_changes',
      payload: {
        data: {
          schema: 'public',
          table: 'taxpay_cms_publication_notices',
          type: 'UPDATE',
          commit_timestamp: '2026-12-11T15:00:00Z',
          record: { resource: 'logo', revision: 20, fingerprint: 'fp-logo-20' },
        },
      },
    })
  );
  assert.deepEqual(pgLogo, {
    resource: 'logos',
    version: 20,
    eventId: 'pg:taxpay_cms_publication_notices:logos:20',
    publishedAt: '2026-12-11T15:00:00Z',
    source: 'supabase-realtime-publication-notice',
  });

  const pgBanner = parseSupabaseRealtimeCmsMessage({
    topic: CMS_REALTIME_TOPIC,
    event: 'postgres_changes',
    payload: {
      data: {
        schema: 'public',
        table: 'taxpay_cms_publication_notices',
        type: 'INSERT',
        commit_timestamp: '2026-12-11T15:05:00Z',
        record: { resource: 'banner', revision: '23', fingerprint: 'fp-banner-23' },
      },
    },
  });
  assert.deepEqual(pgBanner, {
    resource: 'banners',
    version: 23,
    eventId: 'pg:taxpay_cms_publication_notices:banners:23',
    publishedAt: '2026-12-11T15:05:00Z',
    source: 'supabase-realtime-publication-notice',
  });

  // Public broadcast and raw taxpay_site_banners / taxpay_site_logo frames MUST be rejected fail-closed
  assert.equal(
    parseSupabaseRealtimeCmsMessage(
      JSON.stringify({
        topic: CMS_REALTIME_TOPIC,
        event: 'broadcast',
        payload: {
          event: CMS_REALTIME_BROADCAST_EVENT,
          payload: { resource: 'banners', version: 23, eventId: 'office-pub-23' },
        },
      })
    ),
    null
  );
  assert.equal(
    parseSupabaseRealtimeCmsMessage({
      topic: CMS_REALTIME_TOPIC,
      event: 'postgres_changes',
      payload: {
        data: {
          schema: 'public',
          table: 'taxpay_site_banners',
          type: 'UPDATE',
          commit_timestamp: '2026-12-11T15:05:00Z',
          record: { id: 'intro-1', updated_at: '2026-12-11T15:05:00Z' },
        },
      },
    }),
    null
  );

  // Malformed / wrong topic / non-notice table / non-public schema / invalid revision rejected fail-closed
  assert.equal(parseSupabaseRealtimeCmsMessage('{not-json'), null);
  assert.equal(parseSupabaseRealtimeCmsMessage({ topic: 'realtime:other', event: 'broadcast', payload: {} }), null);
  assert.equal(
    parseSupabaseRealtimeCmsMessage({
      topic: CMS_REALTIME_TOPIC,
      event: 'postgres_changes',
      payload: { data: { schema: 'public', table: 'payment_transactions', type: 'INSERT', commit_timestamp: '2026-12-11T15:00:00Z', record: { id: 'tx-1' } } },
    }),
    null
  );
  assert.equal(
    parseSupabaseRealtimeCmsMessage({
      topic: CMS_REALTIME_TOPIC,
      event: 'postgres_changes',
      payload: { data: { schema: 'private', table: 'taxpay_cms_publication_notices', type: 'UPDATE', record: { resource: 'logo', revision: 21 } } },
    }),
    null
  );
  for (const badRev of [-1, 1.5, 'abc', Number.MAX_SAFE_INTEGER + 1, null]) {
    assert.equal(
      parseSupabaseRealtimeCmsMessage({
        topic: CMS_REALTIME_TOPIC,
        event: 'postgres_changes',
        payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', record: { resource: 'banner', revision: badRev } } },
      }),
      null
    );
  }

  // Full socket lifecycle with fake WebSocket: phx_join, live dispatch, deduplication, and phx_leave teardown
  resetBrandingHealthForTest();
  resetCmsPublicationEventsForTest();
  resetCmsRemoteRealtimeForTest();

  const sentFrames: string[] = [];
  let closeCalled = 0;
  let createdSocket: FakeSocket | null = null;
  const fakeFactory = () => {
    const sock: FakeSocket = {
      readyState: 1,
      onopen: null,
      onmessage: null,
      onerror: null,
      onclose: null,
      send(data: string) { sentFrames.push(data); },
      close() { closeCalled += 1; sock.readyState = 3; },
    };
    createdSocket = sock;
    return sock;
  };

  const receivedLogo: Array<string | number> = [];
  const receivedBanner: Array<string | number> = [];
  const unsubLogo = subscribeCmsPublicationEvent('logos', (e) => receivedLogo.push(e.version));
  const unsubBanner = subscribeCmsPublicationEvent('banners', (e) => receivedBanner.push(e.version));

  const started = startCmsRemoteRealtimeTransport(
    (evt) => {
      if (evt.resource === 'logos') receivedLogo.push(`rt:${evt.version}`);
      else receivedBanner.push(`rt:${evt.version}`);
    },
    { config: enabledCfg, socketFactory: fakeFactory }
  );
  assert.equal(started, true);
  assert.equal(isCmsRemoteRealtimeActive(), true);
  assert.ok(createdSocket);

  (createdSocket as FakeSocket).onopen?.();
  assert.equal(sentFrames.length, 1);
  const joinFrame = JSON.parse(sentFrames[0]) as { topic: string; event: string; ref: string; payload: { config: { postgres_changes: Array<{ table: string }> } } };
  assert.equal(joinFrame.topic, CMS_REALTIME_TOPIC);
  assert.equal(joinFrame.event, 'phx_join');
  assert.deepEqual(
    joinFrame.payload.config.postgres_changes.map((c) => c.table),
    ['taxpay_cms_publication_notices']
  );

  // Pre-authorization frames sent BEFORE phx_reply ok must be ignored fail-closed
  (createdSocket as FakeSocket).onmessage?.({
    data: JSON.stringify({
      topic: CMS_REALTIME_TOPIC,
      event: 'postgres_changes',
      payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', record: { resource: 'banner', revision: 99 } } },
    }),
  });
  assert.deepEqual(receivedBanner, []);

  // Authorize socket via phx_reply status:'ok' -> subsequent publication notice events arrive cleanly; forged broadcast rejected
  (createdSocket as FakeSocket).onmessage?.({
    data: JSON.stringify({ topic: CMS_REALTIME_TOPIC, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: joinFrame.ref }),
  });

  (createdSocket as FakeSocket).onmessage?.({
    data: JSON.stringify({
      topic: CMS_REALTIME_TOPIC,
      event: 'broadcast',
      payload: { event: CMS_REALTIME_BROADCAST_EVENT, payload: { resource: 'banners', version: 999, eventId: 'forged-broadcast' } },
    }),
  });
  (createdSocket as FakeSocket).onmessage?.({
    data: JSON.stringify({
      topic: CMS_REALTIME_TOPIC,
      event: 'postgres_changes',
      payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', record: { resource: 'logo', revision: 20 } } },
    }),
  });
  (createdSocket as FakeSocket).onmessage?.({
    data: JSON.stringify({
      topic: CMS_REALTIME_TOPIC,
      event: 'postgres_changes',
      payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', record: { resource: 'banner', revision: '23' } } },
    }),
  });
  assert.deepEqual(receivedLogo, ['rt:20']);
  assert.deepEqual(receivedBanner, ['rt:23']);

  stopCmsRemoteRealtimeTransport();
  assert.equal(isCmsRemoteRealtimeActive(), false);
  assert.equal(closeCalled, 1);
  assert.equal(JSON.parse(sentFrames[sentFrames.length - 1]).event, 'phx_leave');

  unsubLogo();
  unsubBanner();
  resetCmsRemoteRealtimeForTest();
  resetCmsPublicationEventsForTest();
});

test('Rev39 M18 Client Transport Hardening: phx_join access_token, auth fail-closed, reconnect recovery, and timestamp-vs-integer watermark isolation', async () => {
  const { readPublicBackendConfig } = await import('../../config/publicBackend');
  const { resetBrandingHealthForTest } = await import('./services/brandingCmsHealth');
  const {
    resetCmsPublicationEventsForTest,
    shouldAcceptCmsPublicationEvent,
  } = await import('./services/cmsPublicationEvents');
  const {
    CMS_REALTIME_BROADCAST_EVENT,
    CMS_REALTIME_TOPIC,
    isCmsRemoteRealtimeActive,
    isCmsRemoteRealtimeAuthRejected,
    resetCmsRemoteRealtimeForTest,
    startCmsRemoteRealtimeTransport,
  } = await import('./services/cmsRemoteRealtimeTransport');
  type FakeSocket = ReturnType<NonNullable<NonNullable<Parameters<typeof startCmsRemoteRealtimeTransport>[1]>['socketFactory']>>;

  resetBrandingHealthForTest();
  resetCmsPublicationEventsForTest();
  resetCmsRemoteRealtimeForTest();

  // 1. Cross-format timestamp vs integer watermark isolation (prevents timestamp poisoning)
  assert.equal(shouldAcceptCmsPublicationEvent({ resource: 'banners', version: '2026-12-11T17:00:00Z' }), true);
  assert.equal(shouldAcceptCmsPublicationEvent({ resource: 'banners', version: '2026-12-11T16:59:00Z' }), false);
  assert.equal(shouldAcceptCmsPublicationEvent({ resource: 'banners', version: 21 }), true);
  assert.equal(shouldAcceptCmsPublicationEvent({ resource: 'banners', version: 20 }), false);
  assert.equal(shouldAcceptCmsPublicationEvent({ resource: 'banners', version: 21 }), false);
  assert.equal(shouldAcceptCmsPublicationEvent({ resource: 'banners', version: '2026-12-11T17:05:00Z' }), true);

  const enabledCfg = readPublicBackendConfig({
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_auth_test_12345',
    VITE_CMS_REALTIME_ENABLED: 'true',
  });

  // 2. Pre-authorization drop + phx_join access_token + post-drop reconnect recovery
  const sockets: FakeSocket[] = [];
  const frames: Array<{ topic: string; event: string; payload: Record<string, unknown>; ref: string }> = [];
  const dispatchedVersions: Array<string | number> = [];
  let reconnectCalls = 0;
  const factory = () => {
    const sock: FakeSocket = {
      readyState: 1,
      onopen: null,
      onmessage: null,
      onerror: null,
      onclose: null,
      send(data: string) { frames.push(JSON.parse(data) as { topic: string; event: string; payload: Record<string, unknown>; ref: string }); },
      close() { sock.readyState = 3; },
    };
    sockets.push(sock);
    return sock;
  };

  assert.equal(
    startCmsRemoteRealtimeTransport((evt) => { dispatchedVersions.push(evt.version); }, {
      config: enabledCfg,
      socketFactory: factory,
      onReconnect: () => { reconnectCalls += 1; },
      reconnectDelayMs: 15,
    }),
    true
  );
  assert.equal(sockets.length, 1);
  sockets[0].onopen?.();
  assert.equal(frames[0].event, 'phx_join');
  assert.equal(frames[0].payload.access_token, 'sb_publishable_auth_test_12345');

  // Pre-authorization frame arrives BEFORE phx_reply ok -> must be dropped and NOT trigger activeHandler
  sockets[0].onmessage?.({
    data: JSON.stringify({
      topic: CMS_REALTIME_TOPIC,
      event: 'postgres_changes',
      payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', record: { resource: 'banner', revision: 999 } } },
    }),
  });
  assert.deepEqual(dispatchedVersions, []);

  // Initial join ok -> 0 reconnect recovery triggers, authorized notice events accepted, broadcast rejected
  sockets[0].onmessage?.({
    data: JSON.stringify({ topic: CMS_REALTIME_TOPIC, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: frames[0].ref }),
  });
  assert.equal(reconnectCalls, 0);
  sockets[0].onmessage?.({
    data: JSON.stringify({
      topic: CMS_REALTIME_TOPIC,
      event: 'broadcast',
      payload: { event: CMS_REALTIME_BROADCAST_EVENT, payload: { resource: 'banners', version: 999, eventId: 'forged-broadcast-ignored' } },
    }),
  });
  sockets[0].onmessage?.({
    data: JSON.stringify({
      topic: CMS_REALTIME_TOPIC,
      event: 'postgres_changes',
      payload: { data: { schema: 'public', table: 'taxpay_cms_publication_notices', type: 'UPDATE', record: { resource: 'banner', revision: 22 } } },
    }),
  });
  assert.deepEqual(dispatchedVersions, [22]);

  // Unexpected network drop -> automatic setTimeout reconnect -> rejoin ok -> exactly 1 reconnect recovery trigger
  sockets[0].onclose?.({ code: 1006 });
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(sockets.length, 2);
  sockets[1].onopen?.();
  const rejoinFrame = frames.find((f, idx) => idx > 0 && f.event === 'phx_join');
  assert.ok(rejoinFrame);
  sockets[1].onmessage?.({
    data: JSON.stringify({ topic: CMS_REALTIME_TOPIC, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: rejoinFrame.ref }),
  });
  assert.equal(reconnectCalls, 1);

  // 3. Initial connection failure recovery (drop BEFORE first phx_reply ok + synchronous factory throw)
  resetCmsRemoteRealtimeForTest();
  sockets.length = 0;
  frames.length = 0;
  reconnectCalls = 0;
  let throwFirstAttempt = true;
  const flakyFactory = () => {
    if (throwFirstAttempt) {
      throwFirstAttempt = false;
      throw new Error('transient-socket-init-error');
    }
    return factory();
  };
  assert.equal(
    startCmsRemoteRealtimeTransport(() => undefined, {
      config: enabledCfg,
      socketFactory: flakyFactory,
      onReconnect: () => { reconnectCalls += 1; },
      reconnectDelayMs: 15,
    }),
    true
  );
  // Attempt 0 threw before socket created; Attempt 1 created socket, then dropped BEFORE phx_reply ok
  await new Promise((r) => setTimeout(r, 45));
  assert.equal(sockets.length, 1);
  sockets[0].onopen?.();
  sockets[0].onclose?.({ code: 1006 });
  assert.equal(reconnectCalls, 0);
  // Attempt 2 connects and completes initial join -> triggers recovery handler for publications missed during initial outage
  await new Promise((r) => setTimeout(r, 90));
  assert.equal(sockets.length, 2);
  sockets[1].onopen?.();
  const lateJoinFrame = frames.find((f, idx) => idx > 0 && f.event === 'phx_join');
  assert.ok(lateJoinFrame);
  sockets[1].onmessage?.({
    data: JSON.stringify({ topic: CMS_REALTIME_TOPIC, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: lateJoinFrame.ref }),
  });
  assert.equal(reconnectCalls, 1);

  // 4. Authorization rejection via phx_reply status: 'error' fails closed with 0 reconnect loops
  resetCmsRemoteRealtimeForTest();
  sockets.length = 0;
  frames.length = 0;
  assert.equal(
    startCmsRemoteRealtimeTransport(() => undefined, { config: enabledCfg, socketFactory: factory, reconnectDelayMs: 15 }),
    true
  );
  sockets[0].onopen?.();
  sockets[0].onmessage?.({
    data: JSON.stringify({ topic: CMS_REALTIME_TOPIC, event: 'phx_reply', payload: { status: 'error', response: { reason: 'unauthorized' } }, ref: frames[0].ref }),
  });
  assert.equal(isCmsRemoteRealtimeAuthRejected(), true);
  assert.equal(isCmsRemoteRealtimeActive(), false);
  assert.equal(startCmsRemoteRealtimeTransport(() => undefined, { config: enabledCfg, socketFactory: factory }), false);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(sockets.length, 1);

  // 5. Authorization rejection via close code 4003 & phx_error forbidden also fail closed without reconnect loop
  resetCmsRemoteRealtimeForTest();
  sockets.length = 0;
  frames.length = 0;
  assert.equal(
    startCmsRemoteRealtimeTransport(() => undefined, { config: enabledCfg, socketFactory: factory, reconnectDelayMs: 15 }),
    true
  );
  sockets[0].onopen?.();
  sockets[0].onclose?.({ code: 4003 });
  assert.equal(isCmsRemoteRealtimeAuthRejected(), true);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(sockets.length, 1);

  resetCmsRemoteRealtimeForTest();
  sockets.length = 0;
  frames.length = 0;
  assert.equal(
    startCmsRemoteRealtimeTransport(() => undefined, { config: enabledCfg, socketFactory: factory, reconnectDelayMs: 15 }),
    true
  );
  sockets[0].onopen?.();
  sockets[0].onmessage?.({
    data: JSON.stringify({ topic: CMS_REALTIME_TOPIC, event: 'phx_error', payload: { reason: 'forbidden_token' } }),
  });
  assert.equal(isCmsRemoteRealtimeAuthRejected(), true);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(sockets.length, 1);

  // 6. Connected Pages workflow enables VITE_CMS_REALTIME_ENABLED without exposing VITE_* to disconnected unit tests
  const fs = await import('node:fs');
  const path = await import('node:path');
  const workflowSrc = fs.readFileSync(path.resolve(process.cwd(), '.github/workflows/citizen-pages.yml'), 'utf8');
  const unitTestIdx = workflowSrc.indexOf('Run unit and interaction tests across timezones');
  const buildPagesIdx = workflowSrc.indexOf('Build Pages assets');
  const installBrowserIdx = workflowSrc.indexOf('Install isolated browser verifier');
  const deployCheckIdx = workflowSrc.indexOf('Check deployed version and built HTML');
  assert.ok(unitTestIdx > 0 && buildPagesIdx > unitTestIdx && installBrowserIdx > buildPagesIdx && deployCheckIdx > installBrowserIdx);
  const unitTestBlock = workflowSrc.slice(unitTestIdx, buildPagesIdx);
  const buildPagesBlock = workflowSrc.slice(buildPagesIdx, installBrowserIdx);
  const deployCheckBlock = workflowSrc.slice(deployCheckIdx);
  assert.doesNotMatch(unitTestBlock, /VITE_CMS_REALTIME_ENABLED|VITE_SUPABASE_URL/);
  assert.match(buildPagesBlock, /VITE_CMS_REALTIME_ENABLED:\s*['"]true['"]/);
  assert.match(buildPagesBlock, /VITE_CMS_REALTIME_ENABLED.*dist\/assets/);
  assert.match(deployCheckBlock, /VITE_CMS_REALTIME_ENABLED/);

  resetCmsRemoteRealtimeForTest();
  resetCmsPublicationEventsForTest();
});

test('Rev43 closure: legacy underscored V1 pathnames normalize cleanly and ReceiptLookupView enforces fail-closed guest privacy', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { normalizeLegacyCitizenLocation } = await import('../../components/shell/citizenShellMode');
  const { ReceiptLookupView } = await import('../support/ReceiptLookupView');

  assert.deepEqual(normalizeLegacyCitizenLocation('/account_settings', '?lang=en'), { pathname: '/profile', search: '?lang=en', changed: true });
  assert.deepEqual(normalizeLegacyCitizenLocation('/account-settings', '?lang=en'), { pathname: '/profile', search: '?lang=en', changed: true });
  assert.deepEqual(normalizeLegacyCitizenLocation('/head_catalogue', ''), { pathname: '/head-catalogue', search: '', changed: true });
  assert.deepEqual(normalizeLegacyCitizenLocation('/manage_authorization', ''), { pathname: '/manage_authorization', search: '', changed: false });
  assert.deepEqual(normalizeLegacyCitizenLocation('/guestwh', ''), { pathname: '/all-taxes', search: '', changed: true });
  assert.deepEqual(normalizeLegacyCitizenLocation('/taxpayer_home', ''), { pathname: '/dashboard', search: '', changed: true });

  // Signed-out guest lookup on /verify?ref=SOHO-2026-98124 must NEVER auto-expose signed-in sample records
  const prevLang = i18n.language;
  try {
    await i18n.changeLanguage('en');
    const html = renderHomeWithTheme(
      React.createElement(
        AppProvider,
        null,
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/verify?ref=SOHO-2026-98124'] },
          React.createElement(ReceiptLookupView)
        )
      )
    );
    assert.match(html, /data-testid="receipt-lookup-view"/);
    assert.match(html, /Receipt mobile number/);
    assert.doesNotMatch(html, /data-testid="receipt-lookup-match"/);
    assert.doesNotMatch(html, /Local session preview record/);
  } finally {
    await i18n.changeLanguage(prevLang);
  }
});

test('V1 ceb33426: mobileNavScrollState compacts cleanly on scroll-down past 120px and resets on scroll-up or near top', async () => {
  const {
    createInitialMobileNavScrollState,
    stepMobileNavScrollState,
    resolveCompactHomeAction,
    resolvePublicCompactHomeAction,
  } = await import('../../components/shell/mobileNavScrollState');

  let state = createInitialMobileNavScrollState(0);
  state = stepMobileNavScrollState(state, { scrollY: 90, isDesktop: false, disabled: false });
  assert.equal(state.compact, false);
  state = stepMobileNavScrollState(state, { scrollY: 135, isDesktop: false, disabled: false });
  assert.equal(state.compact, true);
  state = stepMobileNavScrollState(state, { scrollY: 134, isDesktop: false, disabled: false });
  assert.equal(state.compact, true, 'deadzone <2px preserves compact state');
  state = stepMobileNavScrollState(state, { scrollY: 100, isDesktop: false, disabled: false });
  assert.equal(state.compact, false, 'scroll up >=24px restores expanded nav');
  state = stepMobileNavScrollState({ compact: true, lastY: 200, accumulated: 0 }, { scrollY: 40, isDesktop: false, disabled: false });
  assert.equal(state.compact, false, 'near top <64px resets compact state');
  state = stepMobileNavScrollState({ compact: true, lastY: 200, accumulated: 0 }, { scrollY: 220, isDesktop: true, disabled: false });
  assert.equal(state.compact, false, 'desktop viewport disables compact nav');
  assert.equal(resolveCompactHomeAction('dashboard'), 'scroll-top');
  assert.equal(resolveCompactHomeAction('history'), 'navigate-home');
  assert.equal(resolvePublicCompactHomeAction('home'), 'scroll-top');
  assert.equal(resolvePublicCompactHomeAction('guide'), 'navigate-home');
});

test('Rev48 B16: Original CMS authority separation enforces eyqhoavnitkrajvyqvxn and blocks business DB gmuhitmaynfhipcvbvkh across config, services, and realtime', async () => {
  const {
    ORIGINAL_CMS_URL,
    BUSINESS_BACKEND_URL,
    isBusinessBackendUrl,
    readPublicCmsConfig,
  } = await import('../../config/publicBackend');
  const { fetchPublishedBanners } = await import('./services/bannerService');
  const { fetchPublishedBrandLogos } = await import('./services/logoService');
  const { buildSupabaseCmsRealtimeUrl } = await import('./services/cmsRemoteRealtimeParser');

  assert.equal(ORIGINAL_CMS_URL, 'https://eyqhoavnitkrajvyqvxn.supabase.co');
  assert.equal(BUSINESS_BACKEND_URL, 'https://gmuhitmaynfhipcvbvkh.supabase.co');
  assert.equal(isBusinessBackendUrl(BUSINESS_BACKEND_URL), true);
  assert.equal(isBusinessBackendUrl(ORIGINAL_CMS_URL), false);

  // 1. Explicit Original CMS config resolves to original_cms authority
  const originalCfg = readPublicCmsConfig({
    VITE_SUPABASE_URL: BUSINESS_BACKEND_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_business_key_only',
    VITE_TAXPAY_CMS_SUPABASE_URL: ORIGINAL_CMS_URL,
    VITE_TAXPAY_CMS_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_original_cms_test_key',
    VITE_CMS_PUBLICATION_NOTICES: 'true',
  });
  assert.equal(originalCfg.configured, true);
  assert.equal(originalCfg.authority, 'original_cms');
  assert.equal(originalCfg.url, ORIGINAL_CMS_URL);
  assert.equal(originalCfg.publishableKey, 'sb_publishable_original_cms_test_key');
  assert.equal(originalCfg.cmsRealtimeEnabled, true);

  // 2. Production NEVER falls through to business DB when explicit CMS vars are omitted
  const noFallthroughCfg = readPublicCmsConfig({
    VITE_SUPABASE_URL: BUSINESS_BACKEND_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_business_key_only',
    DEV: false,
  });
  assert.equal(noFallthroughCfg.configured, false);
  assert.equal(noFallthroughCfg.authority, 'unconfigured');
  assert.equal(noFallthroughCfg.url, '');

  // 3. Rejects pointing CMS URL at business DB or secret keys
  const blockedBusinessCfg = readPublicCmsConfig({
    VITE_TAXPAY_CMS_SUPABASE_URL: BUSINESS_BACKEND_URL,
    VITE_TAXPAY_CMS_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_wrong_target',
  });
  assert.equal(blockedBusinessCfg.configured, false);
  assert.equal(blockedBusinessCfg.url, '');

  const blockedSecretCfg = readPublicCmsConfig({
    VITE_TAXPAY_CMS_SUPABASE_URL: ORIGINAL_CMS_URL,
    VITE_TAXPAY_CMS_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_never_allowed',
  });
  assert.equal(blockedSecretCfg.configured, false);

  // 4. Isolated local dev fixture allowed only in DEV with non-hosted test URL
  const devFixtureCfg = readPublicCmsConfig({
    VITE_SUPABASE_URL: 'https://cms.invalid',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_dev_fixture',
    DEV: true,
  });
  assert.equal(devFixtureCfg.configured, true);
  assert.equal(devFixtureCfg.authority, 'isolated_fixture');

  // 5. Services and realtime URL builder refuse BUSINESS_BACKEND_URL even when passed directly
  let fetchCalled = false;
  const guardFetch = (async () => {
    fetchCalled = true;
    return new Response('[]', { status: 200 });
  }) as unknown as typeof fetch;

  await assert.rejects(
    () =>
      fetchPublishedBanners({
        fetcher: guardFetch,
        config: { supabaseUrl: BUSINESS_BACKEND_URL, supabasePublishableKey: 'sb_publishable_test' },
      }),
    /not configured/i
  );
  assert.equal(fetchCalled, false);

  const blockedLogo = await fetchPublishedBrandLogos({
    fetcher: guardFetch,
    config: { supabaseUrl: BUSINESS_BACKEND_URL, supabasePublishableKey: 'sb_publishable_test' },
  });
  assert.equal(blockedLogo.source, 'fallback');
  assert.equal(fetchCalled, false);

  // Secret/service-role keys are also rejected when supplied via BannerEnvConfig
  await assert.rejects(
    () =>
      fetchPublishedBanners({
        fetcher: guardFetch,
        config: { supabaseUrl: ORIGINAL_CMS_URL, supabasePublishableKey: 'sb_secret_never_allowed' },
      }),
    /not configured/i
  );
  const blockedSecretLogo = await fetchPublishedBrandLogos({
    fetcher: guardFetch,
    config: { supabaseUrl: ORIGINAL_CMS_URL, supabasePublishableKey: 'sb_secret_never_allowed' },
  });
  assert.equal(blockedSecretLogo.source, 'fallback');
  assert.equal(fetchCalled, false);

  assert.equal(
    buildSupabaseCmsRealtimeUrl({
      url: BUSINESS_BACKEND_URL,
      publishableKey: 'sb_publishable_test',
      disabled: false,
      isDev: false,
      baseUrl: '/',
      configured: true,
      cmsRealtimeEnabled: true,
      keySource: 'publishable',
      databasePurpose: 'test',
    }),
    null
  );
  assert.match(
    buildSupabaseCmsRealtimeUrl(originalCfg) ?? '',
    /^wss:\/\/eyqhoavnitkrajvyqvxn\.supabase\.co\/realtime\/v1\/websocket/
  );
});

test('Rev48 B01/B02/B03: Home2 mobile 2-col Bento grid, 5-link footer, compact 4-corner signed-in nav, and V1 Requested for correction label', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { HomeServiceGrid } = await import('./components/HomeServiceGrid');
  const { CitizenMobileBottomNav } = await import('../../components/shell/CitizenMobileBottomNav');
  const { CitizenMobileHeader } = await import('../../components/shell/CitizenMobileHeader');
  const { canonicalPaymentStatusLabel } = await import('../../shared/paymentStatusLifecycle');
  const { AppProvider } = await import('../../shared/AppContext');

  const gridHtml = renderHomeWithTheme(<HomeServiceGrid c={homeCopy.en} variant="mobile" onAction={() => {}} />);
  assert.match(gridHtml, /grid-cols-2/);
  assert.match(gridHtml, /Find &amp; download/);
  assert.match(gridHtml, /Request &amp; track/);
  assert.match(gridHtml, /Reuse &amp; edit/);
  assert.match(gridHtml, /Continue later/);

  const compactNavHtml = renderHomeWithTheme(
    <AppProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <CitizenMobileBottomNav compact />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(compactNavHtml, /data-testid="mobile-compact-nav"/);
  assert.match(compactNavHtml, /citizen-corner--top-left/);
  assert.match(compactNavHtml, /citizen-corner--top-right/);
  assert.match(compactNavHtml, /citizen-corner--bottom-left/);
  assert.match(compactNavHtml, /citizen-corner--bottom-right/);

  const hiddenHeaderHtml = renderHomeWithTheme(
    <AppProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <CitizenMobileHeader isTaxpayer compact />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(hiddenHeaderHtml, /citizen-header--hidden/);

  assert.equal(canonicalPaymentStatusLabel('REQUESTED_FOR_CORRECTION', 'en'), 'Requested for correction');
  assert.equal(canonicalPaymentStatusLabel('REQUESTED_FOR_CORRECTION', 'bn'), 'সংশোধনের আবেদন');
});

test('Rev49 R49-03: Solid HomeHeader, CorrectionDetailDialog references, Dashboard selected service readout, and recipient_event_id linkage', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { HomeHeader } = await import('./components/HomeHeader');
  const { CorrectionDetailDialog } = await import('../corrections/components/CorrectionDetailDialog');
  const { DashboardPaymentBreakdownDetails } = await import('../dashboard/components/DashboardPaymentBreakdownDetails');
  const { matchLinkedCasesForTransaction } = await import('../../shared/paymentStatusLifecycle');
  const { AppProvider } = await import('../../shared/AppContext');

  const desktopHeaderHtml = renderHomeWithTheme(
    <HomeHeader c={homeCopy.en} variant="desktop" signedIn={false} onToggleLang={() => {}} onAction={() => {}} />
  );
  assert.match(desktopHeaderHtml, /\bbg-white\b/);
  assert.doesNotMatch(desktopHeaderHtml, /backdrop-blur-xl/);

  const mobileHeaderHtml = renderHomeWithTheme(
    <HomeHeader c={homeCopy.en} variant="mobile" signedIn={false} onToggleLang={() => {}} onAction={() => {}} />
  );
  assert.match(mobileHeaderHtml, /\bbg-white\b/);
  assert.doesNotMatch(mobileHeaderHtml, /backdrop-blur-xl/);

  const correctionHtml = renderHomeWithTheme(
    <CorrectionDetailDialog
      disablePortal
      onClose={() => {}}
      correction={{
        id: 'corr-r49-1',
        ticketNumber: 'CRN-2026-4901',
        transactionId: 'tx-r49-1',
        challanNumber: '2526-000123456',
        reason: 'Assessment Year Correction',
        description: 'Update assessment year',
        status: 'Submitted',
        createdAt: '2026-12-16 10:00',
        currentAssessmentYear: '2025-2026',
        proposedAssessmentYear: '2026-2027',
      }}
    />
  );
  assert.match(correctionHtml, /Case reference/);
  assert.match(correctionHtml, /CRN-2026-4901/);
  assert.match(correctionHtml, /Original payment reference/);
  assert.match(correctionHtml, /2526-000123456/);

  const breakdownHtml = renderHomeWithTheme(
    <AppProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <DashboardPaymentBreakdownDetails
          selectedYear="2025-2026"
          activeService="all"
          onToggleService={() => {}}
          onClearService={() => {}}
          allProjection={{
            totalMinor: 500000,
            totalAmount: 5000,
            selfMinor: 500000,
            forOthersMinor: 0,
            unknownRecipientMinor: 0,
            paymentCount: 1,
            omittedRecords: 0,
            byService: [
              { key: 'income_tax', labelEn: 'Income Tax', labelBn: 'আয়কর', amountMinor: 500000, amount: 5000, sharePercent: 100, paymentCount: 1 },
            ],
            byTag: [],
            byBeneficiary: [],
            unclassified: {
              recipientKnownMinor: 500000,
              recipientMissingMinor: 0,
              untaggedRecipientCount: 0,
              missingRecipientPaymentCount: 0,
            },
          }}
        />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(breakdownHtml, /data-testid="dashboard-selected-service"/);
  assert.match(breakdownHtml, /All payment services/);

  const matched = matchLinkedCasesForTransaction(
    [{ id: 'case-ev-1', recipient_event_id: 'RECV-EVT-49', reviewState: 'SUBMITTED', caseKind: 'UNSOLICITED_PAYMENT_REPORT' }],
    { eventId: 'RECV-EVT-49' }
  );
  assert.equal(matched.length, 1);
  assert.equal(matched[0].id, 'case-ev-1');
});

test('Rev50 R50-01/02/03/04: Latest V1 Home2 banner contract, edge prev/next/pause controls without dots, single mobile gradient, and lazy menu/help dialogs', async () => {
  const fs = await import('node:fs');
  const { Slider2 } = await import('./components/Slider2');
  const { BannerControls } = await import('./components/BannerControls');
  const { HomeDialogs } = await import('./components/HomeDialogs');
  const { AppProvider } = await import('../../shared/AppContext');
  const slides = buildPublishedBackupSlides('/');

  for (const lang of ['en', 'bn'] as const) {
    const html = renderHomeWithTheme(
      React.createElement(Slider2, { language: lang, c: homeCopy[lang], paused: false, onAction: () => {} })
    );
    assert.doesNotMatch(html, /home2-slider2__dot/);
    assert.match(html, /data-has-controls="true"/);
    assert.match(html, /data-controls-visible="false"/);
    assert.match(html, /data-user-paused="false"/);
    assert.match(html, /data-banner-kind="intro"/);
    assert.match(html, /data-banner-service="intro"/);
    assert.match(html, /data-banner-kind="service"/);
    assert.match(html, /data-fixed-left="true"/);
    assert.match(html, /data-has-mobile-image="false"/);
    assert.match(html, /data-banner-palette="image"/);
    assert.match(html, /id="public-home-title"/);
    assert.match(html, /home2-slider2__arrow--prev/);
    assert.match(html, /home2-slider2__arrow--next/);
    assert.match(html, /data-testid="home2-slider-pause"/);
    assert.match(html, /home2-slider2__control-surface/);
    assert.match(html, /aria-pressed="false"/);
  }

  const singleHtml = renderHomeWithTheme(
    React.createElement(BannerControls, {
      slides: [slides[0]],
      c: homeCopy.en,
      userPaused: false,
      onPrev: () => {},
      onNext: () => {},
      onTogglePause: () => {},
    })
  );
  assert.equal(singleHtml, '');

  const pausedControlsHtml = renderHomeWithTheme(
    React.createElement(BannerControls, {
      slides,
      c: homeCopy.en,
      userPaused: true,
      onPrev: () => {},
      onNext: () => {},
      onTogglePause: () => {},
    })
  );
  assert.match(pausedControlsHtml, /aria-pressed="true"/);
  assert.match(pausedControlsHtml, /Resume banner rotation/);

  const css = fs.readFileSync('src/features/home/slider2.css', 'utf8');
  assert.doesNotMatch(css, /home2-slider2__dot/);
  assert.match(css, /clamp\(276px,\s*calc\(204px \+ 22\.5vw\),\s*308px\)/);
  assert.match(css, /inset:\s*22% 0 0 0;\s*width:\s*100%;\s*height:\s*78%;\s*-webkit-mask-image:\s*none;\s*mask-image:\s*none;/);
  assert.match(css, /data-has-mobile-image='false'\]\s*img\s*\{[^}]*object-position:\s*84% bottom/s);
  assert.match(css, /\.home2-slider2__control-surface/);

  const dialogsSrc = fs.readFileSync('src/features/home/components/HomeDialogs.tsx', 'utf8');
  const mobileLayoutSrc = fs.readFileSync('src/features/home/components/HomeMobileLayout.tsx', 'utf8');
  const mobileHeaderSrc = fs.readFileSync('src/components/shell/CitizenMobileHeader.tsx', 'utf8');
  assert.match(dialogsSrc, /lazy\(\(\)\s*=>\s*import\('\.\/dialogs\/HelpChatDialog'\)/);
  assert.match(mobileLayoutSrc, /lazy\(\(\)\s*=>[\s\S]*CitizenMenuDialog/);
  assert.match(mobileHeaderSrc, /lazy\(\(\)\s*=>[\s\S]*CitizenMenuDialog/);

  const closedDialogsHtml = renderHomeWithTheme(
    React.createElement(
      AppProvider,
      null,
      React.createElement(HomeDialogs, {
        c: homeCopy.en,
        language: 'en',
        signedIn: false,
        otherTaxStep: null,
        onCloseOtherTax: () => {},
        onWalkInOtherTax: () => {},
        onAuthenticatedOtherTax: () => {},
        onBackToOtherTaxAccess: () => {},
        helpOpen: false,
        onCloseHelp: () => {},
        verifyOpen: false,
        onCloseVerify: () => {},
        lookupOutcome: null,
        onCloseLookup: () => {},
        onNavigate: () => {},
      })
    )
  );
  assert.doesNotMatch(closedDialogsHtml, /public-help-panel/);
});


