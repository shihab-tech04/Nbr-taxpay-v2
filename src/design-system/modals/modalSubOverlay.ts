import { MODAL_TOKENS } from '../theme';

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
    register(id: string) {
      if (!id || order.includes(id)) return;
      order = [...order, id];
      notify();
    },
    unregister(id: string) {
      if (!order.includes(id)) return;
      order = order.filter((item) => item !== id);
      notify();
    },
    getOrder: () => order,
    getIndex: (id: string) => order.indexOf(id),
    isTopmost: (id: string) => order.length > 0 && order[order.length - 1] === id,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const sharedModalStack = createModalStackController();

export function computeModalZIndex(stackIndex: number): number {
  const safeIndex = Math.max(0, stackIndex);
  return Math.min(
    MODAL_TOKENS.zIndex.modalBase + safeIndex * MODAL_TOKENS.zIndex.modalStep,
    MODAL_TOKENS.zIndex.modalMax
  );
}

export interface ScrollLockDocumentLike {
  documentElement: { style: { overflow: string; overscrollBehavior: string } };
  body: { style: { overflow: string; overscrollBehavior: string } };
}

const scrollLockState = new WeakMap<
  ScrollLockDocumentLike,
  {
    count: number;
    htmlOverflow: string;
    htmlOverscroll: string;
    bodyOverflow: string;
    bodyOverscroll: string;
  }
>();

export function acquireModalScrollLock(doc: ScrollLockDocumentLike): () => void {
  let state = scrollLockState.get(doc);
  if (!state) {
    state = {
      count: 0,
      htmlOverflow: doc.documentElement.style.overflow,
      htmlOverscroll: doc.documentElement.style.overscrollBehavior,
      bodyOverflow: doc.body.style.overflow,
      bodyOverscroll: doc.body.style.overscrollBehavior,
    };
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
    const current = scrollLockState.get(doc);
    if (!current) return;
    current.count = Math.max(0, current.count - 1);
    if (current.count === 0) {
      doc.documentElement.style.overflow = current.htmlOverflow;
      doc.documentElement.style.overscrollBehavior = current.htmlOverscroll;
      doc.body.style.overflow = current.bodyOverflow;
      doc.body.style.overscrollBehavior = current.bodyOverscroll;
      scrollLockState.delete(doc);
    }
  };
}

export const SUB_OVERLAY_SELECTOR =
  '[role="listbox"], [role="menu"], .MuiPickersPopper-root, .MuiAutocomplete-popper, [data-searchable-popup-id], .taxpayer-tin-lookup__suggestions, [data-modal-sub-overlay="true"]';

export interface SubOverlayElementLike {
  closest?: (selector: string) => unknown;
  getBoundingClientRect?: () => { width: number; height: number };
}

export interface SubOverlayDocumentLike {
  querySelector: (selector: string) => unknown;
  querySelectorAll?: (selector: string) => ArrayLike<unknown> | Iterable<unknown>;
}

export function isVisibleSubOverlay(node: unknown): boolean {
  if (!node || typeof node !== 'object') {
    return false;
  }
  const el = node as SubOverlayElementLike;
  if (
    typeof el.closest === 'function' &&
    (el.closest('[aria-hidden="true"]') || el.closest('[inert]'))
  ) {
    return false;
  }
  if (typeof window !== 'undefined' && typeof Element !== 'undefined' && node instanceof Element) {
    const style = window.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
    if (rect && (rect.width <= 0 || rect.height <= 0)) {
      return false;
    }
  }
  return true;
}

export function hasBlockingSubOverlay(doc: SubOverlayDocumentLike): boolean {
  if (typeof doc.querySelectorAll === 'function') {
    const nodes = Array.from(doc.querySelectorAll(SUB_OVERLAY_SELECTOR));
    return nodes.some((node) => isVisibleSubOverlay(node));
  }
  return isVisibleSubOverlay(doc.querySelector(SUB_OVERLAY_SELECTOR));
}

export function isFocusInExternalModalPopup(
  el: { closest?: (selector: string) => unknown } | null
): boolean {
  return Boolean(el?.closest?.(SUB_OVERLAY_SELECTOR));
}
