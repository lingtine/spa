import { enUS as coreMaterialEnUS, viVN as coreMaterialViVN } from '@mui/material/locale';
import { ThemeProvider, createTheme, useTheme } from '@mui/material/styles';
import { enUS as dataGridEnUS, viVN as dataGridViVN } from '@mui/x-data-grid/locales';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { enUS as datePickerEnUS, viVN as datePickerViVN } from '@mui/x-date-pickers/locales';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { initDayjsLocale, setDayjsLocaleFromI18n } from 'src/locales/dayjs-locales';
import { datePickerLocales } from 'src/locales/mui-locales';

// Map language codes to MUI locale objects
export const muiCoreLocales: Record<string, any> = {
  en: coreMaterialEnUS,
  vi: coreMaterialViVN,
};

export const muiDataGridLocales: Record<string, any> = {
  en: dataGridEnUS,
  vi: dataGridViVN,
};

export const muiDatePickerLocales: Record<string, any> = {
  en: datePickerEnUS,
  vi: datePickerViVN,
};

// Function to get combined MUI locale for a specific language
export const getCombinedMuiLocale = (langCode: string) => {
  const core = muiCoreLocales[langCode] || muiCoreLocales.en;
  const dataGrid = muiDataGridLocales[langCode] || muiDataGridLocales.en;
  const datePicker = muiDatePickerLocales[langCode] || muiDatePickerLocales.en;

  // Combine the locales to create a unified theme
  return { ...core, ...dataGrid, ...datePicker };
};

// Custom hook to get the MUI DataGrid locale text
export const useMuiDataGridLocale = () => {
  const { i18n } = useTranslation();
  const langCode = i18n.language.split('-')[0]; // Extract base language code

  return (
    muiDataGridLocales[langCode]?.components?.MuiDataGrid?.defaultProps?.localeText ||
    muiDataGridLocales.en.components.MuiDataGrid.defaultProps.localeText
  );
};

interface MuiLocalizationProviderProps {
  children: React.ReactNode;
}

export const MuiLocalizationProvider: React.FC<MuiLocalizationProviderProps> = ({ children }) => {
  const { i18n } = useTranslation();
  const outerTheme = useTheme(); // Get existing theme
  const [langCode, setLangCode] = useState(i18n.language.split('-')[0]); // Extract base language code

  // Initialize dayjs locale on component mount
  useEffect(() => {
    initDayjsLocale();

    // Cleanup on unmount
    return () => {
      i18n.off('languageChanged', setDayjsLocaleFromI18n);
    };
  }, []);

  useEffect(() => {
    const handleLanguageChanged = (lng: string) => {
      setLangCode(lng.split('-')[0]); // Extract base language code
      // Dayjs locale change is handled by the event listener in initDayjsLocale
    };

    i18n.on('languageChanged', handleLanguageChanged);

    // Set initial locale
    handleLanguageChanged(i18n.language);

    return () => {
      i18n.off('languageChanged', handleLanguageChanged);
    };
  }, [i18n]);

  // Create a new theme with the appropriate locale
  const theme = createTheme(outerTheme, getCombinedMuiLocale(langCode));

  // Get localization text for the date picker
  const localeText = datePickerLocales[langCode] || datePickerLocales.en;

  return (
    <ThemeProvider theme={theme}>
      <LocalizationProvider dateAdapter={AdapterDayjs} localeText={localeText}>
        {children}
      </LocalizationProvider>
    </ThemeProvider>
  );
};
