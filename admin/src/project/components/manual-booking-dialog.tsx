import type { Booking, Service, Customer } from '../api/types';

import { z as zod } from 'zod';
import { useMemo, useState, useEffect } from 'react';

import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { useSnackbar } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { spaApi } from '../api/spa';
import { SlotPicker, useAvailability } from './slot-picker';
import {
  toMin,
  toHHMM,
  todayISO,
  formatVND,
  normalizePhone,
  useServiceName,
  useApiErrorMessage,
} from '../utils';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  services: Service[];
  defaultDate?: string;
  /** Bấm ô trống trên lịch: điền sẵn giờ và KTV. */
  defaultTime?: string;
  defaultStaffId?: string;
  onCreated: (booking: Booking) => void;
};

/** Admin tạo lịch thay khách (gọi điện, khách tới quầy). Lịch tạo ra ở trạng thái Đã xác nhận. */
export function ManualBookingDialog({
  open,
  onClose,
  services,
  defaultDate,
  defaultTime,
  defaultStaffId,
  onCreated,
}: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const serviceName = useServiceName();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const schema = zod.object({
    serviceId: zod.string().min(1, t('bookings.validation.service')),
    date: zod.string().regex(/^\d{4}-\d{2}-\d{2}$/, t('bookings.validation.date')),
    startTime: zod.string().regex(/^\d{2}:\d{2}$/, t('bookings.validation.slot')),
    customerName: zod.string().trim().min(2, t('bookings.validation.name')),
    phone: zod
      .string()
      .transform(normalizePhone)
      .pipe(zod.string().regex(/^0\d{9}$/, t('bookings.validation.phone'))),
    note: zod.string().trim().max(500).optional(),
    staffId: zod.string().optional(),
  });
  type Values = zod.input<typeof schema>;

  const empty: Values = {
    serviceId: '',
    date: defaultDate || todayISO(),
    startTime: defaultTime || '',
    customerName: '',
    phone: '',
    note: '',
    staffId: defaultStaffId || '',
  };

  const methods = useForm<Values>({ resolver: zodResolver(schema) as any, defaultValues: empty });
  const {
    reset,
    watch,
    setValue,
    getValues,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = methods;

  useEffect(() => {
    if (open) {
      reset(empty);
      setCustomer(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const [serviceId, date, staffId, startTime, phone] = watch([
    'serviceId',
    'date',
    'staffId',
    'startTime',
    'phone',
  ]);
  const service = services.find((s) => s.id === serviceId);

  const params = useMemo(
    () =>
      open && serviceId && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? { date, serviceId, staffId: staffId || undefined }
        : null,
    [open, serviceId, date, staffId]
  );
  const availability = useAvailability(params);
  const staffList = availability.data?.staff ?? [];

  // Đổi dịch vụ: KTV cũ không làm được thì bỏ chọn.
  useEffect(() => {
    if (availability.data && staffId && !staffList.some((s) => s.id === staffId)) {
      setValue('staffId', '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availability.data]);

  // Giờ đã chọn không còn trống ở lưới mới (đổi ngày/dịch vụ/KTV): nhảy sang khung trống gần
  // nhất trong vòng 30 phút (vd bấm 10:15 trên lịch), không có thì bỏ chọn.
  useEffect(() => {
    const slots = availability.data?.slots;
    if (slots && startTime && !slots.some((s) => s.start === startTime && s.available)) {
      const near = slots
        .filter((s) => s.available && Math.abs(toMin(s.start) - toMin(startTime)) < 30)
        .sort(
          (a, b) =>
            Math.abs(toMin(a.start) - toMin(startTime)) -
            Math.abs(toMin(b.start) - toMin(startTime))
        )[0];
      setValue('startTime', near?.start ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availability.data]);

  // Tra khách theo SĐT khi đủ 10 số.
  const normalized = normalizePhone(phone || '');
  useEffect(() => {
    if (!open || !/^0\d{9}$/.test(normalized)) {
      setCustomer(null);
      return undefined;
    }
    let alive = true;
    setLookingUp(true);
    spaApi.customers
      .list({ q: normalized, page: 0, pageSize: 5 })
      .then((r) => {
        if (!alive) return;
        const found = r.items.find((c) => c.phone === normalized) ?? null;
        setCustomer(found);
        if (found && !getValues('customerName').trim()) {
          setValue('customerName', found.name, { shouldValidate: true });
        }
      })
      .catch(() => alive && setCustomer(null))
      .finally(() => alive && setLookingUp(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalized, open]);

  const onSubmit = handleSubmit(async (raw) => {
    const values = schema.parse(raw);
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
      availability.reload();
    }
  });

  const options = services
    .filter((s) => s.active)
    .map((s) => ({
      value: s.id,
      label: `${serviceName(s)} · ${s.durationMin} ${t('common.minutes')} · ${formatVND(s.price)}`,
    }));

  const endTime = service && startTime ? toHHMM(toMin(startTime) + service.durationMin) : null;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle>{t('bookings.new')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <Field.Text
              name="phone"
              label={t('bookings.phone')}
              inputMode="tel"
              autoFocus
              helperText={lookingUp ? t('bookings.lookingUp') : t('bookings.phoneHelp')}
              slotProps={{
                input: {
                  endAdornment: lookingUp ? <CircularProgress size={16} /> : undefined,
                },
              }}
            />
            {customer && (
              <Alert
                severity={customer.blocked || customer.noShowCount > 0 ? 'warning' : 'info'}
                sx={{ '& .MuiAlert-message': { width: 1 } }}
              >
                <Typography variant="subtitle2">
                  {t('bookings.knownCustomer', {
                    name: customer.name,
                    visits: customer.visitCount,
                  })}
                </Typography>
                {customer.blocked && <div>{t('bookings.customerBlocked')}</div>}
                {customer.noShowCount > 0 && (
                  <div>{t('bookings.customerNoShows', { n: customer.noShowCount })}</div>
                )}
                {customer.note && (
                  <div>
                    {t('customers.note')}: {customer.note}
                  </div>
                )}
              </Alert>
            )}
            <Field.Text name="customerName" label={t('bookings.customerName')} />

            <Field.Select name="serviceId" label={t('bookings.service')} options={options} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Field.Text
                name="date"
                type="date"
                label={t('bookings.date')}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              {availability.data?.staffTracked && (
                <Field.Select
                  name="staffId"
                  label={t('bookings.staff')}
                  helperText={t('bookings.staffFiltered')}
                  options={[
                    { value: '', label: t('bookings.anyStaff') },
                    ...staffList.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
              )}
            </Stack>

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                {t('bookings.startTime')}
              </Typography>
              <SlotPicker
                availability={availability}
                value={startTime}
                onChange={(v) => setValue('startTime', v, { shouldValidate: true })}
                error={errors.startTime?.message}
              />
            </Box>

            {service && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {t('bookings.summary', {
                  price: formatVND(service.price),
                  duration: service.durationMin,
                })}
                {endTime && ` · ${startTime}–${endTime}`}
              </Typography>
            )}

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
