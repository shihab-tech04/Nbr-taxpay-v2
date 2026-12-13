import React, { useEffect, useId, useRef } from 'react';
import { Drawer, useMediaQuery } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { MODAL_TOKENS } from '../theme';
import { DirtyCloseAlertDialog } from './DirtyCloseAlertDialog';
import { ModalHeaderBar } from './ModalHeaderBar';
import { ModalProgressBar, type ModalProgressBarProps } from './ModalProgressBar';
import {
  getMobileSheetTransitionDuration,
  hasModalActions,
  MOBILE_SHEET_PAPER_SX,
  MOBILE_SHEET_TRANSITION_EASING,
  MODAL_SURFACE_CLASSES,
} from './modalSurfaceClasses';
import { hasBlockingSubOverlay, useDirtyCloseGuard, useIsModalBackdrop, useModalFocusRestore } from './useModalHooks';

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
  progressBar?: ModalProgressBarProps;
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
  showClose = true, closeLabel, headerActions, progressBar, focusStepKey, id,
  manageFocusRestore = true, inheritedStack, onTransitionExited: externalOnTransitionExited, previewLockBody = false,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });
  const sheetTransitionDuration = getMobileSheetTransitionDuration(prefersReducedMotion);
  const resolvedBackLabel = backLabel ?? (isBn ? 'পেছনে যান' : 'Go back');
  const resolvedCloseLabel = closeLabel ?? (isBn ? 'বন্ধ করুন' : 'Close sheet');
  const generatedId = useId();
  const titleId = id ? `${id}-title` : `sheet-title-${generatedId}`;

  const inBackdrop = useIsModalBackdrop();
  const activeOpen = open && !inBackdrop;
  const ownStack = useModalFocusRestore(activeOpen, { enabled: manageFocusRestore, modalId: id });
  const handleTransitionExited = ownStack.handleTransitionExited;
  const stackIndex = inheritedStack?.stackIndex ?? ownStack.stackIndex;
  const isTopmost = inheritedStack?.isTopmost ?? ownStack.isTopmost;
  const modalZIndex = inheritedStack?.modalZIndex ?? ownStack.modalZIndex;
  const { showDiscardPrompt, containerRef, requestClose, confirmDiscard, cancelDiscard } =
    useDirtyCloseGuard(activeOpen, isDirty, onClose, { disableBackdropClick, disableEscapeKeyDown });
  const resolvedActions = typeof actions === 'function' ? actions({ requestClose: () => requestClose() }) : actions;
  const showFooter = hasModalActions(resolvedActions);

  const prevStepKeyRef = useRef<string | undefined>(focusStepKey);
  useEffect(() => {
    if (!open || !focusStepKey || prevStepKeyRef.current === focusStepKey) { prevStepKeyRef.current = focusStepKey; return; }
    prevStepKeyRef.current = focusStepKey;
    const raf = window.requestAnimationFrame(() => containerRef.current?.scrollTo({ top: 0, left: 0 }));
    return () => window.cancelAnimationFrame(raf);
  }, [open, focusStepKey, containerRef]);

  if (inBackdrop) return null;

  return (
    <>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={(_event, reason) => {
          if (!isTopmost || showDiscardPrompt) return;
          if (reason === 'escapeKeyDown' && typeof document !== 'undefined' && hasBlockingSubOverlay(document)) return;
          requestClose(reason);
        }}
        onTransitionExited={() => {
          handleTransitionExited();
          externalOnTransitionExited?.();
        }}
        disableRestoreFocus
        disableEnforceFocus={!isTopmost || showDiscardPrompt}
        disablePortal={disablePortal}
        transitionDuration={sheetTransitionDuration}
        aria-labelledby={title ? titleId : undefined}
        sx={stackIndex > 0 ? { zIndex: modalZIndex } : undefined}
        slotProps={{
          backdrop: {
            ...(stackIndex > 0 ? { invisible: true } : {}),
            appear: !prefersReducedMotion,
            transitionDuration: sheetTransitionDuration,
          },
          transition: {
            appear: !prefersReducedMotion,
            easing: MOBILE_SHEET_TRANSITION_EASING,
          },
          paper: {
            ...(id ? { id } : {}),
            role: 'dialog',
            'aria-modal': true,
            'aria-labelledby': title ? titleId : undefined,
            'data-modal-topmost': isTopmost && !showDiscardPrompt ? 'true' : 'false',
            'data-modal-stack-index': String(stackIndex),
            'data-modal-sheet': 'true',
            className: `w-full max-w-none m-0 bg-citizen-surface border-t border-citizen-border border-x-0 border-b-0 flex flex-col overflow-hidden ${className}`,
            sx: MOBILE_SHEET_PAPER_SX,
            style: { paddingBottom: 'env(safe-area-inset-bottom, 0px)' },
          } as Record<string, unknown>,
        }}
      >
        {title && (
          <div className={headerVariant === 'v1' ? MODAL_SURFACE_CLASSES.sheetHeaderV1 : MODAL_SURFACE_CLASSES.sheetHeaderDefault}>
            <ModalHeaderBar
              headerVariant={headerVariant} titleId={titleId} title={title} subtitle={subtitle}
              onBack={onBack} backLabel={resolvedBackLabel} showClose={showClose} closeLabel={resolvedCloseLabel}
              onRequestClose={() => requestClose()} headerActions={headerActions} isSheet
            />
          </div>
        )}
        {progressBar && <ModalProgressBar {...progressBar} />}
        <div ref={containerRef} tabIndex={-1} className={`${contentClassName} overflow-y-auto overflow-x-hidden overscroll-contain flex-1 min-h-0 focus:outline-none`}>
          {previewLockBody ? (
            <fieldset disabled className="m-0 min-w-0 w-full border-0 p-0" aria-label={isBn ? 'শুধুমাত্র দেখার জন্য প্রোটোটাইপ স্ক্রিন' : 'Read-only prototype screen'}>
              {children}
            </fieldset>
          ) : children}
        </div>
        {showFooter && (
          <div className={MODAL_SURFACE_CLASSES.sheetFooter}>
            {previewLockBody ? (
              <fieldset disabled className="taxpay-modal-footer-fieldset m-0 min-w-0 w-full border-0 p-0 flex flex-nowrap items-center justify-between gap-2" aria-label={isBn ? 'শুধুমাত্র দেখার জন্য প্রোটোটাইপ অ্যাকশন' : 'Read-only prototype actions'}>
                {resolvedActions}
              </fieldset>
            ) : resolvedActions}
          </div>
        )}
      </Drawer>
      <DirtyCloseAlertDialog
        open={showDiscardPrompt}
        zIndex={modalZIndex + MODAL_TOKENS.zIndex.modalStep}
        disablePortal={disablePortal}
        message={confirmCloseMessage}
        onSaveDraft={onSaveDraft ? () => { cancelDiscard(false); onSaveDraft(); } : undefined}
        cancelLabel={dirtyCancelLabel}
        onConfirmDiscard={confirmDiscard}
        onCancelDiscard={() => cancelDiscard(true)}
      />
    </>
  );
};
