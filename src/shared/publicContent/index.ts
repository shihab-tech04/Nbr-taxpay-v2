import {
  CONTENT_LAST_UPDATED,
  CONTENT_VERSION,
  SUPPORTED_INTERNAL_ROUTES,
  VERIFIED_NBR_HELPLINE,
  VERIFIED_NBR_PORTAL_URL,
  pickText,
} from './publicContentMeta';
import { FAQ_CATEGORY_LABELS, PUBLIC_FAQS, filterFaqItems } from './publicFaqData';
import { PUBLIC_GLOSSARY_TERMS, filterGlossaryTerms } from './publicGlossaryData';
import {
  GUIDE_CATEGORY_LABELS,
  USER_GUIDES,
  filterUserGuides,
  isInvalidGuideParam,
  resolveInitialGuideId,
} from './publicGuidesData';
import { HOME_HELP_GUIDES } from './publicHomeHelpData';
import { LEGAL_DOCUMENTS, PROTOTYPE_BOUNDARY_ROWS } from './publicLegalData';
import {
  OFFICIAL_RESOURCES,
  RESOURCE_SECURITY_CHECKLIST,
  SUPPORT_CONTACTS,
} from './publicResourcesData';

export * from './publicContentTypes';
export {
  CONTENT_LAST_UPDATED,
  CONTENT_VERSION,
  FAQ_CATEGORY_LABELS,
  GUIDE_CATEGORY_LABELS,
  HOME_HELP_GUIDES,
  LEGAL_DOCUMENTS,
  OFFICIAL_RESOURCES,
  PROTOTYPE_BOUNDARY_ROWS,
  PUBLIC_FAQS,
  PUBLIC_GLOSSARY_TERMS,
  RESOURCE_SECURITY_CHECKLIST,
  SUPPORT_CONTACTS,
  SUPPORTED_INTERNAL_ROUTES,
  USER_GUIDES,
  VERIFIED_NBR_HELPLINE,
  VERIFIED_NBR_PORTAL_URL,
  filterFaqItems,
  filterGlossaryTerms,
  filterUserGuides,
  isInvalidGuideParam,
  pickText,
  resolveInitialGuideId,
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validatePublicContentIntegrity(): string[] {
  const issues: string[] = [];

  for (const guide of USER_GUIDES) {
    if (!guide.title.en.trim() || !guide.title.bn.trim()) {
      issues.push(`Guide ${guide.id} missing bilingual title`);
    }
    if (!SUPPORTED_INTERNAL_ROUTES.has(guide.routePath)) {
      issues.push(`Guide ${guide.id} points to unsupported route ${guide.routePath}`);
    }
    if (!ISO_DATE_RE.test(guide.lastUpdated)) {
      issues.push(`Guide ${guide.id} has invalid lastUpdated date ${guide.lastUpdated}`);
    }
    if (
      guide.prerequisites.length === 0 ||
      guide.fields.length === 0 ||
      guide.validations.length === 0 ||
      guide.steps.length === 0 ||
      guide.expectedResults.length === 0 ||
      guide.recovery.length === 0
    ) {
      issues.push(`Guide ${guide.id} missing one or more required structured sections`);
    }
  }

  for (const faq of PUBLIC_FAQS) {
    if (!faq.question.en.trim() || !faq.question.bn.trim() || !faq.answer.en.trim() || !faq.answer.bn.trim()) {
      issues.push(`FAQ ${faq.id} missing bilingual copy`);
    }
    if (faq.relatedPath && !SUPPORTED_INTERNAL_ROUTES.has(faq.relatedPath)) {
      issues.push(`FAQ ${faq.id} references unknown route ${faq.relatedPath}`);
    }
  }

  for (const resource of OFFICIAL_RESOURCES) {
    if (resource.external && resource.url !== VERIFIED_NBR_PORTAL_URL) {
      issues.push(`Unverified external resource URL: ${resource.url}`);
    }
    if (!resource.external && !SUPPORTED_INTERNAL_ROUTES.has(resource.url)) {
      issues.push(`Internal resource route invalid: ${resource.url}`);
    }
  }

  const userGuideIds = new Set(USER_GUIDES.map((g) => g.id));
  for (const helpEntry of HOME_HELP_GUIDES) {
    if (!helpEntry.en.trim() || !helpEntry.bn.trim()) {
      issues.push(`Home help entry ${helpEntry.id} missing bilingual label`);
    }
    if (!userGuideIds.has(helpEntry.relatedGuideId)) {
      issues.push(`Home help entry ${helpEntry.id} references unknown guide ${helpEntry.relatedGuideId}`);
    }
    if (!ISO_DATE_RE.test(helpEntry.lastUpdated)) {
      issues.push(`Home help entry ${helpEntry.id} has invalid lastUpdated date ${helpEntry.lastUpdated}`);
    }
    if (helpEntry.steps.length === 0 || helpEntry.faqs.length === 0) {
      issues.push(`Home help entry ${helpEntry.id} missing steps or FAQs`);
    }
  }

  return issues;
}
