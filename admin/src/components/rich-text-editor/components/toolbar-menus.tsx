import { Icon } from '@iconify/react';
import { Box, Menu, MenuItem, Stack, Typography } from '@mui/material';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

// Define common colors with type safety
export interface ColorOption {
  label: string;
  value: string;
}

export const COLORS: ColorOption[] = [
  { label: 'Black', value: '#000000' },
  { label: 'Gray', value: '#666666' },
  { label: 'Red', value: '#ff0000' },
  { label: 'Blue', value: '#0000ff' },
  { label: 'Green', value: '#00ff00' },
  { label: 'Purple', value: '#800080' },
  { label: 'Orange', value: '#ffa500' },
  { label: 'Yellow', value: '#ffff00' },
];

export const FONT_FAMILIES = [
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Courier New', value: 'Courier New, monospace' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Times New Roman', value: 'Times New Roman, serif' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
];

export const FONT_SIZES = [
  { label: 'Small', value: '12px' },
  { label: 'Normal', value: '16px' },
  { label: 'Medium', value: '20px' },
  { label: 'Large', value: '24px' },
  { label: 'Extra Large', value: '32px' },
];

interface MenuProps {
  anchorEl: HTMLElement | null;
  open: boolean;
  onClose: () => void;
}

interface TableMenuProps extends MenuProps {
  onOperation: (op: string) => void;
}

export const TableMenu = memo(({ anchorEl, open, onClose, onOperation }: TableMenuProps) => {
  const { t } = useTranslation('global');

  const operations = [
    {
      label: t('richTextEditor.table.addColumnBefore', { defaultValue: 'Add Column Before' }),
      value: 'addColumnBefore',
      icon: 'mdi:table-column-plus-before',
    },
    {
      label: t('richTextEditor.table.addColumnAfter', { defaultValue: 'Add Column After' }),
      value: 'addColumnAfter',
      icon: 'mdi:table-column-plus-after',
    },
    {
      label: t('richTextEditor.table.deleteColumn', { defaultValue: 'Delete Column' }),
      value: 'deleteColumn',
      icon: 'mdi:table-column-remove',
    },
    {
      label: t('richTextEditor.table.addRowBefore', { defaultValue: 'Add Row Before' }),
      value: 'addRowBefore',
      icon: 'mdi:table-row-plus-before',
    },
    {
      label: t('richTextEditor.table.addRowAfter', { defaultValue: 'Add Row After' }),
      value: 'addRowAfter',
      icon: 'mdi:table-row-plus-after',
    },
    {
      label: t('richTextEditor.table.deleteRow', { defaultValue: 'Delete Row' }),
      value: 'deleteRow',
      icon: 'mdi:table-row-remove',
    },
    {
      label: t('richTextEditor.table.mergeCells', { defaultValue: 'Merge Cells' }),
      value: 'mergeCells',
      icon: 'mdi:table-merge-cells',
    },
    {
      label: t('richTextEditor.table.splitCell', { defaultValue: 'Split Cell' }),
      value: 'splitCell',
      icon: 'mdi:table-split-cell',
    },
    {
      label: t('richTextEditor.table.toggleHeaderRow', { defaultValue: 'Toggle Header Row' }),
      value: 'toggleHeaderRow',
      icon: 'mdi:table-headers-eye',
    },
    {
      label: t('richTextEditor.table.deleteTable', { defaultValue: 'Delete Table' }),
      value: 'deleteTable',
      icon: 'mdi:table-remove',
    },
  ];

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'right',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'right',
      }}
    >
      {operations.map((op) => (
        <MenuItem
          key={op.value}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOperation(op.value);
            onClose();
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <Icon icon={op.icon} width={20} />
            {op.label}
          </Stack>
        </MenuItem>
      ))}
    </Menu>
  );
});

interface ColorMenuProps extends MenuProps {
  onChange: (color: string) => void;
  title?: string;
}

export const ColorMenu = memo(
  ({ anchorEl, open, onClose, onChange, title = 'Select Color' }: ColorMenuProps) => {
    const { t } = useTranslation('global');
    return (
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={onClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
      >
        <Typography variant="subtitle2" sx={{ px: 2, py: 1 }}>
          {title}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', p: 1, maxWidth: 220 }}>
          {COLORS.map((color) => (
            <Box
              key={color.value}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange(color.value);
                onClose();
              }}
              sx={{
                width: 30,
                height: 30,
                backgroundColor: color.value,
                m: 0.5,
                borderRadius: 0.5,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: 'divider',
                '&:hover': {
                  boxShadow: '0 0 0 2px rgba(0,0,0,0.2)',
                },
              }}
              title={t(`richTextEditor.colors.${color.label.toLowerCase()}`, {
                defaultValue: color.label,
              })}
            />
          ))}
        </Box>
      </Menu>
    );
  }
);

interface FontMenuProps extends MenuProps {
  onChange: (value: string) => void;
}

export const FontFamilyMenu = memo(({ anchorEl, open, onClose, onChange }: FontMenuProps) => {
  const { t } = useTranslation('global');
  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
    >
      {FONT_FAMILIES.map((font) => (
        <MenuItem
          key={font.value}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onChange(font.value);
            onClose();
          }}
          sx={{ fontFamily: font.value }}
        >
          {t(`richTextEditor.fontFamily.${font.label.toLowerCase().replace(/\s+/g, '')}`, {
            defaultValue: font.label,
          })}
        </MenuItem>
      ))}
    </Menu>
  );
});

export const FontSizeMenu = memo(({ anchorEl, open, onClose, onChange }: FontMenuProps) => {
  const { t } = useTranslation('global');
  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
    >
      {FONT_SIZES.map((size) => (
        <MenuItem
          key={size.value}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onChange(size.value);
            onClose();
          }}
          sx={{ fontSize: size.value }}
        >
          {t(`richTextEditor.fontSize.${size.label.toLowerCase().replace(/\s+/g, '')}`, {
            defaultValue: size.label,
          })}
        </MenuItem>
      ))}
    </Menu>
  );
});

export interface ListMenuProps extends MenuProps {
  onChange: (listType: string) => void;
}

export const ListMenu = memo(({ anchorEl, open, onClose, onChange }: ListMenuProps) => {
  const { t } = useTranslation('global');

  const lists = [
    {
      label: t('richTextEditor.lists.bullet', { defaultValue: 'Bullet List' }),
      value: 'bulletList',
      icon: 'material-symbols:list-bulleted',
    },
    {
      label: t('richTextEditor.lists.ordered', { defaultValue: 'Ordered List' }),
      value: 'orderedList',
      icon: 'material-symbols:format-list-numbered',
    },
    {
      label: t('richTextEditor.lists.check', { defaultValue: 'Check List' }),
      value: 'taskList',
      icon: 'material-symbols:checklist',
    },
  ];

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
    >
      {lists.map((list) => (
        <MenuItem
          key={list.value}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onChange(list.value);
            onClose();
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <Icon icon={list.icon} width={20} />
            {list.label}
          </Stack>
        </MenuItem>
      ))}
    </Menu>
  );
});

export interface HeadingMenuProps extends MenuProps {
  onChange: (level: number) => void;
}

export const HeadingMenu = memo(({ anchorEl, open, onClose, onChange }: HeadingMenuProps) => {
  const { t } = useTranslation('global');

  const headings = [
    { label: t('richTextEditor.headings.paragraph', { defaultValue: 'Paragraph' }), value: 0 },
    { label: t('richTextEditor.headings.heading1', { defaultValue: 'Heading 1' }), value: 1 },
    { label: t('richTextEditor.headings.heading2', { defaultValue: 'Heading 2' }), value: 2 },
    { label: t('richTextEditor.headings.heading3', { defaultValue: 'Heading 3' }), value: 3 },
    { label: t('richTextEditor.headings.heading4', { defaultValue: 'Heading 4' }), value: 4 },
    { label: t('richTextEditor.headings.heading5', { defaultValue: 'Heading 5' }), value: 5 },
    { label: t('richTextEditor.headings.heading6', { defaultValue: 'Heading 6' }), value: 6 },
  ];

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
    >
      {headings.map((heading) => (
        <MenuItem
          key={heading.value}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onChange(heading.value);
            onClose();
          }}
          sx={{
            ...(heading.value === 0 ? { fontSize: '1rem' } : {}),
            ...(heading.value === 1 ? { fontSize: '2rem', fontWeight: 700 } : {}),
            ...(heading.value === 2 ? { fontSize: '1.5rem', fontWeight: 700 } : {}),
            ...(heading.value === 3 ? { fontSize: '1.25rem', fontWeight: 600 } : {}),
            ...(heading.value === 4 ? { fontSize: '1rem', fontWeight: 600 } : {}),
            ...(heading.value === 5 ? { fontSize: '0.875rem', fontWeight: 500 } : {}),
            ...(heading.value === 6 ? { fontSize: '0.75rem', fontWeight: 500 } : {}),
          }}
        >
          {heading.label}
        </MenuItem>
      ))}
    </Menu>
  );
});

export interface AlignMenuProps extends MenuProps {
  onChange: (align: string) => void;
}

export const AlignMenu = memo(({ anchorEl, open, onClose, onChange }: AlignMenuProps) => {
  const { t } = useTranslation('global');

  const alignments = [
    {
      label: t('richTextEditor.alignment.left', { defaultValue: 'Align Left' }),
      value: 'left',
      icon: 'material-symbols:format-align-left',
    },
    {
      label: t('richTextEditor.alignment.center', { defaultValue: 'Align Center' }),
      value: 'center',
      icon: 'material-symbols:format-align-center',
    },
    {
      label: t('richTextEditor.alignment.right', { defaultValue: 'Align Right' }),
      value: 'right',
      icon: 'material-symbols:format-align-right',
    },
    {
      label: t('richTextEditor.alignment.justify', { defaultValue: 'Align Justify' }),
      value: 'justify',
      icon: 'material-symbols:format-align-justify',
    },
  ];

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
    >
      {alignments.map((alignment) => (
        <MenuItem
          key={alignment.value}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onChange(alignment.value);
            onClose();
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <Icon icon={alignment.icon} width={20} />
            {alignment.label}
          </Stack>
        </MenuItem>
      ))}
    </Menu>
  );
});
