import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Info } from 'lucide-react';
import { AppDialog } from './AppDialog';
import { AppButton } from '../buttons';
import { AppAlert } from '../feedback/AppAlert';

export interface AppConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: React.ReactNode;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  intent?: 'destructive' | 'default';
  loading?: boolean;
  disablePortal?: boolean;
  id?: string;
}

export const AppConfirmDialog: React.FC<AppConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  intent = 'default',
  loading = false,
  disablePortal = false,
  id,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const isDestructive = intent === 'destructive';
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!open) {
      setSubmitting(false);
      setErrorMessage(null);
    }
  }, [open]);

  const isPending = loading || submitting;

  const handleConfirm = async () => {
    if (isPending) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await Promise.resolve(onConfirm());
      onClose();
    } catch (err) {
      if (!mountedRef.current) return;
      const msg = err instanceof Error && err.message
        ? err.message
        : (isBn ? 'অনুরোধটি সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।' : 'Unable to complete the action. Please try again.');
      setErrorMessage(msg);
    } finally {
      if (mountedRef.current) setSubmitting(false);
    }
  };

  return (
    <AppDialog
      open={open}
      onClose={() => { if (!isPending) onClose(); }}
      modalSize="confirm"
      responsiveBottomSheet
      disablePortal={disablePortal}
      disableBackdropClick={isPending}
      disableEscapeKeyDown={isPending}
      id={id ?? 'app-confirm-dialog'}
      title={
        <div className="flex items-center gap-2">
          {isDestructive ? (
            <AlertTriangle className="size-5 text-citizen-status-error shrink-0" />
          ) : (
            <Info className="size-5 text-citizen-primary shrink-0" />
          )}
          <span>{title}</span>
        </div>
      }
      actions={
        <>
          <AppButton
            actionType="secondary"
            size="medium"
            onClick={onClose}
            disabled={isPending}
          >
            {cancelLabel ?? t('cancel')}
          </AppButton>
          <AppButton
            actionType="primary"
            intent={isDestructive ? 'destructive' : 'default'}
            size="medium"
            loading={isPending}
            disabled={isPending}
            onClick={() => { void handleConfirm(); }}
          >
            {confirmLabel ?? (isDestructive ? t('delete') || 'Confirm' : t('confirm') || 'OK')}
          </AppButton>
        </>
      }
    >
      <div className="space-y-3 text-sm text-citizen-muted">
        {errorMessage && (
          <AppAlert severity="error" role="alert" data-testid="confirm-dialog-error">
            {errorMessage}
          </AppAlert>
        )}
        <div>{message}</div>
      </div>
    </AppDialog>
  );
};
