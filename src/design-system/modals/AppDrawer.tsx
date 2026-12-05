import React, { useId } from 'react';
import { Drawer } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { ModalActionsProp } from './AppBottomSheet';
import { DirtyCloseBanner } from './DirtyCloseBanner';
import { ModalHeaderBar } from './ModalHeaderBar';
import { hasModalActions, MODAL_SURFACE_CLASSES } from './modalSurfaceClasses';
import { hasBlockingSubOverlay, useDirtyCloseGuard, useIsModalBackdrop, useModalFocusRestore } from './useModalHooks';

export interface AppDrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  actions?: ModalActionsProp;
  anchor?: 'left' | 'right';
  className?: string;
  disablePortal?: boolean;
  disableEscapeKeyDown?: boolean;
  disableBackdropClick?: boolean;
  isDirty?: boolean;
  confirmCloseMessage?: string;
  onBack?: () => void;
  backLabel?: string;
  showClose?: boolean;
  closeLabel?: string;
  id?: string;
}

export const AppDrawer: React.FC<AppDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  actions,
  anchor = 'right',
  className = '',
  disablePortal = false,
  disableEscapeKeyDown = false,
  disableBackdropClick = false,
  isDirty = false,
  confirmCloseMessage,
  onBack,
  backLabel,
  showClose = true,
  closeLabel,
  id,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const resolvedBackLabel = backLabel ?? (isBn ? 'পেছনে যান' : 'Go back');
  const resolvedCloseLabel = closeLabel ?? (isBn ? 'বন্ধ করুন' : 'Close drawer');
  const generatedId = useId();
  const titleId = id ? `${id}-title` : `drawer-title-${generatedId}`;

  const inBackdrop = useIsModalBackdrop();
  const activeOpen = open && !inBackdrop;
  const { handleTransitionExited, stackIndex, isTopmost, modalZIndex } = useModalFocusRestore(activeOpen, { modalId: id });
  const { showDiscardPrompt, containerRef, requestClose, confirmDiscard, cancelDiscard } =
    useDirtyCloseGuard(activeOpen, isDirty, onClose, {
      disableBackdropClick,
      disableEscapeKeyDown,
    });
  const resolvedActions = typeof actions === 'function' ? actions({ requestClose: () => requestClose() }) : actions;

  if (inBackdrop) return null;

  return (
    <Drawer
      anchor={anchor}
      open={open}
      onClose={(_event, reason) => {
        if (!isTopmost) return;
        if (reason === 'escapeKeyDown' && typeof document !== 'undefined' && hasBlockingSubOverlay(document)) return;
        requestClose(reason);
      }}
      onTransitionExited={handleTransitionExited}
      disableRestoreFocus
      disableEnforceFocus={!isTopmost || showDiscardPrompt}
      disablePortal={disablePortal}
      aria-labelledby={title ? titleId : undefined}
      sx={stackIndex > 0 ? { zIndex: modalZIndex } : undefined}
      slotProps={{
        backdrop: stackIndex > 0 ? { invisible: true } : undefined,
        paper: {
          ...(id ? { id } : {}),
          'data-modal-topmost': isTopmost ? 'true' : 'false',
          'data-modal-stack-index': String(stackIndex),
          className: `w-full max-w-md bg-citizen-surface dark:bg-slate-900 border-l border-citizen-border dark:border-slate-800 flex flex-col ${className}`,
        } as Record<string, unknown>,
      }}
    >
      {title && (
        <div className={MODAL_SURFACE_CLASSES.headerDefault}>
          <ModalHeaderBar
            headerVariant="default"
            titleId={titleId}
            title={title}
            subtitle={subtitle}
            onBack={onBack}
            backLabel={resolvedBackLabel}
            showClose={showClose}
            closeLabel={resolvedCloseLabel}
            onRequestClose={() => requestClose()}
            isSheet
          />
        </div>
      )}
      <div ref={containerRef} tabIndex={-1} className="p-6 overflow-y-auto flex-1 focus:outline-none">
        {showDiscardPrompt && (
          <DirtyCloseBanner
            message={confirmCloseMessage}
            onConfirmDiscard={confirmDiscard}
            onCancelDiscard={() => cancelDiscard(true)}
          />
        )}
        {children}
      </div>
      {hasModalActions(resolvedActions) && (
        <div className={`${MODAL_SURFACE_CLASSES.footerDefault} pb-[max(1rem,env(safe-area-inset-bottom))]`}>
          {resolvedActions}
        </div>
      )}
    </Drawer>
  );
};
