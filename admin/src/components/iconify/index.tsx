export * from './classes';

export * from './iconify';

export * from './register-icons';

import { Icon } from '@iconify/react';
import type { BoxProps, SxProps } from '@mui/material';
import { Box } from '@mui/material';
import { forwardRef } from 'react';

// ----------------------------------------------------------------------

interface IconifyProps extends Omit<BoxProps, 'ref'> {
  icon: string;
  width?: number;
  sx?: SxProps;
}

const Iconify = forwardRef<HTMLDivElement, IconifyProps>(
  ({ icon, width = 20, sx, ...other }, ref) => (
    <Box
      ref={ref}
      component={Icon}
      icon={icon}
      className="component-iconify"
      sx={{ width, height: width, ...sx }}
      {...other}
    />
  )
);

Iconify.displayName = 'Iconify';

export default Iconify;
