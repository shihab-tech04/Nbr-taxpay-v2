import React from 'react';
import Snackbar from '@mui/material/Snackbar';
import { MODAL_TOKENS } from '../theme';
import { AppAlert } from './AppAlert';

export interface AppToastProps {
  open: boolean;
  onClose: () => void;
  message: React.ReactNode;
  severity?: 'success' | 'info' | 'warning' | 'error';
  autoHideDuration?: number;
  anchorOrigin?: { vertical: 'top' | 'bottom'; horizontal: 'left' | 'center' | 'right' };
}

export const AppToast: React.FC<AppToastProps> = ({
  open,
  onClose,
  message,
  severity = 'success',
  autoHideDuration = 3000,
  anchorOrigin = { vertical: 'bottom', horizontal: 'center' },
}) => {
  return (
    <Snackbar
      open={open}
      autoHideDuration={autoHideDuration}
      onClose={onClose}
      anchorOrigin={anchorOrigin}
      sx={{ zIndex: MODAL_TOKENS.zIndex.modalPopup }}
    >
      <AppAlert
        onClose={onClose}
        severity={severity}
        variant="filled"
        sx={{
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2)',
        }}
      >
        {message}
      </AppAlert>
    </Snackbar>
  );
};
