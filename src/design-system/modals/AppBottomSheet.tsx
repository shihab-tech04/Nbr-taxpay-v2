import React, { useId } from 'react';
import { Drawer } from '@mui/material';
import { ArrowLeft, X } from 'lucide-react';
import { AppIconButton } from '../buttons';
import { DirtyCloseBanner } from './DirtyCloseBanner';
import { useDirtyCloseGuard, useModalFocusRestore } from './useModalHooks';

export interface AppBottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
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
  headerActions?: React.ReactNode;
  fullHeightMobile?: boolean;
  progressBar?: { percent: number; barColorClass?: string; label?: string };
  id?: string;
}

export const AppBottomSheet: React.FC<AppBottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  actions,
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
  closeLabel = 'Close sheet',
  headerActions,
  fullHeightMobile = false,
  progressBar,
  id,
}) => {
  const generatedId = useId();
  const titleId = id ? `${id}-title` : `sheet-title-${generatedId}`;

  useModalFocusRestore(open);

  const { showDiscardPrompt, containerRef, requestClose, confirmDiscard, cancelDiscard } =
    useDirtyCloseGuard(open, isDirty, onClose, {
      disableBackdropClick,
      disableEscapeKeyDown,
    });

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={(_event, reason) => requestClose(reason)}
      disablePortal={disablePortal}
      aria-labelledby={title ? titleId : undefined}
      slotProps={{
        paper: {
          ...(id ? { id } : {}),
          className: `w-full max-w-none m-0 bg-white dark:bg-slate-900 rounded-t-[18px] shadow-2xl border-t border-x border-slate-200 dark:border-slate-800 border-b-0 flex flex-col overflow-hidden ${
            fullHeightMobile
              ? 'h-[calc(100dvh-12px-env(safe-area-inset-top))] max-h-[calc(100dvh-12px-env(safe-area-inset-top))]'
              : 'max-h-[calc(100dvh-12px-env(safe-area-inset-top))]'
          } ${className}`,
          style: { paddingBottom: 'env(safe-area-inset-bottom, 0px)' },
        },
      }}
    >
      <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />
      {title && (
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#e2e6eb] dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {onBack && (
              <AppIconButton
                size="small"
                aria-label={backLabel}
                onClick={onBack}
                sx={{ width: 44, height: 44, borderRadius: '10px', flexShrink: 0 }}
              >
                <ArrowLeft size={18} />
              </AppIconButton>
            )}
            <div className="min-w-0">
              <div id={titleId} className="text-base font-bold text-slate-900 dark:text-white break-words">
                {title}
              </div>
              {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 mb-0">{subtitle}</p>}
            </div>
          </div>
          {(headerActions || showClose) && (
            <div className="flex items-center gap-1 shrink-0">
              {headerActions}
              {showClose && (
                <AppIconButton
                  size="small"
                  aria-label={closeLabel}
                  onClick={() => requestClose()}
                  sx={{ width: 44, height: 44, borderRadius: '10px' }}
                >
                  <X size={18} />
                </AppIconButton>
              )}
            </div>
          )}
        </div>
      )}
      {progressBar && (
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressBar.percent)}
          aria-label={progressBar.label ?? 'Step progress'}
          className="h-[10px] w-full bg-[#e1e6ee] dark:bg-slate-800 shrink-0 overflow-hidden"
        >
          <div
            className={`h-full transition-all duration-200 ${progressBar.barColorClass ?? 'bg-[#2d5eac]'}`}
            style={{ width: `${Math.max(0, Math.min(100, progressBar.percent))}%` }}
          />
        </div>
      )}
      <div ref={containerRef} tabIndex={-1} className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden overscroll-contain flex-1 min-h-0 focus:outline-none">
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
      </div>
      {actions && (
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 shrink-0">
          {actions}
        </div>
      )}
    </Drawer>
  );
};
