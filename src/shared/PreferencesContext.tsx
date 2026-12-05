import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Language } from '../types/tax';
import { useOptionalSession } from './SessionContext';
import { readAppStorage, writeAppStorage } from './storageAdapter';
import { readStoredLanguageForKey, resolveLanguageStorageKey } from './languagePreferenceUtils';

export interface PreferencesContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  themeMode: 'light' | 'dark';
  toggleTheme: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(undefined);

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { i18n } = useTranslation();
  const session = useOptionalSession();
  const langStorageKey = resolveLanguageStorageKey(
    session?.isAuthenticated ?? false,
    session?.user?.tin ?? ''
  );

  const [languageOverrides, setLanguageOverrides] = useState<Record<string, Language>>({});

  const language: Language =
    languageOverrides[langStorageKey] ?? readStoredLanguageForKey(langStorageKey);

  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    const saved = readAppStorage('sohojkor_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
    void i18n.changeLanguage(language);
  }, [language, i18n]);

  useEffect(() => {
    writeAppStorage('sohojkor_theme', themeMode);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', themeMode === 'dark');
    }
  }, [themeMode]);

  const setLanguage = useCallback(
    (lang: Language) => {
      writeAppStorage(langStorageKey, lang);
      setLanguageOverrides((prev) => ({ ...prev, [langStorageKey]: lang }));
    },
    [langStorageKey]
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      language,
      setLanguage,
      themeMode,
      toggleTheme: () => setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light')),
    }),
    [language, setLanguage, themeMode]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return context;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOptionalPreferences(): PreferencesContextValue | undefined {
  return useContext(PreferencesContext);
}
