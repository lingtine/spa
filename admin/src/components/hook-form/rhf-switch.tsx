import type { FormControlLabelProps } from '@mui/material/FormControlLabel';

import { Controller, useFormContext } from 'react-hook-form';

import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';

// ----------------------------------------------------------------------

export type RHFSwitchProps = Omit<FormControlLabelProps, 'control'> & { name: string };

export function RHFSwitch({ name, ...other }: RHFSwitchProps) {
  const { control } = useFormContext();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FormControlLabel control={<Switch {...field} checked={!!field.value} />} {...other} />
      )}
    />
  );
}
