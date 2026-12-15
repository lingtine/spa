import { useCallback, useEffect, useState, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { Controller, useFormContext } from 'react-hook-form';

// @mui
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import FormHelperText from '@mui/material/FormHelperText';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import { alpha, useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';

// assets
import { UploadIllustration } from 'src/assets/illustrations';

// hooks
import { useTranslation } from 'react-i18next';

// components
import { Iconify } from 'src/components/iconify';

// services
import { getImageServer } from 'src/utils/format-url-image';
import { UPLOAD_ERROR_MESSAGES, uploadImage } from './upload-service';
import { useSnackbar } from '../snackbar';

// ----------------------------------------------------------------------

interface UploadSingleImageProps {
  name: string;
  disabled?: boolean;
  helperText?: React.ReactNode;
  sx?: any;
  maxSize?: number; // in MB
  label?: React.ReactNode;
  imageUrl?: string;
  showPasteImageCard?: boolean;
  /** Blurred reference image behind the empty dropzone (e.g. shooting guide). */
  guideBackdropSrc?: string;
}

export default function UploadSingleImage({
  name,
  disabled,
  helperText,
  sx,
  maxSize = 3, // Default 3MB
  label,
  imageUrl,
  showPasteImageCard = false,
  guideBackdropSrc,
}: UploadSingleImageProps) {
  const { t } = useTranslation();
  const { control, setValue, watch } = useFormContext();

  const imageValue = watch(name);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    // If uploading, show blob preview
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setPreview(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }
    // If form value is a string and not a blob, show server image
    if (imageValue && typeof imageValue === 'string' && !imageValue.startsWith('blob:')) {
      setPreview(imageValue);
    } else if (imageUrl && !preview) {
      setPreview(imageUrl);
    } else if (!imageValue && !file) {
      setPreview(null);
    }
    return undefined;
  }, [imageValue, file, imageUrl]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const uploadedFile = acceptedFiles[0];

      if (uploadedFile) {
        if (uploadedFile.size > maxSize * 1024 * 1024) {
          setUploadError(
            t('common.fileTooLarge', {
              defaultValue: `File is too large. Maximum size is ${maxSize}MB.`,
              maxSize,
            })
          );
          return;
        }

        setFile(uploadedFile);
        setUploadError(null);
        setIsUploading(true);

        try {
          // Upload the image and get the URL
          const uploadedImageUrl = await uploadImage(uploadedFile);

          // Set the URL as the image value
          setValue(name, uploadedImageUrl, { shouldValidate: true });
          setUploadError(null);
          setFile(null); // Clear file so preview uses server image
          setPreview(uploadedImageUrl); // Set preview to server image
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
    [setValue, name, t, maxSize]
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
            position: 'relative',
            width: 1,
            height: 1,
            overflow: 'hidden',
            borderRadius: 1,
          }}
        >
          {guideBackdropSrc && (
            <>
              <Box
                component="img"
                src={guideBackdropSrc}
                alt=""
                aria-hidden
                sx={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center',
                  filter: 'blur(6px)',
                  transform: 'scale(1.04)',
                  transformOrigin: 'center',
                }}
              />
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  bgcolor: (theme) => alpha(theme.palette.common.black, theme.palette.mode === 'dark' ? 0.25 : 0.12),
                }}
              />
            </>
          )}
          <Box
            sx={{
              position: 'relative',
              zIndex: 1,
              width: 1,
              height: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              px: 1,
            }}
          >
            <UploadIllustration
              sx={{
                width: guideBackdropSrc ? 56 : 96,
                height: guideBackdropSrc ? 56 : 96,
                opacity: guideBackdropSrc ? 0.85 : 1,
              }}
            />
            <Typography
              variant="body2"
              sx={{
                textAlign: 'center',
                mt: guideBackdropSrc ? 1 : 2,
                maxWidth: 1,
                px: 0.5,
                fontWeight: guideBackdropSrc ? 600 : 400,
                color: guideBackdropSrc ? 'common.white' : 'text.primary',
                textShadow: guideBackdropSrc
                  ? '0 1px 3px rgba(0,0,0,0.65), 0 0 12px rgba(0,0,0,0.35)'
                  : undefined,
              }}
            >
              {t('common.dragOrClickToUpload', {
                defaultValue: 'Drag and drop or click to upload image',
              })}
            </Typography>
          </Box>
        </Box>
      );
    }

    return (
      <Box
        sx={{
          width: 1,
          height: 1,
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 1,
        }}
      >
        <Box
          component="img"
          src={getImageServer(preview)}
          alt="Preview"
          sx={{
            width: 1,
            height: 1,
            objectFit: 'cover',
          }}
        />
      </Box>
    );
  };

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <div>
          <Card
            {...getRootProps()}
            sx={{
              width: 1,
              aspectRatio: '1 / 1',
              height: 'auto',
              overflow: 'hidden',
              position: 'relative',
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
                  opacity: 0,
                  transition: (theme) =>
                    theme.transitions.create(['opacity'], {
                      duration: theme.transitions.duration.shorter,
                    }),
                },
              }),
              ...sx,
            }}
          >
            <input {...getInputProps()} />

            {renderPreview()}

            {preview && !isUploading && (
              <IconButton
                sx={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  color: 'common.white',
                  bgcolor: (theme) => alpha(theme.palette.grey[900], 0.72),
                  '&:hover': {
                    bgcolor: (theme) => alpha(theme.palette.grey[900], 0.48),
                  },
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemove();
                }}
              >
                <Iconify icon="solar:trash-bin-trash-bold" />
              </IconButton>
            )}
          </Card>

          {(!!error || !!uploadError || helperText) && (
            <FormHelperText error={!!error || !!uploadError} sx={{ px: 2 }}>
              {error ? error.message : uploadError || helperText}
            </FormHelperText>
          )}
          {(!!error || !!uploadError) && (
            <Stack alignItems="center" sx={{ mt: 1, px: 2 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>


                {t('common.allowedFileTypes', {
                  defaultValue: 'Allowed file types: *.jpeg, *.jpg, *.png, *.gif',
                })}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {t('common.maxFileSize', { defaultValue: `Max file size: ${maxSize}MB` })}
              </Typography>
            </Stack>
          )}

          {showPasteImageCard && (
            <PasteImageCard
              preview={preview}
              onChangeFile={(newFile) => {
                onDrop([newFile]);
              }}
            />
          )}
        </div>
      )}
    />
  );
}

function PasteImageCard({
  onChangeFile,
  preview,
}: {
  onChangeFile: (file: File) => void;
  preview: string | null;
}) {
  const theme = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(false);
  const { t } = useTranslation('gara');
  const { enqueueSnackbar } = useSnackbar();

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      e.preventDefault();
      const items = e.clipboardData?.items;
      if (!items?.length) {
        enqueueSnackbar(t('common.onlyImageFilesAllowed'), { variant: 'error' });
        return;
      }
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            onChangeFile(file);
            return;
          }
        }
      }
      enqueueSnackbar(t('common.onlyImageFilesAllowed'), { variant: 'error' });
    },
    [enqueueSnackbar, onChangeFile, t]
  );

  if (preview) {
    return null;
  }

  return (
    <Box
      ref={containerRef}
      tabIndex={0}
      role="group"
      aria-label={t('common.clickAndPasteImage')}
      onPaste={handlePaste}
      onClick={() => containerRef.current?.focus()}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      sx={{
        width: 1,
        minHeight: 88,
        borderRadius: 1.5,
        border: '1px dashed',
        borderColor: focused ? 'primary.main' : 'divider',
        bgcolor: focused ? alpha(theme.palette.primary.main, 0.06) : alpha(theme.palette.grey[500], 0.06),
        boxShadow: focused ? `0 0 0 2px ${alpha(theme.palette.primary.main, 0.25)}` : 'none',
        display: 'flex',
        alignItems: 'center',
        cursor: 'pointer',
        overflow: 'hidden',
        px: 2,
        py: 1.5,
        userSelect: 'none',
        outline: 'none',
        transition: theme.transitions.create(['border-color', 'box-shadow', 'background-color'], {
          duration: theme.transitions.duration.shorter,
        }),
        '&:hover': {
          borderColor: 'primary.light',
          bgcolor: alpha(theme.palette.primary.main, 0.04),
        },
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ width: 1 }}>
        <Box
          sx={{
            flexShrink: 0,
            width: 44,
            height: 44,
            borderRadius: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: alpha(theme.palette.primary.main, 0.12),
            color: 'primary.main',
          }}
        >
          <Iconify icon="solar:copy-bold" width={26} />
        </Box>
        <Stack spacing={0.25} alignItems="flex-start" sx={{ minWidth: 0, textAlign: 'left' }}>
          <Typography variant="body2" fontWeight={600} color="text.primary">
            {t('common.clickAndPasteImage')}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.35 }}>
            {t('common.pasteImageKeyboardHint')}
          </Typography>
        </Stack>
      </Stack>
    </Box>
  );
}
