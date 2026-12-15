import type { IconButtonProps } from '@mui/material/IconButton';

import { m } from 'framer-motion';
import { usePopover } from 'minimal-shared/hooks';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';

import { transitionTap, varHover, varTap } from 'src/components/animate';
import { CustomPopover } from 'src/components/custom-popover';
import { FlagIcon } from 'src/components/flag-icon';

// ----------------------------------------------------------------------

export type LanguagePopoverProps = IconButtonProps & {
  data?: {
    value: string;
    label: string;
    countryCode: string;
  }[];
};

const LANGUAGES = [
  { value: 'vi', label: 'Tiếng Việt', countryCode: 'VN' },
  { value: 'en', label: 'English', countryCode: 'GB' },
];

export function LanguagePopover({ sx, data = LANGUAGES, ...other }: LanguagePopoverProps) {
  const { t, i18n } = useTranslation();
  const { open, anchorEl, onClose, onOpen } = usePopover();
  const availableLanguages = data;
  const currentLanguage = data.find((l) => i18n.language?.startsWith(l.value)) ?? data[0];

  const handleChangeLang = useCallback(
    (newLang: string) => {
      i18n.changeLanguage(newLang);
      onClose();
    },
    [onClose, i18n]
  );

  const renderMenuList = () => (
    <CustomPopover open={open} anchorEl={anchorEl} onClose={onClose}>
      <MenuList sx={{ width: 160, minHeight: 72 }}>
        {availableLanguages.map((option) => (
          <MenuItem
            key={option.value}
            selected={option.value === currentLanguage.value}
            onClick={() => handleChangeLang(option.value)}
          >
            <FlagIcon code={option.countryCode} />
            {t(`common.languages.${option.value}`, { defaultValue: option.label })}
          </MenuItem>
        ))}
      </MenuList>
    </CustomPopover>
  );

  return (
    <>
      <IconButton
        component={m.button}
        whileTap={varTap(0.96)}
        whileHover={varHover(1.04)}
        transition={transitionTap()}
        aria-label={t('common.buttons.languages', { defaultValue: 'Languages button' })}
        onClick={onOpen}
        sx={[
          (theme) => ({
            p: 0,
            width: 40,
            height: 40,
            ...(open && { bgcolor: theme.vars.palette.action.selected }),
          }),
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
        {...other}
      >
        <FlagIcon code={currentLanguage.countryCode} />
      </IconButton>

      {renderMenuList()}
    </>
  );
}
