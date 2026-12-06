import { createTheme } from '@mui/material/styles';
import { getAutocompleteComponents } from './autocompleteComponents';
import { getButtonComponents } from './buttonComponents';
import { getDatePickerComponents } from './datePickerComponents';
import { getFormComponents } from './formComponents';
import { getModalAndSurfaceComponents } from './modalComponents';
import { getThemeColors } from './palette';
import { getSelectionComponents } from './selectionComponents';
import { getSelectMenuComponents } from './selectMenuComponents';
import { MODAL_TOKENS } from './spacingAndShape';
import { getAppTypography } from './typography';

export const getTheme = (mode: 'light' | 'dark', language: 'en' | 'bn' = 'en') => {
  const colors = getThemeColors(mode);

  return createTheme({
    palette: {
      mode,
      primary: {
        main: colors.brand.main,
        light: colors.brand.light,
        dark: colors.brand.dark,
        contrastText: '#ffffff',
      },
      secondary: {
        main: colors.brand.light,
        light: colors.brand.light,
        dark: colors.brand.dark,
        contrastText: '#0F172A',
      },
      success: {
        main: colors.confirm.main,
        contrastText: colors.confirm.text,
      },
      warning: {
        main: colors.warning.main,
      },
      error: {
        main: colors.error.main,
      },
      background: {
        default: colors.surface.background,
        paper: colors.surface.paper,
      },
      text: {
        primary: colors.text.primary,
        secondary: colors.text.secondary,
      },
    },
    typography: getAppTypography(language),
    shape: {
      borderRadius: MODAL_TOKENS.controlRadius,
    },
    components: {
      ...getButtonComponents(colors),
      ...getModalAndSurfaceComponents(colors),
      ...getFormComponents(colors),
      ...getDatePickerComponents(colors),
      ...getSelectMenuComponents(colors),
      ...getAutocompleteComponents(colors),
      ...getSelectionComponents(colors),
    },
  });
};
