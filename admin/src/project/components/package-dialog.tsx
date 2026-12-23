import type { Package, Service } from '../api/types';

import { z as zod } from 'zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';

import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';

import { useSnackbar } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { spaApi } from '../api/spa';
import { formatVND, useServiceName, useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  /** null = thêm mới */
  pkg: Package | null;
  services: Service[];
  onSaved: (pkg: Package) => void;
};

/** Thêm / sửa một gói trong bảng giá liệu trình. */
export function PackageDialog({ open, onClose, pkg, services, onSaved }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const serviceName = useServiceName();

  const schema = zod.object({
    nameVi: zod.string().trim().min(1).max(120),
    nameEn: zod.string().trim().max(120),
    serviceId: zod.string().min(1),
    sessions: zod.coerce.number().int().min(1).max(200),
    price: zod.coerce.number().int().min(0),
    validDays: zod.coerce.number().int().min(0).max(3650),
    sortOrder: zod.coerce.number().int(),
    active: zod.boolean(),
  });
  type Values = zod.infer<typeof schema>;

  const toValues = (p: Package | null): Values => ({
    nameVi: p?.nameVi ?? '',
    nameEn: p?.nameEn ?? '',
    serviceId: p?.serviceId ?? '',
    sessions: p?.sessions ?? 10,
    price: p?.price ?? 0,
    validDays: p?.validDays ?? 180,
    sortOrder: p?.sortOrder ?? 0,
    active: p?.active ?? true,
  });

  const methods = useForm<Values>({
    resolver: zodResolver(schema) as any,
    defaultValues: toValues(pkg),
  });
  const {
    reset,
    watch,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    if (open) reset(toValues(pkg));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pkg]);

  const [serviceId, sessions, price] = watch(['serviceId', 'sessions', 'price']);
  const service = services.find((s) => s.id === serviceId);
  const n = Number(sessions) || 0;
  const listTotal = service ? service.price * n : 0;
  const saving = listTotal - (Number(price) || 0);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = pkg
        ? await spaApi.packages.update(pkg.id, values)
        : await spaApi.packages.create(values);
      enqueueSnackbar(t('common.saved'), { variant: 'success' });
      onSaved(saved);
      onClose();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  });

  const unit = (label: string) => ({
    input: { endAdornment: <InputAdornment position="end">{label}</InputAdornment> },
  });

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle>{pkg ? t('packages.edit') : t('packages.new')}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2.5} sx={{ pt: 1 }}>
            <Grid size={12}>
              <Field.Select
                name="serviceId"
                label={t('packages.service')}
                // Chỉ dịch vụ chính; kèm dịch vụ gói đang dùng dù đã tắt.
                options={services
                  .filter((s) => !s.isAddon && (s.active || s.id === pkg?.serviceId))
                  .map((s) => ({ value: s.id, label: `${serviceName(s)} · ${formatVND(s.price)}` }))}
              />
            </Grid>
            <Grid size={12}>
              <Field.Text
                name="nameVi"
                label={t('packages.nameVi')}
                placeholder={t('packages.namePh')}
              />
            </Grid>
            <Grid size={12}>
              <Field.Text name="nameEn" label={t('packages.nameEn')} helperText={t('packages.nameEnHelp')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text
                name="sessions"
                type="number"
                label={t('packages.sessions')}
                slotProps={unit(t('packages.sessionUnit'))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text name="price" type="number" label={t('packages.price')} slotProps={unit('đ')} />
            </Grid>
            {service && n > 0 && (
              <Grid size={12}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('packages.priceSummary', {
                    list: formatVND(listTotal),
                    each: formatVND(Math.round((Number(price) || 0) / n)),
                  })}
                  {saving > 0 &&
                    ` · ${t('packages.saving', { amount: formatVND(saving), pct: Math.round((saving / listTotal) * 100) })}`}
                </Typography>
              </Grid>
            )}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text
                name="validDays"
                type="number"
                label={t('packages.validDays')}
                helperText={t('packages.validDaysHelp')}
                slotProps={unit(t('units.days'))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text name="sortOrder" type="number" label={t('packages.sortOrder')} />
            </Grid>
            <Grid size={12}>
              <Field.Switch name="active" label={t('packages.activeLabel')} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}
