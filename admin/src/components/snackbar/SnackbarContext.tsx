import { createContext, useContext } from 'react';
import type { SnackbarContextValue } from './types';

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

export const useSnackbarContext = (): SnackbarContextValue => {
  const context = useContext(SnackbarContext);
  if (!context) {
    throw new Error('useSnackbarContext must be used within a SnackbarProvider');
  }
  return context;
};

export default SnackbarContext;
