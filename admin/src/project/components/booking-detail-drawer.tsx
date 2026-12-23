import type { Booking, CustomerPackage } from '../api/types';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { useRequest } from 'src/hooks';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';

import { spaApi } from '../api/spa';
import { BookingActions } from './booking-actions';
import { CustomerDialog } from './customer-dialog';
import { BookingStatusLabel } from './booking-status-label';
import {
  formatVND,
  formatDate,
  PAYMENT_COLOR,
  formatDateTime,
  useServiceName,
  NOTIFICATION_COLOR,
  useApiErrorMessage,
} from '../utils';

// ----------------------------------------------------------------------

type Props = {
  bookingId: string | null;
  onClose: () => void;
  /** Sau mỗi thao tác (đổi trạng thái, đổi lịch, chốt cọc). */
  onChanged: (booking: Booking) => void;
};

/** Toàn bộ thông tin một lịch hẹn + thao tác, mở từ bảng lịch, tổng quan hoặc lịch theo giờ. */
export function BookingDetailDrawer({ bookingId, onClose, onChanged }: Props) {
  const { t, i18n } = useTranslation('spa');
  const serviceName = useServiceName();
  const [customerId, setCustomerId] = useState<string | null>(null);
  const { data, loading, error, reload } = useRequest(
    () => (bookingId ? spaApi.bookings.get(bookingId) : Promise.resolve(null)),
    [bookingId]
  );
  const b = data && data.id === bookingId ? data : null;

  const changed = (updated: Booking) => {
    onChanged(updated);
    reload();
  };

  // Lịch đang mở chưa dùng liệu trình: tìm liệu trình còn buổi của khách cho dịch vụ này.
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [courses, setCourses] = useState<CustomerPackage[]>([]);
  const [courseBusy, setCourseBusy] = useState(false);
  const open = !!b && (b.status === 'PENDING' || b.status === 'CONFIRMED');
  useEffect(() => {
    setCourses([]);
    if (!b || !open || b.customerPackageId) return undefined;
    let alive = true;
    spaApi.customerPackages
      .list({ phone: b.phone, serviceId: b.serviceId, usable: '1' })
      .then((r) => alive && setCourses(r.items.filter((p) => !p.expiresOn || p.expiresOn >= b.date)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b?.id, b?.customerPackageId, open]);

  const setCourse = async (id: string | null) => {
    if (!b) return;
    setCourseBusy(true);
    try {
      changed(await spaApi.bookings.setPackage(b.id, id));
      enqueueSnackbar(t(id ? 'packages.attached' : 'packages.detached'), { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setCourseBusy(false);
    }
  };

  const row = (label: string, value: React.ReactNode) => (
    <Stack direction="row" spacing={2} sx={{ py: 0.75 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary', width: 130, flexShrink: 0 }}>
        {label}
      </Typography>
      <Box sx={{ typography: 'body2', flexGrow: 1, minWidth: 0, wordBreak: 'break-word' }}>
        {value}
      </Box>
    </Stack>
  );

  const cancelReason = (r: string | null) => {
    if (!r) return null;
    if (r.startsWith('ADMIN: ')) return `${t('cancelReason.ADMIN')}: ${r.slice(7)}`;
    return t(`cancelReason.${r}`, { defaultValue: r });
  };

  return (
    <Drawer
      anchor="right"
      open={!!bookingId}
      onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: 1, sm: 440 } } } }}
    >
      <Stack direction="row" alignItems="center" sx={{ px: 2.5, py: 2 }}>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          {t('bookings.detail')}
          {b && (
            <Box component="span" sx={{ fontFamily: 'monospace', ml: 1 }}>
              {b.code}
            </Box>
          )}
        </Typography>
        <IconButton onClick={onClose} aria-label={t('common.close')}>
          <Iconify icon="mingcute:close-line" />
        </IconButton>
      </Stack>
      <Divider />

      <Box sx={{ p: 2.5, overflowY: 'auto', flexGrow: 1 }}>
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

        {!b && loading && (
          <Stack spacing={1.5}>
            {Array.from({ length: 10 }, (_, i) => (
              <Skeleton key={i} height={24} />
            ))}
          </Stack>
        )}

        {b && (
          <>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <BookingStatusLabel status={b.status} />
              {b.paymentStatus !== 'NONE' && (
                <Label variant="soft" color={PAYMENT_COLOR[b.paymentStatus]}>
                  {t(`payment.${b.paymentStatus}`)}
                </Label>
              )}
              <Box sx={{ flexGrow: 1 }} />
              <BookingActions booking={b} onChanged={changed} trigger="button" />
            </Stack>

            {row(
              t('bookings.customer'),
              b.customerId ? (
                <Link
                  component="button"
                  variant="body2"
                  onClick={() => setCustomerId(b.customerId)}
                >
                  {b.customerName}
                </Link>
              ) : (
                b.customerName
              )
            )}
            {row(
              t('bookings.phone'),
              <Link href={`tel:${b.phone}`} variant="body2">
                {b.phone}
              </Link>
            )}
            {b.email && row(t('bookings.email'), b.email)}
            {b.customer &&
              (b.customer.blocked || b.customer.noShowCount > 0) &&
              row(
                '',
                <Stack direction="row" spacing={1}>
                  {b.customer.blocked && <Label color="error">{t('customers.blocked')}</Label>}
                  {b.customer.noShowCount > 0 && (
                    <Label color="warning">
                      {t('customers.noShows')}: {b.customer.noShowCount}
                    </Label>
                  )}
                </Stack>
              )}
            {b.customer?.note && row(t('customers.note'), b.customer.note)}
            <Divider sx={{ my: 1.5, borderStyle: 'dashed' }} />
            {row(
              t('bookings.service'),
              `${serviceName(b.service)} · ${b.service.durationMin} ${t('common.minutes')} · ${formatVND(b.service.price)}`
            )}
            {(b.addons ?? []).length > 0 && (
              <>
                {row(
                  t('bookings.addons'),
                  <Stack spacing={0.25}>
                    {(b.addons ?? []).map((a) => (
                      <span key={a.id}>
                        {`${i18n.language === 'en' ? a.nameEn : a.nameVi} · ${a.durationMin} ${t('common.minutes')} · ${formatVND(a.price)}`}
                      </span>
                    ))}
                  </Stack>
                )}
                {row(
                  t('bookings.total'),
                  formatVND((b.customerPackage ? 0 : b.service.price) + b.addonPrice)
                )}
              </>
            )}
            {b.customerPackage &&
              row(
                t('packages.course'),
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <span>{b.customerPackage.nameVi}</span>
                  <Label color="success">{t('packages.prepaid')}</Label>
                  {open && (
                    <Button size="small" color="inherit" disabled={courseBusy} onClick={() => setCourse(null)}>
                      {t('packages.detach')}
                    </Button>
                  )}
                </Stack>
              )}
            {!b.customerPackage &&
              courses.length > 0 &&
              row(
                t('packages.course'),
                <Stack spacing={0.5} alignItems="flex-start">
                  {courses.map((p) => (
                    <Button
                      key={p.id}
                      size="small"
                      variant="soft"
                      disabled={courseBusy}
                      onClick={() => setCourse(p.id)}
                    >
                      {t('packages.attach', { name: p.nameVi, n: p.available })}
                    </Button>
                  ))}
                </Stack>
              )}
            {row(t('bookings.staff'), b.staff?.name ?? t('calendar.unassigned'))}
            {row(t('bookings.date'), formatDate(b.date))}
            {row(t('bookings.time'), `${b.startTime}–${b.endTime}`)}
            {b.note && row(t('bookings.note'), b.note)}
            <Divider sx={{ my: 1.5, borderStyle: 'dashed' }} />
            {b.depositAmount > 0 &&
              row(
                t('payment.column'),
                `${formatVND(b.depositAmount)} · ${t(`payment.${b.paymentStatus}`)}`
              )}
            {b.expiresAt &&
              b.status === 'PENDING' &&
              row(t('bookings.expiresAt'), formatDateTime(b.expiresAt))}
            {row(t('bookings.rescheduleCount'), b.rescheduleCount)}
            {b.cancelReason && row(t('bookings.cancelReason'), cancelReason(b.cancelReason))}
            {row(t('bookings.source'), t(`source.${b.source}`))}
            {row(t('bookings.createdAt'), formatDateTime(b.createdAt))}
            {b.review &&
              row(
                t('customers.review'),
                `${'★'.repeat(b.review.rating)}${b.review.comment ? ` · ${b.review.comment}` : ''}`
              )}

            <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
              {t('bookings.zns')}
            </Typography>
            {b.notifications.length === 0 ? (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {t('bookings.noZns')}
              </Typography>
            ) : (
              <Stack spacing={1}>
                {b.notifications.map((n) => (
                  <Stack key={n.id} direction="row" spacing={1} alignItems="center">
                    <Typography variant="caption" sx={{ color: 'text.secondary', width: 110 }}>
                      {formatDateTime(n.createdAt)}
                    </Typography>
                    <Typography variant="body2" sx={{ flexGrow: 1 }}>
                      {t(`notifications.types.${n.type}`)}
                    </Typography>
                    <Label variant="soft" color={NOTIFICATION_COLOR[n.status]}>
                      {t(`notifications.statuses.${n.status}`)}
                    </Label>
                  </Stack>
                ))}
              </Stack>
            )}
          </>
        )}
      </Box>

      <CustomerDialog
        customerId={customerId}
        onClose={() => setCustomerId(null)}
        onSaved={() => reload()}
      />
    </Drawer>
  );
}
