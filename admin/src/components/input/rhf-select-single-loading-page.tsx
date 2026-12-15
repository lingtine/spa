import type { TextFieldProps, Theme } from '@mui/material';
import {
  Autocomplete,
  Avatar,
  Box,
  CircularProgress,
  FormControl,
  FormHelperText,
  FormLabel,
  Skeleton,
  TextField,
  Typography,
  alpha,
  debounce,
} from '@mui/material';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { getImageServer } from 'src/utils/format-url-image';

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
  options: Option[];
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
}

export default function RHFSelectSingleLoadingPage({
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
  ...other
}: RHFSelectSingleLoadingPageProps) {
  const { control, setValue, watch } = useFormContext();
  const valueId = watch(name);

  // Local state for search and auto-complete
  const [inputValue, setInputValue] = useState('');
  const [open, setOpen] = useState(false);
  const [displayOptions, setDisplayOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedValue, setSelectedValue] = useState<Option | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Ref for scroll position preservation
  const scrollPositionRef = useRef<number>(0);

  // Ref for infinite scrolling
  const listboxRef = useRef<HTMLUListElement>(null);

  // Load initial options when component mounts
  useEffect(() => {
    if (getOptions) {
      getOptions(1, 20);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update options when external options change
  useEffect(() => {
    // Preserve existing options when loading more (pagination > 1)
    if (pagination.currentPage > 1 && displayOptions.length > 0) {
      // Filter out duplicates when merging
      const existingIds = new Set(displayOptions.map((opt) => opt.id));
      const newOptions = options.filter((opt) => !existingIds.has(opt.id));

      setDisplayOptions((prev) => [...prev, ...newOptions]);
    } else {
      setDisplayOptions(options);
    }

    if (pagination) {
      setHasMore(pagination.currentPage < pagination.totalPage);
    }
    setLoading(isLoading);

    // Restore scroll position after data is loaded
    if (listboxRef.current && pagination.currentPage > 1) {
      setTimeout(() => {
        if (listboxRef.current) {
          listboxRef.current.scrollTop = scrollPositionRef.current;
        }
      }, 10);
    }
  }, [options, pagination, isLoading]);

  // Find and set the selectedValue when the form value changes or options are loaded
  useEffect(() => {
    if (valueId && options.length > 0) {
      const matchingValue = options.find((option) => option.id === valueId);
      setSelectedValue(matchingValue || null);
    } else if (!valueId) {
      setSelectedValue(null);
    }
  }, [valueId, options]);

  // Debounced search function with 1400ms delay
  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setSearchTerm(term);
      setPage(1);
      if (getOptions) {
        getOptions(1, 20, term);
      }
    }, 1400),
    [getOptions]
  );

  // Handle input change for search - only trigger search on typing, not selection
  const handleInputChange = useCallback(
    (event: React.SyntheticEvent, newInputValue: string, reason: string) => {
      // Only update inputValue if the user is actually typing (reason is 'input')
      // This prevents the inputValue from being set on 'reset' (init/selection)
      if (reason === 'input') {
        setInputValue(newInputValue);
        debouncedSearch(newInputValue);
      }
    },
    [debouncedSearch]
  );

  // Handle infinite scrolling
  const handleScroll = useCallback(
    (event: React.UIEvent<HTMLUListElement>) => {
      const listbox = event.currentTarget;

      // Save the current scroll position for restoration after loading
      scrollPositionRef.current = listbox.scrollTop;

      if (
        !loading &&
        hasMore &&
        listbox.scrollTop + listbox.clientHeight >= listbox.scrollHeight - 100 &&
        getOptions
      ) {
        const nextPage = page + 1;
        setLoading(true);
        setPage(nextPage);
        getOptions(nextPage, 20, searchTerm);
      }
    },
    [loading, hasMore, page, getOptions, searchTerm]
  );

  // Custom listbox component - fixed to avoid shadow naming issues
  const CustomListboxComponent = useMemo(
    () =>
      function ListboxComponent(props: React.HTMLAttributes<HTMLElement>) {
        return (
          <div>
            <ul
              {...props}
              ref={listboxRef as React.Ref<HTMLUListElement>}
              onScroll={handleScroll}
              style={{
                padding: '8px 0',
                ...props.style,
              }}
            />
            {hasMore && page > 1 && loading && (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 1 }}>
                <CircularProgress size={24} />
              </Box>
            )}
            {loadingPlaceholders}
          </div>
        );
      },
    [handleScroll, hasMore, loading, page]
  );

  // No options message based on loading state and search term
  const noOptionsText = useMemo(() => {
    if (loading && page === 1) return 'Loading options...';
    if (searchTerm) return `No options found for "${searchTerm}"`;
    return 'No options available';
  }, [loading, page, searchTerm]);

  // Generate placeholder loading skeletons
  const loadingPlaceholders = useMemo(() => {
    if (!loading || page > 1) return null;

    return (
      <Box sx={{ p: 1 }}>
        {[...Array(3)].map((_, index) => (
          <Skeleton key={index} height={40} sx={{ my: 0.5 }} />
        ))}
      </Box>
    );
  }, [loading, page]);

  // Get appropriate image URL for an option
  const getOptionImage = (option: Option): string | undefined => {
    if (option.image) return getImageServer(option.image);
    if (option.logo) return getImageServer(option.logo);
    return undefined;
  };

  // Default option rendering with image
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

  // Custom selected value rendering that appears in the TextField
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

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error: fieldError } }) => {
        const error = fieldError || externalError;

        return (
          <FormControl fullWidth error={!!error} disabled={disabled}>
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
                  // color: 'black',
                  fontSize: '13px',
                  color: (theme) => theme.palette.grey[500],
                  ...labelSx,
                }}
              >
                {label}
              </FormLabel>
            )}

            <Autocomplete
              id={name}
              options={displayOptions}
              loading={loading}
              open={open}
              onOpen={() => setOpen(true)}
              onClose={() => setOpen(false)}
              getOptionLabel={(option) => option[optionLabelKey] || ''}
              isOptionEqualToValue={(option, value) => option.id === value?.id}
              value={selectedValue}
              onChange={(event, newValue) => {
                setSelectedValue(newValue);
                if (newValue) {
                  onChangeCustom?.(newValue);
                }
                setValue(name, newValue?.id || '', { shouldValidate: true });
                // Clear the text input after selection to show adornment
                setInputValue('');
              }}
              inputValue={inputValue}
              onInputChange={handleInputChange}
              noOptionsText={noOptionsText}
              loadingText="Loading more options..."
              filterOptions={(x) => x} // Disable client-side filtering
              slots={{
                listbox: CustomListboxComponent,
              }}
              slotProps={{
                listbox: {
                  style: { maxHeight: '220px', overflow: 'auto' } as React.CSSProperties,
                  'aria-label': 'Options list',
                },
                paper: {
                  sx: {
                    mt: 0.5,
                    '& .MuiAutocomplete-listbox': {
                      py: 1,
                    },
                  },
                },
              }}
              renderOption={(props, option) => (
                <li
                  {...props}
                  key={option.id}
                  style={{
                    ...props.style,
                    padding: '8px 16px',
                    cursor: 'pointer',
                  }}
                >
                  {renderOption ? renderOption(option) : defaultRenderOption(option)}
                </li>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder={placeholder}
                  error={!!error}
                  InputProps={{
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
                    '& .MuiAutocomplete-option': {
                      cursor: 'pointer',
                      '&:hover': {
                        bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.05),
                      },
                    },
                    // Each option styling
                    '& .MuiAutocomplete-listbox .MuiAutocomplete-option': {
                      cursor: 'pointer',
                      padding: '8px 16px',
                      '&:hover': {
                        bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.05),
                      },
                      '&.Mui-focused': {
                        bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.15),
                      },
                    },
                    // For the selected input value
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
                '& .MuiAutocomplete-listbox': {
                  '& .MuiAutocomplete-option': {
                    cursor: 'pointer',
                    '&:hover': {
                      bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.05),
                    },
                    '&.Mui-focused': {
                      bgcolor: (theme: Theme) => alpha(theme.palette.primary.main, 0.15),
                    },
                  },
                },
              }}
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
