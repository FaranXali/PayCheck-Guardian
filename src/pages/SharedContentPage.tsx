import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { BilingualBlock } from '../components/BilingualBlock';
import { decodeQrFromFile } from '../engine/qrDecoder';
import {
  combineSharedText,
  extractLinkFromSharedText,
  type IncomingShareContent,
} from '../services/shareTarget';
import { lookupTranslation } from '../translations';
import type { AnalysisSessionInput, RegionalLanguage } from '../types/safety';

interface SharedContentPageProps {
  shared: IncomingShareContent;
  secondaryLang: RegionalLanguage;
  onAnalyze: (input: AnalysisSessionInput) => void;
  onCancel: () => void;
  onOpenSettings: () => void;
}

export function SharedContentPage({
  shared,
  secondaryLang,
  onAnalyze,
  onCancel,
  onOpenSettings,
}: SharedContentPageProps) {
  const initialCombinedText = combineSharedText(
    shared.title,
    shared.text,
    shared.url,
  );
  const hasInitialText = initialCombinedText.length > 0;
  const hasImage = Boolean(shared.imageFile);
  const hasUnsupportedFile = shared.unsupportedFileName.length > 0;

  const [editedText, setEditedText] = useState(initialCombinedText);
  const [qrDecodedText, setQrDecodedText] = useState('');
  const [qrState, setQrState] = useState<
    'none' | 'decoding' | 'decoded' | 'no_qr' | 'unreadable'
  >(hasImage ? 'decoding' : 'none');

  useEffect(() => {
    let active = true;
    const file = shared.imageFile;
    if (!file) {
      setQrState('none');
      setQrDecodedText('');
      return;
    }

    setQrState('decoding');
    setQrDecodedText('');
    void decodeQrFromFile(file).then((result) => {
      if (!active) return;
      if (result.status === 'decoded') {
        setQrDecodedText(result.rawText);
        setQrState('decoded');
      } else if (result.status === 'no_qr') {
        setQrState('no_qr');
      } else {
        setQrState('unreadable');
      }
    });

    return () => {
      active = false;
    };
  }, [shared.imageFile]);

  const trimmedText = editedText.trim();
  const canCheck =
    qrState !== 'decoding' &&
    (qrState === 'decoded' || (!hasImage && trimmedText.length > 0) || (hasImage && trimmedText.length > 0));

  const isEmptyShare =
    !hasImage && !hasUnsupportedFile && !hasInitialText && trimmedText.length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCheck) return;

    if (qrState === 'decoded' && qrDecodedText) {
      onAnalyze({
        sourceType: 'qr_image',
        rawPayload: qrDecodedText,
        contextMessage: trimmedText,
      });
      return;
    }

    const extractedLink = extractLinkFromSharedText(trimmedText);
    onAnalyze({
      sourceType: 'upi_link',
      rawPayload: extractedLink ?? trimmedText,
      contextMessage: trimmedText,
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] pb-12">
      <AppHeader
        secondaryLang={secondaryLang}
        showBack
        backLabelKey="backGenericButton"
        onBack={onCancel}
        onOpenSettings={onOpenSettings}
      />

      <main className="mx-auto max-w-xl px-5 pt-6">
        <section className="space-y-3 border-b border-[#DDD8CE] pb-5">
          <BilingualBlock
            textKey="sharedTitle"
            secondaryLang={secondaryLang}
            asHeading
            englishClassName="text-2xl font-extrabold leading-tight text-[#141C18]"
            secondaryClassName="text-lg font-semibold text-[#46524B]"
          />

          <div className="flex items-start gap-2.5 border-l-4 border-[#124734] py-0.5 pl-3.5">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-[#124734]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <BilingualBlock
              textKey="sharedPrivacyNotice"
              secondaryLang={secondaryLang}
              englishClassName="text-sm font-semibold leading-relaxed text-[#141C18]"
              secondaryClassName="text-sm font-medium leading-relaxed text-[#46524B]"
            />
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-6 pt-6">
          {/* Unsupported file error */}
          {hasUnsupportedFile && (
            <div
              role="alert"
              className="rounded-[8px] border border-[#C83232] bg-[#FDF2F2] p-4 text-[#5C1111]"
            >
              <div className="mb-1.5 flex items-center gap-2 font-bold">
                <AlertCircle
                  className="h-5 w-5 shrink-0 text-[#B42318]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{lookupTranslation('en', 'sharedUnsupportedFileTitle').text}</span>
              </div>
              <BilingualBlock
                textKey="sharedUnsupportedFileBody"
                secondaryLang={secondaryLang}
                params={{ fileName: shared.unsupportedFileName }}
                englishClassName="text-base font-medium text-[#5C1111]"
                secondaryClassName="text-sm font-medium text-[#5C1111]"
              />
            </div>
          )}

          {/* Shared image QR decoding status */}
          {hasImage && (
            <section className="space-y-3">
              {qrState === 'decoding' && (
                <p className="text-base font-semibold text-[#124734]">
                  {lookupTranslation('en', 'qrDecoding').text}
                </p>
              )}

              {qrState === 'decoded' && (
                <div className="flex items-start gap-2.5 rounded-[8px] border border-[#2A6F4E] bg-[#EFF6F2] p-4 text-[#0E3526]">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#124734]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <BilingualBlock
                    textKey="sharedImageFoundQr"
                    secondaryLang={secondaryLang}
                    params={{ fileName: shared.imageFile?.name ?? 'shared-qr' }}
                    englishClassName="text-base font-bold text-[#124734]"
                    secondaryClassName="text-base font-medium text-[#0E3526]"
                  />
                </div>
              )}

              {qrState === 'no_qr' && (
                <div
                  role="alert"
                  className="rounded-[8px] border border-[#C83232] bg-[#FDF2F2] p-4 text-[#5C1111]"
                >
                  <div className="mb-1.5 flex items-center gap-2 font-bold">
                    <AlertCircle
                      className="h-5 w-5 shrink-0 text-[#B42318]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{lookupTranslation('en', 'qrErrorNoCodeTitle').text}</span>
                  </div>
                  <BilingualBlock
                    textKey="qrErrorNoCodeBody"
                    secondaryLang={secondaryLang}
                    englishClassName="text-base font-medium text-[#5C1111]"
                    secondaryClassName="text-sm font-medium text-[#5C1111]"
                  />
                </div>
              )}

              {qrState === 'unreadable' && (
                <div
                  role="alert"
                  className="rounded-[8px] border border-[#C83232] bg-[#FDF2F2] p-4 text-[#5C1111]"
                >
                  <div className="mb-1.5 flex items-center gap-2 font-bold">
                    <AlertCircle
                      className="h-5 w-5 shrink-0 text-[#B42318]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{lookupTranslation('en', 'qrErrorUnreadableTitle').text}</span>
                  </div>
                  <BilingualBlock
                    textKey="qrErrorUnreadableBody"
                    secondaryLang={secondaryLang}
                    englishClassName="text-base font-medium text-[#5C1111]"
                    secondaryClassName="text-sm font-medium text-[#5C1111]"
                  />
                </div>
              )}
            </section>
          )}

          {/* Empty shared content notice */}
          {(isEmptyShare || (shared.readError && !hasImage && !hasInitialText)) && (
            <div
              role="alert"
              className="rounded-[8px] border border-[#C47F17] bg-[#FDF8EC] p-4 text-[#4E2F05]"
            >
              <div className="mb-1.5 flex items-center gap-2 font-bold">
                <AlertCircle
                  className="h-5 w-5 shrink-0 text-[#9A5B0A]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{lookupTranslation('en', 'sharedEmptyTitle').text}</span>
              </div>
              <BilingualBlock
                textKey="sharedEmptyBody"
                secondaryLang={secondaryLang}
                englishClassName="text-base font-medium text-[#4E2F05]"
                secondaryClassName="text-sm font-medium text-[#4E2F05]"
              />
            </div>
          )}

          {/* Editable shared text / optional context so user can redact private info */}
          {(hasInitialText || hasImage) && (
            <section className="space-y-2">
              <label
                htmlFor="shared-content-editor"
                className="block text-base font-bold text-[#141C18]"
              >
                {hasInitialText
                  ? lookupTranslation('en', 'sharedTextEditLabel').text
                  : lookupTranslation('en', 'contextInputLabel').text}
              </label>
              <textarea
                id="shared-content-editor"
                rows={4}
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                placeholder={
                  hasInitialText
                    ? lookupTranslation('en', 'sharedTextEditPlaceholder').text
                    : lookupTranslation('en', 'contextInputPlaceholder').text
                }
                className="w-full rounded-[8px] border border-[#B8B1A3] bg-white px-4 py-3 text-base text-[#141C18] placeholder:text-[#46524B]/70 focus:border-[#124734] focus:outline-none"
              />
            </section>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              disabled={!canCheck}
              className="flex min-h-[58px] flex-1 items-center justify-center rounded-[8px] bg-[#124734] px-5 py-3.5 text-xl font-bold text-white transition-colors hover:bg-[#0C3325] disabled:cursor-not-allowed disabled:bg-[#DDD8CE] disabled:text-[#46524B]"
            >
              {lookupTranslation('en', 'analyzeButton').text}
            </button>

            <button
              type="button"
              onClick={onCancel}
              className="min-h-[58px] rounded-[8px] border border-[#B8B1A3] bg-white px-5 py-3.5 text-base font-bold text-[#141C18] transition-colors hover:bg-[#EFECE4]"
            >
              {lookupTranslation('en', 'sharedCancelButton').text}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
