export interface LocalizedText {
  en: string;
  bn: string;
}

export type GuideCategoryId = 'all' | 'payments' | 'accounts' | 'records' | 'support';

export type UserGuideId =
  | 'all-tax-payments'
  | 'travel-tax'
  | 'gift-tax'
  | 'guest-signed-in'
  | 'beneficiaries'
  | 'drafts'
  | 'pay-again'
  | 'receipts'
  | 'certificates'
  | 'corrections'
  | 'unsolicited-reports';

export interface UserGuideRecord {
  id: UserGuideId;
  category: Exclude<GuideCategoryId, 'all'>;
  title: LocalizedText;
  summary: LocalizedText;
  routePath: string;
  routeLabel: LocalizedText;
  prerequisites: readonly LocalizedText[];
  fields: readonly LocalizedText[];
  validations: readonly LocalizedText[];
  steps: readonly LocalizedText[];
  expectedResults: readonly LocalizedText[];
  recovery: readonly LocalizedText[];
  keywords: readonly string[];
  version: string;
  lastUpdated: string;
}

export type FaqCategoryId = 'all' | 'payments' | 'records' | 'account' | 'safety';

export interface FaqRecord {
  id: string;
  category: Exclude<FaqCategoryId, 'all'>;
  question: LocalizedText;
  answer: LocalizedText;
  relatedPath?: string;
  relatedLabel?: LocalizedText;
  keywords: readonly string[];
  version: string;
  lastUpdated: string;
}

export interface GlossaryTermRecord {
  id: string;
  category: Exclude<FaqCategoryId, 'all'>;
  term: LocalizedText;
  abbr?: string;
  definition: LocalizedText;
  exampleNote?: LocalizedText;
  relatedPath?: string;
  version: string;
  lastUpdated: string;
}

export interface SupportContactRecord {
  id: string;
  title: LocalizedText;
  value: string;
  description: LocalizedText;
  verifiedOfficial: boolean;
}

export interface OfficialResourceRecord {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  url: string;
  external: boolean;
  verifiedNote: LocalizedText;
}

export type LegalPageSlug = 'privacy' | 'terms' | 'security' | 'legal';

export interface LegalClause {
  heading: LocalizedText;
  body: LocalizedText;
}

export interface BoundaryComparisonRow {
  topic: LocalizedText;
  prototypeBehavior: LocalizedText;
  officialBoundary: LocalizedText;
}

export interface LegalDocumentRecord {
  slug: LegalPageSlug;
  title: LocalizedText;
  summary: LocalizedText;
  version: string;
  lastUpdated: string;
  clauses: readonly LegalClause[];
  boundaryRows?: readonly BoundaryComparisonRow[];
}

export type HelpGuideCategory =
  | 'payments'
  | 'status'
  | 'travel'
  | 'withholding'
  | 'records'
  | 'security';

export type GuidePair = readonly [string, string];

export interface GuideStepEntry {
  readonly title: GuidePair;
  readonly web: GuidePair;
  readonly mobile: GuidePair;
}

export interface HomeHelpGuideEntry {
  readonly id: HelpGuideCategory;
  readonly relatedGuideId: UserGuideId;
  readonly en: string;
  readonly bn: string;
  readonly description: GuidePair;
  readonly steps: readonly GuideStepEntry[];
  readonly faqs: readonly { readonly q: GuidePair; readonly a: GuidePair }[];
  readonly version: string;
  readonly lastUpdated: string;
}

