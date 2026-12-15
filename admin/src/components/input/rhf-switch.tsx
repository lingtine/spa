import type { FormControlLabelProps, SwitchProps } from '@mui/material';
import { FormControl, FormControlLabel, FormHelperText, FormLabel, Switch } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';

type RHFSwitchProps = Omit<FormControlLabelProps, 'control' | 'onChange'> & {
  name: string;
  title?: string;
  helperText?: string;
  switchProps?: SwitchProps;
  disabled?: boolean;
  required?: boolean;
};

export default function RHFSwitch({ name, helperText, switchProps, disabled, required, title, ...other }: RHFSwitchProps) {
  const { control, formState } = useFormContext();
  const { errors } = formState;

  const error = errors[name];
  const errorMessage = error ? (error.message as string) : '';

  return (
    <FormControl fullWidth error={!!error} disabled={disabled}>
      {title && (
        <FormLabel htmlFor={name} required={required} error={!!error} sx={{ mb: 0.5, fontWeight: 500, '& .MuiFormLabel-asterisk': { color: 'error.main' }, fontSize: '13px', color: (theme) => theme.palette.grey[500] }}>
          {title}
        </FormLabel>
      )}
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <div>
            <FormControlLabel
              control={<Switch {...field} checked={field.value} {...switchProps} />}
              {...other}
              sx={{
                '& .MuiFormControlLabel-label': {
                  fontSize: '13px',
                  color: (theme) => theme.palette.grey[500],
                },
              }}
            />

            {(!!error || helperText) && (
              <FormHelperText error={!!error}>{errorMessage || helperText}</FormHelperText>
            )}
          </div>
        )}
      />
    </FormControl>
  );
}
