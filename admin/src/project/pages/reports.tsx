import dayjs from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import LinearProgress from '@mui/material/LinearProgress';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import { useTheme } from '@mui/material/styles';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Chart, useChart } from 'src/components/chart';
import { PageHeader } from 'src/components/page-header';

import { spaApi } from '../api/spa';
import { todayISO, formatVND, formatDate, useServiceName } from '../utils';

// ----------------------------------------------------------------------

const pct = (v: number | null) => (v === null ? '—' : `${v}%`);

function Kpi({
  label,
  value,
  hint,
  loading,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  loading?: boolean;
}) {
  return (
    <Card sx={{ p: 2.5, height: 1 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="h4" sx={{ mt: 0.5 }}>
        {loading ? <Skeleton width={96} /> : value}
      </Typography>
      {hint && (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {hint}
        </Typography>
      )}
    </Card>
  );
}

export default function ReportsPage() {
  const { t } = useTranslation('spa');
  const theme = useTheme();
  const [range, setRange] = useState({
    from: dayjs().subtract(29, 'day').format('YYYY-MM-DD'),
    to: dayjs().format('YYYY-MM-DD'),
  });
  const serviceName = useServiceName();
  const { data, loading, error, reload } = useRequest(
    () => spaApi.reports(range.from, range.to),
    [range.from, range.to]
  );
  const services = useRequest(() => spaApi.services.list(), []);
  /** Báo cáo trả tên tiếng Việt: đổi theo ngôn ngữ giao diện bằng danh sách dịch vụ. */
  const nameOf = (serviceId: string, fallback: string) => {
    const svc = services.data?.find((x) => x.id === serviceId);
    return svc ? serviceName(svc) : fallback;
  };
  const first = loading && !data;

  const preset = (days: number) =>
    setRange({
      from: dayjs()
        .subtract(days - 1, 'day')
        .format('YYYY-MM-DD'),
      to: dayjs().format('YYYY-MM-DD'),
    });
  const thisMonth = () =>
    setRange({
      from: dayjs().startOf('month').format('YYYY-MM-DD'),
      to: dayjs().format('YYYY-MM-DD'),
    });

  const chartOptions = useChart({
    colors: [theme.palette.primary.main, theme.palette.warning.main],
    stroke: { width: [0, 3] },
    xaxis: { categories: (data?.byDay ?? []).map((d) => dayjs(d.date).format('DD/MM')) },
    yaxis: [
      {
        title: { text: t('reports.revenue') },
        labels: { formatter: (v: number) => formatVND(Math.round(v)) },
      },
      {
        opposite: true,
        max: 100,
        min: 0,
        title: { text: t('reports.utilization') },
        labels: { formatter: (v: number) => `${Math.round(v)}%` },
      },
    ],
    tooltip: { shared: true, intersect: false },
    plotOptions: { bar: { columnWidth: '50%' } },
  });

  const tot = data?.totals;

  return (
    <DashboardContent maxWidth="xl">
      <title>{`${t('reports.title')} | ${CONFIG.appName}`}</title>
      <PageHeader title={t('reports.title')} />

      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{ mb: 3 }}
        flexWrap="wrap"
        useFlexGap
      >
        <TextField
          size="small"
          type="date"
          label={t('reports.from')}
          value={range.from}
          onChange={(e) =>
            e.target.value &&
            setRange((r) => ({
              from: e.target.value,
              to: e.target.value > r.to ? e.target.value : r.to,
            }))
          }
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: range.to } }}
        />
        <TextField
          size="small"
          type="date"
          label={t('reports.to')}
          value={range.to}
          onChange={(e) =>
            e.target.value &&
            setRange((r) => ({
              to: e.target.value,
              from: e.target.value < r.from ? e.target.value : r.from,
            }))
          }
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { min: range.from, max: todayISO() },
          }}
        />
        <Button size="small" onClick={() => preset(7)}>
          {t('reports.last7')}
        </Button>
        <Button size="small" onClick={() => preset(30)}>
          {t('reports.last30')}
        </Button>
        <Button size="small" onClick={thisMonth}>
          {t('reports.thisMonth')}
        </Button>
      </Stack>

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
          {(error as { code?: string })?.code === 'VALIDATION'
            ? t('reports.rangeInvalid')
            : t('common.loadError')}
        </Alert>
      )}
      {loading && data && <LinearProgress sx={{ mb: 2 }} />}

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Kpi
            loading={first}
            label={t('reports.revenue')}
            value={formatVND(tot?.revenue ?? 0)}
            hint={t('reports.revenueHint', { n: tot?.completed ?? 0 })}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Kpi
            loading={first}
            label={t('reports.packageRevenue')}
            value={formatVND(data?.packages?.revenue ?? 0)}
            hint={t('reports.packageRevenueHint', { n: data?.packages?.sold ?? 0 })}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Kpi
            loading={first}
            label={t('reports.utilization')}
            value={pct(tot?.utilization ?? null)}
            hint={t('reports.utilizationHint', {
              booked: Math.round((tot?.bookedMinutes ?? 0) / 60),
              avail: Math.round((tot?.availableMinutes ?? 0) / 60),
            })}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Kpi
            loading={first}
            label={t('reports.noShowRate')}
            value={pct(tot?.noShowRate ?? null)}
            hint={t('reports.countHint', { n: tot?.noShow ?? 0 })}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Kpi
            loading={first}
            label={t('reports.avgRating')}
            value={tot?.avgRating ? `${tot.avgRating} ★` : '—'}
            hint={t('reports.reviewHint', { n: tot?.reviewCount ?? 0 })}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Kpi loading={first} label={t('reports.bookings')} value={tot?.bookings ?? 0} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Kpi
            loading={first}
            label={t('reports.cancelRate')}
            value={pct(tot?.cancelRate ?? null)}
            hint={t('reports.countHint', { n: tot?.cancelled ?? 0 })}
          />
        </Grid>

        <Grid size={12}>
          <Card>
            <CardHeader title={t('reports.byDay')} />
            <Box sx={{ p: 3, pt: 1 }}>
              <Chart
                type="line"
                height={320}
                options={chartOptions}
                series={[
                  {
                    name: t('reports.revenue'),
                    type: 'column',
                    data: (data?.byDay ?? []).map((d) => d.revenue),
                  },
                  {
                    name: t('reports.utilization'),
                    type: 'line',
                    data: (data?.byDay ?? []).map((d) => d.utilization ?? 0),
                  },
                ]}
              />
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardHeader title={t('reports.byService')} />
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('bookings.service')}</TableCell>
                  <TableCell align="right">{t('reports.bookings')}</TableCell>
                  <TableCell align="right">{t('reports.revenue')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(data?.byService ?? []).map((s) => (
                  <TableRow key={s.serviceId}>
                    <TableCell>{nameOf(s.serviceId, s.name)}</TableCell>
                    <TableCell align="right">{s.bookings}</TableCell>
                    <TableCell align="right">{formatVND(s.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardHeader title={t('reports.byStaff')} />
            {(data?.byStaff.length ?? 0) === 0 ? (
              <Typography variant="body2" sx={{ p: 3, color: 'text.secondary' }}>
                {t('reports.noStaff')}
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t('bookings.staff')}</TableCell>
                    <TableCell align="right">{t('reports.bookings')}</TableCell>
                    <TableCell align="right">{t('reports.revenue')}</TableCell>
                    <TableCell align="right">{t('reports.utilization')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data!.byStaff.map((s) => (
                    <TableRow key={s.staffId}>
                      <TableCell>{s.name}</TableCell>
                      <TableCell align="right">{s.bookings}</TableCell>
                      <TableCell align="right">{formatVND(s.revenue)}</TableCell>
                      <TableCell align="right">{pct(s.utilization)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </Grid>

        <Grid size={12}>
          <Card>
            <CardHeader title={t('reports.reviews')} />
            {(data?.reviews.length ?? 0) === 0 ? (
              <Typography variant="body2" sx={{ p: 3, color: 'text.secondary' }}>
                {t('reports.noReviews')}
              </Typography>
            ) : (
              <Table size="small">
                <TableBody>
                  {data!.reviews.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell sx={{ whiteSpace: 'nowrap', color: 'warning.main' }}>
                        {'★'.repeat(r.rating)}
                      </TableCell>
                      <TableCell>{r.comment || '—'}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{r.customerName}</TableCell>
                      <TableCell>
                        {nameOf(r.serviceId, r.service)}
                        {r.staff ? ` · ${r.staff}` : ''}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(r.date)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </Grid>
      </Grid>
    </DashboardContent>
  );
}
