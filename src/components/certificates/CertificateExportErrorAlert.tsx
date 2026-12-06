import React from 'react';
import { AppButton } from '../../design-system/buttons';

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
    <div
      role="alert"
      data-testid={testId}
      className="p-3 rounded-lg bg-citizen-status-error-bg border border-citizen-border text-sm text-citizen-status-error flex flex-wrap items-center justify-between gap-2"
    >
      <span>{error}</span>
      {onRetry && (
        <AppButton
          actionType="secondary"
          surface="outlined"
          size="small"
          data-testid="certificate-export-retry-btn"
          onClick={onRetry}
        >
          {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
        </AppButton>
      )}
    </div>
  );
};
