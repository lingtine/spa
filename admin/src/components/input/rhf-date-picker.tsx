import type { TextFieldProps } from '@mui/material';
import { FormControl, FormHelperText, FormLabel } from '@mui/material';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { datePickerLocales } from 'src/locales/mui-locales';

type RHFDatePickerProps = Omit<TextFieldProps, 'name' | 'type'> & {
  name: string;
  label?: string;
  helperText?: string;
  displayFormat?: string;
  submitFormat?: string;
  required?: boolean;
  disabled?: boolean;
  labelSx?: object;
  views?: ('year' | 'month' | 'day')[];
};

export default function RHFDatePicker({
  name,
  label,
  helperText,
  displayFormat = 'DD/MM/YYYY',
  submitFormat = 'YYYY-MM-DD',
  required = false,
  disabled = false,
  labelSx,
  views = ['year', 'month', 'day'],

  ...other
}: RHFDatePickerProps) {
  const { control, formState } = useFormContext();
  const { errors } = formState;
  const { t, i18n } = useTranslation();

  const error = errors[name];
  const errorMessage = error ? (error.message as string) : '';

  // Parse the date string to dayjs object
  const parseDate = (dateString: string | null) => {
    if (!dateString) return null;
    return dayjs(dateString);
  };

  // Format dayjs to string for submission
  const formatDate = (value: any) => {
    if (!value) return null;
    return value.format(submitFormat);
  };

  // Get the correct localeText based on current language using useMemo
  // This will recalculate when the language changes
  const localeText = useMemo(() => {
    const langCode = i18n.language;
    return datePickerLocales[langCode as keyof typeof datePickerLocales] || datePickerLocales.en;
  }, [i18n.language]);

  return (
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

      <Controller
        name={name}
        control={control}
        render={({ field, fieldState }) => (
          <LocalizationProvider dateAdapter={AdapterDayjs} localeText={localeText}>
            <DatePicker
              value={parseDate(field.value)}
              onChange={(newValue) => {
                field.onChange(formatDate(newValue));
              }}
              views={views}
              format={displayFormat}
              disabled={disabled}
              slotProps={{
                textField: {
                  fullWidth: true,
                  error: !!fieldState.error,
                  size: 'small',
                  id: name,
                  // Remove label since we're using external FormLabel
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
              }}
            />
          </LocalizationProvider>
        )}
      />

      {(!!error || helperText) && <FormHelperText>{errorMessage || helperText}</FormHelperText>}
    </FormControl>
  );
}
