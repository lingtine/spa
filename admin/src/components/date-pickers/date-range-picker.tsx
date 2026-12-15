import { Box, Button, Grid, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export interface DateRangePickerProps {
  startDate: Dayjs;
  endDate: Dayjs;
  onDateRangeChange: (startDate: Dayjs, endDate: Dayjs) => void;
}

function DateRangePicker({
  startDate: initialStartDate,
  endDate: initialEndDate,
  onDateRangeChange,
}: DateRangePickerProps) {
  const { t } = useTranslation();
  const [startDate, setStartDate] = useState<Dayjs>(initialStartDate);
  const [endDate, setEndDate] = useState<Dayjs>(initialEndDate);
  const [error, setError] = useState<string | null>(null);

  const datesChangedRef = useRef(false);

  useEffect(() => {
    if (!initialStartDate.isSame(startDate) && !datesChangedRef.current) {
      setStartDate(initialStartDate);
    }
    if (!initialEndDate.isSame(endDate) && !datesChangedRef.current) {
      setEndDate(initialEndDate);
    }
    datesChangedRef.current = false;
  }, [initialStartDate, initialEndDate, startDate, endDate]);

  const validateDateRange = useCallback(
    (start: Dayjs, end: Dayjs) => {
      if (start.isAfter(end)) {
        setError(
          t('dashboard.report.dateRange.error.startAfterEnd') ||
            'Start date cannot be after end date'
        );
        return false;
      }
      setError(null);
      return true;
    },
    [t]
  );

  const handleStartDateChange = useCallback(
    (date: Dayjs | null) => {
      if (!date) return;
      datesChangedRef.current = true;
      setStartDate(date);
      validateDateRange(date, endDate);
    },
    [endDate, validateDateRange]
  );

  const handleEndDateChange = useCallback(
    (date: Dayjs | null) => {
      if (!date) return;
      datesChangedRef.current = true;
      setEndDate(date);
      validateDateRange(startDate, date);
    },
    [startDate, validateDateRange]
  );

  const handleDatePickerBlur = useCallback(() => {
    if (datesChangedRef.current) {
      validateDateRange(startDate, endDate);
    }
  }, [startDate, endDate, validateDateRange]);

  const handleApply = useCallback(() => {
    if (!error && validateDateRange(startDate, endDate)) {
      onDateRangeChange(startDate, endDate);
    }
  }, [error, startDate, endDate, validateDateRange, onDateRangeChange]);

  const handlePresetRange = useCallback(
    (days: number) => {
      const end = dayjs();
      const start = end.subtract(days, 'day');

      datesChangedRef.current = true;
      setStartDate(start);
      setEndDate(end);
      setError(null);

      onDateRangeChange(start, end);
    },
    [onDateRangeChange]
  );

  return (
    <Box width="100%">
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 5, md: 4, lg: 2.5 }}>
            <DatePicker
              label={t('dashboard.report.dateRange.startDate')}
              value={startDate}
              onChange={handleStartDateChange}
              slotProps={{
                textField: {
                  fullWidth: true,
                  size: 'small',
                  error: !!error,
                  onBlur: handleDatePickerBlur,
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 5, md: 4, lg: 2.5 }}>
            <DatePicker
              label={t('dashboard.report.dateRange.endDate')}
              value={endDate}
              onChange={handleEndDateChange}
              slotProps={{
                textField: {
                  fullWidth: true,
                  size: 'small',
                  error: !!error,
                  onBlur: handleDatePickerBlur,
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 2, md: 2, lg: 2 }}>
            <Button
              variant="contained"
              onClick={handleApply}
              disabled={!!error}
              fullWidth
              sx={{
                height: '38px',
                transition: 'all 0.3s ease',
                '&:not(:disabled):hover': { transform: 'translateY(-2px)' },
              }}
            >
              {t('dashboard.report.dateRange.apply')}
            </Button>
          </Grid>

          <Grid size={{ xs: 4, sm: 4, md: 3, lg: 1.5 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => handlePresetRange(7)}
              fullWidth
              sx={{ height: '38px', transition: 'all 0.2s ease', '&:hover': { transform: 'translateY(-2px)' } }}
            >
              {t('dashboard.report.dateRange.last7Days')}
            </Button>
          </Grid>

          <Grid size={{ xs: 4, sm: 4, md: 3, lg: 1.5 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => handlePresetRange(30)}
              fullWidth
              sx={{ height: '38px', transition: 'all 0.2s ease', '&:hover': { transform: 'translateY(-2px)' } }}
            >
              {t('dashboard.report.dateRange.last30Days')}
            </Button>
          </Grid>

          <Grid size={{ xs: 4, sm: 4, md: 3, lg: 1.5 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => handlePresetRange(90)}
              fullWidth
              sx={{ height: '38px', transition: 'all 0.2s ease', '&:hover': { transform: 'translateY(-2px)' } }}
            >
              {t('dashboard.report.dateRange.last90Days')}
            </Button>
          </Grid>
        </Grid>
      </LocalizationProvider>

      {error && (
        <Typography color="error" variant="caption" sx={{ display: 'block', mt: 1 }}>
          {error}
        </Typography>
      )}
    </Box>
  );
}

export default memo(DateRangePicker);
