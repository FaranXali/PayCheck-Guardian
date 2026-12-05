import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, Link2 } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { BilingualBlock } from '../components/BilingualBlock';
import { decodeQrFromFile } from '../engine/qrDecoder';
import { lookupTranslation } from '../translations';
import type { AnalysisSessionInput, InputSourceType, RegionalLanguage } from '../types/safety';

interface HomePageProps {
  secondaryLang: RegionalLanguage;
  onAnalyze: (input: AnalysisSessionInput) => void;
  onOpenSettings: () => void;
}

export function HomePage({
  secondaryLang,
  onAnalyze,
  onOpenSettings,
}: HomePageProps) {
  const [sourceMode, setSourceMode] = useState<InputSourceType>('qr_image');
  const [showLinkBox, setShowLinkBox] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [qrDecodedText, setQrDecodedText] = useState('');
  const [qrFileName, setQrFileName] = useState('');
  const [qrState, setQrState] = useState<
    'idle' | 'decoding' | 'decoded' | 'no_qr' | 'unreadable'
  >('idle');
  const [contextMessage, setContextMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activePayload = sourceMode === 'qr_image' ? qrDecodedText : linkText;
  const canAnalyze = activePayload.trim().length > 0 && qrState !== 'decoding';

  const handleChooseQrClick = () => {
    setSourceMode('qr_image');
    setShowLinkBox(false);
    fileInputRef.current?.click();
  };

  const handleToggleLinkBox = () => {
    setSourceMode('upi_link');
    setShowLinkBox(true);
    setQrDecodedText('');
    setQrFileName('');
    setQrState('idle');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSourceMode('qr_image');
    setShowLinkBox(false);
    setQrFileName(file.name);
    setQrDecodedText('');
    setQrState('decoding');

    const result = await decodeQrFromFile(file);
    if (result.status === 'decoded') {
      setQrDecodedText(result.rawText);
      setQrState('decoded');
    } else if (result.status === 'no_qr') {
      setQrState('no_qr');
    } else {
      setQrState('unreadable');
    }
  };

  const handleClear = () => {
    setQrDecodedText('');
    setQrFileName('');
    setQrState('idle');
    setLinkText('');
    setContextMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAnalyze) return;
    onAnalyze({
      sourceType: sourceMode,
      rawPayload: activePayload,
      contextMessage,
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] pb-12">
      <AppHeader secondaryLang={secondaryLang} onOpenSettings={onOpenSettings} />

      <main className="mx-auto max-w-xl px-5 pt-7">
        {/* Friendly intro — typography & spacing only, no decorative boxes */}
        <section className="space-y-3 border-b border-[#DDD8CE] pb-6">
          <BilingualBlock
            textKey="homeHeroTitle"
            secondaryLang={secondaryLang}
            asHeading
            englishClassName="text-3xl font-extrabold leading-tight text-[#141C18]"
            secondaryClassName="text-lg font-semibold text-[#46524B]"
          />
          <BilingualBlock
            textKey="homeHeroBody"
            secondaryLang={secondaryLang}
            englishClassName="text-xl font-semibold text-[#124734]"
            secondaryClassName="text-base font-medium text-[#46524B]"
          />
        </section>

        {/* Steps 1 & 2 right on the home screen */}
        <form onSubmit={handleSubmit} className="space-y-7 pt-6">
          {/* Step 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#141C18]">
              {lookupTranslation('en', 'stepOneLabel').text}
            </h2>

            <input
              ref={fileInputRef}
              id="qr-file-input"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />

            <button
              type="button"
              onClick={handleChooseQrClick}
              className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-[8px] bg-[#124734] px-5 py-4 text-lg font-bold text-white transition-colors hover:bg-[#0C3325] active:bg-[#08241A]"
            >
              <ImagePlus className="h-6 w-6 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{lookupTranslation('en', 'actionUploadQrTitle').text}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleLinkBox}
              className={`flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[8px] px-5 py-3 text-base font-bold transition-colors ${
                showLinkBox
                  ? 'border-2 border-[#124734] bg-[#E8F1EC] text-[#124734]'
                  : 'border border-[#B8B1A3] bg-white text-[#141C18] hover:bg-[#EFECE4]'
              }`}
            >
              <Link2 className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{lookupTranslation('en', 'actionPasteLinkTitle').text}</span>
            </button>

            {qrFileName && (
              <p className="text-sm font-semibold text-[#46524B]">
                {lookupTranslation('en', 'qrSelectedFile', { fileName: qrFileName }).text}
              </p>
            )}

            {qrState === 'decoding' && (
              <p className="text-base font-semibold text-[#124734]">
                {lookupTranslation('en', 'qrDecoding').text}
              </p>
            )}

            {qrState === 'decoded' && (
              <div className="flex items-start gap-2.5 rounded-[8px] border border-[#2A6F4E] bg-[#EFF6F2] p-4 text-[#0E3526]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#124734]" strokeWidth={1.75} aria-hidden="true" />
                <BilingualBlock
                  textKey="qrDecodedPreviewLabel"
                  secondaryLang={secondaryLang}
                  englishClassName="text-base font-bold text-[#124734]"
                  secondaryClassName="text-base font-medium text-[#0E3526]"
                />
              </div>
            )}

            {qrState === 'no_qr' && (
              <div role="alert" className="rounded-[8px] border border-[#C83232] bg-[#FDF2F2] p-4 text-[#5C1111]">
                <div className="mb-1.5 flex items-center gap-2 font-bold">
                  <AlertCircle className="h-5 w-5 shrink-0 text-[#B42318]" strokeWidth={1.75} aria-hidden="true" />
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
              <div role="alert" className="rounded-[8px] border border-[#C83232] bg-[#FDF2F2] p-4 text-[#5C1111]">
                <div className="mb-1.5 flex items-center gap-2 font-bold">
                  <AlertCircle className="h-5 w-5 shrink-0 text-[#B42318]" strokeWidth={1.75} aria-hidden="true" />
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

            {showLinkBox && (
              <div className="space-y-2 pt-2">
                <label
                  htmlFor="upi-link-input"
                  className="block text-base font-bold text-[#141C18]"
                >
                  {lookupTranslation('en', 'pasteLinkLabel').text}
                </label>
                <textarea
                  id="upi-link-input"
                  rows={3}
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  placeholder={lookupTranslation('en', 'pasteLinkPlaceholder').text}
                  className="w-full rounded-[8px] border border-[#B8B1A3] bg-white px-4 py-3 text-base text-[#141C18] placeholder:text-[#46524B]/70 focus:border-[#124734] focus:outline-none"
                />
              </div>
            )}
          </section>

          {/* Step 2: Optional context */}
          <section className="space-y-2 border-t border-[#DDD8CE] pt-6">
            <label
              htmlFor="context-message-input"
              className="block text-lg font-bold text-[#141C18]"
            >
              {lookupTranslation('en', 'contextInputLabel').text}
            </label>
            <textarea
              id="context-message-input"
              rows={2}
              value={contextMessage}
              onChange={(e) => setContextMessage(e.target.value)}
              placeholder={lookupTranslation('en', 'contextInputPlaceholder').text}
              className="w-full rounded-[8px] border border-[#B8B1A3] bg-white px-4 py-3 text-base text-[#141C18] placeholder:text-[#46524B]/70 focus:border-[#124734] focus:outline-none"
            />
          </section>

          {/* Submit */}
          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <button
              type="submit"
              disabled={!canAnalyze}
              className="flex min-h-[58px] flex-1 items-center justify-center rounded-[8px] bg-[#124734] px-5 py-3.5 text-xl font-bold text-white transition-colors hover:bg-[#0C3325] disabled:cursor-not-allowed disabled:bg-[#DDD8CE] disabled:text-[#46524B]"
            >
              {lookupTranslation('en', 'analyzeButton').text}
            </button>

            {(activePayload || contextMessage || qrFileName || showLinkBox) && (
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[58px] rounded-[8px] border border-[#B8B1A3] bg-white px-5 py-3.5 text-base font-bold text-[#141C18] transition-colors hover:bg-[#EFECE4]"
              >
                {lookupTranslation('en', 'clearInputButton').text}
              </button>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}
