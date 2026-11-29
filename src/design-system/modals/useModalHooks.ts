import { useEffect, useRef, useState } from 'react';

export function useModalFocusRestore(open: boolean) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (!open && wasOpenRef.current) {
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected) {
        window.requestAnimationFrame(() => prev.focus());
      }
    }
    wasOpenRef.current = open;
  }, [open]);
}

export function useDirtyCloseGuard(
  open: boolean,
  isDirty: boolean,
  onClose: () => void,
  options: { disableBackdropClick?: boolean; disableEscapeKeyDown?: boolean } = {}
) {
  const [showDiscardPrompt, setShowDiscardPrompt] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const previousInsideFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      setShowDiscardPrompt(false);
      previousInsideFocusRef.current = null;
    }
  }, [open]);

  const requestClose = (reason?: 'backdropClick' | 'escapeKeyDown') => {
    if (reason === 'backdropClick' && options.disableBackdropClick) return;
    if (reason === 'escapeKeyDown' && options.disableEscapeKeyDown) return;
    if (isDirty) {
      const active = document.activeElement;
      previousInsideFocusRef.current =
        active instanceof HTMLElement && containerRef.current?.contains(active) ? active : null;
      setShowDiscardPrompt(true);
      return;
    }
    setShowDiscardPrompt(false);
    onClose();
  };

  const requestCloseRef = useRef(requestClose);
  requestCloseRef.current = requestClose;

  useEffect(() => {
    if (!open || options.disableEscapeKeyDown || typeof document === 'undefined') return;
    const handleDocEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector('[role="listbox"], .MuiPickersPopper-root, .MuiAutocomplete-popper')) return;
      const myDialog = containerRef.current?.closest('[role="dialog"], [role="alertdialog"]');
      if (!myDialog) return;
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"]'));
      if (dialogs[dialogs.length - 1] !== myDialog) return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && myDialog.contains(active)) return;
      event.preventDefault();
      requestCloseRef.current('escapeKeyDown');
    };
    document.addEventListener('keydown', handleDocEscape);
    return () => document.removeEventListener('keydown', handleDocEscape);
  }, [open, options.disableEscapeKeyDown]);

  const confirmDiscard = () => {
    setShowDiscardPrompt(false);
    previousInsideFocusRef.current = null;
    onClose();
  };

  const cancelDiscard = (restoreFocus = true) => {
    setShowDiscardPrompt(false);
    const target = previousInsideFocusRef.current;
    previousInsideFocusRef.current = null;
    if (!restoreFocus) return;
    window.requestAnimationFrame(() => {
      if (target && target.isConnected && containerRef.current?.contains(target)) {
        target.focus({ preventScroll: true });
      } else {
        containerRef.current?.focus({ preventScroll: true });
      }
    });
  };

  return {
    showDiscardPrompt: open && showDiscardPrompt,
    containerRef,
    requestClose,
    confirmDiscard,
    cancelDiscard,
  };
}
