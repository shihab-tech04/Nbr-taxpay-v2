import type { Components, Theme } from '@mui/material/styles';
import type { ThemeColorTokens } from './palette';
import { FORM_TOKENS, MODAL_TOKENS } from './spacingAndShape';

export function getSelectMenuComponents(
  colors: ThemeColorTokens
): Pick<Components<Theme>, 'MuiSelect' | 'MuiMenu' | 'MuiMenuItem' | 'MuiPopover'> {
  return {
    MuiSelect: {
      styleOverrides: {
        select: {
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          '&.MuiInputBase-inputSizeSmall': {
            paddingTop: `${FORM_TOKENS.paddingYSmall}px`,
            paddingBottom: `${FORM_TOKENS.paddingYSmall}px`,
            paddingRight: '32px',
          },
          '&.Mui-disabled': {
            WebkitTextFillColor: colors.text.disabled,
            color: colors.text.disabled,
            cursor: 'not-allowed',
          },
        },
        icon: {
          color: colors.adornment,
          '&.Mui-disabled': {
            color: colors.text.disabled,
          },
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        root: {
          zIndex: MODAL_TOKENS.zIndex.modalPopup,
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        root: {
          zIndex: MODAL_TOKENS.zIndex.modalPopup,
        },
        paper: {
          borderRadius: FORM_TOKENS.borderRadius,
          marginTop: 4,
          border: `1px solid ${colors.border.default}`,
          boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.16)',
          backgroundImage: 'none',
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: FORM_TOKENS.fontSizeInput,
          fontWeight: 400,
          minHeight: 44,
          '&:hover': {
            backgroundColor: colors.surface.neutralHover,
          },
          '&.Mui-selected': {
            backgroundColor: colors.selectedItemBg,
            fontWeight: 400,
          },
          '&.Mui-selected:hover': {
            backgroundColor: colors.selectedItemHoverBg,
          },
        },
      },
    },
  };
}
