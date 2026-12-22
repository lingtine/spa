import type { Booking, Service } from '../api/types';

import { z as zod } from 'zod';
import { useEffect } from 'react';

import { useRequest } from 'src/hooks';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';

import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useSnackbar } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { spaApi } from '../api/spa';
import { todayISO, useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  services: Service[];
  defaultDate?: string;
  onCreated: (booking: Booking) => void;
};

/** Admin tạo lịch thay khách (gọi điện, khách tới quầy). Lịch tạo ra ở trạng thái Đã xác nhận. */
export function ManualBookingDialog({ open, onClose, services, defaultDate, onCreated }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();

  const schema = zod.object({
    serviceId: zod.string().min(1, t('bookings.validation.service')),
    date: zod.string().regex(/^\d{4}-\d{2}-\d{2}$/, t('bookings.validation.date')),
    startTime: zod.string().regex(/^\d{2}:\d{2}$/, t('bookings.validation.time')),
    customerName: zod.string().trim().min(2, t('bookings.validation.name')),
    phone: zod
      .string()
      .trim()
      .regex(/^0\d{9}$/, t('bookings.validation.phone')),
    note: zod.string().trim().max(500).optional(),
    staffId: zod.string().optional(),
  });
  type Values = zod.infer<typeof schema>;

  const empty: Values = {
    serviceId: '',
    date: defaultDate || todayISO(),
    startTime: '',
    customerName: '',
    phone: '',
    note: '',
    staffId: '',
  };
  const staff = useRequest(() => spaApi.staff.list(), [open]);

  const methods = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty });
  const {
    reset,
    watch,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    if (open) reset(empty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const booking = await spaApi.bookings.create({
        ...values,
        staffId: values.staffId || undefined,
      });
      enqueueSnackbar(t('bookings.created', { code: booking.code }), { variant: 'success' });
      onCreated(booking);
      onClose();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  });

  const serviceId = watch('serviceId');
  const staffOptions = (staff.data ?? [])
    .filter((s) => s.active && (!serviceId || s.serviceIds.includes(serviceId)))
    .map((s) => ({ value: s.id, label: s.name }));

  const options = services
    .filter((s) => s.active)
    .map((s) => ({ value: s.id, label: `${s.nameVi} · ${s.durationMin} ${t('common.minutes')}` }));

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle>{t('bookings.new')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <Field.Select name="serviceId" label={t('bookings.service')} options={options} />
            {(staff.data?.length ?? 0) > 0 && (
              <Field.Select
                name="staffId"
                label={t('bookings.staff')}
                options={[{ value: '', label: t('bookings.anyStaff') }, ...staffOptions]}
              />
            )}
            <Stack direction="row" spacing={2}>
              <Field.Text
                name="date"
                type="date"
                label={t('bookings.date')}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <Field.Text
                name="startTime"
                type="time"
                label={t('bookings.startTime')}
                slotProps={{ inputLabel: { shrink: true }, htmlInput: { step: 300 } }}
              />
            </Stack>
            <Field.Text name="customerName" label={t('bookings.customerName')} />
            <Field.Text name="phone" label={t('bookings.phone')} inputMode="tel" />
            <Field.Text name="note" label={t('bookings.note')} multiline minRows={2} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {t('common.create')}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}
