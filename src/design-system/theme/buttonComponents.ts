import type { Components, Theme } from '@mui/material/styles';
import { buildDisabledInteractionStyle, buildFocusVisibleStyle } from './interactionStates';
import type { ThemeColorTokens } from './palette';
import { BUTTON_TOKENS } from './spacingAndShape';

export function getButtonComponents(
  colors: ThemeColorTokens
): Pick<Components<Theme>, 'MuiButtonBase' | 'MuiButton' | 'MuiIconButton'> {
  return {
    MuiButtonBase: {
      styleOverrides: {
        root: {
          fontFamily: 'inherit',
          '&:focus-visible': buildFocusVisibleStyle(colors.focus.outline, 2),
          '&.Mui-disabled': {
            cursor: 'not-allowed',
          },
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: BUTTON_TOKENS.borderRadius,
          minHeight: BUTTON_TOKENS.heightMedium,
          padding: BUTTON_TOKENS.paddingMedium,
          fontSize: BUTTON_TOKENS.fontSizeMedium,
          fontWeight: 600,
          lineHeight: 1.35,
          gap: BUTTON_TOKENS.iconGap,
          boxShadow: 'none',
          transition:
            'background-color 150ms ease, border-color 150ms ease, color 150ms ease, box-shadow 150ms ease, transform 150ms ease',
          '@media (prefers-reduced-motion: reduce)': {
            transition: 'none',
            '&:active:not(:disabled):not([aria-disabled="true"])': {
              transform: 'none',
            },
          },
          '&:hover': {
            boxShadow: 'none',
          },
          '&:active:not(:disabled):not([aria-disabled="true"])': {
            transform: 'scale(0.985)',
          },
          '&.MuiButton-sizeSmall': {
            minHeight: BUTTON_TOKENS.heightSmall,
            padding: BUTTON_TOKENS.paddingSmall,
            fontSize: BUTTON_TOKENS.fontSizeSmall,
          },
          '&.MuiButton-sizeLarge': {
            minHeight: BUTTON_TOKENS.heightLarge,
            padding: BUTTON_TOKENS.paddingLarge,
            fontSize: BUTTON_TOKENS.fontSizeLarge,
            borderRadius: BUTTON_TOKENS.heroBorderRadius,
          },
          '&.Mui-disabled': buildDisabledInteractionStyle(0.62),
          '& .MuiButton-startIcon, & .MuiButton-endIcon': {
            margin: 0,
            '& > svg': {
              flexShrink: 0,
            },
            '& > svg:not([width]), & > svg[width="24"]:not([class*="size-"]):not([class*="w-"])': {
              width: BUTTON_TOKENS.iconSizeMedium,
              height: BUTTON_TOKENS.iconSizeMedium,
            },
          },
          '&.MuiButton-containedPrimary': {
            backgroundColor: colors.brand.main,
            color: '#FFFFFF',
            border: '1px solid transparent',
            '&:hover': {
              backgroundColor: colors.brand.hover,
            },
            '&:active': {
              backgroundColor: colors.brand.active,
            },
            '&.Mui-disabled': {
              backgroundColor: colors.surface.neutralHover,
              color: colors.text.disabled,
            },
          },
          '&.MuiButton-outlinedPrimary': {
            backgroundColor: colors.isLight ? '#FFFFFF' : colors.surface.paper,
            borderColor: colors.border.neutral,
            color: colors.isLight ? colors.brand.main : colors.text.primary,
            '&:hover': {
              borderColor: colors.brand.main,
              backgroundColor: colors.brand.softBg,
            },
            '&:active': {
              backgroundColor: colors.isLight ? '#DCE9FC' : colors.brand.softBg,
              borderColor: colors.brand.active,
            },
            '&.Mui-disabled': {
              backgroundColor: colors.surface.neutralHover,
              color: colors.text.disabled,
              borderColor: colors.border.neutral,
            },
          },
          '&.MuiButton-containedError': {
            backgroundColor: colors.error.main,
            color: '#FFFFFF',
            '&:hover': {
              backgroundColor: colors.error.hover,
            },
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          minWidth: BUTTON_TOKENS.heightAction,
          minHeight: BUTTON_TOKENS.heightAction,
          borderRadius: BUTTON_TOKENS.iconRadius,
          transition: 'background-color 150ms ease, color 150ms ease, transform 150ms ease',
          '@media (prefers-reduced-motion: reduce)': {
            transition: 'none',
            '&:active:not(:disabled)': {
              transform: 'none',
            },
          },
          '&:active:not(:disabled)': {
            transform: 'scale(0.96)',
          },
          '&.Mui-disabled': buildDisabledInteractionStyle(0.48),
        },
      },
    },
  };
}
