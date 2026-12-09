import React from 'react';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import type { SxProps, Theme } from '@mui/material/styles';

export interface AppSegmentedTabOption<T extends string> {
  value: T;
  label: React.ReactNode;
  id?: string;
  ariaControls?: string;
  testId?: string;
  disabled?: boolean;
}

export interface AppSegmentedTabsProps<T extends string> {
  value: T;
  options: readonly AppSegmentedTabOption<T>[];
  onChange: (nextValue: T) => void;
  ariaLabel: string;
  variant?: 'fullWidth' | 'standard' | 'scrollable';
  selectionFollowsFocus?: boolean;
  testId?: string;
  sx?: SxProps<Theme>;
}

const BASE_TABS_SX: SxProps<Theme> = {
  minHeight: 44,
  p: '6px',
  borderRadius: '12px',
  border: '1px solid var(--citizen-border)',
  bgcolor: 'var(--citizen-surface-subtle)',
  '& .MuiTabs-indicator': { display: 'none' },
  '& .MuiTab-root': {
    minHeight: 44,
    minWidth: 0,
    px: 1.5,
    py: 0.75,
    borderRadius: '9px',
    fontSize: '0.875rem',
    fontWeight: 400,
    lineHeight: 1.35,
    whiteSpace: 'normal',
    textAlign: 'center',
    textTransform: 'none',
    color: 'var(--citizen-muted)',
    transition: 'background-color 150ms ease, color 150ms ease',
    '@media (prefers-reduced-motion: reduce)': {
      transition: 'none',
    },
    '&:hover:not(.Mui-selected):not(.Mui-disabled)': {
      bgcolor: 'var(--citizen-surface-hover)',
      color: 'var(--citizen-text)',
    },
    '&:focus-visible': {
      outline: '2px solid var(--citizen-primary)',
      outlineOffset: '2px',
    },
    '&.Mui-disabled': {
      opacity: 0.48,
      cursor: 'not-allowed',
    },
    '&.Mui-selected': {
      bgcolor: 'var(--citizen-surface)',
      color: 'var(--citizen-primary)',
      boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)',
    },
  },
};

export function AppSegmentedTabs<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  variant = 'fullWidth',
  selectionFollowsFocus = true,
  testId,
  sx,
}: AppSegmentedTabsProps<T>) {
  const mergedSx: SxProps<Theme> = sx
    ? [BASE_TABS_SX, ...(Array.isArray(sx) ? sx : [sx])] as SxProps<Theme>
    : BASE_TABS_SX;

  return (
    <Tabs
      value={value}
      onChange={(_, next: T) => onChange(next)}
      aria-label={ariaLabel}
      variant={variant}
      selectionFollowsFocus={selectionFollowsFocus}
      data-testid={testId}
      sx={mergedSx}
    >
      {options.map((opt) => (
        <Tab
          key={opt.value}
          id={opt.id}
          aria-controls={opt.ariaControls}
          data-testid={opt.testId}
          value={opt.value}
          label={opt.label}
          disabled={opt.disabled}
        />
      ))}
    </Tabs>
  );
}
