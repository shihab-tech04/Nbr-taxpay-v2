import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

export interface ModalStackController {
  register: (id: string) => void;
  unregister: (id: string) => void;
  getOrder: () => readonly string[];
  getIndex: (id: string) => number;
  isTopmost: (id: string) => boolean;
  subscribe: (listener: () => void) => () => void;
}

export function createModalStackController(): ModalStackController {
  let order: string[] = [];
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((fn) => fn());
  return {
    register(id: string) { if (!id || order.includes(id)) return; order = [...order, id]; notify(); },
    unregister(id: string) { if (!order.includes(id)) return; order = order.filter((i) => i !== id); notify(); },
    getOrder: () => order,
    getIndex: (id: string) => order.indexOf(id),
    isTopmost: (id: string) => order.length > 0 && order[order.length - 1] === id,
    subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}

export const sharedModalStack = createModalStackController();

export function computeModalZIndex(stackIndex: number): number {
  return Math.min(1300 + Math.max(0, stackIndex) * 10, 1490);
}

export interface ScrollLockDocumentLike {
  documentElement: { style: { overflow: string; overscrollBehavior: string } };
  body: { style: { overflow: string; overscrollBehavior: string } };
}

const scrollLockState = new WeakMap<ScrollLockDocumentLike, { count: number; htmlOverflow: string; htmlOverscroll: string; bodyOverflow: string; bodyOverscroll: string }>();

export function acquireModalScrollLock(doc: ScrollLockDocumentLike): () => void {
  let state = scrollLockState.get(doc);
  if (!state) {
    state = { count: 0, htmlOverflow: doc.documentElement.style.overflow, htmlOverscroll: doc.documentElement.style.overscrollBehavior, bodyOverflow: doc.body.style.overflow, bodyOverscroll: doc.body.style.overscrollBehavior };
    scrollLockState.set(doc, state);
  }
  state.count += 1;
  doc.documentElement.style.overflow = 'hidden';
  doc.documentElement.style.overscrollBehavior = 'contain';
  doc.body.style.overflow = 'hidden';
  doc.body.style.overscrollBehavior = 'contain';
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const cur = scrollLockState.get(doc);
    if (!cur) return;
    cur.count = Math.max(0, cur.count - 1);
    if (cur.count === 0) {
      doc.documentElement.style.overflow = cur.htmlOverflow;
      doc.documentElement.style.overscrollBehavior = cur.htmlOverscroll;
      doc.body.style.overflow = cur.bodyOverflow;
      doc.body.style.overscrollBehavior = cur.bodyOverscroll;
      scrollLockState.delete(doc);
    }
  };
}

const SUB_OVERLAY_SELECTOR = '[role="listbox"], [role="menu"], .MuiPickersPopper-root, .MuiAutocomplete-popper, [data-searchable-popup-id], .taxpayer-tin-lookup__suggestions, [data-modal-sub-overlay="true"]';
export interface SubOverlayElementLike {
  closest?: (sel: string) => unknown;
  getBoundingClientRect?: () => { width: number; height: number };
}
export interface SubOverlayDocumentLike {
  querySelector: (sel: string) => unknown;
  querySelectorAll?: (sel: string) => ArrayLike<unknown> | Iterable<unknown>;
}
const isVisibleSubOverlay = (node: unknown): boolean => {
  if (!node || typeof node !== 'object') return false;
  const el = node as SubOverlayElementLike;
  if (typeof el.closest === 'function' && (el.closest('[aria-hidden="true"]') || el.closest('[inert]'))) {
    return false;
  }
  if (typeof window !== 'undefined' && typeof Element !== 'undefined' && node instanceof Element) {
    const style = window.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if (typeof el.getBoundingClientRect === 'function') {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
    }
  }
  return true;
};
export const hasBlockingSubOverlay = (doc: SubOverlayDocumentLike): boolean => {
  if (typeof doc.querySelectorAll === 'function') {
    return Array.from(doc.querySelectorAll(SUB_OVERLAY_SELECTOR)).some((node) => isVisibleSubOverlay(node));
  }
  return isVisibleSubOverlay(doc.querySelector(SUB_OVERLAY_SELECTOR));
};
export const isFocusInExternalModalPopup = (el: { closest?: (sel: string) => unknown } | null): boolean => Boolean(el?.closest?.(SUB_OVERLAY_SELECTOR));

function isEligibleFocusTrigger(node: Element | null, modalId?: string): node is HTMLElement {
  if (!(node instanceof HTMLElement) || node === document.body || node === document.documentElement) return false;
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
    return () => { unsubscribe(); sharedModalStack.unregister(stackId); releaseLock(); };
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
    queueMicrotask(() => { if (!isOpenRef.current && isMountedRef.current) restoreTarget(prev); });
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
  useEffect(() => { if (!open) { setShowDiscardPrompt(false); previousInsideFocusRef.current = null; } }, [open]);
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
  const confirmDiscard = () => { setShowDiscardPrompt(false); previousInsideFocusRef.current = null; onClose(); };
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
