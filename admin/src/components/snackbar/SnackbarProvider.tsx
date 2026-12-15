import type { AlertColor } from '@mui/material';
import { Alert, Snackbar } from '@mui/material';
import { useCallback, useState } from 'react';
import SnackbarContext from './SnackbarContext';
import type { SnackbarMessage, SnackbarOptions, SnackbarProviderProps } from './types';

export default function SnackbarProvider({ children, maxSnack = 3 }: SnackbarProviderProps) {
  const [snacks, setSnacks] = useState<SnackbarMessage[]>([]);

  const closeSnackbar = useCallback((key?: string | number) => {
    setSnacks((currentSnacks) => {
      if (key === undefined) {
        return [];
      }
      return currentSnacks.filter((snack) => snack.id !== key);
    });
  }, []);

  const enqueueSnackbar = useCallback(
    (message: string, options?: SnackbarOptions) => {
      const id = Date.now() + Math.random(); // Simple unique ID
      const snack: SnackbarMessage = {
        id,
        message,
        variant: options?.variant || 'default',
        autoHideDuration: options?.autoHideDuration || 6000,
        anchorOrigin: options?.anchorOrigin || {
          vertical: 'top',
          horizontal: 'right',
        },
        action: options?.action,
      };

      setSnacks((currentSnacks) => {
        // If we have too many snacks, remove the oldest ones
        const updatedSnacks = [...currentSnacks];
        if (updatedSnacks.length >= maxSnack) {
          updatedSnacks.splice(0, updatedSnacks.length - maxSnack + 1);
        }
        return [...updatedSnacks, snack];
      });

      return id;
    },
    [maxSnack]
  );

  return (
    <SnackbarContext.Provider value={{ enqueueSnackbar, closeSnackbar }}>
      {children}

      {snacks.map((snack) => (
        <Snackbar
          key={snack.id}
          open
          anchorOrigin={snack.anchorOrigin}
          autoHideDuration={snack.autoHideDuration}
          onClose={(_, reason) => {
            if (reason === 'clickaway') return;
            closeSnackbar(snack.id);
          }}
        >
          <Alert
            onClose={() => closeSnackbar(snack.id)}
            severity={snack.variant !== 'default' ? (snack.variant as AlertColor) : undefined}
            variant="filled"
            sx={{ width: '100%' }}
            action={snack.action ? snack.action(snack.id) : undefined}
          >
            {snack.message}
          </Alert>
        </Snackbar>
      ))}
    </SnackbarContext.Provider>
  );
}
