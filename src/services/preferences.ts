import type {
  RegionalLanguage,
  TrustedContact,
  UserPreferences,
} from '../types/safety';

const STORAGE_KEY = 'paycheck_guardian_preferences_v1';
export const MAX_TRUSTED_CONTACTS = 3;

const VALID_LANGUAGES = new Set<RegionalLanguage>(['hi', 'kn', 'ta', 'te']);

export function createEmptyContacts(): TrustedContact[] {
  return Array.from({ length: MAX_TRUSTED_CONTACTS }, () => ({
    name: '',
    phone: '',
  }));
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  preferredLanguage: null,
  onboardingComplete: false,
  trustedContacts: createEmptyContacts(),
  autoNotifyFamilyOnStop: false,
};

export function isValidRegionalLanguage(value: unknown): value is RegionalLanguage {
  return typeof value === 'string' && VALID_LANGUAGES.has(value as RegionalLanguage);
}

function normalizeContacts(rawContacts: unknown): TrustedContact[] {
  const result = createEmptyContacts();
  if (!Array.isArray(rawContacts)) return result;

  for (let i = 0; i < MAX_TRUSTED_CONTACTS; i++) {
    const item = rawContacts[i];
    if (typeof item === 'object' && item !== null) {
      const record = item as { name?: unknown; phone?: unknown };
      result[i] = {
        name: typeof record.name === 'string' ? record.name.trim() : '',
        phone: typeof record.phone === 'string' ? record.phone.trim() : '',
      };
    }
  }
  return result;
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_PREFERENCES,
        trustedContacts: createEmptyContacts(),
      };
    }

    const parsed = JSON.parse(raw) as Partial<UserPreferences> & {
      trustedContactName?: unknown;
      trustedContactPhone?: unknown;
    };

    const preferredLanguage = isValidRegionalLanguage(parsed.preferredLanguage)
      ? parsed.preferredLanguage
      : null;

    let trustedContacts = normalizeContacts(parsed.trustedContacts);

    // Migrate legacy single trusted contact fields cleanly if present.
    const legacyName =
      typeof parsed.trustedContactName === 'string'
        ? parsed.trustedContactName.trim()
        : '';
    const legacyPhone =
      typeof parsed.trustedContactPhone === 'string'
        ? parsed.trustedContactPhone.trim()
        : '';

    if (
      (legacyName || legacyPhone) &&
      trustedContacts.every((c) => !c.name && !c.phone)
    ) {
      trustedContacts[0] = { name: legacyName, phone: legacyPhone };
    }

    return {
      preferredLanguage,
      onboardingComplete: Boolean(parsed.onboardingComplete && preferredLanguage),
      trustedContacts,
      autoNotifyFamilyOnStop: Boolean(parsed.autoNotifyFamilyOnStop),
    };
  } catch {
    return {
      ...DEFAULT_PREFERENCES,
      trustedContacts: createEmptyContacts(),
    };
  }
}

export function savePreferences(prefs: UserPreferences): UserPreferences {
  const normalized: UserPreferences = {
    preferredLanguage: isValidRegionalLanguage(prefs.preferredLanguage)
      ? prefs.preferredLanguage
      : null,
    onboardingComplete: Boolean(prefs.onboardingComplete && prefs.preferredLanguage),
    trustedContacts: normalizeContacts(prefs.trustedContacts),
    autoNotifyFamilyOnStop: Boolean(prefs.autoNotifyFamilyOnStop),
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
  return {
    ...DEFAULT_PREFERENCES,
    trustedContacts: createEmptyContacts(),
  };
}
