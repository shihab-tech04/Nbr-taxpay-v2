import React from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { AppIconButton } from '../buttons';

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

interface ModalHeaderBarProps {
  headerVariant?: 'default' | 'v1';
  titleId: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onBack?: () => void;
  backLabel: string;
  showClose?: boolean;
  closeLabel: string;
  onRequestClose: () => void;
  headerActions?: React.ReactNode;
  isSheet?: boolean;
}

const V1_ICON_BTN_SX = {
  width: 44,
  height: 44,
  borderRadius: '10px',
  border: '1px solid var(--citizen-border, #DCE5F0)',
  flexShrink: 0,
} as const;

export const ModalHeaderBar: React.FC<ModalHeaderBarProps> = ({
  headerVariant = 'default',
  titleId,
  title,
  subtitle,
  onBack,
  backLabel,
  showClose = true,
  closeLabel,
  onRequestClose,
  headerActions,
  isSheet = false,
}) => {
  if (headerVariant === 'v1') {
    return (
      <>
        <div className={`order-1 flex items-center justify-start ${onBack ? '' : 'hidden sm:flex'}`}>
          {onBack ? (
            <AppIconButton size="small" aria-label={backLabel} onClick={onBack} sx={V1_ICON_BTN_SX}>
              <ArrowLeft size={18} />
            </AppIconButton>
          ) : (
            <span className="w-[44px] h-[44px] hidden sm:inline-block" aria-hidden="true" />
          )}
        </div>
        <div className="order-3 sm:order-2 w-full sm:w-auto min-w-0 text-left sm:text-center pt-1 sm:pt-0">
          <div id={isSheet ? titleId : undefined} className="text-base sm:text-lg font-bold text-citizen-text dark:text-white break-words">
            {title}
          </div>
          {subtitle && <p className="text-sm text-citizen-muted dark:text-slate-400 mt-0.5 mb-0 break-words">{subtitle}</p>}
        </div>
        <div className="order-2 sm:order-3 ml-auto sm:ml-0 flex items-center justify-end gap-1.5 shrink-0">
          {headerActions}
          {showClose && (
            <AppIconButton size="small" aria-label={closeLabel} onClick={onRequestClose} sx={V1_ICON_BTN_SX}>
              <X size={18} />
            </AppIconButton>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <div className={`flex items-center gap-2 ${isSheet ? 'min-w-0 flex-1' : 'sm:gap-3 min-w-[220px] flex-1'}`}>
        {onBack && (
          <AppIconButton
            size="small"
            aria-label={backLabel}
            onClick={onBack}
            sx={isSheet ? { width: 44, height: 44, borderRadius: '10px', flexShrink: 0 } : undefined}
          >
            <ArrowLeft size={18} />
          </AppIconButton>
        )}
        <div className="min-w-0">
          <div id={isSheet ? titleId : undefined} className="text-base font-bold text-citizen-text dark:text-white break-words">
            {title}
          </div>
          {subtitle && <p className="text-sm text-citizen-muted dark:text-slate-400 mt-0.5 mb-0">{subtitle}</p>}
        </div>
      </div>
      {(headerActions || showClose) && (
        <div className={`flex items-center gap-1 shrink-0 ${isSheet ? '' : 'ml-auto'}`}>
          {headerActions}
          {showClose && (
            <AppIconButton
              size="small"
              aria-label={closeLabel}
              onClick={onRequestClose}
              sx={isSheet ? { width: 44, height: 44, borderRadius: '10px' } : undefined}
            >
              <X size={18} />
            </AppIconButton>
          )}
        </div>
      )}
    </>
  );
};
