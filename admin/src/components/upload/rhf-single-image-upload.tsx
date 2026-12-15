import Box from '@mui/material/Box';
import { Controller, useFormContext } from 'react-hook-form';

// components
import { FormLabel } from '@mui/material';
import UploadSingleImage from './upload-single-image';

// ----------------------------------------------------------------------

interface RHFSingleImageUploadProps {
  name: string;
  label?: string;
  disabled?: boolean;
  helperText?: React.ReactNode;
  maxSize?: number;
  sx?: any;
  required?: boolean;
  labelSx?: any;
  showPasteImageCard?: boolean;
  guideBackdropSrc?: string;
}

export default function RHFSingleImageUpload({
  name,
  label,
  helperText,
  disabled,
  maxSize,
  required,
  labelSx,
  sx,
  showPasteImageCard = false,
  guideBackdropSrc,
  ...other
}: RHFSingleImageUploadProps) {
  const { control } = useFormContext();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <Box>
          {label && (
            // <Typography variant="subtitle2" sx={{ mb: 1 }}>
            //   {label}
            // </Typography>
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
                // color: 'black',
                fontSize: '13px',
                color: (theme) => theme.palette.grey[500],
                ...labelSx,
              }}
            >
              {label}
            </FormLabel>
          )}

          <UploadSingleImage
            name={name}
            helperText={helperText}
            disabled={disabled}
            maxSize={maxSize}
            sx={sx}
            showPasteImageCard={showPasteImageCard}
            guideBackdropSrc={guideBackdropSrc}
            {...other}
          />

          {/* {error && (
            <FormHelperText error sx={{ px: 2 }}>
              {error.message}
            </FormHelperText>
          )} */}
        </Box>
      )}
    />
  );
}
