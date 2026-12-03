import React, { useEffect, useId, useRef } from 'react';
import { Drawer } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { DirtyCloseBanner } from './DirtyCloseBanner';
import { ModalHeaderBar } from './ModalHeaderBar';
import { MODAL_SURFACE_CLASSES } from './modalSurfaceClasses';
import { hasBlockingSubOverlay, useDirtyCloseGuard, useModalFocusRestore } from './useModalHooks';

export type ModalActionsProp = React.ReactNode | ((ctx: { requestClose: () => void }) => React.ReactNode);

export interface AppBottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  actions?: ModalActionsProp;
  className?: string;
  contentClassName?: string;
  headerVariant?: 'default' | 'v1';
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
  headerActions?: React.ReactNode;
  fullHeightMobile?: boolean;
  progressBar?: { percent: number; barColorClass?: string; label?: string };
  focusStepKey?: string;
  id?: string;
  manageFocusRestore?: boolean;
  inheritedStack?: { stackIndex: number; isTopmost: boolean; modalZIndex: number };
  onTransitionExited?: () => void;
  previewLockBody?: boolean;
}

export const AppBottomSheet: React.FC<AppBottomSheetProps> = ({
  open, onClose, title, subtitle, children, actions, className = '', contentClassName = 'p-4 sm:p-6',
  headerVariant = 'default', disablePortal = false, disableEscapeKeyDown = false, disableBackdropClick = false,
  isDirty = false, confirmCloseMessage, onSaveDraft, dirtyCancelLabel, onBack, backLabel,
  showClose = true, closeLabel, headerActions, fullHeightMobile = false, progressBar, focusStepKey, id,
  manageFocusRestore = true, inheritedStack, onTransitionExited: externalOnTransitionExited, previewLockBody = false,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const resolvedBackLabel = backLabel ?? (isBn ? 'পেছনে যান' : 'Go back');
  const resolvedCloseLabel = closeLabel ?? (isBn ? 'বন্ধ করুন' : 'Close sheet');
  const generatedId = useId();
  const titleId = id ? `${id}-title` : `sheet-title-${generatedId}`;

  const ownStack = useModalFocusRestore(open, {
    enabled: manageFocusRestore,
    modalId: id,
  });
  const handleTransitionExited = ownStack.handleTransitionExited;
  const stackIndex = inheritedStack?.stackIndex ?? ownStack.stackIndex;
  const isTopmost = inheritedStack?.isTopmost ?? ownStack.isTopmost;
  const modalZIndex = inheritedStack?.modalZIndex ?? ownStack.modalZIndex;
  const { showDiscardPrompt, containerRef, requestClose, confirmDiscard, cancelDiscard } =
    useDirtyCloseGuard(open, isDirty, onClose, { disableBackdropClick, disableEscapeKeyDown });
  const resolvedActions = typeof actions === 'function' ? actions({ requestClose: () => requestClose() }) : actions;

  const prevStepKeyRef = useRef<string | undefined>(focusStepKey);
  useEffect(() => {
    if (!open || !focusStepKey || prevStepKeyRef.current === focusStepKey) { prevStepKeyRef.current = focusStepKey; return; }
    prevStepKeyRef.current = focusStepKey;
    const raf = window.requestAnimationFrame(() => containerRef.current?.scrollTo({ top: 0, left: 0 }));
    return () => window.cancelAnimationFrame(raf);
  }, [open, focusStepKey, containerRef]);

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={(_event, reason) => {
        if (!isTopmost) return;
        if (reason === 'escapeKeyDown' && typeof document !== 'undefined' && hasBlockingSubOverlay(document)) return;
        requestClose(reason);
      }}
      onTransitionExited={() => {
        handleTransitionExited();
        externalOnTransitionExited?.();
      }}
      disableRestoreFocus
      disablePortal={disablePortal}
      aria-labelledby={title ? titleId : undefined}
      sx={stackIndex > 0 ? { zIndex: modalZIndex } : undefined}
      slotProps={{
        backdrop: stackIndex > 0 ? { invisible: true } : undefined,
        paper: {
          ...(id ? { id } : {}),
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': title ? titleId : undefined,
          'data-modal-topmost': isTopmost ? 'true' : 'false',
          'data-modal-stack-index': String(stackIndex),
          className: `w-full max-w-none m-0 bg-citizen-surface dark:bg-slate-900 border-t border-x border-citizen-border dark:border-slate-800 border-b-0 flex flex-col overflow-hidden ${
            fullHeightMobile ? 'h-[calc(100dvh-12px-env(safe-area-inset-top))] max-h-[calc(100dvh-12px-env(safe-area-inset-top))]' : 'max-h-[calc(100dvh-12px-env(safe-area-inset-top))]'
          } ${className}`,
          style: { paddingBottom: 'env(safe-area-inset-bottom, 0px)' },
        } as Record<string, unknown>,
      }}
    >
      <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-2.5 mb-1 shrink-0" aria-hidden="true" />
      {title && (
        <div
          className={headerVariant === 'v1' ? MODAL_SURFACE_CLASSES.sheetHeaderV1 : MODAL_SURFACE_CLASSES.sheetHeaderDefault}
        >
          <ModalHeaderBar
            headerVariant={headerVariant} titleId={titleId} title={title} subtitle={subtitle}
            onBack={onBack} backLabel={resolvedBackLabel} showClose={showClose} closeLabel={resolvedCloseLabel}
            onRequestClose={() => requestClose()} headerActions={headerActions} isSheet
          />
        </div>
      )}
      {progressBar && (
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressBar.percent)} aria-label={progressBar.label ?? 'Step progress'} className="h-[10px] w-full bg-[#e1e6ee] dark:bg-slate-800 shrink-0 overflow-hidden">
          <div className={`h-full transition-all duration-200 ${progressBar.barColorClass ?? 'bg-citizen-primary'}`} style={{ width: `${Math.max(0, Math.min(100, progressBar.percent))}%` }} />
        </div>
      )}
      <div ref={containerRef} tabIndex={-1} className={`${contentClassName} overflow-y-auto overflow-x-hidden overscroll-contain flex-1 min-h-0 focus:outline-none`}>
        {showDiscardPrompt && (
          <div className={contentClassName === 'p-0' ? 'p-4 pb-0' : ''}>
            <DirtyCloseBanner message={confirmCloseMessage} onSaveDraft={onSaveDraft ? () => { cancelDiscard(false); onSaveDraft(); } : undefined} cancelLabel={dirtyCancelLabel} onConfirmDiscard={confirmDiscard} onCancelDiscard={() => cancelDiscard(true)} />
          </div>
        )}
        {previewLockBody ? (
          <fieldset disabled className="m-0 min-w-0 w-full border-0 p-0" aria-label="Read-only prototype screen">
            {children}
          </fieldset>
        ) : children}
      </div>
      {resolvedActions && (
        <div className={MODAL_SURFACE_CLASSES.sheetFooter}>
          {previewLockBody ? (
            <fieldset disabled className="m-0 min-w-0 w-full border-0 p-0" aria-label="Read-only prototype actions">
              {resolvedActions}
            </fieldset>
          ) : resolvedActions}
        </div>
      )}
    </Drawer>
  );
};
