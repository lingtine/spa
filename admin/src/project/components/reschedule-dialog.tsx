import type { Booking } from '../api/types';

import { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useSnackbar } from 'src/components/snackbar';

import { spaApi } from '../api/spa';
import { SlotPicker, useAvailability } from './slot-picker';
import { toMin, toHHMM, formatVND, formatDate, useServiceName, useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

type Props = {
  booking: Booking;
  open: boolean;
  onClose: () => void;
  onChanged: (booking: Booking) => void;
};

/** Admin đổi ngày/giờ/KTV: không bị giới hạn hạn chót hay số lần; vẫn kiểm tra sức chứa. */
export function RescheduleDialog({ booking, open, onClose, onChanged }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const serviceName = useServiceName();
  const [date, setDate] = useState(booking.date);
  const [time, setTime] = useState(booking.startTime);
  const [staffId, setStaffId] = useState(booking.staffId ?? '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDate(booking.date);
      setTime(booking.startTime);
      setStaffId(booking.staffId ?? '');
    }
  }, [open, booking.date, booking.startTime, booking.staffId]);

  const params = useMemo(
    () =>
      open && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? {
            date,
            serviceId: booking.serviceId,
            staffId: staffId || undefined,
            excludeBookingId: booking.id,
          }
        : null,
    [open, date, staffId, booking.serviceId, booking.id]
  );
  const availability = useAvailability(params);
  const staffList = availability.data?.staff ?? [];

  // Giờ đang chọn không còn trống ở lưới mới (đổi ngày/KTV) thì bỏ chọn để khỏi lưu nhầm.
  useEffect(() => {
    const slots = availability.data?.slots;
    if (slots && time && !slots.some((s) => s.start === time && s.available)) setTime('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availability.data]);

  const save = async () => {
    setBusy(true);
    try {
      const updated = await spaApi.bookings.reschedule(
        booking.id,
        date,
        time,
        staffId || undefined
      );
      enqueueSnackbar(
        updated.date !== booking.date
          ? t('bookings.movedTo', { code: booking.code, date: formatDate(updated.date) })
          : t('bookings.rescheduled', { code: booking.code }),
        { variant: 'success' }
      );
      onChanged(updated);
      onClose();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
      availability.reload();
    } finally {
      setBusy(false);
    }
  };

  const unchanged =
    date === booking.date && time === booking.startTime && staffId === (booking.staffId ?? '');
  // Dịch vụ chính + dịch vụ thêm: đúng bằng khung giờ đang giữ.
  const duration = toMin(booking.endTime) - toMin(booking.startTime);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {t('bookings.reschedule')} · {booking.code}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {booking.customerName} · {serviceName(booking.service)} ·{' '}
            {formatVND(booking.service?.price ?? 0)}
            <br />
            {t('bookings.currentSlot', {
              date: formatDate(booking.date),
              time: `${booking.startTime}–${booking.endTime}`,
              staff: booking.staff?.name ?? t('bookings.anyStaff'),
            })}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              fullWidth
              type="date"
              label={t('bookings.date')}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            {availability.data?.staffTracked && (
              <TextField
                select
                fullWidth
                label={t('bookings.staff')}
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
              >
                <MenuItem value="">{t('bookings.anyStaff')}</MenuItem>
                {staffList.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name}
                  </MenuItem>
                ))}
                {/* KTV hiện tại đã nghỉ việc / không còn làm dịch vụ: vẫn hiện để không mất giá trị. */}
                {booking.staffId &&
                  booking.staff &&
                  !staffList.some((s) => s.id === booking.staffId) && (
                    <MenuItem value={booking.staffId}>{booking.staff.name}</MenuItem>
                  )}
              </TextField>
            )}
          </Stack>
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              {t('bookings.startTime')}
            </Typography>
            <SlotPicker availability={availability} value={time} onChange={setTime} />
          </Box>
          {time && (
            <Typography variant="body2">
              {t('bookings.newSlot', {
                date: formatDate(date),
                time: `${time}–${toHHMM(toMin(time) + duration)}`,
              })}
            </Typography>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common.cancel')}
        </Button>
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
