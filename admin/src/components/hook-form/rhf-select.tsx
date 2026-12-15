import type { RHFTextFieldProps } from './rhf-text-field';

import MenuItem from '@mui/material/MenuItem';

import { RHFTextField } from './rhf-text-field';

// ----------------------------------------------------------------------

export type RHFSelectProps = Omit<RHFTextFieldProps, 'select' | 'children'> & {
  options: { value: string | number; label: React.ReactNode }[];
};

export function RHFSelect({ options, ...other }: RHFSelectProps) {
  return (
    <RHFTextField select {...other}>
      {options.map((o) => (
        <MenuItem key={o.value} value={o.value}>
          {o.label}
        </MenuItem>
      ))}
    </RHFTextField>
  );
}
