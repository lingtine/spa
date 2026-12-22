import type { ApiError } from 'src/lib/axios';
import type { LabelColor } from 'src/components/label';
import type { PaymentStatus, BookingStatus, NotificationStatus } from './api/types';

import dayjs from 'dayjs';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

// ----------------------------------------------------------------------

export const BOOKING_STATUSES: BookingStatus[] = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
];

/** Luồng trạng thái hợp lệ — giống TRANSITIONS trong web/src/lib/booking.ts. */
export const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'NO_SHOW', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export const STATUS_COLOR: Record<BookingStatus, LabelColor> = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  COMPLETED: 'success',
  CANCELLED: 'error',
  NO_SHOW: 'default',
};

export const PAYMENT_COLOR: Record<PaymentStatus, LabelColor> = {
  NONE: 'default',
  PENDING: 'warning',
  PAID: 'success',
  REFUND_PENDING: 'error',
  REFUNDED: 'info',
  FORFEITED: 'default',
};

export const NOTIFICATION_COLOR: Record<NotificationStatus, LabelColor> = {
  SENT: 'success',
  MOCK: 'info',
  FAILED: 'error',
};

export const formatVND = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

export const todayISO = () => dayjs().format('YYYY-MM-DD');

/** Đổi lỗi API (code từ backend) thành câu thông báo theo ngôn ngữ hiện tại. */
export function useApiErrorMessage() {
  const { t } = useTranslation('spa');
  return useCallback(
    (error: unknown) => {
      const e = error as Partial<ApiError>;
      return t(`errors.${e?.code}`, { defaultValue: e?.message || t('errors.default') });
    },
    [t]
  );
}
