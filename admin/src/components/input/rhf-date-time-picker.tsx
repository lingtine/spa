import type { TextFieldProps } from '@mui/material';
import { FormControl, FormHelperText, FormLabel, Box, Button, Typography } from '@mui/material';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { MobileDateTimePicker } from '@mui/x-date-pickers/MobileDateTimePicker';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { useMemo, useState, forwardRef, useEffect } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { datePickerLocales } from 'src/locales/mui-locales';

// Enable strict custom parsing
dayjs.extend(customParseFormat);

// Simple Custom Layout Component for testing
const CustomMobileDateTimePickerLayout = forwardRef<any, any>((props, ref) => {
  console.log('CustomMobileDateTimePickerLayout props:', props);

  const { value, onChange, onAccept, onClear, onCancel, onClose, ...other } = props;

  const [tempValue, setTempValue] = useState(value || dayjs());

  // Update tempValue when value prop changes
  useEffect(() => {
    setTempValue(value || dayjs());
  }, [value]);

  const handleAccept = () => {
    console.log('handleAccept called, tempValue:', tempValue?.format());
    if (tempValue) {
      onChange(tempValue);
    }
    if (onAccept) {
      onAccept();
    }
    if (onClose) {
      onClose();
    }
  };

  const handleClear = () => {
    setTempValue(dayjs());
    onChange(null);
    if (onClear) {
      onClear();
    }
  };

  const handleCancel = () => {
    setTempValue(value || dayjs());
    if (onCancel) {
      onCancel();
    }
    if (onClose) {
      onClose();
    }
  };

  return (
    <Box
      ref={ref}
      sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.paper' }}
    >
      {/* Header with current value display */}
      <Box
        sx={{
          p: 2,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'primary.main',
          color: 'white',
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 500 }}>
          {tempValue ? tempValue.format('DD/MM/YYYY HH:mm') : 'Chọn ngày giờ'}
        </Typography>
      </Box>

      {/* Simple content */}
      <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
        <Typography variant="body1" sx={{ textAlign: 'center', py: 4 }}>
          Custom layout is working! Current value: {tempValue?.format('DD/MM/YYYY HH:mm')}
        </Typography>
      </Box>

      {/* Action buttons */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          p: 2,
          borderTop: 1,
          borderColor: 'divider',
          bgcolor: 'background.default',
        }}
      >
        <Button onClick={handleClear} color="error" sx={{ textTransform: 'none' }}>
          Xóa
        </Button>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button onClick={handleCancel} color="inherit" sx={{ textTransform: 'none' }}>
            Hủy
          </Button>
          <Button onClick={handleAccept} variant="contained" sx={{ textTransform: 'none' }}>
            Xác nhận
          </Button>
        </Box>
      </Box>
    </Box>
  );
});

/**
 * Props for RHFDateTimePicker component
 */
type RHFDateTimePickerProps = Omit<TextFieldProps, 'name' | 'type'> & {
  /** Field name for react-hook-form */
  name: string;
  /** Label text */
  label?: string;
  /** Helper text below the field */
  helperText?: string;
  /** Format for display (e.g., 'DD/MM/YYYY HH:mm') */
  displayFormat?: string;
  /** Format for form submission (e.g., 'YYYY-MM-DD HH:mm:ss') */
  submitFormat?: string;
  /** Whether the field is required */
  required?: boolean;
  /** Whether the field is disabled */
  disabled?: boolean;
  /** Custom styles for the label */
  labelSx?: object;
  /** Minimum allowed date/time */
  minDateTime?: string | dayjs.Dayjs;
  /** Maximum allowed date/time */
  maxDateTime?: string | dayjs.Dayjs;
  /** Disable future dates */
  disableFuture?: boolean;
  /** Disable past dates */
  disablePast?: boolean;
  /** Close picker on selection */
  closeOnSelect?: boolean;
  /** Step for minutes selection */
  minutesStep?: number;
};

/**
 * React Hook Form DateTime Picker component with Material-UI
 *
 * Features:
 * - Custom layout with tabs for date and time selection
 * - Support for min/max date validation
 * - Customizable display and submit formats
 * - Error handling and validation
 * - Internationalization support
 *
 * @param props - Component props
 * @returns RHFDateTimePicker component
 */
export default function RHFDateTimePicker({
  name,
  label,
  helperText,
  displayFormat = 'DD/MM/YYYY HH:mm',
  submitFormat = 'YYYY-MM-DD HH:mm:00',
  required = false,
  disabled = false,
  labelSx,
  minDateTime,
  maxDateTime,
  disableFuture = false,
  disablePast = false,
  closeOnSelect = false,
  minutesStep = 1,
  ...other
}: RHFDateTimePickerProps) {
  const { control } = useFormContext();
  const { i18n } = useTranslation();

  // Convert min/max datetime to dayjs if string
  const parsedMinDateTime = useMemo(() => {
    if (!minDateTime) return undefined;
    return typeof minDateTime === 'string' ? dayjs(minDateTime) : minDateTime;
  }, [minDateTime]);

  const parsedMaxDateTime = useMemo(() => {
    if (!maxDateTime) return undefined;
    return typeof maxDateTime === 'string' ? dayjs(maxDateTime) : maxDateTime;
  }, [maxDateTime]);

  // Get the correct localeText based on current language
  const localeText = useMemo(() => {
    const langCode = i18n.language;
    return datePickerLocales[langCode as keyof typeof datePickerLocales] || datePickerLocales.en;
  }, [i18n.language]);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <FormControl fullWidth error={!!error} disabled={disabled}>
          {label && (
            <FormLabel
              htmlFor={name}
              required={required}
              error={!!error}
              sx={{
                mb: 0.5,
                fontWeight: 500,
                '& .MuiFormLabel-asterisk': {
                  color: 'error.main',
                },
                fontSize: '13px',
                color: (theme) => theme.palette.grey[500],
                ...labelSx,
              }}
            >
              {label}
            </FormLabel>
          )}

          <LocalizationProvider dateAdapter={AdapterDayjs} localeText={localeText}>
            <MobileDateTimePicker
              {...field}
              value={field.value ? dayjs(field.value) : null}
              onChange={(newValue) => {
                const formatted = newValue ? newValue.format(submitFormat) : null;
                field.onChange(formatted);
              }}
              format={displayFormat}
              ampm={false}
              views={['year', 'month', 'day', 'hours', 'minutes']}
              minutesStep={1}
              disabled={disabled}
              minDateTime={parsedMinDateTime}
              maxDateTime={parsedMaxDateTime}
              disableFuture={disableFuture}
              disablePast={disablePast}
              closeOnSelect
              // slots={{
              //   layout: CustomMobileDateTimePickerLayout,
              // }}
              slotProps={{
                textField: {
                  fullWidth: true,
                  error: !!error,
                  helperText: error?.message || helperText,
                  size: 'small',
                  id: name,
                  label: undefined,
                  sx: {
                    '& .MuiOutlinedInput-root': {
                      height: 42,
                      borderRadius: 1,
                      '&.Mui-focused': {
                        boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}15`,
                      },
                    },
                  },
                  ...other,
                },
                mobilePaper: {
                  sx: {
                    borderRadius: 2,
                    boxShadow: 24,
                    maxHeight: '90vh',
                    maxWidth: '95vw',
                  },
                },
              }}
            />
          </LocalizationProvider>

          {(!!error || helperText) && (
            <FormHelperText error={!!error}>{error?.message || helperText}</FormHelperText>
          )}
        </FormControl>
      )}
    />
  );
}
