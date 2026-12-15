import { useCallback, useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Controller, useFormContext } from 'react-hook-form';

// @mui
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import FormHelperText from '@mui/material/FormHelperText';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import { alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';

// assets
import { UploadIllustration } from 'src/assets/illustrations';

// hooks
import { useTranslation } from 'react-i18next';

// components
import { Iconify } from 'src/components/iconify';

// services
import { UPLOAD_ERROR_MESSAGES, uploadImage } from './upload-service';

// ----------------------------------------------------------------------

interface UploadAvatarProps {
  name: string;
  disabled?: boolean;
  helperText?: React.ReactNode;
  maxSize?: number;
}

export default function UploadAvatar({
  name,
  disabled,
  helperText,
  maxSize = 3,
}: UploadAvatarProps) {
  const { t } = useTranslation('global');
  const { control, setValue, watch } = useFormContext();

  const avatarValue = watch(name);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    // Set preview from existing value (URL string) if it exists
    if (avatarValue && !file) {
      setPreview(avatarValue);
    }
  }, [avatarValue, file]);

  // Create preview when file changes
  useEffect(() => {
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setPreview(objectUrl);

      // Clean up on unmount
      return () => URL.revokeObjectURL(objectUrl);
    }
    return undefined;
  }, [file]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const uploadedFile = acceptedFiles[0];

      if (uploadedFile) {
        setFile(uploadedFile);
        setUploadError(null);
        setIsUploading(true);

        try {
          // Upload the image and get the URL
          const imageUrl = await uploadImage(uploadedFile);

          // Set the URL as the avatar value
          setValue(name, imageUrl, { shouldValidate: true });
          setUploadError(null);
        } catch (error) {
          console.error(
            t('components.upload.errorUploading', {
              defaultValue: UPLOAD_ERROR_MESSAGES.GENERAL_ERROR,
            }),
            error
          );

          setUploadError(
            t('common.uploadFailed', {
              defaultValue: 'Failed to upload image. Please try again.',
            })
          );
          // Keep the file for preview but mark as error
        } finally {
          setIsUploading(false);
        }
      }
    },
    [setValue, name, t]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    multiple: false,
    disabled: disabled || isUploading,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif'],
    },
  });

  const handleRemove = useCallback(() => {
    setFile(null);
    setPreview(null);
    setUploadError(null);
    setValue(name, '', { shouldValidate: true });
  }, [setValue, name]);

  const renderPreview = () => {
    if (isUploading) {
      return (
        <Box
          sx={{
            width: 1,
            height: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CircularProgress size={60} />
        </Box>
      );
    }

    if (!preview) {
      return (
        <Box
          sx={{
            width: 1,
            height: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <UploadIllustration sx={{ width: 96, height: 96 }} />
        </Box>
      );
    }

    return (
      <Avatar
        src={preview}
        sx={{
          width: 1,
          height: 1,
          borderRadius: '50%',
        }}
      />
    );
  };

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <div>
          <Box
            {...getRootProps()}
            sx={{
              width: 72,
              height: 72,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              borderRadius: '50%',
              position: 'relative',
              margin: '0 auto',
              backgroundColor: (theme) => alpha(theme.palette.grey[500], 0.08),
              border: (theme) => `1px dashed ${alpha(theme.palette.grey[500], 0.2)}`,
              cursor: disabled || isUploading ? 'default' : 'pointer',
              '&:hover': {
                '& .MuiIconButton-root': { opacity: 1 },
                ...(preview && {
                  '&::before': {
                    opacity: 0.32,
                  },
                }),
                ...(!disabled &&
                  !isUploading && {
                    borderColor: 'primary.main',
                    backgroundColor: (theme) => alpha(theme.palette.grey[500], 0.12),
                  }),
              },
              ...(isDragActive && {
                borderColor: 'primary.main',
                backgroundColor: (theme) => alpha(theme.palette.grey[500], 0.12),
              }),
              ...(isDragReject && {
                borderColor: 'error.main',
                backgroundColor: (theme) => alpha(theme.palette.error.main, 0.08),
              }),
              ...((!!error || !!uploadError) && {
                borderColor: 'error.main',
                backgroundColor: (theme) => alpha(theme.palette.error.main, 0.08),
              }),
              ...(preview && {
                '&::before': {
                  content: "''",
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  backgroundColor: (theme) => alpha(theme.palette.grey[900], 0.48),
                  borderRadius: '50%',
                  opacity: 0,
                  transition: (theme) =>
                    theme.transitions.create(['opacity'], {
                      duration: theme.transitions.duration.shorter,
                    }),
                },
              }),
            }}
          >
            <input {...getInputProps()} />

            {renderPreview()}

            {preview && !isUploading && (
              <IconButton
                sx={{
                  position: 'absolute',
                  color: 'common.white',
                  opacity: 0,
                  transition: (theme) =>
                    theme.transitions.create(['opacity'], {
                      duration: theme.transitions.duration.shorter,
                    }),
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemove();
                }}
              >
                <Iconify icon="solar:trash-bin-trash-bold" />
              </IconButton>
            )}
          </Box>

          {(!!error || !!uploadError || helperText) && (
            <FormHelperText error={!!error || !!uploadError} sx={{ px: 2, textAlign: 'center' }}>
              {error ? error.message : uploadError || helperText}
            </FormHelperText>
          )}

          <Stack alignItems="center" sx={{ mt: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t('common.allowedFileTypes', {
                defaultValue: 'Allowed file types: *.jpeg, *.jpg, *.png, *.gif',
              })}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t('common.maxFileSize', {
                defaultValue: 'Max file size: 3MB',
                maxSize,
              })}
            </Typography>
          </Stack>
        </div>
      )}
    />
  );
}
