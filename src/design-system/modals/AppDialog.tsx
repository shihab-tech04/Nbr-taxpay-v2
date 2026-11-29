import React, { useEffect, useId, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useMediaQuery,
} from '@mui/material';
import { ArrowLeft, X } from 'lucide-react';
import { AppIconButton } from '../buttons';
import { AppBottomSheet } from './AppBottomSheet';
import { DirtyCloseBanner } from './DirtyCloseBanner';
import { useDirtyCloseGuard, useModalFocusRestore } from './useModalHooks';

export interface AppDialogProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false;
  fullWidth?: boolean;
  className?: string;
  contentClassName?: string;
  headerVariant?: 'default' | 'v1';
  progressBar?: { percent: number; barColorClass?: string; label?: string };
  fullHeightMobile?: boolean;
  disablePortal?: boolean;
  disableEscapeKeyDown?: boolean;
  disableBackdropClick?: boolean;
  isDirty?: boolean;
  confirmCloseMessage?: string;
  onSaveDraft?: () => void;
  dirtyCancelLabel?: string;
  onBack?: () => void;
  backLabel?: string;
  showClose?: boolean;
  closeLabel?: string;
  dividers?: boolean;
  responsiveBottomSheet?: boolean;
  headerActions?: React.ReactNode;
  focusStepKey?: string;
  id?: string;
}

export const AppDialog: React.FC<AppDialogProps> = ({
  open, onClose, title, subtitle, children, actions, maxWidth = 'sm', fullWidth = true, className = '',
  contentClassName = 'p-6', headerVariant = 'default', progressBar, fullHeightMobile = false,
  disablePortal = false, disableEscapeKeyDown = false, disableBackdropClick = false, isDirty = false,
  confirmCloseMessage, onSaveDraft, dirtyCancelLabel, onBack, backLabel = 'Go back', showClose = true,
  closeLabel = 'Close dialog', dividers = false, responsiveBottomSheet = false, headerActions, focusStepKey, id,
}) => {
  const generatedId = useId();
  const titleId = id ? `${id}-title` : `dialog-title-${generatedId}`;
  const isMobileViewport = useMediaQuery('(max-width:650px)', { noSsr: true });
  const useSheet = responsiveBottomSheet && isMobileViewport && !disablePortal;
  useModalFocusRestore(open && !useSheet);
  const { showDiscardPrompt, containerRef, requestClose, confirmDiscard, cancelDiscard } =
    useDirtyCloseGuard(open, isDirty, onClose, { disableBackdropClick, disableEscapeKeyDown });

  const prevStepKeyRef = useRef<string | undefined>(focusStepKey);
  useEffect(() => {
    if (!open || !focusStepKey || prevStepKeyRef.current === focusStepKey) { prevStepKeyRef.current = focusStepKey; return; }
    prevStepKeyRef.current = focusStepKey;
    const raf = window.requestAnimationFrame(() => {
      const active = document.activeElement;
      if (!active || active === document.body) containerRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, focusStepKey, containerRef]);

  if (useSheet) {
    return (
      <AppBottomSheet
        open={open} onClose={onClose} title={title} subtitle={subtitle} actions={actions} className={className}
        disablePortal={disablePortal} disableEscapeKeyDown={disableEscapeKeyDown} disableBackdropClick={disableBackdropClick}
        isDirty={isDirty} confirmCloseMessage={confirmCloseMessage} onSaveDraft={onSaveDraft} dirtyCancelLabel={dirtyCancelLabel}
        onBack={onBack} backLabel={backLabel} showClose={showClose} closeLabel={closeLabel}
        headerActions={headerActions} fullHeightMobile={fullHeightMobile} progressBar={progressBar} id={id}
      >
        {children}
      </AppBottomSheet>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={(_event, reason) => requestClose(reason)}
      maxWidth={maxWidth}
      fullWidth={fullWidth}
      disablePortal={disablePortal}
      aria-labelledby={title ? titleId : undefined}
      sx={responsiveBottomSheet ? {
        '@media (max-width:650px)': {
          '& .MuiDialog-container': { alignItems: 'flex-end', justifyContent: 'center', padding: 0 },
        },
      } : undefined}
      slotProps={{
        paper: {
          ...(id ? { id } : {}),
          className: `rounded-2xl border border-[#d6deea] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col ${className}`,
          sx: responsiveBottomSheet ? {
            '@media (max-width:650px)': {
              m: 0, width: '100% !important', maxWidth: '100% !important', borderRadius: '18px 18px 0 0',
              borderBottom: 0, maxHeight: 'calc(100dvh - 12px - env(safe-area-inset-top))',
              height: fullHeightMobile ? 'calc(100dvh - 12px - env(safe-area-inset-top))' : 'auto',
              paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            },
          } : undefined,
        },
      }}
    >
      {title && (
        <DialogTitle
          id={titleId}
          className={headerVariant === 'v1'
            ? 'grid grid-cols-[minmax(44px,auto)_1fr_minmax(44px,auto)] items-center gap-2 px-4 sm:px-5 py-3 border-b border-[#e2e6eb] dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0'
            : 'flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800 shrink-0'}
        >
          {headerVariant === 'v1' ? (
            <>
              <div className="flex items-center justify-start">
                {onBack ? (
                  <AppIconButton size="small" aria-label={backLabel} onClick={onBack} sx={{ width: 44, height: 44, borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
                    <ArrowLeft size={18} />
                  </AppIconButton>
                ) : <span className="w-[44px] h-[44px] hidden sm:inline-block" aria-hidden="true" />}
              </div>
              <div className="min-w-0 text-center">
                <div className="text-base sm:text-lg font-bold text-[#17243c] dark:text-white break-words">{title}</div>
                {subtitle && <p className="text-sm text-[#5c6d84] dark:text-slate-400 mt-0.5 mb-0">{subtitle}</p>}
              </div>
              <div className="flex items-center justify-end gap-1.5 shrink-0">
                {headerActions}
                {showClose && (
                  <AppIconButton size="small" aria-label={closeLabel} onClick={() => requestClose()} sx={{ width: 44, height: 44, borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
                    <X size={18} />
                  </AppIconButton>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 sm:gap-3 min-w-[220px] flex-1">
                {onBack && <AppIconButton size="small" aria-label={backLabel} onClick={onBack}><ArrowLeft size={18} /></AppIconButton>}
                <div className="min-w-0">
                  <div className="text-base font-bold text-slate-900 dark:text-white break-words">{title}</div>
                  {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 mb-0">{subtitle}</p>}
                </div>
              </div>
              {(headerActions || showClose) && (
                <div className="flex items-center gap-1 shrink-0 ml-auto">
                  {headerActions}
                  {showClose && <AppIconButton size="small" aria-label={closeLabel} onClick={() => requestClose()}><X size={18} /></AppIconButton>}
                </div>
              )}
            </>
          )}
        </DialogTitle>
      )}
      {progressBar && (
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressBar.percent)} aria-label={progressBar.label ?? 'Step progress'} className="h-[10px] w-full bg-[#e1e6ee] dark:bg-slate-800 shrink-0 overflow-hidden">
          <div className={`h-full transition-all duration-200 ${progressBar.barColorClass ?? 'bg-[#2d5eac]'}`} style={{ width: `${Math.max(0, Math.min(100, progressBar.percent))}%` }} />
        </div>
      )}
      <DialogContent ref={containerRef} tabIndex={-1} dividers={dividers} className={`${contentClassName} overflow-y-auto overflow-x-hidden overscroll-contain min-h-0 flex-1 focus:outline-none`}>
        {showDiscardPrompt && (
          <DirtyCloseBanner message={confirmCloseMessage} onSaveDraft={onSaveDraft ? () => { cancelDiscard(false); onSaveDraft(); } : undefined} cancelLabel={dirtyCancelLabel} onConfirmDiscard={confirmDiscard} onCancelDiscard={() => cancelDiscard(true)} />
        )}
        {children}
      </DialogContent>
      {actions && (
        <DialogActions className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 shrink-0">{actions}</DialogActions>
      )}
    </Dialog>
  );
};
