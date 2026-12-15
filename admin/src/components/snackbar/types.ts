import type { ReactNode } from 'react';

export type SnackbarVariant = 'default' | 'info' | 'success' | 'warning' | 'error';

export interface SnackbarMessage {
  id: string | number;
  message: string;
  variant: SnackbarVariant;
  autoHideDuration?: number;
  anchorOrigin?: {
    vertical: 'top' | 'bottom';
    horizontal: 'left' | 'center' | 'right';
  };
  action?: (key: string | number) => ReactNode;
}

export interface SnackbarOptions {
  variant?: SnackbarVariant;
  autoHideDuration?: number;
  anchorOrigin?: {
    vertical: 'top' | 'bottom';
    horizontal: 'left' | 'center' | 'right';
  };
  action?: (key: string | number) => ReactNode;
}

export interface SnackbarContextValue {
  enqueueSnackbar: (message: string, options?: SnackbarOptions) => string | number;
  closeSnackbar: (key?: string | number) => void;
}

export interface SnackbarProviderProps {
  children: ReactNode;
  maxSnack?: number;
}
