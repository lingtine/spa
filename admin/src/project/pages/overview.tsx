import type { Booking } from '../api/types';

import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { PageHeader } from 'src/components/page-header';
import { CustomDataGrid } from 'src/components/custom-data-grid';
import { Chart, useChart } from 'src/components/chart';

import { spaApi } from '../api/spa';
import { formatVND } from '../utils';
import { BookingActions } from '../components/booking-actions';
import { BookingStatusLabel } from '../components/booking-status-label';

// ----------------------------------------------------------------------

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ComponentProps<typeof Iconify>['icon'];
  color: 'primary' | 'warning' | 'info' | 'error';
}) {
  return (
    <Card sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box
        sx={(theme) => ({
          width: 48,
          height: 48,
          borderRadius: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: theme.vars.palette[color].main,
          bgcolor: `rgba(${theme.vars.palette[color].mainChannel} / 0.12)`,
        })}
      >
        <Iconify icon={icon} width={28} />
      </Box>
      <div>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {label}
        </Typography>
        <Typography variant="h3">{value}</Typography>
      </div>
    </Card>
  );
}

export default function OverviewPage() {
  const { t } = useTranslation('spa');
  const theme = useTheme();
  const { data, loading, error, reload, setData } = useRequest(() => spaApi.dashboard(), []);

  const chartOptions = useChart({
    colors: [theme.palette.primary.main, theme.palette.warning.main],
    stroke: { width: [0, 3] },
    xaxis: { categories: (data?.last7 ?? []).map((d) => dayjs(d.date).format('DD/MM')) },
    yaxis: [
      {
        title: { text: t('overview.chartBookings') },
        labels: { formatter: (v: number) => `${Math.round(v)}` },
      },
      {
        opposite: true,
        title: { text: t('overview.chartRevenue') },
        labels: { formatter: (v: number) => formatVND(Math.round(v)) },
      },
    ],
    tooltip: { shared: true, intersect: false },
    plotOptions: { bar: { columnWidth: '40%' } },
  });

  const onChanged = (b: Booking) =>
    setData((d) => d && { ...d, todays: d.todays.map((x) => (x.id === b.id ? b : x)) });

  const stats = data?.stats;

  return (
    <DashboardContent>
      <title>{`${t('overview.title')} | ${CONFIG.appName}`}</title>

      <PageHeader
        title={t('overview.title')}
        subtitle={
          data
            ? `${dayjs(data.today).format('DD/MM/YYYY')} · ${t('overview.znsMode')}: ${data.znsMode}`
            : undefined
        }
        action={
          <Button
            component={RouterLink}
            href={paths.dashboard.bookings}
            variant="outlined"
            endIcon={<Iconify icon="eva:arrow-ios-forward-fill" />}
          >
            {t('nav.bookings')}
          </Button>
        }
      />

      {!!error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" onClick={reload}>
              {t('common.retry')}
            </Button>
          }
        >
          {t('common.loadError')}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label={t('overview.todayBookings')}
            value={stats?.todayBookings ?? 0}
            icon="solar:calendar-date-bold"
            color="primary"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label={t('overview.pending')}
            value={stats?.pending ?? 0}
            icon="solar:clock-circle-bold"
            color="warning"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label={t('overview.upcoming')}
            value={stats?.upcoming ?? 0}
            icon="solar:users-group-rounded-bold"
            color="info"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label={t('overview.znsFailed')}
            value={stats?.znsFailed ?? 0}
            icon="solar:bell-bing-bold"
            color="error"
          />
        </Grid>

        <Grid size={12}>
          <Card>
            <CardHeader title={t('overview.chart')} />
            <Box sx={{ p: 3, pt: 1 }}>
              <Chart
                type="line"
                height={320}
                options={chartOptions}
                series={[
                  {
                    name: t('overview.chartBookings'),
                    type: 'column',
                    data: (data?.last7 ?? []).map((d) => d.bookings),
                  },
                  {
                    name: t('overview.chartRevenue'),
                    type: 'line',
                    data: (data?.last7 ?? []).map((d) => d.revenue),
                  },
                ]}
              />
            </Box>
          </Card>
        </Grid>

        <Grid size={12}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            {t('overview.todayList')}
          </Typography>
          <CustomDataGrid<Booking>
            rows={data?.todays ?? []}
            loading={loading}
            hideFooter
            autoHeight
            localeText={{ noRowsLabel: t('overview.empty') }}
            columns={[
              {
                field: 'startTime',
                headerName: t('bookings.time'),
                width: 110,
                valueGetter: (_v, r) => `${r.startTime}–${r.endTime}`,
              },
              { field: 'customerName', headerName: t('bookings.customer'), flex: 1, minWidth: 160 },
              { field: 'phone', headerName: t('bookings.phone'), width: 130 },
              {
                field: 'service',
                headerName: t('bookings.service'),
                flex: 1,
                minWidth: 180,
                valueGetter: (_v, r) => r.service?.nameVi,
              },
              {
                field: 'status',
                headerName: t('bookings.status'),
                width: 140,
                renderCell: ({ row }) => <BookingStatusLabel status={row.status} />,
              },
              {
                field: 'actions',
                headerName: '',
                width: 60,
                sortable: false,
                renderCell: ({ row }) => <BookingActions booking={row} onChanged={onChanged} />,
              },
            ]}
          />
        </Grid>
      </Grid>
    </DashboardContent>
  );
}
