import type { RegionalLanguage } from '../types/safety';

const LANG_BCP47: Record<RegionalLanguage, string> = {
  hi: 'hi-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
};

export interface SpeakWarningResult {
  supported: boolean;
  regionalVoiceAvailable: boolean;
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis cancellation errors in restricted browsers.
  }
}

export function speakBilingualWarning(
  englishText: string,
  regionalText: string,
  regionalLang: RegionalLanguage,
  onEnd: () => void,
): SpeakWarningResult {
  if (!isSpeechSupported()) {
    onEnd();
    return { supported: false, regionalVoiceAvailable: false };
  }

  try {
    window.speechSynthesis.cancel();

    const voices = window.speechSynthesis.getVoices();
    const targetBcp47 = LANG_BCP47[regionalLang];
    const regionalVoice = voices.find(
      (v) =>
        v.lang.toLowerCase() === targetBcp47.toLowerCase() ||
        v.lang.toLowerCase().startsWith(`${regionalLang}-`),
    );

    const englishUtterance = new SpeechSynthesisUtterance(englishText);
    englishUtterance.lang = 'en-IN';
    englishUtterance.rate = 0.94;

    if (regionalVoice && regionalText.trim().length > 0) {
      const regionalUtterance = new SpeechSynthesisUtterance(regionalText);
      regionalUtterance.lang = targetBcp47;
      regionalUtterance.voice = regionalVoice;
      regionalUtterance.rate = 0.94;
      regionalUtterance.onend = onEnd;
      regionalUtterance.onerror = onEnd;

      englishUtterance.onerror = () => {
        // Still try speaking regional if English utterance failed.
      };

      window.speechSynthesis.speak(englishUtterance);
      window.speechSynthesis.speak(regionalUtterance);
      return { supported: true, regionalVoiceAvailable: true };
    }

    englishUtterance.onend = onEnd;
    englishUtterance.onerror = onEnd;
    window.speechSynthesis.speak(englishUtterance);
    return { supported: true, regionalVoiceAvailable: false };
  } catch {
    onEnd();
    return { supported: false, regionalVoiceAvailable: false };
  }
}
