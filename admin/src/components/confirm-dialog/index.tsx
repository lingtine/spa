import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { useTranslation } from 'react-i18next';

// ----------------------------------------------------------------------

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  content: React.ReactNode;
  action: React.ReactNode;
  cancel?: React.ReactNode;
}

export default function ConfirmDialog({
  title,
  content,
  action,
  open,
  onClose,
  cancel,
  ...other
}: ConfirmDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog fullWidth maxWidth="xs" open={open} onClose={onClose} {...other}>
      <DialogTitle sx={{ pb: 2 }}>{title}</DialogTitle>

      <DialogContent sx={{ pb: 2.5 }}>
        <DialogContentText>{content}</DialogContentText>
      </DialogContent>

      <DialogActions>
        {cancel || (
          <Button variant="outlined" color="inherit" onClick={onClose}>
            {t('common', 'cancel', { defaultValue: 'Cancel' })}
          </Button>
        )}

        {action}
      </DialogActions>
    </Dialog>
  );
}
