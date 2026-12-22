import type { Service, ServiceInput } from '../api/types';

import { z as zod } from 'zod';
import { useEffect } from 'react';

import { useRequest } from 'src/hooks';
import { useForm, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';

import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';
import InputAdornment from '@mui/material/InputAdornment';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useSnackbar } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { spaApi } from '../api/spa';
import { useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  /** null = thêm mới */
  service: Service | null;
  onSaved: (service: Service) => void;
};

const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function ServiceDialog({ open, onClose, service, onSaved }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const req = t('services.validation.required');

  const schema = zod.object({
    nameVi: zod.string().trim().min(1, req),
    nameEn: zod.string().trim().min(1, req),
    slug: zod
      .string()
      .trim()
      .regex(/^[a-z0-9-]{2,}$/, t('services.validation.slug')),
    category: zod.string().trim().min(1, req),
    price: zod.coerce.number().int().min(0),
    durationMin: zod.coerce
      .number()
      .int()
      .min(5, t('services.validation.duration'))
      .max(600, t('services.validation.duration')),
    descVi: zod.string().trim(),
    descEn: zod.string().trim(),
    imageUrl: zod.string().trim(),
    sortOrder: zod.coerce.number().int(),
    active: zod.boolean(),
    resourceTypeId: zod.string(),
    isAddon: zod.boolean(),
    ruleIds: zod.array(zod.string()),
  });
  type Values = zod.infer<typeof schema>;

  const toValues = (s: Service | null): Values => ({
    nameVi: s?.nameVi ?? '',
    nameEn: s?.nameEn ?? '',
    slug: s?.slug ?? '',
    category: s?.category ?? '',
    price: s?.price ?? 0,
    durationMin: s?.durationMin ?? 60,
    descVi: s?.descVi ?? '',
    descEn: s?.descEn ?? '',
    imageUrl: s?.imageUrl ?? '',
    sortOrder: s?.sortOrder ?? 0,
    active: s?.active ?? true,
    resourceTypeId: s?.resourceTypeId ?? '',
    isAddon: s?.isAddon ?? false,
    ruleIds: (s?.isAddon ? s?.mainIds : s?.addonIds) ?? [],
  });
  const resources = useRequest(() => spaApi.resources.list(), [open]);
  const allServices = useRequest(() => spaApi.services.list(), [open]);

  const methods = useForm<Values>({
    resolver: zodResolver(schema) as any,
    defaultValues: toValues(service),
  });
  const {
    reset,
    watch,
    setValue,
    getFieldState,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    if (open) reset(toValues(service));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, service]);

  // Gợi ý slug từ tên tiếng Việt khi thêm mới và người dùng chưa tự sửa slug.
  const nameVi = watch('nameVi');
  useEffect(() => {
    if (!service && !getFieldState('slug').isDirty) setValue('slug', slugify(nameVi));
  }, [nameVi, service, setValue, getFieldState]);

  // Đổi loại (chính <-> thêm) thì danh sách quy tắc cũ không còn đúng loại.
  const isAddon = watch('isAddon');
  const ruleOptions = (allServices.data ?? []).filter((x) => x.isAddon !== isAddon && x.id !== service?.id);
  useEffect(() => {
    if (open && service && isAddon !== service.isAddon) setValue('ruleIds', []);
  }, [isAddon, open, service, setValue]);

  const onSubmit = handleSubmit(async ({ ruleIds, ...values }) => {
    const input: ServiceInput = {
      ...values,
      imageUrl: values.imageUrl || null,
      resourceTypeId: values.resourceTypeId || null,
      addonIds: values.isAddon ? [] : ruleIds,
      mainIds: values.isAddon ? ruleIds : [],
    };
    try {
      const saved = service
        ? await spaApi.services.update(service.id, input)
        : await spaApi.services.create(input);
      enqueueSnackbar(t('common.saved'), { variant: 'success' });
      onSaved(saved);
      onClose();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  });

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle>{service ? t('services.edit') : t('services.new')}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2.5} sx={{ pt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text name="nameVi" label={t('services.nameVi')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text name="nameEn" label={t('services.nameEn')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text name="slug" label={t('services.slug')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Field.Text name="category" label={t('services.category')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Field.Text
                name="price"
                type="number"
                label={t('services.price')}
                slotProps={{
                  input: { endAdornment: <InputAdornment position="end">đ</InputAdornment> },
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Field.Text
                name="durationMin"
                type="number"
                label={t('services.duration')}
                slotProps={{
                  input: {
                    endAdornment: <InputAdornment position="end">{t('units.min')}</InputAdornment>,
                  },
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Field.Text name="sortOrder" type="number" label={t('services.sortOrder')} />
            </Grid>
            <Grid size={12}>
              <Field.Switch name="isAddon" label={t('services.isAddon')} />
              <div style={{ fontSize: 12, color: 'var(--palette-text-secondary)', marginTop: -4 }}>
                {t('services.isAddonHelp')}
              </div>
            </Grid>
            <Grid size={12}>
              <Controller
                name="ruleIds"
                control={methods.control}
                render={({ field }) => (
                  <Autocomplete
                    multiple
                    disableCloseOnSelect
                    options={ruleOptions.map((o) => o.id)}
                    value={field.value.filter((id) => ruleOptions.some((o) => o.id === id))}
                    onChange={(_e, v) => field.onChange(v)}
                    getOptionLabel={(id) => {
                      const o = ruleOptions.find((x) => x.id === id);
                      return o ? `${o.nameVi} · ${o.durationMin}${t('units.min')}` : id;
                    }}
                    renderValue={(ids, getItemProps) =>
                      ids.map((id, index) => {
                        const { key, ...itemProps } = getItemProps({ index });
                        return <Chip key={key} size="small" label={ruleOptions.find((x) => x.id === id)?.nameVi ?? id} {...itemProps} />;
                      })
                    }
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label={isAddon ? t('services.appliesTo') : t('services.allowedAddons')}
                        helperText={isAddon ? t('services.appliesToHelp') : t('services.allowedAddonsHelp')}
                      />
                    )}
                  />
                )}
              />
            </Grid>
            <Grid size={12}>
              <Field.Select
                name="resourceTypeId"
                label={t('services.resourceType')}
                helperText={t('services.resourceTypeHelp')}
                options={[
                  { value: '', label: t('services.noResource') },
                  ...(resources.data ?? []).map((r) => ({
                    value: r.id,
                    label: `${r.name} × ${r.quantity}`,
                  })),
                ]}
              />
            </Grid>
            <Grid size={12}>
              <Field.Text name="descVi" label={t('services.descVi')} multiline minRows={2} />
            </Grid>
            <Grid size={12}>
              <Field.Text name="descEn" label={t('services.descEn')} multiline minRows={2} />
            </Grid>
            <Grid size={{ xs: 12, sm: 8 }}>
              <Field.Text name="imageUrl" label={t('services.imageUrl')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }} sx={{ display: 'flex', alignItems: 'center' }}>
              <Field.Switch name="active" label={t('services.active')} />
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
