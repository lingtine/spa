/**
 * LocalizedDatePicker component
 * A wrapper around MUI DatePicker that ensures proper localization.
 * This component uses the application's centralized localization system.
 */

import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import type { Dayjs } from 'dayjs';
import React from 'react';
import { useTranslation } from 'react-i18next';

/**
 * A localized date picker component that automatically uses the application's
 * centralized localization system. No additional localization setup is needed.
 *
 * @example
 * ```tsx
 * <LocalizedDatePicker
 *   label="Event Date"
 *   value={date}
 *   onChange={handleDateChange}
 * />
 * ```
 */
interface LocalizedDatePickerProps {
  label?: React.ReactNode;
  value: Dayjs | null;
  onChange: (value: Dayjs | null) => void;
  // Allow additional props to be passed to the DatePicker
  [key: string]: any;
}

export const LocalizedDatePicker = React.forwardRef<HTMLDivElement, LocalizedDatePickerProps>(
  (props, ref) => {
    const { t } = useTranslation();

    // Translate the label if it's a simple string
    const label = typeof props.label === 'string' ? t(props.label) : props.label;

    return <DatePicker ref={ref} {...props} label={label} />;
  }
);

LocalizedDatePicker.displayName = 'LocalizedDatePicker';

export default LocalizedDatePicker;
