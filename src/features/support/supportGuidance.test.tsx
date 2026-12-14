import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { getTheme } from '../../design-system/theme';
import { isFieldLockedByPreviewPolicy } from '../../shared/previewPolicy';
import {
  CONTENT_LAST_UPDATED,
  CONTENT_VERSION,
  HOME_HELP_GUIDES,
  LEGAL_DOCUMENTS,
  OFFICIAL_RESOURCES,
  PUBLIC_FAQS,
  PUBLIC_GLOSSARY_TERMS,
  SUPPORT_CONTACTS,
  USER_GUIDES,
  VERIFIED_NBR_HELPLINE,
  VERIFIED_NBR_PORTAL_URL,
  filterFaqItems,
  filterGlossaryTerms,
  filterUserGuides,
  isInvalidGuideParam,
  resolveInitialGuideId,
  validatePublicContentIntegrity,
} from '../../shared/publicContent';
import { PublicFaqGlossaryView } from './PublicFaqGlossaryView';
import { PublicGuidesView } from './PublicGuidesView';
import { PublicLegalView } from './PublicLegalView';
import { PublicNotFoundView } from './PublicNotFoundView';
import { PublicResourcesView } from './PublicResourcesView';

function renderWithProviders(
  node: React.ReactElement,
  route = '/guides',
  lang: 'en' | 'bn' = 'en',
  mode: 'light' | 'dark' = 'light'
): string {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[route]}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={getTheme(mode)}>{node}</ThemeProvider>
      </I18nextProvider>
    </MemoryRouter>
  );
}

test('F-139 & F-143: All 11 bilingual user guides have complete sections, valid routes, and fixed metadata', () => {
  assert.equal(USER_GUIDES.length, 11);
  assert.deepEqual(validatePublicContentIntegrity(), []);
  assert.match(CONTENT_LAST_UPDATED, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(CONTENT_VERSION, '2026.11-r1');

  const expectedIds = [
    'all-tax-payments',
    'travel-tax',
    'gift-tax',
    'guest-signed-in',
    'beneficiaries',
    'drafts',
    'pay-again',
    'receipts',
    'certificates',
    'corrections',
    'unsolicited-reports',
  ];
  assert.deepEqual(
    USER_GUIDES.map((g) => g.id),
    expectedIds
  );

  assert.equal(resolveInitialGuideId('gift-tax', null), 'gift-tax');
  assert.equal(resolveInitialGuideId(null, 'records'), 'receipts');
  assert.equal(resolveInitialGuideId(null, 'status'), 'receipts');
  assert.equal(resolveInitialGuideId(null, 'security'), 'guest-signed-in');
  assert.equal(resolveInitialGuideId(null, 'travel-gift'), 'travel-tax');
  assert.equal(resolveInitialGuideId(null, 'payments'), 'all-tax-payments');
  assert.equal(resolveInitialGuideId(null, 'withholding'), 'all-tax-payments');
  assert.equal(HOME_HELP_GUIDES.length, 6);
  assert.equal(isInvalidGuideParam('nonexistent-guide'), true);
  assert.equal(isInvalidGuideParam('travel-tax'), false);

  assert.equal(filterUserGuides('benapole', 'all')[0]?.id, 'travel-tax');
  assert.equal(filterUserGuides('অযাচিত', 'all')[0]?.id, 'unsolicited-reports');
  assert.equal(filterUserGuides('zzz-no-match-xyz', 'all').length, 0);
});

test('F-140: Searchable categorized FAQ & Glossary cover all core terms with resettable no-match support', () => {
  const requiredTermIds = [
    'term-tin',
    'term-ay',
    'term-payment-heads',
    'term-challan',
    'term-pay-now',
    'term-otc',
    'term-payer',
    'term-recipient',
    'term-reconciliation',
  ];
  const ids = new Set(PUBLIC_GLOSSARY_TERMS.map((t) => t.id));
  for (const reqId of requiredTermIds) {
    assert.equal(ids.has(reqId), true, `Missing glossary term ${reqId}`);
  }

  assert.ok(PUBLIC_FAQS.length >= 9);
  assert.ok(filterFaqItems('OTC', 'payments').length >= 1);
  assert.ok(filterGlossaryTerms('reconciliation', 'all').length >= 1);
  assert.equal(filterFaqItems('nonexistent-xyz-term', 'all').length, 0);
  assert.equal(filterGlossaryTerms('nonexistent-xyz-term', 'all').length, 0);
});

test('F-141 & F-142: Verified contacts/URLs only and explicit non-settlement prototype disclosures', () => {
  assert.equal(SUPPORT_CONTACTS[0]?.value, VERIFIED_NBR_HELPLINE);
  assert.equal(VERIFIED_NBR_HELPLINE, '16555');

  const externalResources = OFFICIAL_RESOURCES.filter((r) => r.external);
  assert.equal(externalResources.length, 1);
  assert.equal(externalResources[0]?.url, VERIFIED_NBR_PORTAL_URL);
  assert.equal(VERIFIED_NBR_PORTAL_URL, 'https://nbr.gov.bd/');

  for (const slug of ['privacy', 'terms', 'security', 'legal'] as const) {
    const doc = LEGAL_DOCUMENTS[slug];
    assert.ok(doc.title.en.length > 0 && doc.title.bn.length > 0);
    assert.ok(doc.clauses.length >= 2);
    assert.equal(doc.lastUpdated, CONTENT_LAST_UPDATED);
  }
  assert.equal(LEGAL_DOCUMENTS.legal.boundaryRows?.length, 3);
});

test('SSR markup renders EN/BN & Light/Dark for Guides, FAQ/Glossary, Resources, Legal and keeps public_help_question unlocked in PUBLIC_PREVIEW', () => {
  assert.equal(isFieldLockedByPreviewPolicy({ publicCapability: 'public_help_question' }, true), false);
  assert.equal(isFieldLockedByPreviewPolicy({ publicCapability: 'none' }, true), true);

  for (const [lang, mode] of [
    ['en', 'light'],
    ['bn', 'dark'],
  ] as const) {
    const guidesHtml = renderWithProviders(
      React.createElement(PublicGuidesView),
      '/guides?guide=travel-tax',
      lang,
      mode
    );
    assert.match(guidesHtml, /user-guide-detail-travel-tax/);
    assert.match(guidesHtml, new RegExp(CONTENT_LAST_UPDATED));
    assert.match(guidesHtml, /\/travel-tax/);

    const faqHtml = renderWithProviders(React.createElement(PublicFaqGlossaryView), '/faq', lang, mode);
    assert.match(faqHtml, /support-faq-list/);
    assert.match(faqHtml, /public-glossary-section/);

    const resourcesHtml = renderWithProviders(
      React.createElement(PublicResourcesView),
      '/resources',
      lang,
      mode
    );
    assert.match(resourcesHtml, /16555/);
    assert.match(resourcesHtml, /https:\/\/nbr\.gov\.bd\//);

    const legalHtml = renderWithProviders(
      React.createElement(PublicLegalView, { slug: 'security' }),
      '/security',
      lang,
      mode
    );
    assert.match(legalHtml, /legal-document-security/);
    assert.match(legalHtml, new RegExp(CONTENT_VERSION));

    const notFoundHtml = renderWithProviders(React.createElement(PublicNotFoundView), '/bad-route', lang, mode);
    assert.match(notFoundHtml, /route-not-found/);

    const invalidGuideHtml = renderWithProviders(
      React.createElement(PublicGuidesView),
      '/guides?guide=nonexistent-guide',
      lang,
      mode
    );
    assert.match(invalidGuideHtml, /invalid-guide-notice/);
    assert.match(invalidGuideHtml, /user-guide-detail-all-tax-payments/);
  }
  void i18n.changeLanguage('en');
});

test('R10 & S07/N64: Unsolicited report reasons match V1 wording and Public Incident intake enforces validation, preview unavailability, and idempotent test adapter', async () => {
  const { UNSOLICITED_REPORT_REASONS } = await import('../../shared/unsolicitedReportsLogic');
  assert.deepEqual(
    UNSOLICITED_REPORT_REASONS.map((r) => r.labelEn),
    [
      'I do not recognize this payment.',
      'I did not authorize this payment.',
      'The payment details are incorrect.',
      'Other reason.',
    ]
  );

  const {
    clearIsolatedIncidentStoreForTest,
    createIncidentRequestKey,
    submitPublicIncidentReport,
    validatePublicIncidentInput,
  } = await import('./publicIncidentReportLogic');
  const { PublicIncidentReportDialog } = await import('./components/PublicIncidentReportDialog');

  assert.ok(validatePublicIncidentInput({ category: 'payment', details: 'short' }, false).details);
  assert.ok(validatePublicIncidentInput({ category: 'payment', details: 'x'.repeat(501) }, false).details);
  assert.deepEqual(validatePublicIncidentInput({ category: 'security', details: 'Unexpected link shown on lookup screen.' }, false), {});

  const key = createIncidentRequestKey();
  const previewRes = submitPublicIncidentReport({
    category: 'payment',
    details: 'Preview check for honest unavailability.',
    requestKey: key,
    isPreview: true,
    isBn: false,
  });
  assert.equal(previewRes.status, 'unavailable');

  clearIsolatedIncidentStoreForTest();
  const retryErr = submitPublicIncidentReport({
    category: 'reference',
    details: 'Simulated timeout before retry.',
    requestKey: key,
    isPreview: false,
    simulateOutcome: 'timeout',
  });
  assert.equal(retryErr.status, 'retryable_error');

  const firstOk = submitPublicIncidentReport({
    category: 'reference',
    details: 'Receipt ref SOHO-2026-99999 not appearing cleanly.',
    requestKey: key,
    isPreview: false,
  });
  const secondDup = submitPublicIncidentReport({
    category: 'reference',
    details: 'Receipt ref SOHO-2026-99999 not appearing cleanly.',
    requestKey: key,
    isPreview: false,
  });
  assert.equal(firstOk.status, 'submitted');
  assert.equal(secondDup.status, 'submitted');
  if (firstOk.status === 'submitted' && secondDup.status === 'submitted') {
    assert.equal(firstOk.record.trackingReference, secondDup.record.trackingReference);
    assert.equal(firstOk.record.provenance, 'LOCAL_SYNTHETIC_ADAPTER');
    assert.equal(firstOk.record.officialPersisted, false);
  }

  const incidentHtml = renderWithProviders(
    React.createElement(PublicIncidentReportDialog, { open: true, onClose: () => {}, disablePortal: true }),
    '/support?contract=incident'
  );
  assert.match(incidentHtml, /public-incident-unavailable|incident-category-select/);
});

test('US-137-T01: Browse FAQ and glossary by topic, switch EN/BN language, and locate existing payment services', async () => {
  assert.ok(PUBLIC_FAQS.length >= 6);
  assert.ok(PUBLIC_GLOSSARY_TERMS.length >= 6);
  const receiptFaqs = filterFaqItems('receipt', 'all');
  assert.ok(receiptFaqs.length >= 1);
  assert.ok(filterGlossaryTerms('challan', 'all').length >= 1);

  const enHtml = renderWithProviders(React.createElement(PublicFaqGlossaryView), '/faq', 'en', 'light');
  assert.match(enHtml, /support-faq-list/);
  assert.match(enHtml, /public-glossary-section/);
  assert.match(enHtml, /\/all-taxes/);
  assert.match(enHtml, /FAQ &amp; Plain-Language Payment Glossary/);

  const bnHtml = renderWithProviders(React.createElement(PublicFaqGlossaryView), '/faq', 'bn', 'light');
  assert.match(bnHtml, /সচরাচর প্রশ্নোত্তর/);
  assert.match(bnHtml, /শব্দকোষ/);
  void i18n.changeLanguage('en');
});

test('US-137-T02: Excluded homepage area omits FAQ section and guidance does not invent official rules', async () => {
  const { HomeDesktopLayout } = await import('../home/components/HomeDesktopLayout');
  const { homeCopy } = await import('../home/i18n');
  const homeHtml = renderWithProviders(
    React.createElement(HomeDesktopLayout, {
      c: homeCopy.en,
      language: 'en',
      onToggleLang: () => {},
      onAction: () => {},
      onSearch: () => {},
      signedIn: false,
      sliderPaused: true,
    }),
    '/'
  );
  assert.doesNotMatch(homeHtml, /support-faq-list|public-glossary-section/);
  const issues = validatePublicContentIntegrity();
  assert.deepEqual(issues, [], issues.join('; '));
});

test('US-137-T03: Missing or empty FAQ/glossary search returns clean no-match and recovers on reset to catalogue', () => {
  const noFaq = filterFaqItems('zzzz-nonexistent-query-137', 'all');
  const noGlossary = filterGlossaryTerms('zzzz-nonexistent-glossary-137', 'all');
  assert.equal(noFaq.length, 0);
  assert.equal(noGlossary.length, 0);

  const resetFaq = filterFaqItems('', 'all');
  const resetGlossary = filterGlossaryTerms('', 'all');
  assert.equal(resetFaq.length, PUBLIC_FAQS.length);
  assert.equal(resetGlossary.length, PUBLIC_GLOSSARY_TERMS.length);

  const faqHtml = renderWithProviders(React.createElement(PublicFaqGlossaryView), '/faq', 'en', 'light');
  assert.match(faqHtml, /Search FAQ/);
  assert.match(faqHtml, /Topic Category/);
});

test('F-140-T01: Public FAQ and glossary EN/BN cross-check real payment, receipt, AY, and correction terms with discoverable help links', () => {
  const ayTerms = filterGlossaryTerms('assessment', 'all');
  assert.ok(ayTerms.length >= 1);
  const correctionFaqs = filterFaqItems('correction', 'all');
  assert.ok(correctionFaqs.length >= 1);
  for (const faq of PUBLIC_FAQS) {
    assert.ok(faq.question.en.trim().length > 0 && faq.question.bn.trim().length > 0);
    assert.ok(faq.answer.en.trim().length > 0 && faq.answer.bn.trim().length > 0);
  }
  const enFaqHtml = renderWithProviders(React.createElement(PublicFaqGlossaryView), '/faq', 'en');
  const bnFaqHtml = renderWithProviders(React.createElement(PublicFaqGlossaryView), '/faq', 'bn');
  assert.match(enFaqHtml, /Assessment Year/i);
  assert.match(bnFaqHtml, /করবর্ষ/);
  assert.match(enFaqHtml, /\/guides/);
  void i18n.changeLanguage('en');
});

test('F-140-T03: Recover broken FAQ category/search combination back to full guest catalogue access', () => {
  assert.equal(filterFaqItems('not-matching-anything', 'payments').length, 0);
  const recovered = filterFaqItems('', 'all');
  assert.equal(recovered.length, PUBLIC_FAQS.length);
  const enHtml = renderWithProviders(React.createElement(PublicFaqGlossaryView), '/faq', 'en');
  assert.match(enHtml, /All Topics|Tax Payments/i);
  assert.match(enHtml, /\/travel-tax|\/all-taxes/);
});

test('US-057-T01: Guest Report a problem intake validates issue details and returns a tracking reference', async () => {
  const {
    clearIsolatedIncidentStoreForTest,
    createIncidentRequestKey,
    submitPublicIncidentReport,
    validatePublicIncidentInput,
  } = await import('./publicIncidentReportLogic');
  const { PublicIncidentReportDialog } = await import('./components/PublicIncidentReportDialog');
  clearIsolatedIncidentStoreForTest();
  const dialogHtml = renderWithProviders(
    React.createElement(PublicIncidentReportDialog, { open: true, onClose: () => {}, disablePortal: true }),
    '/resources',
    'en'
  );
  assert.match(dialogHtml, /public-incident-report-dialog/);
  assert.match(dialogHtml, /incident-review-btn/);
  const errs = validatePublicIncidentInput({ category: 'payment', details: 'Challan lookup failed with unexpected notice.' }, false);
  assert.deepEqual(errs, {});
  const res = submitPublicIncidentReport({
    category: 'payment',
    details: 'Challan lookup failed with unexpected notice.',
    requestKey: createIncidentRequestKey(),
    isPreview: false,
  });
  assert.equal(res.status, 'submitted');
  if (res.status === 'submitted') {
    assert.match(res.record.trackingReference, /^INC-SIM-/);
  }
});

test('US-057-T02: Report a problem rejects empty or short description and keeps public intake distinct from unsolicited-payment flow', async () => {
  const {
    clearIsolatedIncidentStoreForTest,
    submitPublicIncidentReport,
    validatePublicIncidentInput,
  } = await import('./publicIncidentReportLogic');
  clearIsolatedIncidentStoreForTest();
  const shortErrs = validatePublicIncidentInput({ category: 'payment', details: 'short' }, false);
  assert.ok(shortErrs.details);
  const key = 'inc-key-DEDUP01';
  const first = submitPublicIncidentReport({ category: 'reference', details: 'Valid public portal lookup concern.', requestKey: key, isPreview: false });
  const dup = submitPublicIncidentReport({ category: 'reference', details: 'Valid public portal lookup concern.', requestKey: key, isPreview: false });
  assert.equal(first.status, 'submitted');
  assert.equal(dup.status, 'submitted');
  if (first.status === 'submitted' && dup.status === 'submitted') {
    assert.equal(dup.record.trackingReference, first.record.trackingReference);
  }
});

test('US-057-T03: Retrying public incident report after timeout recovers idempotently with one single tracking reference', async () => {
  const { clearIsolatedIncidentStoreForTest, submitPublicIncidentReport } = await import('./publicIncidentReportLogic');
  clearIsolatedIncidentStoreForTest();
  const key = 'inc-key-RETRY09';
  const timedOut = submitPublicIncidentReport({
    category: 'security',
    details: 'Timeout while reporting broken receipt link.',
    requestKey: key,
    isPreview: false,
    simulateOutcome: 'timeout',
  });
  assert.equal(timedOut.status, 'retryable_error');
  const retry1 = submitPublicIncidentReport({
    category: 'security',
    details: 'Timeout while reporting broken receipt link.',
    requestKey: key,
    isPreview: false,
  });
  const retry2 = submitPublicIncidentReport({
    category: 'security',
    details: 'Timeout while reporting broken receipt link.',
    requestKey: key,
    isPreview: false,
  });
  assert.equal(retry1.status, 'submitted');
  assert.equal(retry2.status, 'submitted');
  if (retry1.status === 'submitted' && retry2.status === 'submitted') {
    assert.equal(retry1.record.trackingReference, retry2.record.trackingReference);
  }
});

test('US-140-T01: Published public user guide displays approved content and source-backed last-updated date', () => {
  const html = renderWithProviders(React.createElement(PublicGuidesView), '/guides?guide=all-tax-payments', 'en');
  assert.match(html, /user-guide-detail-all-tax-payments/);
  assert.match(html, new RegExp(CONTENT_LAST_UPDATED));
});

test('US-140-T02: Public content integrity enforces published approved version metadata without draft publication markers', () => {
  assert.deepEqual(validatePublicContentIntegrity(), []);
  assert.doesNotMatch(CONTENT_VERSION, /draft|wip|unpublished/i);
  for (const guide of USER_GUIDES) {
    assert.doesNotMatch(guide.title.en, /\bDRAFT\b/i);
    assert.doesNotMatch(guide.summary.en, /\bDRAFT\b/i);
  }
});

test('US-140-T03: Recovering from guide edit conflict retains last published guide version and last-updated date', () => {
  assert.deepEqual(validatePublicContentIntegrity(), []);
  assert.equal(isInvalidGuideParam('conflicting-draft-slug'), true);
  assert.equal(resolveInitialGuideId('conflicting-draft-slug', null), 'all-tax-payments');

  const conflictRecoveryHtml = renderWithProviders(
    React.createElement(PublicGuidesView),
    '/guides?guide=conflicting-draft-slug',
    'en'
  );
  assert.match(conflictRecoveryHtml, /data-testid="invalid-guide-notice"/);
  assert.match(conflictRecoveryHtml, /user-guide-detail-all-tax-payments/);
  assert.match(conflictRecoveryHtml, new RegExp(CONTENT_LAST_UPDATED));
  assert.match(conflictRecoveryHtml, new RegExp(`v${CONTENT_VERSION.replace('.', '\\.')}`));
  assert.doesNotMatch(conflictRecoveryHtml, /draft-cms|unpublished-preview|wip-cms/i);

  const recoveredTargetHtml = renderWithProviders(
    React.createElement(PublicGuidesView),
    '/guides?guide=gift-tax',
    'en'
  );
  assert.doesNotMatch(recoveredTargetHtml, /data-testid="invalid-guide-notice"/);
  assert.match(recoveredTargetHtml, /user-guide-detail-gift-tax/);
  assert.match(recoveredTargetHtml, new RegExp(CONTENT_LAST_UPDATED));
  assert.match(recoveredTargetHtml, new RegExp(`v${CONTENT_VERSION.replace('.', '\\.')}`));
  assert.equal(CONTENT_VERSION, '2026.11-r1');
});

test('F-002-T01: Guest opens public guides and catalogue without sign-in to browse payment services and approved NBR help links', () => {
  const guidesHtml = renderWithProviders(React.createElement(PublicGuidesView), '/guides', 'en');
  assert.match(guidesHtml, /user-guides-workspace/);
  assert.match(guidesHtml, /\/all-taxes/);
  const resourcesHtml = renderWithProviders(React.createElement(PublicResourcesView), '/resources', 'en');
  assert.match(resourcesHtml, /16555/);
  assert.match(resourcesHtml, /https:\/\/nbr\.gov\.bd\//);
  assert.doesNotMatch(resourcesHtml, /Sign in required/i);
});

test('F-002-T02: Public help discovery keeps general support separate from F-094 unsolicited-payment correction route', () => {
  const resourcesHtml = renderWithProviders(React.createElement(PublicResourcesView), '/resources', 'en');
  assert.doesNotMatch(resourcesHtml, /unsolicited-report-dialog/);
  const travelGuide = USER_GUIDES.find((g) => g.id === 'travel-tax');
  const unsolicitedGuide = USER_GUIDES.find((g) => g.id === 'unsolicited-reports');
  assert.ok(travelGuide && unsolicitedGuide);
  assert.notEqual(travelGuide.id, unsolicitedGuide.id);
});

test('F-002-T03: Invalid guidance route parameter recovers safely to default All Tax Payments guide for guest navigation', () => {
  assert.equal(isInvalidGuideParam('broken-route-slug'), true);
  assert.equal(resolveInitialGuideId('broken-route-slug', null), 'all-tax-payments');
  const html = renderWithProviders(React.createElement(PublicGuidesView), '/guides?guide=broken-route-slug', 'en');
  assert.match(html, /data-testid="invalid-guide-notice"/);
  assert.match(html, /user-guide-detail-all-tax-payments/);
});

test('F-139-T02: Public content integrity validator verifies EN/BN completeness and valid internal routes across all guides', () => {
  assert.deepEqual(validatePublicContentIntegrity(), []);
  for (const guide of USER_GUIDES) {
    assert.ok(guide.title.en.trim().length > 0 && guide.title.bn.trim().length > 0);
    assert.ok(guide.steps.length > 0);
    assert.match(guide.routePath, /^\//);
  }
});

test('F-140-T02: Public FAQ and glossary avoid fabricated tax guarantees and keep payment terminology consistent in EN and BN', () => {
  const bannedClaims = /guaranteed refund|instant official nbr settlement|live treasury confirmation/i;
  for (const faq of PUBLIC_FAQS) {
    assert.doesNotMatch(faq.answer.en, bannedClaims);
    assert.doesNotMatch(faq.answer.bn, bannedClaims);
  }
  for (const term of PUBLIC_GLOSSARY_TERMS) {
    assert.doesNotMatch(term.definition.en, bannedClaims);
    assert.ok(term.term.en.trim().length > 0 && term.term.bn.trim().length > 0);
  }
});

test('F-141-T02: Official resources expose only verified NBR helpline and portal URL without private taxpayer contact values', () => {
  assert.equal(SUPPORT_CONTACTS.length >= 1, true);
  assert.equal(SUPPORT_CONTACTS[0].value, '16555');
  const external = OFFICIAL_RESOURCES.filter((r) => r.external);
  assert.deepEqual(external.map((r) => r.url), ['https://nbr.gov.bd/']);
  const serialized = JSON.stringify({ SUPPORT_CONTACTS, OFFICIAL_RESOURCES });
  assert.doesNotMatch(serialized, /882349102384|rafiqul\.islam@example\.com|\+8801712345678/);
});

test('F-141-T03: Returning from external NBR resource link keeps public Help and Resources open without forced sign-in', () => {
  const html = renderWithProviders(React.createElement(PublicResourcesView), '/resources', 'en');
  assert.match(html, /https:\/\/nbr\.gov\.bd\//);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /Login to view/i);
});

test('F-142-T02: Public legal disclosures state prototype non-settlement scope and expose zero personal taxpayer data', () => {
  const html = renderWithProviders(React.createElement(PublicLegalView, { slug: 'legal' }), '/legal', 'en');
  assert.match(html, /prototype|non-settlement|not an official/i);
  assert.doesNotMatch(html, /882349102384|rafiqul\.islam@example\.com|\+8801712345678/);
  assert.equal(LEGAL_DOCUMENTS.legal.lastUpdated, CONTENT_LAST_UPDATED);
});

test('F-143-T01: Public user guide renders fixed source-backed CONTENT_LAST_UPDATED date rather than runtime clock substitution', () => {
  assert.match(CONTENT_LAST_UPDATED, /^\d{4}-\d{2}-\d{2}$/);
  const html = renderWithProviders(React.createElement(PublicGuidesView), '/guides?guide=certificates', 'en');
  assert.match(html, new RegExp(CONTENT_LAST_UPDATED));
});

test('F-143-T02: Public guide and legal metadata exclude unrelated timestamps and draft CMS markers', () => {
  for (const slug of ['privacy', 'terms', 'security', 'legal'] as const) {
    assert.equal(LEGAL_DOCUMENTS[slug].lastUpdated, CONTENT_LAST_UPDATED);
    assert.doesNotMatch(JSON.stringify(LEGAL_DOCUMENTS[slug]), /draft-cms|unpublished-preview/i);
  }
});

test('F-143-T03: Reloading public guides retains consistent published version and update date across EN and BN', () => {
  const enHtml = renderWithProviders(React.createElement(PublicGuidesView), '/guides?guide=travel-tax', 'en');
  const bnHtml = renderWithProviders(React.createElement(PublicGuidesView), '/guides?guide=travel-tax', 'bn');
  assert.match(enHtml, new RegExp(CONTENT_LAST_UPDATED));
  assert.match(bnHtml, new RegExp(CONTENT_LAST_UPDATED));
  void i18n.changeLanguage('en');
});

test('B04: CitizenRouteSwitch renders PublicNotFoundView on unknown routes instead of silently redirecting home', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { Route, Routes } = await import('react-router-dom');
  const switchSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/shell/CitizenRouteSwitch.tsx'), 'utf8');
  assert.match(switchSrc, /<Route\s+path="\*"\s+element=\{<PublicNotFoundView\s*\/>\}\s*\/>/);
  assert.doesNotMatch(switchSrc, /AccountSettingsView/);
  const html = renderWithProviders(
    React.createElement(Routes, null, React.createElement(Route, { path: '*', element: React.createElement(PublicNotFoundView) })),
    '/totally-unknown-citizen-path-xyz',
    'en',
    'light'
  );
  assert.match(html, /data-testid="route-not-found"/);
});



