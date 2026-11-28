import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { useMemo, useSyncExternalStore } from 'react';

import bn from '@/locales/bn';
import en from '@/locales/en';

export type AppLanguage = 'en' | 'bn';

/** Device language if the app supports it, otherwise English. */
export function deviceLanguage(): AppLanguage {
  return getLocales()[0]?.languageCode === 'bn' ? 'bn' : 'en';
}

// To add a language: create src/locales/<code>.ts typed as `Translation`, register it here.
const i18n = createInstance();
void i18n.init({
  resources: { en: { translation: en }, bn: { translation: bn } },
  lng: deviceLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;

function subscribe(onChange: () => void) {
  i18n.on('languageChanged', onChange);
  return () => i18n.off('languageChanged', onChange);
}

/**
 * Translation function bound to the current language. Components must use this (not `i18n.t`)
 * so they re-render when the language changes.
 */
export function useT() {
  const language = useSyncExternalStore(subscribe, () => i18n.language);
  return useMemo(() => i18n.getFixedT(language), [language]);
}
