// import { Icon } from '@iconify/react';
// import {
//   Box,
//   Button,
//   FormControl,
//   FormHelperText,
//   FormLabel,
//   IconButton,
//   MenuItem,
//   Paper,
//   Select,
//   Stack,
//   TextField,
//   Typography,
// } from '@mui/material';
// import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
// import { useTranslation } from 'src/locale';

// interface TimeRange {
//   from: string;
//   to: string;
// }

// interface DaySchedule {
//   day: string;
//   times: TimeRange[];
//   id?: string;
// }

// interface RHFOpenTimesScheduleProps {
//   name: string;
//   label: string;
//   helperText?: string;
//   disabled?: boolean;
// }

// const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// export default function RHFOpenTimesSchedule({
//   name,
//   label,
//   helperText,
//   disabled = false,
// }: RHFOpenTimesScheduleProps) {
//   const { t } = useTranslation();
//   const { control, formState, setValue, watch } = useFormContext();
//   const { fields, append, remove } = useFieldArray({
//     control,
//     name,
//   });

//   const scheduleValues = watch(name) || [];
//   const error = formState.errors[name];
//   const errorMessage = error?.message as string;

//   const addDay = () => {
//     // Find first day not already in the schedule
//     const usedDays = fields.map(
//       (field, index) => scheduleValues[index]?.day || (field as unknown as DaySchedule).day
//     );
//     const availableDay = DAYS_OF_WEEK.find((day) => !usedDays.includes(day));

//     if (availableDay) {
//       append({
//         day: availableDay,
//         times: [{ from: '08:00:00', to: '20:00:00' }],
//       });
//     }
//   };

//   const handleAddTimeRange = (dayIndex: number) => {
//     const currentDayData = scheduleValues[dayIndex] || { times: [] };
//     const currentTimes = currentDayData.times || [];

//     setValue(`${name}.${dayIndex}.times`, [...currentTimes, { from: '08:00:00', to: '20:00:00' }]);
//   };

//   const handleRemoveTimeRange = (dayIndex: number, timeIndex: number) => {
//     const currentDayData = scheduleValues[dayIndex] || { times: [] };
//     const currentTimes = [...(currentDayData.times || [])];

//     if (currentTimes.length > 0) {
//       currentTimes.splice(timeIndex, 1);
//       setValue(`${name}.${dayIndex}.times`, currentTimes);
//     }
//   };

//   return (
//     <FormControl fullWidth error={!!error} disabled={disabled}>
//       <FormLabel
//         sx={{
//           mb: 1,
//           display: 'flex',
//           justifyContent: 'space-between',
//           alignItems: 'center',
//         }}
//       >
//         <Typography variant="subtitle2" component="span">
//           {label}
//         </Typography>
//         <Button
//           size="small"
//           startIcon={<Icon icon="mdi:plus" />}
//           onClick={addDay}
//           disabled={disabled || fields.length >= DAYS_OF_WEEK.length}
//         >
//           {t('shops', 'buttons.addDay', { defaultValue: 'Add Day' })}
//         </Button>
//       </FormLabel>

//       <Stack spacing={2}>
//         {fields.map((field, dayIndex) => {
//           const dayData = scheduleValues[dayIndex] || { day: '', times: [] };

//           return (
//             <Paper key={field.id} variant="outlined" sx={{ p: 2 }}>
//               <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
//                 <Controller
//                   name={`${name}.${dayIndex}.day`}
//                   control={control}
//                   render={({ field: fieldDay }) => (
//                     <Select {...fieldDay} size="small" sx={{ minWidth: 120 }} disabled={disabled}>
//                       {DAYS_OF_WEEK.map((day) => (
//                         <MenuItem key={day} value={day}>
//                           {day}
//                         </MenuItem>
//                       ))}
//                     </Select>
//                   )}
//                 />
//                 <Box sx={{ flex: 1 }} />
//                 <IconButton onClick={() => remove(dayIndex)} size="small" disabled={disabled}>
//                   <Icon icon="mdi:delete" fontSize={20} />
//                 </IconButton>
//               </Box>

//               <Stack spacing={2}>
//                 {(dayData.times || []).map((time: TimeRange, timeIndex: number) => (
//                   <Box
//                     key={timeIndex}
//                     sx={{
//                       display: 'flex',
//                       alignItems: 'center',
//                       gap: 1,
//                     }}
//                   >
//                     <Controller
//                       name={`${name}.${dayIndex}.times.${timeIndex}.from`}
//                       control={control}
//                       render={({ field: fromField, fieldState }) => (
//                         <TextField
//                           {...fromField}
//                           label={t('shops', 'fields.timeFrom', { defaultValue: 'From' })}
//                           size="small"
//                           placeholder="HH:MM:SS"
//                           disabled={disabled}
//                           error={!!fieldState.error}
//                           helperText={fieldState.error?.message}
//                         />
//                       )}
//                     />
//                     <Controller
//                       name={`${name}.${dayIndex}.times.${timeIndex}.to`}
//                       control={control}
//                       render={({ field: toField, fieldState }) => (
//                         <TextField
//                           {...toField}
//                           label={t('shops', 'fields.timeTo', { defaultValue: 'To' })}
//                           size="small"
//                           placeholder="HH:MM:SS"
//                           disabled={disabled}
//                           error={!!fieldState.error}
//                           helperText={fieldState.error?.message}
//                         />
//                       )}
//                     />
//                     {timeIndex > 0 && (
//                       <IconButton
//                         onClick={() => handleRemoveTimeRange(dayIndex, timeIndex)}
//                         size="small"
//                         disabled={disabled}
//                       >
//                         <Icon icon="mdi:delete" fontSize={20} />
//                       </IconButton>
//                     )}
//                   </Box>
//                 ))}
//                 <Button
//                   size="small"
//                   startIcon={<Icon icon="mdi:plus" />}
//                   onClick={() => handleAddTimeRange(dayIndex)}
//                   disabled={disabled}
//                 >
//                   {t('shops', 'buttons.addTimeRange', { defaultValue: 'Add Time Range' })}
//                 </Button>
//               </Stack>
//             </Paper>
//           );
//         })}
//       </Stack>

//       {(!!error || helperText) && (
//         <FormHelperText error={!!error}>{errorMessage || helperText}</FormHelperText>
//       )}

//       {fields.length === 0 && !error && (
//         <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
//           {t('shops', 'messages.noSchedule', {
//             defaultValue: 'No schedule defined. Click "Add Day" to start adding open times.',
//           })}
//         </Typography>
//       )}
//     </FormControl>
//   );
// }

import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  FormControl,
  FormHelperText,
  FormLabel,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs from 'dayjs';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

interface TimeRange {
  from: string;
  to: string;
}

interface DaySchedule {
  day: string;
  times: TimeRange[];
  id?: string;
}

interface RHFOpenTimesScheduleProps {
  name: string;
  label: string;
  helperText?: string;
  disabled?: boolean;
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Parse time string to dayjs object
const parseTime = (timeStr: string) => {
  if (!timeStr) return null;
  return dayjs(`1970-01-01T${timeStr}`);
};

// Format dayjs object to time string
const formatTime = (date: dayjs.Dayjs | null) => {
  if (!date) return '';
  return date.format('HH:mm:00');
};

export default function RHFOpenTimesSchedule({
  name,
  label,
  helperText,
  disabled = false,
}: RHFOpenTimesScheduleProps) {
  const { t } = useTranslation('global');
  const { control, formState, setValue, watch } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name,
  });

  const scheduleValues = watch(name) || [];
  const error = formState.errors[name];
  const errorMessage = error?.message as string;

  const addDay = () => {
    const usedDays = fields.map(
      (field, index) => scheduleValues[index]?.day || (field as unknown as DaySchedule).day
    );
    const availableDay = DAYS_OF_WEEK.find((day) => !usedDays.includes(day));

    if (availableDay) {
      append({
        day: availableDay,
        times: [{ from: '08:00:00', to: '20:00:00' }],
      });
    }
  };

  const handleAddTimeRange = (dayIndex: number) => {
    const currentDayData = scheduleValues[dayIndex] || { times: [] };
    const currentTimes = currentDayData.times || [];

    setValue(`${name}.${dayIndex}.times`, [...currentTimes, { from: '08:00:00', to: '20:00:00' }]);
  };

  const handleRemoveTimeRange = (dayIndex: number, timeIndex: number) => {
    const currentDayData = scheduleValues[dayIndex] || { times: [] };
    const currentTimes = [...(currentDayData.times || [])];

    if (currentTimes.length > 0) {
      currentTimes.splice(timeIndex, 1);
      setValue(`${name}.${dayIndex}.times`, currentTimes);
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <FormControl fullWidth error={!!error} disabled={disabled}>
        {/* <FormLabel
          sx={{
            mb: 1,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography variant="subtitle2" component="span">
            {label}
          </Typography>
          <Button
            size="small"
            startIcon={<Icon icon="mdi:plus" />}
            onClick={addDay}
            disabled={disabled || fields.length >= DAYS_OF_WEEK.length}
          >
            {t('shops', 'buttons.addDay', { defaultValue: 'Add Day' })}
          </Button>
        </FormLabel> */}
        <Box
          sx={{
            mb: 1,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <FormLabel
            sx={{
              // color: 'text.primary',
              // fontSize: '0.875rem',
              fontSize: '13px',
              color: (theme) => theme.palette.grey[500],
              fontWeight: 600,
              cursor: 'default',
            }}
          >
            {label}
          </FormLabel>
          <Button
            size="small"
            startIcon={<Icon icon="mdi:plus" />}
            onClick={addDay}
            disabled={disabled || fields.length >= DAYS_OF_WEEK.length}
            color="primary"
          >
            {t('common.buttons.addDay', { defaultValue: 'Add Day' })}
          </Button>
        </Box>

        <Stack spacing={2}>
          {fields.map((field, dayIndex) => {
            const dayData = scheduleValues[dayIndex] || { day: '', times: [] };

            return (
              <Paper key={field.id} variant="outlined" sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Controller
                    name={`${name}.${dayIndex}.day`}
                    control={control}
                    render={({ field: fieldDay }) => (
                      <Select {...fieldDay} size="small" sx={{ minWidth: 120 }} disabled={disabled}>
                        {DAYS_OF_WEEK.map((day) => (
                          <MenuItem key={day} value={day}>
                            {day}
                          </MenuItem>
                        ))}
                      </Select>
                    )}
                  />
                  <Box sx={{ flex: 1 }} />
                  <IconButton
                    onClick={() => remove(dayIndex)}
                    size="small"
                    disabled={disabled}
                    color="error"
                  >
                    <Icon icon="mdi:delete" fontSize={20} />
                  </IconButton>
                </Box>

                <Stack spacing={2}>
                  {(dayData.times || []).map((time: TimeRange, timeIndex: number) => (
                    <Box
                      key={timeIndex}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      <Controller
                        name={`${name}.${dayIndex}.times.${timeIndex}.from`}
                        control={control}
                        render={({ field: controllerField, fieldState }) => (
                          <TimePicker
                            label={t('common.fields.timeFrom', { defaultValue: 'From' })}
                            value={parseTime(controllerField.value)}
                            onChange={(newValue) => {
                              controllerField.onChange(formatTime(newValue));
                            }}
                            slotProps={{
                              textField: {
                                size: 'small',
                                error: !!fieldState.error,
                                helperText: fieldState.error?.message,
                              },
                            }}
                            ampm={false}
                            disabled={disabled}
                          />
                        )}
                      />
                      <Controller
                        name={`${name}.${dayIndex}.times.${timeIndex}.to`}
                        control={control}
                        render={({ field: controllerField, fieldState }) => (
                          <TimePicker
                            label={t('common.fields.timeTo', { defaultValue: 'To' })}
                            value={parseTime(controllerField.value)}
                            onChange={(newValue) => {
                              controllerField.onChange(formatTime(newValue));
                            }}
                            slotProps={{
                              textField: {
                                size: 'small',
                                error: !!fieldState.error,
                                helperText: fieldState.error?.message,
                              },
                            }}
                            ampm={false}
                            disabled={disabled}
                          />
                        )}
                      />
                      {timeIndex > 0 && (
                        <IconButton
                          onClick={() => handleRemoveTimeRange(dayIndex, timeIndex)}
                          size="small"
                          disabled={disabled}
                        >
                          <Icon icon="mdi:delete" fontSize={20} />
                        </IconButton>
                      )}
                    </Box>
                  ))}
                  <Button
                    size="small"
                    startIcon={<Icon icon="mdi:plus" />}
                    onClick={() => handleAddTimeRange(dayIndex)}
                    disabled={disabled}
                    color="primary"
                  >
                    {t('common.buttons.addTimeRange', { defaultValue: 'Add Time Range' })}
                  </Button>
                </Stack>
              </Paper>
            );
          })}
        </Stack>

        {(!!error || helperText) && (
          <FormHelperText error={!!error}>{errorMessage || helperText}</FormHelperText>
        )}

        {fields.length === 0 && !error && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {t('shops', 'messages.noSchedule', {
              defaultValue: 'No schedule defined. Click "Add Day" to start adding open times.',
            })}
          </Typography>
        )}
      </FormControl>
    </LocalizationProvider>
  );
}
