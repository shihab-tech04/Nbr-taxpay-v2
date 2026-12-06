import type { ThemeOptions } from '@mui/material/styles';
import designTokens from './designTokens.json';
import typographyExceptionsData from './typographyExceptions.json';

export const TYPOGRAPHY_TOKENS = {
  fontFamily: designTokens.typography.fontFamily,
  fontFamilyBn: designTokens.typography.fontFamilyBn,
  baseRootPx: designTokens.typography.baseRootPx,
  minReadablePx: designTokens.typography.minReadablePx,
  scale: designTokens.typography.scale,
  lineHeight: designTokens.typography.lineHeight,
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
    fontSize: 16,
    h1: {
      fontSize: TYPOGRAPHY_TOKENS.scale.h1,
      fontWeight: 700,
      lineHeight: TYPOGRAPHY_TOKENS.lineHeight.heading,
    },
    h2: {
      fontSize: TYPOGRAPHY_TOKENS.scale.h2,
      fontWeight: 600,
      lineHeight: TYPOGRAPHY_TOKENS.lineHeight.heading,
    },
    h3: {
      fontSize: TYPOGRAPHY_TOKENS.scale.h3,
      fontWeight: 600,
      lineHeight: TYPOGRAPHY_TOKENS.lineHeight.subsection,
    },
    h4: {
      fontSize: TYPOGRAPHY_TOKENS.scale.h4,
      fontWeight: 600,
      lineHeight: TYPOGRAPHY_TOKENS.lineHeight.subsection,
    },
    body1: {
      fontSize: TYPOGRAPHY_TOKENS.scale.body,
      fontWeight: 400,
      lineHeight: TYPOGRAPHY_TOKENS.lineHeight.body,
    },
    body2: {
      fontSize: TYPOGRAPHY_TOKENS.scale.readableSm,
      fontWeight: 400,
      lineHeight: TYPOGRAPHY_TOKENS.lineHeight.body,
    },
    caption: {
      fontSize: TYPOGRAPHY_TOKENS.scale.readableSm,
      fontWeight: 400,
      lineHeight: 1.45,
    },
    button: {
      textTransform: 'none',
      fontSize: TYPOGRAPHY_TOKENS.scale.readableSm,
      fontWeight: 400,
      lineHeight: TYPOGRAPHY_TOKENS.lineHeight.control,
    },
  };
}

export const APP_TYPOGRAPHY: NonNullable<ThemeOptions['typography']> = getAppTypography('en');
