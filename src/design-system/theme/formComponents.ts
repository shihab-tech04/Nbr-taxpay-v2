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
      styleOverrides: {
        root: {
          '&.taxpay-field-auth .MuiOutlinedInput-root': {
            borderRadius: FORM_TOKENS.loginBorderRadius,
            fontSize: '0.9375rem',
          },
          '&.taxpay-field-adorned-start .MuiInputLabel-outlined:not(.MuiInputLabel-shrink)': {
            transform: 'translate(42px, 16px) scale(1)',
            maxWidth: 'calc(100% - 56px)',
          },
          '&.taxpay-field-adorned-start .MuiInputLabel-outlined.MuiInputLabel-sizeSmall:not(.MuiInputLabel-shrink)': {
            transform: 'translate(42px, 9px) scale(1)',
            maxWidth: 'calc(100% - 56px)',
          },
          '&.taxpay-field-currency-adorned .MuiInputLabel-outlined:not(.MuiInputLabel-shrink)': {
            transform: 'translate(34px, 16px) scale(1)',
            maxWidth: 'calc(100% - 48px)',
          },
          '&.taxpay-field-currency-adorned .MuiInputLabel-outlined.MuiInputLabel-sizeSmall:not(.MuiInputLabel-shrink)': {
            transform: 'translate(34px, 9px) scale(1)',
            maxWidth: 'calc(100% - 48px)',
          },
          '&.taxpay-field-adorned-start:has(input:-webkit-autofill) .MuiInputLabel-outlined:not(.MuiInputLabel-shrink), &.taxpay-field-currency-adorned:has(input:-webkit-autofill) .MuiInputLabel-outlined:not(.MuiInputLabel-shrink)': {
            transform: 'translate(14px, -9px) scale(0.75)',
            maxWidth: 'calc(133% - 32px)',
          },
          '& .MuiFormLabel-root:not(.MuiInputLabel-shrink) + .MuiInputBase-root input::placeholder, & .MuiFormLabel-root:not(.MuiInputLabel-shrink) + .MuiInputBase-root textarea::placeholder': {
            opacity: 0,
          },
        },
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
          '& .MuiOutlinedInput-input:-webkit-autofill': {
            WebkitBoxShadow: `0 0 0 100px ${colors.surface.input} inset`,
            WebkitTextFillColor: colors.text.primary,
            caretColor: colors.text.primary,
            borderRadius: 'inherit',
          },
          '& .MuiOutlinedInput-input::placeholder': {
            color: colors.text.secondary,
            opacity: 0.72,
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
          fontWeight: 400,
          color: colors.text.secondary,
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
