import type { RadioGroupProps } from '@mui/material';
import {
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Radio,
  RadioGroup,
} from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';

interface RadioOption {
  value: string | number;
  label: string;
}

interface RHFRadioGroupProps extends Omit<RadioGroupProps, 'name' | 'onChange'> {
  name: string;
  label?: string;
  options: RadioOption[];
  spacing?: number;
  helperText?: string;
}

export default function RHFRadioGroup({
  row = false,
  name,
  label,
  options,
  spacing,
  helperText,
  ...other
}: RHFRadioGroupProps) {
  const { control, formState } = useFormContext();
  const { errors } = formState;

  const error = errors[name];
  const errorMessage = error ? (error.message as string) : '';

  const labelledby = label ? `${name}-${label}` : '';

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FormControl component="fieldset" error={!!error}>
          {label && (
            <FormLabel
              component="legend"
              id={labelledby}
              sx={{
                typography: 'body2',
                '&.Mui-focused': {
                  color: 'text.primary',
                },
                fontSize: '13px',
                color: (theme) => theme.palette.grey[500],
              }}
            >
              {label}
            </FormLabel>
          )}

          <RadioGroup {...field} aria-labelledby={labelledby} row={row} {...other}>
            {options.map((option) => (
              <FormControlLabel
                key={option.value}
                value={option.value}
                control={<Radio />}
                label={option.label}
                sx={{
                  '&:not(:last-of-type)': {
                    mb: spacing || 0,
                  },
                  ...(row && {
                    mr: 0,
                    '&:not(:last-of-type)': {
                      mr: spacing || 2,
                    },
                  }),
                }}
              />
            ))}
          </RadioGroup>

          {(!!error || helperText) && (
            <FormHelperText error={!!error} sx={{ mx: 0 }}>
              {errorMessage || helperText}
            </FormHelperText>
          )}
        </FormControl>
      )}
    />
  );
}
