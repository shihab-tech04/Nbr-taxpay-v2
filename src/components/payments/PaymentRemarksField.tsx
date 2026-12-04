import React, { useEffect, useRef, useState } from 'react';
import { AppTextArea } from '../../design-system/forms';
import {
  applyPaymentRemarksInput,
  isPaymentRemarksValid,
  paymentRemarksCounter,
  paymentRemarksLabel,
  paymentRemarksOptionalLabel,
  paymentRemarksValidationMessage,
} from '../../shared/challanRemarks';
import type { Language } from '../../types/tax';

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

const codepointIndexToUtf16Offset = (text: string, codepointIndex: number): number => {
  if (codepointIndex <= 0) return 0;
  return Array.from(text).slice(0, codepointIndex).join('').length;
};

const syncTextAreaDomState = (
  textarea: HTMLTextAreaElement | null,
  nextValue: string,
  caretCodepointIndex?: number
): void => {
  if (!textarea) return;
  if (textarea.value !== nextValue) {
    textarea.value = nextValue;
  }
  if (typeof caretCodepointIndex === 'number' && typeof textarea.setSelectionRange === 'function') {
    const offset = codepointIndexToUtf16Offset(nextValue, caretCodepointIndex);
    try {
      textarea.setSelectionRange(offset, offset);
    } catch {
      // Ignore selection errors in non-interactive test environments.
    }
  }
};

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
  const [preventedState, setPreventedState] = useState<{ baseValue: string; prevented: boolean }>({
    baseValue: value,
    prevented: false,
  });
  const [compositionDraft, setCompositionDraft] = useState<string | null>(null);
  const composingRef = useRef(false);
  const preComposeValueRef = useRef(value);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const displayedValue = compositionDraft ?? value;
  const prevented = preventedState.baseValue === value && preventedState.prevented;
  const isInvalid = !isPaymentRemarksValid(displayedValue) || Boolean(externalError?.trim());
  const validationMessage = paymentRemarksValidationMessage(displayedValue, language, {
    prevented,
    externalError,
  });
  const resolvedValidationId = validationId ?? `${id}-validation`;
  const counterId = `${id}-counter`;
  const describedBy = validationMessage ? `${counterId} ${resolvedValidationId}` : counterId;

  useEffect(() => {
    if (!composingRef.current && textareaRef.current && textareaRef.current.value !== value) {
      textareaRef.current.value = value;
    }
  }, [value]);

  const commitChange = (baseValue: string, candidateValue: string, target: HTMLTextAreaElement | null) => {
    const result = applyPaymentRemarksInput(baseValue, candidateValue);
    setPreventedState({ baseValue: result.value, prevented: result.prevented });
    onChange(result.value);
    if (result.prevented || result.value !== candidateValue) {
      syncTextAreaDomState(target, result.value, result.caretCodepointIndex);
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const nextRaw = event.target.value;
    const nativeComposing =
      typeof event.nativeEvent === 'object' &&
      event.nativeEvent !== null &&
      'isComposing' in event.nativeEvent &&
      Boolean((event.nativeEvent as InputEvent).isComposing);
    if (composingRef.current || nativeComposing) {
      composingRef.current = true;
      setCompositionDraft(nextRaw);
      return;
    }
    setCompositionDraft(null);
    commitChange(value, nextRaw, event.currentTarget as HTMLTextAreaElement);
  };

  const handleCompositionStart = () => {
    composingRef.current = true;
    preComposeValueRef.current = value;
    setCompositionDraft(value);
  };

  const handleCompositionEnd = (event: React.CompositionEvent<HTMLTextAreaElement>) => {
    composingRef.current = false;
    const baseValue = preComposeValueRef.current;
    const composedValue = event.currentTarget.value;
    setCompositionDraft(null);
    commitChange(baseValue, composedValue, event.currentTarget);
  };

  const containerClass =
    variant === 'card'
      ? 'rounded-xl border border-[#e2e7ec] bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2'
      : variant === 'inline'
        ? 'space-y-2'
        : 'rounded-xl border border-[#e2e7ec] bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2';

  const defaultPlaceholder =
    language === 'bn'
      ? 'চালান বা ইনভয়েস রেফারেন্স লিখুন (ঐচ্ছিক)'
      : 'Add payment remarks or invoice reference (optional)';

  return (
    <div className={containerClass} data-testid={testId}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-[#17243c] dark:text-white">
          <span>{paymentRemarksLabel(language)}</span>{' '}
          <span className="font-normal text-[#506176] dark:text-slate-300">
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
              : 'text-[#506176] dark:text-slate-300'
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
            isInvalid ? 'font-medium text-rose-700 dark:text-rose-400' : 'text-[#506176] dark:text-slate-300'
          }`}
        >
          {validationMessage}
        </p>
      ) : null}
    </div>
  );
};
