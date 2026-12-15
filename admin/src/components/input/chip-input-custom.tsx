import { Icon } from '@iconify/react';
import {
  Box,
  Chip,
  FormHelperText,
  FormLabel,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  useTheme,
} from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

type ChipInputCustomProps = {
  value: string[];
  onChange: (value: string[]) => void;
  label: string;
  size?: 'small' | 'medium';
  helperText?: string;
  placeholder?: string;
  slotProps?: any;
  required?: boolean;
};

export default function ChipInputCustom({
  value = [],
  onChange,
  label,
  size = 'small',
  helperText,
  placeholder,
  slotProps,
  required = false,
}: ChipInputCustomProps) {
  const { t } = useTranslation('global');
  const theme = useTheme();

  const [isAdding, setIsAdding] = useState(false);
  const [newChipValue, setNewChipValue] = useState('');

  const handleDelete = (chipToDelete: string) => {
    const newValues = value.filter((chip) => chip !== chipToDelete);
    onChange(newValues);
  };

  const handleSaveNewChip = () => {
    if (newChipValue.trim() && !value.includes(newChipValue.trim())) {
      onChange([...value, newChipValue.trim()]);
    }
    setNewChipValue('');
    // Giữ input mở để thêm nhiều chips
    // setIsAdding(false);
  };

  const handleCancelNewChip = () => {
    setNewChipValue('');
    setIsAdding(false);
  };

  const startAdornment = slotProps?.input?.startAdornment;

  return (
    <Box>
      <FormLabel
        htmlFor={label}
        required={required}
        sx={{
          mb: 1,
          fontWeight: 500,
          '& .MuiFormLabel-asterisk': {
            color: 'error.main',
          },
          fontSize: '13px',
          color: theme.palette.grey[500],
        }}
      >
        {label}
      </FormLabel>
      <Stack
        direction="row"
        alignItems="center"
        sx={{
          position: 'relative',
          border: 1,
          borderColor: theme.palette.action.disabled,
          borderRadius: 1,
          p: 1,

          '&:hover': {
            borderColor: theme.palette.text.primary,
          },
        }}
      >
        {startAdornment && (
          <InputAdornment position="start" sx={{ mr: 1, color: 'text.secondary' }}>
            {startAdornment.props.children}
          </InputAdornment>
        )}

        <Box
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', width: '100%' }}
        >
          {value.map((item, index) => (
            <Chip
              key={index}
              label={item}
              onDelete={() => handleDelete(item)}
              size={size}
              sx={{ fontSize: '13px' }}
            />
          ))}

          {isAdding ? (
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <TextField
                size={size}
                placeholder={placeholder}
                value={newChipValue}
                onChange={(e) => setNewChipValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveNewChip();
                  }
                  if (e.key === 'Escape') {
                    handleCancelNewChip();
                  }
                }}
                autoFocus
                sx={{
                  width: 120,
                  '& .MuiInput-root': {
                    '&:before': {
                      display: 'none',
                    },
                    '&:after': {
                      display: 'none',
                    },
                  },
                }}
                variant="standard"
              />
              <IconButton size="small" onClick={handleSaveNewChip}>
                <Icon icon="mdi:check" />
              </IconButton>
              <IconButton size="small" onClick={handleCancelNewChip}>
                <Icon icon="mdi:close" />
              </IconButton>
            </Stack>
          ) : (
            <Chip
              icon={<Icon icon="mdi:plus" width={16} height={16} />}
              label={t('common.add')}
              onClick={() => setIsAdding(true)}
              color="primary"
              variant="outlined"
              size="small"
            />
          )}
        </Box>
      </Stack>
      {helperText && <FormHelperText sx={{ mx: 1.5 }}>{helperText}</FormHelperText>}
    </Box>
  );
}
