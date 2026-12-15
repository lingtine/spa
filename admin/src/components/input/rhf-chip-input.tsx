// import { Autocomplete, Chip, TextField, TextFieldProps } from '@mui/material';
// import { useState } from 'react';
// import { Controller, useFormContext } from 'react-hook-form';

// interface RHFChipInputProps extends Omit<TextFieldProps, 'name'> {
//   name: string;
//   label?: string;
//   placeholder?: string;
//   helperText?: React.ReactNode;
//   disabled?: boolean;
// }

// export default function RHFChipInput({
//   name,
//   label,
//   placeholder,
//   helperText,
//   disabled = false,
//   ...other
// }: RHFChipInputProps) {
//   const { control, setValue } = useFormContext();
//   const [inputValue, setInputValue] = useState('');

//   const handleKeyDown = (
//     event: React.KeyboardEvent,
//     value: string[],
//     onChange: (value: string[]) => void
//   ) => {
//     if (event.key === 'Enter' && inputValue.trim() !== '') {
//       event.preventDefault();
//       // Add the new tag if it's not already in the list
//       if (!value.includes(inputValue.trim())) {
//         const newValue = [...value, inputValue.trim()];
//         onChange(newValue);
//         setInputValue('');
//       }
//     }
//   };

//   return (
//     <Controller
//       name={name}
//       control={control}
//       render={({ field: { value = [], onChange }, fieldState: { error } }) => (
//         <Autocomplete
//           multiple
//           freeSolo
//           disabled={disabled}
//           id={name}
//           options={[]}
//           value={value}
//           inputValue={inputValue}
//           onInputChange={(_, newInputValue) => setInputValue(newInputValue)}
//           onChange={(_, newValue) => {
//             // Filter out empty strings
//             const filteredValue = newValue.filter((item) => item.trim() !== '');
//             onChange(filteredValue);
//           }}
//           renderTags={(tagValue, getTagProps) =>
//             tagValue.map((option, index) => (
//               <Chip label={option} {...getTagProps({ index })} key={option} size="small" />
//             ))
//           }
//           renderInput={(params) => (
//             <TextField
//               {...params}
//               label={label}
//               placeholder={placeholder}
//               error={!!error}
//               helperText={error ? error.message : helperText}
//               onKeyDown={(e) => handleKeyDown(e, value, onChange)}
//               {...other}
//             />
//           )}
//         />
//       )}
//     />
//   );
// }

import type { SxProps, TextFieldProps, Theme } from '@mui/material';
import {
  Autocomplete,
  Chip,
  FormControl,
  FormHelperText,
  FormLabel,
  TextField,
} from '@mui/material';
import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

interface RHFChipInputProps extends Omit<TextFieldProps, 'name'> {
  name: string;
  label?: string;
  placeholder?: string;
  helperText?: React.ReactNode;
  disabled?: boolean;
  required?: boolean; // Added
  labelSx?: SxProps<Theme>; // Added
}

export default function RHFChipInput({
  name,
  label,
  placeholder,
  helperText,
  disabled = false,
  required = false,
  labelSx,
  ...other
}: RHFChipInputProps) {
  const { control, setValue } = useFormContext();
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  const handleKeyDown = (
    event: React.KeyboardEvent,
    value: string[],
    onChange: (value: string[]) => void
  ) => {
    if (event.key === 'Enter' && inputValue.trim() !== '') {
      event.preventDefault();
      setInputError(null);

      if (name === 'years') {
        const yearStr = inputValue.trim();
        if (!/^\d{4}$/.test(yearStr)) {
          setInputError('Year must be 4 digits.');
          return;
        }
        const yearNum = parseInt(yearStr, 10);
        if (yearNum < 1900) {
          setInputError('Year must be 1900 or later.');
          return;
        }
        const maxYear = new Date().getFullYear() + 50;
        if (yearNum > maxYear) {
          setInputError(`Year cannot be after ${maxYear}.`);
          return;
        }
        if (value.includes(yearStr)) {
          setInputError('Year already added.');
          return;
        }
      }

      // Add the new tag if it's not already in the list
      if (!value.includes(inputValue.trim())) {
        const newValue = [...value, inputValue.trim()];
        onChange(newValue);
        setInputValue('');
      }
    }
  };

  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { value = [], onChange }, fieldState: { error } }) => (
        <FormControl fullWidth error={!!error} disabled={disabled}>
          {/* Add FormLabel outside the Autocomplete */}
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

          {/* <Autocomplete
            multiple
            freeSolo
            disabled={disabled}
            id={name}
            options={[]}
            value={value}
            inputValue={inputValue}
            onInputChange={(_, newInputValue) => setInputValue(newInputValue)}
            onChange={(_, newValue) => {
              // Filter out empty strings
              const filteredValue = newValue.filter((item) => item.trim() !== '');
              onChange(filteredValue);
            }}
            renderTags={(tagValue, getTagProps) =>
              tagValue.map((option, index) => (
                <Chip label={option} {...getTagProps({ index })} key={option} size="small" />
              ))
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label={undefined} // Remove the internal label
                placeholder={placeholder}
                error={!!error}
                // Move helper text outside of TextField
                helperText={undefined}
                onKeyDown={(e) => handleKeyDown(e, value, onChange)}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    minHeight: 42,
                    borderRadius: 1,
                    '&.Mui-focused': {
                      boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}15`,
                    },
                  },
                  ...other.sx,
                }}
                {...other}
              />
            )}
          /> */}
          <Autocomplete
            multiple
            freeSolo
            disabled={disabled}
            id={name}
            options={[]}
            value={value}
            inputValue={inputValue}
            openOnFocus={false} // Prevent dropdown from opening on focus
            open={false} // Force the dropdown to stay closed at all times
            noOptionsText=""
            // disablePortal={true} // Prevent portal rendering
            forcePopupIcon={false} // Remove the dropdown arrow icon
            onInputChange={(_, newInputValue) => setInputValue(newInputValue)}
            onChange={(_, newValue) => {
              // Filter out empty strings
              const filteredValue = newValue.filter((item) => item.trim() !== '');
              onChange(filteredValue);
            }}
            renderTags={(tagValue, getTagProps) =>
              tagValue.map((option, index) => (
                <Chip label={option} {...getTagProps({ index })} key={option} size="small" />
              ))
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label={undefined}
                placeholder={placeholder}
                error={!!error}
                helperText={undefined}
                onKeyDown={(e) => handleKeyDown(e, value, onChange)}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    minHeight: 42,
                    borderRadius: 1,
                    '&.Mui-focused': {
                      boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}15`,
                    },
                  },
                  ...other.sx,
                }}
                {...other}
              />
            )}
          />

          {/* Helper text outside the TextField */}
          {(!!error || helperText || inputError) && (
            <FormHelperText error={!!error || !!inputError}>
              {error ? error.message : inputError || helperText}
            </FormHelperText>
          )}
        </FormControl>
      )}
    />
  );
}
