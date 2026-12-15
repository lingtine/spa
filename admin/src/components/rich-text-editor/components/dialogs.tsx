import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Popover,
  Select,
  Stack,
  TextField,
} from '@mui/material';
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface TableDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (rows: number, cols: number, withHeaderRow: boolean) => void;
}

export const TableDialog = memo(({ open, onClose, onConfirm }: TableDialogProps) => {
  const { t } = useTranslation('global');
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [withHeaderRow, setWithHeaderRow] = useState(true);

  const handleRowsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    if (value > 0) {
      setRows(value);
    }
  };

  const handleColsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    if (value > 0) {
      setCols(value);
    }
  };

  const handleConfirm = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onConfirm(rows, cols, withHeaderRow);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>
        {t('richTextEditor.table.insert', { defaultValue: 'Insert Table' })}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label={t('richTextEditor.table.rows', { defaultValue: 'Rows' })}
            type="number"
            value={rows}
            onChange={handleRowsChange}
            inputProps={{ min: 1 }}
            fullWidth
          />
          <TextField
            label={t('richTextEditor.table.columns', { defaultValue: 'Columns' })}
            type="number"
            value={cols}
            onChange={handleColsChange}
            inputProps={{ min: 1 }}
            fullWidth
          />
          <FormControl fullWidth>
            <InputLabel id="header-row-label">
              {t('richTextEditor.table.headerRow', { defaultValue: 'Header Row' })}
            </InputLabel>
            <Select
              labelId="header-row-label"
              value={withHeaderRow ? 'yes' : 'no'}
              label={t('richTextEditor.table.headerRow', { defaultValue: 'Header Row' })}
              onChange={(e) => setWithHeaderRow(e.target.value === 'yes')}
            >
              <MenuItem value="yes">
                {t('richTextEditor.buttons.yes', { defaultValue: 'Yes' })}
              </MenuItem>
              <MenuItem value="no">
                {t('richTextEditor.buttons.no', { defaultValue: 'No' })}
              </MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>
          {t('richTextEditor.buttons.cancel', { defaultValue: 'Cancel' })}
        </Button>
        <Button onClick={handleConfirm} variant="contained">
          {t('richTextEditor.buttons.insert', { defaultValue: 'Insert' })}
        </Button>
      </DialogActions>
    </Dialog>
  );
});

interface LinkEditorProps {
  anchorEl: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  onSubmit: (url: string) => void;
  initialUrl?: string;
}

export const LinkEditor = memo(
  ({ anchorEl, open, onClose, onSubmit, initialUrl }: LinkEditorProps) => {
    const { t } = useTranslation('global');
    const [url, setUrl] = useState(initialUrl || '');

    const handleSubmit = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onSubmit(url);
      onClose();
    };

    return (
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={onClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
      >
        <Box p={2} sx={{ minWidth: 300 }}>
          <Stack spacing={2}>
            <TextField
              fullWidth
              size="small"
              label={t('richTextEditor.link.url', { defaultValue: 'URL' })}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              autoFocus
            />
            <Button variant="contained" onClick={handleSubmit}>
              {t('richTextEditor.link.save', { defaultValue: 'Save' })}
            </Button>
          </Stack>
        </Box>
      </Popover>
    );
  }
);
