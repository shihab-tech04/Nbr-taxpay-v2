import React, { useEffect, useId, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useMediaQuery,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { MODAL_TOKENS } from '../theme';
import { AppBottomSheet, type ModalActionsProp } from './AppBottomSheet';
import { DirtyCloseBanner } from './DirtyCloseBanner';
import { ModalHeaderBar } from './ModalHeaderBar';
import { MODAL_SURFACE_CLASSES } from './modalSurfaceClasses';
import { hasBlockingSubOverlay, useDirtyCloseGuard, useModalFocusRestore } from './useModalHooks';

export type AppDialogModalSize = keyof typeof MODAL_TOKENS.widths;

export interface AppDialogProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  actions?: ModalActionsProp;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false;
  modalSize?: AppDialogModalSize;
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
  previewLockBody?: boolean;
}

export const AppDialog: React.FC<AppDialogProps> = ({
  open, onClose, title, subtitle, children, actions, maxWidth = 'sm', modalSize, fullWidth = true, className = '',
  contentClassName = 'p-6', headerVariant = 'default', progressBar, fullHeightMobile = false,
  disablePortal = false, disableEscapeKeyDown = false, disableBackdropClick = false, isDirty = false,
  confirmCloseMessage, onSaveDraft, dirtyCancelLabel, onBack, backLabel, showClose = true,
  closeLabel, dividers = false, responsiveBottomSheet = false, headerActions, focusStepKey, id,
  previewLockBody = false,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const resolvedBackLabel = backLabel ?? (isBn ? 'পেছনে যান' : 'Go back');
  const resolvedCloseLabel = closeLabel ?? (isBn ? 'বন্ধ করুন' : 'Close dialog');
  const generatedId = useId();
  const titleId = id ? `${id}-title` : `dialog-title-${generatedId}`;
  const isMobileViewport = useMediaQuery('(max-width:650px)', { noSsr: true });
  const useSheet = responsiveBottomSheet && isMobileViewport;
  const { handleTransitionExited, stackIndex, isTopmost, modalZIndex } = useModalFocusRestore(open, { modalId: id });
  const { showDiscardPrompt, containerRef, requestClose, confirmDiscard, cancelDiscard } =
    useDirtyCloseGuard(open, isDirty, onClose, { disableBackdropClick, disableEscapeKeyDown });
  const resolvedActions = typeof actions === 'function' ? actions({ requestClose: () => requestClose() }) : actions;

  const prevStepKeyRef = useRef<string | undefined>(focusStepKey);
  useEffect(() => {
    if (!open || !focusStepKey || prevStepKeyRef.current === focusStepKey) { prevStepKeyRef.current = focusStepKey; return; }
    prevStepKeyRef.current = focusStepKey;
    const raf = window.requestAnimationFrame(() => {
      containerRef.current?.scrollTo({ top: 0, left: 0 });
      const active = document.activeElement;
      if (!active || active === document.body) containerRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, focusStepKey, containerRef]);

  if (useSheet) {
    return (
      <AppBottomSheet
        open={open} onClose={onClose} title={title} subtitle={subtitle} actions={actions} className={className}
        contentClassName={contentClassName} headerVariant={headerVariant}
        disablePortal={disablePortal} disableEscapeKeyDown={disableEscapeKeyDown} disableBackdropClick={disableBackdropClick}
        isDirty={isDirty} confirmCloseMessage={confirmCloseMessage} onSaveDraft={onSaveDraft} dirtyCancelLabel={dirtyCancelLabel}
        onBack={onBack} backLabel={resolvedBackLabel} showClose={showClose} closeLabel={resolvedCloseLabel}
        headerActions={headerActions} fullHeightMobile={fullHeightMobile} progressBar={progressBar} focusStepKey={focusStepKey} id={id}
        previewLockBody={previewLockBody} onTransitionExited={handleTransitionExited} manageFocusRestore={false}
        inheritedStack={{ stackIndex, isTopmost, modalZIndex }}
      >
        {children}
      </AppBottomSheet>
    );
  }

  const effectiveMaxWidth = modalSize ? false : maxWidth;
  const mobileSheetSx = responsiveBottomSheet ? {
    '@media (max-width:650px)': {
      m: 0, width: '100% !important', maxWidth: '100% !important', borderRadius: '18px 18px 0 0',
      borderBottom: 0, maxHeight: 'calc(100dvh - 12px - env(safe-area-inset-top))',
      height: fullHeightMobile ? 'calc(100dvh - 12px - env(safe-area-inset-top))' : 'auto',
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    },
  } : undefined;
  const paperSx = modalSize || mobileSheetSx ? { ...(modalSize ? { maxWidth: `${MODAL_TOKENS.widths[modalSize]}px` } : {}), ...mobileSheetSx } : undefined;
  const dialogSx = {
    ...(stackIndex > 0 ? { zIndex: modalZIndex } : {}),
    ...(responsiveBottomSheet ? {
      '@media (max-width:650px)': {
        '& .MuiDialog-container': { alignItems: 'flex-end', justifyContent: 'center', padding: 0 },
      },
    } : {}),
  };

  return (
    <Dialog
      open={open}
      onClose={(_event, reason) => {
        if (!isTopmost) return;
        if (reason === 'escapeKeyDown' && typeof document !== 'undefined' && hasBlockingSubOverlay(document)) return;
        requestClose(reason);
      }}
      onTransitionExited={handleTransitionExited}
      disableRestoreFocus
      maxWidth={effectiveMaxWidth}
      fullWidth={fullWidth}
      disablePortal={disablePortal}
      aria-labelledby={title ? titleId : undefined}
      sx={Object.keys(dialogSx).length > 0 ? dialogSx : undefined}
      slotProps={{
        backdrop: stackIndex > 0 ? { invisible: true } : undefined,
        paper: {
          ...(id ? { id } : {}),
          'data-modal-topmost': isTopmost ? 'true' : 'false',
          'data-modal-stack-index': String(stackIndex),
          className: `${MODAL_SURFACE_CLASSES.paper} overflow-hidden flex flex-col ${className}`,
          sx: paperSx,
        } as Record<string, unknown>,
      }}
    >
      {title && (
        <DialogTitle
          id={titleId}
          className={headerVariant === 'v1' ? MODAL_SURFACE_CLASSES.headerV1 : MODAL_SURFACE_CLASSES.headerDefault}
        >
          <ModalHeaderBar
            headerVariant={headerVariant} titleId={titleId} title={title} subtitle={subtitle}
            onBack={onBack} backLabel={resolvedBackLabel} showClose={showClose} closeLabel={resolvedCloseLabel}
            onRequestClose={() => requestClose()} headerActions={headerActions}
          />
        </DialogTitle>
      )}
      {progressBar && (
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressBar.percent)} aria-label={progressBar.label ?? 'Step progress'} className="h-[10px] w-full bg-[#e1e6ee] dark:bg-slate-800 shrink-0 overflow-hidden">
          <div className={`h-full transition-all duration-200 ${progressBar.barColorClass ?? 'bg-citizen-primary'}`} style={{ width: `${Math.max(0, Math.min(100, progressBar.percent))}%` }} />
        </div>
      )}
      <DialogContent
        ref={containerRef}
        tabIndex={-1}
        dividers={dividers}
        sx={contentClassName === 'p-0' ? { p: 0 } : { '&.MuiDialogContent-root': { pt: 3 } }}
        className={`${contentClassName} overflow-y-auto overflow-x-hidden overscroll-contain min-h-0 flex-1 focus:outline-none`}
      >
        {showDiscardPrompt && (
          <div className={contentClassName === 'p-0' ? 'p-4 sm:p-6 pb-0' : ''}>
            <DirtyCloseBanner message={confirmCloseMessage} onSaveDraft={onSaveDraft ? () => { cancelDiscard(false); onSaveDraft(); } : undefined} cancelLabel={dirtyCancelLabel} onConfirmDiscard={confirmDiscard} onCancelDiscard={() => cancelDiscard(true)} />
          </div>
        )}
        {previewLockBody ? (
          <fieldset disabled className="m-0 min-w-0 w-full border-0 p-0" aria-label="Read-only prototype screen">
            {children}
          </fieldset>
        ) : children}
      </DialogContent>
      {resolvedActions && (
        <DialogActions
          sx={headerVariant === 'v1' ? { px: { xs: 2, sm: 3 }, py: 1.75, '& > :not(style) ~ :not(style)': { ml: 0 } } : undefined}
          className={headerVariant === 'v1' ? MODAL_SURFACE_CLASSES.footerV1 : MODAL_SURFACE_CLASSES.footerDefault}
        >
          {previewLockBody ? (
            <fieldset disabled className="m-0 min-w-0 w-full border-0 p-0 flex items-center justify-between gap-3 flex-wrap" aria-label="Read-only prototype actions">
              {resolvedActions}
            </fieldset>
          ) : resolvedActions}
        </DialogActions>
      )}
    </Dialog>
  );
};
