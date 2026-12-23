import type { NotificationLog, NotificationStatus } from '../api/types';

import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Collapse from '@mui/material/Collapse';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import { PageHeader } from 'src/components/page-header';
import ConfirmDialog from 'src/components/confirm-dialog';
import { CustomDataGrid } from 'src/components/custom-data-grid';

import { spaApi } from '../api/spa';
import {
  formatDate,
  formatDateTime,
  useServiceName,
  NOTIFICATION_COLOR,
  useApiErrorMessage,
} from '../utils';

// ----------------------------------------------------------------------

/** Tên liệu trình trong payload của tin nhắc liệu trình. */
function packageNameOf(payload: string) {
  try {
    return (JSON.parse(payload)?.template_data?.package_name as string) || '—';
  } catch {
    return '—';
  }
}

const STATUSES: NotificationStatus[] = ['SENT', 'MOCK', 'FAILED'];

const parse = (s: string | null): unknown => {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
};

const pretty = (s: string | null) => {
  const v = parse(s);
  return typeof v === 'string' || v === null ? (s ?? '') : JSON.stringify(v, null, 2);
};

/** Bảng khoá → giá trị cho một object JSON phẳng (object lồng thì in gọn). */
function KeyValues({ value }: { value: unknown }) {
  if (!value || typeof value !== 'object') {
    return (
      <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
        {String(value ?? '—')}
      </Typography>
    );
  }
  return (
    <Table size="small">
      <TableBody>
        {Object.entries(value as Record<string, unknown>).map(([k, v]) => (
          <TableRow key={k}>
            <TableCell sx={{ color: 'text.secondary', whiteSpace: 'nowrap', width: '35%', pl: 0 }}>
              {k}
            </TableCell>
            <TableCell sx={{ wordBreak: 'break-word' }}>
              {v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—')}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function NotificationsPage() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const serviceName = useServiceName();
  const [sp, setSp] = useSearchParams();
  const status = (sp.get('status') as NotificationStatus) || '';
  const [paging, setPaging] = useState({ page: 0, pageSize: 20 });
  const params = { status, ...paging };
  const [detail, setDetail] = useState<NotificationLog | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [running, setRunning] = useState(false);
  const [confirming, setConfirming] = useState<NotificationLog | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, loading, error, reload } = useRequest(
    () => spaApi.notifications.list(params),
    [status, paging.page, paging.pageSize]
  );

  const setStatus = (s: NotificationStatus | '') => {
    setPaging((p) => ({ ...p, page: 0 }));
    setSp(s ? { status: s } : {}, { replace: true });
  };

  const resend = async (n: NotificationLog) => {
    setConfirming(null);
    setBusyId(n.id);
    try {
      const r = await spaApi.notifications.resend(n.id);
      const s = r.notification.status;
      enqueueSnackbar(
        s === 'FAILED'
          ? t('notifications.resendFailed')
          : s === 'MOCK'
            ? t('notifications.resentMock')
            : t('notifications.resent'),
        { variant: s === 'FAILED' ? 'error' : 'success' }
      );
      reload();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusyId(null);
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

  const payload = parse(detail?.payload ?? null) as
    | { phone?: string; template_id?: string | null; template_data?: Record<string, unknown> }
    | string
    | null;
  const response = parse(detail?.response ?? null);

  return (
    <DashboardContent maxWidth="xl">
      <title>{`${t('notifications.title')} | ${CONFIG.appName}`}</title>

      <PageHeader
        title={t('notifications.title')}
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

      {data?.znsMode === 'mock' && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {t('notifications.subtitleMock')}
        </Alert>
      )}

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
        paginationModel={paging}
        onPaginationModelChange={(m) => setPaging(m)}
        onView={({ row }) => {
          setShowRaw(false);
          setDetail(row);
        }}
        autoHeight
        getRowHeight={() => 'auto'}
        disableColumnSorting
        localeText={{ noRowsLabel: t('notifications.empty') }}
        filters={
          <TextField
            select
            size="small"
            label={t('notifications.result')}
            value={status}
            onChange={(e) => setStatus(e.target.value as NotificationStatus | '')}
            sx={{ width: 180 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            {STATUSES.map((s) => (
              <MenuItem key={s} value={s}>
                {t(`notifications.statuses.${s}`)}
              </MenuItem>
            ))}
          </TextField>
        }
        columns={[
          {
            field: 'createdAt',
            headerName: t('notifications.at'),
            width: 150,
            valueFormatter: (v: string) => formatDateTime(v),
          },
          {
            field: 'type',
            headerName: t('notifications.type'),
            width: 130,
            valueFormatter: (v: string) => t(`notifications.types.${v}`),
          },
          {
            field: 'customer',
            headerName: t('bookings.customer'),
            flex: 1,
            minWidth: 170,
            valueGetter: (_v, r) => r.booking?.customerName ?? r.customer?.name,
            renderCell: ({ row }) => (
              <Stack sx={{ lineHeight: 1.4 }}>
                <Typography variant="body2">
                  {row.booking?.customerName ?? row.customer?.name}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {row.booking?.phone ?? row.customer?.phone}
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
            renderCell: ({ row }) =>
              row.booking ? (
                <Stack sx={{ lineHeight: 1.4 }}>
                  <Typography variant="body2">{serviceName(row.booking.service)}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {formatDate(row.booking.date)} {row.booking.startTime} · {row.booking.code}
                  </Typography>
                </Stack>
              ) : (
                // Tin không gắn lịch (nhắc liệu trình): tên liệu trình nằm trong nội dung đã gửi.
                <Typography variant="body2">{packageNameOf(row.payload)}</Typography>
              ),
          },
          {
            field: 'status',
            headerName: t('notifications.result'),
            width: 130,
            renderCell: ({ row }) => (
              <Label variant="soft" color={NOTIFICATION_COLOR[row.status]}>
                {t(`notifications.statuses.${row.status}`)}
              </Label>
            ),
          },
          {
            field: 'resend',
            headerName: '',
            width: 110,
            sortable: false,
            renderCell: ({ row }) =>
              row.status === 'FAILED' ? (
                <Button
                  size="small"
                  loading={busyId === row.id}
                  disabled={!!busyId && busyId !== row.id}
                  onClick={() => setConfirming(row)}
                >
                  {t('notifications.resend')}
                </Button>
              ) : null,
          },
        ]}
      />

      <ConfirmDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        title={t('notifications.resend')}
        content={
          confirming
            ? t('notifications.resendConfirm', {
                type: t(`notifications.types.${confirming.type}`),
                name: confirming.booking?.customerName ?? '',
                phone: confirming.booking?.phone ?? '',
              })
            : ''
        }
        action={
          <Button variant="contained" onClick={() => confirming && resend(confirming)}>
            {t('notifications.resend')}
          </Button>
        }
      />

      <Dialog open={!!detail} onClose={() => setDetail(null)} fullWidth maxWidth="sm">
        <DialogTitle>
          {detail && t(`notifications.types.${detail.type}`)} · {detail?.booking?.code}
        </DialogTitle>
        <DialogContent>
          {detail && (
            <Stack spacing={2.5}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Label variant="soft" color={NOTIFICATION_COLOR[detail.status]}>
                  {t(`notifications.statuses.${detail.status}`)}
                </Label>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {formatDateTime(detail.createdAt)}
                </Typography>
                {detail.templateId && (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={`${t('notifications.template')}: ${detail.templateId}`}
                  />
                )}
              </Stack>

              <Box>
                <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                  {t('notifications.sentData')}
                </Typography>
                {payload && typeof payload === 'object' ? (
                  <>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      {t('bookings.phone')}: {payload.phone ?? '—'}
                    </Typography>
                    <KeyValues value={payload.template_data ?? {}} />
                  </>
                ) : (
                  <KeyValues value={payload} />
                )}
              </Box>

              <Box>
                <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                  {t('notifications.response')}
                </Typography>
                <KeyValues value={response} />
              </Box>

              <Box>
                <Button
                  size="small"
                  color="inherit"
                  onClick={() => setShowRaw((v) => !v)}
                  endIcon={
                    <Iconify
                      icon={showRaw ? 'eva:arrow-ios-upward-fill' : 'eva:arrow-ios-downward-fill'}
                    />
                  }
                >
                  {t('notifications.raw')}
                </Button>
                <Collapse in={showRaw}>
                  {[detail.payload, detail.response].filter(Boolean).map((raw, i) => (
                    <Typography
                      key={i}
                      component="pre"
                      variant="caption"
                      sx={{
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-all',
                        bgcolor: 'background.neutral',
                        p: 2,
                        borderRadius: 1,
                        mt: 1,
                      }}
                    >
                      {pretty(raw)}
                    </Typography>
                  ))}
                </Collapse>
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          {detail?.status === 'FAILED' && (
            <Button
              variant="contained"
              onClick={() => {
                const d = detail;
                setDetail(null);
                setConfirming(d);
              }}
            >
              {t('notifications.resend')}
            </Button>
          )}
          <Button variant="outlined" color="inherit" onClick={() => setDetail(null)}>
            {t('common.close')}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardContent>
  );
}
