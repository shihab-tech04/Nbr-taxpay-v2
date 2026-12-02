import React from 'react';
import { AppDialog } from '../../../../design-system/modals';

export function HomeDialogShell({
  open,
  onClose,
  onBack,
  backLabel,
  titleId,
  title,
  subtitle,
  closeLabel,
  actions,
  maxWidth = 'sm',
  disablePortal = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  backLabel?: string;
  titleId: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  closeLabel: string;
  actions?: React.ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md';
  disablePortal?: boolean;
  children: React.ReactNode;
}) {
  return (
    <AppDialog
      open={open}
      onClose={onClose}
      onBack={onBack}
      backLabel={backLabel}
      title={
        <span className="flex items-center gap-2 text-[18px] font-bold text-[#0f1d34] dark:text-white">
          {title}
        </span>
      }
      subtitle={subtitle}
      actions={actions}
      closeLabel={closeLabel}
      maxWidth={maxWidth}
      disablePortal={disablePortal}
      headerVariant="v1"
      responsiveBottomSheet
      dividers
      id={titleId.replace(/-title$/, '')}
    >
      {children}
    </AppDialog>
  );
}
