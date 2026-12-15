import type { TextFieldProps } from '@mui/material';
import { TextField } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { fNumber } from 'src/utils';

type RHFTextFieldProps = TextFieldProps & {
  name: string;
  formatCurrency?: boolean;
  formatNumber?: boolean;
};

export default function RHFTextField({
  name,
  helperText,
  type = 'text',
  formatCurrency = false,
  formatNumber = false,
  ...other
}: RHFTextFieldProps) {
  const { control } = useFormContext();

  const isNumberType = type === 'number' || formatNumber;

  const handleChange = (field: any, event: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value;

    if (formatCurrency) {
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
      const num = rawValue === '' ? rawValue : Number(rawValue);
      field.onChange(num);
    } else {
      field.onChange(rawValue);
    }
  };

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => {
        let displayValue = field.value;
        if (formatCurrency) {
          displayValue =
            field.value === '' || field.value == null ? '' : fNumber(Number(field.value) || 0);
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
            {...field}
            fullWidth
            type={formatCurrency || formatNumber ? 'text' : isNumberType ? 'text' : type}
            value={displayValue}
            onChange={(event) => handleChange(field, event as React.ChangeEvent<HTMLInputElement>)}
            onWheel={
              type === 'number'
                ? (event) => event.target instanceof HTMLElement && event.target.blur()
                : undefined
            }
            error={!!error}
            helperText={error?.message || helperText}
            sx={{
              '& .MuiInputBase-root': {
                height: 42, // Reduced height
              },
              ...other.sx,
            }}
            slotProps={{
              ...other.slotProps,
              htmlInput: {
                ...(isNumberType && !formatCurrency && !formatNumber && {
                  inputMode: 'decimal',
                  pattern: '[0-9]*\\.?[0-9]*',
                }),
                ...(formatCurrency && { inputMode: 'numeric', pattern: '[0-9]*' }),
                ...(formatNumber && { inputMode: 'decimal', pattern: '[0-9]*[.,]?[0-9]*' }),
                ...other.slotProps?.htmlInput,
              },
            }}
            {...other}
          />
        );
      }}
    />
  );
}
