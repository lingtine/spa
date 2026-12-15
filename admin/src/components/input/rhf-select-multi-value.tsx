import { Icon } from '@iconify/react';
import type { TextFieldProps } from '@mui/material';
import {
  Autocomplete,
  Box,
  Checkbox,
  Chip,
  CircularProgress,
  Skeleton,
  Stack,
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

interface RHFSelectMultiValueProps extends Omit<TextFieldProps, 'name'> {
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
  // Add props for standalone usage (outside FormProvider)
  value?: string[];
  onValuesChange?: (value: string[]) => void;
}

export default function RHFSelectMultiValue({
  name,
  label,
  placeholder,
  helperText,
  options = [],
  getOptions,
  isLoading = false,
  externalError = null,
  pagination = { currentPage: 1, totalPage: 1, totalRow: 0 },
  // Standalone mode props
  value: externalValue,
  onValuesChange: externalOnChange,
  ...other
}: RHFSelectMultiValueProps) {
  // Get form context (will be null if not inside a FormProvider)
  const formContext = useFormContext();

  // Determine if we're in standalone mode
  const isStandalone = !formContext;

  // Use form hooks if available, otherwise use props directly
  const { control, setValue, watch } = formContext || {};
  const valueIds = isStandalone ? externalValue || [] : watch?.(name) || [];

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
      setSelectedValues(matchingValues);
    } else if (!valueIds?.length) {
      setSelectedValues([]);
    }
  }, [valueIds, options]);

  // Debounced search function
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

      if (reason !== 'reset' && reason !== 'selectOption') {
        debouncedSearch(newInputValue);
      }
    },
    [debouncedSearch]
  );

  // Handle option selection
  const handleSelectionChange = useCallback(
    (newValue: Option[]) => {
      setSelectedValues(newValue);

      // Use setValue from form context if available, otherwise use props.onChange
      if (!isStandalone && setValue) {
        setValue(
          name,
          newValue.map((item) => item.id),
          { shouldValidate: true }
        );
      } else if (isStandalone && externalOnChange) {
        externalOnChange(newValue.map((item) => item.id));
      }
    },
    [isStandalone, setValue, name, externalOnChange]
  );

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

  // Custom listbox component
  const CustomListbox = (props: React.HTMLAttributes<HTMLElement>) => (
    <div>
      <ul {...props} ref={listboxRef as React.Ref<HTMLUListElement>} onScroll={handleScroll} />
      {hasMore && page > 1 && loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 1 }}>
          <CircularProgress size={24} />
        </Box>
      )}
      {loadingPlaceholders}
    </div>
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

  // Render the autocomplete component with or without form context
  const renderAutocomplete = (controlProps?: any) => (
    <Autocomplete
      id={name}
      multiple
      disableCloseOnSelect
      options={displayOptions}
      loading={loading}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      getOptionLabel={(option) => option.name || ''}
      isOptionEqualToValue={(option, value) => option.id === value?.id}
      value={selectedValues}
      onChange={(event, newValue) => {
        handleSelectionChange(newValue);
      }}
      inputValue={inputValue}
      onInputChange={handleInputChange}
      noOptionsText={noOptionsText}
      loadingText="Loading more options..."
      filterOptions={(x) => x} // Disable client-side filtering
      slots={{
        listbox: CustomListbox,
      }}
      slotProps={{
        listbox: {
          style: { maxHeight: '220px', overflow: 'auto' } as React.CSSProperties,
          'aria-label': 'Options list',
        },
      }}
      renderTags={(tagValue, getTagProps) =>
        tagValue.map((option, index) => (
          <Chip label={option.name} {...getTagProps({ index })} key={option.id} size="small" />
        ))
      }
      renderOption={(props, option) => (
        <li {...props} key={option.id}>
          <Stack direction="row" alignItems="center">
            <Checkbox sx={{ mr: 1 }} checked={selectedValues.some((val) => val.id === option.id)} />
            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              <Typography variant="body1">{option.name}</Typography>
              {option.description && (
                <Typography variant="caption" color="text.secondary">
                  {option.description}
                </Typography>
              )}
            </Box>
          </Stack>
        </li>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={
            selectedValues.length > 0 ? `${selectedValues.length} selected` : placeholder
          }
          error={!!controlProps?.fieldError}
          helperText={controlProps?.fieldError ? controlProps.fieldError?.message : helperText}
          {...other}
          slotProps={{
            input: {
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading ? <CircularProgress color="inherit" size={20} /> : null}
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
    />
  );

  // Add error display for standalone mode
  const renderError = (fieldError?: any) => (
    <>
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
        <Typography variant="caption" sx={{ mt: 0.5, display: 'block', color: 'text.secondary' }}>
          {pagination.totalRow} options available. Open to search or scroll for more.
        </Typography>
      )}
    </>
  );

  // If not in form context, render the component directly
  if (isStandalone) {
    return (
      <>
        {renderAutocomplete()}
        {renderError()}
      </>
    );
  }

  // Otherwise, use Controller from react-hook-form
  return (
    <Controller
      name={name}
      control={control!}
      render={({ field, fieldState: { error: fieldError } }) => (
        <>
          {renderAutocomplete({ field, fieldError })}
          {renderError(fieldError)}
        </>
      )}
    />
  );
}
