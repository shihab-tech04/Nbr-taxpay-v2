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

