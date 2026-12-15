// In src/locales/mui-locales.ts and mui-dates-locales.ts
import { enUS as dataGridEnUS, viVN as dataGridViVN } from '@mui/x-data-grid/locales';
import { enUS as datePickerEnUS, viVN as datePickerViVN } from '@mui/x-date-pickers/locales';

export const dataGridLocales: Record<string, any> = {
  en: dataGridEnUS.components.MuiDataGrid.defaultProps.localeText,
  vi: dataGridViVN.components.MuiDataGrid.defaultProps.localeText,
};

export const datePickerLocales: Record<string, any> = {
  en: datePickerEnUS.components.MuiLocalizationProvider.defaultProps.localeText,
  vi: datePickerViVN.components.MuiLocalizationProvider.defaultProps.localeText,
};
