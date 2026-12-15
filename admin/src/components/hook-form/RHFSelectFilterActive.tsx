import { Icon } from '@iconify/react';
import type { TextFieldProps } from '@mui/material';
import {
  Autocomplete,
  Box,
  Checkbox,
  Chip,
  CircularProgress,
  Skeleton,
  TextField,
  Typography,
  debounce,
} from '@mui/material';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

// ----------------------------------------------------------------------

interface Option {
  id: string;
  name: string;
  description?: string;
}

interface RHFSelectFilterActiveProps extends Omit<TextFieldProps, 'name'> {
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
}

/**
 * Multi-select Autocomplete component integrated with React Hook Form
 * Supports infinite scrolling, search, and maintains selection state
 */
export default function RHFSelectFilterActive({
  name,
  label,
  placeholder,
  helperText,
  options = [],
  getOptions,
  isLoading = false,
  externalError = null,
  pagination = { currentPage: 1, totalPage: 1, totalRow: 0 },
  ...other
}: RHFSelectFilterActiveProps) {
  const { control, setValue, watch } = useFormContext();
  const valueIds = watch(name) || [];

  // Local state for search and auto-complete
  const [inputValue, setInputValue] = useState('');
  const [open, setOpen] = useState(false);
  const [displayOptions, setDisplayOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedValues, setSelectedValues] = useState<Option[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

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
    setDisplayOptions(options);
    if (pagination) {
      setHasMore(pagination.currentPage < pagination.totalPage);
    }
    setLoading(isLoading);
  }, [options, pagination, isLoading]);

  // Find and set the selectedValues when the form value changes or options are loaded
  useEffect(() => {
    if (valueIds?.length > 0 && options.length > 0) {
      const matchingValues = options.filter((option) => valueIds.includes(option.id));

      // Only update if there's a change
      const needsUpdate =
        matchingValues.length !== selectedValues.length ||
        // Check if this value exists in selectedValues and has the same ID
        matchingValues.some(
          (val, index) => !selectedValues[index] || selectedValues[index].id !== val.id
        );

      if (needsUpdate) {
        setSelectedValues(matchingValues);
      }
    } else if (!valueIds?.length) {
      setSelectedValues([]);
    }
  }, [valueIds, options]);

  // Debounced search function
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setSearchTerm(term);
      setPage(1);
      if (getOptions) {
        getOptions(1, 20, term);
      }
    }, 500),
    []
  );

  // Handle input change for search - only trigger search on typing, not selection
  const handleInputChange = useCallback(
    (event: React.SyntheticEvent, newInputValue: string, reason: string) => {
      setInputValue(newInputValue);

      // Don't trigger search if the change was from selecting an option
      if (reason !== 'reset' && reason !== 'selectOption') {
        debouncedSearch(newInputValue);
      }
    },
    [debouncedSearch]
  );

  // Add clear button handler
  const handleClearSearch = useCallback(() => {
    setInputValue('');
    setSearchTerm('');
    if (getOptions) {
      getOptions(1, 20);
    }
  }, [getOptions]);

  // Handle infinite scrolling
  const handleScroll = useCallback(
    (event: React.UIEvent<HTMLUListElement>) => {
      const listbox = event.currentTarget;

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

  // Custom listbox component with loading indicators
  const CustomListbox = (props: React.HTMLAttributes<HTMLElement>) => (
    <div>
      <ul {...props} />
      {hasMore && page > 1 && loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 1 }}>
          <CircularProgress size={24} />
        </Box>
      )}
      {loadingPlaceholders}
    </div>
  );

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error: fieldError } }) => (
        <>
          <Autocomplete
            id={name}
            multiple
            options={displayOptions}
            loading={loading}
            open={open}
            onOpen={() => setOpen(true)}
            onClose={() => {
              setOpen(false);
              // Do not reset inputValue when closing dropdown
              // This preserves the search term for the user
            }}
            getOptionLabel={(option) => option.name || ''}
            isOptionEqualToValue={(option, value) => option.id === value?.id}
            value={selectedValues}
            onChange={(event, newValue) => {
              setSelectedValues(newValue);
              setValue(
                name,
                newValue.map((item) => item.id),
                { shouldValidate: true }
              );
            }}
            inputValue={inputValue}
            onInputChange={handleInputChange}
            noOptionsText={noOptionsText}
            loadingText="Loading more options..."
            filterOptions={(x) => x} // Disable client-side filtering since we do server-side filtering
            clearOnBlur={false} // Prevent clearing input on blur
            selectOnFocus={false} // Don't select all text on focus
            slots={{
              listbox: CustomListbox,
            }}
            slotProps={{
              listbox: {
                ref: listboxRef,
                onScroll: handleScroll,
                style: { maxHeight: '220px', overflow: 'auto' },
                'aria-label': 'Options list',
              },
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label={label}
                placeholder={
                  selectedValues.length > 0 ? `${selectedValues.length} selected` : placeholder
                }
                error={!!fieldError}
                helperText={fieldError ? fieldError?.message : helperText}
                {...other}
                slotProps={{
                  input: {
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {loading ? <CircularProgress color="inherit" size={20} /> : null}
                        {inputValue && (
                          <Icon
                            icon="mdi:close-circle"
                            style={{ cursor: 'pointer', marginRight: 4 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearSearch();
                            }}
                          />
                        )}
                        {selectedValues.length > 0 && !loading && (
                          <Chip
                            size="small"
                            label={`${selectedValues.length}`}
                            color="primary"
                            sx={{ mr: 1 }}
                          />
                        )}
                        {params.InputProps?.endAdornment}
                      </>
                    ),
                  },
                }}
              />
            )}
            renderTags={(tagValue, getTagProps) =>
              tagValue.map((option, index) => (
                <Chip
                  label={option.name}
                  {...getTagProps({ index })}
                  key={option.id}
                  size="small"
                />
              ))
            }
            renderOption={(props, option) => (
              <li {...props} key={option.id} style={{ display: 'flex', alignItems: 'center' }}>
                <Checkbox
                  sx={{ mr: 1 }}
                  checked={selectedValues.some((val) => val.id === option.id)}
                />
                <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <Typography variant="body1">{option.name}</Typography>
                  {option.description && (
                    <Typography variant="caption" color="text.secondary">
                      {option.description}
                    </Typography>
                  )}
                </Box>
              </li>
            )}
          />

          {externalError && !fieldError && (
            <Typography color="error" variant="caption" sx={{ mt: 0.5, display: 'block' }}>
              <Icon
                icon="mdi:alert-circle-outline"
                style={{ marginRight: 4, verticalAlign: 'middle' }}
              />
              {externalError}
            </Typography>
          )}

          {hasMore && !open && (
            <Typography
              variant="caption"
              sx={{ mt: 0.5, display: 'block', color: 'text.secondary' }}
            >
              {pagination.totalRow} options available. Open to search or scroll for more.
            </Typography>
          )}
        </>
      )}
    />
  );
}
