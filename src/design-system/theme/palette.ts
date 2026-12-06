import designTokens from './designTokens.json';

export const CITIZEN_SEMANTIC_PALETTE = designTokens.palette;

export interface ThemeColorTokens {
  isLight: boolean;
  brand: {
    main: string; light: string; dark: string; hover: string;
    active: string; tint: string; accent: string; softBg: string; softHoverBg: string;
  };
  home: {
    primary: string; primaryHover: string; accentText: string; accentBorder: string;
    accentBgHover: string; floatingBorder: string; floatingShadow: string;
    softBg: string; softHoverBg: string; ghostText: string; ghostHoverText: string;
    ghostHoverBg: string; radioBorder: string; radioSelectedBorder: string;
    radioSelectedBg: string; radioHoverBorder: string;
  };
  confirm: { main: string; hover: string; text: string };
  warning: { main: string };
  error: { main: string; hover: string; focusRing: string };
  semanticStatus: {
    successText: string; successSurface: string;
    warningText: string; warningSurface: string;
    errorText: string; errorSurface: string;
  };
  chart: {
    services: { income_tax: string; source_tax: string; travel_tax: string; gift_tax: string; other: string };
    roles: { self: string; others: string; unknown: string; track: string };
  };
  text: { primary: string; secondary: string; disabled: string; readOnly: string };
  surface: {
    background: string; paper: string; subtle: string; input: string;
    disabled: string; readOnly: string; neutral: string; neutralHover: string;
    selected: string; backdrop: string;
  };
  border: {
    default: string; hover: string; focus: string;
    neutral: string; modalHeader: string; modalFooter: string;
  };
  focus: { outline: string; ring: string; homeOutline: string };
  adornment: string;
  selectedItemBg: string;
  selectedItemHoverBg: string;
  switchTrackOff: string;
  switchThumbDisabled: string;
  tin: {
    cellBg: string; cellBorder: string; cellFilledBorder: string;
    cellActiveBorder: string; cellActiveBg: string; cellActiveText: string;
    cellText: string; focusOutline: string; cardBorder: string; heading: string;
    label: string; divider: string; suggestionBorder: string; suggestionHoverBg: string;
  };
}

export function getThemeColors(mode: 'light' | 'dark'): ThemeColorTokens {
  const isLight = mode === 'light';
  const m = isLight ? CITIZEN_SEMANTIC_PALETTE.light : CITIZEN_SEMANTIC_PALETTE.dark;
  const { brand, status } = CITIZEN_SEMANTIC_PALETTE;
  return {
    isLight,
    brand: {
      ...brand,
      softBg: isLight ? 'rgba(44, 94, 173, 0.08)' : 'rgba(96, 165, 250, 0.14)',
      softHoverBg: isLight ? 'rgba(44, 94, 173, 0.14)' : 'rgba(96, 165, 250, 0.22)',
    },
    home: {
      primary: '#2F55A4', primaryHover: '#1F3C7A', accentText: brand.dark,
      accentBorder: '#CAD8EF', accentBgHover: '#F4F7FC', floatingBorder: '#DFE5EE',
      floatingShadow: '0 10px 28px -12px rgba(15, 29, 52, 0.35)',
      softBg: '#E6EDF8', softHoverBg: '#CAD8EF', ghostText: '#3E4B62',
      ghostHoverText: '#0F1D34', ghostHoverBg: '#F4F6FA',
      radioBorder: m.border, radioSelectedBorder: m.primary,
      radioSelectedBg: isLight ? '#EEF5FF' : m.primaryLight,
      radioHoverBorder: isLight ? '#8AABD9' : m.primary,
    },
    confirm: { main: status.success, hover: status.successHover, text: status.successText },
    warning: { main: status.warning },
    error: {
      main: isLight ? status.errorLight : status.errorDark,
      hover: isLight ? status.errorHoverLight : status.errorHoverDark,
      focusRing: isLight ? 'rgba(225, 29, 72, 0.14)' : 'rgba(251, 113, 133, 0.22)',
    },
    semanticStatus: {
      successText: isLight ? status.successTextLight : status.successTextDark,
      successSurface: isLight ? status.successSurfaceLight : status.successSurfaceDark,
      warningText: isLight ? status.warningTextLight : status.warningTextDark,
      warningSurface: isLight ? status.warningSurfaceLight : status.warningSurfaceDark,
      errorText: isLight ? status.errorTextLight : status.errorTextDark,
      errorSurface: isLight ? status.errorSurfaceLight : status.errorSurfaceDark,
    },
    chart: {
      services: {
        income_tax: '#76A9DE',
        source_tax: '#4ED1C1',
        travel_tax: '#A5D7F4',
        gift_tax: '#C4B5FD',
        other: '#CBD5E1',
      },
      roles: {
        self: brand.main,
        others: brand.light,
        unknown: m.border,
        track: m.surfaceSubtle,
      },
    },
    text: { primary: m.text, secondary: m.muted, disabled: m.disabledText, readOnly: m.readOnlyText },
    surface: {
      background: m.bg, paper: m.surface, subtle: m.surfaceSubtle,
      input: isLight ? m.surface : m.bg, disabled: m.surfaceDisabled,
      readOnly: isLight ? m.bg : 'rgba(30, 41, 59, 0.65)',
      neutral: m.surfaceSubtle, neutralHover: m.surfaceHover,
      selected: m.surfaceSelected, backdrop: m.backdrop,
    },
    border: {
      default: m.border, hover: m.primary, focus: m.primary,
      neutral: m.border, modalHeader: m.modalHeaderBorder, modalFooter: m.modalFooterBorder,
    },
    focus: {
      outline: isLight ? brand.main : m.primaryDark,
      ring: isLight ? 'rgba(44, 94, 173, 0.14)' : 'rgba(147, 197, 253, 0.22)',
      homeOutline: brand.main,
    },
    adornment: m.disabledText,
    selectedItemBg: m.surfaceSelected,
    selectedItemHoverBg: m.surfaceSelected,
    switchTrackOff: isLight ? CITIZEN_SEMANTIC_PALETTE.dark.disabledText : m.border,
    switchThumbDisabled: isLight ? CITIZEN_SEMANTIC_PALETTE.dark.muted : m.border,
    tin: {
      cellBg: isLight ? m.surface : m.bg, cellBorder: isLight ? '#D0D9E3' : m.border,
      cellFilledBorder: isLight ? '#BFCBD8' : '#475569', cellActiveBorder: m.primary,
      cellActiveBg: isLight ? brand.tint : 'rgba(44, 94, 173, 0.25)',
      cellActiveText: isLight ? '#143C79' : '#DBEAFE', cellText: isLight ? '#17345A' : m.text,
      focusOutline: isLight ? '#085587' : m.primary, cardBorder: m.border,
      heading: isLight ? '#172B4D' : '#F1F5F9', label: isLight ? '#334B6C' : '#CBD5E1',
      divider: isLight ? '#ECF0F5' : m.border, suggestionBorder: isLight ? '#C7D4E7' : m.border,
      suggestionHoverBg: isLight ? m.surfaceSelected : m.primaryLight,
    },
  };
}
