import type { TextFieldProps } from '@mui/material';
import { FormControl, FormHelperText, FormLabel, TextField } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { fNumber } from 'src/utils';

type RHFTextFieldLabelProps = Omit<TextFieldProps, 'label' | 'variant'> & {
  name: string;
  label: string;
  helperText?: string;
  labelSx?: object;
  multiline?: boolean;
  formatCurrency?: boolean;
  formatNumber?: boolean;
};

export default function RHFTextFieldLabel({
  name,
  label,
  helperText,
  required = false,
  type = 'text',
  disabled = false,
  labelSx,
  multiline = false,
  formatCurrency = false,
  formatNumber = false,
  ...other
}: RHFTextFieldLabelProps) {
  const { control, formState } = useFormContext();
  const { errors } = formState;
  const isNumberType = type === 'number' || formatNumber;

  function getErrorByPath(obj: any, path: string) {
    return path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);
  }
  const error = getErrorByPath(errors, name);
  const errorMessage = error ? (error.message as string) : '';

  // Handle number type fields
  const handleChange = (field: any, event: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value;

    if (formatCurrency) {
      // Strip non-numeric characters (dots, commas, spaces from formatted display)
      const numericValue = rawValue.replace(/[^0-9]/g, '');
      field.onChange(numericValue ? parseInt(numericValue, 10) : 0);
      return;
    }

    if (formatNumber) {
      const normalizedValue = rawValue.replace(',', '.');
      if (normalizedValue === '') {
        field.onChange('');
        return;
      }

      if (!/^\d*\.?\d*$/.test(normalizedValue)) {
        return;
      }

      // Keep intermediate decimal input (e.g. "3.") so user can continue typing.
      if (normalizedValue.endsWith('.')) {
        field.onChange(normalizedValue);
        return;
      }

      const parsed = Number(normalizedValue);
      field.onChange(Number.isNaN(parsed) ? '' : parsed);
      return;
    }

    if (isNumberType) {
      field.onChange(rawValue === '' ? rawValue : Number(rawValue));
    } else {
      field.onChange(rawValue);
    }
  };

  return (
    <FormControl fullWidth error={!!error} disabled={disabled}>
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
          // color: 'black',
          fontSize: '13px',
          color: (theme) => theme.palette.grey[500],
          ...labelSx,
        }}
      >
        {label}
      </FormLabel>

      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          // Determine display value
          let displayValue = field.value;
          if (formatCurrency) {
            displayValue = field.value ? fNumber(field.value) : '';
          } else if (formatNumber) {
            displayValue = field.value === '' || field.value == null ? '' : String(field.value);
          } else if (isNumberType) {
            displayValue =
              field.value === 0
                ? '0'
                : field.value === '' || field.value == null
                  ? ''
                  : String(field.value);
          }

          return (
            <TextField
              {...other}
              {...field}
              id={name}
              fullWidth
              value={displayValue}
              variant="outlined"
              type={formatCurrency || formatNumber ? 'text' : isNumberType ? 'text' : type}
              placeholder={other.placeholder || ''}
              disabled={disabled}
              error={!!error}
              multiline={multiline}
              onChange={(event) => handleChange(field, event as React.ChangeEvent<HTMLInputElement>)}
              onWheel={
                isNumberType
                  ? (event) => event.target instanceof HTMLElement && event.target.blur()
                  : undefined
              }
              label={undefined}
              sx={{
                '& .MuiOutlinedInput-root': {
                  ...(multiline
                    ? {
                        minHeight: 42,
                        height: 'auto',
                      }
                    : {
                        height: 42,
                      }),
                  borderRadius: 1,
                  '&.Mui-focused': {
                    boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}15`,
                  },
                },
                ...other.sx,
              }}
              slotProps={{
                ...other.slotProps,
                htmlInput: {
                  ...(isNumberType &&
                    !formatCurrency &&
                    !formatNumber && { inputMode: 'decimal', pattern: '[0-9]*\\.?[0-9]*' }),
                  ...(formatCurrency && { inputMode: 'numeric', pattern: '[0-9]*' }),
                  ...(formatNumber && { inputMode: 'decimal', pattern: '[0-9]*[.,]?[0-9]*' }),
                  ...other.slotProps?.htmlInput,
                },
              }}
            />
          );
        }}
      />

      {(!!error || helperText) && <FormHelperText>{errorMessage || helperText}</FormHelperText>}
    </FormControl>
  );
}
