import Box from '@mui/material/Box';
import FormHelperText from '@mui/material/FormHelperText';
import Typography from '@mui/material/Typography';
import { Controller, useFormContext } from 'react-hook-form';

// components
import UploadMultipleImages from './upload-multi-image';

// ----------------------------------------------------------------------

interface RHFMultipleImageUploadProps {
  name: string;
  label?: string;
  disabled?: boolean;
  helperText?: React.ReactNode;
  maxSize?: number;
  maxFiles?: number;
  sx?: any;
  imageHeight?: number;
  imageWidth?: any;
  actionIcon?: React.ReactNode;
  onActionClick?: (fileObj: any, index: number) => void;
  onChangeFiles?: (files: File[]) => void;
  actionTooltip?: string;
}

export default function RHFMultipleImageUpload({
  name,
  label,
  helperText,
  disabled,
  maxSize,
  maxFiles = 50,
  sx,
  imageHeight,
  imageWidth,
  actionIcon,
  onActionClick,
  onChangeFiles,
  actionTooltip,
  ...other
}: RHFMultipleImageUploadProps) {
  const { control } = useFormContext();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <Box>
          {label && (
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              {label}
            </Typography>
          )}

          <UploadMultipleImages
            name={name}
            helperText={helperText}
            disabled={disabled}
            maxSize={maxSize}
            maxFiles={maxFiles}
            sx={sx}
            imageHeight={imageHeight}
            imageWidth={imageWidth}
            actionIcon={actionIcon}
            onActionClick={onActionClick}
            actionTooltip={actionTooltip}
            onChangeFiles={onChangeFiles}
            {...other}
          />

          {error && (
            <FormHelperText error sx={{ px: 2 }}>
              {error.message}
            </FormHelperText>
          )}
        </Box>
      )}
    />
  );
}
