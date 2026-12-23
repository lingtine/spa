import type { Package, CustomerPackageDetail } from '../api/types';

import dayjs from 'dayjs';
import { z as zod } from 'zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';

import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';

import { useSnackbar } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { spaApi } from '../api/spa';
import { formatVND, normalizePhone, useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  /** Bảng giá (chỉ gói đang bán được chọn). */
  packages: Package[];
  /** Mở từ hồ sơ khách: điền sẵn và khoá SĐT. */
  customer?: { name: string; phone: string } | null;
  onSold: (sold: CustomerPackageDetail) => void;
};

/** Bán một liệu trình tại quầy: khách trả tiền trước, các buổi được trừ dần theo lịch hẹn. */
export function SellPackageDialog({ open, onClose, packages, customer, onSold }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();

  const schema = zod.object({
    packageId: zod.string().min(1),
    phone: zod
      .string()
      .transform(normalizePhone)
      .pipe(zod.string().regex(/^0\d{9}$/, t('bookings.validation.phone'))),
    customerName: zod.string().trim().min(2, t('bookings.validation.name')),
    price: zod.coerce.number().int().min(0),
    usedSessions: zod.coerce.number().int().min(0).max(200),
    expiresOn: zod.string(),
    note: zod.string().trim().max(500),
  });
  type Values = zod.input<typeof schema>;

  const empty: Values = {
    packageId: '',
    phone: customer?.phone ?? '',
    customerName: customer?.name ?? '',
    price: 0,
    usedSessions: 0,
    expiresOn: '',
    note: '',
  };

  const methods = useForm<Values>({ resolver: zodResolver(schema) as any, defaultValues: empty });
  const {
    reset,
    watch,
    setValue,
    getValues,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    if (open) reset(empty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const [packageId, phone, usedSessions] = watch(['packageId', 'phone', 'usedSessions']);
  const pkg = packages.find((p) => p.id === packageId);

  // Chọn gói: điền giá niêm yết và hạn dùng theo số ngày hiệu lực của gói.
  useEffect(() => {
    if (!pkg) return;
    setValue('price', pkg.price);
    setValue('expiresOn', pkg.validDays > 0 ? dayjs().add(pkg.validDays, 'day').format('YYYY-MM-DD') : '');
  }, [pkg, setValue]);

  // Tra tên khách theo SĐT khi đủ 10 số (khi không mở từ hồ sơ khách).
  const normalized = normalizePhone(String(phone || ''));
  useEffect(() => {
    if (!open || customer || !/^0\d{9}$/.test(normalized)) return undefined;
    let alive = true;
    spaApi.customers
      .list({ q: normalized, page: 0, pageSize: 5 })
      .then((r) => {
        const found = r.items.find((c) => c.phone === normalized);
        if (alive && found && !getValues('customerName').trim())
          setValue('customerName', found.name, { shouldValidate: true });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalized, open]);

  const onSubmit = handleSubmit(async (raw) => {
    const v = schema.parse(raw);
    try {
      const sold = await spaApi.customerPackages.sell({
        packageId: v.packageId,
        phone: v.phone,
        customerName: v.customerName,
        price: v.price,
        usedSessions: v.usedSessions || undefined,
        expiresOn: v.expiresOn || null,
        note: v.note || undefined,
      });
      enqueueSnackbar(t('packages.soldTo', { name: sold.nameVi, customer: sold.customer.name }), {
        variant: 'success',
      });
      onSold(sold);
      onClose();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  });

  const options = packages
    .filter((p) => p.active)
    .map((p) => ({
      value: p.id,
      label: `${p.nameVi} · ${p.sessions} ${t('packages.sessionUnit')} · ${formatVND(p.price)}`,
    }));
  const tooMany = !!pkg && Number(usedSessions) > pkg.sessions;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle>{t('packages.sellTitle')}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2.5} sx={{ pt: 1 }}>
            {options.length === 0 && (
              <Grid size={12}>
                <Alert severity="info">{t('packages.noCatalog')}</Alert>
              </Grid>
            )}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text
                name="phone"
                label={t('bookings.phone')}
                inputMode="tel"
                disabled={!!customer}
                autoFocus={!customer}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text name="customerName" label={t('bookings.customerName')} />
            </Grid>
            <Grid size={12}>
              <Field.Select name="packageId" label={t('packages.package')} options={options} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text
                name="price"
                type="number"
                label={t('packages.paid')}
                helperText={t('packages.paidHelp')}
                slotProps={{
                  input: { endAdornment: <InputAdornment position="end">đ</InputAdornment> },
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text
                name="expiresOn"
                type="date"
                label={t('packages.expiresOn')}
                helperText={t('packages.expiresOnHelp')}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text
                name="usedSessions"
                type="number"
                label={t('packages.usedBefore')}
                helperText={tooMany ? t('packages.usedBeforeMax', { n: pkg.sessions }) : t('packages.usedBeforeHelp')}
                error={tooMany}
              />
            </Grid>
            <Grid size={12}>
              <Field.Text name="note" label={t('bookings.note')} multiline minRows={2} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting} disabled={tooMany}>
            {t('packages.sell')}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}
