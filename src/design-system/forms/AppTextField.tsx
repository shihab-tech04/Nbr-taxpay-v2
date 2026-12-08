import React, { useEffect, useRef, useState } from 'react';
import TextField, { OutlinedTextFieldProps } from '@mui/material/TextField';
import {
  isFieldLockedByPreviewPolicy,
  type PublicCapability,
} from '../../shared/previewPolicy';
import { AppSlotProps, mergeSlotEntry } from './fieldUtils';

export type AppTextFieldProps = Omit<OutlinedTextFieldProps, 'variant'> & {
  variant?: 'outlined';
  readOnly?: boolean;
  publicCapability?: PublicCapability;
  previewRestricted?: boolean;
  surfaceVariant?: 'default' | 'auth';
  adornmentOffset?: 'icon' | 'currency';
};

export const AppTextField: React.FC<AppTextFieldProps> = ({
  variant = 'outlined',
  fullWidth = true,
  size = 'medium',
  disabled = false,
  readOnly = false,
  publicCapability = 'none',
  previewRestricted = false,
  surfaceVariant = 'default',
  adornmentOffset = 'icon',
  slotProps,
  select,
  className,
  value,
  defaultValue,
  onAnimationStart,
  onFocus,
  onBlur,
  onChange,
  ...props
}) => {
  const [focused, setFocused] = useState(false);
  const [autoFilled, setAutoFilled] = useState(false);
  const [hasUncontrolledValue, setHasUncontrolledValue] = useState(
    () => defaultValue !== undefined && defaultValue !== null && String(defaultValue).length > 0
  );
  const prevControlledLenRef = useRef<number>(
    value !== undefined && value !== null ? String(value).length : 0
  );

  const previewLocked = isFieldLockedByPreviewPolicy({ publicCapability, previewRestricted });
  const effectiveDisabled = Boolean(disabled || previewLocked);
  const effectiveReadOnly = Boolean(readOnly || previewLocked);
  const readOnlyClass = effectiveReadOnly && !effectiveDisabled ? 'Mui-readOnly' : undefined;

  const controlledLen = value !== undefined && value !== null ? String(value).length : 0;
  useEffect(() => {
    if (value !== undefined) {
      if (prevControlledLenRef.current > 0 && controlledLen === 0) {
        setAutoFilled(false);
      }
      prevControlledLenRef.current = controlledLen;
    }
  }, [value, controlledLen]);

  const hasValue = value !== undefined ? controlledLen > 0 : hasUncontrolledValue;

  const baseInputSlot: AppSlotProps['input'] = effectiveReadOnly
    ? { readOnly: true, className: readOnlyClass }
    : undefined;

  const preMergedInputSlot = (() => {
    const combined = mergeSlotEntry('input', baseInputSlot, slotProps?.input);
    if (!readOnlyClass || !slotProps?.input || typeof slotProps.input === 'function') {
      return combined;
    }
    const existingClassName =
      typeof slotProps.input.className === 'string' ? slotProps.input.className : '';
    return {
      ...slotProps.input,
      readOnly: effectiveReadOnly || Boolean(slotProps.input.readOnly),
      className: existingClassName ? `${readOnlyClass} ${existingClassName}` : readOnlyClass,
    };
  })();

  const hasStartAdornment = Boolean(
    preMergedInputSlot &&
    typeof preMergedInputSlot === 'object' &&
    'startAdornment' in preMergedInputSlot &&
    preMergedInputSlot.startAdornment
  );

  const callerLockedShrink = Boolean(
    slotProps?.inputLabel &&
    typeof slotProps.inputLabel === 'object' &&
    'shrink' in slotProps.inputLabel &&
    slotProps.inputLabel.shrink !== undefined
  );

  const controlAdornedShrink = Boolean(props.label && hasStartAdornment && !callerLockedShrink);
  const controlShrink = Boolean(props.label && (hasStartAdornment || autoFilled) && !callerLockedShrink);
  const resolvedShrink = focused || hasValue || autoFilled;

  const mergedInputSlot = controlShrink
    ? mergeSlotEntry('input', { notched: resolvedShrink }, preMergedInputSlot)
    : preMergedInputSlot;

  const mergedInputLabelSlot = controlShrink
    ? mergeSlotEntry('inputLabel', { shrink: resolvedShrink }, slotProps?.inputLabel)
    : slotProps?.inputLabel;

  const mergedHtmlInputSlot = mergeSlotEntry(
    'htmlInput',
    effectiveReadOnly ? { readOnly: true } : undefined,
    slotProps?.htmlInput
  );

  const mergedSelectSlot = select
    ? mergeSlotEntry('select', { readOnly: effectiveReadOnly, disabled: effectiveDisabled }, slotProps?.select)
    : slotProps?.select;

  const mergedSlotProps: AppSlotProps = {
    ...slotProps,
    ...(mergedInputSlot ? { input: mergedInputSlot } : {}),
    ...(mergedInputLabelSlot ? { inputLabel: mergedInputLabelSlot } : {}),
    ...(mergedHtmlInputSlot ? { htmlInput: mergedHtmlInputSlot } : {}),
    ...(mergedSelectSlot ? { select: mergedSelectSlot } : {}),
  };

  const composedClassName = [
    className,
    surfaceVariant === 'auth' ? 'taxpay-field-auth' : '',
    controlAdornedShrink
      ? (adornmentOffset === 'currency' ? 'taxpay-field-currency-adorned' : 'taxpay-field-adorned-start')
      : '',
  ].filter(Boolean).join(' ') || undefined;

  return (
    <TextField
      variant={variant}
      fullWidth={fullWidth}
      size={size}
      disabled={effectiveDisabled}
      select={select}
      className={composedClassName}
      value={value}
      defaultValue={defaultValue}
      onAnimationStart={(event) => {
        if (event.animationName === 'mui-auto-fill') {
          setAutoFilled(true);
        } else if (event.animationName === 'mui-auto-fill-cancel') {
          setAutoFilled(false);
        }
        onAnimationStart?.(event);
      }}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        const len = event.target.value.length;
        if (value === undefined) {
          setHasUncontrolledValue(len > 0);
        }
        if (len === 0) {
          setAutoFilled(false);
        }
        onBlur?.(event);
      }}
      onChange={(event) => {
        const nextLen = event.target.value.length;
        if (value === undefined) {
          setHasUncontrolledValue(nextLen > 0);
        }
        if (nextLen === 0) {
          setAutoFilled(false);
        }
        onChange?.(event);
      }}
      slotProps={mergedSlotProps}
      {...props}
    />
  );
};
