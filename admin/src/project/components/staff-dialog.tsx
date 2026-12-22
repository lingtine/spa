import type { Service, StaffShift, StaffDetail, StaffTimeOff } from '../api/types';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Grid from '@mui/material/Grid';
import List from '@mui/material/List';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import Divider from '@mui/material/Divider';
import Checkbox from '@mui/material/Checkbox';
import ListItem from '@mui/material/ListItem';
import TextField from '@mui/material/TextField';
import FormGroup from '@mui/material/FormGroup';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import ListItemText from '@mui/material/ListItemText';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import FormControlLabel from '@mui/material/FormControlLabel';

import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';

import { spaApi } from '../api/spa';
import ConfirmDialog from 'src/components/confirm-dialog';

import { todayISO, formatDate, useServiceName, useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

type Props = {
  open: boolean;
  onClose: () => void;
  /** null = thêm mới */
  staff: StaffDetail | null;
  services: Service[];
  onSaved: (staff: StaffDetail) => void;
  /** Ngày nghỉ lưu ngay khi thêm/xoá: báo trang cha cập nhật danh sách. */
  onTimeOffChange?: (staffId: string, timeOff: StaffTimeOff[]) => void;
};

type Form = {
  name: string;
  bio: string;
  avatarUrl: string;
  sortOrder: number;
  active: boolean;
  serviceIds: string[];
  shifts: StaffShift[];
};

const toForm = (s: StaffDetail | null): Form => ({
  name: s?.name ?? '',
  bio: s?.bio ?? '',
  avatarUrl: s?.avatarUrl ?? '',
  sortOrder: s?.sortOrder ?? 0,
  active: s?.active ?? true,
  serviceIds: s?.serviceIds ?? [],
  shifts:
    s?.shifts.map(({ weekday, start, end }) => ({ weekday, start, end })) ??
    [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start: '09:00', end: '18:00' })),
});

/** Thêm/sửa KTV: dịch vụ làm được, ca làm theo thứ (nhiều ca/ngày), ngày nghỉ. */
export function StaffDialog({ open, onClose, staff, services, onSaved, onTimeOffChange }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [form, setForm] = useState<Form>(toForm(staff));
  const serviceName = useServiceName();
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(toForm(staff));
      setTried(false);
    }
  }, [open, staff]);

  /** Ca có giờ bắt đầu không trước giờ kết thúc (chỉ số trong form.shifts). */
  const badShifts = new Set(
    form.shifts.flatMap((s, i) => (!s.start || !s.end || s.start >= s.end ? [i] : []))
  );

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleService = (id: string) =>
    set(
      'serviceIds',
      form.serviceIds.includes(id)
        ? form.serviceIds.filter((x) => x !== id)
        : [...form.serviceIds, id]
    );

  const setShift = (index: number, change: Partial<StaffShift>) =>
    set(
      'shifts',
      form.shifts.map((s, i) => (i === index ? { ...s, ...change } : s))
    );

  const save = async () => {
    setTried(true);
    if (!form.name.trim() || badShifts.size > 0) return;
    setBusy(true);
    try {
      const input = {
        ...form,
        name: form.name.trim(),
        avatarUrl: form.avatarUrl || null,
        bio: form.bio || null,
      };
      const saved = staff
        ? await spaApi.staff.update(staff.id, input)
        : await spaApi.staff.create(input);
      enqueueSnackbar(t('common.saved'), { variant: 'success' });
      onSaved(saved);
      onClose();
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
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>{staff ? t('staff.edit') : t('staff.new')}</DialogTitle>
      <DialogContent>
        <Grid container spacing={2.5} sx={{ pt: 1 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label={t('staff.name')}
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              error={tried && !form.name.trim()}
              helperText={tried && !form.name.trim() ? t('zod.required') : undefined}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              fullWidth
              type="number"
              label={t('services.sortOrder')}
              value={form.sortOrder}
              onChange={(e) => set('sortOrder', Number(e.target.value) || 0)}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }} sx={{ display: 'flex', alignItems: 'center' }}>
            <FormControlLabel
              control={
                <Switch checked={form.active} onChange={(e) => set('active', e.target.checked)} />
              }
              label={t('staff.active')}
            />
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              label={t('staff.bio')}
              value={form.bio}
              onChange={(e) => set('bio', e.target.value)}
            />
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              label={t('services.imageUrl')}
              value={form.avatarUrl}
              onChange={(e) => set('avatarUrl', e.target.value)}
            />
          </Grid>
        </Grid>

        <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
          {t('staff.services')}
        </Typography>
        <FormGroup row>
          {services.map((s) => (
            <FormControlLabel
              key={s.id}
              sx={{ width: { xs: '100%', sm: '50%' }, mr: 0 }}
              control={
                <Checkbox
                  checked={form.serviceIds.includes(s.id)}
                  onChange={() => toggleService(s.id)}
                />
              }
              label={serviceName(s)}
            />
          ))}
        </FormGroup>

        <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
          {t('staff.shifts')}
        </Typography>
        <Stack spacing={1}>
          {WEEK_ORDER.map((weekday) => {
            const rows = form.shifts
              .map((s, i) => ({ s, i }))
              .filter(({ s }) => s.weekday === weekday);
            return (
              <Stack
                key={weekday}
                direction="row"
                spacing={1.5}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
              >
                <Typography sx={{ width: 80 }}>{t(`weekday.${weekday}`)}</Typography>
                {rows.length === 0 && (
                  <Typography variant="body2" sx={{ color: 'text.disabled', width: 120 }}>
                    {t('staff.dayOff')}
                  </Typography>
                )}
                {rows.map(({ s, i }) => (
                  <Box key={i} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                    <TextField
                      {...time}
                      label={t('staff.shiftStart')}
                      value={s.start}
                      error={badShifts.has(i)}
                      helperText={badShifts.has(i) ? t('staff.shiftInvalid') : undefined}
                      onChange={(e) => setShift(i, { start: e.target.value })}
                    />
                    <TextField
                      {...time}
                      label={t('staff.shiftEnd')}
                      value={s.end}
                      error={badShifts.has(i)}
                      onChange={(e) => setShift(i, { end: e.target.value })}
                    />
                    <IconButton
                      size="small"
                      sx={{ mt: 0.5 }}
                      aria-label={t('staff.removeShift')}
                      onClick={() =>
                        set(
                          'shifts',
                          form.shifts.filter((_, j) => j !== i)
                        )
                      }
                    >
                      <Iconify icon="mingcute:close-line" />
                    </IconButton>
                  </Box>
                ))}
                <Button
                  size="small"
                  startIcon={<Iconify icon="mingcute:add-line" />}
                  onClick={() =>
                    set('shifts', [...form.shifts, { weekday, start: '09:00', end: '18:00' }])
                  }
                >
                  {t('staff.addShift')}
                </Button>
              </Stack>
            );
          })}
        </Stack>

        {badShifts.size > 0 && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {t('staff.shiftInvalid')}
          </Alert>
        )}

        {staff && (
          <>
            <Divider sx={{ my: 3 }} />
            <TimeOffEditor
              staffId={staff.id}
              initial={staff.timeOff}
              onChange={(items) => onTimeOffChange?.(staff.id, items)}
            />
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button variant="contained" loading={busy} onClick={save}>
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ----------------------------------------------------------------------

function TimeOffEditor({
  staffId,
  initial,
  onChange,
}: {
  staffId: string;
  initial: StaffTimeOff[];
  onChange: (items: StaffTimeOff[]) => void;
}) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [items, setItems] = useState(initial);
  const [date, setDate] = useState(todayISO());
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<StaffTimeOff | null>(null);

  useEffect(() => setItems(initial), [initial]);

  const commit = (next: StaffTimeOff[]) => {
    setItems(next);
    onChange(next);
  };

  const rangeInvalid = !!start && !!end && start >= end;

  const add = async () => {
    setBusy(true);
    try {
      const created = await spaApi.staff.addTimeOff(staffId, {
        date,
        start: start || null,
        end: end || null,
        reason,
      });
      commit([...items, created].sort((a, b) => a.date.localeCompare(b.date)));
      setStart('');
      setEnd('');
      setReason('');
      enqueueSnackbar(t('staff.timeOffAdded'), { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await spaApi.staff.removeTimeOff(removing.id);
      commit(items.filter((x) => x.id !== removing.id));
      enqueueSnackbar(t('staff.timeOffRemoved'), { variant: 'success' });
      setRemoving(null);
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const describe = (x: StaffTimeOff) =>
    `${formatDate(x.date)} · ${x.start && x.end ? `${x.start}–${x.end}` : t('staff.wholeDay')}`;

  const time = {
    type: 'time',
    size: 'small',
    slotProps: { inputLabel: { shrink: true } },
  } as const;

  return (
    <>
      <Typography variant="subtitle2">{t('staff.timeOff')}</Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
        {t('staff.timeOffInstant')}
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
        <TextField
          size="small"
          type="date"
          label={t('bookings.date')}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          {...time}
          label={t('settings.breakStart')}
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
        <TextField
          {...time}
          label={t('settings.breakEnd')}
          value={end}
          error={rangeInvalid}
          onChange={(e) => setEnd(e.target.value)}
        />
        <TextField
          size="small"
          label={t('settings.dayOffReason')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <Button
          variant="soft"
          onClick={add}
          loading={busy && !removing}
          disabled={!date || !start !== !end || rangeInvalid}
        >
          {t('settings.addDayOff')}
        </Button>
      </Stack>
      <Typography variant="caption" sx={{ color: rangeInvalid ? 'error.main' : 'text.secondary' }}>
        {rangeInvalid ? t('staff.shiftInvalid') : t('staff.timeOffHelp')}
      </Typography>
      <List dense>
        {items.map((x) => (
          <ListItem
            key={x.id}
            secondaryAction={
              <IconButton edge="end" aria-label={t('common.delete')} onClick={() => setRemoving(x)}>
                <Iconify icon="solar:trash-bin-trash-bold" />
              </IconButton>
            }
          >
            <ListItemText primary={describe(x)} secondary={x.reason || undefined} />
          </ListItem>
        ))}
      </List>
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={t('staff.removeTimeOff')}
        content={removing ? t('staff.removeTimeOffConfirm', { what: describe(removing) }) : ''}
        action={
          <Button variant="contained" color="error" loading={busy} onClick={remove}>
            {t('common.delete')}
          </Button>
        }
      />
    </>
  );
}
