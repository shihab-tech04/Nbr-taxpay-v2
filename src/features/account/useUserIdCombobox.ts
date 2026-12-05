import { useEffect, useRef, useState } from 'react';
import type React from 'react';
import type { AppAutocompleteOption } from '../../design-system/forms';

export function resolveNextComboboxIndex(
  current: number,
  length: number,
  key: 'ArrowDown' | 'ArrowUp' | 'Home' | 'End'
): number {
  if (length <= 0) return -1;
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  if (key === 'ArrowDown') return current < 0 || current >= length - 1 ? 0 : current + 1;
  return current <= 0 ? length - 1 : current - 1;
}

export function useUserIdCombobox(params: {
  options: readonly AppAutocompleteOption[];
  allowed: boolean;
  onSelect: (value: string) => void;
}) {
  const { options, allowed, onSelect } = params;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const blurTimerRef = useRef<number | null>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);

  const clearBlurTimer = () => {
    if (blurTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
  };

  useEffect(() => () => clearBlurTimer(), []);

  useEffect(() => {
    if (!open || activeIndex < 0 || activeIndex >= options.length) return;
    optionRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, open, options.length]);

  const effectiveActiveIndex = open && activeIndex >= 0 && activeIndex < options.length ? activeIndex : -1;
  const canOpen = open && allowed && options.length > 0;

  const openList = (nextIdx = -1) => {
    clearBlurTimer();
    setOpen(true);
    setActiveIndex(nextIdx);
  };

  const closeList = () => {
    clearBlurTimer();
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleSelect = (value: string) => {
    clearBlurTimer();
    onSelect(value);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleBlur = () => {
    clearBlurTimer();
    if (typeof window === 'undefined') {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    blurTimerRef.current = window.setTimeout(() => {
      blurTimerRef.current = null;
      setOpen(false);
      setActiveIndex(-1);
    }, 150);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      if (canOpen) {
        e.preventDefault();
        e.stopPropagation();
        closeList();
      }
      return;
    }
    if (e.key === 'Tab') {
      closeList();
      return;
    }
    if (!allowed) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || (canOpen && (e.key === 'Home' || e.key === 'End'))) {
      if (options.length === 0) return;
      e.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex(resolveNextComboboxIndex(effectiveActiveIndex, options.length, e.key));
      return;
    }
    if (e.key === 'Enter' && canOpen && effectiveActiveIndex >= 0) {
      e.preventDefault();
      const target = options[effectiveActiveIndex];
      if (target) handleSelect(target.value);
    }
  };

  return {
    canOpen,
    activeIndex: effectiveActiveIndex,
    optionRefs,
    openList,
    closeList,
    handleBlur,
    handleKeyDown,
    handleSelect,
    clearBlurTimer,
  };
}
