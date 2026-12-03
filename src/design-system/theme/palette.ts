export const CITIZEN_SEMANTIC_PALETTE = {
  brand: {
    main: '#2C5EAD', light: '#5CA8D8', dark: '#1C3D70',
    hover: '#1E4484', active: '#1B427D', tint: '#EAF2FF', accent: '#F4C95D',
  },
  status: {
    success: '#10B981', successHover: '#059669', successText: '#022C22', warning: '#D97706',
    errorLight: '#E11D48', errorHoverLight: '#BE123C', errorDark: '#FB7185', errorHoverDark: '#F43F5E',
  },
  light: {
    primary: '#2C5EAD', primaryDark: '#1C3D70', primaryLight: '#EAF2FF',
    bg: '#F8FAFC', surface: '#FFFFFF', surfaceSubtle: '#F7F9FC',
    surfaceHover: '#E2E8F0', surfaceDisabled: '#F1F5F9',
    border: '#DCE5F0', modalHeaderBorder: '#E2E6EB', modalFooterBorder: '#E2E7EC',
    text: '#172033', muted: '#5F6B7A', disabledText: '#64748B', readOnlyText: '#334155',
    stickyBg: '#FFFFFF', stickyHeadBg: '#F8FAFC', stickyBorder: '#DCE5F0',
    backdrop: 'rgba(15, 23, 42, 0.56)',
  },
  dark: {
    primary: '#60A5FA', primaryDark: '#93C5FD', primaryLight: 'rgba(44, 94, 173, 0.22)',
    bg: '#0F172A', surface: '#1E293B', surfaceSubtle: '#1E293B',
    surfaceHover: '#334155', surfaceDisabled: 'rgba(15, 23, 42, 0.72)',
    border: '#334155', modalHeaderBorder: '#1E293B', modalFooterBorder: '#1E293B',
    text: '#F8FAFC', muted: '#94A3B8', disabledText: '#94A3B8', readOnlyText: '#CBD5E1',
    stickyBg: '#0F172A', stickyHeadBg: '#1E293B', stickyBorder: '#1E293B',
    backdrop: 'rgba(2, 6, 23, 0.72)',
  },
} as const;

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
  text: { primary: string; secondary: string; disabled: string; readOnly: string };
  surface: {
    background: string; paper: string; subtle: string; input: string;
    disabled: string; readOnly: string; neutral: string; neutralHover: string; backdrop: string;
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
    text: { primary: m.text, secondary: m.muted, disabled: m.disabledText, readOnly: m.readOnlyText },
    surface: {
      background: m.bg, paper: m.surface, subtle: m.surfaceSubtle,
      input: isLight ? m.surface : m.bg, disabled: m.surfaceDisabled,
      readOnly: isLight ? m.bg : 'rgba(30, 41, 59, 0.65)',
      neutral: m.surfaceSubtle, neutralHover: m.surfaceHover, backdrop: m.backdrop,
    },
    border: {
      default: m.border, hover: m.primary, focus: m.primary,
      neutral: m.border, modalHeader: m.modalHeaderBorder, modalFooter: m.modalFooterBorder,
    },
    focus: {
      outline: m.primary,
      ring: isLight ? 'rgba(44, 94, 173, 0.14)' : 'rgba(96, 165, 250, 0.22)',
      homeOutline: brand.main,
    },
    adornment: m.disabledText,
    selectedItemBg: isLight ? 'rgba(44, 94, 173, 0.1)' : 'rgba(96, 165, 250, 0.18)',
    selectedItemHoverBg: isLight ? 'rgba(44, 94, 173, 0.16)' : 'rgba(96, 165, 250, 0.26)',
    switchTrackOff: isLight ? '#94A3B8' : '#475569',
    switchThumbDisabled: isLight ? '#CBD5E1' : '#475569',
    tin: {
      cellBg: isLight ? m.surface : m.bg, cellBorder: isLight ? '#D0D9E3' : m.border,
      cellFilledBorder: isLight ? '#BFCBD8' : '#475569', cellActiveBorder: m.primary,
      cellActiveBg: isLight ? brand.tint : 'rgba(44, 94, 173, 0.25)',
      cellActiveText: isLight ? '#143C79' : '#DBEAFE', cellText: isLight ? '#17345A' : m.text,
      focusOutline: isLight ? '#085587' : m.primary, cardBorder: m.border,
      heading: isLight ? '#172B4D' : '#F1F5F9', label: isLight ? '#334B6C' : '#CBD5E1',
      divider: isLight ? '#ECF0F5' : m.border, suggestionBorder: isLight ? '#C7D4E7' : m.border,
      suggestionHoverBg: isLight ? '#EDF4FF' : m.primaryLight,
    },
  };
}
