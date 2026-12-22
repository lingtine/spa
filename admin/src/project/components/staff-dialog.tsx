import type { Service, StaffShift, StaffDetail, StaffTimeOff } from '../api/types';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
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
import { todayISO, useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

type Props = {
  open: boolean;
  onClose: () => void;
  /** null = thêm mới */
  staff: StaffDetail | null;
  services: Service[];
  onSaved: (staff: StaffDetail) => void;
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
export function StaffDialog({ open, onClose, staff, services, onSaved }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [form, setForm] = useState<Form>(toForm(staff));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setForm(toForm(staff));
  }, [open, staff]);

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
    if (!form.name.trim()) return;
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
              label={s.nameVi}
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
                  <Box key={i} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <TextField
                      {...time}
                      label={t('settings.openTime')}
                      value={s.start}
                      onChange={(e) => setShift(i, { start: e.target.value })}
                    />
                    <TextField
                      {...time}
                      label={t('settings.closeTime')}
                      value={s.end}
                      onChange={(e) => setShift(i, { end: e.target.value })}
                    />
                    <IconButton
                      size="small"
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

        {staff && (
          <>
            <Divider sx={{ my: 3 }} />
            <TimeOffEditor staffId={staff.id} initial={staff.timeOff} />
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button variant="contained" loading={busy} disabled={!form.name.trim()} onClick={save}>
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ----------------------------------------------------------------------

function TimeOffEditor({ staffId, initial }: { staffId: string; initial: StaffTimeOff[] }) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [items, setItems] = useState(initial);
  const [date, setDate] = useState(todayISO());
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => setItems(initial), [initial]);

  const add = async () => {
    try {
      const created = await spaApi.staff.addTimeOff(staffId, {
        date,
        start: start || null,
        end: end || null,
        reason,
      });
      setItems((list) => [...list, created].sort((a, b) => a.date.localeCompare(b.date)));
      setStart('');
      setEnd('');
      setReason('');
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  };

  const remove = async (id: string) => {
    await spaApi.staff.removeTimeOff(id);
    setItems((list) => list.filter((x) => x.id !== id));
  };

  const time = {
    type: 'time',
    size: 'small',
    slotProps: { inputLabel: { shrink: true } },
  } as const;

  return (
    <>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        {t('staff.timeOff')}
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
        <TextField
          size="small"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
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
          onChange={(e) => setEnd(e.target.value)}
        />
        <TextField
          size="small"
          label={t('settings.dayOffReason')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <Button variant="soft" onClick={add} disabled={!date || !start !== !end}>
          {t('settings.addDayOff')}
        </Button>
      </Stack>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {t('staff.timeOffHelp')}
      </Typography>
      <List dense>
        {items.map((x) => (
          <ListItem
            key={x.id}
            secondaryAction={
              <IconButton edge="end" onClick={() => remove(x.id)}>
                <Iconify icon="solar:trash-bin-trash-bold" />
              </IconButton>
            }
          >
            <ListItemText
              primary={`${x.date} · ${x.start && x.end ? `${x.start}–${x.end}` : t('staff.wholeDay')}`}
              secondary={x.reason || undefined}
            />
          </ListItem>
        ))}
      </List>
    </>
  );
}
