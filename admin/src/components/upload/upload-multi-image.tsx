import { useCallback, useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Controller, useFormContext } from 'react-hook-form';

// @mui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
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

interface UploadMultipleImagesProps {
  name: string;
  disabled?: boolean;
  helperText?: React.ReactNode;
  sx?: any;
  maxSize?: number; // in MB
  maxFiles?: number;
  imageHeight?: number; // height of uploaded image container
  imageWidth?: any; // width of uploaded image container - can be responsive object or simple value
  actionIcon?: React.ReactNode; // Optional icon for action button
  onActionClick?: (fileObj: any, index: number) => void; // Callback for action button
  actionTooltip?: string; // Tooltip for action button
  onChangeFiles?: (files: File[]) => void;
}

export default function UploadMultipleImages({
  name,
  disabled,
  helperText,
  sx,
  maxSize = 3, // Default 3MB
  maxFiles = 5, // Default max 5 files
  imageHeight = 150, // Default height
  imageWidth = { xs: '50%', sm: '33.3333%', md: '25%' }, // Default width
  actionIcon,
  onActionClick,
  actionTooltip,
  onChangeFiles,
}: UploadMultipleImagesProps) {
  const { t } = useTranslation('global');
  const { control, setValue, watch } = useFormContext();

  const imagesValue = watch(name) || [];

  const [files, setFiles] = useState<
    {
      file: File;
      preview: string;
      status: 'uploading' | 'success' | 'error';
      url?: string;
      error?: string;
    }[]
  >([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    // Set files from existing values (URL strings) if they exist
    if (imagesValue.length > 0 && files.length === 0) {
      const initialFiles = imagesValue.map((url: string) => ({
        file: null as any, // No file object for existing URLs
        preview: url,
        status: 'success' as const,
        url,
      }));
      setFiles(initialFiles);
    }
  }, [imagesValue, files.length]);

  // Clean up previews on unmount
  useEffect(
    () => () => {
      files.forEach((fileObj) => {
        if (fileObj.preview && !fileObj.url) {
          URL.revokeObjectURL(fileObj.preview);
        }
      });
    },
    [files]
  );

  // Add an effect to clear validation errors when files are present
  useEffect(() => {
    if (files.length > 0) {
      setUploadError(null);
    }
  }, [files]);

  const handleUpload = useCallback(
    async (file: File) => {
      if (file.size > maxSize * 1024 * 1024) {
        return {
          file,
          preview: URL.createObjectURL(file),
          status: 'error' as const,
          error: t('common.fileTooLarge', {
            defaultValue: `File is too large. Maximum size is ${maxSize}MB.`,
          }),
        };
      }

      try {
        // Upload the image and get the URL
        const imageUrl = await uploadImage(file);
        return {
          file,
          preview: URL.createObjectURL(file),
          status: 'success' as const,
          url: imageUrl,
        };
      } catch (error) {
        console.error(
          t('components.upload.errorUploading', {
            defaultValue: UPLOAD_ERROR_MESSAGES.GENERAL_ERROR,
          }),
          error
        );
        return {
          file,
          preview: URL.createObjectURL(file),
          status: 'error' as const,
          error: t('common.uploadFailed', {
            defaultValue: 'Failed to upload image. Please try again.',
          }),
        };
      }
    },
    [t, maxSize]
  );

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (files.length + acceptedFiles.length > maxFiles) {
        setUploadError(
          t('common.tooManyFiles', {
            defaultValue: `You can upload a maximum of ${maxFiles} files.`,
          })
        );
        return;
      }

      setUploadError(null);

      // Add new files with uploading status
      const newFiles = acceptedFiles.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
        status: 'uploading' as const,
      }));

      setFiles((prevFiles) => [...prevFiles, ...newFiles]);

      // Upload each file and update their status
      const uploadPromises = acceptedFiles.map(async (file, index) => {
        const result = await handleUpload(file);
        setFiles((prevFiles) => {
          const updatedFiles = [...prevFiles];
          const newFileIndex = prevFiles.length - acceptedFiles.length + index;
          updatedFiles[newFileIndex] = result;
          return updatedFiles;
        });
        return result;
      });

      // Wait for all uploads to complete
      const results = await Promise.all(uploadPromises);

      // Update form value with successful uploads
      const allFiles = [...files, ...results];
      const successfulUrls = allFiles
        .filter((fileObj) => fileObj.status === 'success' && fileObj.url)
        .map((fileObj) => fileObj.url);

      setValue(name, successfulUrls, { shouldValidate: true });
    },
    [files, maxFiles, setValue, name, t, handleUpload]
  );

  const handleRemove = useCallback(
    (index: number) => {
      const fileToRemove = files[index];

      // Revoke object URL if it was created locally
      if (fileToRemove.preview && !fileToRemove.url) {
        URL.revokeObjectURL(fileToRemove.preview);
      }

      // Remove file from state
      const newFiles = [...files];
      newFiles.splice(index, 1);
      setFiles(newFiles);

      // Update form value
      const successfulUrls = newFiles
        .filter((fileObj) => fileObj.status === 'success' && fileObj.url)
        .map((fileObj) => fileObj.url);

      setValue(name, successfulUrls, { shouldValidate: true });
    },
    [files, setValue, name]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    multiple: true,
    disabled: disabled || files.length >= maxFiles,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif'],
    },
  });

  const renderUploadPlaceholder = () => (
    <Box
      {...getRootProps()}
      sx={{
        p: 3,
        height: 200,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: (theme) => alpha(theme.palette.grey[500], 0.08),
        border: (theme) => `1px dashed ${alpha(theme.palette.grey[500], 0.2)}`,
        borderRadius: 1,
        cursor: disabled || files.length >= maxFiles ? 'default' : 'pointer',
        '&:hover': {
          ...(!disabled && {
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
        ...(!!uploadError && {
          borderColor: 'error.main',
          backgroundColor: (theme) => alpha(theme.palette.error.main, 0.08),
        }),
      }}
    >
      <input {...getInputProps()} />
      <UploadIllustration sx={{ width: 96, height: 96, mb: 2 }} />
      <Typography variant="body2" sx={{ textAlign: 'center' }}>
        {t('common.dragOrClickToUpload', {
          defaultValue: 'Drag and drop or click to upload images',
        })}
      </Typography>
    </Box>
  );

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <Box sx={{ width: '100%', ...sx }}>
          {files.length === 0 ? (
            renderUploadPlaceholder()
          ) : (
            <Box sx={{ mb: 3 }}>
              {files.length < maxFiles && (
                <div>
                  <Button
                    onClick={() => {
                      // Create a hidden input element and trigger click
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.multiple = true;
                      input.accept = '.jpeg,.jpg,.png,.gif,image/*';
                      input.onchange = (e) => {
                        const selectedFiles = Array.from(
                          (e.target as HTMLInputElement).files || []
                        );
                        onDrop(selectedFiles);
                      };
                      input.click();
                    }}
                    variant="outlined"
                    startIcon={<Iconify icon="solar:add-circle-bold" />}
                    sx={{ mb: 3 }}
                    disabled={disabled}
                  >
                    {t('common.addMoreImages', { defaultValue: 'Add More Images' })}
                  </Button>
                </div>
              )}

              <Box sx={{ display: 'flex', flexWrap: 'wrap', margin: -1 }}>
                {files.map((fileObj, index) => (
                  <Box key={index} sx={{ width: imageWidth, padding: 1 }}>
                    <Card
                      sx={{
                        position: 'relative',
                        height: imageHeight,
                        ...(fileObj.status === 'error' && {
                          borderColor: 'error.main',
                          bgcolor: (theme) => alpha(theme.palette.error.main, 0.08),
                        }),
                      }}
                    >
                      {fileObj.status === 'uploading' ? (
                        <Box
                          sx={{
                            width: 1,
                            height: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <CircularProgress size={32} />
                        </Box>
                      ) : (
                        <>
                          <img
                            alt={fileObj.file?.name || `Image ${index}`}
                            src={fileObj.preview}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                            }}
                          />
                          <IconButton
                            sx={{
                              position: 'absolute',
                              top: 4,
                              right: 4,
                              color: 'common.white',
                              bgcolor: (theme) => alpha(theme.palette.grey[900], 0.72),
                              '&:hover': {
                                bgcolor: (theme) => alpha(theme.palette.grey[900], 0.48),
                              },
                            }}
                            onClick={() => handleRemove(index)}
                          >
                            <Iconify icon="solar:trash-bin-trash-bold" color="orange" />
                          </IconButton>

                          {actionIcon && onActionClick && (
                            <IconButton
                              sx={{
                                position: 'absolute',
                                top: 4,
                                right: 40, // Position to the left of delete button
                                color: 'common.white',
                                bgcolor: (theme) => alpha(theme.palette.grey[900], 0.72),
                                '&:hover': {
                                  bgcolor: (theme) => alpha(theme.palette.grey[900], 0.48),
                                },
                              }}
                              onClick={() => onActionClick(fileObj, index)}
                              title={actionTooltip}
                            >
                              {actionIcon}
                            </IconButton>
                          )}
                        </>
                      )}
                    </Card>
                    {fileObj.status === 'error' && fileObj.error && (
                      <FormHelperText error>{fileObj.error}</FormHelperText>
                    )}
                  </Box>
                ))}
              </Box>
            </Box>
          )}

          {(!!error || !!uploadError || (helperText && files.length === 0)) && (
            <FormHelperText error={!!error || !!uploadError} sx={{ px: 2 }}>
              {error ? error.message : uploadError || helperText}
            </FormHelperText>
          )}

          {/* Always show file format information regardless of error state */}
          <Stack alignItems="center" sx={{ mt: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t('common.allowedFileTypes', {
                defaultValue: 'Accepted formats: *.jpeg, *.jpg, *.png, *.gif',
              })}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t('common.maxFileSize', {
                defaultValue: 'Maximum size: {{maxSize}}MB',
                maxSize,
              })}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t('common.maxFiles', {
                defaultValue: 'Maximum number of files: {{maxFiles}}',
                maxFiles,
              })}
            </Typography>
          </Stack>
        </Box>
      )}
    />
  );
}
