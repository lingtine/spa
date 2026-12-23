import type { Booking, Service, Customer, CustomerPackage } from '../api/types';

import { z as zod } from 'zod';
import { useMemo, useState, useEffect } from 'react';

import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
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
  const [courses, setCourses] = useState<CustomerPackage[]>([]);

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
    addonIds: zod.array(zod.string()),
    customerPackageId: zod.string().optional(),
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
    addonIds: [],
    customerPackageId: '',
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
      setCourses([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const [serviceId, date, staffId, startTime, phone, addonIds, customerPackageId] = watch([
    'serviceId',
    'date',
    'staffId',
    'startTime',
    'phone',
    'addonIds',
    'customerPackageId',
  ]);
  const service = services.find((s) => s.id === serviceId);
  // Dịch vụ thêm được đặt kèm dịch vụ chính đang chọn (theo quy tắc ở trang Dịch vụ).
  const addonOptions = services.filter((s) => s.active && s.isAddon && service?.addonIds.includes(s.id));
  const chosenAddons = addonOptions.filter((a) => addonIds.includes(a.id));
  const addonMin = chosenAddons.reduce((n, a) => n + a.durationMin, 0);
  const addonPrice = chosenAddons.reduce((n, a) => n + a.price, 0);
  const addonKey = chosenAddons.map((a) => a.id).join(',');
  // Đổi dịch vụ chính: bỏ các dịch vụ thêm không áp dụng.
  useEffect(() => {
    if (addonIds.some((id) => !addonOptions.some((a) => a.id === id))) setValue('addonIds', addonIds.filter((id) => addonOptions.some((a) => a.id === id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId]);

  const params = useMemo(
    () =>
      open && serviceId && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? { date, serviceId, staffId: staffId || undefined, addons: addonKey || undefined }
        : null,
    [open, serviceId, date, staffId, addonKey]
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

  // Khách có liệu trình còn buổi cho dịch vụ đang chọn: tự chọn liệu trình đó (bỏ chọn được).
  useEffect(() => {
    if (!open || !customer || !serviceId) {
      setCourses([]);
      setValue('customerPackageId', '');
      return undefined;
    }
    let alive = true;
    spaApi.customerPackages
      .list({ phone: customer.phone, serviceId, usable: '1' })
      .then((r) => {
        if (!alive) return;
        // Liệu trình hết hạn trước ngày hẹn thì không dùng được cho lịch này.
        const usable = r.items.filter((p) => !p.expiresOn || p.expiresOn >= date);
        setCourses(usable);
        setValue('customerPackageId', usable[0]?.id ?? '');
      })
      .catch(() => alive && setCourses([]));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer?.id, serviceId, date, open]);
  const course = courses.find((p) => p.id === customerPackageId);

  const onSubmit = handleSubmit(async (raw) => {
    const values = schema.parse(raw);
    try {
      const booking = await spaApi.bookings.create({
        ...values,
        staffId: values.staffId || undefined,
        addonIds: chosenAddons.map((a) => a.id),
        customerPackageId: values.customerPackageId || undefined,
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
    .filter((s) => s.active && !s.isAddon)
    .map((s) => ({
      value: s.id,
      label: `${serviceName(s)} · ${s.durationMin} ${t('common.minutes')} · ${formatVND(s.price)}`,
    }));

  const endTime = service && startTime ? toHHMM(toMin(startTime) + service.durationMin + addonMin) : null;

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
            {addonOptions.length > 0 && (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  {t('bookings.addonsPick')}
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {addonOptions.map((a) => {
                    const on = addonIds.includes(a.id);
                    return (
                      <Chip
                        key={a.id}
                        clickable
                        color={on ? 'primary' : 'default'}
                        variant={on ? 'filled' : 'outlined'}
                        label={`${serviceName(a)} · +${a.durationMin} ${t('common.minutes')} · +${formatVND(a.price)}`}
                        onClick={() =>
                          setValue('addonIds', on ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id])
                        }
                      />
                    );
                  })}
                </Stack>
              </Box>
            )}
            {courses.length > 0 && (
              <Field.Select
                name="customerPackageId"
                label={t('packages.payWith')}
                helperText={t('packages.payWithHelp')}
                options={[
                  { value: '', label: t('packages.payNormally') },
                  ...courses.map((p) => ({
                    value: p.id,
                    label: `${p.nameVi} · ${t('packages.availableCount', { n: p.available })}`,
                  })),
                ]}
              />
            )}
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
                  price: formatVND((course ? 0 : service.price) + addonPrice),
                  duration: service.durationMin + addonMin,
                })}
                {course && ` · ${t('packages.prepaid')}`}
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
