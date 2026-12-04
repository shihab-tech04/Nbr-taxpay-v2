import React from 'react';
import { AppTextArea } from '../../design-system/forms';
import {
  isPaymentRemarksValid,
  paymentRemarksCounter,
  paymentRemarksLabel,
  paymentRemarksOptionalLabel,
  paymentRemarksValidationMessage,
} from '../../shared/challanRemarks';
import type { Language } from '../../types/tax';
import { usePaymentRemarksField } from './usePaymentRemarksField';

export interface PaymentRemarksFieldProps {
  id: string;
  language: Language;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  rows?: number;
  minRows?: number;
  maxRows?: number;
  variant?: 'unified' | 'card' | 'inline';
  validationId?: string;
  externalError?: string | null;
  testId?: string;
  inputTestId?: string;
  counterTestId?: string;
  subLabel?: string;
}

export const PaymentRemarksField: React.FC<PaymentRemarksFieldProps> = ({
  id,
  language,
  value,
  onChange,
  placeholder,
  rows = 2,
  minRows,
  maxRows,
  variant = 'unified',
  validationId,
  externalError,
  testId = 'payment-remarks-field',
  inputTestId = 'payment-remarks-input',
  counterTestId,
  subLabel,
}) => {
  const {
    textareaRef,
    displayedValue,
    prevented,
    handleChange,
    handleCompositionStart,
    handleCompositionEnd,
  } = usePaymentRemarksField({ value, onChange });

  const isInvalid = !isPaymentRemarksValid(displayedValue) || Boolean(externalError?.trim());
  const validationMessage = paymentRemarksValidationMessage(displayedValue, language, {
    prevented,
    externalError,
  });
  const resolvedValidationId = validationId ?? `${id}-validation`;
  const counterId = `${id}-counter`;
  const describedBy = validationMessage ? `${counterId} ${resolvedValidationId}` : counterId;

  const containerClass =
    variant === 'inline'
      ? 'space-y-2'
      : 'rounded-xl border border-citizen-border bg-citizen-surface p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2';

  const defaultPlaceholder =
    language === 'bn'
      ? 'চালান বা ইনভয়েস রেফারেন্স লিখুন (ঐচ্ছিক)'
      : 'Add payment remarks or invoice reference (optional)';

  return (
    <div className={containerClass} data-testid={testId}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-citizen-text dark:text-white">
          <span>{paymentRemarksLabel(language)}</span>{' '}
          <span className="font-normal text-citizen-muted dark:text-slate-300">
            {paymentRemarksOptionalLabel(language)}
          </span>
          {subLabel ? <span className="sr-only"> {subLabel}</span> : null}
        </label>
        <span
          id={counterId}
          data-testid="payment-remarks-counter"
          aria-live="polite"
          className={`text-sm font-mono tabular-nums ${
            isInvalid || prevented
              ? 'font-semibold text-rose-700 dark:text-rose-400'
              : 'text-citizen-muted dark:text-slate-300'
          }`}
        >
          {counterTestId ? (
            <span data-testid={counterTestId}>{paymentRemarksCounter(displayedValue, language)}</span>
          ) : (
            paymentRemarksCounter(displayedValue, language)
          )}
        </span>
      </div>
      <AppTextArea
        id={id}
        inputRef={textareaRef}
        value={displayedValue}
        rows={rows}
        minRows={minRows}
        maxRows={maxRows}
        error={isInvalid}
        onChange={handleChange}
        placeholder={placeholder ?? defaultPlaceholder}
        slotProps={{
          htmlInput: {
            'data-testid': inputTestId,
            'aria-label': `${paymentRemarksLabel(language)} ${paymentRemarksOptionalLabel(language)}`,
            'aria-invalid': isInvalid ? 'true' : 'false',
            'aria-describedby': describedBy,
            onCompositionStart: handleCompositionStart,
            onCompositionEnd: handleCompositionEnd,
          } as Record<string, unknown>,
        }}
      />
      {validationMessage ? (
        <p
          id={resolvedValidationId}
          data-testid="payment-remarks-validation"
          role={isInvalid ? 'alert' : 'status'}
          aria-live={isInvalid ? 'assertive' : 'polite'}
          className={`text-sm m-0 ${
            isInvalid ? 'font-medium text-rose-700 dark:text-rose-400' : 'text-citizen-muted dark:text-slate-300'
          }`}
        >
          {validationMessage}
        </p>
      ) : null}
    </div>
  );
};
