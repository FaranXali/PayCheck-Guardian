import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  MessageSquareText,
  OctagonAlert,
  Share2,
  Square,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { BilingualBlock } from '../components/BilingualBlock';
import {
  isSpeechSupported,
  speakBilingualWarning,
  stopSpeaking,
} from '../services/voiceWarning';
import type { AutoWhatsAppResult } from '../services/autoWhatsAppNotify';
import {
  buildGroupSmsAlertUrl,
  buildWhatsAppAlertText,
  buildWhatsAppAlertUrl,
  normalizeWhatsAppPhone,
} from '../services/whatsappAlert';
import { lookupTranslation, type TranslationKey } from '../translations';
import type {
  RegionalLanguage,
  SafetyAssessment,
  TrustedContact,
  VerdictLevel,
} from '../types/safety';

interface VerdictPageProps {
  assessment: SafetyAssessment<TranslationKey>;
  secondaryLang: RegionalLanguage;
  trustedContacts?: TrustedContact[];
  autoWhatsAppResult?: AutoWhatsAppResult;
  aiChecking?: boolean;
  aiTacticKeys?: TranslationKey[];
  onCheckAnother: () => void;
  onOpenSettings: () => void;
}

const VERDICT_BANNER: Record<
  VerdictLevel,
  {
    bg: string;
    iconColor: string;
    titleKey: TranslationKey;
    summaryKey: TranslationKey;
  }
> = {
  STOP: {
    bg: 'border-b-2 border-[#C83232] bg-[#FDF2F2] text-[#5C1111]',
    iconColor: 'text-[#B42318]',
    titleKey: 'verdictStopTitle',
    summaryKey: 'verdictStopSummary',
  },
  BE_CAREFUL: {
    bg: 'border-b-2 border-[#C47F17] bg-[#FDF8EC] text-[#4E2F05]',
    iconColor: 'text-[#9A5B0A]',
    titleKey: 'verdictCautionTitle',
    summaryKey: 'verdictCautionSummary',
  },
  NO_RED_FLAGS_FOUND: {
    bg: 'border-b border-[#2A6F4E] bg-[#EFF6F2] text-[#0E3526]',
    iconColor: 'text-[#124734]',
    titleKey: 'verdictNoFlagsTitle',
    summaryKey: 'verdictNoFlagsSummary',
  },
};

function VerdictIcon({ verdict, className }: { verdict: VerdictLevel; className: string }) {
  if (verdict === 'STOP') {
    return <OctagonAlert className={`h-8 w-8 shrink-0 ${className}`} strokeWidth={1.75} aria-hidden="true" />;
  }
  if (verdict === 'BE_CAREFUL') {
    return <AlertTriangle className={`h-8 w-8 shrink-0 ${className}`} strokeWidth={1.75} aria-hidden="true" />;
  }
  return <CheckCircle2 className={`h-8 w-8 shrink-0 ${className}`} strokeWidth={1.75} aria-hidden="true" />;
}

export function VerdictPage({
  assessment,
  secondaryLang,
  trustedContacts = [],
  autoWhatsAppResult,
  aiChecking = false,
  aiTacticKeys = [],
  onCheckAnother,
  onOpenSettings,
}: VerdictPageProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [speechNoticeKey, setSpeechNoticeKey] = useState<
    'speechNotSupportedNote' | 'speechEnglishOnlyNote' | null
  >(null);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const { parsed, verdict, findings } = assessment;
  const banner = VERDICT_BANNER[verdict];

  const payeeDisplay = parsed.pn ?? parsed.pa ?? lookupTranslation('en', 'fieldNotProvided').text;
  const amountDisplay =
    parsed.parsedAmount !== undefined
      ? parsed.parsedAmount.toLocaleString('en-IN')
      : parsed.am ?? '';

  const formattedAmountLabel = parsed.am
    ? `${parsed.cu === 'INR' || !parsed.cu ? '₹' : `${parsed.cu} `}${amountDisplay || parsed.am}`
    : lookupTranslation('en', 'fieldAmountOpen').text;

  const directionParams: Record<string, string> = {
    payee: payeeDisplay,
    amount: amountDisplay,
  };

  const speechAvailable = isSpeechSupported();

  const warningFindings = findings.filter(
    (f) => f.severity === 'high' || f.severity === 'caution',
  );
  const neutralFindings =
    warningFindings.length === 0 && aiTacticKeys.length === 0
      ? findings.filter((f) => f.id === 'UNVERIFIED_RECIPIENT_NOTICE')
      : [];
  const reasonFindings = warningFindings.length > 0 ? warningFindings : neutralFindings;

  const activeContacts = trustedContacts.filter(
    (contact) => normalizeWhatsAppPhone(contact.phone).length > 0,
  );
  const groupSmsUrl = buildGroupSmsAlertUrl(assessment, activeContacts);
  const isAlertRaised = verdict === 'STOP' || verdict === 'BE_CAREFUL';

  const handleShareViaApps = async () => {
    const shareText = buildWhatsAppAlertText(assessment, '').replace(/\*/g, '');
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'PayCheck Guardian Alert',
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard copy below.
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setShareCopied(true);
      }
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
  };

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }

    const buildNarration = (lang: 'en' | RegionalLanguage) => {
      const parts = [
        lookupTranslation(lang, banner.titleKey).text,
        lookupTranslation(lang, assessment.paymentDirectionKey, directionParams).text,
        lookupTranslation(lang, 'pinGoldenRuleBody').text,
        ...reasonFindings.map((f) => lookupTranslation(lang, f.titleKey, f.params).text),
        ...aiTacticKeys.map((key) => lookupTranslation(lang, key).text),
        lookupTranslation(lang, assessment.recommendedActionKey).text,
      ];
      return parts.join(' ');
    };

    setIsSpeaking(true);
    setSpeechNoticeKey(null);
    const result = speakBilingualWarning(
      buildNarration('en'),
      buildNarration(secondaryLang),
      secondaryLang,
      () => setIsSpeaking(false),
    );

    if (!result.supported) {
      setIsSpeaking(false);
      setSpeechNoticeKey('speechNotSupportedNote');
    } else if (!result.regionalVoiceAvailable) {
      setSpeechNoticeKey('speechEnglishOnlyNote');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] pb-14">
      <AppHeader
        secondaryLang={secondaryLang}
        showBack
        backLabelKey="backButton"
        onBack={() => {
          stopSpeaking();
          onCheckAnother();
        }}
        onOpenSettings={() => {
          stopSpeaking();
          onOpenSettings();
        }}
      />

      {/* Immediate top verdict */}
      <section aria-live="polite" className={`px-5 py-6 ${banner.bg}`}>
        <div className="mx-auto max-w-xl">
          <div className="flex items-start gap-3">
            <VerdictIcon verdict={verdict} className={banner.iconColor} />
            <div className="flex-1 space-y-2">
              <BilingualBlock
                textKey={banner.titleKey}
                secondaryLang={secondaryLang}
                asHeading
                englishClassName="text-2xl font-extrabold leading-tight"
                secondaryClassName="text-lg font-bold leading-snug"
              />
              <BilingualBlock
                textKey={banner.summaryKey}
                secondaryLang={secondaryLang}
                englishClassName="text-lg font-semibold leading-relaxed"
                secondaryClassName="text-base font-medium leading-relaxed"
              />
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-xl px-5 pt-6">
        {/* Listen button (only shown when browser speech synthesis is available) */}
        {speechAvailable && (
          <div className="space-y-2 border-b border-[#DDD8CE] pb-6">
            <button
              type="button"
              onClick={handleToggleSpeech}
              className="flex min-h-[58px] w-full items-center justify-center gap-3 rounded-[8px] bg-[#141C18] px-5 py-3.5 text-lg font-bold text-white transition-colors hover:bg-[#24322B]"
            >
              {isSpeaking ? (
                <Square className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Volume2 className="h-6 w-6 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>
                {isSpeaking
                  ? lookupTranslation('en', 'stopListeningButton').text
                  : lookupTranslation('en', 'listenWarningButton').text}
              </span>
            </button>

            <p className="text-center text-sm font-medium text-[#46524B]" lang={secondaryLang}>
              {isSpeaking
                ? lookupTranslation(secondaryLang, 'stopListeningButton').text
                : lookupTranslation(secondaryLang, 'listenWarningButton').text}
            </p>

            {speechNoticeKey && (
              <p className="text-center text-sm font-medium text-[#46524B]">
                {lookupTranslation('en', speechNoticeKey).text}
              </p>
            )}
          </div>
        )}

        {/* Plain spoken explanation */}
        <section className="space-y-4 border-b border-[#DDD8CE] py-6">
          <BilingualBlock
            textKey={assessment.paymentDirectionKey}
            secondaryLang={secondaryLang}
            params={directionParams}
            englishClassName="text-xl font-bold leading-snug text-[#141C18]"
            secondaryClassName="text-base font-semibold leading-relaxed text-[#46524B]"
          />

          <div className="border-l-4 border-[#124734] py-0.5 pl-4">
            <BilingualBlock
              textKey="pinGoldenRuleBody"
              secondaryLang={secondaryLang}
              englishClassName="text-base font-bold leading-relaxed text-[#141C18]"
              secondaryClassName="text-base font-medium leading-relaxed text-[#46524B]"
            />
          </div>
        </section>

        {/* Short deterministic + AI context warning reasons */}
        {(reasonFindings.length > 0 || aiChecking || aiTacticKeys.length > 0) && (
          <section className="space-y-4 border-b border-[#DDD8CE] py-6">
            {reasonFindings.length > 0 && (
              <ul className="space-y-4">
                {reasonFindings.map((finding) => (
                  <li key={finding.id} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`mt-2.5 h-2 w-2 shrink-0 rounded-full ${
                        finding.severity === 'high'
                          ? 'bg-[#B42318]'
                          : finding.severity === 'caution'
                            ? 'bg-[#9A5B0A]'
                            : 'bg-[#46524B]'
                      }`}
                    />
                    <div className="flex-1 space-y-1">
                      <BilingualBlock
                        textKey={finding.titleKey}
                        secondaryLang={secondaryLang}
                        params={finding.params}
                        englishClassName="text-lg font-bold text-[#141C18]"
                        secondaryClassName="text-base font-medium text-[#46524B]"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {aiChecking && (
              <p className="text-sm font-medium text-[#46524B]">
                {lookupTranslation('en', 'aiContextCheckingNote').text}
              </p>
            )}

            {aiTacticKeys.length > 0 && (
              <div className="space-y-3 pt-2">
                <p className="text-sm font-bold uppercase tracking-wide text-[#46524B]">
                  {lookupTranslation('en', 'aiSectionTitle').text}
                </p>
                <ul className="space-y-3">
                  {aiTacticKeys.map((tacticKey) => (
                    <li key={tacticKey} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-[#B42318]"
                      />
                      <div className="flex-1">
                        <BilingualBlock
                          textKey={tacticKey}
                          secondaryLang={secondaryLang}
                          englishClassName="text-base font-bold text-[#141C18]"
                          secondaryClassName="text-sm font-medium text-[#46524B]"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* Clear next step + Family alert actions */}
        <section className="space-y-5 border-b border-[#DDD8CE] py-6">
          <BilingualBlock
            textKey={assessment.recommendedActionKey}
            secondaryLang={secondaryLang}
            englishClassName="text-lg font-bold leading-relaxed text-[#141C18]"
            secondaryClassName="text-base font-medium leading-relaxed text-[#46524B]"
          />

          <div className="space-y-3 pt-1">
            {isAlertRaised && (
              <div className="space-y-1">
                <BilingualBlock
                  textKey="notifyFamilyHeading"
                  secondaryLang={secondaryLang}
                  englishClassName="text-base font-extrabold text-[#B42318]"
                  secondaryClassName="text-sm font-bold text-[#5C1111]"
                />
                <p className="text-sm text-[#46524B]">
                  {lookupTranslation('en', 'notifyFamilySubtext').text}
                </p>
              </div>
            )}

            {autoWhatsAppResult &&
              autoWhatsAppResult.status !== 'idle' &&
              autoWhatsAppResult.status !== 'skipped' && (
                <div
                  role="status"
                  className={`rounded-[8px] border p-3.5 text-sm ${
                    autoWhatsAppResult.status === 'sent'
                      ? 'border-[#2A6F4E] bg-[#EFF6F2] text-[#0E3526]'
                      : autoWhatsAppResult.status === 'sending'
                        ? 'border-[#DDD8CE] bg-white text-[#141C18]'
                        : 'border-[#C47F17] bg-[#FDF8EC] text-[#4E2F05]'
                  }`}
                >
                  {autoWhatsAppResult.status === 'sending' && (
                    <BilingualBlock
                      textKey="autoNotifySending"
                      secondaryLang={secondaryLang}
                      englishClassName="text-sm font-bold"
                      secondaryClassName="text-xs font-medium"
                    />
                  )}
                  {autoWhatsAppResult.status === 'sent' && (
                    <BilingualBlock
                      textKey="autoNotifySent"
                      secondaryLang={secondaryLang}
                      params={{ count: String(autoWhatsAppResult.sentCount) }}
                      englishClassName="text-sm font-bold"
                      secondaryClassName="text-xs font-medium"
                    />
                  )}
                  {autoWhatsAppResult.status === 'partial' && (
                    <BilingualBlock
                      textKey="autoNotifyPartial"
                      secondaryLang={secondaryLang}
                      params={{
                        sent: String(autoWhatsAppResult.sentCount),
                        failed: String(autoWhatsAppResult.failedCount),
                      }}
                      englishClassName="text-sm font-bold"
                      secondaryClassName="text-xs font-medium"
                    />
                  )}
                  {autoWhatsAppResult.status === 'unconfigured' && (
                    <BilingualBlock
                      textKey="autoNotifyUnconfigured"
                      secondaryLang={secondaryLang}
                      englishClassName="text-sm font-bold"
                      secondaryClassName="text-xs font-medium"
                    />
                  )}
                  {autoWhatsAppResult.status === 'failed' && (
                    <BilingualBlock
                      textKey="autoNotifyFailed"
                      secondaryLang={secondaryLang}
                      englishClassName="text-sm font-bold"
                      secondaryClassName="text-xs font-medium"
                    />
                  )}
                </div>
              )}

            {/* Individual WhatsApp buttons for each saved family member (up to 3) */}
            {activeContacts.length > 0 ? (
              <div className="space-y-2.5">
                {activeContacts.map((contact, idx) => {
                  const displayName = contact.name.trim() || contact.phone.trim();
                  const contactUrl = buildWhatsAppAlertUrl(
                    assessment,
                    contact.name,
                    contact.phone,
                  );
                  return (
                    <a
                      key={`${contact.phone}-${idx}`}
                      href={contactUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[8px] border-2 border-[#124734] bg-white px-4 py-3 text-base font-bold text-[#124734] transition-colors hover:bg-[#E8F1EC]"
                    >
                      <MessageCircle
                        className="h-5 w-5 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>
                        {
                          lookupTranslation('en', 'askNamedTrustedContactButton', {
                            name: displayName,
                          }).text
                        }
                      </span>
                    </a>
                  );
                })}

                {groupSmsUrl && (
                  <a
                    href={groupSmsUrl}
                    className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[8px] bg-[#124734] px-4 py-3 text-base font-bold text-white transition-colors hover:bg-[#0C3325]"
                  >
                    <MessageSquareText
                      className="h-5 w-5 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>
                      {
                        lookupTranslation('en', 'sendGroupSmsButton', {
                          count: String(activeContacts.length),
                        }).text
                      }
                    </span>
                  </a>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <a
                  href={buildWhatsAppAlertUrl(assessment, '', '')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[8px] border-2 border-[#124734] bg-white px-4 py-3 text-base font-bold text-[#124734] transition-colors hover:bg-[#E8F1EC]"
                >
                  <MessageCircle
                    className="h-5 w-5 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{lookupTranslation('en', 'askTrustedContactButton').text}</span>
                </a>
                <p
                  className="text-center text-sm font-medium text-[#46524B]"
                  lang={secondaryLang}
                >
                  {lookupTranslation(secondaryLang, 'askTrustedContactButton').text}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleShareViaApps}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[8px] border border-[#B8B1A3] bg-white px-4 py-2.5 text-sm font-bold text-[#141C18] transition-colors hover:bg-[#EFECE4]"
            >
              <Share2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{lookupTranslation('en', 'shareViaAppsButton').text}</span>
            </button>

            {shareCopied && (
              <p className="text-center text-sm font-semibold text-[#124734]">
                {lookupTranslation('en', 'shareAlertCopiedNote').text}
              </p>
            )}
          </div>
        </section>

        {/* Progressive disclosure: See payment details */}
        <section className="border-b border-[#DDD8CE] py-6">
          <button
            type="button"
            aria-expanded={showDetails}
            onClick={() => setShowDetails((prev) => !prev)}
            className="flex min-h-[54px] w-full items-center justify-between rounded-[8px] border border-[#B8B1A3] bg-white px-4 py-3 text-left text-base font-bold text-[#141C18] transition-colors hover:bg-[#EFECE4]"
          >
            <span>
              {showDetails
                ? lookupTranslation('en', 'hidePaymentDetailsButton').text
                : lookupTranslation('en', 'seePaymentDetailsButton').text}
            </span>
            {showDetails ? (
              <ChevronUp className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>

          {showDetails && (
            <div className="mt-5 space-y-5">
              <dl className="divide-y divide-[#DDD8CE] border-y border-[#DDD8CE]">
                <div className="py-3">
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#46524B]">
                    {lookupTranslation('en', 'fieldPayeeName').text}
                  </dt>
                  <dd className="mt-0.5 text-base font-bold text-[#141C18]">
                    {parsed.pn ?? lookupTranslation('en', 'fieldNotProvided').text}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#46524B]">
                    {lookupTranslation('en', 'fieldPayeeUpiId').text}
                  </dt>
                  <dd className="mt-0.5 break-all font-mono text-base font-semibold text-[#141C18]">
                    {parsed.pa ?? lookupTranslation('en', 'fieldNotProvided').text}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#46524B]">
                    {lookupTranslation('en', 'fieldAmount').text}
                  </dt>
                  <dd className="tabular-nums mt-0.5 text-base font-bold text-[#141C18]">
                    {parsed.am
                      ? formattedAmountLabel
                      : parsed.isPaymentInstruction
                        ? lookupTranslation('en', 'fieldAmountOpen').text
                        : lookupTranslation('en', 'fieldNotProvided').text}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#46524B]">
                    {lookupTranslation('en', 'fieldNote').text}
                  </dt>
                  <dd className="mt-0.5 text-base font-semibold text-[#141C18]">
                    {parsed.tn ?? lookupTranslation('en', 'fieldNotProvided').text}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="text-xs font-bold uppercase tracking-wide text-[#46524B]">
                    {lookupTranslation('en', 'fieldRawPayload').text}
                  </dt>
                  <dd className="mt-1 break-all font-mono text-xs text-[#46524B]">
                    {parsed.rawInput}
                  </dd>
                </div>
              </dl>

              <div className="space-y-1.5">
                <h3 className="text-sm font-bold uppercase tracking-wide text-[#46524B]">
                  {lookupTranslation('en', 'fieldAnalysisLimitations').text}
                </h3>
                <BilingualBlock
                  textKey="analysisLimitationsBody"
                  secondaryLang={secondaryLang}
                  englishClassName="text-sm leading-relaxed text-[#46524B]"
                  secondaryClassName="text-sm leading-relaxed text-[#46524B]"
                />
              </div>
            </div>
          )}
        </section>

        {/* Bottom Check Another Action */}
        <div className="pt-6">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onCheckAnother();
            }}
            className="min-h-[58px] w-full rounded-[8px] bg-[#124734] px-5 py-3.5 text-lg font-bold text-white transition-colors hover:bg-[#0C3325]"
          >
            {lookupTranslation('en', 'checkAnotherButton').text}
          </button>
        </div>
      </main>
    </div>
  );
}
