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
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fullWidth?: boolean;
  className?: string;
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
  open,
  onClose,
  title,
  subtitle,
  children,
  actions,
  maxWidth = 'sm',
  fullWidth = true,
  className = '',
  disablePortal = false,
  disableEscapeKeyDown = false,
  disableBackdropClick = false,
  isDirty = false,
  confirmCloseMessage,
  onSaveDraft,
  dirtyCancelLabel,
  onBack,
  backLabel = 'Go back',
  showClose = true,
  closeLabel = 'Close dialog',
  dividers = false,
  responsiveBottomSheet = false,
  headerActions,
  focusStepKey,
  id,
}) => {
  const generatedId = useId();
  const titleId = id ? `${id}-title` : `dialog-title-${generatedId}`;
  const isMobileViewport = useMediaQuery('(max-width:639.95px)', { noSsr: true });
  const useSheet = responsiveBottomSheet && isMobileViewport && !disablePortal;

  useModalFocusRestore(open && !useSheet);

  const { showDiscardPrompt, containerRef, requestClose, confirmDiscard, cancelDiscard } =
    useDirtyCloseGuard(open, isDirty, onClose, {
      disableBackdropClick,
      disableEscapeKeyDown,
    });

  const prevStepKeyRef = useRef<string | undefined>(focusStepKey);
  useEffect(() => {
    if (!open || !focusStepKey || prevStepKeyRef.current === focusStepKey) {
      prevStepKeyRef.current = focusStepKey;
      return;
    }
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
        open={open}
        onClose={onClose}
        title={title}
        subtitle={subtitle}
        actions={actions}
        className={className}
        disablePortal={disablePortal}
        disableEscapeKeyDown={disableEscapeKeyDown}
        disableBackdropClick={disableBackdropClick}
        isDirty={isDirty}
        confirmCloseMessage={confirmCloseMessage}
        onSaveDraft={onSaveDraft}
        dirtyCancelLabel={dirtyCancelLabel}
        onBack={onBack}
        backLabel={backLabel}
        showClose={showClose}
        closeLabel={closeLabel}
        id={id}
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
      slotProps={{
        paper: {
          ...(id ? { id } : {}),
          className: `rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden ${className}`,
        },
      }}
    >
      {title && (
        <DialogTitle
          id={titleId}
          className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center gap-2 sm:gap-3 min-w-[220px] flex-1">
            {onBack && (
              <AppIconButton size="small" aria-label={backLabel} onClick={onBack}>
                <ArrowLeft size={18} />
              </AppIconButton>
            )}
            <div className="min-w-0">
              <div className="text-base font-bold text-slate-900 dark:text-white break-words">
                {title}
              </div>
              {subtitle && (
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          {(headerActions || showClose) && (
            <div className="flex items-center gap-1 shrink-0 ml-auto">
              {headerActions}
              {showClose && (
                <AppIconButton
                  size="small"
                  aria-label={closeLabel}
                  onClick={() => requestClose()}
                >
                  <X size={18} />
                </AppIconButton>
              )}
            </div>
          )}
        </DialogTitle>
      )}
      <DialogContent ref={containerRef} tabIndex={-1} dividers={dividers} className="p-6 overflow-y-auto focus:outline-none">
        {showDiscardPrompt && (
          <DirtyCloseBanner
            message={confirmCloseMessage}
            onSaveDraft={onSaveDraft ? () => { cancelDiscard(false); onSaveDraft(); } : undefined}
            cancelLabel={dirtyCancelLabel}
            onConfirmDiscard={confirmDiscard}
            onCancelDiscard={() => cancelDiscard(true)}
          />
        )}
        {children}
      </DialogContent>
      {actions && (
        <DialogActions className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800">
          {actions}
        </DialogActions>
      )}
    </Dialog>
  );
};
