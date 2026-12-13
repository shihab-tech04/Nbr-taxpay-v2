import React from 'react';

export const MODAL_SURFACE_CLASSES = {
  paper: 'border border-citizen-border bg-citizen-surface',
  headerDefault:
    'flex flex-nowrap items-center justify-between gap-2.5 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-citizen-border bg-citizen-surface shrink-0',
  headerV1:
    'taxpay-modal-header-v1 flex flex-nowrap items-center justify-between gap-2.5 sm:gap-3 px-3 py-2.5 sm:px-[22px] sm:py-[14px] border-b border-citizen-border bg-citizen-surface shrink-0',
  sheetHeaderDefault:
    'flex flex-nowrap items-center justify-between gap-2.5 px-3 sm:px-4 py-2.5 border-b border-citizen-border bg-citizen-surface shrink-0',
  sheetHeaderV1:
    'taxpay-modal-header-v1 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b border-citizen-border bg-citizen-surface shrink-0',
  footerDefault:
    'taxpay-modal-footer-row px-4 sm:px-6 py-3.5 sm:py-4 bg-citizen-surface-subtle border-t border-citizen-border shrink-0',
  footerV1:
    'taxpay-modal-footer-row px-4 sm:px-6 py-3.5 bg-citizen-surface-subtle border-t border-citizen-border shrink-0',
  sheetFooter:
    'taxpay-modal-footer-row px-3 sm:px-4 py-3 bg-citizen-surface-subtle border-t border-citizen-border shrink-0',
} as const;

export const MOBILE_SHEET_MEDIA_QUERY = '(max-width:650px)';

export const MOBILE_SHEET_TRANSITION_EASING = {
  enter: 'cubic-bezier(0.22, 1, 0.36, 1)',
  exit: 'cubic-bezier(0.4, 0, 1, 1)',
} as const;

export function getMobileSheetTransitionDuration(prefersReducedMotion: boolean): number | { enter: number; exit: number } {
  return prefersReducedMotion ? 0 : { enter: 320, exit: 240 };
}

export const MOBILE_SHEET_PAPER_SX = {
  m: 0,
  width: '100% !important',
  maxWidth: '100% !important',
  height: 'auto !important',
  maxHeight: 'min(88dvh, calc(100dvh - 56px - env(safe-area-inset-top))) !important',
  borderTopLeftRadius: 'var(--taxpay-radius-sheet-top, 18px)',
  borderTopRightRadius: 'var(--taxpay-radius-sheet-top, 18px)',
  borderBottomLeftRadius: 0,
  borderBottomRightRadius: 0,
  borderLeft: 0,
  borderRight: 0,
  borderBottom: 0,
  willChange: 'transform',
} as const;

export function hasModalActions(node: React.ReactNode): boolean {
  if (node === null || node === undefined || typeof node === 'boolean') return false;
  if (Array.isArray(node)) return node.some((item) => hasModalActions(item));
  if (React.isValidElement(node) && node.type === React.Fragment) {
    return hasModalActions((node.props as { children?: React.ReactNode }).children);
  }
  return true;
}
