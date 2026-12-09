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
        flexWrap: 'wrap',
        columnGap: 1.5,
        rowGap: 1,
        '& .MuiAlert-message': {
          flex: '1 1 180px',
          minWidth: 0,
          fontSize: '0.875rem',
          fontWeight: 400,
        },
        '& .MuiAlert-action': {
          pt: 0,
          pl: 0,
          mr: 0,
          alignItems: 'center',
        },
      },
      ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
    ]}
  />
);
