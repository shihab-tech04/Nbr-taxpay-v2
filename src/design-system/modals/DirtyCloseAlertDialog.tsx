import React, { useId } from 'react';
import { Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../buttons';
import { MODAL_TOKENS } from '../theme';
import { MODAL_SURFACE_CLASSES } from './modalSurfaceClasses';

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
  const titleId = useId();
  const descId = useId();

  if (!open) return null;

  const isSignedInDraftFlow = Boolean(onSaveDraft);
  const widthPx = isSignedInDraftFlow ? MODAL_TOKENS.widths.confirmSignedIn : MODAL_TOKENS.widths.confirm;
  const heading = isBn ? 'চলমান কর পরিশোধ বাতিল করবেন?' : 'Discard unfinished payment?';
  const defaultBody = isSignedInDraftFlow
    ? (isBn
      ? 'আপনার অসংরক্ষিত তথ্য রয়েছে। বের হওয়ার আগে খসড়া হিসেবে সংরক্ষণ করতে পারেন অথবা বাতিল করতে পারেন।'
      : 'You have unsaved payment details. Save a draft before leaving or discard this payment.')
    : (isBn
      ? 'এই ওয়াক-ইন পরিশোধ থেকে প্রস্থান করলে প্রদত্ত বিবরণ মুছে যাবে।'
      : 'Leaving now will clear your entered walk-in payment details.');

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
      <DialogTitle id={titleId} className={MODAL_SURFACE_CLASSES.headerDefault}>
        <div className="flex items-center gap-2.5 min-w-0">
          <AlertTriangle size={20} className="shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span className="text-base font-bold text-citizen-text dark:text-white leading-snug">{heading}</span>
        </div>
      </DialogTitle>
      <DialogContent className="p-5 sm:p-6">
        <p id={descId} className="m-0 text-sm text-citizen-muted dark:text-slate-300 leading-relaxed">
          {message ?? defaultBody}
        </p>
      </DialogContent>
      <DialogActions
        sx={{ px: { xs: 1.5, sm: 2.5 }, py: 1.75, '& > :not(style) ~ :not(style)': { ml: 0 } }}
        className={MODAL_SURFACE_CLASSES.footerDefault}
      >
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
            {isBn ? 'কর পরিশোধ বাতিল করুন' : 'Discard tax payment'}
          </AppButton>
        </div>
      </DialogActions>
    </Dialog>
  );
};
