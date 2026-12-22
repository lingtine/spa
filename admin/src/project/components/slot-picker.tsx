import type { Availability } from '../api/types';

import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';

import { useRequest } from 'src/hooks';

import { spaApi } from '../api/spa';

// ----------------------------------------------------------------------

export type AvailabilityParams = {
  date: string;
  serviceId: string;
  staffId?: string;
  excludeBookingId?: string;
};

/** Khung giờ của một ngày + KTV làm được dịch vụ (GET /admin/availability). */
export function useAvailability(params: AvailabilityParams | null) {
  return useRequest<Availability | null>(
    () => (params ? spaApi.availability(params) : Promise.resolve(null)),
    [params?.date, params?.serviceId, params?.staffId, params?.excludeBookingId]
  );
}

type Props = {
  availability: ReturnType<typeof useAvailability>;
  value: string;
  onChange: (start: string) => void;
  /** Giờ hiện tại của lịch (đổi lịch) luôn chọn được dù lưới không có. */
  keep?: string;
  error?: string;
};

/** Lưới khung giờ: còn chỗ chọn được, kín thì mờ đi. */
export function SlotPicker({ availability, value, onChange, keep, error }: Props) {
  const { t } = useTranslation('spa');
  const { data, loading, error: loadError, reload } = availability;

  if (loadError) {
    return (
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
    );
  }

  if (loading && !data) {
    return (
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} variant="rounded" width={64} height={32} />
        ))}
      </Box>
    );
  }

  if (!data) {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('slots.pickService')}
      </Typography>
    );
  }

  if (data.closed) {
    return (
      <Alert severity="warning">
        {data.reason === 'DAY_OFF'
          ? t('slots.dayOff', { reason: data.dayOffReason || '' })
          : data.reason === 'SERVICE'
            ? t('errors.SERVICE_NOT_FOUND')
            : t('slots.closed')}
      </Alert>
    );
  }

  const free = data.slots.filter((s) => s.available).length;

  return (
    <Box sx={{ opacity: loading ? 0.6 : 1 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
        {t('slots.summary', { free, total: data.slots.length })}
      </Typography>
      {data.slots.length === 0 ? (
        <Alert severity="warning">{t('slots.none')}</Alert>
      ) : (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {data.slots.map((s) => {
            const selected = value === s.start;
            const usable = s.available || s.start === keep;
            return (
              <Chip
                key={s.start}
                label={s.start}
                clickable={usable}
                disabled={!usable}
                color={selected ? 'primary' : 'default'}
                variant={selected ? 'filled' : 'outlined'}
                onClick={usable ? () => onChange(s.start) : undefined}
                title={
                  usable
                    ? s.past
                      ? t('slots.past')
                      : t('slots.free', { n: s.remaining })
                    : t('slots.full')
                }
                sx={{
                  minWidth: 64,
                  ...(s.past && !selected && { borderStyle: 'dashed' }),
                  ...(!usable && { textDecoration: 'line-through' }),
                }}
              />
            );
          })}
        </Box>
      )}
      {error && (
        <Typography variant="caption" sx={{ color: 'error.main', display: 'block', mt: 1 }}>
          {error}
        </Typography>
      )}
    </Box>
  );
}
