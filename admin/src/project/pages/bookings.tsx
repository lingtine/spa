import type { Booking, BookingFilters, BookingSource, BookingStatus } from '../api/types';

import dayjs from 'dayjs';
import { useState } from 'react';
import { useBoolean } from 'minimal-shared/hooks';
import { useTranslation } from 'react-i18next';

import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { PageHeader } from 'src/components/page-header';
import { CustomDataGrid } from 'src/components/custom-data-grid';

import { spaApi } from '../api/spa';
import { todayISO, formatVND, PAYMENT_COLOR, BOOKING_STATUSES } from '../utils';
import { BookingActions } from '../components/booking-actions';
import { BookingStatusLabel } from '../components/booking-status-label';
import { ManualBookingDialog } from '../components/manual-booking-dialog';

// ----------------------------------------------------------------------

const SOURCES: BookingSource[] = ['WEB', 'MINIAPP', 'ADMIN'];

export default function BookingsPage() {
  const { t } = useTranslation('spa');
  const createOpen = useBoolean();

  const [filters, setFilters] = useState<BookingFilters>({
    date: todayISO(),
    status: '',
    source: '',
    q: '',
    page: 0,
    pageSize: 20,
  });
  const update = (patch: Partial<BookingFilters>) =>
    setFilters((f) => ({ ...f, page: 0, ...patch }));

  const list = useRequest(() => spaApi.bookings.list(filters), [filters]);
  const services = useRequest(() => spaApi.services.list(), []);

  const isAll = filters.date === 'all';
  const shift = (n: number) =>
    update({
      date: dayjs(isAll ? todayISO() : filters.date)
        .add(n, 'day')
        .format('YYYY-MM-DD'),
    });

  const onChanged = (b: Booking) =>
    list.setData((d) => d && { ...d, items: d.items.map((x) => (x.id === b.id ? b : x)) });

  const filterBar = (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
      <IconButton onClick={() => shift(-1)} size="small">
        <Iconify icon="eva:arrow-ios-back-fill" />
      </IconButton>
      <TextField
        size="small"
        type="date"
        value={isAll ? '' : filters.date}
        onChange={(e) => update({ date: e.target.value || 'all' })}
        sx={{ width: 160 }}
      />
      <IconButton onClick={() => shift(1)} size="small">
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
    </Stack>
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

      <CustomDataGrid<Booking>
        rows={list.data?.items ?? []}
        rowCount={list.data?.total ?? 0}
        loading={list.loading}
        paginationMode="server"
        paginationModel={{ page: filters.page, pageSize: filters.pageSize }}
        onPaginationModelChange={(m) =>
          setFilters((f) => ({ ...f, page: m.page, pageSize: m.pageSize }))
        }
        onSearch={(q) => update({ q })}
        searchPlaceholder={t('bookings.searchPlaceholder')}
        filters={filterBar}
        autoHeight
        columns={[
          {
            field: 'code',
            headerName: t('bookings.code'),
            width: 110,
            renderCell: ({ value }) => (
              <Typography variant="subtitle2" sx={{ fontFamily: 'monospace' }}>
                {value}
              </Typography>
            ),
          },
          {
            field: 'date',
            headerName: t('bookings.date'),
            width: 110,
            valueFormatter: (v: string) => dayjs(v).format('DD/MM/YYYY'),
          },
          {
            field: 'startTime',
            headerName: t('bookings.time'),
            width: 110,
            valueGetter: (_v, r) => `${r.startTime}–${r.endTime}`,
          },
          {
            field: 'customerName',
            headerName: t('bookings.customer'),
            flex: 1,
            minWidth: 180,
            renderCell: ({ row }) => (
              <Stack sx={{ py: 1, lineHeight: 1.4 }}>
                <Typography variant="body2">{row.customerName}</Typography>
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
            minWidth: 180,
            valueGetter: (_v, r) => r.service?.nameVi,
            renderCell: ({ row }) => (
              <Stack sx={{ py: 1, lineHeight: 1.4 }}>
                <Typography variant="body2">{row.service?.nameVi}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {formatVND(row.service?.price ?? 0)}
                </Typography>
              </Stack>
            ),
          },
          {
            field: 'paymentStatus',
            headerName: t('payment.column'),
            width: 150,
            renderCell: ({ row }) =>
              row.depositAmount > 0 ? (
                <Stack sx={{ py: 1, lineHeight: 1.4 }}>
                  <Label variant="soft" color={PAYMENT_COLOR[row.paymentStatus]}>
                    {t(`payment.${row.paymentStatus}`)}
                  </Label>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {formatVND(row.depositAmount)}
                  </Typography>
                </Stack>
              ) : null,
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
            renderCell: ({ row }) => <Label variant="outlined">{t(`source.${row.source}`)}</Label>,
          },
          {
            field: 'status',
            headerName: t('bookings.status'),
            width: 140,
            renderCell: ({ row }) => <BookingStatusLabel status={row.status} />,
          },
          { field: 'note', headerName: t('bookings.note'), flex: 1, minWidth: 140 },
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

      <ManualBookingDialog
        open={createOpen.value}
        onClose={createOpen.onFalse}
        services={services.data ?? []}
        defaultDate={isAll ? undefined : filters.date}
        onCreated={(b) => update({ date: b.date })}
      />
    </DashboardContent>
  );
}
