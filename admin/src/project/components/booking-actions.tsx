import type { Booking, BookingStatus } from '../api/types';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePopover } from 'minimal-shared/hooks';

import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import ConfirmDialog from 'src/components/confirm-dialog';
import { CustomPopover } from 'src/components/custom-popover';

import { spaApi } from '../api/spa';
import { TRANSITIONS, useApiErrorMessage } from '../utils';
import { RescheduleDialog } from './reschedule-dialog';

// ----------------------------------------------------------------------

const ICON = {
  CONFIRMED: 'solar:check-circle-bold',
  COMPLETED: 'eva:star-fill',
  NO_SHOW: 'solar:forbidden-circle-bold',
  CANCELLED: 'solar:close-circle-bold',
} as const satisfies Partial<Record<BookingStatus, string>>;

type Props = {
  booking: Booking;
  onChanged: (booking: Booking) => void;
};

/** Menu đổi trạng thái lịch; chỉ hiện các bước hợp lệ. Huỷ cần xác nhận. */
export function BookingActions({ booking, onChanged }: Props) {
  const { t } = useTranslation('spa');
  const popover = usePopover();
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [moving, setMoving] = useState(false);
  const canMove = booking.status === 'PENDING' || booking.status === 'CONFIRMED';
  const refundDue = booking.paymentStatus === 'REFUND_PENDING';

  const settle = async (status: 'REFUNDED' | 'FORFEITED') => {
    popover.onClose();
    setBusy(true);
    try {
      onChanged(await spaApi.bookings.settleDeposit(booking.id, status));
      enqueueSnackbar(t(`payment.${status}`), { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const next = TRANSITIONS[booking.status];

  const apply = async (status: BookingStatus) => {
    setBusy(true);
    try {
      const updated = await spaApi.bookings.setStatus(booking.id, status);
      onChanged(updated);
      enqueueSnackbar(
        t('bookings.statusChanged', { code: booking.code, status: t(`status.${status}`) }),
        { variant: 'success' }
      );
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
      setConfirmCancel(false);
    }
  };

  if (next.length === 0 && !refundDue) return null;

  return (
    <>
      <IconButton
        size="small"
        disabled={busy}
        onClick={(e) => {
          e.stopPropagation();
          popover.onOpen(e);
        }}
      >
        <Iconify icon="eva:more-vertical-fill" />
      </IconButton>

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
            <MenuItem onClick={() => settle('REFUNDED')}>
              <Iconify icon="solar:wad-of-money-bold" />
              {t('payment.markRefunded')}
            </MenuItem>
          )}
          {refundDue && (
            <MenuItem onClick={() => settle('FORFEITED')}>
              <Iconify icon="solar:forbidden-circle-bold" />
              {t('payment.markForfeited')}
            </MenuItem>
          )}
          {next.map((status) => (
            <MenuItem
              key={status}
              sx={status === 'CANCELLED' ? { color: 'error.main' } : undefined}
              onClick={() => {
                popover.onClose();
                if (status === 'CANCELLED') setConfirmCancel(true);
                else apply(status);
              }}
            >
              <Iconify icon={ICON[status as keyof typeof ICON]} />
              {t(`action.${status}`)}
            </MenuItem>
          ))}
        </MenuList>
      </CustomPopover>

      <RescheduleDialog
        booking={booking}
        open={moving}
        onClose={() => setMoving(false)}
        onChanged={onChanged}
      />

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title={t('action.CANCELLED')}
        content={t('bookings.confirmCancel', { code: booking.code })}
        action={
          <Button
            variant="contained"
            color="error"
            loading={busy}
            onClick={() => apply('CANCELLED')}
          >
            {t('action.CANCELLED')}
          </Button>
        }
      />
    </>
  );
}
