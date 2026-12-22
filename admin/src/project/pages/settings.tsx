import type { DayOff, Settings, BusinessHours } from '../api/types';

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
import Checkbox from '@mui/material/Checkbox';
import ListItemText from '@mui/material/ListItemText';
import FormControlLabel from '@mui/material/FormControlLabel';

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
          <Stack spacing={3}>
            <SettingsForm />
            <BusinessHoursCard />
          </Stack>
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
      bufferMin: int(0, 120),
      maxAdvanceDays: int(1, 365),
      pendingExpireMin: int(0, 10080),
      autoConfirm: zod.boolean(),
      noShowBlockThreshold: int(0, 20),
      depositMode: zod.enum(['NONE', 'ALL', 'NO_SHOW']),
      depositType: zod.enum(['FIXED', 'PERCENT']),
      depositValue: int(0, 100_000_000),
      depositExpireMin: int(5, 1440),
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
          <Grid size={{ xs: 12, sm: 4 }}>
            <Field.Text
              name="bufferMin"
              type="number"
              label={t('settings.bufferMin')}
              helperText={t('settings.bufferMinHelp')}
              disabled={!data}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Field.Text
              name="maxAdvanceDays"
              type="number"
              label={t('settings.maxAdvanceDays')}
              disabled={!data}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Field.Text
              name="pendingExpireMin"
              type="number"
              label={t('settings.pendingExpireMin')}
              helperText={t('settings.pendingExpireMinHelp')}
              disabled={!data}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Field.Text
              name="noShowBlockThreshold"
              type="number"
              label={t('settings.noShowBlockThreshold')}
              helperText={t('settings.noShowBlockThresholdHelp')}
              disabled={!data}
            />
          </Grid>
          <Grid size={12}>
            <Field.Switch name="autoConfirm" label={t('settings.autoConfirm')} disabled={!data} />
          </Grid>
        </Grid>

        <CardHeader
          title={t('settings.deposit')}
          subheader={t('settings.depositHelp')}
          sx={{ pt: 1 }}
        />
        <Grid container spacing={2.5} sx={{ p: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Field.Select
              name="depositMode"
              label={t('settings.depositMode')}
              disabled={!data}
              options={(['NONE', 'ALL', 'NO_SHOW'] as const).map((v) => ({
                value: v,
                label: t(`settings.depositModes.${v}`),
              }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Field.Select
              name="depositType"
              label={t('settings.depositType')}
              disabled={!data}
              options={(['PERCENT', 'FIXED'] as const).map((v) => ({
                value: v,
                label: t(`settings.depositTypes.${v}`),
              }))}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Field.Text
              name="depositValue"
              type="number"
              label={t('settings.depositValue')}
              disabled={!data}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Field.Text
              name="depositExpireMin"
              type="number"
              label={t('settings.depositExpireMin')}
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

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function BusinessHoursCard() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const { data } = useRequest(() => spaApi.businessHours.list(), []);
  const [rows, setRows] = useState<BusinessHours[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setRows(data);
  }, [data]);

  const patch = (weekday: number, change: Partial<BusinessHours>) =>
    setRows((list) => list?.map((r) => (r.weekday === weekday ? { ...r, ...change } : r)) ?? null);

  const save = async () => {
    if (!rows) return;
    setBusy(true);
    try {
      setRows(await spaApi.businessHours.update(rows));
      enqueueSnackbar(t('common.saved'), { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const time = {
    type: 'time',
    size: 'small',
    slotProps: { inputLabel: { shrink: true } },
  } as const;

  return (
    <Card>
      <CardHeader title={t('settings.weeklyHours')} subheader={t('settings.weeklyHoursHelp')} />
      <Stack spacing={1.5} sx={{ p: 3 }}>
        {WEEK_ORDER.map((weekday) => {
          const r = rows?.find((x) => x.weekday === weekday);
          if (!r) return null;
          return (
            <Stack
              key={weekday}
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              alignItems={{ sm: 'center' }}
            >
              <Typography sx={{ width: 90, fontWeight: 600 }}>{t(`weekday.${weekday}`)}</Typography>
              <FormControlLabel
                sx={{ width: 110 }}
                control={
                  <Checkbox
                    checked={!r.closed}
                    onChange={(e) => patch(weekday, { closed: !e.target.checked })}
                  />
                }
                label={r.closed ? t('settings.closedDay') : t('settings.openDay')}
              />
              <TextField
                {...time}
                label={t('settings.openTime')}
                value={r.openTime}
                disabled={r.closed}
                onChange={(e) => patch(weekday, { openTime: e.target.value })}
              />
              <TextField
                {...time}
                label={t('settings.closeTime')}
                value={r.closeTime}
                disabled={r.closed}
                onChange={(e) => patch(weekday, { closeTime: e.target.value })}
              />
              <TextField
                {...time}
                label={t('settings.breakStart')}
                value={r.breakStart ?? ''}
                disabled={r.closed}
                onChange={(e) => patch(weekday, { breakStart: e.target.value || null })}
              />
              <TextField
                {...time}
                label={t('settings.breakEnd')}
                value={r.breakEnd ?? ''}
                disabled={r.closed}
                onChange={(e) => patch(weekday, { breakEnd: e.target.value || null })}
              />
            </Stack>
          );
        })}
      </Stack>
      <Stack direction="row" justifyContent="flex-end" sx={{ p: 3, pt: 0 }}>
        <Button variant="contained" loading={busy} disabled={!rows} onClick={save}>
          {t('common.save')}
        </Button>
      </Stack>
    </Card>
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
