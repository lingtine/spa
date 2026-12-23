import type { DayOff, Settings, BusinessHours } from '../api/types';

import dayjs from 'dayjs';
import { z as zod } from 'zod';
import { useBlocker } from 'react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import List from '@mui/material/List';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import ListItem from '@mui/material/ListItem';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ListItemText from '@mui/material/ListItemText';
import InputAdornment from '@mui/material/InputAdornment';
import FormControlLabel from '@mui/material/FormControlLabel';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import { PageHeader } from 'src/components/page-header';
import ConfirmDialog from 'src/components/confirm-dialog';
import { Form, Field } from 'src/components/hook-form';

import { spaApi } from '../api/spa';
import { todayISO, formatDate, useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

type TabKey = 'general' | 'rules' | 'hours' | 'deposit' | 'notifications' | 'policies';
const TABS: TabKey[] = ['general', 'rules', 'hours', 'deposit', 'notifications', 'policies'];

/** Trường nào nằm ở tab nào (để nhảy tới tab có lỗi khi bấm Lưu). */
const FIELD_TAB: Record<string, TabKey> = {
  spaName: 'general',
  hotline: 'general',
  address: 'general',
  slotMinutes: 'rules',
  capacity: 'rules',
  bookingLeadMin: 'rules',
  cancelLeadMin: 'rules',
  bufferMin: 'rules',
  maxAdvanceDays: 'rules',
  pendingExpireMin: 'rules',
  noShowBlockThreshold: 'rules',
  autoConfirm: 'rules',
  depositMode: 'deposit',
  depositType: 'deposit',
  depositValue: 'deposit',
  depositExpireMin: 'deposit',
  reminderHoursBefore: 'notifications',
  packageRemindDays: 'notifications',
  packageNoShowUsesSession: 'rules',
  privacyPolicy: 'policies',
  termsOfUse: 'policies',
};

type Values = Omit<Settings, 'id' | 'openTime' | 'closeTime'>;
// Giờ mở cửa chung do "Giờ mở cửa theo thứ" quyết định: không gửi kèm form (server vẫn nhận nếu có).
const toValues = ({ id, openTime, closeTime, ...rest }: Settings): Values => rest;

export default function SettingsPage() {
  const { t } = useTranslation('spa');
  const [tab, setTab] = useState<TabKey>('general');
  const [formDirty, setFormDirty] = useState<TabKey[]>([]);
  const [hoursDirty, setHoursDirty] = useState(false);
  const dirty = formDirty.length > 0 || hoursDirty;

  // Rời trang khi còn thay đổi chưa lưu: hỏi lại (trong app) / cảnh báo của trình duyệt.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname
  );
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const tabDirty = (k: TabKey) => (k === 'hours' ? hoursDirty : formDirty.includes(k));

  return (
    <DashboardContent>
      <title>{`${t('settings.title')} | ${CONFIG.appName}`}</title>
      <PageHeader title={t('settings.title')} />

      <Tabs
        value={tab}
        onChange={(_e, v) => setTab(v)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ mb: 3 }}
      >
        {TABS.map((k) => (
          <Tab
            key={k}
            value={k}
            label={
              <Badge
                color="warning"
                variant="dot"
                invisible={!tabDirty(k) || k === tab}
                sx={{ '& .MuiBadge-badge': { right: -6 } }}
              >
                {t(`settings.tabs.${k}`)}
              </Badge>
            }
          />
        ))}
      </Tabs>

      {/* Mọi tab luôn được mount để không mất dữ liệu đang sửa khi chuyển tab. */}
      <SettingsForm tab={tab} onTab={setTab} onDirty={setFormDirty} />
      <Box sx={{ display: tab === 'hours' ? 'block' : 'none' }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 8 }}>
            <BusinessHoursCard onDirty={setHoursDirty} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <DayOffs />
          </Grid>
        </Grid>
      </Box>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title={t('settings.unsavedTitle')}
        content={t('settings.unsavedText')}
        action={
          <Button variant="contained" color="warning" onClick={() => blocker.proceed?.()}>
            {t('settings.leave')}
          </Button>
        }
      />
    </DashboardContent>
  );
}

// ----------------------------------------------------------------------

function SettingsForm({
  tab,
  onTab,
  onDirty,
}: {
  tab: TabKey;
  onTab: (t: TabKey) => void;
  /** Các tab đang có thay đổi chưa lưu. */
  onDirty: (tabs: TabKey[]) => void;
}) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const { data, error, reload } = useRequest(() => spaApi.settings.get(), []);

  // Thông báo lỗi chung (bắt buộc, tối thiểu/tối đa…) do zod error map trong utils.ts dịch.
  const int = (min: number, max = 100000) => zod.coerce.number().int().min(min).max(max);
  const schema = zod
    .object({
      spaName: zod.string().trim().min(1),
      hotline: zod.string().trim().min(1),
      address: zod.string().trim().min(1),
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
      privacyPolicy: zod.string().max(20000),
      termsOfUse: zod.string().max(20000),
      packageRemindDays: int(0, 365),
      packageNoShowUsesSession: zod.boolean(),
    })
    .refine((v) => v.depositType !== 'PERCENT' || v.depositValue <= 100, {
      path: ['depositValue'],
      message: t('settings.depositPercentMax'),
    });

  const methods = useForm<Values>({ resolver: zodResolver(schema) as any });
  const {
    reset,
    watch,
    handleSubmit,
    formState: { isSubmitting, isDirty, dirtyFields },
  } = methods;

  useEffect(() => {
    if (data) reset(toValues(data));
  }, [data, reset]);

  const dirtyKey = isDirty
    ? [...new Set(Object.keys(dirtyFields).map((f) => FIELD_TAB[f]))].sort().join(',')
    : '';
  useEffect(() => onDirty(dirtyKey ? (dirtyKey.split(',') as TabKey[]) : []), [dirtyKey, onDirty]);

  const onSubmit = handleSubmit(
    async (values) => {
      try {
        const saved = await spaApi.settings.update(values);
        reset(toValues(saved));
        enqueueSnackbar(t('common.saved'), { variant: 'success' });
      } catch (e) {
        enqueueSnackbar(errorMessage(e), { variant: 'error' });
      }
    },
    (errors) => {
      // Lỗi ở tab khác: chuyển sang tab đó để người dùng thấy.
      const first = Object.keys(errors)[0];
      const target = first && FIELD_TAB[first];
      if (target && target !== tab) onTab(target);
      enqueueSnackbar(t('settings.fixErrors'), { variant: 'error' });
    }
  );

  const depositType = watch('depositType');

  if (error) {
    return (
      <Alert
        severity="error"
        sx={{ display: tab === 'hours' ? 'none' : 'flex' }}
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

  if (!data) {
    return (
      <Card sx={{ p: 3, display: tab === 'hours' ? 'none' : 'block' }}>
        <Stack spacing={2.5}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={52} />
          ))}
        </Stack>
      </Card>
    );
  }

  const unit = (label: string) => ({
    input: { endAdornment: <InputAdornment position="end">{label}</InputAdornment> },
  });
  const num = (name: keyof Values, label: string, u: string, help?: string) => (
    <Field.Text
      name={name}
      type="number"
      label={t(`settings.${label}`)}
      helperText={help}
      slotProps={unit(u)}
    />
  );
  const show = (k: TabKey) => ({ display: tab === k ? 'block' : 'none' });

  return (
    <Box sx={{ display: tab === 'hours' ? 'none' : 'block' }}>
      <Form methods={methods} onSubmit={onSubmit}>
        <Card>
          <Box sx={show('general')}>
            <CardHeader title={t('settings.general')} />
            <Stack spacing={2.5} sx={{ p: 3 }}>
              <Field.Text name="spaName" label={t('settings.spaName')} />
              <Field.Text name="hotline" label={t('settings.hotline')} />
              <Field.Text name="address" label={t('settings.address')} />
            </Stack>
          </Box>

          <Box sx={show('rules')}>
            <CardHeader title={t('settings.slotGroup')} subheader={t('settings.slotGroupHelp')} />
            <Grid container spacing={2.5} sx={{ p: 3 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num('slotMinutes', 'slotMinutes', t('units.min'), t('settings.slotMinutesHelp'))}
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num('bufferMin', 'bufferMin', t('units.min'), t('settings.bufferMinHelp'))}
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num('capacity', 'capacity', t('units.guests'), t('settings.capacityHelp'))}
              </Grid>
            </Grid>
            <CardHeader title={t('settings.windowGroup')} sx={{ pt: 0 }} />
            <Grid container spacing={2.5} sx={{ p: 3 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num(
                  'bookingLeadMin',
                  'bookingLeadMin',
                  t('units.min'),
                  t('settings.bookingLeadMinHelp')
                )}
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num('maxAdvanceDays', 'maxAdvanceDays', t('units.days'))}
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num(
                  'cancelLeadMin',
                  'cancelLeadMin',
                  t('units.min'),
                  t('settings.cancelLeadMinHelp')
                )}
              </Grid>
            </Grid>
            <CardHeader title={t('settings.confirmGroup')} sx={{ pt: 0 }} />
            <Grid container spacing={2.5} sx={{ p: 3 }}>
              <Grid size={12}>
                <Field.Switch name="autoConfirm" label={t('settings.autoConfirm')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num(
                  'pendingExpireMin',
                  'pendingExpireMin',
                  t('units.min'),
                  t('settings.pendingExpireMinHelp')
                )}
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num(
                  'noShowBlockThreshold',
                  'noShowBlockThreshold',
                  t('units.times'),
                  t('settings.noShowBlockThresholdHelp')
                )}
              </Grid>
              <Grid size={12}>
                <Field.Switch
                  name="packageNoShowUsesSession"
                  label={t('settings.packageNoShowUsesSession')}
                />
              </Grid>
            </Grid>
          </Box>

          <Box sx={show('deposit')}>
            <CardHeader title={t('settings.deposit')} subheader={t('settings.depositHelp')} />
            <Grid container spacing={2.5} sx={{ p: 3 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Field.Select
                  name="depositMode"
                  label={t('settings.depositMode')}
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
                  options={(['PERCENT', 'FIXED'] as const).map((v) => ({
                    value: v,
                    label: t(`settings.depositTypes.${v}`),
                  }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num(
                  'depositValue',
                  'depositValue',
                  depositType === 'PERCENT' ? '%' : 'đ',
                  depositType === 'PERCENT' ? t('settings.depositPercentHelp') : undefined
                )}
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num(
                  'depositExpireMin',
                  'depositExpireMin',
                  t('units.min'),
                  t('settings.depositExpireMinHelp')
                )}
              </Grid>
            </Grid>
          </Box>

          <Box sx={show('notifications')}>
            <CardHeader
              title={t('settings.tabs.notifications')}
              subheader={t('settings.notifyHelp')}
            />
            <Grid container spacing={2.5} sx={{ p: 3 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num('reminderHoursBefore', 'reminderHoursBefore', t('units.hours'))}
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                {num(
                  'packageRemindDays',
                  'packageRemindDays',
                  t('units.days'),
                  t('settings.packageRemindDaysHelp')
                )}
              </Grid>
            </Grid>
          </Box>

          <Box sx={show('policies')}>
            <CardHeader title={t('settings.policiesTitle')} subheader={t('settings.policiesHelp')} />
            <Stack spacing={3} sx={{ p: 3 }}>
              <Field.Text name="privacyPolicy" label={t('settings.privacyPolicy')} multiline minRows={8} maxRows={24} />
              <Field.Text name="termsOfUse" label={t('settings.termsOfUse')} multiline minRows={8} maxRows={24} />
            </Stack>
          </Box>

          <Stack
            direction="row"
            spacing={2}
            alignItems="center"
            justifyContent="flex-end"
            sx={{ p: 3, pt: 0 }}
          >
            {isDirty && (
              <Typography variant="caption" sx={{ color: 'warning.main' }}>
                {t('settings.unsavedHint')}
              </Typography>
            )}
            <Button
              color="inherit"
              disabled={!isDirty || isSubmitting}
              onClick={() => reset(toValues(data))}
            >
              {t('settings.discard')}
            </Button>
            <Button type="submit" variant="contained" loading={isSubmitting} disabled={!isDirty}>
              {t('common.save')}
            </Button>
          </Stack>
        </Card>
      </Form>
    </Box>
  );
}

// ----------------------------------------------------------------------

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Lỗi của một ngày (khớp kiểm tra businessHoursSchema ở server), null nếu hợp lệ. */
function hoursError(r: BusinessHours): string | null {
  if (r.closed) return null;
  if (!r.openTime || !r.closeTime || r.openTime >= r.closeTime) return 'hoursInvalid';
  if (!r.breakStart !== !r.breakEnd) return 'breakBoth';
  if (r.breakStart && r.breakEnd) {
    if (r.breakStart >= r.breakEnd) return 'breakOrder';
    if (r.breakStart < r.openTime || r.breakEnd > r.closeTime) return 'breakInside';
  }
  return null;
}

function BusinessHoursCard({ onDirty }: { onDirty: (dirty: boolean) => void }) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const { data, error, reload } = useRequest(() => spaApi.businessHours.list(), []);
  const [rows, setRows] = useState<BusinessHours[] | null>(null);
  const [saved, setSaved] = useState<BusinessHours[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) {
      setRows(data);
      setSaved(data);
    }
  }, [data]);

  const dirty = !!rows && JSON.stringify(rows) !== JSON.stringify(saved);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const errors = useMemo(
    () => new Map((rows ?? []).map((r) => [r.weekday, hoursError(r)])),
    [rows]
  );
  const hasErrors = [...errors.values()].some(Boolean);

  const patch = (weekday: number, change: Partial<BusinessHours>) =>
    setRows((list) => list?.map((r) => (r.weekday === weekday ? { ...r, ...change } : r)) ?? null);

  const save = async () => {
    if (!rows || hasErrors) return;
    setBusy(true);
    try {
      const next = await spaApi.businessHours.update(rows);
      setRows(next);
      setSaved(next);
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
      {!!error && (
        <Alert
          severity="error"
          sx={{ mx: 3 }}
          action={
            <Button color="inherit" onClick={reload}>
              {t('common.retry')}
            </Button>
          }
        >
          {t('common.loadError')}
        </Alert>
      )}
      <Stack spacing={1.5} sx={{ p: 3 }}>
        {!rows &&
          !error &&
          Array.from({ length: 7 }, (_, i) => <Skeleton key={i} variant="rounded" height={40} />)}
        {WEEK_ORDER.map((weekday) => {
          const r = rows?.find((x) => x.weekday === weekday);
          if (!r) return null;
          const err = errors.get(weekday);
          const breakErr = err === 'breakBoth' || err === 'breakOrder' || err === 'breakInside';
          return (
            <Box
              key={weekday}
              sx={{
                p: 1,
                mx: -1,
                borderRadius: 1,
                ...(err && { bgcolor: 'error.lighter' }),
              }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                alignItems={{ sm: 'center' }}
              >
                <Typography sx={{ width: 90, fontWeight: 600 }}>
                  {t(`weekday.${weekday}`)}
                </Typography>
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
                  error={err === 'hoursInvalid'}
                  onChange={(e) => patch(weekday, { openTime: e.target.value })}
                />
                <TextField
                  {...time}
                  label={t('settings.closeTime')}
                  value={r.closeTime}
                  disabled={r.closed}
                  error={err === 'hoursInvalid'}
                  onChange={(e) => patch(weekday, { closeTime: e.target.value })}
                />
                <TextField
                  {...time}
                  label={t('settings.breakStart')}
                  value={r.breakStart ?? ''}
                  disabled={r.closed}
                  error={breakErr}
                  onChange={(e) => patch(weekday, { breakStart: e.target.value || null })}
                />
                <TextField
                  {...time}
                  label={t('settings.breakEnd')}
                  value={r.breakEnd ?? ''}
                  disabled={r.closed}
                  error={breakErr}
                  onChange={(e) => patch(weekday, { breakEnd: e.target.value || null })}
                />
                {!r.closed && (r.breakStart || r.breakEnd) && (
                  <IconButton
                    size="small"
                    aria-label={t('settings.clearBreak')}
                    title={t('settings.clearBreak')}
                    onClick={() => patch(weekday, { breakStart: null, breakEnd: null })}
                  >
                    <Iconify icon="mingcute:close-line" />
                  </IconButton>
                )}
              </Stack>
              {err && (
                <Typography variant="caption" sx={{ color: 'error.main', pl: { sm: '102px' } }}>
                  {t(`settings.${err}`)}
                </Typography>
              )}
            </Box>
          );
        })}
      </Stack>
      <Stack
        direction="row"
        spacing={2}
        alignItems="center"
        justifyContent="flex-end"
        sx={{ p: 3, pt: 0 }}
      >
        {dirty && (
          <Typography variant="caption" sx={{ color: 'warning.main' }}>
            {t('settings.unsavedHint')}
          </Typography>
        )}
        <Button color="inherit" disabled={!dirty || busy} onClick={() => setRows(saved)}>
          {t('settings.discard')}
        </Button>
        <Button
          variant="contained"
          loading={busy}
          disabled={!rows || !dirty || hasErrors}
          onClick={save}
        >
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
  const { data, error, loading, reload, setData } = useRequest(() => spaApi.dayOffs.list(), []);
  const [date, setDate] = useState(todayISO());
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingAdd, setPendingAdd] = useState<number | null>(null);
  const [removing, setRemoving] = useState<DayOff | null>(null);

  const doAdd = async () => {
    setBusy(true);
    try {
      const { dayOff: d, bookingCount } = await spaApi.dayOffs.add(date, reason);
      setData((list = []) =>
        [...list.filter((x) => x.date !== d.date), d].sort((a, b) => a.date.localeCompare(b.date))
      );
      setReason('');
      setPendingAdd(null);
      enqueueSnackbar(
        bookingCount > 0
          ? t('settings.dayOffAddedWithBookings', { n: bookingCount })
          : t('settings.dayOffAdded'),
        { variant: bookingCount > 0 ? 'warning' : 'success' }
      );
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  /** Ngày đã có lịch: hỏi trước (lịch không tự huỷ). */
  const add = async () => {
    setBusy(true);
    try {
      const { upcoming } = await spaApi.bookings.counts({ date });
      setBusy(false);
      if (upcoming > 0) {
        setPendingAdd(upcoming);
        return;
      }
    } catch {
      setBusy(false);
    }
    await doAdd();
  };

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await spaApi.dayOffs.remove(removing.id);
      setData((list = []) => list.filter((x) => x.id !== removing.id));
      enqueueSnackbar(t('settings.dayOffRemoved'), { variant: 'success' });
      setRemoving(null);
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const upcoming = (data ?? []).filter((d) => d.date >= todayISO());
  const label = (d: { date: string }) =>
    `${t(`weekdayShort.${dayjs(d.date).day()}`)}, ${formatDate(d.date)}`;

  return (
    <Card>
      <CardHeader title={t('settings.dayOffs')} subheader={t('settings.dayOffsHelp')} />
      <Stack spacing={1.5} sx={{ p: 3, pb: 1 }}>
        <TextField
          size="small"
          type="date"
          label={t('bookings.date')}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: todayISO() } }}
        />
        <TextField
          size="small"
          label={t('settings.dayOffReason')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <Button
          variant="soft"
          loading={busy && !removing && pendingAdd === null}
          disabled={!date}
          onClick={add}
          startIcon={<Iconify icon="mingcute:add-line" />}
        >
          {t('settings.addDayOff')}
        </Button>
      </Stack>
      {error ? (
        <Alert
          severity="error"
          sx={{ m: 3 }}
          action={
            <Button color="inherit" onClick={reload}>
              {t('common.retry')}
            </Button>
          }
        >
          {t('common.loadError')}
        </Alert>
      ) : loading && !data ? (
        <Stack spacing={1} sx={{ p: 3 }}>
          <Skeleton height={32} />
          <Skeleton height={32} />
        </Stack>
      ) : upcoming.length === 0 ? (
        <Typography variant="body2" sx={{ p: 3, color: 'text.secondary' }}>
          {t('settings.noDayOffs')}
        </Typography>
      ) : (
        <List dense sx={{ px: 1, pb: 2 }}>
          {upcoming.map((d) => (
            <ListItem
              key={d.id}
              secondaryAction={
                <IconButton
                  edge="end"
                  aria-label={t('common.delete')}
                  onClick={() => setRemoving(d)}
                >
                  <Iconify icon="solar:trash-bin-trash-bold" />
                </IconButton>
              }
            >
              <ListItemText primary={label(d)} secondary={d.reason || undefined} />
            </ListItem>
          ))}
        </List>
      )}

      <ConfirmDialog
        open={pendingAdd !== null}
        onClose={() => setPendingAdd(null)}
        title={t('settings.addDayOff')}
        content={t('settings.dayOffHasBookings', { date: label({ date }), n: pendingAdd ?? 0 })}
        action={
          <Button variant="contained" color="warning" loading={busy} onClick={doAdd}>
            {t('settings.addAnyway')}
          </Button>
        }
      />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={t('settings.removeDayOff')}
        content={removing ? t('settings.removeDayOffConfirm', { date: label(removing) }) : ''}
        action={
          <Button variant="contained" color="error" loading={busy} onClick={remove}>
            {t('common.delete')}
          </Button>
        }
      />
    </Card>
  );
}
