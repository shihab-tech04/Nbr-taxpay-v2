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
            <AppIconButton
              size="small"
              aria-label={backLabel}
              onClick={onBack}
              sx={{ width: 44, height: 44, borderRadius: '10px', border: '1px solid #d7e0ec', flexShrink: 0 }}
            >
              <ArrowLeft size={18} />
            </AppIconButton>
          ) : (
            <span className="w-[44px] h-[44px] hidden sm:inline-block" aria-hidden="true" />
          )}
        </div>
        <div className="order-3 sm:order-2 w-full sm:w-auto min-w-0 text-left sm:text-center pt-1 sm:pt-0">
          <div id={isSheet ? titleId : undefined} className="text-base sm:text-lg font-bold text-[#17243c] dark:text-white break-words">
            {title}
          </div>
          {subtitle && <p className="text-sm text-[#5c6d84] dark:text-slate-400 mt-0.5 mb-0 break-words">{subtitle}</p>}
        </div>
        <div className="order-2 sm:order-3 ml-auto sm:ml-0 flex items-center justify-end gap-1.5 shrink-0">
          {headerActions}
          {showClose && (
            <AppIconButton
              size="small"
              aria-label={closeLabel}
              onClick={onRequestClose}
              sx={{ width: 44, height: 44, borderRadius: '10px', border: '1px solid #d7e0ec' }}
            >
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
          <div id={isSheet ? titleId : undefined} className="text-base font-bold text-slate-900 dark:text-white break-words">
            {title}
          </div>
          {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 mb-0">{subtitle}</p>}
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
