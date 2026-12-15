import { Controller, useFormContext } from 'react-hook-form';
// MUI
import { FormHelperText } from '@mui/material';
//
import type { UploadMultipleBase64Props } from './upload-multiple-base64';
import UploadMultipleBase64 from './upload-multiple-base64';

// ----------------------------------------------------------------------

interface RHFUploadMultipleBase64Props extends Omit<UploadMultipleBase64Props, 'onUpdateFiles'> {
  name: string;
}

export default function RHFMultipleBase64Upload({
  name,
  helperText,
  ...other
}: RHFUploadMultipleBase64Props) {
  const { control } = useFormContext();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <div>
          <UploadMultipleBase64
            {...other}
            files={field.value || []}
            onUpdateFiles={(files) => {
              field.onChange(files);
            }}
            error={!!error}
            helperText={
              (!!error || helperText) && (
                <FormHelperText error={!!error} sx={{ px: 2 }}>
                  {error ? error.message : helperText}
                </FormHelperText>
              )
            }
          />
        </div>
      )}
    />
  );
}
