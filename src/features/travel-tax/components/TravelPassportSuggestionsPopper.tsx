import React, { useEffect } from 'react';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import { useTheme } from '@mui/material/styles';
import { AppButton } from '../../../design-system/buttons';
import { getThemeColors, MODAL_TOKENS, TIN_TOKENS } from '../../../design-system/theme';
import { maskPassport } from '../travelTaxLogic';
import type { SamplePassportEntry } from '../travelTaxTypes';

interface TravelPassportSuggestionsPopperProps {
  id: string;
  open: boolean;
  anchorEl: HTMLElement | null;
  options: readonly SamplePassportEntry[];
  activeIndex: number;
  isBn: boolean;
  onSelect: (entry: SamplePassportEntry) => void;
  listRef: React.RefObject<HTMLDivElement | null>;
}

export const TravelPassportSuggestionsPopper: React.FC<TravelPassportSuggestionsPopperProps> = ({
  id,
  open,
  anchorEl,
  options,
  activeIndex,
  isBn,
  onSelect,
  listRef,
}) => {
  const theme = useTheme();
  const colors = getThemeColors(theme.palette.mode);
  const anchorWidth = anchorEl?.getBoundingClientRect().width;

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(`[data-option-index="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, listRef, open, options.length]);

  return (
    <Popper
      open={Boolean(open && anchorEl && options.length > 0)}
      anchorEl={anchorEl}
      placement="bottom-start"
      modifiers={[
        { name: 'flip', enabled: true },
        { name: 'preventOverflow', enabled: true, options: { boundary: 'viewport', padding: 8 } },
      ]}
      sx={{
        zIndex: MODAL_TOKENS.zIndex.modalPopup,
        width: anchorWidth ? `${anchorWidth}px` : undefined,
        maxWidth: 'calc(100vw - 16px)',
      }}
    >
      <Paper
        ref={listRef}
        id={id}
        role="listbox"
        aria-label={isBn ? 'নমুনা বাংলাদেশি পাসপোর্ট' : 'Sample Bangladeshi passports'}
        elevation={6}
        sx={{
          mt: 0.5,
          p: 0.5,
          maxHeight: 220,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          borderRadius: `${TIN_TOKENS.cardRadius}px`,
          border: `1px solid ${colors.tin.suggestionBorder}`,
          backgroundImage: 'none',
        }}
      >
        {options.map((s, idx) => (
          <AppButton
            key={s.passportNumber}
            id={`bd-suggest-${s.passportNumber}`}
            data-option-index={idx}
            role="option"
            aria-selected={idx === activeIndex}
            type="button"
            actionType="secondary"
            surface={idx === activeIndex ? 'soft' : 'ghost'}
            size="small"
            fullWidth
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => onSelect(s)}
            sx={{ justifyContent: 'space-between', textTransform: 'none', fontSize: '0.875rem' }}
          >
            <span className="font-mono font-semibold text-citizen-text">{s.passportNumber}</span>
            <span className="text-citizen-muted truncate ml-2">{maskPassport(s.passportNumber)} · {s.passengerName}</span>
          </AppButton>
        ))}
      </Paper>
    </Popper>
  );
};
