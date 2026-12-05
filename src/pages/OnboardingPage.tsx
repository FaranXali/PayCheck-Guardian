import { useState } from 'react';
import { Check, Languages, ShieldCheck } from 'lucide-react';
import { LANGUAGE_OPTIONS, lookupTranslation } from '../translations';
import type { RegionalLanguage } from '../types/safety';

interface OnboardingPageProps {
  initialLanguage?: RegionalLanguage | null;
  onComplete: (language: RegionalLanguage) => void;
}

export function OnboardingPage({ initialLanguage = null, onComplete }: OnboardingPageProps) {
  const [selected, setSelected] = useState<RegionalLanguage | null>(initialLanguage);

  const previewLang: RegionalLanguage = selected ?? 'hi';
  const titleEn = lookupTranslation('en', 'onboardingTitle').text;
  const titleRegional = selected ? lookupTranslation(selected, 'onboardingTitle').text : null;
  const subtitleEn = lookupTranslation('en', 'onboardingSubtitle').text;
  const subtitleRegional = selected
    ? lookupTranslation(selected, 'onboardingSubtitle').text
    : null;
  const continueEn = lookupTranslation('en', 'continueButton').text;
  const continueRegional = selected ? lookupTranslation(selected, 'continueButton').text : null;
  const alwaysOnEn = lookupTranslation('en', 'englishAlwaysOnBadge').text;
  const alwaysOnRegional = lookupTranslation(previewLang, 'englishAlwaysOnBadge').text;

  return (
    <main className="min-h-screen bg-[#F7F5F0] px-5 py-7">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="space-y-3 border-b border-[#DDD8CE] pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[#124734] text-white">
              <ShieldCheck className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <span className="text-base font-extrabold text-[#141C18]">
              PayCheck Guardian
            </span>
          </div>

          <h1 className="text-3xl font-extrabold leading-tight text-[#141C18]">
            {titleEn}
          </h1>

          {titleRegional && (
            <p className="text-xl font-bold text-[#124734]" lang={selected ?? undefined}>
              {titleRegional}
            </p>
          )}

          <p className="text-lg leading-relaxed text-[#46524B]">{subtitleEn}</p>
          {subtitleRegional && (
            <p className="text-base font-medium text-[#141C18]" lang={selected ?? undefined}>
              {subtitleRegional}
            </p>
          )}

          <div className="inline-flex flex-wrap items-center gap-2 rounded-[8px] bg-[#E8F1EC] px-3.5 py-2 text-sm font-bold text-[#124734]">
            <Languages className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{alwaysOnEn}</span>
            {selected && <span lang={selected}>· {alwaysOnRegional}</span>}
          </div>
        </div>

        <section aria-labelledby="second-language-heading" className="space-y-4">
          <h2
            id="second-language-heading"
            className="text-lg font-bold text-[#141C18]"
          >
            {lookupTranslation('en', 'selectSecondLanguageLabel').text}
          </h2>

          <div className="space-y-3">
            {LANGUAGE_OPTIONS.map((option) => {
              const isSelected = selected === option.code;
              return (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => setSelected(option.code)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[76px] w-full items-center justify-between rounded-[8px] px-4 py-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-2 border-[#124734] bg-[#E8F1EC]'
                      : 'border border-[#B8B1A3] bg-white hover:bg-[#EFECE4]/60'
                  }`}
                >
                  <div>
                    <div className="text-2xl font-extrabold text-[#141C18]">
                      {option.nativeName}
                    </div>
                    <div className="text-sm font-semibold text-[#46524B]">
                      {option.englishName}
                    </div>
                  </div>
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                      isSelected
                        ? 'border-[#124734] bg-[#124734] text-white'
                        : 'border-[#B8B1A3] bg-white'
                    }`}
                  >
                    {isSelected && <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!selected}
            onClick={() => selected && onComplete(selected)}
            className="mt-4 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#124734] px-5 py-3.5 text-lg font-bold text-white transition-colors hover:bg-[#0C3325] disabled:cursor-not-allowed disabled:bg-[#DDD8CE] disabled:text-[#46524B]"
          >
            <span>{continueEn}</span>
            {continueRegional && (
              <span className="font-semibold" lang={selected ?? undefined}>
                / {continueRegional}
              </span>
            )}
          </button>
        </section>
      </div>
    </main>
  );
}
