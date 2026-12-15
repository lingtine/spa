import {
  Box,
  FormControl,
  FormHelperText,
  FormLabel,
  InputAdornment,
  TextField,
} from '@mui/material';
import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

interface RHFColorPickerProps {
  name: string;
  label?: string;
  disabled?: boolean;
  required?: boolean;
  labelSx?: object;
  helperText?: string;
}

export default function RHFColorPicker({
  name,
  label,
  disabled = false,
  required = false,
  labelSx,
  helperText,
}: RHFColorPickerProps) {
  const { control } = useFormContext();
  const [showPicker, setShowPicker] = useState(false);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <FormControl fullWidth error={!!error}>
          {label && (
            <FormLabel
              htmlFor={name}
              required={required}
              error={!!error}
              sx={{
                mb: 0.5,
                fontWeight: 500,
                '& .MuiFormLabel-asterisk': {
                  color: 'error.main',
                },
                fontSize: '13px',
                color: (theme) => theme.palette.grey[500],
                ...labelSx,
              }}
            >
              {label}
            </FormLabel>
          )}

          <TextField
            {...field}
            fullWidth
            disabled={disabled}
            placeholder="#000000"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Box
                      sx={{
                        width: 24,
                        height: 24,
                        backgroundColor: field.value || '#ffffff',
                        border: '1px solid #ccc',
                        borderRadius: 1,
                        marginRight: 1,
                        cursor: 'pointer',
                      }}
                      onClick={() => !disabled && setShowPicker(!showPicker)}
                    />
                  </InputAdornment>
                ),
              },
            }}
            onClick={() => !disabled && setShowPicker(!showPicker)}
          />

          {showPicker && !disabled && (
            <Box sx={{ marginTop: 1, padding: 1, border: '1px solid #ddd', borderRadius: 1 }}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {[
                  '#F44336',
                  '#E91E63',
                  '#9C27B0',
                  '#673AB7',
                  '#3F51B5',
                  '#2196F3',
                  '#03A9F4',
                  '#00BCD4',
                  '#009688',
                  '#4CAF50',
                  '#8BC34A',
                  '#CDDC39',
                  '#FFEB3B',
                  '#FFC107',
                  '#FF9800',
                  '#FF5722',
                  '#795548',
                  '#9E9E9E',
                  '#607D8B',
                  '#000000',
                  '#FFFFFF',
                ].map((color) => (
                  <Box
                    key={color}
                    sx={{
                      width: 25,
                      height: 25,
                      backgroundColor: color,
                      border: '1px solid #ddd',
                      borderRadius: 1,
                      cursor: 'pointer',
                      '&:hover': {
                        transform: 'scale(1.1)',
                      },
                      outline: field.value === color ? '2px solid #2196F3' : 'none',
                    }}
                    onClick={() => {
                      field.onChange(color);
                      setShowPicker(false);
                    }}
                  />
                ))}
              </Box>
              <input
                type="color"
                value={field.value || '#000000'}
                onChange={(e) => field.onChange(e.target.value)}
                style={{ width: '100%', marginTop: 8 }}
              />
            </Box>
          )}

          {(error?.message || helperText) && (
            <FormHelperText>{error?.message || helperText}</FormHelperText>
          )}
        </FormControl>
      )}
    />
  );
}

// Add to index.ts to export
export * from './rhf-color-picker';
