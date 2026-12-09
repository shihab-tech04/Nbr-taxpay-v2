import React from 'react';
import { AppButton } from '../../design-system/buttons';
import { AppAlert } from '../../design-system/feedback';

interface CertificateExportErrorAlertProps {
  error: string | null;
  isBn: boolean;
  onRetry?: () => void;
  testId?: string;
}

export const CertificateExportErrorAlert: React.FC<CertificateExportErrorAlertProps> = ({
  error,
  isBn,
  onRetry,
  testId = 'certificate-export-error',
}) => {
  if (!error) return null;
  return (
    <AppAlert
      severity="error"
      data-testid={testId}
      action={
        onRetry ? (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid="certificate-export-retry-btn"
            onClick={onRetry}
          >
            {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
          </AppButton>
        ) : undefined
      }
    >
      {error}
    </AppAlert>
  );
};
