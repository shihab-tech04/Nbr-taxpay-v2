import React from 'react';
import Alert, { type AlertProps } from '@mui/material/Alert';

export type AppAlertProps = AlertProps & {
  'data-testid'?: string;
};

/**
 * Canonical inline alert primitive built over MUI Alert.
 * Enforces >= 14px readable body typography, normal weight (400),
 * and consistent rounded surfaces across Citizen flows.
 */
export const AppAlert: React.FC<AppAlertProps> = ({ sx, ...props }) => (
  <Alert
    {...props}
    sx={[
      {
        borderRadius: '12px',
        fontSize: '0.875rem',
        fontWeight: 400,
        lineHeight: 1.5,
        alignItems: 'flex-start',
        '& .MuiAlert-message': {
          fontSize: '0.875rem',
          fontWeight: 400,
        },
      },
      ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
    ]}
  />
);
