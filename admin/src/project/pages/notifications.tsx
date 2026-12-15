import type { NotificationLog, NotificationStatus } from '../api/types';

import dayjs from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import { PageHeader } from 'src/components/page-header';
import { CustomDataGrid } from 'src/components/custom-data-grid';

import { spaApi } from '../api/spa';
import { NOTIFICATION_COLOR, useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

const STATUSES: NotificationStatus[] = ['SENT', 'MOCK', 'FAILED'];

const pretty = (s: string | null) => {
  if (!s) return '';
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
};

export default function NotificationsPage() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [params, setParams] = useState({
    status: '' as NotificationStatus | '',
    page: 0,
    pageSize: 20,
  });
  const [detail, setDetail] = useState<NotificationLog | null>(null);
  const [running, setRunning] = useState(false);

  const { data, loading, error, reload } = useRequest(
    () => spaApi.notifications.list(params),
    [params]
  );

  const resend = async (n: NotificationLog) => {
    try {
      await spaApi.notifications.resend(n.id);
      enqueueSnackbar(t('notifications.resent'), { variant: 'success' });
      reload();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  };

  const runReminders = async () => {
    setRunning(true);
    try {
      const r = await spaApi.notifications.runReminders();
      enqueueSnackbar(t('notifications.remindersDone', r), { variant: 'success' });
      reload();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setRunning(false);
    }
  };

  return (
    <DashboardContent maxWidth="xl">
      <title>{`${t('notifications.title')} | ${CONFIG.appName}`}</title>

      <PageHeader
        title={t('notifications.title')}
        subtitle={
          data &&
          (data.znsMode === 'mock'
            ? t('notifications.subtitleMock')
            : t('notifications.subtitleLive'))
        }
        action={
          <Button
            variant="outlined"
            loading={running}
            onClick={runReminders}
            startIcon={<Iconify icon="solar:bell-bing-bold" />}
          >
            {t('notifications.runReminders')}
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

      <CustomDataGrid<NotificationLog>
        rows={data?.items ?? []}
        rowCount={data?.total ?? 0}
        loading={loading}
        paginationMode="server"
        paginationModel={{ page: params.page, pageSize: params.pageSize }}
        onPaginationModelChange={(m) => setParams((p) => ({ ...p, ...m }))}
        onView={({ row }) => setDetail(row)}
        autoHeight
        getRowHeight={() => 'auto'}
        disableColumnSorting
        filters={
          <TextField
            select
            size="small"
            label={t('notifications.result')}
            value={params.status}
            onChange={(e) =>
              setParams((p) => ({
                ...p,
                page: 0,
                status: e.target.value as NotificationStatus | '',
              }))
            }
            sx={{ width: 160 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            {STATUSES.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
        }
        columns={[
          {
            field: 'createdAt',
            headerName: t('notifications.at'),
            width: 150,
            valueFormatter: (v: string) => dayjs(v).format('DD/MM/YYYY HH:mm'),
          },
          {
            field: 'type',
            headerName: t('notifications.type'),
            width: 120,
            valueFormatter: (v: string) => t(`notifications.types.${v}`),
          },
          {
            field: 'customer',
            headerName: t('bookings.customer'),
            flex: 1,
            minWidth: 170,
            valueGetter: (_v, r) => r.booking?.customerName,
            renderCell: ({ row }) => (
              <Stack sx={{ py: 1, lineHeight: 1.4 }}>
                <Typography variant="body2">{row.booking?.customerName}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {row.booking?.phone}
                </Typography>
              </Stack>
            ),
          },
          {
            field: 'booking',
            headerName: t('bookings.service'),
            flex: 1,
            minWidth: 200,
            valueGetter: (_v, r) => r.booking?.code,
            renderCell: ({ row }) => (
              <Stack sx={{ py: 1, lineHeight: 1.4 }}>
                <Typography variant="body2">{row.booking?.service?.nameVi}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {row.booking?.date} {row.booking?.startTime} · {row.booking?.code}
                </Typography>
              </Stack>
            ),
          },
          {
            field: 'status',
            headerName: t('notifications.result'),
            width: 110,
            renderCell: ({ row }) => (
              <Label variant="soft" color={NOTIFICATION_COLOR[row.status]}>
                {row.status}
              </Label>
            ),
          },
          {
            field: 'resend',
            headerName: '',
            width: 110,
            sortable: false,
            renderCell: ({ row }) => (
              <Button size="small" onClick={() => resend(row)}>
                {t('notifications.resend')}
              </Button>
            ),
          },
        ]}
      />

      <Dialog open={!!detail} onClose={() => setDetail(null)} fullWidth maxWidth="sm">
        <DialogTitle>
          {t('notifications.payload')} · {detail && t(`notifications.types.${detail.type}`)} ·{' '}
          {detail?.booking?.code}
        </DialogTitle>
        <DialogContent>
          <Typography
            component="pre"
            variant="caption"
            sx={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
              bgcolor: 'background.neutral',
              p: 2,
              borderRadius: 1,
              mb: 2,
            }}
          >
            {pretty(detail?.payload ?? null)}
          </Typography>
          {detail?.response && (
            <Typography
              component="pre"
              variant="caption"
              sx={{
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all',
                bgcolor: 'background.neutral',
                p: 2,
                borderRadius: 1,
                mb: 2,
              }}
            >
              {pretty(detail.response)}
            </Typography>
          )}
        </DialogContent>
      </Dialog>
    </DashboardContent>
  );
}
