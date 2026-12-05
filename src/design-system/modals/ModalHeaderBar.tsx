import React from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { AppIconButton } from '../buttons';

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
  minWidth: 44,
  minHeight: 44,
  borderRadius: '8px',
  border: '1px solid var(--citizen-border)',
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
    const closeBtn = showClose ? (
      <AppIconButton size="small" aria-label={closeLabel} onClick={onRequestClose} sx={V1_ICON_BTN_SX}>
        <X size={20} />
      </AppIconButton>
    ) : null;
    return (
      <>
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          {onBack && (
            <AppIconButton size="small" aria-label={backLabel} onClick={onBack} sx={V1_ICON_BTN_SX}>
              <ArrowLeft size={20} />
            </AppIconButton>
          )}
          <div className="min-w-0 flex-1 text-left">
            <div id={isSheet ? titleId : undefined} className="text-base sm:text-lg font-bold text-citizen-text dark:text-white leading-snug break-words">
              {title}
            </div>
            {subtitle && (
              <p className="text-sm text-citizen-muted dark:text-slate-400 mt-0.5 mb-0 leading-snug break-words">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {isSheet && headerActions ? (
          <>
            {closeBtn}
            <div className="basis-full flex items-center justify-end gap-2 pt-0.5">{headerActions}</div>
          </>
        ) : (headerActions || closeBtn) ? (
          <div className="flex items-center justify-end gap-2 shrink-0">
            {headerActions}
            {closeBtn}
          </div>
        ) : null}
      </>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {onBack && (
          <AppIconButton
            size="small"
            aria-label={backLabel}
            onClick={onBack}
            sx={{ width: 44, height: 44, minWidth: 44, minHeight: 44, borderRadius: '8px', flexShrink: 0 }}
          >
            <ArrowLeft size={20} />
          </AppIconButton>
        )}
        <div className="min-w-0 flex-1 text-left">
          <div id={isSheet ? titleId : undefined} className="text-base font-bold text-citizen-text dark:text-white leading-snug break-words">
            {title}
          </div>
          {subtitle && <p className="text-sm text-citizen-muted dark:text-slate-400 mt-0.5 mb-0 leading-snug">{subtitle}</p>}
        </div>
      </div>
      {(headerActions || showClose) && (
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {headerActions}
          {showClose && (
            <AppIconButton
              size="small"
              aria-label={closeLabel}
              onClick={onRequestClose}
              sx={{ width: 44, height: 44, minWidth: 44, minHeight: 44, borderRadius: '8px' }}
            >
              <X size={20} />
            </AppIconButton>
          )}
        </div>
      )}
    </>
  );
};
