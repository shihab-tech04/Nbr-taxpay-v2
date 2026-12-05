import type React from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import { BUTTON_TOKENS, getThemeColors } from '../theme';
import type {
  ButtonActionType,
  ButtonGeometry,
  ButtonIntent,
  ButtonPalette,
  ResolvedButtonStyle,
  SecondarySurface,
} from './buttonTypes';
import { resolveSecondaryStyle } from './secondaryButtonConfig';
export { resolveIconButtonStyle } from './iconButtonConfig';

export function mergeButtonSx(base: SxProps<Theme>, extra?: SxProps<Theme>): SxProps<Theme> {
  if (!extra) return base;
  return [...(Array.isArray(base) ? base : [base]), ...(Array.isArray(extra) ? extra : [extra])];
}

export function buildDisabledLinkHandlers(
  effectiveDisabled: boolean,
  onClick?: React.MouseEventHandler<HTMLAnchorElement>,
  onKeyDown?: React.KeyboardEventHandler<HTMLAnchorElement>
) {
  const handleClick: React.MouseEventHandler<HTMLAnchorElement> = (event) => {
    if (effectiveDisabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.(event);
  };
  const handleKeyDown: React.KeyboardEventHandler<HTMLAnchorElement> = (event) => {
    if (effectiveDisabled && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onKeyDown?.(event);
  };
  return { handleClick, handleKeyDown };
}

function getGeometrySx(geometry: ButtonGeometry): Record<string, unknown> {
  switch (geometry) {
    case 'hero':
      return {
        borderRadius: `${BUTTON_TOKENS.heroBorderRadius}px`,
        minHeight: BUTTON_TOKENS.heightLarge,
        px: 3,
        py: 1,
        fontSize: BUTTON_TOKENS.fontSizeLarge,
      };
    case 'action':
      return {
        borderRadius: `${BUTTON_TOKENS.borderRadius}px`,
        minHeight: BUTTON_TOKENS.heightAction,
        px: 2,
        py: 1,
      };
    case 'toolbar':
      return {
        borderRadius: `${BUTTON_TOKENS.controlBorderRadius}px`,
        minHeight: BUTTON_TOKENS.heightMedium,
        px: 2,
        py: 1,
      };
    case 'compact':
      return {
        borderRadius: `${BUTTON_TOKENS.compactRadius}px`,
        minHeight: BUTTON_TOKENS.heightSmall,
        fontSize: BUTTON_TOKENS.fontSizeSmall,
      };
    case 'pill':
      return { borderRadius: `${BUTTON_TOKENS.pillRadius}px` };
    case 'standard':
    default:
      return {};
  }
}

function resolvePrimaryStyle(
  intent: ButtonIntent,
  geometrySx: Record<string, unknown>
): ResolvedButtonStyle {
  if (intent === 'destructive') {
    return { variant: 'contained', color: 'error', sx: geometrySx };
  }
  if (intent === 'confirm') {
    return {
      variant: 'contained',
      color: 'primary',
      sx: (theme) => {
        const colors = getThemeColors(theme.palette.mode);
        return {
          bgcolor: colors.confirm.main,
          color: colors.confirm.text,
          fontWeight: 700,
          '&:hover': { bgcolor: colors.confirm.hover, color: '#FFFFFF' },
          ...geometrySx,
        };
      },
    };
  }
  return {
    variant: 'contained',
    color: 'primary',
    sx: (theme) => {
      const colors = getThemeColors(theme.palette.mode);
      return {
        bgcolor: colors.brand.main,
        color: '#FFFFFF',
        border: '1px solid transparent',
        '&:hover': { bgcolor: colors.brand.hover },
        '&:active': { bgcolor: colors.brand.active },
        ...geometrySx,
      };
    },
  };
}

export function resolveButtonStyle(options: {
  actionType: ButtonActionType;
  intent: ButtonIntent;
  palette: ButtonPalette;
  surface: SecondarySurface;
  geometry: ButtonGeometry;
}): ResolvedButtonStyle {
  const geometrySx = getGeometrySx(options.geometry);
  if (options.actionType === 'primary') {
    return resolvePrimaryStyle(options.intent, geometrySx);
  }
  return resolveSecondaryStyle({ ...options, geometrySx });
}
