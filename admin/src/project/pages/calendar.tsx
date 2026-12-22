import type { Booking } from '../api/types';

import dayjs from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { PageHeader } from 'src/components/page-header';

import { spaApi } from '../api/spa';
import { todayISO, STATUS_COLOR } from '../utils';
import { BookingActions } from '../components/booking-actions';

// ----------------------------------------------------------------------

const HOUR_PX = 64;
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const UNASSIGNED = 'none';

/** Lịch dạng timeline: theo ngày (cột = KTV) hoặc theo tuần (cột = ngày). Lịch huỷ bị ẩn. */
export default function CalendarPage() {
  const { t } = useTranslation('spa');
  const [view, setView] = useState<'day' | 'week'>('day');
  const [date, setDate] = useState(todayISO());

  const from =
    view === 'day' ? date : dayjs(date).startOf('week').add(1, 'day').format('YYYY-MM-DD');
  const to = view === 'day' ? date : dayjs(from).add(6, 'day').format('YYYY-MM-DD');

  const bookings = useRequest(
    () =>
      spaApi.bookings
        .list({ from, to, page: 0, pageSize: 500 })
        .then((r) => r.items.filter((b) => b.status !== 'CANCELLED')),
    [from, to]
  );
  const staff = useRequest(() => spaApi.staff.list(), []);
  const hours = useRequest(() => spaApi.businessHours.list(), []);

  const open = hours.data?.filter((h) => !h.closed) ?? [];
  const startHour = open.length
    ? Math.floor(Math.min(...open.map((h) => toMin(h.openTime))) / 60)
    : 8;
  const endHour = open.length
    ? Math.ceil(Math.max(...open.map((h) => toMin(h.closeTime))) / 60)
    : 22;

  const replace = (b: Booking) =>
    bookings.setData((list = []) =>
      list.map((x) => (x.id === b.id ? b : x)).filter((x) => x.status !== 'CANCELLED')
    );
  const step = (n: number) =>
    setDate(
      dayjs(date)
        .add(view === 'day' ? n : n * 7, 'day')
        .format('YYYY-MM-DD')
    );

  const list = bookings.data ?? [];
  const activeStaff = (staff.data ?? []).filter((s) => s.active);
  const columns =
    view === 'day'
      ? [
          ...activeStaff.map((s) => ({
            key: s.id,
            title: s.name,
            items: list.filter((b) => b.staffId === s.id),
          })),
          ...(activeStaff.length === 0 || list.some((b) => !b.staffId)
            ? [
                {
                  key: UNASSIGNED,
                  title: activeStaff.length ? t('calendar.unassigned') : t('calendar.allBookings'),
                  items: list.filter((b) => !b.staffId),
                },
              ]
            : []),
        ]
      : Array.from({ length: 7 }, (_, i) => {
          const d = dayjs(from).add(i, 'day');
          const iso = d.format('YYYY-MM-DD');
          return {
            key: iso,
            title: d.format('ddd DD/MM'),
            items: list.filter((b) => b.date === iso),
          };
        });

  return (
    <DashboardContent maxWidth={false}>
      <title>{`${t('calendar.title')} | ${CONFIG.appName}`}</title>
      <PageHeader title={t('calendar.title')} />

      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{ mb: 2 }}
        flexWrap="wrap"
        useFlexGap
      >
        <ToggleButtonGroup
          size="small"
          exclusive
          value={view}
          onChange={(_e, v) => v && setView(v)}
        >
          <ToggleButton value="day">{t('calendar.day')}</ToggleButton>
          <ToggleButton value="week">{t('calendar.week')}</ToggleButton>
        </ToggleButtonGroup>
        <IconButton onClick={() => step(-1)}>
          <Iconify icon="eva:arrow-ios-back-fill" />
        </IconButton>
        <TextField
          size="small"
          type="date"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
        <IconButton onClick={() => step(1)}>
          <Iconify icon="eva:arrow-ios-forward-fill" />
        </IconButton>
        <Button size="small" onClick={() => setDate(todayISO())}>
          {t('common.today')}
        </Button>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('calendar.count', { n: list.length })}
        </Typography>
      </Stack>

      <Card sx={{ overflowX: 'auto' }}>
        <Box sx={{ display: 'flex', minWidth: 120 + columns.length * 170 }}>
          {/* time axis */}
          <Box sx={{ width: 56, flex: 'none', pt: '40px' }}>
            {Array.from({ length: endHour - startHour }, (_, i) => (
              <Box
                key={i}
                sx={{
                  height: HOUR_PX,
                  typography: 'caption',
                  color: 'text.secondary',
                  textAlign: 'right',
                  pr: 1,
                  mt: i === 0 ? '-8px' : 0,
                }}
              >
                {String(startHour + i).padStart(2, '0')}:00
              </Box>
            ))}
          </Box>
          {columns.map((col) => (
            <Box
              key={col.key}
              sx={{ flex: 1, minWidth: 170, borderLeft: 1, borderColor: 'divider' }}
            >
              <Box
                sx={{
                  height: 40,
                  px: 1,
                  display: 'flex',
                  alignItems: 'center',
                  typography: 'subtitle2',
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                {col.title}
                <Typography
                  component="span"
                  variant="caption"
                  sx={{ ml: 0.5, color: 'text.secondary' }}
                >
                  ({col.items.length})
                </Typography>
              </Box>
              <Box
                sx={{
                  position: 'relative',
                  height: (endHour - startHour) * HOUR_PX,
                  backgroundImage: (theme) =>
                    `repeating-linear-gradient(to bottom, ${theme.vars.palette.divider} 0 1px, transparent 1px ${HOUR_PX}px)`,
                }}
              >
                {layout(col.items).map(({ b, lane, lanes }) => {
                  const top = ((toMin(b.startTime) - startHour * 60) / 60) * HOUR_PX;
                  const height = Math.max(
                    24,
                    ((toMin(b.endTime) - toMin(b.startTime)) / 60) * HOUR_PX - 2
                  );
                  const color = STATUS_COLOR[b.status];
                  const palette = color === 'default' ? 'grey' : color;
                  return (
                    <Box
                      key={b.id}
                      sx={{
                        position: 'absolute',
                        top,
                        height,
                        left: `calc(${(lane / lanes) * 100}% + 2px)`,
                        width: `calc(${100 / lanes}% - 4px)`,
                        bgcolor: palette === 'grey' ? 'grey.200' : `${palette}.lighter`,
                        borderLeft: 3,
                        borderColor: palette === 'grey' ? 'grey.500' : `${palette}.main`,
                        borderRadius: 1,
                        px: 0.75,
                        py: 0.25,
                        overflow: 'hidden',
                        typography: 'caption',
                        color: 'text.primary',
                      }}
                      title={`${b.code} · ${b.customerName} · ${b.phone}${b.note ? ` · ${b.note}` : ''}`}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                        }}
                      >
                        <b>
                          {b.startTime}–{b.endTime}
                        </b>
                        <Box sx={{ mt: -0.5, mr: -0.75 }}>
                          <BookingActions booking={b} onChanged={replace} />
                        </Box>
                      </Box>
                      <Box sx={{ fontWeight: 600 }}>{b.customerName}</Box>
                      <Box>{b.service.nameVi}</Box>
                      {view === 'week' && b.staff && (
                        <Box sx={{ color: 'text.secondary' }}>{b.staff.name}</Box>
                      )}
                    </Box>
                  );
                })}
              </Box>
            </Box>
          ))}
        </Box>
      </Card>
    </DashboardContent>
  );
}

/** Overlapping bookings in one column share the width side by side. */
function layout(items: Booking[]) {
  const sorted = [...items].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const placed: { b: Booking; lane: number; lanes: number }[] = [];
  let group: { b: Booking; lane: number; lanes: number }[] = [];
  let groupEnd = '';
  const laneEnds: string[] = [];
  const flush = () => {
    const lanes = Math.max(1, ...group.map((g) => g.lane + 1));
    group.forEach((g) => (g.lanes = lanes));
    placed.push(...group);
    group = [];
    laneEnds.length = 0;
  };
  for (const b of sorted) {
    if (group.length && b.startTime >= groupEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= b.startTime);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = b.endTime;
    group.push({ b, lane, lanes: 1 });
    groupEnd = group.length === 1 || b.endTime > groupEnd ? b.endTime : groupEnd;
  }
  if (group.length) flush();
  return placed;
}
