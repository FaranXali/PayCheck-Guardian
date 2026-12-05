import { describe, expect, it, vi } from 'vitest';
import {
  DICTIONARIES,
  findMissingTranslationKeys,
  getBilingualText,
  lookupTranslation,
} from './index';
import { en, type TranslationKey } from './en';
import type { RegionalLanguage } from '../types/safety';

function extractPlaceholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

describe('Translation dictionaries', () => {
  it('has complete non-empty translations for Hindi, Kannada, Tamil, and Telugu', () => {
    const missing = findMissingTranslationKeys();
    expect(missing.hi).toEqual([]);
    expect(missing.kn).toEqual([]);
    expect(missing.ta).toEqual([]);
    expect(missing.te).toEqual([]);
  });

  it('preserves all placeholder tokens across every language', () => {
    const enKeys = Object.keys(en) as TranslationKey[];
    const langs: RegionalLanguage[] = ['hi', 'kn', 'ta', 'te'];

    for (const key of enKeys) {
      const expectedTokens = extractPlaceholders(en[key]);
      for (const lang of langs) {
        const actualTokens = extractPlaceholders(DICTIONARIES[lang][key]);
        expect(actualTokens, `Placeholder mismatch for ${lang}.${key}`).toEqual(
          expectedTokens,
        );
      }
    }
  });

  it('never uses "SAFE" as a verdict label', () => {
    expect(en.verdictNoFlagsTitle.toUpperCase()).not.toContain('SAFE');
    expect(en.verdictNoFlagsSummary.toUpperCase()).not.toContain('SAFE');
  });

  it('flags missing translations visibly instead of silently falling back to English', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const partialDicts = {
      ...DICTIONARIES,
      kn: {
        ...DICTIONARIES.kn,
        verdictStopTitle: '',
      },
    };

    const result = lookupTranslation('kn', 'verdictStopTitle', undefined, partialDicts);
    expect(result.isMissing).toBe(true);
    expect(result.text).toContain('[Translation unavailable in KN]');
    expect(consoleSpy).toHaveBeenCalled();

    const bilingual = getBilingualText('kn', 'verdictStopTitle', undefined, partialDicts);
    expect(bilingual.isSecondaryMissing).toBe(true);
    expect(bilingual.english).toBe(en.verdictStopTitle);

    consoleSpy.mockRestore();
  });
});
