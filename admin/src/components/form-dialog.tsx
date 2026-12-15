import { Icon } from '@iconify/react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
} from '@mui/material';
import type { ReactNode } from 'react';

interface FormDialogProps {
  open: boolean;
  title: string;
  content: ReactNode;
  submitText?: string;
  cancelText?: string;
  submitButtonProps?: {
    color?: 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
    variant?: 'text' | 'outlined' | 'contained';
    disabled?: boolean;
  };
  onSubmit?: () => void;
  onCancel: () => void;
  showSubmitButton?: boolean;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fullScreen?: boolean;
}

export default function FormDialog({
  open,
  title,
  content,
  submitText = 'Submit',
  cancelText = 'Cancel',
  submitButtonProps = {
    color: 'primary',
    variant: 'contained',
    disabled: false,
  },
  onSubmit,
  onCancel,
  showSubmitButton = true,
  maxWidth = 'sm',
  fullScreen = false,
}: FormDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      aria-labelledby="form-dialog-title"
      maxWidth={maxWidth}
      fullWidth
      fullScreen={fullScreen}
    >
      <DialogTitle id="form-dialog-title" sx={{ m: 0, p: 2 }}>
        {title}
        <IconButton
          aria-label="close"
          onClick={onCancel}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: (theme) => theme.palette.grey[500],
          }}
        >
          <Icon icon="eva:close-fill" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>{content}</DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onCancel} color="inherit" variant="outlined">
          {cancelText}
        </Button>
        {showSubmitButton && onSubmit && (
          <Button
            onClick={onSubmit}
            color={submitButtonProps.color}
            variant={submitButtonProps.variant}
            disabled={submitButtonProps.disabled}
          >
            {submitText}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
