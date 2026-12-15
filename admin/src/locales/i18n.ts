import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import { localStorageGetItem } from 'src/utils/storage-available';

// ----------------------------------------------------------------------
// Mọi file src/locales/<lng>/<ns>.json tự thành namespace <ns>.
// Thêm namespace cho dự án: tạo vi/<ns>.json + en/<ns>.json, không cần sửa file này.

const files = import.meta.glob<{ default: Record<string, unknown> }>('./*/*.json', {
  eager: true,
});

const resources: Record<string, Record<string, Record<string, unknown>>> = {};

for (const [path, mod] of Object.entries(files)) {
  const [, lng, ns] = path.match(/^\.\/([^/]+)\/([^/]+)\.json$/) ?? [];
  if (!lng || !ns) continue;
  resources[lng] ??= {};
  resources[lng][ns] = mod.default;
}

export const availableLanguages = Object.keys(resources);

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: localStorageGetItem('i18nextLng', 'vi'),
    fallbackLng: 'vi',
    supportedLngs: availableLanguages,
    debug: false,
    ns: Object.keys(resources.vi ?? {}),
    defaultNS: 'translation',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
  });

export default i18n;
