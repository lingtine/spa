import type { BookingStatus } from '../api/types';

import { useTranslation } from 'react-i18next';

import { Label } from 'src/components/label';

import { STATUS_COLOR } from '../utils';

// ----------------------------------------------------------------------

export function BookingStatusLabel({ status }: { status: BookingStatus }) {
  const { t } = useTranslation('spa');
  return (
    <Label variant="soft" color={STATUS_COLOR[status]}>
      {t(`status.${status}`)}
    </Label>
  );
}
