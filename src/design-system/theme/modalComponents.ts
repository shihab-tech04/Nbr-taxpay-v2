import type { Components, Theme } from '@mui/material/styles';
import type { ThemeColorTokens } from './palette';
import { MODAL_TOKENS } from './spacingAndShape';

export function getModalAndSurfaceComponents(
  colors: ThemeColorTokens
): Pick<Components<Theme>, 'MuiCard' | 'MuiDialog' | 'MuiDrawer'> {
  return {
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: `var(--taxpay-radius-card, ${MODAL_TOKENS.cardRadius}px)`,
          boxShadow: `var(--taxpay-shadow-card, ${MODAL_TOKENS.shadows.card})`,
          backgroundImage: 'none',
          backgroundColor: colors.surface.paper,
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
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundImage: 'none',
          backgroundColor: colors.surface.paper,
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
