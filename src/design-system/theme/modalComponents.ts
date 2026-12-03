import type { Components, Theme } from '@mui/material/styles';
import type { ThemeColorTokens } from './palette';
import { MODAL_TOKENS } from './spacingAndShape';

export function getModalAndSurfaceComponents(
  colors: ThemeColorTokens
): Pick<
  Components<Theme>,
  'MuiBackdrop' | 'MuiCard' | 'MuiDialog' | 'MuiDialogActions' | 'MuiDialogTitle' | 'MuiDrawer'
> {
  return {
    MuiBackdrop: {
      styleOverrides: {
        root: {
          backgroundColor: colors.surface.backdrop,
          '&.MuiBackdrop-invisible': {
            backgroundColor: 'transparent',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: `var(--taxpay-radius-card, ${MODAL_TOKENS.cardRadius}px)`,
          boxShadow: `var(--taxpay-shadow-card, ${MODAL_TOKENS.shadows.card})`,
          backgroundImage: 'none',
          backgroundColor: colors.surface.paper,
          borderColor: colors.border.default,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: `var(--taxpay-radius-modal, ${MODAL_TOKENS.modalRadius}px)`,
          boxShadow: `var(--taxpay-shadow-modal, ${MODAL_TOKENS.shadows.modal})`,
          backgroundImage: 'none',
          backgroundColor: colors.surface.paper,
          borderColor: colors.border.default,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          backgroundColor: colors.surface.paper,
          borderColor: colors.border.modalHeader,
          color: colors.text.primary,
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          backgroundColor: colors.surface.subtle,
          borderColor: colors.border.modalFooter,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundImage: 'none',
          backgroundColor: colors.surface.paper,
          borderColor: colors.border.default,
          boxShadow: `var(--taxpay-shadow-modal, ${MODAL_TOKENS.shadows.modal})`,
          '&.MuiDrawer-paperAnchorBottom': {
            borderTopLeftRadius: `var(--taxpay-radius-sheet-top, ${MODAL_TOKENS.mobileSheetTopRadius}px)`,
            borderTopRightRadius: `var(--taxpay-radius-sheet-top, ${MODAL_TOKENS.mobileSheetTopRadius}px)`,
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,
          },
        },
      },
    },
  };
}
