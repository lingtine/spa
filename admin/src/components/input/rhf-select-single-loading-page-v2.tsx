import { Icon } from '@iconify/react/dist/iconify.js';
import type { TextFieldProps, Theme } from '@mui/material';
import {
  Autocomplete,
  Avatar,
  Box,
  CircularProgress,
  FormControl,
  FormHelperText,
  FormLabel,
  IconButton,
  TextField,
  Typography,
  alpha,
  debounce,
} from '@mui/material';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { getImageServer } from 'src/utils/format-url-image';

// ----------------------------------------------------------------------
// Types
// ----------------------------------------------------------------------

interface Option {
  id: string;
  name?: string;
  image?: string;
  logo?: string;
  [key: string]: any;
}

interface RHFSelectSingleLoadingPageProps extends Omit<TextFieldProps, 'name'> {
  name: string;
  label?: string;
  placeholder?: string;
  helperText?: React.ReactNode;
  options?: Option[];
  getOptions?: (page: number, limit: number, search?: string) => Promise<void>;
  isLoading?: boolean;
  externalError?: string | null;
  pagination?: {
    currentPage: number;
    totalPage: number;
    totalRow: number;
  };
  renderOption?: (option: Option) => React.ReactNode;
  renderSelected?: (option: Option) => React.ReactNode;
  optionLabelKey?: string;
  disabled?: boolean;
  required?: boolean;
  labelSx?: object;
  onChangeCustom?: (option: Option) => void;
  mode?: 'edit';
  onEditClick?: () => void;
  onCancelEdit?: () => void;
  defaultOption?: Option;
  displayModeProps?: {
    showImage?: boolean;
    showAddress?: boolean;
    customDisplayRender?: (option: Option) => React.ReactNode;
  };
}

// ----------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------

const getOptionImage = (opt: Option): string | undefined => {
  if (opt.image) return getImageServer(opt.image);
  if (opt.logo) return getImageServer(opt.logo);
  return undefined;
};

const SCROLL_THRESHOLD = 100;

// ----------------------------------------------------------------------
// Main component
// ----------------------------------------------------------------------

export default function RHFSelectSingleLoadingPageV2({
  name,
  label,
  placeholder,
  helperText,
  options = [],
  getOptions,
  isLoading = false,
  externalError = null,
  pagination = { currentPage: 1, totalPage: 1, totalRow: 0 },
  renderOption,
  renderSelected,
  optionLabelKey = 'name',
  disabled = false,
  required = false,
  labelSx,
  onChangeCustom,
  mode,
  onEditClick,
  onCancelEdit,
  displayModeProps = {},
  defaultOption,
  ...other
}: RHFSelectSingleLoadingPageProps) {
  const { control, setValue, watch } = useFormContext();
  const { t } = useTranslation('global');
  const valueId = watch(name);

  // ------------------------------------------------------------------
  // Cache — useRef to avoid re-renders on cache updates
  // ------------------------------------------------------------------
  const cacheRef = useRef<Map<string, Option>>(new Map());

  const seedCache = useCallback((opts: Option[]) => {
    opts.forEach((o) => {
      if (o.id) cacheRef.current.set(o.id, o);
    });
  }, []);

  // ------------------------------------------------------------------
  // Local state
  // ------------------------------------------------------------------
  const [inputValue, setInputValue] = useState('');
  const [open, setOpen] = useState(false);
  const [displayOptions, setDisplayOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedValue, setSelectedValue] = useState<Option | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);

  // Refs
  const boxRef = useRef<HTMLDivElement>(null);
  const scrollPositionRef = useRef<number>(0);
  const listboxRef = useRef<HTMLUListElement>(null);
  const debouncedSearchRef = useRef<ReturnType<typeof debounce> | null>(null);

  // ------------------------------------------------------------------
  // Seed defaultOption into cache on mount / change
  // ------------------------------------------------------------------
  useEffect(() => {
    if (defaultOption) {
      seedCache([defaultOption]);
    }
  }, [defaultOption, seedCache]);

  // ------------------------------------------------------------------
  // Initial load
  // ------------------------------------------------------------------
  useEffect(() => {
    if (getOptions) getOptions(1, 20);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------------
  // Merge options from server + seed cache (FIX: no stale displayOptions)
  // ------------------------------------------------------------------
  useEffect(() => {
    if (pagination.currentPage > 1) {
      setDisplayOptions((prev) => {
        const existingIds = new Set(prev.map((o) => o.id));
        const newOpts = options.filter((o) => !existingIds.has(o.id));
        const merged = [...prev, ...newOpts];
        seedCache(newOpts);
        return merged;
      });
    } else {
      setDisplayOptions(options);
      seedCache(options);
    }

    setHasMore(pagination.currentPage < pagination.totalPage);
    setLoading(isLoading);

    // Restore scroll position after page load
    if (listboxRef.current && pagination.currentPage > 1) {
      const savedPos = scrollPositionRef.current;
      setTimeout(() => {
        if (listboxRef.current) listboxRef.current.scrollTop = savedPos;
      }, 10);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options, pagination, isLoading]);

  // ------------------------------------------------------------------
  // Sync selectedValue from valueId (FIX: use cache as fallback)
  // ------------------------------------------------------------------
  useEffect(() => {
    if (!valueId) {
      setSelectedValue(null);
      return;
    }
    // Try displayOptions first, then cache
    const fromOptions = displayOptions.find((o) => o.id === valueId);
    if (fromOptions) {
      setSelectedValue(fromOptions);
      return;
    }
    const fromCache = cacheRef.current.get(valueId);
    if (fromCache) {
      setSelectedValue(fromCache);
      return;
    }
    // Keep current selectedValue if it matches (avoid clearing during search)
    if (selectedValue?.id !== valueId) {
      setSelectedValue(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueId, displayOptions]);

  // ------------------------------------------------------------------
  // Debounced search (FIX: cleanup on unmount)
  // ------------------------------------------------------------------
  const debouncedSearch = useMemo(() => {
    // Cancel previous debounce if getOptions changed
    debouncedSearchRef.current?.clear();

    const fn = debounce((term: string) => {
      setSearchTerm(term);
      setPage(1);
      if (getOptions) getOptions(1, 20, term);
    }, 1400);

    debouncedSearchRef.current = fn;
    return fn;
  }, [getOptions]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      debouncedSearchRef.current?.clear();
    };
  }, []);

  // ------------------------------------------------------------------
  // Handlers
  // ------------------------------------------------------------------

  const handleInputChange = useCallback(
    (_: React.SyntheticEvent, newInputValue: string, reason: string) => {
      if (reason === 'input') {
        setInputValue(newInputValue);
        debouncedSearch(newInputValue);
      }
    },
    [debouncedSearch]
  );

  const handleScroll = useCallback(
    (event: React.UIEvent<HTMLUListElement>) => {
      const listbox = event.currentTarget;
      scrollPositionRef.current = listbox.scrollTop;

      const nearBottom =
        listbox.scrollTop + listbox.clientHeight >= listbox.scrollHeight - SCROLL_THRESHOLD;

      if (!loading && hasMore && nearBottom && getOptions) {
        const nextPage = page + 1;
        setLoading(true);
        setPage(nextPage);
        getOptions(nextPage, 20, searchTerm);
      }
    },
    [loading, hasMore, page, getOptions, searchTerm]
  );

  const handleEditClick = useCallback(() => {
    setIsEditMode(true);
    setValue(name, null, { shouldValidate: false });
    setSelectedValue(null);
    setOpen(true);
    onEditClick?.();
  }, [onEditClick, setValue, name]);

  // FIX: onBlur properly restores defaultOption including selectedValue
  const handleBlurCapture = useCallback(() => {
    if (isEditMode && defaultOption && !selectedValue && mode === 'edit' && !valueId) {
      setIsEditMode(false);
      setSelectedValue(defaultOption);
      setValue(name, defaultOption.id || '', { shouldValidate: false });
    }
  }, [isEditMode, defaultOption, selectedValue, mode, valueId, setValue, name]);

  // ------------------------------------------------------------------
  // Display data for edit mode — only when defaultOption has a real id
  // ------------------------------------------------------------------
  const displayData = useMemo(() => {
    if (defaultOption?.id && !isEditMode) return defaultOption;
    return null;
  }, [defaultOption, isEditMode]);

  // ------------------------------------------------------------------
  // Stable listbox component (FIX: use context pattern to avoid remount)
  // ------------------------------------------------------------------
  const scrollHandlerRef = useRef(handleScroll);
  scrollHandlerRef.current = handleScroll;

  const loadingStateRef = useRef({ hasMore, loading, page });
  loadingStateRef.current = { hasMore, loading, page };

  // Stable component — never recreated
  const StableListboxComponent = useMemo(
    () =>
      function ListboxComponent(
        props: React.HTMLAttributes<HTMLElement> & { ownerState?: unknown }
      ) {
        const { ownerState, ...rest } = props;
        return (
          <ul
            {...rest}
            ref={listboxRef as React.Ref<HTMLUListElement>}
            onScroll={(e) => scrollHandlerRef.current(e as any)}
            style={{ padding: '8px 0', ...props.style }}
          />
        );
      },
    [] // empty deps — never recreated
  );

  // ------------------------------------------------------------------
  // Text helpers
  // ------------------------------------------------------------------
  const noOptionsText = useMemo(() => {
    if (loading && page === 1) return t('common.loading');
    if (searchTerm) return t('common.noResultsFor', { search: searchTerm });
    return t('common.noOptions');
  }, [loading, page, searchTerm, t]);

  // ------------------------------------------------------------------
  // Render helpers
  // ------------------------------------------------------------------
  const defaultRenderOption = (option: Option) => (
    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
      <Avatar
        src={getOptionImage(option)}
        alt={option[optionLabelKey] || ''}
        sx={{
          width: 32,
          height: 32,
          mr: 1.5,
          bgcolor: 'primary.lighter',
          color: 'primary.main',
          fontSize: 16,
        }}
      >
        {(option[optionLabelKey] || '').charAt(0).toUpperCase()}
      </Avatar>
      <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Typography variant="body2">{option[optionLabelKey] || ''}</Typography>
        {option.address && (
          <Typography variant="caption" color="text.secondary" noWrap>
            {option.address}
          </Typography>
        )}
      </Box>
    </Box>
  );

  const defaultRenderSelected = (option: Option) => (
    <Box sx={{ display: 'flex', alignItems: 'center' }}>
      <Avatar
        src={getOptionImage(option)}
        alt={option[optionLabelKey] || ''}
        sx={{
          width: 28,
          height: 28,
          mr: 1,
          bgcolor: 'primary.lighter',
          color: 'primary.main',
          fontSize: 14,
        }}
      >
        {(option[optionLabelKey] || '').charAt(0).toUpperCase()}
      </Avatar>
      <Typography variant="body2">{option[optionLabelKey]}</Typography>
    </Box>
  );

  // ------------------------------------------------------------------
  // Shared label styles
  // ------------------------------------------------------------------
  const labelStyles = {
    mb: 0.5,
    fontWeight: 500,
    '& .MuiFormLabel-asterisk': { color: 'error.main' },
    fontSize: '13px',
    color: (theme: Theme) => theme.palette.grey[500],
    ...labelSx,
  };

  // ------------------------------------------------------------------
  // Edit mode display
  // ------------------------------------------------------------------
  if (displayData && !isEditMode && mode === 'edit') {
    return (
      <Controller
        name={name}
        control={control}
        render={({ fieldState: { error: fieldError } }) => {
          const error = fieldError || externalError;
          return (
            <FormControl fullWidth error={!!error} disabled={disabled}>
              {label && (
                <FormLabel htmlFor={name} required={required} error={!!error} sx={labelStyles}>
                  {label}
                </FormLabel>
              )}
              <OptionDisplayMode
                option={displayData}
                onEditClick={handleEditClick}
                disabled={disabled}
                optionLabelKey={optionLabelKey}
                showImage={displayModeProps.showImage}
                showAddress={displayModeProps.showAddress}
                customDisplayRender={displayModeProps.customDisplayRender}
              />
              {(!!error || helperText) && (
                <FormHelperText error={!!error}>
                  {error ? (typeof error === 'string' ? error : error.message) : helperText}
                </FormHelperText>
              )}
            </FormControl>
          );
        }}
      />
    );
  }

  // ------------------------------------------------------------------
  // Normal autocomplete mode
  // ------------------------------------------------------------------
  return (
    <Controller
      name={name}
      control={control}
      render={({ fieldState: { error: fieldError } }) => {
        const error = fieldError || externalError;

        return (
          <FormControl fullWidth error={!!error} disabled={disabled}>
            {label && (
              <FormLabel htmlFor={name} required={required} error={!!error} sx={labelStyles}>
                {label}
              </FormLabel>
            )}
            <Autocomplete
              id={name}
              options={displayOptions}
              loading={loading}
              ref={boxRef as React.Ref<HTMLDivElement>}
              open={open}
              onBlurCapture={handleBlurCapture}
              onOpen={() => setOpen(true)}
              onClose={() => setOpen(false)}
              getOptionLabel={(option) => option[optionLabelKey] || ''}
              isOptionEqualToValue={(option, value) => option.id === value?.id}
              value={selectedValue}
              onChange={(_, newValue) => {
                if (newValue) seedCache([newValue]);
                setSelectedValue(newValue);
                if (newValue) onChangeCustom?.(newValue);
                setValue(name, newValue?.id || '', { shouldValidate: true });
                setInputValue('');
              }}
              inputValue={inputValue}
              onInputChange={handleInputChange}
              noOptionsText={noOptionsText}
              loadingText={t('common.loadingMore')}
              filterOptions={(x) => x}
              slots={{ listbox: StableListboxComponent }}
              slotProps={{
                listbox: {
                  style: { maxHeight: '220px', overflow: 'auto' } as React.CSSProperties,
                  'aria-label': 'Options list',
                },
                paper: {
                  sx: {
                    mt: 0.5,
                    '& .MuiAutocomplete-listbox': { py: 1 },
                  },
                },
              }}
              renderOption={(props, option) => (
                <li
                  {...props}
                  key={option.id}
                  style={{ ...props.style, padding: '8px 16px', cursor: 'pointer' }}
                >
                  {renderOption ? renderOption(option) : defaultRenderOption(option)}
                </li>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder={placeholder}
                  error={!!error}
                  autoFocus
                  slotProps={{
                    input: {
                      ...params.InputProps,
                      startAdornment:
                        selectedValue && !inputValue
                          ? renderSelected
                            ? renderSelected(selectedValue)
                            : defaultRenderSelected(selectedValue)
                          : null,
                      endAdornment: (
                        <>
                          {loading ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    },
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      height: selectedValue ? 'auto' : 42,
                      minHeight: 42,
                      borderRadius: 1,
                      '&.Mui-focused': {
                        boxShadow: (theme: Theme) => `0 0 0 2px ${theme.palette.primary.main}15`,
                      },
                    },
                    '& .MuiInputBase-input': {
                      pl: selectedValue ? 0 : undefined,
                    },
                    '& .MuiInputBase-root': {
                      paddingTop: selectedValue ? '4px' : undefined,
                      paddingBottom: selectedValue ? '4px' : undefined,
                      paddingLeft: selectedValue ? '8px' : undefined,
                      '& .MuiInputBase-input': {
                        paddingLeft: selectedValue ? '4px' : undefined,
                      },
                    },
                    ...other.sx,
                  }}
                />
              )}
              disabled={disabled}
              sx={{
                '& .MuiAutocomplete-listbox .MuiAutocomplete-option': {
                  cursor: 'pointer',
                  '&:hover': {
                    bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.05),
                  },
                  '&.Mui-focused': {
                    bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.15),
                  },
                },
              }}
            />

            {loading && hasMore && page > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 0.5 }}>
                <CircularProgress size={20} />
              </Box>
            )}

            {(!!error || helperText) && (
              <FormHelperText error={!!error}>
                {error ? (typeof error === 'string' ? error : error.message) : helperText}
              </FormHelperText>
            )}
          </FormControl>
        );
      }}
    />
  );
}

// ----------------------------------------------------------------------
// OptionDisplayMode (edit mode display)
// ----------------------------------------------------------------------

interface OptionDisplayModeProps {
  option: Option;
  onEditClick: () => void;
  disabled?: boolean;
  optionLabelKey?: string;
  showImage?: boolean;
  showAddress?: boolean;
  customDisplayRender?: (option: Option) => React.ReactNode;
}

const displayBoxSx = (isDisabled?: boolean) => ({
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: 1,
  px: 2,
  py: 0.5,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  cursor: isDisabled ? 'default' : 'pointer',
  transition: 'all 0.2s ease-in-out',
  '&:hover': { borderColor: 'primary.main', backgroundColor: 'action.hover' },
  '&:focus': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '2px' },
});

const OptionDisplayMode = ({
  option,
  onEditClick,
  disabled,
  optionLabelKey = 'name',
  showImage = true,
  showAddress = true,
  customDisplayRender,
}: OptionDisplayModeProps) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onEditClick();
    }
  };

  const ariaLabel = `Edit option: ${option[optionLabelKey] || option.id}`;

  const editButton = (
    <IconButton
      size="small"
      disabled={disabled}
      sx={{ opacity: 0.7, '&:hover': { opacity: 1 } }}
      aria-label="Edit option"
    >
      <Icon icon="mdi:pencil" fontSize="small" />
    </IconButton>
  );

  if (customDisplayRender) {
    return (
      <Box
        sx={{ ...displayBoxSx(disabled), p: 2 }}
        onClick={disabled ? undefined : onEditClick}
        onKeyDown={handleKeyDown}
        tabIndex={disabled ? -1 : 0}
        role="button"
        aria-label={ariaLabel}
      >
        {customDisplayRender(option)}
        {editButton}
      </Box>
    );
  }

  return (
    <Box
      sx={displayBoxSx(disabled)}
      onClick={disabled ? undefined : onEditClick}
      onKeyDown={handleKeyDown}
      tabIndex={disabled ? -1 : 0}
      role="button"
      aria-label={ariaLabel}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1 }}>
        {showImage && (
          <Avatar
            src={getOptionImage(option)}
            alt={option[optionLabelKey] || option.id}
            sx={{
              width: 32,
              height: 32,
              bgcolor: 'primary.lighter',
              color: 'primary.main',
              fontSize: 16,
            }}
          >
            {(option[optionLabelKey] || option.id || '?').charAt(0).toUpperCase()}
          </Avatar>
        )}
        <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <Typography variant="body2" fontWeight={500}>
            {option[optionLabelKey] || option.id}
          </Typography>
          {showAddress && option.address && (
            <Typography variant="caption" color="text.secondary" noWrap>
              {option.address}
            </Typography>
          )}
        </Box>
      </Box>
      {editButton}
    </Box>
  );
};
