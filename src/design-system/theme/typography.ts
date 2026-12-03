import type { ThemeOptions } from '@mui/material/styles';

export const TYPOGRAPHY_TOKENS = {
  fontFamily: "'Poppins', 'Noto Sans Bengali', sans-serif",
  baseRootPx: 16,
  minReadablePx: 14,
  scale: {
    body: '1rem',
    readableSm: '0.875rem',
    h4: '1rem',
    h3: '1.25rem',
    h2: '1.5rem',
    h1: '1.75rem',
    display: '2rem',
  },
  lineHeight: {
    heading: 1.3,
    subsection: 1.4,
    control: 1.35,
    body: 1.5,
  },
} as const;

export interface TypographyExceptionSpec {
  id: string;
  viewport: 'all' | '>=960px' | '<960px' | '<=360px' | 'print/A4';
  selector: string;
  minPx: number;
  maxPx: number;
  v1Reference: string;
  rationale: string;
}

/**
 * Exact V1-approved compact typography exceptions (frozen V1 bb26faf2).
 * Never expand this list to excuse general form labels, errors, inputs, or tables.
 */
export const DOCUMENTED_TYPOGRAPHY_EXCEPTIONS: readonly TypographyExceptionSpec[] = [
  {
    id: 'home2-desktop-header-controls',
    viewport: '>=960px',
    selector: '[data-testid="home2-root"][data-viewport="desktop"] header[role="banner"] :is(button, a[role="button"])',
    minPx: 13.5,
    maxPx: 14,
    v1Reference: 'HomeHeader.tsx (bb26faf2)',
    rationale: 'Frozen V1 desktop Home2 header language/Login buttons use 13.5px.',
  },
  {
    id: 'home2-hero-mobile-actions',
    viewport: '<=360px',
    selector: '[data-testid="home2-root"] .home2-slider2__actions button',
    minPx: 13.5,
    maxPx: 14,
    v1Reference: 'slider2.css:351 (bb26faf2)',
    rationale: 'Frozen V1 Home2 hero action buttons adjust to 13.5px on narrow mobile screens (<=360px).',
  },
  {
    id: 'home2-bento-card-microcopy',
    viewport: 'all',
    selector: '[data-testid="home2-root"] :is([data-testid="home2-all-tax"] :is(p, span), [data-testid="home2-payment-history-card"] :is(p, [data-testid="home2-history-list-header"]), [data-testid="home2-service-grid"] button p, [data-testid="home2-help-card"] :is(p, button), [data-testid="home2-record-heading"] > p)',
    minPx: 10,
    maxPx: 13.5,
    v1Reference: 'AllTaxPaymentsCard, PaymentHistoryCard, ServiceTile, HelpCard, PaymentRecordSearch (bb26faf2)',
    rationale: 'Frozen V1 Bento 03 compact card subtitles, step pills, and HelpCard action buttons (excludes inputs, errors, dialogs, and tables).',
  },
  {
    id: 'home2-footer-compact',
    viewport: 'all',
    selector: '[data-testid="home2-root"] :is(footer[role="contentinfo"] :is(nav a, nav button, p), [data-testid="home2-mobile-quick-links"] :is(a, button) > span)',
    minPx: 11.5,
    maxPx: 13.5,
    v1Reference: 'HomeFooter.tsx & taxpay-responsive-typography.css (bb26faf2)',
    rationale: 'Frozen V1 Home2 footer links (13px/13.5px), MobileQuickLinks labels (13.5px), tagline/copyright (12px desktop / 11.5px mobile).',
  },
  {
    id: 'home2-mobile-bottom-nav',
    viewport: '<960px',
    selector: '[data-testid="home2-root"] :is(nav[aria-label] button, [data-testid="home2-help-trigger"], [data-testid="home2-guide-action"], [data-testid="home2-chat-action"])',
    minPx: 10.5,
    maxPx: 13,
    v1Reference: 'HomeMobileNavigation.tsx & HomeHelpMenu.tsx (bb26faf2)',
    rationale: 'Frozen V1 5-item fixed mobile bottom navigation bar (10.5px) and compact floating help menu buttons (13px).',
  },
  {
    id: 'navbar-unread-count-badge',
    viewport: 'all',
    selector: 'header .MuiBadge-badge',
    minPx: 12,
    maxPx: 12,
    v1Reference: 'Navbar.tsx MUI Badge unread counter (bb26faf2)',
    rationale: 'Circular numeric unread count indicator badge overlaid on the notification bell icon.',
  },
  {
    id: 'certificate-a4-print-document',
    viewport: 'print/A4',
    selector: '[data-certificate-a4-page="true"] :is(p, td, th, span)',
    minPx: 12,
    maxPx: 14,
    v1Reference: 'certificateA4Pages.ts & taxpay-responsive-typography.css (bb26faf2)',
    rationale: 'Official A4 print/PDF challan and certificate layout table density.',
  },
] as const;

export const APP_TYPOGRAPHY: NonNullable<ThemeOptions['typography']> = {
  fontFamily: TYPOGRAPHY_TOKENS.fontFamily,
  fontSize: 14,
  h1: {
    fontWeight: 700,
    lineHeight: TYPOGRAPHY_TOKENS.lineHeight.heading,
  },
  h2: {
    fontWeight: 600,
    lineHeight: TYPOGRAPHY_TOKENS.lineHeight.heading,
  },
  h3: {
    fontWeight: 600,
    lineHeight: TYPOGRAPHY_TOKENS.lineHeight.subsection,
  },
  body1: {
    fontSize: TYPOGRAPHY_TOKENS.scale.body,
    lineHeight: TYPOGRAPHY_TOKENS.lineHeight.body,
  },
  body2: {
    fontSize: TYPOGRAPHY_TOKENS.scale.readableSm,
    lineHeight: TYPOGRAPHY_TOKENS.lineHeight.body,
  },
  caption: {
    fontSize: TYPOGRAPHY_TOKENS.scale.readableSm,
    lineHeight: 1.45,
  },
  button: {
    textTransform: 'none',
    fontSize: TYPOGRAPHY_TOKENS.scale.readableSm,
    fontWeight: 600,
    lineHeight: TYPOGRAPHY_TOKENS.lineHeight.control,
  },
};

