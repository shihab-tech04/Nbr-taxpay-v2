import React, { useId } from 'react';
import { Dialog, DialogActions, DialogContent, DialogTitle, Drawer, useMediaQuery } from '@mui/material';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../buttons';
import { MODAL_TOKENS } from '../theme';
import {
  getMobileSheetTransitionDuration,
  MOBILE_SHEET_MEDIA_QUERY,
  MOBILE_SHEET_PAPER_SX,
  MOBILE_SHEET_TRANSITION_EASING,
  MODAL_SURFACE_CLASSES,
} from './modalSurfaceClasses';

interface DirtyCloseAlertDialogProps {
  open: boolean;
  zIndex: number;
  disablePortal?: boolean;
  message?: string;
  onSaveDraft?: () => void;
  cancelLabel?: string;
  onConfirmDiscard: () => void;
  onCancelDiscard: () => void;
}

export const DirtyCloseAlertDialog: React.FC<DirtyCloseAlertDialogProps> = ({
  open,
  zIndex,
  disablePortal = false,
  message,
  onSaveDraft,
  cancelLabel,
  onConfirmDiscard,
  onCancelDiscard,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const isMobileViewport = useMediaQuery(MOBILE_SHEET_MEDIA_QUERY, { noSsr: true });
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });
  const sheetTransitionDuration = getMobileSheetTransitionDuration(prefersReducedMotion);
  const titleId = useId();
  const descId = useId();

  if (!open) return null;

  const isSignedInDraftFlow = Boolean(onSaveDraft);
  const widthPx = isSignedInDraftFlow ? MODAL_TOKENS.widths.confirmSignedIn : MODAL_TOKENS.widths.confirm;
  const heading = isBn ? 'কর পরিশোধ বাদ দেবেন?' : 'Discard tax payment?';
  const defaultBody = isSignedInDraftFlow
    ? (isBn
      ? 'আপনার অসংরক্ষিত তথ্য রয়েছে। বের হওয়ার আগে খসড়া হিসেবে সংরক্ষণ করতে পারেন অথবা বাতিল করতে পারেন।'
      : 'You have unsaved payment details. Save a draft before leaving or discard this payment.')
    : (isBn
      ? 'এই ওয়াক-ইন পরিশোধ থেকে প্রস্থান করলে প্রদত্ত বিবরণ মুছে যাবে।'
      : 'Leaving now will clear your entered walk-in payment details.');

  const headerNode = (
    <div className="flex items-center gap-2.5 min-w-0">
      <AlertTriangle size={20} className="shrink-0 text-citizen-status-warning" aria-hidden="true" />
      <span className="text-base font-semibold text-citizen-text leading-snug">{heading}</span>
    </div>
  );

  const actionsNode = (
    <div className="taxpay-modal-footer-row">
      <AppButton
        actionType="secondary"
        size="medium"
        data-testid="dirty-guard-cancel"
        onClick={onCancelDiscard}
      >
        {cancelLabel ?? (isBn ? 'সম্পাদনা চালিয়ে যান' : 'Keep editing')}
      </AppButton>
      {onSaveDraft && (
        <AppButton
          actionType="primary"
          size="medium"
          data-testid="dirty-guard-save-draft"
          previewRestricted
          onClick={onSaveDraft}
        >
          {isBn ? 'খসড়া সংরক্ষণ' : 'Save Draft'}
        </AppButton>
      )}
      <AppButton
        actionType="primary"
        intent="destructive"
        size="medium"
        data-testid="dirty-guard-discard"
        onClick={onConfirmDiscard}
      >
        {isBn ? 'কর পরিশোধ বাদ দিন' : 'Discard tax payment'}
      </AppButton>
    </div>
  );

  if (isMobileViewport) {
    return (
      <Drawer
        anchor="bottom"
        open={open}
        onClose={(_event, _reason) => onCancelDiscard()}
        disablePortal={disablePortal}
        transitionDuration={sheetTransitionDuration}
        aria-labelledby={titleId}
        aria-describedby={descId}
        sx={{ zIndex }}
        slotProps={{
          backdrop: {
            appear: !prefersReducedMotion,
            transitionDuration: sheetTransitionDuration,
          },
          transition: {
            appear: !prefersReducedMotion,
            easing: MOBILE_SHEET_TRANSITION_EASING,
          },
          paper: {
            role: 'alertdialog',
            'aria-modal': 'true',
            'aria-labelledby': titleId,
            'aria-describedby': descId,
            'data-testid': 'modal-dirty-guard',
            'data-modal-sheet': 'true',
            className: 'w-full max-w-none m-0 bg-citizen-surface border-t border-citizen-border border-x-0 border-b-0 flex flex-col overflow-hidden',
            sx: MOBILE_SHEET_PAPER_SX,
            style: { paddingBottom: 'env(safe-area-inset-bottom, 0px)' },
          } as Record<string, unknown>,
        }}
      >
        <div id={titleId} className={MODAL_SURFACE_CLASSES.sheetHeaderDefault}>{headerNode}</div>
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0">
          <p id={descId} className="m-0 text-sm text-citizen-muted leading-relaxed">
            {message ?? defaultBody}
          </p>
        </div>
        <div className={MODAL_SURFACE_CLASSES.sheetFooter}>{actionsNode}</div>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={(_event, _reason) => onCancelDiscard()}
      disablePortal={disablePortal}
      maxWidth={false}
      fullWidth
      aria-labelledby={titleId}
      aria-describedby={descId}
      sx={{ zIndex }}
      slotProps={{
        paper: {
          role: 'alertdialog',
          'aria-modal': 'true',
          'data-testid': 'modal-dirty-guard',
          className: `${MODAL_SURFACE_CLASSES.paper} overflow-hidden flex flex-col`,
          sx: { maxWidth: `${widthPx}px` },
        } as Record<string, unknown>,
      }}
    >
      <DialogTitle id={titleId} className={MODAL_SURFACE_CLASSES.headerDefault}>{headerNode}</DialogTitle>
      <DialogContent className="p-5 sm:p-6">
        <p id={descId} className="m-0 text-sm text-citizen-muted leading-relaxed">
          {message ?? defaultBody}
        </p>
      </DialogContent>
      <DialogActions
        sx={{ px: { xs: 1.5, sm: 2.5 }, py: 1.75, '& > :not(style) ~ :not(style)': { ml: 0 } }}
        className={MODAL_SURFACE_CLASSES.footerDefault}
      >
        {actionsNode}
      </DialogActions>
    </Dialog>
  );
};
