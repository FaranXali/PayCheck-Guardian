import type { RegionalLanguage, UserPreferences } from '../types/safety';

const STORAGE_KEY = 'paycheck_guardian_preferences_v1';

const VALID_LANGUAGES = new Set<RegionalLanguage>(['hi', 'kn', 'ta', 'te']);

export const DEFAULT_PREFERENCES: UserPreferences = {
  preferredLanguage: null,
  onboardingComplete: false,
  trustedContactName: '',
  trustedContactPhone: '',
};

export function isValidRegionalLanguage(value: unknown): value is RegionalLanguage {
  return typeof value === 'string' && VALID_LANGUAGES.has(value as RegionalLanguage);
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    const preferredLanguage = isValidRegionalLanguage(parsed.preferredLanguage)
      ? parsed.preferredLanguage
      : null;

    return {
      preferredLanguage,
      onboardingComplete: Boolean(parsed.onboardingComplete && preferredLanguage),
      trustedContactName:
        typeof parsed.trustedContactName === 'string' ? parsed.trustedContactName : '',
      trustedContactPhone:
        typeof parsed.trustedContactPhone === 'string' ? parsed.trustedContactPhone : '',
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: UserPreferences): UserPreferences {
  const normalized: UserPreferences = {
    preferredLanguage: isValidRegionalLanguage(prefs.preferredLanguage)
      ? prefs.preferredLanguage
      : null,
    onboardingComplete: Boolean(prefs.onboardingComplete && prefs.preferredLanguage),
    trustedContactName: prefs.trustedContactName.trim(),
    trustedContactPhone: prefs.trustedContactPhone.trim(),
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors in restricted browser modes; in-memory state still updates.
  }

  return normalized;
}

export function resetPreferences(): UserPreferences {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
  return { ...DEFAULT_PREFERENCES };
}
