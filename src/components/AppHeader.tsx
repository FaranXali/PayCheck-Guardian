import { ArrowLeft, Settings, ShieldCheck } from 'lucide-react';
import { getLanguageOption, lookupTranslation } from '../translations';
import type { RegionalLanguage } from '../types/safety';

interface AppHeaderProps {
  secondaryLang: RegionalLanguage;
  showBack?: boolean;
  backLabelKey?: 'backButton' | 'backGenericButton';
  onBack?: () => void;
  showChangeLanguage?: boolean;
  onOpenSettings?: () => void;
}

export function AppHeader({
  secondaryLang,
  showBack = false,
  backLabelKey = 'backGenericButton',
  onBack,
  showChangeLanguage = true,
  onOpenSettings,
}: AppHeaderProps) {
  const langMeta = getLanguageOption(secondaryLang);
  const changeLangLabel = lookupTranslation('en', 'openSettingsLabel').text;
  const backLabel = lookupTranslation('en', backLabelKey).text;

  return (
    <header className="border-b border-[#DDD8CE] bg-[#F7F5F0]">
      <div className="mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          {showBack && onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-[8px] border border-[#B8B1A3] bg-white px-4 py-2 text-base font-bold text-[#141C18] transition-colors hover:bg-[#EFECE4]"
            >
              <ArrowLeft className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[#124734] text-white">
                <ShieldCheck className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <div className="text-xl font-extrabold leading-tight text-[#141C18]">
                  PayCheck Guardian
                </div>
                <div className="text-sm font-semibold text-[#46524B]">
                  English + {langMeta.nativeName}
                </div>
              </div>
            </div>
          )}
        </div>

        {showChangeLanguage && onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-[8px] border border-[#B8B1A3] bg-white px-3.5 py-2 text-sm font-bold text-[#141C18] transition-colors hover:bg-[#EFECE4]"
          >
            <Settings className="h-4 w-4 shrink-0 text-[#124734]" strokeWidth={1.75} aria-hidden="true" />
            <span>{changeLangLabel}</span>
          </button>
        )}
      </div>
    </header>
  );
}
