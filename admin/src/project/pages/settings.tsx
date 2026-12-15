import type { DayOff, Settings } from '../api/types';

import dayjs from 'dayjs';
import { z as zod } from 'zod';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';

import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import List from '@mui/material/List';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import ListItem from '@mui/material/ListItem';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ListItemText from '@mui/material/ListItemText';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import { PageHeader } from 'src/components/page-header';
import { Form, Field } from 'src/components/hook-form';

import { spaApi } from '../api/spa';
import { todayISO, useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

const withoutId = ({ id, ...rest }: Settings): Omit<Settings, 'id'> => rest;

export default function SettingsPage() {
  const { t } = useTranslation('spa');

  return (
    <DashboardContent>
      <title>{`${t('settings.title')} | ${CONFIG.appName}`}</title>
      <PageHeader title={t('settings.title')} />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <SettingsForm />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <DayOffs />
        </Grid>
      </Grid>
    </DashboardContent>
  );
}

// ----------------------------------------------------------------------

function SettingsForm() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const { data, error, reload } = useRequest(() => spaApi.settings.get(), []);

  const hhmm = zod.string().regex(/^\d{2}:\d{2}$/);
  const int = (min: number, max = 100000) => zod.coerce.number().int().min(min).max(max);
  const schema = zod
    .object({
      spaName: zod.string().trim().min(1),
      hotline: zod.string().trim().min(1),
      address: zod.string().trim().min(1),
      openTime: hhmm,
      closeTime: hhmm,
      slotMinutes: int(10, 120),
      capacity: int(1, 50),
      bookingLeadMin: int(0),
      reminderHoursBefore: int(1, 72),
      cancelLeadMin: int(0),
    })
    .refine((v) => v.openTime < v.closeTime, {
      path: ['closeTime'],
      message: t('settings.hoursInvalid'),
    });
  type Values = Omit<Settings, 'id'>;

  const methods = useForm<Values>({ resolver: zodResolver(schema) as any });
  const {
    reset,
    handleSubmit,
    formState: { isSubmitting, isDirty },
  } = methods;

  useEffect(() => {
    if (data) {
      reset(withoutId(data));
    }
  }, [data, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await spaApi.settings.update(values);
      reset(withoutId(saved));
      enqueueSnackbar(t('common.saved'), { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  });

  if (error) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" onClick={reload}>
            {t('common.retry')}
          </Button>
        }
      >
        {t('common.loadError')}
      </Alert>
    );
  }

  const time = { type: 'time', slotProps: { inputLabel: { shrink: true } } } as const;

  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <Card>
        <CardHeader title={t('settings.general')} />
        <Stack spacing={2.5} sx={{ p: 3 }}>
          <Field.Text name="spaName" label={t('settings.spaName')} disabled={!data} />
          <Field.Text name="hotline" label={t('settings.hotline')} disabled={!data} />
          <Field.Text name="address" label={t('settings.address')} disabled={!data} />
        </Stack>

        <CardHeader title={t('settings.hours')} sx={{ pt: 1 }} />
        <Grid container spacing={2.5} sx={{ p: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Field.Text name="openTime" label={t('settings.openTime')} disabled={!data} {...time} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Field.Text
              name="closeTime"
              label={t('settings.closeTime')}
              disabled={!data}
              {...time}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Field.Text
              name="slotMinutes"
              type="number"
              label={t('settings.slotMinutes')}
              disabled={!data}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Field.Text
              name="capacity"
              type="number"
              label={t('settings.capacity')}
              disabled={!data}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Field.Text
              name="bookingLeadMin"
              type="number"
              label={t('settings.bookingLeadMin')}
              disabled={!data}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Field.Text
              name="cancelLeadMin"
              type="number"
              label={t('settings.cancelLeadMin')}
              disabled={!data}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Field.Text
              name="reminderHoursBefore"
              type="number"
              label={t('settings.reminderHoursBefore')}
              disabled={!data}
            />
          </Grid>
        </Grid>

        <Stack direction="row" justifyContent="flex-end" sx={{ p: 3, pt: 0 }}>
          <Button type="submit" variant="contained" loading={isSubmitting} disabled={!isDirty}>
            {t('common.save')}
          </Button>
        </Stack>
      </Card>
    </Form>
  );
}

// ----------------------------------------------------------------------

function DayOffs() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const { data, setData } = useRequest(() => spaApi.dayOffs.list(), []);
  const [date, setDate] = useState(todayISO());
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async () => {
    setBusy(true);
    try {
      const d = await spaApi.dayOffs.add(date, reason);
      setData((list = []) =>
        [...list.filter((x) => x.date !== d.date), d].sort((a, b) => a.date.localeCompare(b.date))
      );
      setReason('');
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (d: DayOff) => {
    try {
      await spaApi.dayOffs.remove(d.id);
      setData((list = []) => list.filter((x) => x.id !== d.id));
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  };

  const upcoming = (data ?? []).filter((d) => d.date >= todayISO());

  return (
    <Card>
      <CardHeader title={t('settings.dayOffs')} />
      <Stack spacing={1.5} sx={{ p: 3, pb: 1 }}>
        <TextField
          size="small"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <TextField
          size="small"
          label={t('settings.dayOffReason')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <Button
          variant="soft"
          loading={busy}
          disabled={!date}
          onClick={add}
          startIcon={<Iconify icon="mingcute:add-line" />}
        >
          {t('settings.addDayOff')}
        </Button>
      </Stack>
      {upcoming.length === 0 ? (
        <Typography variant="body2" sx={{ p: 3, color: 'text.secondary' }}>
          {t('settings.noDayOffs')}
        </Typography>
      ) : (
        <List dense sx={{ px: 1, pb: 2 }}>
          {upcoming.map((d) => (
            <ListItem
              key={d.id}
              secondaryAction={
                <IconButton edge="end" onClick={() => remove(d)}>
                  <Iconify icon="solar:trash-bin-trash-bold" />
                </IconButton>
              }
            >
              <ListItemText
                primary={dayjs(d.date).format('ddd, DD/MM/YYYY')}
                secondary={d.reason || undefined}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Card>
  );
}
