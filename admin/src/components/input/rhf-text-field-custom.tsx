// src/components/hook-form/RHFTextField.tsx
import type { TextFieldProps } from '@mui/material';
import { TextField } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';

type RHFTextFieldProps = TextFieldProps & {
  name: string;
  label: string;
  helperText?: string;
};

export default function RHFTextFieldCustom({
  name,
  label,
  helperText,
  required = false,
  type = 'text',
  disabled = false,
  ...other
}: RHFTextFieldProps) {
  const { control, formState } = useFormContext();
  const { errors } = formState;

  const error = errors[name];
  const errorMessage = error ? (error.message as string) : '';
  const isNumberType = type === 'number';

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <TextField
          {...field}
          fullWidth
          type={isNumberType ? 'text' : type}
          label={label}
          placeholder={other.placeholder || label}
          disabled={disabled}
          required={required}
          error={!!error}
          helperText={errorMessage || helperText}
          value={
            isNumberType
              ? field.value === 0
                ? '0'
                : field.value === '' || field.value == null
                  ? ''
                  : String(field.value)
              : field.value
          }
          onChange={(event) => {
            if (isNumberType) {
              const { value } = event.target;
              const num = value === '' ? value : Number(value);
              field.onChange(num);
            } else {
              field.onChange(event.target.value);
            }
          }}
          onWheel={
            isNumberType
              ? (event) => {
                  event.currentTarget.blur();
                }
              : undefined
          }
          sx={{
            '& .MuiInputLabel-asterisk': {
              color: 'error.main',
            },
            '& .MuiOutlinedInput-root': {
              height: 42, // Reduced height
              borderRadius: 1,
              '&.Mui-focused': {
                boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}15`,
              },
            },
            fontSize: '13px',
            color: (theme) => theme.palette.grey[500],
            ...other.sx,
          }}
          slotProps={{
            ...other.slotProps,
            htmlInput: {
              ...(isNumberType && { inputMode: 'decimal', pattern: '[0-9]*\\.?[0-9]*' }),
              ...other.slotProps?.htmlInput,
            },
          }}
          {...other}
        />
      )}
    />
  );
}
