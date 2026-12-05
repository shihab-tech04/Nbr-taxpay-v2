import type { SxProps, Theme } from '@mui/material/styles';
import { getThemeColors } from '../theme';
import type { ButtonPalette, IconButtonSurface } from './buttonTypes';

export function resolveIconButtonStyle(options: {
  intent: 'default' | 'destructive';
  palette: ButtonPalette;
  surface: IconButtonSurface;
}): SxProps<Theme> {
  const { intent, palette, surface } = options;
  return (theme) => {
    const colors = getThemeColors(theme.palette.mode);
    if (intent === 'destructive') {
      return {
        width: 44,
        height: 44,
        minWidth: 44,
        minHeight: 44,
        borderRadius: '8px',
        color: colors.error.main,
        '&:hover': { bgcolor: colors.error.focusRing },
      };
    }
    switch (surface) {
      case 'arrow':
        return {
          width: 44,
          height: 44,
          minWidth: 44,
          minHeight: 44,
          borderRadius: '8px',
          color: '#141B2D',
          bgcolor: 'transparent',
          '&:hover': { bgcolor: '#F3F4F8' },
        };
      case 'submit':
        return {
          width: 44,
          height: 44,
          minWidth: 44,
          minHeight: 44,
          borderRadius: '8px',
          bgcolor: colors.home.softBg,
          color: colors.home.accentText,
          border: `1px solid ${colors.home.accentBorder}`,
          '&:hover': { bgcolor: colors.home.softHoverBg },
          '&.Mui-disabled': {
            bgcolor: colors.home.softBg,
            color: colors.home.accentText,
            opacity: 0.8,
          },
        };
      case 'clear':
        return {
          width: 28,
          height: 28,
          minWidth: 28,
          minHeight: 28,
          borderRadius: '999px',
          color: '#5F6880',
          '&:hover': {
            bgcolor: 'rgba(231, 233, 239, 0.6)',
            color: '#141B2D',
          },
        };
      case 'tinted':
        return {
          width: 44,
          height: 44,
          minWidth: 44,
          minHeight: 44,
          borderRadius: '8px',
          color: colors.brand.main,
          '&:hover': {
            bgcolor: palette === 'home' ? colors.home.softBg : colors.brand.softBg,
          },
        };
      case 'default':
      default:
        return {
          width: 44,
          height: 44,
          minWidth: 44,
          minHeight: 44,
          borderRadius: '8px',
          color: colors.text.secondary,
        };
    }
  };
}
