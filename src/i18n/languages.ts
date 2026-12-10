import { getLocales } from 'expo-localization';
import type { Language, TranslationKey } from './translations';

export type LanguageOption = {
  code: Language;
  titleKey: TranslationKey;
  hintKey: TranslationKey;
};

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'nl', titleKey: 'languages.nl', hintKey: 'languages.nlHint' },
  { code: 'en', titleKey: 'languages.en', hintKey: 'languages.enHint' },
  { code: 'de', titleKey: 'languages.de', hintKey: 'languages.deHint' },
  { code: 'fr', titleKey: 'languages.fr', hintKey: 'languages.frHint' },
];

export const SUPPORTED_LANGUAGES: Language[] = LANGUAGE_OPTIONS.map((option) => option.code);

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (SUPPORTED_LANGUAGES as string[]).includes(value);
}

/**
 * Starttaal op basis van de apparaattaal. Nederlands start in het Nederlands;
 * elke andere taal valt terug op Engels. Een eerdere handmatige keuze heeft
 * voorrang en wordt door de provider uit AsyncStorage geladen.
 */
export function detectLanguage(): Language {
  try {
    const code = getLocales()[0]?.languageCode?.toLowerCase();
    return code === 'nl' ? 'nl' : 'en';
  } catch {
    return 'en';
  }
}
