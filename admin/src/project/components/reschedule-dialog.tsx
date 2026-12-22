import type { Booking } from '../api/types';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useSnackbar } from 'src/components/snackbar';

import { spaApi } from '../api/spa';
import { useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

type Props = {
  booking: Booking;
  open: boolean;
  onClose: () => void;
  onChanged: (booking: Booking) => void;
};

/** Admin đổi ngày/giờ: không bị giới hạn hạn chót hay số lần; vẫn kiểm tra sức chứa. */
export function RescheduleDialog({ booking, open, onClose, onChanged }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [date, setDate] = useState(booking.date);
  const [time, setTime] = useState(booking.startTime);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDate(booking.date);
      setTime(booking.startTime);
    }
  }, [open, booking.date, booking.startTime]);

  const save = async () => {
    setBusy(true);
    try {
      const updated = await spaApi.bookings.reschedule(booking.id, date, time);
      onChanged(updated);
      enqueueSnackbar(t('bookings.rescheduled', { code: booking.code }), { variant: 'success' });
      onClose();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const unchanged = date === booking.date && time === booking.startTime;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>
        {t('bookings.reschedule')} · {booking.code}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <TextField
            type="date"
            label={t('bookings.date')}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            type="time"
            label={t('bookings.startTime')}
            value={time}
            onChange={(e) => setTime(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="contained"
          loading={busy}
          disabled={unchanged || !date || !time}
          onClick={save}
        >
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
