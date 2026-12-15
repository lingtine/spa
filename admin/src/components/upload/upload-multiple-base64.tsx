import { Icon } from '@iconify/react';
import { useCallback, useEffect, useState } from 'react';
import type { FileRejection } from 'react-dropzone';
import { useDropzone } from 'react-dropzone';
// MUI
import type { Theme } from '@mui/material';
import { Box, IconButton, Stack, Typography } from '@mui/material';
import { alpha, styled } from '@mui/material/styles';
// utils
import { useTranslation } from 'react-i18next';
import { fNumber } from 'src/utils/format-number';

// ----------------------------------------------------------------------

const DropZoneStyle = styled('div')(({ theme }) => ({
  outline: 'none',
  display: 'flex',
  overflow: 'hidden',
  textAlign: 'center',
  position: 'relative',
  alignItems: 'center',
  flexDirection: 'column',
  justifyContent: 'center',
  padding: theme.spacing(5, 0),
  borderRadius: theme.shape.borderRadius,
  transition: theme.transitions.create('padding'),
  backgroundColor: alpha(theme.palette.grey[500], 0.08),
  border: `1px dashed ${alpha(theme.palette.grey[500], 0.2)}`,
  '&:hover': {
    opacity: 0.72,
    cursor: 'pointer',
  },
}));

// ----------------------------------------------------------------------

type FilePreview = {
  file: File;
  preview: string;
};

export interface UploadMultipleBase64Props {
  files?: string[];
  error?: boolean;
  showPreview?: boolean;
  onUpdateFiles: (files: string[]) => void;
  helperText?: React.ReactNode;
  sx?: object;
  maxSize?: number;
  maxFiles?: number;
}

export default function UploadMultipleBase64({
  error,
  showPreview = true,
  files = [],
  onUpdateFiles,
  helperText,
  sx,
  maxSize,
  maxFiles = 0,
  ...other
}: UploadMultipleBase64Props) {
  const { t } = useTranslation('global');
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    // Sync with external state
    if (files.length !== previews.length) {
      setPreviews(files);
    }
    // Clean up previews on unmount
    return () => {
      previews.forEach(URL.revokeObjectURL);
    };
  }, [files, previews]);

  const handleDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const readPromises = acceptedFiles.map((file) => {
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (err) => reject(err);
        });
      });

      try {
        const newBase64Files = await Promise.all(readPromises);
        onUpdateFiles([...previews, ...newBase64Files]);
      } catch (err) {
        console.error('Error reading files:', err);
      }
    },
    [onUpdateFiles, previews]
  );

  const handleRemove = (fileToRemove: string) => {
    const updatedFiles = previews.filter((file) => file !== fileToRemove);
    onUpdateFiles(updatedFiles);
  };

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop: handleDrop,
    maxSize,
    maxFiles,
    ...other,
  });

  return (
    <Box sx={{ width: '100%', ...sx }}>
      <DropZoneStyle
        {...getRootProps()}
        sx={{
          ...(isDragActive && { opacity: 0.72 }),
          ...((error || fileRejections.length > 0) && {
            color: 'error.main',
            borderColor: 'error.light',
            bgcolor: 'error.lighter',
          }),
        }}
      >
        <input {...getInputProps()} />

        <Stack spacing={1} alignItems="center" justifyContent="center">
          <Icon icon="eva:cloud-upload-fill" width={40} height={40} />
          <Typography variant="body2" align="center">
            {t('common.dragOrClickToUpload')}
          </Typography>
        </Stack>
      </DropZoneStyle>

      {fileRejections.length > 0 && (
        <Typography color="error.main" variant="caption" sx={{ mt: 1 }}>
          {fileRejections.map(({ file, errors }: FileRejection) => (
            <Box key={(file as any).path}>
              {(file as any).path} - {fNumber(file.size)}
              {errors.map((e) => (
                <li key={e.code}>{e.message}</li>
              ))}
            </Box>
          ))}
        </Typography>
      )}

      {showPreview && previews.length > 0 && (
        <Stack direction="row" flexWrap="wrap" spacing={1.5} sx={{ mt: 1.5 }}>
          {previews.map((preview, index) => (
            <Box
              key={index}
              sx={{
                position: 'relative',
                width: 80,
                height: 80,
                borderRadius: 1,
                overflow: 'hidden',
                border: (theme: Theme) => `1px solid ${theme.palette.divider}`,
              }}
            >
              <img
                src={preview}
                alt="preview"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <IconButton
                size="small"
                onClick={() => handleRemove(preview)}
                sx={{
                  top: 4,
                  right: 4,
                  position: 'absolute',
                  color: 'common.white',
                  bgcolor: (theme) => alpha(theme.palette.grey[900], 0.72),
                  '&:hover': {
                    bgcolor: (theme) => alpha(theme.palette.grey[900], 0.48),
                  },
                }}
              >
                <Icon icon="eva:close-fill" />
              </IconButton>
            </Box>
          ))}
        </Stack>
      )}

      {helperText && helperText}
    </Box>
  );
}
