import type { ThemeOptions } from '@mui/material/styles';
import typographyExceptionsData from './typographyExceptions.json';

export const TYPOGRAPHY_TOKENS = {
  fontFamily: "'Poppins', 'Noto Sans Bengali', sans-serif",
  fontFamilyBn: "'Noto Sans Bengali', 'Poppins', sans-serif",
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
 * Single source of truth shared with Playwright computed-typography checks.
 */
export const DOCUMENTED_TYPOGRAPHY_EXCEPTIONS: readonly TypographyExceptionSpec[] =
  typographyExceptionsData as readonly TypographyExceptionSpec[];

export function getAppTypography(
  language: 'en' | 'bn' = 'en'
): NonNullable<ThemeOptions['typography']> {
  return {
    fontFamily: language === 'bn' ? TYPOGRAPHY_TOKENS.fontFamilyBn : TYPOGRAPHY_TOKENS.fontFamily,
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
}

export const APP_TYPOGRAPHY: NonNullable<ThemeOptions['typography']> = getAppTypography('en');
