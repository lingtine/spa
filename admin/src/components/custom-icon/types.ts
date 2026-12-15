import type { Theme, SxProps } from '@mui/material/styles';

import type { CustomIconName } from './icon-names';

// ----------------------------------------------------------------------

export type CustomIconProps = Omit<React.ComponentProps<'img'>, 'src' | 'alt' | 'width' | 'height'> & {
  name: CustomIconName;
  width?: number;
  height?: number;
  sx?: SxProps<Theme>;
};
