import { Icon } from '@iconify/react/dist/iconify.js';
import type { PaperProps, TextFieldProps, Theme } from '@mui/material';
import {
  Autocomplete,
  Avatar,
  Box,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormHelperText,
  FormLabel,
  IconButton,
  Paper,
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

// New filter-related interfaces
interface FilterOption {
  label: string;
  value: string | number | boolean;
  checked?: boolean;
  icon?: React.ReactNode;
}

interface FilterGroup {
  name: string;
  label: string;
  options: FilterOption[];
  allowMultiple?: boolean;
  showSelectAll?: boolean;
}

interface RHFSelectAdvancedLoadingPageProps extends Omit<TextFieldProps, 'name'> {
  name: string;
  label?: string;
  placeholder?: string;
  helperText?: React.ReactNode;
  options: Option[];
  getOptions?: (
    page: number,
    limit: number,
    search?: string,
    filters?: Record<string, any>
  ) => Promise<void>;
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
  // New filter-related props
  filterGroups?: FilterGroup[];
  onFiltersChange?: (filters: Record<string, any>) => void;
  defaultFilters?: Record<string, any>;
  showFilterSection?: boolean;
  // Edit mode props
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

export default function RHFSelectAdvancedLoadingPage({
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
  filterGroups,
  onFiltersChange,
  defaultFilters,
  showFilterSection,
  // Edit mode
  mode,
  onEditClick,
  onCancelEdit,
  displayModeProps = {},
  defaultOption,
  ...other
}: RHFSelectAdvancedLoadingPageProps) {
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

  // New filter state management
  const [activeFilters, setActiveFilters] = useState<Record<string, any>>(defaultFilters || {});

  // Edit mode
  const [isEditMode, setIsEditMode] = useState(false);

  // Ref for scroll position preservation
  const scrollPositionRef = useRef<number>(0);

  // Ref for infinite scrolling
  const listboxRef = useRef<HTMLUListElement>(null);

  // Load initial options when component mounts
  useEffect(() => {
    if (getOptions) {
      getOptions(1, 20, '', activeFilters);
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
  }, [options, pagination, isLoading, displayOptions]);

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
  const debouncedSearch = useMemo(
    () =>
      debounce((term: string) => {
        setSearchTerm(term);
        setPage(1);
        if (getOptions) {
          getOptions(1, 20, term, activeFilters);
        }
      }, 1400),
    [getOptions, activeFilters]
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
        getOptions(nextPage, 20, searchTerm, activeFilters);
      }
    },
    [loading, hasMore, page, getOptions, searchTerm, activeFilters]
  );

  // Handle edit mode toggle
  const handleEditClick = useCallback(() => {
    setIsEditMode(true);
    setValue(name, null, { shouldValidate: false });
    setSelectedValue(null);
    setOpen(true);

    onEditClick?.();
  }, [onEditClick, setValue, name]);

  // Determine display data
  const displayData = useMemo(() => {
    if (defaultOption && !isEditMode) {
      return defaultOption;
    }
    return null;
  }, [defaultOption, isEditMode]);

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

  // Custom listbox component - fixed to avoid shadow naming issues
  const CustomListboxComponent = useMemo(
    () =>
      function ListboxComponent(props: React.HTMLAttributes<HTMLElement>) {
        return (
          <div>
            {/* <ul
              {...props}
              ref={listboxRef as React.Ref<HTMLUListElement>}
              onScroll={handleScroll}
              style={{
                padding: '8px 0',
                ...props.style,
              }}
            /> */}
            <ul
              {...Object.fromEntries(Object.entries(props).filter(([key]) => key !== 'ownerState'))}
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
    [handleScroll, hasMore, loading, page, loadingPlaceholders]
  );

  // No options message based on loading state and search term
  const noOptionsText = useMemo(() => {
    if (loading && page === 1) return 'Loading options...';
    if (searchTerm) return `No options found for "${searchTerm}"`;
    return 'No options available';
  }, [loading, page, searchTerm]);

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
        <Typography variant="body2" noWrap>
          {option[optionLabelKey] || ''}
        </Typography>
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
      <Typography noWrap variant="body2">
        {option[optionLabelKey]}
      </Typography>
    </Box>
  );

  // Filter change handler
  const handleFilterChange = useCallback(
    (groupName: string, value: any) => {
      const newFilters = { ...activeFilters, [groupName]: value };
      setActiveFilters(newFilters);
      onFiltersChange?.(newFilters);

      // Reset pagination and trigger new search
      setPage(1);
      setDisplayOptions([]); // Clear existing options when filters change
      if (getOptions) {
        getOptions(1, 20, searchTerm, newFilters);
      }
    },
    [activeFilters, onFiltersChange, getOptions, searchTerm]
  );

  // Filter Section Component
  const FilterSection = () => {
    if (!filterGroups || filterGroups.length === 0 || showFilterSection === false) {
      return null;
    }

    return (
      <Box
        onClick={(event) => event.stopPropagation()}
        sx={{
          p: 1,
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'grey.50',
        }}
      >
        {filterGroups.map((group, index) => (
          <Box key={group.name}>
            <FilterGroupComponent
              group={group}
              value={activeFilters[group.name]}
              onChange={(value) => handleFilterChange(group.name, value)}
            />
            {index < filterGroups.length - 1 && <Divider sx={{ my: 0.5 }} />}
          </Box>
        ))}
      </Box>
    );
  };

  // Individual Filter Group Component
  const FilterGroupComponent = ({
    group,
    value,
    onChange,
  }: {
    group: FilterGroup;
    value: any;
    onChange: (value: any) => void;
  }) => {
    const handleOptionClick = (optionValue: any, event?: React.MouseEvent) => {
      if (event) {
        event.stopPropagation();
        event.preventDefault();
      }

      if (group.allowMultiple) {
        const currentArray = Array.isArray(value) ? value : [];
        const newValue = currentArray.includes(optionValue)
          ? currentArray.filter((v) => v !== optionValue)
          : [...currentArray, optionValue];
        onChange(newValue);
      } else {
        onChange(value === optionValue ? null : optionValue);
      }
    };

    return (
      <Box sx={{ mb: 0.5 }}>
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            mb: 0.5,
            fontWeight: 600,
            color: 'text.primary',
          }}
        >
          {group.label}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            overflow: 'auto',
            overflowY: 'hidden',
            height: 28,
            flexBasis: 'auto',
            flexGrow: 0,
            flexShrink: 0,
            whiteSpace: 'nowrap',
            scrollbarWidth: 'thin',
            msOverflowStyle: 'none',
            pb: 0,
            '&::-webkit-scrollbar': {
              height: 3,
            },
            '&::-webkit-scrollbar-thumb': {
              bgcolor: 'rgba(0,0,0,0.1)',
              borderRadius: 3,
            },
            gap: 0.5,
          }}
        >
          {group.options.map((option) => {
            const isSelected = group.allowMultiple
              ? Array.isArray(value) && value.includes(option.value)
              : value === option.value;

            return (
              <Chip
                key={String(option.value)}
                icon={option.icon ? (option.icon as React.ReactElement) : undefined}
                label={option.label}
                clickable
                size="small"
                onClick={(event) => {
                  event.stopPropagation();
                  handleOptionClick(option.value, event);
                }}
                onMouseDown={(event) => {
                  event.stopPropagation();
                  event.preventDefault();
                }}
                color={isSelected ? 'primary' : 'default'}
                variant={isSelected ? 'filled' : 'outlined'}
                sx={{
                  height: 24,
                  '& .MuiChip-label': {
                    fontWeight: isSelected ? 500 : 400,
                    fontSize: '0.7rem',
                    px: 0.5,
                  },
                  '& .MuiChip-icon': {
                    fontSize: '0.7rem',
                    ml: 0.5,
                  },
                  flexShrink: 0,
                  my: 0,
                }}
              />
            );
          })}
        </Box>
      </Box>
    );
  };

  // Custom Paper component for Autocomplete that includes the FilterSection
  // const CustomPaper = (props: PaperProps) => {
  //   const showFilters = filterGroups && filterGroups.length > 0 && showFilterSection !== false;

  //   return (
  //     <Paper {...props}>
  //       {showFilters && <FilterSection />}
  //       {props.children}
  //     </Paper>
  //   );
  // };
  const CustomPaper = (props: PaperProps) => {
    const showFilters = filterGroups && filterGroups.length > 0 && showFilterSection !== false;

    return (
      <Paper
        {...props}
        onClick={(e) => {
          e.stopPropagation();
          if (props.onClick) props.onClick(e);
        }}
        onMouseDown={(e) => {
          // Prevent blur when clicking inside the paper
          e.preventDefault();
          e.stopPropagation();

          if (props.onMouseDown) props.onMouseDown(e);
        }}
      >
        {showFilters && <FilterSection />}
        {props.children}
      </Paper>
    );
  };

  // Conditional rendering
  if (displayData && !isEditMode && mode === 'edit') {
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
                    fontSize: '13px',
                    color: (theme) => theme.palette.grey[500],
                    ...labelSx,
                  }}
                >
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
                  fontWeight: 400,
                  lineHeight: 1.43,
                  '& .MuiFormLabel-asterisk': {
                    color: 'error.main',
                  },
                  // color: 'text.primary',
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
              onClose={(event, reason) => {
                if (reason === 'escape' || reason === 'selectOption' || reason === 'blur') {
                  setOpen(false);
                }
              }}
              onBlurCapture={() => {
                if (isEditMode && defaultOption && !selectedValue && mode === 'edit' && !valueId) {
                  setIsEditMode(false);
                  setSelectedValue(null);
                  setValue(name, defaultOption?.id || '', { shouldValidate: false });
                }
              }}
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
                paper: CustomPaper,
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
                  // InputProps={{
                  //   ...params.InputProps,
                  //   startAdornment:
                  //     selectedValue && !inputValue
                  //       ? renderSelected
                  //         ? renderSelected(selectedValue)
                  //         : defaultRenderSelected(selectedValue)
                  //       : null,
                  //   endAdornment: (
                  //     <>
                  //       {loading ? <CircularProgress color="inherit" size={20} /> : null}
                  //       {params.InputProps.endAdornment}
                  //     </>
                  //   ),
                  // }}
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

interface OptionDisplayModeProps {
  option: Option;
  onEditClick: () => void;
  disabled?: boolean;
  optionLabelKey?: string;
  showImage?: boolean;
  showAddress?: boolean;
  customDisplayRender?: (option: Option) => React.ReactNode;
}

const OptionDisplayMode = ({
  option,
  onEditClick,
  disabled,
  optionLabelKey = 'name',
  showImage = true,
  showAddress = true,
  customDisplayRender,
}: OptionDisplayModeProps) => {
  // Get appropriate image URL for the option
  const getOptionImage = (optionData: Option): string | undefined => {
    if (optionData.image) return getImageServer(optionData.image);
    if (optionData.logo) return getImageServer(optionData.logo);
    return undefined;
  };

  // Custom render function
  if (customDisplayRender) {
    return (
      <Box
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
          p: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: disabled ? 'default' : 'pointer',
          transition: 'all 0.2s ease-in-out',
          '&:hover': {
            borderColor: 'primary.main',
            backgroundColor: 'action.hover',
          },
          '&:focus': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: '2px',
          },
        }}
        onClick={disabled ? undefined : onEditClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onEditClick();
          }
        }}
        tabIndex={disabled ? -1 : 0}
        role="button"
        aria-label={`Edit option: ${option[optionLabelKey] || option.id}`}
      >
        {customDisplayRender(option)}
        <IconButton
          size="small"
          disabled={disabled}
          sx={{
            opacity: 0.7,
            '&:hover': { opacity: 1 },
          }}
          aria-label="Edit option"
        >
          <Icon icon="mdi:pencil" fontSize="small" />
        </IconButton>
      </Box>
    );
  }

  // Default render
  return (
    <Box
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
        px: 2,
        py: 0.5,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: disabled ? 'default' : 'pointer',
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          borderColor: 'primary.main',
          backgroundColor: 'action.hover',
        },
        '&:focus': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: '2px',
        },
      }}
      onClick={disabled ? undefined : onEditClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEditClick();
        }
      }}
      tabIndex={disabled ? -1 : 0}
      role="button"
      aria-label={`Edit option: ${option[optionLabelKey] || option.id}`}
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
            {(option[optionLabelKey] || option.id).charAt(0).toUpperCase()}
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
      <IconButton
        size="small"
        disabled={disabled}
        sx={{
          opacity: 0.7,
          '&:hover': { opacity: 1 },
        }}
        aria-label="Edit option"
      >
        <Icon icon="mdi:pencil" fontSize="small" />
      </IconButton>
    </Box>
  );
};
