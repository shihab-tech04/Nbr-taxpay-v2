import { useEffect, useRef, useState } from 'react';
import {
  createInitialMobileNavScrollState,
  stepMobileNavScrollState,
} from './mobileNavScrollState';

export function usePublicMobileNavCompact({
  disabled = false,
  desktopMinWidth = 960,
}: { disabled?: boolean; desktopMinWidth?: number } = {}) {
  const [compact, setCompact] = useState(false);
  const scrollStateRef = useRef(createInitialMobileNavScrollState(0));
  const disabledRef = useRef(disabled);
  const inputFocusedRef = useRef(false);

  useEffect(() => {
    disabledRef.current = disabled;
    if (disabled) {
      scrollStateRef.current = createInitialMobileNavScrollState(
        typeof window !== 'undefined' ? window.scrollY : 0
      );
      setCompact(false);
    }
  }, [disabled]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    scrollStateRef.current = createInitialMobileNavScrollState(window.scrollY);
    const isInput = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));

    const onScroll = () => {
      const next = stepMobileNavScrollState(scrollStateRef.current, {
        scrollY: window.scrollY,
        isDesktop: window.matchMedia(`(min-width: ${desktopMinWidth}px)`).matches,
        disabled: disabledRef.current || inputFocusedRef.current,
      });
      const prevCompact = scrollStateRef.current.compact;
      scrollStateRef.current = next;
      if (next.compact !== prevCompact) {
        setCompact(next.compact);
      }
    };

    const onResize = () => {
      if (window.innerWidth >= desktopMinWidth) {
        scrollStateRef.current = createInitialMobileNavScrollState(window.scrollY);
        setCompact(false);
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      const focused = isInput(event.target);
      inputFocusedRef.current = focused;
      if (focused) {
        scrollStateRef.current = createInitialMobileNavScrollState(window.scrollY);
        setCompact(false);
      }
    };

    const onFocusOut = () => {
      window.requestAnimationFrame(() => {
        inputFocusedRef.current = isInput(document.activeElement);
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, [desktopMinWidth]);

  const resetCompact = () => {
    // Rebase at the current scrollY so intermediate scroll-to-top events count as
    // upward movement rather than a downward gesture from a fictitious zero (V1 7043693d).
    scrollStateRef.current = createInitialMobileNavScrollState(
      typeof window !== 'undefined' ? window.scrollY : 0
    );
    setCompact(false);
  };

  return { compact, resetCompact };
}
