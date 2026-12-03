export const MODAL_SURFACE_CLASSES = {
  paper: 'border border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900',
  headerDefault:
    'flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 shrink-0',
  headerV1:
    'flex flex-wrap sm:grid sm:grid-cols-[minmax(44px,auto)_1fr_minmax(44px,auto)] items-center gap-2 px-4 sm:px-5 py-3 border-b border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 shrink-0',
  sheetHeaderDefault:
    'flex items-center justify-between gap-2 px-4 py-2.5 border-b border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 shrink-0',
  sheetHeaderV1:
    'flex flex-wrap sm:grid sm:grid-cols-[minmax(44px,auto)_1fr_minmax(44px,auto)] items-center gap-2 px-4 py-2.5 border-b border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 shrink-0',
  footerDefault:
    'px-6 py-4 bg-citizen-surface-subtle dark:bg-slate-800/60 border-t border-citizen-border dark:border-slate-800 shrink-0',
  footerV1:
    'bg-citizen-surface-subtle dark:bg-slate-800/60 border-t border-citizen-border dark:border-slate-800 shrink-0 justify-between gap-3 flex-wrap',
  sheetFooter:
    'px-4 py-3 bg-citizen-surface-subtle dark:bg-slate-800/60 border-t border-citizen-border dark:border-slate-800 shrink-0',
} as const;
