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
import { useController, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

type RHFChipInputCustomProps = {
  name: string;
  label: string;
  helperText?: string;
  placeholder?: string;
  slotProps?: any;
  required?: boolean;
  disabled?: boolean;
};

export default function RHFChipInputCustom({
  name,
  label,
  helperText,
  placeholder,
  slotProps,
  required = false,
  disabled = false,
}: RHFChipInputCustomProps) {
  const { t } = useTranslation('global');
  const theme = useTheme();
  const { control } = useFormContext();
  const {
    field,
    fieldState: { error },
  } = useController({ name, control });

  const [isAdding, setIsAdding] = useState(false);
  const [newChipValue, setNewChipValue] = useState('');

  const values: string[] = field.value || [];

  const handleDelete = (chipToDelete: string) => {
    const newValues = values.filter((chip) => chip !== chipToDelete);
    field.onChange(newValues);
  };

  const handleSaveNewChip = () => {
    if (newChipValue.trim() && !values.includes(newChipValue.trim())) {
      field.onChange([...values, newChipValue.trim()]);
    }
    setNewChipValue('');
    // We can keep the input open for adding multiple chips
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
        htmlFor={name}
        error={!!error}
        required={required}
        sx={{
          mb: 1,
          fontWeight: 500,
          '& .MuiFormLabel-asterisk': {
            color: 'error.main',
          },
          // color: 'black',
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
          borderColor: error ? theme.palette.error.main : theme.palette.action.disabled,
          borderRadius: 1,
          p: 1.5,
          pt: 2.5, // Make space for label
          '&:hover': {
            borderColor: !error ? theme.palette.text.primary : undefined,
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
          {values.map((item, index) => (
            <Chip
              key={index}
              label={item}
              onDelete={() => handleDelete(item)}
              disabled={disabled}
            />
          ))}

          {isAdding ? (
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <TextField
                size="small"
                variant="standard" // Use standard to blend in
                placeholder={placeholder}
                value={newChipValue}
                disabled={disabled}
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
                sx={{ width: 120 }}
                InputProps={{
                  disableUnderline: true,
                }}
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
              icon={<Icon icon="mdi:plus" />}
              label={t('common.add')}
              onClick={() => setIsAdding(true)}
              color="primary"
              disabled={disabled}
              variant="outlined"
              size="small"
            />
          )}
        </Box>
      </Stack>
      {(helperText || error?.message) && (
        <FormHelperText error={!!error} sx={{ mx: 1.5 }}>
          {error?.message || helperText}
        </FormHelperText>
      )}
    </Box>
  );
}
