import { useCallback, useEffect, useState, useSyncExternalStore, type RefObject } from 'react';

export function useDesktopWorkspaceMedia(serverFallback = true): boolean {
  const query = '(min-width: 901px)';
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {};
      }
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    []
  );

  const getSnapshot = () => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return serverFallback;
    }
    return window.matchMedia(query).matches;
  };

  return useSyncExternalStore(subscribe, getSnapshot, () => serverFallback);
}

/**
 * Shared accessible menu controller for V1 anchored menus (rail Pay menu,
 * mobile bottom-dock Pay menu, and PublicHomeHeader profile menu).
 */
export function useAnchoredMenuKeyboard(params: {
  open: boolean;
  onClose: () => void;
  containerRef: RefObject<HTMLElement | null>;
  triggerRef: RefObject<HTMLElement | null>;
  itemSelector?: string;
}) {
  const { open, onClose, containerRef, triggerRef, itemSelector = '[role="menuitem"]' } = params;

  useEffect(() => {
    if (!open) return;
    containerRef.current?.querySelector<HTMLElement>(itemSelector)?.focus();

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && !containerRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        onClose();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        triggerRef.current?.focus();
        return;
      }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        const items = [...(containerRef.current?.querySelectorAll<HTMLElement>(itemSelector) ?? [])];
        if (!items.length) return;
        event.preventDefault();
        const active = items.indexOf(document.activeElement as HTMLElement);
        const nextIdx =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? items.length - 1
              : event.key === 'ArrowDown'
                ? (active + 1) % items.length
                : active <= 0
                  ? items.length - 1
                  : active - 1;
        items[nextIdx]?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [containerRef, itemSelector, onClose, open, triggerRef]);
}

/** Tracks whether a form control is focused so mobile bottom dock avoids keyboard overlap. */
export function useMobileInputFocused(): boolean {
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    let rafId: number | null = null;
    const isInput = (target: EventTarget | null) =>
      target instanceof HTMLElement && Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));

    const onFocusIn = (event: FocusEvent) => {
      if (rafId !== null) { window.cancelAnimationFrame(rafId); rafId = null; }
      setFocused(isInput(event.target));
    };
    const onFocusOut = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setFocused(isInput(document.activeElement));
      });
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  return focused;
}

/** Shared accessible focus trap, Escape dismiss, body scroll lock & focus restore for modal dialogs. */
export function useModalDialogFocusTrap(
  open: boolean,
  onClose: () => void,
  dialogRef: RefObject<HTMLElement | null>,
  options?: { isTopmost?: boolean; isSubOverlayBlocked?: () => boolean }
) {
  const isTopmost = options?.isTopmost ?? true;
  const isSubOverlayBlocked = options?.isSubOverlayBlocked;
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    dialog?.querySelector<HTMLElement>('button:not([disabled]), a[href], input:not([disabled])')?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTopmost || isSubOverlayBlocked?.()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusables = [
        ...dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ),
      ].filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? focusables[focusables.length - 1] : focusables[0]).focus();
        return;
      }
      if (event.shiftKey && document.activeElement === focusables[0]) {
        event.preventDefault();
        focusables[focusables.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === focusables[focusables.length - 1]) {
        event.preventDefault();
        focusables[0].focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [dialogRef, isSubOverlayBlocked, isTopmost, onClose, open]);
}
