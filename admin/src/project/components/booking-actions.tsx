import type { Booking, BookingStatus } from '../api/types';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import Checkbox from '@mui/material/Checkbox';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';

import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import { CustomPopover } from 'src/components/custom-popover';

import { spaApi } from '../api/spa';
import { RescheduleDialog } from './reschedule-dialog';
import {
  formatVND,
  formatDate,
  TRANSITIONS,
  hasStarted,
  useServiceName,
  useApiErrorMessage,
} from '../utils';

// ----------------------------------------------------------------------

const ICON = {
  CONFIRMED: 'solar:check-circle-bold',
  COMPLETED: 'eva:star-fill',
  NO_SHOW: 'solar:forbidden-circle-bold',
  CANCELLED: 'solar:close-circle-bold',
} as const satisfies Partial<Record<BookingStatus, string>>;

type Confirmable = 'COMPLETED' | 'NO_SHOW' | 'REFUNDED' | 'FORFEITED';

type Props = {
  booking: Booking;
  onChanged: (booking: Booking) => void;
  /** icon: nút ⋮ (bảng, lịch); button: nút "Thao tác" (drawer chi tiết). */
  trigger?: 'icon' | 'button';
};

/**
 * Menu thao tác lịch; chỉ hiện các bước hợp lệ. Mọi thao tác có hậu quả (huỷ, không đến,
 * hoàn thành, hoàn/giữ cọc) đều hỏi lại và nói rõ ảnh hưởng.
 */
export function BookingActions({ booking, onChanged, trigger = 'icon' }: Props) {
  const { t } = useTranslation('spa');
  const popover = usePopover();
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const serviceName = useServiceName();
  const [busy, setBusy] = useState(false);
  const [moving, setMoving] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirmable | null>(null);
  const [noShowInfo, setNoShowInfo] = useState<{ count: number; threshold: number } | null>(null);
  const [reason, setReason] = useState('');
  const [notify, setNotify] = useState(true);

  const canMove = booking.status === 'PENDING' || booking.status === 'CONFIRMED';
  const refundDue = booking.paymentStatus === 'REFUND_PENDING';
  const started = hasStarted(booking);
  const next = TRANSITIONS[booking.status];

  const run = async (fn: () => Promise<Booking>, message: string) => {
    setBusy(true);
    try {
      onChanged(await fn());
      enqueueSnackbar(message, { variant: 'success' });
      setConfirm(null);
      setCancelOpen(false);
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const statusMessage = (status: BookingStatus) =>
    t('bookings.statusChanged', { code: booking.code, status: t(`status.${status}`) });

  const apply = (status: BookingStatus, opts: { notify?: boolean; reason?: string } = {}) =>
    run(() => spaApi.bookings.setStatus(booking.id, status, opts), statusMessage(status));

  const settle = (status: 'REFUNDED' | 'FORFEITED') =>
    run(() => spaApi.bookings.settleDeposit(booking.id, status), t(`payment.${status}`));

  const openConfirm = async (what: Confirmable) => {
    setConfirm(what);
    if (what !== 'NO_SHOW') return;
    // Số lần không đến hiện tại + ngưỡng chặn, để báo trước hậu quả.
    setNoShowInfo(null);
    try {
      const [detail, settings] = await Promise.all([
        spaApi.bookings.get(booking.id),
        spaApi.settings.get(),
      ]);
      setNoShowInfo({
        count: detail.customer?.noShowCount ?? 0,
        threshold: settings.noShowBlockThreshold,
      });
    } catch {
      setNoShowInfo({ count: -1, threshold: 0 });
    }
  };

  const onPick = (status: BookingStatus) => {
    popover.onClose();
    if (status === 'CANCELLED') {
      setReason('');
      setNotify(true);
      setCancelOpen(true);
    } else if (status === 'COMPLETED' || status === 'NO_SHOW') openConfirm(status);
    else apply(status);
  };

  if (next.length === 0 && !refundDue) return null;

  const deposit = formatVND(booking.depositAmount);

  const confirmContent = () => {
    switch (confirm) {
      case 'COMPLETED':
        return (
          <Stack spacing={1}>
            <span>
              {t('bookings.confirm.completed', {
                code: booking.code,
                amount: formatVND(booking.service?.price ?? 0),
              })}
            </span>
            <span>{t('bookings.confirm.completedZns')}</span>
          </Stack>
        );
      case 'NO_SHOW': {
        if (!noShowInfo) return <CircularProgress size={20} />;
        const n = noShowInfo.count + 1;
        const blocks = noShowInfo.threshold > 0 && n >= noShowInfo.threshold;
        return (
          <Stack spacing={1}>
            <span>{t('bookings.confirm.noShow', { code: booking.code })}</span>
            {booking.paymentStatus === 'PAID' && (
              <span>{t('bookings.confirm.noShowDeposit', { amount: deposit })}</span>
            )}
            {booking.customerId && noShowInfo.count >= 0 && (
              <span>
                {noShowInfo.threshold > 0
                  ? t('bookings.confirm.noShowCountOf', { n, threshold: noShowInfo.threshold })
                  : t('bookings.confirm.noShowCount', { n })}
              </span>
            )}
            {blocks && <Alert severity="warning">{t('bookings.confirm.noShowBlocks')}</Alert>}
          </Stack>
        );
      }
      case 'REFUNDED':
        return t('bookings.confirm.refunded', { amount: deposit, name: booking.customerName });
      case 'FORFEITED':
        return t('bookings.confirm.forfeited', { amount: deposit, name: booking.customerName });
      default:
        return null;
    }
  };

  const confirmTitle =
    confirm === 'REFUNDED'
      ? t('payment.markRefunded')
      : confirm === 'FORFEITED'
        ? t('payment.markForfeited')
        : confirm
          ? t(`action.${confirm}`)
          : '';

  const onConfirm = () => {
    if (confirm === 'REFUNDED' || confirm === 'FORFEITED') settle(confirm);
    else if (confirm) apply(confirm);
  };

  return (
    // Dialog/menu nằm trong portal nhưng sự kiện React vẫn nổi lên hàng/ô chứa: chặn ở đây
    // để bấm trong menu không mở drawer chi tiết.
    <Box component="span" onClick={(e) => e.stopPropagation()} sx={{ display: 'inline-flex' }}>
      {trigger === 'icon' ? (
        <IconButton
          size="small"
          disabled={busy}
          aria-label={t('bookings.actions')}
          onClick={(e) => popover.onOpen(e)}
        >
          <Iconify icon="eva:more-vertical-fill" />
        </IconButton>
      ) : (
        <Button
          variant="outlined"
          disabled={busy}
          endIcon={<Iconify icon="eva:arrow-ios-downward-fill" />}
          onClick={(e) => popover.onOpen(e)}
        >
          {t('bookings.actions')}
        </Button>
      )}

      <CustomPopover open={popover.open} anchorEl={popover.anchorEl} onClose={popover.onClose}>
        <MenuList>
          {canMove && (
            <MenuItem
              onClick={() => {
                popover.onClose();
                setMoving(true);
              }}
            >
              <Iconify icon="solar:calendar-date-bold" />
              {t('bookings.reschedule')}
            </MenuItem>
          )}
          {refundDue && (
            <MenuItem
              onClick={() => {
                popover.onClose();
                openConfirm('REFUNDED');
              }}
            >
              <Iconify icon="solar:wad-of-money-bold" />
              {t('payment.markRefunded')}
            </MenuItem>
          )}
          {refundDue && (
            <MenuItem
              onClick={() => {
                popover.onClose();
                openConfirm('FORFEITED');
              }}
            >
              <Iconify icon="solar:forbidden-circle-bold" />
              {t('payment.markForfeited')}
            </MenuItem>
          )}
          {next.map((status) => {
            const tooEarly = !started && (status === 'COMPLETED' || status === 'NO_SHOW');
            const item = (
              <MenuItem
                key={status}
                disabled={tooEarly}
                sx={status === 'CANCELLED' ? { color: 'error.main' } : undefined}
                onClick={() => onPick(status)}
              >
                <Iconify icon={ICON[status as keyof typeof ICON]} />
                {t(`action.${status}`)}
              </MenuItem>
            );
            return tooEarly ? (
              <Tooltip key={status} title={t('bookings.notStartedYet')} placement="left">
                <span>{item}</span>
              </Tooltip>
            ) : (
              item
            );
          })}
        </MenuList>
      </CustomPopover>

      <RescheduleDialog
        booking={booking}
        open={moving}
        onClose={() => setMoving(false)}
        onChanged={onChanged}
      />

      <Dialog open={!!confirm} onClose={() => setConfirm(null)} fullWidth maxWidth="xs">
        <DialogTitle>
          {confirmTitle} · {booking.code}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ typography: 'body2', pt: 0.5 }}>{confirmContent()}</Box>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={() => setConfirm(null)}>
            {t('common.back')}
          </Button>
          <Button
            variant="contained"
            color={confirm === 'NO_SHOW' || confirm === 'FORFEITED' ? 'warning' : 'primary'}
            loading={busy}
            disabled={confirm === 'NO_SHOW' && !noShowInfo}
            onClick={onConfirm}
          >
            {confirmTitle}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>
          {t('action.CANCELLED')} · {booking.code}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2">
              {booking.customerName} · {serviceName(booking.service)} · {booking.startTime}{' '}
              {formatDate(booking.date)}
            </Typography>
            {booking.paymentStatus === 'PAID' && (
              <Alert severity="warning">
                {t('bookings.cancel.depositPaid', { amount: deposit })}
              </Alert>
            )}
            {booking.paymentStatus === 'PENDING' && (
              <Alert severity="info">{t('bookings.cancel.depositPending')}</Alert>
            )}
            <TextField
              label={t('bookings.cancel.reason')}
              placeholder={t('bookings.cancel.reasonPh')}
              value={reason}
              onChange={(e) => setReason(e.target.value.slice(0, 200))}
              multiline
              minRows={2}
            />
            <FormControlLabel
              control={<Checkbox checked={notify} onChange={(e) => setNotify(e.target.checked)} />}
              label={t('bookings.cancel.notify')}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={() => setCancelOpen(false)}>
            {t('common.back')}
          </Button>
          <Button
            variant="contained"
            color="error"
            loading={busy}
            onClick={() => apply('CANCELLED', { notify, reason: reason.trim() || undefined })}
          >
            {t('action.CANCELLED')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
