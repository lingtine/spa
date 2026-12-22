import type {
  Booking,
  BookingFilters,
  BookingSource,
  BookingStatus,
  PaymentStatus,
} from '../api/types';

import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useBoolean } from 'minimal-shared/hooks';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CardActionArea from '@mui/material/CardActionArea';
import TablePagination from '@mui/material/TablePagination';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { PageHeader } from 'src/components/page-header';
import EmptyContent from 'src/components/empty-content';
import { CustomDataGrid } from 'src/components/custom-data-grid';

import { spaApi } from '../api/spa';
import { BookingActions } from '../components/booking-actions';
import { BookingStatusLabel } from '../components/booking-status-label';
import { ManualBookingDialog } from '../components/manual-booking-dialog';
import { BookingDetailDrawer } from '../components/booking-detail-drawer';
import {
  todayISO,
  formatVND,
  formatDate,
  PAYMENT_COLOR,
  useServiceName,
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
} from '../utils';

// ----------------------------------------------------------------------

const SOURCES: BookingSource[] = ['WEB', 'MINIAPP', 'ADMIN'];

/**
 * Bộ lọc nằm trên URL (?date=all&status=PENDING&paymentStatus=…&staffId=…&q=…) để
 * link từ trang Tổng quan và link chia sẻ mở đúng danh sách.
 */
function useUrlFilters() {
  const [sp, setSp] = useSearchParams();
  const filters: BookingFilters = {
    date: sp.get('date') || todayISO(),
    status: (sp.get('status') as BookingStatus) || '',
    paymentStatus: (sp.get('paymentStatus') as PaymentStatus) || '',
    source: (sp.get('source') as BookingSource) || '',
    staffId: sp.get('staffId') || '',
    q: sp.get('q') || '',
    page: Number(sp.get('page')) || 0,
    pageSize: Number(sp.get('pageSize')) || 20,
  };
  const update = (patch: Partial<BookingFilters>, keepPage = false) => {
    const next = { ...filters, ...(keepPage ? {} : { page: 0 }), ...patch };
    const out = new URLSearchParams();
    if (next.date && next.date !== todayISO()) out.set('date', next.date);
    (['status', 'paymentStatus', 'source', 'staffId', 'q'] as const).forEach((k) => {
      if (next[k]) out.set(k, String(next[k]));
    });
    if (next.page) out.set('page', String(next.page));
    if (next.pageSize !== 20) out.set('pageSize', String(next.pageSize));
    setSp(out, { replace: true });
  };
  return { filters, update };
}

export default function BookingsPage() {
  const { t } = useTranslation('spa');
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('md'));
  const createOpen = useBoolean();
  const serviceName = useServiceName();
  const [openId, setOpenId] = useState<string | null>(null);
  const { filters, update } = useUrlFilters();
  const key = JSON.stringify(filters);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const query = useMemo(() => filters, [key]);
  const list = useRequest(() => spaApi.bookings.list(query), [query]);
  const services = useRequest(() => spaApi.services.list(), []);
  const staff = useRequest(() => spaApi.staff.list(), []);

  const isAll = filters.date === 'all';
  const shift = (n: number) =>
    update({
      date: dayjs(isAll ? todayISO() : filters.date)
        .add(n, 'day')
        .format('YYYY-MM-DD'),
    });

  /**
   * Sau mỗi thao tác: tải lại danh sách — lịch đổi sang ngày khác / trạng thái khác sẽ rời
   * bộ lọc hiện tại (hộp thoại đổi lịch đã báo "đã chuyển sang <ngày>").
   */
  const onChanged = () => list.reload();

  const hasFilters = !!(
    filters.status ||
    filters.paymentStatus ||
    filters.source ||
    filters.staffId ||
    filters.q
  );

  const filterBar = (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
      <IconButton onClick={() => shift(-1)} size="small" aria-label={t('common.prevDay')}>
        <Iconify icon="eva:arrow-ios-back-fill" />
      </IconButton>
      <TextField
        size="small"
        type="date"
        value={isAll ? '' : filters.date}
        onChange={(e) => update({ date: e.target.value || 'all' })}
        sx={{ width: 160 }}
        slotProps={{ htmlInput: { 'aria-label': t('bookings.date') } }}
      />
      <IconButton onClick={() => shift(1)} size="small" aria-label={t('common.nextDay')}>
        <Iconify icon="eva:arrow-ios-forward-fill" />
      </IconButton>
      <Button
        size="small"
        variant={filters.date === todayISO() ? 'soft' : 'text'}
        onClick={() => update({ date: todayISO() })}
      >
        {t('common.today')}
      </Button>
      <Button
        size="small"
        variant={isAll ? 'soft' : 'text'}
        onClick={() => update({ date: 'all' })}
      >
        {t('common.allDates')}
      </Button>
      <TextField
        select
        size="small"
        label={t('bookings.status')}
        value={filters.status}
        onChange={(e) => update({ status: e.target.value as BookingStatus | '' })}
        sx={{ width: 160 }}
      >
        <MenuItem value="">{t('common.all')}</MenuItem>
        {BOOKING_STATUSES.map((s) => (
          <MenuItem key={s} value={s}>
            {t(`status.${s}`)}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        size="small"
        label={t('payment.column')}
        value={filters.paymentStatus}
        onChange={(e) => update({ paymentStatus: e.target.value as PaymentStatus | '' })}
        sx={{ width: 160 }}
      >
        <MenuItem value="">{t('common.all')}</MenuItem>
        {PAYMENT_STATUSES.map((s) => (
          <MenuItem key={s} value={s}>
            {t(`payment.${s}`)}
          </MenuItem>
        ))}
      </TextField>
      {(staff.data?.length ?? 0) > 0 && (
        <TextField
          select
          size="small"
          label={t('bookings.staff')}
          value={filters.staffId}
          onChange={(e) => update({ staffId: e.target.value })}
          sx={{ width: 160 }}
        >
          <MenuItem value="">{t('common.all')}</MenuItem>
          <MenuItem value="none">{t('calendar.unassigned')}</MenuItem>
          {(staff.data ?? []).map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.name}
              {!s.active && ` (${t('staff.inactive')})`}
            </MenuItem>
          ))}
        </TextField>
      )}
      <TextField
        select
        size="small"
        label={t('bookings.source')}
        value={filters.source}
        onChange={(e) => update({ source: e.target.value as BookingSource | '' })}
        sx={{ width: 150 }}
      >
        <MenuItem value="">{t('common.all')}</MenuItem>
        {SOURCES.map((s) => (
          <MenuItem key={s} value={s}>
            {t(`source.${s}`)}
          </MenuItem>
        ))}
      </TextField>
      {hasFilters && (
        <Button
          size="small"
          color="inherit"
          startIcon={<Iconify icon="mingcute:close-line" />}
          onClick={() => update({ status: '', paymentStatus: '', source: '', staffId: '', q: '' })}
        >
          {t('common.clearFilters')}
        </Button>
      )}
    </Stack>
  );

  const deposit = (row: Booking) =>
    row.depositAmount > 0 ? (
      <Stack sx={{ lineHeight: 1.4 }} alignItems="flex-start">
        <Label variant="soft" color={PAYMENT_COLOR[row.paymentStatus]}>
          {t(`payment.${row.paymentStatus}`)}
        </Label>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {formatVND(row.depositAmount)}
        </Typography>
      </Stack>
    ) : null;

  const cards = (
    <Card>
      <Box sx={{ p: 2 }}>
        <TextField
          fullWidth
          size="small"
          defaultValue={filters.q}
          placeholder={t('bookings.searchPlaceholder')}
          onKeyDown={(e) => {
            if (e.key === 'Enter') update({ q: (e.target as HTMLInputElement).value.trim() });
          }}
          onBlur={(e) =>
            e.target.value.trim() !== filters.q && update({ q: e.target.value.trim() })
          }
          sx={{ mb: 1.5 }}
        />
        {filterBar}
      </Box>
      {list.loading && !list.data ? (
        <Stack spacing={1} sx={{ p: 2 }}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={88} />
          ))}
        </Stack>
      ) : (list.data?.items.length ?? 0) === 0 ? (
        <EmptyContent title={t('bookings.empty')} sx={{ py: 6 }} />
      ) : (
        <Stack spacing={1} sx={{ px: 2, pb: 1, opacity: list.loading ? 0.6 : 1 }}>
          {list.data!.items.map((b) => (
            <Card key={b.id} variant="outlined">
              <CardActionArea component="div" onClick={() => setOpenId(b.id)} sx={{ p: 1.5 }}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="subtitle2">
                      {b.startTime}–{b.endTime}
                      {isAll && ` · ${formatDate(b.date)}`}
                    </Typography>
                    <Typography variant="body2" noWrap>
                      {b.customerName} · {b.phone}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }} noWrap>
                      {serviceName(b.service)}
                      {b.staff && ` · ${b.staff.name}`}
                    </Typography>
                    <Stack
                      direction="row"
                      spacing={0.5}
                      sx={{ mt: 0.75 }}
                      flexWrap="wrap"
                      useFlexGap
                    >
                      <BookingStatusLabel status={b.status} />
                      {b.depositAmount > 0 && (
                        <Label variant="soft" color={PAYMENT_COLOR[b.paymentStatus]}>
                          {t(`payment.${b.paymentStatus}`)} · {formatVND(b.depositAmount)}
                        </Label>
                      )}
                    </Stack>
                  </Box>
                  <BookingActions booking={b} onChanged={onChanged} />
                </Stack>
              </CardActionArea>
            </Card>
          ))}
        </Stack>
      )}
      <TablePagination
        component="div"
        count={list.data?.total ?? 0}
        page={filters.page}
        rowsPerPage={filters.pageSize}
        rowsPerPageOptions={[10, 20, 50]}
        onPageChange={(_e, page) => update({ page }, true)}
        onRowsPerPageChange={(e) => update({ pageSize: Number(e.target.value) })}
      />
    </Card>
  );

  return (
    <DashboardContent maxWidth="xl">
      <title>{`${t('bookings.title')} | ${CONFIG.appName}`}</title>

      <PageHeader
        title={t('bookings.title')}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={createOpen.onTrue}
          >
            {t('bookings.new')}
          </Button>
        }
      />

      {!!list.error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" onClick={list.reload}>
              {t('common.retry')}
            </Button>
          }
        >
          {t('common.loadError')}
        </Alert>
      )}

      {compact ? (
        cards
      ) : (
        <CustomDataGrid<Booking>
          rows={list.data?.items ?? []}
          rowCount={list.data?.total ?? 0}
          loading={list.loading}
          paginationMode="server"
          paginationModel={{ page: filters.page, pageSize: filters.pageSize }}
          onPaginationModelChange={(m) =>
            update({ page: m.page, pageSize: m.pageSize }, m.pageSize === filters.pageSize)
          }
          onSearch={(q) => update({ q })}
          searchValue={filters.q}
          searchPlaceholder={t('bookings.searchPlaceholder')}
          filters={filterBar}
          autoHeight
          onRowClick={({ row }) => setOpenId(row.id)}
          localeText={{ noRowsLabel: t('bookings.empty') }}
          sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
          columns={[
            {
              field: 'code',
              headerName: t('bookings.code'),
              width: 124,
              renderCell: ({ value }) => (
                <Typography variant="subtitle2" noWrap sx={{ fontFamily: 'monospace' }}>
                  {value}
                </Typography>
              ),
            },
            {
              field: 'date',
              headerName: t('bookings.date'),
              width: 108,
              valueFormatter: (v: string) => formatDate(v),
            },
            {
              field: 'startTime',
              headerName: t('bookings.time'),
              width: 112,
              valueGetter: (_v, r) => `${r.startTime}–${r.endTime}`,
            },
            {
              field: 'customerName',
              headerName: t('bookings.customer'),
              flex: 1,
              minWidth: 170,
              renderCell: ({ row }) => (
                <Stack sx={{ minWidth: 0, lineHeight: 1.4 }}>
                  <Typography variant="body2" noWrap title={row.customerName}>{row.customerName}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {row.phone}
                  </Typography>
                </Stack>
              ),
            },
            {
              field: 'service',
              headerName: t('bookings.service'),
              flex: 1,
              minWidth: 200,
              valueGetter: (_v, r) => serviceName(r.service),
              renderCell: ({ row }) => (
                <Stack sx={{ minWidth: 0, lineHeight: 1.4 }}>
                  <Typography variant="body2" noWrap title={serviceName(row.service)}>{serviceName(row.service)}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {formatVND((row.service?.price ?? 0) + (row.addonPrice ?? 0))}
                    {(row.addons?.length ?? 0) > 0 && ` · ${t('bookings.addonCount', { count: row.addons?.length })}`}
                  </Typography>
                </Stack>
              ),
            },
            {
              field: 'paymentStatus',
              headerName: t('payment.column'),
              width: 150,
              renderCell: ({ row }) => deposit(row),
            },
            {
              field: 'staff',
              headerName: t('bookings.staff'),
              width: 140,
              valueGetter: (_v, r) => r.staff?.name ?? '—',
            },
            {
              field: 'source',
              headerName: t('bookings.source'),
              width: 130,
              renderCell: ({ row }) => (
                <Label variant="outlined">{t(`source.${row.source}`)}</Label>
              ),
            },
            {
              field: 'status',
              headerName: t('bookings.status'),
              width: 140,
              renderCell: ({ row }) => <BookingStatusLabel status={row.status} />,
            },
            {
              field: 'note',
              headerName: t('bookings.note'),
              flex: 1,
              minWidth: 160,
              renderCell: ({ value }) =>
                value ? (
                  <Typography
                    variant="body2"
                    title={value}
                    sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                  >
                    {value}
                  </Typography>
                ) : (
                  <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                    —
                  </Typography>
                ),
            },
            {
              field: 'actions',
              headerName: '',
              width: 60,
              sortable: false,
              renderCell: ({ row }) => <BookingActions booking={row} onChanged={onChanged} />,
            },
          ]}
          getRowHeight={() => 'auto'}
          sortingMode="server"
          disableColumnSorting
        />
      )}

      <ManualBookingDialog
        open={createOpen.value}
        onClose={createOpen.onFalse}
        services={services.data ?? []}
        defaultDate={isAll ? undefined : filters.date}
        onCreated={(b) =>
          isAll || b.date === filters.date ? list.reload() : update({ date: b.date })
        }
      />

      <BookingDetailDrawer
        bookingId={openId}
        onClose={() => setOpenId(null)}
        onChanged={onChanged}
      />
    </DashboardContent>
  );
}
