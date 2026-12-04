import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  acquireModalScrollLock,
  computeModalZIndex,
  createModalStackController,
  hasBlockingSubOverlay,
  isFocusInExternalModalPopup,
  sharedModalStack,
  type ModalStackController,
  type ScrollLockDocumentLike,
  type SubOverlayDocumentLike,
  type SubOverlayElementLike,
} from './modalSubOverlay';

export {
  acquireModalScrollLock,
  computeModalZIndex,
  createModalStackController,
  hasBlockingSubOverlay,
  isFocusInExternalModalPopup,
  sharedModalStack,
  type ModalStackController,
  type ScrollLockDocumentLike,
  type SubOverlayDocumentLike,
  type SubOverlayElementLike,
};

function isEligibleFocusTrigger(node: Element | null, modalId?: string): node is HTMLElement {
  if (!(node instanceof HTMLElement) || node === document.body || node === document.documentElement) {
    return false;
  }
  if (modalId) {
    const paper = document.getElementById(modalId);
    const modalRoot = paper?.closest('.MuiModal-root') ?? paper;
    if (modalRoot && modalRoot.contains(node)) return false;
  }
  return true;
}

export function useModalFocusRestore(open: boolean, options: { enabled?: boolean; modalId?: string } = {}) {
  const { enabled = true, modalId } = options;
  const fallbackId = useId();
  const stackId = modalId || `modal-${fallbackId}`;
  const [, setStackTick] = useState(0);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const pendingRestoreRef = useRef(false);
  const isMountedRef = useRef(false);
  const isOpenRef = useRef(open && enabled);
  isOpenRef.current = open && enabled;
  const restoreTarget = useCallback((target: HTMLElement | null) => {
    if (target && target.isConnected) target.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    if (!open || !enabled) return;
    sharedModalStack.register(stackId);
    const unsubscribe = sharedModalStack.subscribe(() => setStackTick((t) => t + 1));
    const releaseLock = typeof document !== 'undefined' ? acquireModalScrollLock(document) : () => {};
    return () => {
      unsubscribe();
      sharedModalStack.unregister(stackId);
      releaseLock();
    };
  }, [open, enabled, stackId]);

  useLayoutEffect(() => {
    isMountedRef.current = true;
    const activeOpen = open && enabled;
    if (activeOpen && !wasOpenRef.current) {
      pendingRestoreRef.current = false;
      if (!previousFocusRef.current && typeof document !== 'undefined' && isEligibleFocusTrigger(document.activeElement, modalId)) {
        previousFocusRef.current = document.activeElement;
      }
    } else if (!activeOpen && wasOpenRef.current) {
      pendingRestoreRef.current = Boolean(previousFocusRef.current);
    } else if (!enabled && !activeOpen) {
      pendingRestoreRef.current = false;
      previousFocusRef.current = null;
    }
    wasOpenRef.current = activeOpen;
    return () => {
      isMountedRef.current = false;
      if (!(wasOpenRef.current || pendingRestoreRef.current) || !enabled) return;
      window.requestAnimationFrame(() => {
        if (isMountedRef.current) return;
        const prev = previousFocusRef.current;
        previousFocusRef.current = null;
        pendingRestoreRef.current = false;
        wasOpenRef.current = false;
        restoreTarget(prev);
      });
    };
  }, [open, enabled, modalId, restoreTarget]);

  const handleTransitionExited = useCallback(() => {
    if (!enabled || isOpenRef.current) return;
    const prev = previousFocusRef.current;
    if (!prev && !pendingRestoreRef.current) return;
    previousFocusRef.current = null;
    pendingRestoreRef.current = false;
    queueMicrotask(() => {
      if (!isOpenRef.current && isMountedRef.current) restoreTarget(prev);
    });
  }, [enabled, restoreTarget]);

  const rawIndex = sharedModalStack.getIndex(stackId);
  const stackIndex = rawIndex === -1 ? 0 : rawIndex;
  const isTopmost = rawIndex === -1 || sharedModalStack.isTopmost(stackId);
  return { handleTransitionExited, stackIndex, isTopmost, modalZIndex: computeModalZIndex(stackIndex) };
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
    if ((reason === 'backdropClick' && options.disableBackdropClick) || (reason === 'escapeKeyDown' && options.disableEscapeKeyDown)) return;
    if (isDirty) {
      const active = document.activeElement;
      previousInsideFocusRef.current = active instanceof HTMLElement && containerRef.current?.contains(active) ? active : null;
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
      if (event.key !== 'Escape' || event.defaultPrevented || hasBlockingSubOverlay(document)) return;
      const myDialog = containerRef.current?.closest('[role="dialog"], [role="alertdialog"]');
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"]'));
      if (!myDialog || dialogs[dialogs.length - 1] !== myDialog) return;
      if (document.activeElement instanceof HTMLElement && myDialog.contains(document.activeElement)) return;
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
      if (target && target.isConnected && containerRef.current?.contains(target)) target.focus({ preventScroll: true });
      else containerRef.current?.focus({ preventScroll: true });
    });
  };
  return { showDiscardPrompt: open && showDiscardPrompt, containerRef, requestClose, confirmDiscard, cancelDiscard };
}
