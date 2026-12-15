import { mergeClasses } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import { styled } from '@mui/material/styles';

import { CONFIG } from 'src/global-config';

import { customIconClasses } from './classes';
import { CUSTOM_ICON_BASE_PATH, CUSTOM_ICON_NAMES } from './icon-names';

import type { CustomIconName } from './icon-names';
import type { CustomIconProps } from './types';

// ----------------------------------------------------------------------

export function getCustomIconSrc(name: CustomIconName) {
  const file = CUSTOM_ICON_NAMES[name];
  return `${CONFIG.assetsDir}${CUSTOM_ICON_BASE_PATH}/${file}.svg`;
}

export function CustomIcon({
  name,
  className,
  width = 24,
  height,
  sx,
  ...other
}: CustomIconProps) {
  return (
    <IconRoot
      className={mergeClasses([customIconClasses.root, className])}
      sx={[
        {
          width,
          height: height ?? width,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <IconImg
        alt=""
        loading="lazy"
        src={getCustomIconSrc(name)}
        className={customIconClasses.img}
        {...other}
      />
    </IconRoot>
  );
}

export function customNavIcon(name: CustomIconName) {
  return <CustomIcon name={name} width={24} height={24} />;
}

// ----------------------------------------------------------------------

const IconRoot = styled(Box)(() => ({
  flexShrink: 0,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

const IconImg = styled('img')(() => ({
  width: '100%',
  height: '100%',
  maxWidth: 'unset',
  objectFit: 'contain',
}));
