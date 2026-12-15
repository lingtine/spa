// src/components/FormDialogCustom.tsx
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  styled,
} from '@mui/material';
import type { ReactNode } from 'react';

interface CustomDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  submitText?: string;
  cancelText?: string;
  actionButton?: {
    color?: 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
    variant?: 'text' | 'outlined' | 'contained';
    disabled?: boolean;
  };
  onSubmit?: () => void;
  onCancel: () => void;
  showSubmitButton?: boolean;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fullScreen?: boolean;
  height?: string;
  hideActionButton?: boolean;
}

// Styled components for sticky header and footer
const StyledDialogTitle = styled(DialogTitle)(({ theme }) => ({
  position: 'sticky',
  top: 0,
  // backgroundColor: theme.palette.background.paper,
  backgroundColor: theme.vars.palette.background.neutral,
  zIndex: 1000,
  paddingRight: theme.spacing(6), // Make room for the close button
  borderBottom: `1px solid ${theme.palette.divider}`,
  margin: 0,
}));

const StyledDialogContent = styled(DialogContent)(({ theme }) => ({
  padding: theme.spacing(3),
  overflow: 'auto',
  flexGrow: 1, // Take available space
  '&::-webkit-scrollbar': {
    width: '8px',
  },
  '&::-webkit-scrollbar-thumb': {
    backgroundColor: theme.palette.grey[400],
    borderRadius: '4px',
  },
}));

const StyledDialogActions = styled(DialogActions)(({ theme }) => ({
  position: 'sticky',
  bottom: 0,
  backgroundColor: theme.vars.palette.background.neutral,
  zIndex: 1000,
  padding: theme.spacing(2),
  borderTop: `1px solid ${theme.palette.divider}`,
  display: 'flex',
  justifyContent: 'center',
}));

export default function CustomDialog({
  open,
  title,
  children,
  submitText = 'Submit',
  cancelText = 'Cancel',
  actionButton = {
    color: 'primary',
    variant: 'contained',
    disabled: false,
  },
  onSubmit,
  onCancel,
  showSubmitButton = true,
  maxWidth = 'sm',

  fullScreen = false,
  height = 'auto',
  hideActionButton = false,
}: CustomDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      aria-labelledby="form-dialog-title"
      maxWidth={maxWidth}
      fullWidth
      fullScreen={fullScreen}
      slotProps={{
        paper: {
          sx: {
            display: 'flex',
            flexDirection: 'column',
            maxHeight: fullScreen ? '100vh' : '90vh', // Ensure dialog doesn't take full height
            height: fullScreen ? '100vh' : height, // Let it adapt to content
            overflow: 'hidden', // Prevent outer scrollbar
          },
        },
      }}
    >
      <StyledDialogTitle id="form-dialog-title">
        {title}
        <IconButton
          aria-label="close"
          onClick={(e) => {
            // Prevent event bubbling
            e.preventDefault();
            e.stopPropagation();
            // Use setTimeout to break out of React's event handling cycle
            setTimeout(() => {
              onCancel();
            }, 0);
          }}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: (theme) => theme.palette.grey[500],
            cursor: 'pointer',
          }}
          disableFocusRipple={false}
          disableRipple={false}
          disableTouchRipple={false}
        >
          <Icon icon="eva:close-fill" />
        </IconButton>
      </StyledDialogTitle>

      <StyledDialogContent dividers>{children}</StyledDialogContent>

      <StyledDialogActions>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            onClick={(e) => {
              // Prevent event bubbling
              e.preventDefault();
              e.stopPropagation();
              // Use setTimeout to break out of React's event handling cycle
              setTimeout(() => {
                onCancel();
              }, 0);
            }}
            color="inherit"
            variant="outlined"
            sx={{ cursor: 'pointer' }}
          >
            {cancelText}
          </Button>
          {!hideActionButton && showSubmitButton && onSubmit && (
            <Button
              onClick={(e) => {
                // Prevent event bubbling
                e.preventDefault();
                e.stopPropagation();
                // Use setTimeout to break out of React's event handling cycle
                setTimeout(() => {
                  onSubmit();
                }, 0);
              }}
              color={actionButton.color}
              variant={actionButton.variant}
              disabled={actionButton.disabled}
              sx={{ cursor: 'pointer' }}
            >
              {submitText}
            </Button>
          )}
        </Box>
      </StyledDialogActions>
    </Dialog>
  );
}
