import type { ApiError } from 'src/lib/axios';
import type { LabelColor } from 'src/components/label';
import type {
  Service,
  PackageState,
  PaymentStatus,
  BookingStatus,
  NotificationStatus,
} from './api/types';

import dayjs from 'dayjs';
import { z } from 'zod';
import i18n from 'i18next';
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

export const PAYMENT_STATUSES: PaymentStatus[] = [
  'NONE',
  'PENDING',
  'PAID',
  'REFUND_PENDING',
  'REFUNDED',
  'FORFEITED',
];

export const PAYMENT_COLOR: Record<PaymentStatus, LabelColor> = {
  NONE: 'default',
  PENDING: 'warning',
  PAID: 'success',
  REFUND_PENDING: 'error',
  REFUNDED: 'info',
  FORFEITED: 'default',
};

export const PACKAGE_STATE_COLOR: Record<PackageState, LabelColor> = {
  ACTIVE: 'success',
  USED_UP: 'default',
  EXPIRED: 'warning',
  CANCELLED: 'error',
};

export const NOTIFICATION_COLOR: Record<NotificationStatus, LabelColor> = {
  SENT: 'success',
  MOCK: 'info',
  FAILED: 'error',
};

export const formatVND = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

export const todayISO = () => dayjs().format('YYYY-MM-DD');

/** "2026-12-22" hoặc ISO datetime → "22/12/2026". */
export const formatDate = (v: string | null | undefined) =>
  v ? dayjs(v).format('DD/MM/YYYY') : '—';

/** ISO datetime → "22/12/2026 14:30" (giờ máy). */
export const formatDateTime = (v: string | null | undefined) =>
  v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—';

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const toHHMM = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** Thứ Hai của tuần chứa `date`, không phụ thuộc locale của dayjs. */
export const mondayOf = (date: string) => {
  const d = dayjs(date);
  return d.subtract((d.day() + 6) % 7, 'day').format('YYYY-MM-DD');
};

/** Lịch đã tới giờ bắt đầu chưa (giờ máy admin, coi như giờ spa). */
export const hasStarted = (b: { date: string; startTime: string }) =>
  !dayjs(`${b.date}T${b.startTime}`).isAfter(dayjs());

/** "+84 912 345 678", "84912345678", "0912.345.678" → "0912345678". */
export const normalizePhone = (raw: string) => {
  let p = raw.replace(/[\s.\-()]/g, '');
  if (p.startsWith('+84')) p = `0${p.slice(3)}`;
  else if (p.startsWith('84') && p.length === 11) p = `0${p.slice(2)}`;
  return p;
};

/** Tên dịch vụ theo ngôn ngữ giao diện (nameEn khi tiếng Anh). */
export function useServiceName() {
  const { i18n: inst } = useTranslation();
  const en = inst.language?.startsWith('en');
  return useCallback(
    (s: Pick<Service, 'nameVi' | 'nameEn'> | null | undefined) =>
      s ? (en ? s.nameEn || s.nameVi : s.nameVi) : '—',
    [en]
  );
}

/** Đổi lỗi API (code từ backend) thành câu thông báo theo ngôn ngữ hiện tại. */
export function useApiErrorMessage() {
  const { t } = useTranslation('spa');
  return useCallback(
    (error: unknown) => {
      const e = error as Partial<ApiError>;
      const base = t(`errors.${e?.code}`, { defaultValue: e?.message || t('errors.default') });
      // 422 VALIDATION: { errors: { field: [msg] } } → "Dữ liệu chưa hợp lệ: Tên spa, Giá trị cọc"
      if (e?.code === 'VALIDATION' && e.errors && typeof e.errors === 'object') {
        const fields = Object.keys(e.errors).map((f) => t(`fields.${f}`, { defaultValue: f }));
        if (fields.length) return `${base}: ${fields.join(', ')}`;
      }
      return base;
    },
    [t]
  );
}

// ----------------------------------------------------------------------
// Thông báo lỗi zod theo ngôn ngữ giao diện cho mọi form (thông báo tự đặt vẫn được ưu tiên).

z.setErrorMap((issue, ctx) => {
  const t = (key: string, opts?: Record<string, unknown>) =>
    i18n.t(`spa:zod.${key}`, { defaultValue: ctx.defaultError, ...opts }) as string;
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      if (issue.received === 'undefined' || issue.received === 'null')
        return { message: t('required') };
      if (issue.expected === 'integer') return { message: t('integer') };
      if (issue.expected === 'number') return { message: t('number') };
      return { message: t('invalid') };
    case z.ZodIssueCode.too_small:
      if (issue.type === 'string')
        return {
          message: Number(issue.minimum) <= 1 ? t('required') : t('minChars', { n: issue.minimum }),
        };
      if (issue.type === 'number') return { message: t('min', { n: issue.minimum }) };
      return { message: t('invalid') };
    case z.ZodIssueCode.too_big:
      if (issue.type === 'string') return { message: t('maxChars', { n: issue.maximum }) };
      if (issue.type === 'number') return { message: t('max', { n: issue.maximum }) };
      return { message: t('invalid') };
    case z.ZodIssueCode.invalid_string:
      if (issue.validation === 'url') return { message: t('url') };
      if (issue.validation === 'email') return { message: t('email') };
      return { message: t('invalid') };
    case z.ZodIssueCode.not_finite:
      return { message: t('number') };
    default:
      return { message: t('invalid') };
  }
});
