import { AlertTriangle } from 'lucide-react';
import { getBilingualText, getLanguageOption, type TranslationKey } from '../translations';
import type { RegionalLanguage } from '../types/safety';

interface BilingualBlockProps {
  textKey: TranslationKey;
  secondaryLang: RegionalLanguage;
  params?: Record<string, string>;
  englishClassName?: string;
  secondaryClassName?: string;
  containerClassName?: string;
  asHeading?: boolean;
}

/**
 * Editorial bilingual text block using spacing and typography hierarchy
 * rather than nested bordered cards.
 */
export function BilingualBlock({
  textKey,
  secondaryLang,
  params,
  englishClassName = 'text-lg font-semibold text-[#141C18] leading-relaxed',
  secondaryClassName = 'text-base font-medium text-[#46524B] leading-relaxed',
  containerClassName = 'space-y-1.5',
  asHeading = false,
}: BilingualBlockProps) {
  const { english, secondary, isSecondaryMissing } = getBilingualText(
    secondaryLang,
    textKey,
    params,
  );
  const langMeta = getLanguageOption(secondaryLang);

  return (
    <div className={containerClassName}>
      {asHeading ? (
        <h2 className={englishClassName}>{english}</h2>
      ) : (
        <p className={englishClassName}>{english}</p>
      )}

      <div
        className={
          isSecondaryMissing
            ? 'rounded-[8px] border border-[#C47F17] bg-[#FDF8EC] px-3 py-2'
            : 'pt-0.5'
        }
      >
        <p className={secondaryClassName} lang={secondaryLang}>
          <span className="mr-1.5 text-xs font-bold uppercase tracking-wide text-[#46524B]">
            {langMeta.nativeName}:
          </span>
          {secondary}
        </p>
        {isSecondaryMissing && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-[6px] bg-[#9A5B0A] px-2 py-0.5 text-xs font-bold text-white">
            <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            Missing translation
          </span>
        )}
      </div>
    </div>
  );
}
