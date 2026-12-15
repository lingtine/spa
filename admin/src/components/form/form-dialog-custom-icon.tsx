import { Icon } from '@iconify/react';
import type { SxProps } from '@mui/material';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  useTheme,
} from '@mui/material';
import type { ReactNode } from 'react';

interface FormDialogCustomIconProps {
  open: boolean;
  onClose: () => void;
  title: string;
  icon: string;
  children: ReactNode;
  actions?: ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  height?: string;
  contentSx?: SxProps;
  showCloseButton?: boolean;
}

export default function FormDialogCustomIcon({
  open,
  onClose,
  title,
  icon,
  children,
  actions,
  maxWidth = 'md',
  height = '85vh',
  contentSx = { pt: 3, overflowY: 'auto' },
  showCloseButton = true,
}: FormDialogCustomIconProps) {
  const theme = useTheme();

  const handleClose = () => {
    onClose();
  };

  return (
    <Dialog
      fullWidth
      maxWidth={maxWidth}
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            display: 'flex',
            flexDirection: 'column',
            height,
            overflow: 'hidden',
          },
        },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          position: 'relative',
          bgcolor: 'background.neutral',
          py: 2,
          px: 3,
        }}
      >
        <DialogTitle sx={{ p: 0, mb: 0.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Icon icon={icon} width={24} color={theme.palette.primary.main} />
          {title}
        </DialogTitle>

        {/* Close button */}
        {showCloseButton && (
          <Button
            onClick={handleClose}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              minWidth: 'unset',
              p: 0.5,
              color: theme.palette.text.secondary,
            }}
          >
            <Icon icon="solar:close-circle-bold" width={22} />
          </Button>
        )}
      </Box>

      {/* Content */}
      <DialogContent sx={contentSx}>{children}</DialogContent>

      {/* Actions */}
      {actions && (
        <DialogActions sx={{ px: 3, py: 2, bgcolor: 'background.neutral' }}>
          {actions}
        </DialogActions>
      )}
    </Dialog>
  );
}
