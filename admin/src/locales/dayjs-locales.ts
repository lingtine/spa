/**
 * Dayjs locales utility for automatic locale configuration based on the current i18n language.
 * This file handles the import and configuration of dayjs locales for date formatting.
 */

import dayjs from 'dayjs';
import i18n from './i18n';

// Import dayjs locales
import 'dayjs/locale/en';
import 'dayjs/locale/vi';

/**
 * Maps i18n language codes to dayjs locale codes.
 * Some i18n language codes might need specific mappings to dayjs locale codes.
 */
const i18nToDayjsLocaleMap: Record<string, string> = {
  en: 'en', // English
  vi: 'vi', // Vietnamese
  // Add more mappings as needed
};

/**
 * Gets the dayjs locale code from the i18n language code.
 * @param langCode - The i18n language code (e.g., 'en', 'vi')
 * @returns The corresponding dayjs locale code
 */
export const getDayjsLocale = (langCode: string): string => {
  // Extract base language code (e.g., 'en-US' -> 'en')
  const baseCode = langCode.split('-')[0].toLowerCase();

  // Return mapped locale or fallback to the base code
  return i18nToDayjsLocaleMap[baseCode] || baseCode;
};

/**
 * Sets the dayjs locale based on the current i18n language.
 * This function should be called whenever the i18n language changes.
 */
export const setDayjsLocaleFromI18n = (): void => {
  const langCode = i18n.language;
  const dayjsLocale = getDayjsLocale(langCode);

  // Set the dayjs global locale
  dayjs.locale(dayjsLocale);
};

/**
 * Initializes dayjs locale based on the current i18n language.
 * This should be called during application initialization.
 */
export const initDayjsLocale = (): void => {
  // Set initial locale
  setDayjsLocaleFromI18n();

  // Listen for language changes
  i18n.on('languageChanged', setDayjsLocaleFromI18n);
};

// Export dayjs instance for convenience
export default dayjs;
