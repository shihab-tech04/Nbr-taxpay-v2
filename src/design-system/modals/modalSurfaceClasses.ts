import React from 'react';

export const MODAL_SURFACE_CLASSES = {
  paper: 'border border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900',
  headerDefault:
    'flex flex-nowrap items-center justify-between gap-2.5 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 shrink-0',
  headerV1:
    'taxpay-modal-header-v1 flex flex-nowrap items-center justify-between gap-2.5 sm:gap-3 px-3 py-2.5 sm:px-[22px] sm:py-[14px] border-b border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 shrink-0',
  sheetHeaderDefault:
    'flex flex-nowrap items-center justify-between gap-2.5 px-3 sm:px-4 py-2.5 border-b border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 shrink-0',
  sheetHeaderV1:
    'taxpay-modal-header-v1 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 shrink-0',
  footerDefault:
    'taxpay-modal-footer-row px-4 sm:px-6 py-3.5 sm:py-4 bg-citizen-surface-subtle dark:bg-slate-800/60 border-t border-citizen-border dark:border-slate-800 shrink-0',
  footerV1:
    'taxpay-modal-footer-row px-4 sm:px-6 py-3.5 bg-citizen-surface-subtle dark:bg-slate-800/60 border-t border-citizen-border dark:border-slate-800 shrink-0',
  sheetFooter:
    'taxpay-modal-footer-row px-3 sm:px-4 py-3 bg-citizen-surface-subtle dark:bg-slate-800/60 border-t border-citizen-border dark:border-slate-800 shrink-0',
} as const;

export function hasModalActions(node: React.ReactNode): boolean {
  if (node === null || node === undefined || typeof node === 'boolean') return false;
  if (Array.isArray(node)) return node.some((item) => hasModalActions(item));
  if (React.isValidElement(node) && node.type === React.Fragment) {
    return hasModalActions((node.props as { children?: React.ReactNode }).children);
  }
  return true;
}
