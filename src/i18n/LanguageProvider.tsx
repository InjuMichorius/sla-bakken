import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { detectLanguage, isLanguage } from './languages';
import { Language, STRINGS, TranslationKey } from './translations';

const STORAGE_KEY = '@sla-bakken/language';

type I18nParams = Record<string, string | number>;

type I18nValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, params?: I18nParams) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

function interpolate(template: string, params?: I18nParams) {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  );
}

export function translateDefaultPlayerName(name: string, language: Language): string {
  const match = name.match(/^(?:Speler|Player|Spieler|Joueur)\s+(\d+)$/i);
  if (match) {
    const n = match[1];
    const template = STRINGS['setup.playerDefault'][language];
    return interpolate(template, { n });
  }
  return name;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(detectLanguage);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (isLanguage(stored)) setLanguageState(stored);
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: I18nParams) => interpolate(STRINGS[key][language], params),
    [language],
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n gebruiken binnen LanguageProvider');
  return ctx;
}