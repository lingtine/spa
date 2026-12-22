import type { IconButtonProps } from '@mui/material/IconButton';

import { useBoolean } from 'minimal-shared/hooks';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Avatar from '@mui/material/Avatar';
import Drawer from '@mui/material/Drawer';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { RouterLink } from 'src/routes/components';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { AnimateBorder } from 'src/components/animate';

import { useAuthContext } from 'src/auth/hooks';

import { AccountButton } from './account-button';
import { SignOutButton } from './sign-out-button';

// ----------------------------------------------------------------------

export type AccountDrawerProps = IconButtonProps & {
  data?: {
    label: string;
    href: string;
    icon?: React.ReactNode;
    info?: React.ReactNode;
  }[];
};

/** Lấy tên hiển thị/ảnh từ user mà /me trả về, chấp nhận nhiều kiểu field phổ biến. */
function displayOf(user: Record<string, any> | null) {
  const name = user?.displayName ?? user?.fullName ?? user?.name ?? user?.username ?? '';
  const sub = user?.email ?? user?.role ?? '';
  const photo = user?.photoURL ?? user?.avatar ?? '';
  return { name: String(name), sub: String(sub), photo: String(photo) };
}

export function AccountDrawer({ data = [], sx, ...other }: AccountDrawerProps) {
  const { t } = useTranslation('spa');
  const { user } = useAuthContext();
  const { value: open, onFalse: onClose, onTrue: onOpen } = useBoolean();
  const { name, sub, photo } = displayOf(user);

  return (
    <>
      <AccountButton onClick={onOpen} photoURL={photo} displayName={name} sx={sx} {...other} />

      <Drawer
        open={open}
        onClose={onClose}
        anchor="right"
        slotProps={{ backdrop: { invisible: true }, paper: { sx: { width: 320 } } }}
      >
        <IconButton
          onClick={onClose}
          aria-label={t('common.close')}
          sx={{ top: 12, left: 12, zIndex: 9, position: 'absolute' }}
        >
          <Iconify icon="mingcute:close-line" />
        </IconButton>

        <Scrollbar>
          <Box sx={{ pt: 8, display: 'flex', alignItems: 'center', flexDirection: 'column' }}>
            <AnimateBorder
              sx={{ mb: 2, p: '6px', width: 96, height: 96, borderRadius: '50%' }}
              slotProps={{ primaryBorder: { size: 120, sx: { color: 'primary.main' } } }}
            >
              <Avatar src={photo} alt={name} sx={{ width: 1, height: 1 }}>
                {name.charAt(0).toUpperCase()}
              </Avatar>
            </AnimateBorder>

            <Typography variant="subtitle1" noWrap>
              {name}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }} noWrap>
              {sub}
            </Typography>
          </Box>

          {data.length > 0 && (
            <MenuList
              disablePadding
              sx={[
                (theme) => ({
                  py: 3,
                  px: 2.5,
                  borderTop: `dashed 1px ${theme.vars.palette.divider}`,
                  borderBottom: `dashed 1px ${theme.vars.palette.divider}`,
                  mt: 3,
                  '& li': { p: 0 },
                }),
              ]}
            >
              {data.map((option) => (
                <MenuItem key={option.label}>
                  <Box
                    component={RouterLink}
                    href={option.href}
                    {...(/^https?:/.test(option.href) && { target: '_blank', rel: 'noopener' })}
                    onClick={onClose}
                    sx={{
                      px: 1,
                      py: 0.75,
                      gap: 2,
                      width: 1,
                      display: 'flex',
                      typography: 'body2',
                      alignItems: 'center',
                      color: 'text.secondary',
                      '& svg': { width: 24, height: 24 },
                      '&:hover': { color: 'text.primary' },
                    }}
                  >
                    {option.icon}
                    <Box component="span" sx={{ flexGrow: 1 }}>
                      {t(option.label, { defaultValue: option.label })}
                    </Box>
                    {option.info}
                  </Box>
                </MenuItem>
              ))}
            </MenuList>
          )}
        </Scrollbar>

        <Box sx={{ p: 2.5 }}>
          <SignOutButton onClose={onClose} />
        </Box>
      </Drawer>
    </>
  );
}
