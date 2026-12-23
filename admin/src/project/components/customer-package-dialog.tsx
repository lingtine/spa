import type { CustomerPackage, PackageSession, CustomerPackageDetail } from '../api/types';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import Skeleton from '@mui/material/Skeleton';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import LinearProgress from '@mui/material/LinearProgress';

import { useRequest } from 'src/hooks';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import ConfirmDialog from 'src/components/confirm-dialog';

import { spaApi } from '../api/spa';
import {
  formatVND,
  formatDate,
  formatDateTime,
  useServiceName,
  useApiErrorMessage,
  PACKAGE_STATE_COLOR,
} from '../utils';

// ----------------------------------------------------------------------

type Props = {
  customerPackageId: string | null;
  onClose: () => void;
  /** Sau mỗi thay đổi (trừ buổi, hoàn buổi, huỷ, sửa hạn). */
  onChanged: (p: CustomerPackage) => void;
};

/** Một liệu trình của khách: tiến độ, nhật ký từng buổi, trừ tay, sửa hạn dùng, huỷ. */
export function CustomerPackageDialog({ customerPackageId, onClose, onChanged }: Props) {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const serviceName = useServiceName();
  const { data, loading, error, reload, setData } = useRequest(
    () => (customerPackageId ? spaApi.customerPackages.get(customerPackageId) : Promise.resolve(null)),
    [customerPackageId]
  );
  const p = data && data.id === customerPackageId ? data : null;

  const [expiresOn, setExpiresOn] = useState('');
  const [note, setNote] = useState('');
  const [deductNote, setDeductNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<
    { kind: 'cancel' } | { kind: 'restore'; session: PackageSession } | null
  >(null);

  useEffect(() => {
    if (p) {
      setExpiresOn(p.expiresOn ?? '');
      setNote(p.note ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id, p?.expiresOn, p?.note]);

  const run = async (fn: () => Promise<CustomerPackageDetail>, message: string) => {
    setBusy(true);
    try {
      const updated = await fn();
      setData(updated);
      onChanged(updated);
      enqueueSnackbar(message, { variant: 'success' });
      setConfirm(null);
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const dirty = !!p && (expiresOn !== (p.expiresOn ?? '') || note !== (p.note ?? ''));
  const sessionLabel = (s: PackageSession) =>
    s.booking
      ? `${t('packages.byBooking')} ${s.booking.code} · ${formatDate(s.booking.date)} ${s.booking.startTime}`
      : s.note === 'OPENING'
        ? t('packages.sessionNote.OPENING')
        : t('packages.manual');

  const stat = (label: string, value: React.ReactNode) => (
    <Grid size={{ xs: 6, sm: 3 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="h6">{value}</Typography>
    </Grid>
  );

  return (
    <Dialog open={!!customerPackageId} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
          <span>{p?.nameVi ?? '…'}</span>
          {p && <Label color={PACKAGE_STATE_COLOR[p.state]}>{t(`packages.state.${p.state}`)}</Label>}
        </Stack>
        {p && (
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            {p.customer.name} · {p.customer.phone} · {serviceName(p.service)}
          </Typography>
        )}
      </DialogTitle>
      <DialogContent>
        {!!error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={reload}>
                {t('common.retry')}
              </Button>
            }
          >
            {t('common.loadError')}
          </Alert>
        )}
        {!p && loading && (
          <Stack spacing={1.5}>
            <Skeleton variant="rounded" height={56} />
            <Skeleton variant="rounded" height={160} />
          </Stack>
        )}
        {p && (
          <>
            <Grid container spacing={2} sx={{ mb: 1.5 }}>
              {stat(t('packages.used'), `${p.used}/${p.totalSessions}`)}
              {stat(t('packages.bookedCol'), p.booked)}
              {stat(t('packages.available'), p.available)}
              {stat(t('packages.paid'), formatVND(p.price))}
            </Grid>
            <LinearProgress
              variant="buffer"
              value={(p.used / p.totalSessions) * 100}
              valueBuffer={((p.used + p.booked) / p.totalSessions) * 100}
              sx={{ mb: 1, height: 8, borderRadius: 1, bgcolor: 'action.hover', '& .MuiLinearProgress-dashed': { display: 'none' } }}
            />
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t('packages.purchasedAt')}: {formatDate(p.createdAt)}
              {p.remindedAt && ` · ${t('packages.remindedAt')}: ${formatDateTime(p.remindedAt)}`}
            </Typography>

            <Grid container spacing={2} sx={{ mt: 1.5 }}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  type="date"
                  label={t('packages.expiresOn')}
                  helperText={t('packages.expiresOnHelp')}
                  value={expiresOn}
                  onChange={(e) => setExpiresOn(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  fullWidth
                  label={t('bookings.note')}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Grid>
            </Grid>

            <Stack direction="row" alignItems="center" sx={{ mt: 3, mb: 1 }} spacing={1.5}>
              <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
                {t('packages.sessionsLog')}
              </Typography>
              <TextField
                size="small"
                placeholder={t('packages.deductNotePh')}
                value={deductNote}
                onChange={(e) => setDeductNote(e.target.value)}
                disabled={p.available <= 0}
                sx={{ width: 220 }}
              />
              <Tooltip title={p.available <= 0 ? t('packages.noneAvailable') : ''}>
                <span>
                  <Button
                    variant="soft"
                    startIcon={<Iconify icon="mingcute:add-line" />}
                    disabled={p.available <= 0 || busy}
                    onClick={() =>
                      run(async () => {
                        const u = await spaApi.customerPackages.deduct(p.id, deductNote.trim() || undefined);
                        setDeductNote('');
                        return u;
                      }, t('packages.deducted'))
                    }
                  >
                    {t('packages.deduct')}
                  </Button>
                </span>
              </Tooltip>
            </Stack>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell width={48}>#</TableCell>
                    <TableCell>{t('packages.usedAt')}</TableCell>
                    <TableCell>{t('packages.how')}</TableCell>
                    <TableCell>{t('bookings.note')}</TableCell>
                    <TableCell width={56} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {p.sessions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} sx={{ color: 'text.secondary' }}>
                        {t('packages.noSessions')}
                      </TableCell>
                    </TableRow>
                  )}
                  {p.sessions.map((s, i) => (
                    <TableRow key={s.id}>
                      <TableCell>{p.sessions.length - i}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(s.createdAt)}</TableCell>
                      <TableCell>{sessionLabel(s)}</TableCell>
                      <TableCell>
                        {s.note === 'NO_SHOW'
                          ? t('packages.sessionNote.NO_SHOW')
                          : s.note === 'OPENING'
                            ? ''
                            : s.note}
                      </TableCell>
                      <TableCell>
                        <Tooltip title={t('packages.restore')}>
                          <IconButton
                            size="small"
                            aria-label={t('packages.restore')}
                            onClick={() => setConfirm({ kind: 'restore', session: s })}
                          >
                            <Iconify icon="solar:restart-bold" width={18} />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </>
        )}
      </DialogContent>
      <DialogActions>
        {p &&
          (p.cancelledAt ? (
            <Button
              color="inherit"
              disabled={busy}
              onClick={() =>
                run(() => spaApi.customerPackages.update(p.id, { cancelled: false }), t('packages.restoredCourse'))
              }
            >
              {t('packages.restoreCourse')}
            </Button>
          ) : (
            <Button color="error" disabled={busy} onClick={() => setConfirm({ kind: 'cancel' })}>
              {t('packages.cancelCourse')}
            </Button>
          ))}
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t('common.close')}
        </Button>
        <Button
          variant="contained"
          loading={busy && !confirm}
          disabled={!dirty}
          onClick={() =>
            p &&
            run(
              () => spaApi.customerPackages.update(p.id, { expiresOn: expiresOn || null, note: note || null }),
              t('common.saved')
            )
          }
        >
          {t('common.save')}
        </Button>
      </DialogActions>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === 'cancel' ? t('packages.cancelCourse') : t('packages.restore')}
        content={
          confirm?.kind === 'cancel'
            ? t('packages.cancelConfirm', { n: p?.remaining ?? 0, amount: formatVND(p?.price ?? 0) })
            : t('packages.restoreConfirm')
        }
        action={
          <Button
            variant="contained"
            color={confirm?.kind === 'cancel' ? 'error' : 'primary'}
            loading={busy}
            onClick={() => {
              if (!p || !confirm) return;
              if (confirm.kind === 'cancel')
                run(() => spaApi.customerPackages.update(p.id, { cancelled: true }), t('packages.cancelledCourse'));
              else run(() => spaApi.customerPackages.restore(confirm.session.id), t('packages.restored'));
            }}
          >
            {confirm?.kind === 'cancel' ? t('packages.cancelCourse') : t('packages.restore')}
          </Button>
        }
      />
    </Dialog>
  );
}
