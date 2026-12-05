import type { LanguageCode, LanguageOption, RegionalLanguage } from '../types/safety';
import { en, type TranslationDictionary, type TranslationKey } from './en';
import { hi } from './hi';
import { kn } from './kn';
import { ta } from './ta';
import { te } from './te';

export type { TranslationDictionary, TranslationKey };

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'hi',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    description: 'English + हिन्दी',
  },
  {
    code: 'kn',
    englishName: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    description: 'English + ಕನ್ನಡ',
  },
  {
    code: 'ta',
    englishName: 'Tamil',
    nativeName: 'தமிழ்',
    description: 'English + தமிழ்',
  },
  {
    code: 'te',
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    description: 'English + తెలుగు',
  },
];

export const DICTIONARIES: Record<LanguageCode, TranslationDictionary> = {
  en,
  hi,
  kn,
  ta,
  te,
};

const warnedMissingKeys = new Set<string>();

function interpolate(template: string, params?: Record<string, string>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_match, token: string) => {
    return Object.prototype.hasOwnProperty.call(params, token) ? params[token] : `{${token}}`;
  });
}

export function getLanguageOption(code: RegionalLanguage): LanguageOption {
  const found = LANGUAGE_OPTIONS.find((item) => item.code === code);
  if (!found) {
    throw new Error(`Unsupported regional language code: ${code}`);
  }
  return found;
}

export interface TranslationLookupResult {
  text: string;
  isMissing: boolean;
}

export function lookupTranslation(
  lang: LanguageCode,
  key: TranslationKey,
  params?: Record<string, string>,
  dictionaries: Record<LanguageCode, Partial<TranslationDictionary>> = DICTIONARIES,
): TranslationLookupResult {
  const dict = dictionaries[lang];
  const rawValue = dict?.[key];

  if (typeof rawValue !== 'string' || rawValue.trim().length === 0) {
    const cacheKey = `${lang}:${key}`;
    if (!warnedMissingKeys.has(cacheKey)) {
      warnedMissingKeys.add(cacheKey);
      console.error(
        `[i18n] Missing or empty translation for language="${lang}", key="${String(key)}".`,
      );
    }
    const englishRaw = dictionaries.en[key] ?? String(key);
    return {
      text: `[Translation unavailable in ${lang.toUpperCase()}] ${interpolate(englishRaw, params)}`,
      isMissing: true,
    };
  }

  return {
    text: interpolate(rawValue, params),
    isMissing: false,
  };
}

export interface BilingualText {
  english: string;
  secondary: string;
  secondaryLang: RegionalLanguage;
  isSecondaryMissing: boolean;
}

export function getBilingualText(
  secondaryLang: RegionalLanguage,
  key: TranslationKey,
  params?: Record<string, string>,
  dictionaries: Record<LanguageCode, Partial<TranslationDictionary>> = DICTIONARIES,
): BilingualText {
  const enResult = lookupTranslation('en', key, params, dictionaries);
  const secResult = lookupTranslation(secondaryLang, key, params, dictionaries);
  return {
    english: enResult.text,
    secondary: secResult.text,
    secondaryLang,
    isSecondaryMissing: secResult.isMissing,
  };
}

export function findMissingTranslationKeys(
  dictionaries: Record<LanguageCode, Partial<TranslationDictionary>> = DICTIONARIES,
): Record<RegionalLanguage, TranslationKey[]> {
  const enKeys = Object.keys(en) as TranslationKey[];
  const result: Record<RegionalLanguage, TranslationKey[]> = {
    hi: [],
    kn: [],
    ta: [],
    te: [],
  };

  for (const lang of ['hi', 'kn', 'ta', 'te'] as RegionalLanguage[]) {
    const dict = dictionaries[lang];
    for (const key of enKeys) {
      const value = dict?.[key];
      if (typeof value !== 'string' || value.trim().length === 0) {
        result[lang].push(key);
      }
    }
  }

  return result;
}
