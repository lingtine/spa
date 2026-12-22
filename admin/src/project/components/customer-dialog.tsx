import type { Customer } from '../api/types';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Skeleton from '@mui/material/Skeleton';
import Grid from '@mui/material/Grid';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import FormControlLabel from '@mui/material/FormControlLabel';

import { useRequest } from 'src/hooks';

import { useSnackbar } from 'src/components/snackbar';

import { spaApi } from '../api/spa';
import { formatVND, formatDate, useServiceName, useApiErrorMessage } from '../utils';
import { BookingStatusLabel } from './booking-status-label';

// ----------------------------------------------------------------------

type Props = {
  customerId: string | null;
  onClose: () => void;
  onSaved: (c: Customer) => void;
};

/** Hồ sơ khách: số liệu, ghi chú nội bộ, chặn đặt online, lịch sử lịch hẹn. */
export function CustomerDialog({ customerId, onClose, onSaved }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const serviceName = useServiceName();
  const { data, loading, error, reload } = useRequest(
    () => (customerId ? spaApi.customers.get(customerId) : Promise.resolve(null)),
    [customerId]
  );
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) {
      setName(data.name);
      setNote(data.note ?? '');
      setBlocked(data.blocked);
    }
  }, [data]);

  const save = async () => {
    if (!data) return;
    setBusy(true);
    try {
      const saved = await spaApi.customers.update(data.id, {
        name: name.trim() || data.name,
        note,
        blocked,
      });
      enqueueSnackbar(t('common.saved'), { variant: 'success' });
      onSaved(saved);
      onClose();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const stat = (label: string, value: React.ReactNode) => (
    <Grid size={{ xs: 6, sm: 3 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="h6">{value}</Typography>
    </Grid>
  );

  return (
    <Dialog open={!!customerId} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        {data?.name ?? '…'} · {data?.phone}
      </DialogTitle>
      <DialogContent>
        {!!error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={reload}>
                {t('common.retry')}
              </Button>
            }
          >
            {t('common.loadError')}
          </Alert>
        )}
        {!data && loading && (
          <Stack spacing={1.5}>
            <Skeleton variant="rounded" height={56} />
            <Skeleton variant="rounded" height={56} />
            <Skeleton variant="rounded" height={160} />
          </Stack>
        )}
        {data && (
          <>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              {stat(t('customers.visits'), data.visitCount)}
              {stat(t('customers.noShows'), data.noShowCount)}
              {stat(t('customers.spent'), formatVND(data.totalSpent))}
              {stat(t('customers.since'), formatDate(data.createdAt))}
            </Grid>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={t('bookings.customerName')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }} sx={{ display: 'flex', alignItems: 'center' }}>
                <FormControlLabel
                  control={
                    <Switch
                      color="error"
                      checked={blocked}
                      onChange={(e) => setBlocked(e.target.checked)}
                    />
                  }
                  label={t('customers.blockLabel')}
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  label={t('customers.note')}
                  placeholder={t('customers.notePh')}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Grid>
            </Grid>
            <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
              {t('customers.history')}
            </Typography>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t('bookings.date')}</TableCell>
                    <TableCell>{t('bookings.service')}</TableCell>
                    <TableCell>{t('bookings.staff')}</TableCell>
                    <TableCell>{t('bookings.status')}</TableCell>
                    <TableCell>{t('customers.review')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.bookings.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {formatDate(b.date)} {b.startTime}
                      </TableCell>
                      <TableCell>{serviceName(b.service)}</TableCell>
                      <TableCell>{b.staff?.name ?? '—'}</TableCell>
                      <TableCell>
                        <BookingStatusLabel status={b.status} />
                      </TableCell>
                      <TableCell>
                        {b.review
                          ? `${'★'.repeat(b.review.rating)}${b.review.comment ? ` · ${b.review.comment}` : ''}`
                          : ''}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button variant="contained" loading={busy} disabled={!data || loading} onClick={save}>
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
