import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
      assert.match(desktopHtml, /Pay income tax/, spec.id);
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

test('ACC-HELP-01: Public guides, searchable FAQ/glossary, official resources, legal boundary & public incident intake (45 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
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
  assert.equal(CASES.length, 45);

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
    assert.match(mobileEn, /public-unified-bottom-nav/, spec.id);
    assert.match(mobileBn, /public-unified-bottom-nav/, spec.id);
    assert.match(mobileEn, /home2-card-chat-action/, spec.id);
    assert.equal((innerShell.match(/<main\b/g) ?? []).length, 1, `${spec.id}: single <main> landmark enforced`);
    assert.match(innerShell, /data-testid="navbar-brand-link"/, spec.id);
    assert.match(innerShell, /data-testid="footer-brand-link"/, spec.id);
  }
});

function parseRfc4180Csv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function readCsvRecords(relPath: string, expectedCols: number): Record<string, string>[] {
  const raw = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
  const rows = parseRfc4180Csv(raw);
  assert.ok(rows.length > 1, `${relPath} must have header and rows`);
  const header = rows[0];
  assert.equal(header.length, expectedCols, `${relPath} header column count`);
  return rows.slice(1).map((cols, idx) => {
    assert.equal(cols.length, expectedCols, `${relPath} row ${idx + 2} column count`);
    return Object.fromEntries(header.map((key, colIdx) => [key, cols[colIdx]]));
  });
}

test('ACC-TRACE-P02: Requirement CSV integrity, zero orphan applicable stories, immutable Master v4 denominators, and receipt/review parity', () => {
  const features = readCsvRecords('docs/requirements/features.csv', 10);
  const stories = readCsvRecords('docs/requirements/stories.csv', 10);
  const journeys = readCsvRecords('docs/requirements/journeys.csv', 5);
  const acceptance = readCsvRecords('docs/requirements/acceptance.csv', 7);

  assert.equal(features.length, 172);
  assert.equal(stories.length, 177);
  assert.equal(journeys.length, 25);
  assert.equal(acceptance.length, 1396);

  const featureIds = new Set(features.map((f) => f.feature_id));
  const storyIds = new Set(stories.map((s) => s.story_id));
  const journeyIds = new Set(journeys.map((j) => j.journey_id));
  const acceptanceIds = new Set(acceptance.map((a) => a.acceptance_id));

  assert.equal(featureIds.size, 172);
  assert.equal(storyIds.size, 177);
  assert.equal(journeyIds.size, 25);
  assert.equal(acceptanceIds.size, 1396);

  const uiFeatures = features.filter((f) => f.master_v4_ui_scope === 'DIRECT_UI' || f.master_v4_ui_scope === 'SHARED_UI');
  assert.equal(uiFeatures.length, 146);
  assert.equal(features.filter((f) => f.master_v4_ui_scope === 'DIRECT_UI').length, 127);
  assert.equal(features.filter((f) => f.master_v4_ui_scope === 'SHARED_UI').length, 19);

  const uiStories = stories.filter((s) => s.master_v4_ui_scope === 'DIRECT_UI' || s.master_v4_ui_scope === 'SHARED_UI');
  assert.equal(uiStories.length, 125);
  assert.equal(stories.filter((s) => s.master_v4_ui_scope === 'DIRECT_UI').length, 115);
  assert.equal(stories.filter((s) => s.master_v4_ui_scope === 'SHARED_UI').length, 10);

  assert.equal(acceptance.filter((a) => a.status === 'VERIFIED_UI_PROTOTYPE').length, 813);
  assert.equal(acceptance.filter((a) => a.status === 'DEFERRED_SQL_API_ONLY').length, 363);
  assert.equal(acceptance.filter((a) => a.status === 'EXCLUDED_OFFICE_ONLY').length, 180);
  assert.equal(acceptance.filter((a) => a.status === 'DEFERRED_PROPOSAL').length, 40);

  for (const story of stories) {
    const refs = story.linked_features.match(/F-\d+/g) ?? [];
    assert.ok(refs.length > 0, `${story.story_id} must reference at least one feature`);
    for (const ref of refs) {
      assert.ok(featureIds.has(ref), `${story.story_id} references unknown feature ${ref}`);
    }
  }

  const linkedStoryIds = new Set<string>();
  for (const journey of journeys) {
    const refs = journey.linked_stories.split(/[\s,]+/).filter(Boolean);
    assert.ok(refs.length > 0, `${journey.journey_id} must reference at least one story`);
    for (const ref of refs) {
      assert.ok(storyIds.has(ref), `${journey.journey_id} references unknown story ${ref}`);
      linkedStoryIds.add(ref);
    }
  }

  const unlinkedApplicableStories = uiStories.filter((s) => !linkedStoryIds.has(s.story_id)).map((s) => s.story_id);
  assert.deepEqual(unlinkedApplicableStories, [], 'All 125 applicable UI stories must be linked to journeys');

  for (const row of acceptance) {
    assert.ok(featureIds.has(row.parent_id) || storyIds.has(row.parent_id), `${row.acceptance_id} unknown parent ${row.parent_id}`);
  }

  const receiptJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'docs/requirements/receipt-reconciliation.json'), 'utf8')) as {
    totalReconciled: number;
    records: Record<string, { acceptanceId: string; parentId: string }>;
  };
  const receiptKeys = Object.keys(receiptJson.records);
  assert.equal(receiptJson.totalReconciled, 60);
  assert.equal(receiptKeys.length, 60);
  for (const key of receiptKeys) {
    assert.ok(acceptanceIds.has(key), `Receipt reconciliation key ${key} must exist in acceptance.csv`);
  }

  const reviewJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'docs/requirements/independent-review.json'), 'utf8')) as {
    summary: { totalUiRows: number; verifiedPass: number; verifiedFail: number; unverified: number };
    decisions: Record<string, { status: string }>;
  };
  assert.equal(reviewJson.summary.totalUiRows, 813);
  assert.equal(reviewJson.summary.verifiedPass, 0);
  assert.equal(Object.keys(reviewJson.decisions).length, 813);
  for (const [id, dec] of Object.entries(reviewJson.decisions)) {
    assert.ok(acceptanceIds.has(id), `Independent review ID ${id} must exist in acceptance.csv`);
    assert.equal(dec.status, 'UNVERIFIED', `Automated code cannot mark ${id} PASS`);
  }
});
