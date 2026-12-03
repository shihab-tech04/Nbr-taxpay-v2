export const FORM_TOKENS = {
  heightSmall: 40,
  heightMedium: 48,
  borderRadius: 12,
  fontSizeInput: '0.875rem',
  fontSizeLabel: '0.875rem',
  fontSizeHelper: '0.875rem',
  paddingX: 14,
  paddingYSmall: 8.5,
  paddingYMedium: 12,
  helperMarginTop: 4,
  adornmentGap: 8,
} as const;

export const BUTTON_TOKENS = {
  heightSmall: 36,
  heightMedium: 40,
  heightAction: 44,
  heightLarge: 48,
  borderRadius: 10,
  controlBorderRadius: 12,
  heroBorderRadius: 12,
  compactRadius: 8,
  pillRadius: 999,
  iconRadius: 8,
  cardRadius: 20,
  fontSizeSmall: '0.875rem',
  fontSizeMedium: '0.875rem',
  fontSizeLarge: '0.90625rem',
  paddingSmall: '6px 14px',
  paddingMedium: '8px 18px',
  paddingLarge: '10px 24px',
  iconGap: 8,
  iconSizeSmall: 16,
  iconSizeMedium: 18,
} as const;

export const MODAL_TOKENS = {
  controlRadius: 12,
  cardRadius: 16,
  modalRadius: 24,
  mobileSheetTopRadius: 18,
  shadows: {
    control: '0 1px rgb(0 0 0 / 5%)',
    card: '0 1px rgb(0 0 0 / 5%)',
    modal: '0 6px 20px rgb(0 0 0 / 12%)',
  },
  widths: {
    compact: 444,
    login: 700,
    chooser: 720,
    result: 760,
    travelSingle: 1000,
    embedded: 1160,
  },
} as const;

export const SELECTION_TOKENS = {
  controlSizeSmall: 18,
  controlSizeMedium: 20,
  cardMinHeightDesktop: 65,
  cardMinHeightMobile: 56,
  cardPaddingDesktop: '13px 14px',
  cardPaddingMobile: '11px 12px',
  cardBorderRadius: 10,
  cardGap: 11,
  labelFontSizeSmall: '0.875rem',
  labelFontSizeMedium: '0.875rem',
  descriptionFontSize: '0.875rem',
  groupGap: 12,
} as const;

export const TIN_TOKENS = {
  defaultLength: 12,
  heightDesktop: 46,
  heightMobile: 44,
  cellGapDesktop: 4,
  cellGapMobile: 3,
  cellRadiusDesktop: 7,
  cellRadiusMobile: 5,
  cardRadius: 10,
  resultCardRadius: 12,
  suggestionsMaxHeight: 190,
} as const;
