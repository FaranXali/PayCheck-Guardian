import { useState } from 'react';
import { Check, Languages, RotateCcw, UserCheck } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { BilingualBlock } from '../components/BilingualBlock';
import { createEmptyContacts } from '../services/preferences';
import { LANGUAGE_OPTIONS, lookupTranslation } from '../translations';
import type { RegionalLanguage, TrustedContact, UserPreferences } from '../types/safety';

interface SettingsPageProps {
  preferences: UserPreferences;
  secondaryLang: RegionalLanguage;
  onSave: (updated: UserPreferences) => void;
  onReset: () => void;
  onBack: () => void;
}

export function SettingsPage({
  preferences,
  secondaryLang,
  onSave,
  onReset,
  onBack,
}: SettingsPageProps) {
  const [selectedLang, setSelectedLang] = useState<RegionalLanguage>(secondaryLang);
  const [contacts, setContacts] = useState<TrustedContact[]>(() => {
    const base = createEmptyContacts();
    preferences.trustedContacts.forEach((c, idx) => {
      if (idx < base.length) {
        base[idx] = { name: c.name, phone: c.phone };
      }
    });
    return base;
  });
  const [autoNotify, setAutoNotify] = useState<boolean>(
    preferences.autoNotifyFamilyOnStop,
  );
  const [savedBanner, setSavedBanner] = useState(false);

  const handleContactChange = (
    index: number,
    field: 'name' | 'phone',
    value: string,
  ) => {
    setContacts((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
    setSavedBanner(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      preferredLanguage: selectedLang,
      onboardingComplete: true,
      trustedContacts: contacts,
      autoNotifyFamilyOnStop: autoNotify,
    });
    setSavedBanner(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] pb-12">
      <AppHeader
        secondaryLang={selectedLang}
        showBack
        backLabelKey="backGenericButton"
        onBack={onBack}
        showChangeLanguage={false}
      />

      <main className="mx-auto max-w-xl px-5 pt-6">
        <div className="border-b border-[#DDD8CE] pb-5">
          <BilingualBlock
            textKey="settingsTitle"
            secondaryLang={selectedLang}
            asHeading
            englishClassName="text-2xl font-extrabold text-[#141C18]"
            secondaryClassName="text-lg font-semibold text-[#46524B]"
          />
        </div>

        <form onSubmit={handleSave} className="space-y-6 pt-6">
          <section className="space-y-3 border-b border-[#DDD8CE] pb-6">
            <div className="flex items-center gap-2 text-[#141C18]">
              <Languages className="h-5 w-5 text-[#124734]" strokeWidth={1.75} aria-hidden="true" />
              <h2 className="text-lg font-bold">
                {lookupTranslation('en', 'settingsLanguageSection').text}
              </h2>
            </div>

            <BilingualBlock
              textKey="settingsLanguageHelp"
              secondaryLang={selectedLang}
              englishClassName="text-base text-[#46524B]"
              secondaryClassName="text-sm font-medium text-[#46524B]"
            />

            <div className="inline-flex items-center rounded-[8px] bg-[#E8F1EC] px-3 py-1.5 text-sm font-bold text-[#124734]">
              {lookupTranslation('en', 'englishAlwaysOnBadge').text}
            </div>

            <div className="space-y-2.5 pt-1">
              {LANGUAGE_OPTIONS.map((option) => {
                const active = selectedLang === option.code;
                return (
                  <button
                    key={option.code}
                    type="button"
                    onClick={() => {
                      setSelectedLang(option.code);
                      setSavedBanner(false);
                    }}
                    aria-pressed={active}
                    className={`flex min-h-[68px] w-full items-center justify-between rounded-[8px] px-4 py-3 text-left transition-colors ${
                      active
                        ? 'border-2 border-[#124734] bg-[#E8F1EC]'
                        : 'border border-[#B8B1A3] bg-white hover:bg-[#EFECE4]/60'
                    }`}
                  >
                    <div>
                      <div className="text-xl font-extrabold text-[#141C18]">
                        {option.nativeName}
                      </div>
                      <div className="text-xs font-semibold text-[#46524B]">
                        {option.englishName}
                      </div>
                    </div>
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                        active
                          ? 'border-[#124734] bg-[#124734] text-white'
                          : 'border-[#B8B1A3] bg-white'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-4 border-b border-[#DDD8CE] pb-6">
            <div className="flex items-center gap-2 text-[#141C18]">
              <UserCheck className="h-5 w-5 text-[#124734]" strokeWidth={1.75} aria-hidden="true" />
              <h2 className="text-lg font-bold">
                {lookupTranslation('en', 'settingsTrustedContactSection').text}
              </h2>
            </div>

            <BilingualBlock
              textKey="settingsTrustedContactHelp"
              secondaryLang={selectedLang}
              englishClassName="text-base text-[#46524B]"
              secondaryClassName="text-sm font-medium text-[#46524B]"
            />

            <div className="space-y-5 pt-1">
              {contacts.map((contact, index) => {
                const slotNum = String(index + 1);
                const nameId = `trusted-name-${slotNum}`;
                const phoneId = `trusted-phone-${slotNum}`;
                return (
                  <div
                    key={slotNum}
                    className="space-y-2.5 border-l-2 border-[#DDD8CE] pl-3.5"
                  >
                    <p className="text-sm font-extrabold text-[#124734]">
                      {
                        lookupTranslation('en', 'trustedContactSlotLabel', {
                          number: slotNum,
                        }).text
                      }
                    </p>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={nameId}
                          className="mb-1 block text-xs font-bold text-[#141C18]"
                        >
                          {lookupTranslation('en', 'trustedContactNameLabel').text}
                        </label>
                        <input
                          id={nameId}
                          type="text"
                          value={contact.name}
                          onChange={(e) =>
                            handleContactChange(index, 'name', e.target.value)
                          }
                          placeholder={
                            lookupTranslation('en', 'trustedContactNamePlaceholder').text
                          }
                          className="min-h-[48px] w-full rounded-[8px] border border-[#B8B1A3] bg-white px-3.5 py-2 text-base text-[#141C18] focus:border-[#124734] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={phoneId}
                          className="mb-1 block text-xs font-bold text-[#141C18]"
                        >
                          {lookupTranslation('en', 'trustedContactPhoneLabel').text}
                        </label>
                        <input
                          id={phoneId}
                          type="tel"
                          inputMode="tel"
                          value={contact.phone}
                          onChange={(e) =>
                            handleContactChange(index, 'phone', e.target.value)
                          }
                          placeholder={
                            lookupTranslation('en', 'trustedContactPhonePlaceholder').text
                          }
                          className="min-h-[48px] w-full rounded-[8px] border border-[#B8B1A3] bg-white px-3.5 py-2 text-base text-[#141C18] focus:border-[#124734] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-[8px] border border-[#DDD8CE] bg-white p-3.5">
              <input
                type="checkbox"
                checked={autoNotify}
                onChange={(e) => {
                  setAutoNotify(e.target.checked);
                  setSavedBanner(false);
                }}
                className="mt-1 h-5 w-5 shrink-0 accent-[#124734]"
              />
              <div className="space-y-1">
                <span className="block text-sm font-bold text-[#141C18]">
                  {lookupTranslation('en', 'autoNotifyWhatsAppToggle').text}
                </span>
                <span className="block text-xs text-[#46524B]" lang={selectedLang}>
                  {lookupTranslation(selectedLang, 'autoNotifyWhatsAppToggle').text}
                </span>
                <span className="block text-xs text-[#46524B]">
                  {lookupTranslation('en', 'autoNotifyWhatsAppHelp').text}
                </span>
              </div>
            </label>
          </section>

          {savedBanner && (
            <div
              role="status"
              className="rounded-[8px] border border-[#2A6F4E] bg-[#EFF6F2] p-4"
            >
              <BilingualBlock
                textKey="settingsSavedMessage"
                secondaryLang={selectedLang}
                englishClassName="text-base font-bold text-[#0E3526]"
                secondaryClassName="text-sm font-semibold text-[#0E3526]"
              />
            </div>
          )}

          <button
            type="submit"
            className="min-h-[56px] w-full rounded-[8px] bg-[#124734] px-5 py-3.5 text-lg font-bold text-white transition-colors hover:bg-[#0C3325]"
          >
            {lookupTranslation('en', 'saveSettingsButton').text} /{' '}
            {lookupTranslation(selectedLang, 'saveSettingsButton').text}
          </button>
        </form>

        <div className="pt-6">
          <button
            type="button"
            onClick={onReset}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[8px] border border-[#C83232] bg-[#FDF2F2] px-4 py-2.5 text-base font-bold text-[#B42318] transition-colors hover:bg-[#FCE6E6]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{lookupTranslation('en', 'resetSetupButton').text}</span>
          </button>
        </div>
      </main>
    </div>
  );
}
