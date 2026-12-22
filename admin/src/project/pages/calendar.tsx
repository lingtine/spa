import type { Booking, BookingStatus } from '../api/types';

import dayjs from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import LinearProgress from '@mui/material/LinearProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { PageHeader } from 'src/components/page-header';

import { spaApi } from '../api/spa';
import { BookingActions } from '../components/booking-actions';
import { ManualBookingDialog } from '../components/manual-booking-dialog';
import { BookingDetailDrawer } from '../components/booking-detail-drawer';
import {
  toMin,
  toHHMM,
  mondayOf,
  todayISO,
  STATUS_COLOR,
  useServiceName,
  BOOKING_STATUSES,
} from '../utils';

// ----------------------------------------------------------------------

const HOUR_PX = 64;
/** Một tuần đông vẫn nằm trong một lần tải; vượt quá thì báo. */
const PAGE_SIZE = 1000;
/** Lịch ngắn hơn ngưỡng này hiện dạng gọn một dòng. */
const COMPACT_MIN = 45;
const OTHER = '__other';

const paletteOf = (status: BookingStatus) => {
  const color = STATUS_COLOR[status];
  return color === 'default'
    ? { bg: 'grey.200', border: 'grey.500' }
    : { bg: `${color}.lighter`, border: `${color}.main` };
};

type Column = { key: string; title: string; staffId?: string; date: string; items: Booking[] };

/** Lịch dạng timeline: theo ngày (cột = KTV) hoặc theo tuần (cột = ngày). Lịch huỷ bị ẩn. */
export default function CalendarPage() {
  const { t } = useTranslation('spa');
  const serviceName = useServiceName();
  const [view, setView] = useState<'day' | 'week'>('day');
  const [date, setDate] = useState(todayISO());
  const [openId, setOpenId] = useState<string | null>(null);
  const [create, setCreate] = useState<{ date: string; time: string; staffId?: string } | null>(
    null
  );

  const from = view === 'day' ? date : mondayOf(date);
  const to = view === 'day' ? date : dayjs(from).add(6, 'day').format('YYYY-MM-DD');

  const bookings = useRequest(
    () =>
      spaApi.bookings.list({ from, to, page: 0, pageSize: PAGE_SIZE }).then((r) => ({
        items: r.items.filter((b) => b.status !== 'CANCELLED'),
        truncated: r.total > r.items.length,
      })),
    [from, to]
  );
  const staff = useRequest(() => spaApi.staff.list(), []);
  const hours = useRequest(() => spaApi.businessHours.list(), []);
  const services = useRequest(() => spaApi.services.list(), []);

  const list = bookings.data?.items ?? [];

  // Khung giờ hiển thị: giờ mở cửa rộng nhất, nới ra nếu có lịch nằm ngoài.
  const open = hours.data?.filter((h) => !h.closed) ?? [];
  const startMin = Math.min(
    open.length ? Math.min(...open.map((h) => toMin(h.openTime))) : 8 * 60,
    ...list.map((b) => toMin(b.startTime))
  );
  const endMin = Math.max(
    open.length ? Math.max(...open.map((h) => toMin(h.closeTime))) : 22 * 60,
    ...list.map((b) => toMin(b.endTime))
  );
  const startHour = Math.max(0, Math.floor(startMin / 60));
  const endHour = Math.min(24, Math.max(startHour + 1, Math.ceil(endMin / 60)));

  const step = (n: number) =>
    setDate(
      dayjs(date)
        .add(view === 'day' ? n : n * 7, 'day')
        .format('YYYY-MM-DD')
    );

  const allStaff = staff.data ?? [];
  const known = new Set(allStaff.map((s) => s.id));
  // Cột KTV: đang làm + đã nghỉ nhưng còn lịch trong ngày. Không lịch nào bị ẩn:
  // lịch chưa phân KTV hoặc KTV không còn trong danh sách vào cột "Khác".
  const staffColumns: Column[] = allStaff
    .filter((s) => s.active || list.some((b) => b.staffId === s.id))
    .map((s) => ({
      key: s.id,
      staffId: s.id,
      date,
      title: s.active ? s.name : `${s.name} (${t('staff.inactive')})`,
      items: list.filter((b) => b.staffId === s.id),
    }));
  const others = list.filter((b) => !b.staffId || !known.has(b.staffId));
  const columns: Column[] =
    view === 'day'
      ? [
          ...staffColumns,
          ...(staffColumns.length === 0 || others.length > 0
            ? [
                {
                  key: OTHER,
                  date,
                  title: staffColumns.length ? t('calendar.unassigned') : t('calendar.allBookings'),
                  items: others,
                },
              ]
            : []),
        ]
      : Array.from({ length: 7 }, (_, i) => {
          const d = dayjs(from).add(i, 'day');
          const iso = d.format('YYYY-MM-DD');
          return {
            key: iso,
            date: iso,
            title: `${t(`weekdayShort.${d.day()}`)} ${d.format('DD/MM')}`,
            items: list.filter((b) => b.date === iso),
          };
        });

  /** Bấm ô trống: mở tạo lịch với ngày/giờ (làm tròn 15 phút)/KTV của ô đó. */
  const onColumnClick = (col: Column, e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const minutes = startHour * 60 + ((e.clientY - rect.top) / HOUR_PX) * 60;
    const rounded = Math.floor(minutes / 15) * 15;
    setCreate({ date: col.date, time: toHHMM(rounded), staffId: col.staffId });
  };

  const loadError = bookings.error || hours.error || staff.error;
  const reloadAll = () => {
    bookings.reload();
    hours.reload();
    staff.reload();
  };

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
        <IconButton
          onClick={() => step(-1)}
          aria-label={view === 'day' ? t('common.prevDay') : t('calendar.prevWeek')}
        >
          <Iconify icon="eva:arrow-ios-back-fill" />
        </IconButton>
        <TextField
          size="small"
          type="date"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          slotProps={{ htmlInput: { 'aria-label': t('bookings.date') } }}
        />
        <IconButton
          onClick={() => step(1)}
          aria-label={view === 'day' ? t('common.nextDay') : t('calendar.nextWeek')}
        >
          <Iconify icon="eva:arrow-ios-forward-fill" />
        </IconButton>
        <Button size="small" onClick={() => setDate(todayISO())}>
          {t('common.today')}
        </Button>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('calendar.count', { n: list.length })}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={2} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
        {BOOKING_STATUSES.filter((s) => s !== 'CANCELLED').map((s) => {
          const p = paletteOf(s);
          return (
            <Stack key={s} direction="row" spacing={0.75} alignItems="center">
              <Box
                sx={{
                  width: 14,
                  height: 14,
                  borderRadius: 0.5,
                  bgcolor: p.bg,
                  borderLeft: 3,
                  borderColor: p.border,
                }}
              />
              <Typography variant="caption">{t(`status.${s}`)}</Typography>
            </Stack>
          );
        })}
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {t('calendar.clickHint')}
        </Typography>
      </Stack>

      {!!loadError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" onClick={reloadAll}>
              {t('common.retry')}
            </Button>
          }
        >
          {t('common.loadError')}
        </Alert>
      )}
      {bookings.data?.truncated && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t('calendar.truncated', { n: PAGE_SIZE })}
        </Alert>
      )}

      <Card sx={{ overflowX: 'auto', position: 'relative' }}>
        {(bookings.loading || hours.loading || staff.loading) && (
          <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 }} />
        )}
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
                  ...(col.date === todayISO() && view === 'week' && { color: 'primary.main' }),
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
                onClick={(e) => onColumnClick(col, e)}
                sx={{
                  position: 'relative',
                  cursor: 'copy',
                  height: (endHour - startHour) * HOUR_PX,
                  backgroundImage: (theme) =>
                    `repeating-linear-gradient(to bottom, ${theme.vars.palette.divider} 0 1px, transparent 1px ${HOUR_PX}px)`,
                }}
              >
                {layout(col.items).map(({ b, lane, lanes }) => {
                  const duration = toMin(b.endTime) - toMin(b.startTime);
                  const compact = duration < COMPACT_MIN;
                  const top = ((toMin(b.startTime) - startHour * 60) / 60) * HOUR_PX;
                  const height = Math.max(compact ? 26 : 24, (duration / 60) * HOUR_PX - 2);
                  const p = paletteOf(b.status);
                  const tip = `${b.startTime}–${b.endTime} · ${b.customerName} · ${b.phone} · ${serviceName(b.service)}${b.staff ? ` · ${b.staff.name}` : ''}${b.note ? ` · ${b.note}` : ''}`;
                  return (
                    <Tooltip key={b.id} title={tip} placement="top" enterDelay={400}>
                      <Box
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenId(b.id);
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && setOpenId(b.id)}
                        sx={{
                          position: 'absolute',
                          top,
                          height,
                          left: `calc(${(lane / lanes) * 100}% + 2px)`,
                          width: `calc(${100 / lanes}% - 4px)`,
                          bgcolor: p.bg,
                          borderLeft: 3,
                          borderColor: p.border,
                          borderRadius: 1,
                          px: 0.75,
                          py: compact ? 0 : 0.25,
                          overflow: 'hidden',
                          typography: 'caption',
                          color: 'text.primary',
                          cursor: 'pointer',
                          zIndex: 1,
                          '&:hover': { boxShadow: (theme) => theme.vars.customShadows.z8 },
                        }}
                      >
                        {compact ? (
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.5,
                              height: 1,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <b>{b.startTime}</b>
                            <Box
                              component="span"
                              sx={{ overflow: 'hidden', textOverflow: 'ellipsis', flexGrow: 1 }}
                            >
                              {b.customerName}
                            </Box>
                            <Box
                              sx={{
                                mr: -0.75,
                                flexShrink: 0,
                                '& .MuiIconButton-root': { p: 0.25 },
                              }}
                            >
                              <BookingActions booking={b} onChanged={() => bookings.reload()} />
                            </Box>
                          </Box>
                        ) : (
                          <>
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
                                <BookingActions booking={b} onChanged={() => bookings.reload()} />
                              </Box>
                            </Box>
                            <Box sx={{ fontWeight: 600 }}>{b.customerName}</Box>
                            <Box>{serviceName(b.service)}</Box>
                            {view === 'week' && b.staff && (
                              <Box sx={{ color: 'text.secondary' }}>{b.staff.name}</Box>
                            )}
                          </>
                        )}
                      </Box>
                    </Tooltip>
                  );
                })}
              </Box>
            </Box>
          ))}
        </Box>
      </Card>

      <ManualBookingDialog
        open={!!create}
        onClose={() => setCreate(null)}
        services={services.data ?? []}
        defaultDate={create?.date}
        defaultTime={create?.time}
        defaultStaffId={create?.staffId}
        onCreated={() => bookings.reload()}
      />

      <BookingDetailDrawer
        bookingId={openId}
        onClose={() => setOpenId(null)}
        onChanged={() => bookings.reload()}
      />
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
