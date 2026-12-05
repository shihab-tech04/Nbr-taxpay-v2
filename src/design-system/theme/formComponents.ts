import type { Components, Theme } from '@mui/material/styles';
import { buildSelectionFocusRing } from './interactionStates';
import type { ThemeColorTokens } from './palette';
import { FORM_TOKENS } from './spacingAndShape';

export function getFormComponents(
  colors: ThemeColorTokens
): Pick<
  Components<Theme>,
  | 'MuiTextField'
  | 'MuiOutlinedInput'
  | 'MuiInputLabel'
  | 'MuiFormHelperText'
  | 'MuiInputAdornment'
> {
  return {
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
        size: 'medium',
        fullWidth: true,
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: FORM_TOKENS.borderRadius,
          backgroundColor: colors.surface.input,
          fontSize: FORM_TOKENS.fontSizeInput,
          minHeight: FORM_TOKENS.heightMedium,
          transition: 'border-color 150ms ease, box-shadow 150ms ease, background-color 150ms ease',
          '&.MuiInputBase-multiline': {
            minHeight: 'auto',
          },
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.border.default,
            borderWidth: '1px',
            transition: 'border-color 150ms ease',
          },
          '&:hover:not(.Mui-disabled):not(.Mui-error):not(.Mui-readOnly) .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.border.hover,
          },
          '&.Mui-focused:not(.Mui-error):not(.Mui-readOnly) .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.border.focus,
            borderWidth: '2px',
          },
          '&.Mui-focused:not(.Mui-error):not(.Mui-readOnly)': buildSelectionFocusRing(colors, false),
          '&.Mui-error .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.error.main,
          },
          '&.Mui-error.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.error.main,
            borderWidth: '2px',
          },
          '&.Mui-error.Mui-focused': buildSelectionFocusRing(colors, true),
          '&.Mui-disabled': {
            backgroundColor: colors.surface.disabled,
            cursor: 'not-allowed',
          },
          '&.Mui-disabled .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.border.default,
          },
          '&.Mui-disabled .MuiOutlinedInput-input': {
            WebkitTextFillColor: colors.text.disabled,
            color: colors.text.disabled,
            cursor: 'not-allowed',
          },
          '&.Mui-readOnly, &:has(input[readonly], textarea[readonly]:not([aria-hidden="true"]))': {
            backgroundColor: colors.surface.readOnly,
          },
          '&.Mui-readOnly:not(.Mui-disabled) .MuiOutlinedInput-notchedOutline, &:has(input[readonly], textarea[readonly]:not([aria-hidden="true"])):not(.Mui-disabled) .MuiOutlinedInput-notchedOutline': {
            borderColor: colors.border.default,
            borderStyle: 'dashed',
          },
          '&.Mui-readOnly .MuiOutlinedInput-input, &:has(input[readonly], textarea[readonly]:not([aria-hidden="true"])) .MuiOutlinedInput-input': {
            color: colors.text.readOnly,
            cursor: 'default',
          },
          '&.Mui-readOnly.Mui-focused': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: FORM_TOKENS.fontSizeLabel,
          fontWeight: 500,
          '&.Mui-focused:not(.Mui-error)': {
            color: colors.border.focus,
          },
          '&.Mui-error': {
            color: colors.error.main,
          },
          '&.Mui-disabled': {
            color: colors.text.disabled,
          },
        },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: {
          marginTop: FORM_TOKENS.helperMarginTop,
          fontSize: FORM_TOKENS.fontSizeHelper,
          lineHeight: 1.4,
          '&.Mui-error': {
            color: colors.error.main,
          },
        },
      },
    },
    MuiInputAdornment: {
      styleOverrides: {
        root: {
          display: 'flex',
          alignItems: 'center',
          color: colors.adornment,
          '&.MuiInputAdornment-positionStart': {
            marginRight: FORM_TOKENS.adornmentGap,
          },
          '&.MuiInputAdornment-positionEnd': {
            marginLeft: 4,
          },
        },
      },
    },
  };
}
