import React, { useId, useState } from 'react';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import { useRadioGroup } from '@mui/material/RadioGroup';
import {
  isFieldLockedByPreviewPolicy,
  type PublicCapability,
} from '../../shared/previewPolicy';
import { getThemeColors } from '../theme';
import { resolveRadioCardSx } from './radioCardStyle';
import {
  createBlockedSelectionHandlers,
  isSelectionInteractionBlocked,
  useAppRadioGroupContext,
  type SelectionPalette,
  type SelectionSize,
} from './selectionContext';

export interface AppRadioCardProps {
  id?: string;
  name?: string;
  value: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>, checked: boolean) => void;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  errorId?: string;
  size?: SelectionSize;
  palette?: SelectionPalette;
  publicCapability?: PublicCapability;
  previewRestricted?: boolean;
  className?: string;
}

export const AppRadioCard: React.FC<AppRadioCardProps> = ({
  id,
  name,
  value,
  title,
  description,
  checked,
  defaultChecked,
  onChange,
  disabled = false,
  readOnly = false,
  invalid,
  errorId,
  size,
  palette,
  publicCapability,
  previewRestricted,
  className = '',
}) => {
  const muiGroup = useRadioGroup();
  const groupCtx = useAppRadioGroupContext();
  const cardUid = useId();
  const titleId = `${cardUid}-title`;
  const descId = `${cardUid}-desc`;

  const resolvedPalette = palette ?? groupCtx?.palette ?? 'brand';
  const resolvedSize = size ?? groupCtx?.size ?? 'small';
  const resolvedError = invalid ?? groupCtx?.error ?? false;
  const resolvedErrorId = errorId ?? groupCtx?.errorId;
  const resolvedName = name ?? groupCtx?.name ?? muiGroup?.name;

  const previewLocked = isFieldLockedByPreviewPolicy({
    publicCapability: publicCapability ?? groupCtx?.publicCapability ?? 'none',
    previewRestricted: Boolean(previewRestricted || groupCtx?.previewRestricted),
  });
  const effectiveDisabled = Boolean(disabled || groupCtx?.disabled || previewLocked);
  const effectiveReadOnly = Boolean((readOnly || groupCtx?.readOnly) && !effectiveDisabled);
  const isBlocked = isSelectionInteractionBlocked(effectiveDisabled, effectiveReadOnly);
  const { handleClick, handleKeyDown } = createBlockedSelectionHandlers(isBlocked);

  const isStandalone = !muiGroup;
  const isControlled = checked !== undefined;
  const [uncontrolledChecked, setUncontrolledChecked] = useState<boolean>(Boolean(defaultChecked));
  const resolvedChecked = isControlled ? checked : isStandalone ? uncontrolledChecked : undefined;
  const isSelected =
    resolvedChecked !== undefined ? resolvedChecked : muiGroup ? muiGroup.value === value : false;

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>, nextChecked: boolean) => {
    if (isBlocked) {
      event.preventDefault();
      return;
    }
    if (isStandalone && !isControlled) setUncontrolledChecked(nextChecked);
    onChange?.(event, nextChecked);
  };

  return (
    <FormControlLabel
      value={value}
      disabled={effectiveDisabled}
      onClick={handleClick}
      className={[effectiveReadOnly ? 'Mui-readOnly' : '', className].filter(Boolean).join(' ') || undefined}
      sx={resolveRadioCardSx({
        palette: resolvedPalette,
        isSelected,
        resolvedError,
        effectiveDisabled,
        effectiveReadOnly,
      })}
      label={
        <span className="grid gap-0.5 min-w-0">
          <strong id={titleId} className="text-sm font-normal leading-snug text-citizen-text">
            {title}
          </strong>
          {description && (
            <small id={descId} className="text-sm font-normal leading-snug text-citizen-muted">
              {description}
            </small>
          )}
        </span>
      }
      control={
        <Radio
          id={id}
          name={resolvedName}
          value={value}
          checked={resolvedChecked}
          onChange={handleChange}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          disabled={effectiveDisabled}
          size={resolvedSize}
          className={[
            effectiveReadOnly ? 'Mui-readOnly' : '',
            resolvedError ? 'Mui-error' : '',
          ]
            .filter(Boolean)
            .join(' ') || undefined}
          sx={(theme) => {
            const colors = getThemeColors(theme.palette.mode);
            if (resolvedPalette !== 'home') return { p: 0, mt: 0 };
            return {
              p: 0,
              mt: 0,
              '&.Mui-checked': { color: colors.home.radioSelectedBorder },
            };
          }}
          slotProps={{
            input: {
              readOnly: effectiveReadOnly,
              'aria-readonly': effectiveReadOnly || undefined,
              'aria-invalid': resolvedError || undefined,
              'aria-labelledby': titleId,
              'aria-describedby':
                [description ? descId : undefined, resolvedError ? resolvedErrorId : undefined]
                  .filter(Boolean)
                  .join(' ') || undefined,
            },
          }}
        />
      }
    />
  );
};
