import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { applyPaymentRemarksInput } from '../../shared/challanRemarks';

export const codepointIndexToUtf16Offset = (text: string, codepointIndex: number): number => {
  if (codepointIndex <= 0) return 0;
  return Array.from(text).slice(0, codepointIndex).join('').length;
};

export const syncTextAreaDomState = (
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

export function usePaymentRemarksField(params: {
  value: string;
  onChange: (nextValue: string) => void;
}) {
  const { value, onChange } = params;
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

  return {
    textareaRef,
    displayedValue,
    prevented,
    handleChange,
    handleCompositionStart,
    handleCompositionEnd,
  };
}
